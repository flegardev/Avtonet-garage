import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { simulate, DAY } from "./synthetic-provider";

const permission = {
  syntheticOnly: true,
  capture: true,
  monitor: true,
  alerts: true,
  expiresAt: 90 * DAY,
};
const prefs = {
  type: "preferences",
  enabled: true,
  alerts: true,
  retentionDays: 30,
};
const capture = { type: "capture", slot: 1, fixture: "initial", gesture: true };
const watch = { type: "watch", slot: 1, watch: true };
const check = (fixture: string) => ({ type: "check", slot: 1, fixture });
function enabled(scope = permission) {
  const sim = simulate(scope);
  sim.submit(prefs, 1);
  return sim;
}
function ready() {
  const sim = enabled();
  sim.submit(capture, 1);
  sim.submit(watch, 1);
  return sim;
}
describe("Synthetic provider, no real input or connected mode", () => {
  it("rejects absent, expired and invalid permissions", () => {
    for (const grant of [
      undefined,
      {},
      { ...permission, other: true },
      { ...permission, expiresAt: 1 },
      { ...permission, syntheticOnly: false },
    ]) {
      expect(simulate(grant).submit(capture, 1).outcome).toBe("denied");
    }
    expect(simulate(permission).submit(capture, 1).outcome).toBe("disabled");
  });
  it("rejects arbitrary HTML, URLs, profiles, bulk data and implicit capture", () => {
    const sim = enabled();
    for (const attempt of [
      { ...capture, html: "<h1>X</h1>" },
      { ...capture, url: "https://example.invalid" },
      { ...capture, fixture: "live" },
      { ...capture, slot: 17 },
      { ...capture, slot: [1, 2] },
      { ...capture, gesture: false },
    ]) {
      expect(sim.submit(attempt, 1).outcome).toBe("invalid");
    }
    expect(sim.read(1, 1)).toBeUndefined();
  });
  it("keeps a unique normalized snapshot without exposing mutable references", () => {
    const sim = enabled();
    expect(sim.submit(capture, 1).outcome).toBe("checked");
    expect(sim.submit({ ...capture, fixture: "discount" }, 2).outcome).toBe(
      "duplicate",
    );
    const record = sim.read(1, 3)!;
    expect(record).toMatchObject({
      watched: false,
      provenance: "synthetic-v1",
      specs: { mileage: "28000" },
      priceNum: 12500,
      availability: "active",
    });
    record.observations.length = 0;
    expect(sim.read(1, 4)?.observations).toEqual([{ price: 12500, ts: 1 }]);
  });
  it("separates watching, saving and alert consent", () => {
    const sim = enabled({ ...permission, monitor: false });
    expect(sim.submit(watch, 1).outcome).toBe("missing");
    sim.submit(capture, 1);
    expect(sim.submit(watch, 1).outcome).toBe("denied");
    const other = enabled({ ...permission, alerts: false });
    other.submit(capture, 1);
    expect(other.submit(check("discount"), DAY + 1).outcome).toBe("disabled");
    other.submit(watch, DAY + 1);
    expect(other.submit(check("discount"), DAY + 2).alert).toBeUndefined();
    other.submit({ ...prefs, enabled: false }, DAY + 2);
    expect(other.read(1, DAY + 2)?.watched).toBe(false);
  });
  it("distinguishes layout changes, reduced price and changed specs", () => {
    const sim = ready();
    expect(sim.submit(check("alternate"), DAY + 1).outcome).toBe("unchanged");
    expect(sim.read(1, DAY + 1)?.observations).toHaveLength(1);
    expect(sim.submit(check("changed"), 2 * DAY + 1).outcome).toBe(
      "listing_changed",
    );
    expect(sim.submit(check("discount"), 3 * DAY + 1)).toMatchObject({
      outcome: "price_changed",
      alert: "price",
    });
    expect(sim.read(1, 3 * DAY + 1)).toMatchObject({
      availability: "active",
      observations: [{ price: 12500 }, { price: 12490 }],
    });
  });
  it.each([
    ["drift", "unknown"],
    ["malformed", "parse_failed"],
    ["offline", "network_unavailable"],
    ["limited", "rate_limited"],
    ["ambiguous", "unknown"],
    ["gone", "unknown"],
  ])("preserves historical verification on %s", (fixture, outcome) => {
    const sim = ready();
    expect(sim.submit(check(fixture), DAY + 1)).toEqual({ outcome });
    expect(sim.read(1, DAY + 1)).toMatchObject({
      lastVerified: 1,
      lastAttempt: DAY + 1,
      priceNum: 12500,
    });
  });
  it.each(["removed", "sold", "expired"])(
    "closes %s records on explicit evidence",
    (fixture) => {
      const sim = ready();
      expect(sim.submit(check(fixture), DAY + 1).alert).toBe("availability");
      expect(sim.read(1, DAY + 1)).toMatchObject({
        availability: fixture,
        watched: false,
      });
      expect(sim.submit(check("initial"), 2 * DAY + 1).outcome).toBe("closed");
    },
  );
  it("enforces cooldown, rolling budget and monotonic clock", () => {
    const sim = ready();
    expect(sim.submit(check("discount"), DAY).outcome).toBe("rate_limited");
    sim.submit(check("limited"), DAY + 1);
    expect(sim.submit({ ...capture, slot: 2 }, DAY + 2).outcome).toBe(
      "rate_limited",
    );
    expect(sim.submit({ ...capture, slot: 2 }, 1).outcome).toBe("denied");
    for (let slot = 2; slot <= 11; slot++)
      expect(sim.submit({ ...capture, slot }, DAY * 2 + 1).outcome).toBe(
        "checked",
      );
    expect(sim.submit({ ...capture, slot: 12 }, DAY * 2 + 1).outcome).toBe(
      "rate_limited",
    );
    expect(sim.submit({ ...capture, slot: 12 }, DAY * 3 + 1).outcome).toBe(
      "checked",
    );
  });
  it("forgets saved state and purges on expiry, revocation or restriction", () => {
    const sim = ready();
    sim.submit({ type: "forget", slot: 1 }, 2);
    expect(sim.read(1, 2)).toBeUndefined();
    expect(sim.submit(check("discount"), DAY + 2).outcome).toBe("missing");
    for (const command of [{ type: "revoke" }, check("blocked")]) {
      const other = ready();
      other.submit(command, DAY + 1);
      expect(other.read(1, DAY + 1)).toBeUndefined();
      expect(other.submit(prefs, DAY + 2).outcome).toBe("denied");
    }
    const short = enabled({ ...permission, expiresAt: 100 });
    short.submit(capture, 1);
    expect(short.read(1, 100)).toBeUndefined();
  });
  it("never extends the retention deadline on refresh", () => {
    const sim = ready();
    sim.submit({ ...prefs, retentionDays: 2 }, 2);
    sim.submit(check("discount"), DAY + 1);
    expect(sim.read(1, DAY + 1)).toBeDefined();
    expect(sim.read(1, 2 * DAY + 1)).toBeUndefined();
  });
  it("keeps the production source boundary and MV3 manifest closed", () => {
    const manifest = JSON.parse(readFileSync("public/manifest.json", "utf8"));
    for (const key of [
      "background",
      "host_permissions",
      "content_scripts",
      "optional_permissions",
      "optional_host_permissions",
    ])
      expect(manifest).not.toHaveProperty(key);
    expect(manifest.permissions.sort()).toEqual(["sidePanel", "storage"]);
    expect(manifest.content_security_policy.extension_pages).toContain(
      "connect-src 'none'",
    );
    for (const name of readdirSync("src/v2", {
      recursive: true,
      encoding: "utf8",
    })) {
      if (!/\.tsx?$/.test(name) || name === "avtonet.ts") continue;
      expect(readFileSync(resolve("src/v2", name), "utf8"), name).not.toMatch(
        /['"][^'"\r\n]*(?:\/tests\/|\/avtonet(?:\.ts)?['"]|synthetic-provider|parse5)/,
      );
    }
  });
});
