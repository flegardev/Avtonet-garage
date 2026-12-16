/**
 * Executable specification. Only literal test scenarios are accepted.
 * No adapter registration, URL input, browser globals, credentials, I/O or timer.
 */
import { z } from "zod";
import { assess } from "../src/v2/avtonet";

export const DAY = 86_400_000;
const normal =
  '<h1>Test A</h1><div class="price">12.500 €</div><dl><dt>Prevoženi km</dt><dd>28.000 km</dd></dl>';
const fixtures = {
  initial: [200, normal],
  alternate: [
    200,
    "<h1>Test A</h1><table><tr><th>Cena</th><td>12 500 EUR</td></tr><tr><td>Prevoženi km</td><td>28000 km</td></tr></table>",
  ],
  discount: [200, normal.replace("12.500", "12.490")],
  changed: [200, normal.replace("28.000", "29.000")],
  drift: [200, "<h1>Test A</h1><div class='new-price-layout'>12.500 €</div>"],
  malformed: [200, "<div>No heading</div>"],
  sold: [200, "<h1>Prodano</h1>"],
  expired: [200, "<h1>Oglas je potekel</h1>"],
  removed: [200, "<h1>Oglas je bil umaknjen</h1>"],
  offline: [0, ""],
  blocked: [403, ""],
  limited: [429, ""],
  ambiguous: [404, ""],
  gone: [410, ""],
} as const;
const fixture = z.enum(
  Object.keys(fixtures) as [
    keyof typeof fixtures,
    ...(keyof typeof fixtures)[],
  ],
);
const identity = z.number().int().min(1).max(16);
const event = z.discriminatedUnion("type", [
  z.strictObject({
    type: z.literal("capture"),
    slot: identity,
    gesture: z.literal(true),
    fixture,
  }),
  z.strictObject({ type: z.literal("check"), slot: identity, fixture }),
  z.strictObject({
    type: z.literal("preferences"),
    enabled: z.boolean(),
    alerts: z.boolean(),
    retentionDays: z.number().int().min(1).max(30),
  }),
  z.strictObject({
    type: z.literal("watch"),
    slot: identity,
    watch: z.boolean(),
  }),
  z.strictObject({ type: z.literal("forget"), slot: identity }),
  z.strictObject({ type: z.literal("revoke") }),
]);
const scope = z.strictObject({
  syntheticOnly: z.literal(true),
  capture: z.literal(true),
  monitor: z.boolean(),
  alerts: z.boolean(),
  expiresAt: z.number().int().positive(),
});

type Response = ReturnType<typeof assess>;
type Listing = NonNullable<Response["listing"]>;
type Snapshot = {
  title: string;
  specs: Record<string, string>;
  priceNum: number | null;
  availability: Listing["availability"];
  observations: { price: number; ts: number }[];
  savedAt: number;
  lastVerified: number;
  lastAttempt: number;
  provenance: "synthetic-v1";
  watched: boolean;
  outcome: Response["outcome"];
};
type Decision =
  | Response["outcome"]
  | "denied"
  | "disabled"
  | "duplicate"
  | "missing"
  | "closed"
  | "updated"
  | "deleted"
  | "invalid";
export type DecisionResult = {
  outcome: Decision;
  alert?: "price" | "availability";
};
export interface Simulation {
  submit(command: unknown, now: number): DecisionResult;
  read(slot: number, now: number): Snapshot | undefined;
}

export function simulate(testScope: unknown = undefined): Simulation {
  const permission = scope.safeParse(testScope).data;
  const saved = new Map<number, Snapshot>();
  let preferences = { enabled: false, alerts: false, retentionDays: 30 };
  let revoked = false;
  let clock = 0;
  let resume = 0;
  let attempts: number[] = [];
  function sweep(now: number) {
    if (!Number.isSafeInteger(now) || now < clock || now < 1) return false;
    clock = now;
    attempts = attempts.filter((ts) => ts > now - DAY);
    if (!permission || permission.expiresAt <= now || revoked) {
      saved.clear();
      return false;
    }
    for (const [key, value] of saved)
      if (now - value.savedAt >= preferences.retentionDays * DAY)
        saved.delete(key);
    return true;
  }
  function submit(input: unknown, now: number): DecisionResult {
    if (!sweep(now)) return { outcome: "denied" };
    const command = event.safeParse(input).data;
    if (!command) return { outcome: "invalid" };
    if (command.type === "revoke") {
      revoked = true;
      saved.clear();
      attempts = [];
      return { outcome: "deleted" };
    }
    if (command.type === "preferences") {
      preferences = {
        enabled: command.enabled,
        alerts: command.alerts,
        retentionDays: Math.min(
          command.retentionDays,
          preferences.retentionDays,
        ),
      };
      if (!preferences.enabled)
        for (const item of saved.values()) item.watched = false;
      sweep(now);
      return { outcome: "updated" };
    }
    const key = command.slot;
    if (command.type === "forget") {
      saved.delete(key);
      return { outcome: "deleted" };
    }
    if (!preferences.enabled) return { outcome: "disabled" };
    const current = saved.get(key);
    if (command.type === "capture") {
      if (current) return { outcome: "duplicate" };
    } else {
      if (!current) return { outcome: "missing" };
      if (!permission?.monitor) return { outcome: "denied" };
      if (current.availability !== "active") return { outcome: "closed" };
      if (command.type === "watch") {
        current.watched = command.watch;
        return { outcome: "updated" };
      }
      if (!current.watched) return { outcome: "disabled" };
      if (now - current.lastAttempt < DAY) return { outcome: "rate_limited" };
    }
    if (now < resume || attempts.length >= 10)
      return { outcome: "rate_limited" };
    attempts.push(now);
    // Construct an inert identity solely to exercise the shared parser.
    const url = "https://www.avto.net/Ads/details.asp?id=" + (999900000 + key);
    const [status, markup] = fixtures[command.fixture];
    const response = assess({ ...current, url }, status, markup, now);
    // An ambiguous HTTP absence is not operator confirmation of removal.
    if (status === 404 || status === 410 || !response.listing) {
      const outcome =
        status === 404 || status === 410 ? "unknown" : response.outcome;
      if (current) Object.assign(current, { lastAttempt: now, outcome });
      if (outcome === "rate_limited") resume = now + DAY;
      if (outcome === "restricted") {
        preferences.enabled = false;
        for (const row of saved.values()) row.watched = false;
        revoked = true;
        saved.clear();
      }
      return { outcome };
    }
    const listing = response.listing;
    const active = listing.availability === "active";
    if (!current && !active) return { outcome: "closed" };
    const observations = current?.observations ?? [];
    if (
      active &&
      listing.priceNum != null &&
      observations.at(-1)?.price !== listing.priceNum
    )
      observations.push({ price: listing.priceNum, ts: now });
    const snapshot: Snapshot = {
      provenance: "synthetic-v1",
      savedAt: current?.savedAt ?? now,
      lastAttempt: now,
      lastVerified: now,
      outcome: response.outcome,
      watched: active && (current?.watched ?? false),
      observations,
      title: active ? listing.title : (current?.title ?? listing.title),
      availability: listing.availability,
      specs: active ? (listing.specs ?? {}) : (current?.specs ?? {}),
      priceNum: active
        ? (listing.priceNum ?? null)
        : (current?.priceNum ?? null),
    };
    saved.set(key, snapshot);
    const alert =
      preferences.alerts && permission?.alerts && current?.watched
        ? !active
          ? "availability"
          : response.outcome === "price_changed"
            ? "price"
            : undefined
        : undefined;
    return { outcome: response.outcome, alert };
  }
  return {
    submit,
    read: (slot, now) =>
      sweep(now) ? structuredClone(saved.get(slot)) : undefined,
  };
}
