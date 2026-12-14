import { z } from "zod";

// MV3 forbids generated functions, including schema JIT compilation.
z.config({ jitless: true });

export const MAX_BACKUP_BYTES = 12 * 1024 * 1024;
const invalid = () =>
  new Error(
    "Neveljavni podatki garaže. Preverite različico, naslove oglasov in podvojene zapise.",
  );
const validKey = (s: string) =>
  !Object.hasOwn(Object.prototype, s) && s !== "prototype";
// Routed identifiers must be safe to pass through encodeURIComponent.
const id = z
  .string()
  .min(1)
  .max(256)
  .refine((s) => s.trim().length > 0)
  .refine(validKey)
  .refine((s) => !/[\uD800-\uDFFF]/u.test(s));
const text = z.string().max(100_000);
const amount = z.number().finite().min(0).max(10_000_000);
const timestamp = z.number().int().min(0).max(8_640_000_000_000_000);
const day = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine(
    (s) =>
      Number.isFinite(Date.parse(s)) &&
      new Date(s).toISOString().slice(0, 10) === s,
  );
function safeLink(value: string) {
  try {
    const url = new URL(value);
    return (
      ["http:", "https:"].includes(url.protocol) &&
      !url.username &&
      !url.password &&
      !url.port &&
      (url.hostname === "avto.net" || url.hostname.endsWith(".avto.net"))
    );
  } catch {
    return false;
  }
}
function listingKey(value?: string) {
  if (!value) return;
  if (!safeLink(value)) throw invalid();
  const url = new URL(value);
  const listing = [...url.searchParams].find(
    ([name]) => name.toLowerCase() === "id",
  )?.[1];
  if (listing) return "id:" + listing;
  url.hash = "";
  return url.href;
}

// Don't strand a legacy collection that already contains duplicates.
// Check only newly inserted or changed URLs against all retained vehicles.
function checkAdditions(
  current: Map<string, string | undefined>,
  vehicles: Vehicle[],
) {
  const unchanged = (v: Vehicle) =>
    current.has(v.id) && current.get(v.id) === v.url;
  if (vehicles.every(unchanged)) return;
  const seen = new Set(
    vehicles.filter(unchanged).map((v) => listingKey(v.url)),
  );
  for (const v of vehicles) {
    if (unchanged(v)) continue;
    const key = listingKey(v.url);
    if (!key) continue;
    if (seen.has(key)) throw new Error("Vozilo s tem oglasom je že v garaži.");
    seen.add(key);
  }
}

const expense = z.looseObject({
  amount,
  note: text,
  date: day,
  category: text.optional(),
  km: amount.optional(),
  quantity: amount.optional(),
});
const ownership = z.looseObject({
  expenses: z.array(expense),
  nextService: day.or(z.literal("")).default(""),
  schedule: z.array(z.looseObject({ label: text, date: day })).optional(),
});
const folder = z.looseObject({
  id,
  name: text,
  color: z
    .string()
    .regex(/^#[0-9a-f]{6}$/i)
    .default("#f47920"),
  locked: z.boolean().default(false),
});
const notice = z.looseObject({
  id,
  message: text,
  read: z.boolean().default(false),
  createdAt: timestamp,
  vehicleId: id.optional(),
  type: text.optional(),
  oldPrice: amount.nullish(),
  newPrice: amount.nullish(),
});
const settings = z.looseObject({
  templates: z
    .array(
      z.looseObject({
        name: text.min(1),
        make: text,
        model: text,
        specs: z.record(z.string(), text),
      }),
    )
    .optional(),
  theme: text.optional(),
  trackViews: z.boolean().optional(),
  compare: z.array(id).max(4).optional(),
  notificationsEnabled: z.boolean().default(true),
  priceThreshold: amount.optional(),
  checkIntervalMinutes: z.number().finite().optional(),
  lastChecked: timestamp.nullish(),
});

const vehicleFields = z.looseObject({
  id,
  title: text,
  url: z
    .string()
    .max(16_384)
    .refine((s) => !s || safeLink(s))
    .optional(),
  folderId: id.default("all"),
  savedAt: timestamp.default(0),
  buyerNotes: text.default(""),
  buyerChecklist: z.array(z.number().int().nonnegative()).default([]),
  images: z.array(text).default([]),
  photo: z
    .string()
    .max(2_000_000)
    .regex(/^data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/]+=*$/)
    .optional(),
  description: text.optional(),
  equipment: z.array(text).default([]),
  mileage: text.optional(),
  specs: z.record(z.string(), text).default({}),
  priceNum: amount.nullish(),
  price: text.optional(),
  priceHistory: z
    .array(z.looseObject({ price: amount, ts: timestamp }))
    .default([]),
  targetPrice: amount.optional(),
  evidence: text.optional(),
  availability: text.refine(validKey).optional(),
  make: text.optional(),
  model: text.optional(),
  generation: text.optional(),
  trim: text.optional(),
  category: text.optional(),
  firstRegistration: text.optional(),
  priceConditions: text.optional(),
  sellerType: text.optional(),
  priority: text.optional(),
  stage: text.optional(),
  vin: text.optional(),
  financePrice: amount.optional(),
  rating: z.number().int().min(0).max(5).optional(),
  viewedAt: timestamp.optional(),
  favorite: z.boolean().optional(),
  archived: z.boolean().optional(),
  tags: z.array(text).optional(),
  costs: z.record(z.string(), amount).optional(),
  inspection: z
    .array(
      z.looseObject({
        label: text,
        result: text,
        note: text,
        repair: amount,
      }),
    )
    .optional(),
  maxBudget: amount.optional(),
  negotiationNotes: text.optional(),
  sellerMessage: text.optional(),
  lastAttempt: timestamp.optional(),
  lastVerified: timestamp.optional(),
  outcome: text.optional(),
  status: text.optional(),
  lastChecked: timestamp.nullish(),
  firstObserved: timestamp.optional(),
  lastObserved: timestamp.optional(),
  provenance: text.optional(),
  sellerInfo: z
    .looseObject({
      name: text.optional(),
      type: text.optional(),
      phone: text.optional(),
      location: text.optional(),
    })
    .nullish(),
});

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}
// The 1.x parser included an array among the textual spec fields.
// Retain those original key/value pairs separately for round trips.
export const vehicleSchema = z.preprocess((value) => {
  if (
    !isObject(value) ||
    !isObject(value.specs) ||
    !Array.isArray(value.specs.rawPairs)
  )
    return value;
  const { rawPairs, ...specs } = value.specs;
  return { ...value, specs, legacySpecPairs: rawPairs };
}, vehicleFields);

const defaults = [
  { id: "all", name: "Vsa vozila", color: "#f47920", locked: true },
  { id: "favourites", name: "Priljubljeni", color: "#f59e0b", locked: false },
];
const garageSchema = z.object({
  revision: z.string().optional(),
  vehicles: z.array(vehicleSchema).max(10_000),
  settings: settings.default({ notificationsEnabled: true }),
  folders: z.array(folder).default([]),
  notifications: z.array(notice).default([]),
  ownership: z.record(id, ownership).default({}),
});
export type Garage = z.infer<typeof garageSchema> & {
  importReport?: { added: number; skipped: number };
};
export type Vehicle = z.infer<typeof vehicleFields>;
export type Folder = z.infer<typeof folder>;
export type Expense = z.infer<typeof expense>;
export type OwnershipRecord = z.infer<typeof ownership>;

export type Launcher = {
  theme: string;
  count: number;
  recent: { id: string; title: string; priceNum: number | null }[];
  compareCount: number;
  activity: string;
};

/** Derived cache. Do not copy notes, photos, links or seller data to the popup. */
export function summary(g: Garage): Launcher {
  const recent: Vehicle[] = [];
  const compared = new Set(g.settings.compare);
  let compareCount = 0;
  for (const v of g.vehicles) {
    if (compared.has(v.id)) compareCount++;
    if (recent.length === 3 && v.savedAt <= recent[2].savedAt) continue;
    recent.push(v);
    recent.sort((a, b) => b.savedAt - a.savedAt);
    if (recent.length > 3) recent.pop();
  }
  const unread = g.notifications.filter((n) => !n.read).length;
  return {
    count: g.vehicles.length,
    theme: g.settings.theme === "light" ? "light" : "dark",
    compareCount,
    recent: recent.map(({ id, title, priceNum }) => ({
      id,
      title: title.slice(0, 160),
      priceNum: priceNum ?? null,
    })),
    activity: unread
      ? "Neprebrana obvestila · " + unread
      : recent[0]?.savedAt
        ? "Zadnji vnos · " +
          new Date(recent[0].savedAt).toLocaleDateString("sl-SI")
        : "Ni novih obvestil",
  };
}

function unique(items: { id: string }[]) {
  const keys = new Set(items.map((item) => item.id));
  if (keys.size !== items.length) throw invalid();
  return keys;
}

function normalize(data: unknown): Garage {
  const parsed = garageSchema.safeParse(data);
  if (!parsed.success) throw invalid();
  const g = parsed.data;
  unique(g.vehicles);
  unique(g.notifications);
  const folders = unique(g.folders);
  g.folders.unshift(
    ...defaults.filter((f) => !folders.has(f.id)).map((f) => ({ ...f })),
  );
  for (const v of g.vehicles) {
    if (!Object.hasOwn(v.specs, "mileage") && v.mileage)
      v.specs.mileage = v.mileage;
    if (!v.sellerType && v.sellerInfo?.type) v.sellerType = v.sellerInfo.type;
    v.favorite ??= v.folderId === "favourites";
    v.availability ??=
      v.status === "price_change"
        ? "active"
        : ["active", "sold", "removed"].includes(v.status ?? "")
          ? v.status
          : "unknown";
    // A previous check could have failed. Never infer lastVerified from lastChecked.
    if (!v.priceHistory.length && v.priceNum != null && v.savedAt) {
      v.priceHistory.push({ price: v.priceNum, ts: v.savedAt });
    }
    if (v.priceHistory.some((p, i, h) => i > 0 && h[i - 1].ts > p.ts)) {
      v.priceHistory.sort((a, b) => a.ts - b.ts);
    }
    const first = v.priceHistory[0];
    const last = v.priceHistory.at(-1);
    if (first) v.firstObserved ??= first.ts;
    if (last) v.lastObserved ??= last.ts;
  }
  return g;
}

const keys = [
  "ag_vehicles",
  "ag_folders",
  "ag_settings",
  "ag_notifications",
  "ag_ownership",
  "ag_schema",
  "ag_revision",
];
async function readRaw(): Promise<Record<string, unknown>> {
  return chrome.storage.local.get(keys);
}
function decode(raw: Record<string, unknown>): Garage {
  if (raw.ag_schema !== undefined && raw.ag_schema !== 1 && raw.ag_schema !== 2)
    throw invalid();
  // Every revisioned batch must include all five original keys. Do not write
  // default values over a partially restored or interrupted revision.
  if (
    "ag_revision" in raw &&
    (raw.ag_schema !== 2 ||
      typeof raw.ag_revision !== "string" ||
      keys.some((key) => raw[key] === undefined))
  )
    throw invalid();
  return normalize({
    revision: raw.ag_revision ?? "legacy",
    vehicles: Object.hasOwn(raw, "ag_vehicles") ? raw.ag_vehicles : [],
    folders: raw.ag_folders,
    settings: raw.ag_settings,
    notifications: raw.ag_notifications,
    ownership: raw.ag_ownership,
  });
}
// onChanged already carries the collection. Only use that copy for display,
// and only if the other domains still belong to the same storage revision.
export type VehicleChange = { vehicles: unknown; revision: unknown };
export async function load(change?: VehicleChange): Promise<Garage> {
  if (change && Array.isArray(change.vehicles)) {
    const metadata = await chrome.storage.local.get(
      keys.filter((k) => k !== "ag_vehicles"),
    );
    if (metadata.ag_revision === change.revision)
      return decode({ ...metadata, ag_vehicles: change.vehicles });
  }
  return decode(await readRaw());
}

async function commit(g: Garage) {
  g.revision = crypto.randomUUID();
  try {
    await chrome.storage.local.set({
      ag_schema: 2,
      ag_revision: g.revision,
      ag_launcher: summary(g),
      ag_vehicles: g.vehicles,
      ag_folders: g.folders,
      ag_settings: g.settings,
      ag_notifications: g.notifications,
      ag_ownership: g.ownership,
    });
  } catch {
    throw new Error(
      "Shranjevanje ni uspelo. Preverite prostor v brskalniku in izvozite varnostno kopijo.",
    );
  }
  return g;
}
async function locked(write: () => Promise<Garage>): Promise<Garage> {
  return await navigator.locks.request("ag-storage-write", write);
}

function observe(g: Garage, v: Vehicle, previous: number | null | undefined) {
  const current = v.priceNum;
  if (current === previous) return;
  if (current == null) {
    delete v.price;
    return;
  }
  const ts = Date.now();
  const last = v.priceHistory.at(-1);
  if (last?.price !== current) v.priceHistory.push({ price: current, ts });
  v.lastObserved = v.priceHistory.at(-1)?.ts;
  v.firstObserved ??= v.priceHistory[0]?.ts;
  v.price = current.toLocaleString("sl-SI") + " €";
  if (!g.settings.notificationsEnabled) return;
  const target =
    v.targetPrice != null &&
    current <= v.targetPrice &&
    (previous == null || previous > v.targetPrice);
  const drop =
    previous != null &&
    current < previous &&
    Math.round(previous * 100) - Math.round(current * 100) >=
      Math.round((g.settings.priceThreshold ?? 0) * 100);
  if (!target && !drop) return;
  g.notifications.unshift({
    id: crypto.randomUUID(),
    read: false,
    createdAt: ts,
    vehicleId: v.id,
    type: target ? "target" : "price_change",
    message: [
      v.title.slice(0, 400),
      target ? "Dosežena ciljna cena" : "Znižanje cene",
      v.price,
    ].join(" · "),
    oldPrice: previous ?? null,
    newPrice: current,
  });
}

// Mutators are synchronous. Apply only the changed fields to the fresh draft.
export function update(mutator: (draft: Garage) => void): Promise<Garage> {
  return locked(async () => {
    const draft = await load();
    const prices = new Map(draft.vehicles.map((v) => [v.id, v.priceNum]));
    const urls = new Map(draft.vehicles.map((v) => [v.id, v.url]));
    const mileages = new Map(
      draft.vehicles.map((v) => [v.id, v.specs.mileage]),
    );
    await mutator(draft);
    checkAdditions(urls, draft.vehicles);
    for (const v of draft.vehicles) {
      if (mileages.has(v.id) && v.specs.mileage !== mileages.get(v.id)) {
        if (v.specs.mileage) v.mileage = v.specs.mileage;
        else delete v.mileage;
      }
      observe(draft, v, prices.get(v.id));
    }
    return commit(normalize(draft));
  });
}

export function reset(expectedRevision?: string) {
  return locked(async () => {
    const current = await load();
    if (expectedRevision !== undefined && current.revision !== expectedRevision)
      throw new Error(
        "Garaža se je medtem spremenila. Pred izbrisom znova preverite podatke.",
      );
    return commit(normalize({ vehicles: [] }));
  });
}

export async function exportBackup() {
  const raw = await readRaw();
  try {
    const garage = decode(raw);
    delete garage.revision;
    return JSON.stringify({
      ...garage,
      version: 2,
      exportedAt: new Date().toISOString(),
    });
  } catch {
    // Recovery only. Never reinterpret unreadable records as an empty garage.
    return JSON.stringify({ recovery: true, raw });
  }
}

function inspect(value: unknown, depth = 0) {
  if (depth > 24 || (typeof value === "number" && !Number.isFinite(value)))
    throw invalid();
  if (Array.isArray(value)) {
    if (value.length > 100_000) throw invalid();
    for (const item of value) inspect(item, depth + 1);
  } else if (value && typeof value === "object") {
    for (const key of Object.keys(value)) {
      if (!validKey(key)) throw invalid();
      inspect((value as Record<string, unknown>)[key], depth + 1);
    }
  }
}

// Backups contain JPEG thumbnails made by the editor. Bound decoded pixels
// before any browser image decoding. This only inspects the marker structure.
function checkThumbnail(photo: string) {
  let bytes: string;
  try {
    bytes = atob(photo.slice("data:image/jpeg;base64,".length));
  } catch {
    throw invalid();
  }
  const word = (i: number) =>
    bytes.charCodeAt(i) * 256 + bytes.charCodeAt(i + 1);
  if (word(0) !== 0xffd8 || word(bytes.length - 2) !== 0xffd9) throw invalid();
  let frame = false;
  for (let offset = 2; offset + 4 < bytes.length;) {
    if (bytes.charCodeAt(offset) !== 0xff) throw invalid();
    const marker = bytes.charCodeAt(offset + 1);
    const size = word(offset + 2);
    if (size < 2 || offset + 2 + size > bytes.length - 2) throw invalid();
    if (marker === 0xc0 || marker === 0xc2) {
      const height = word(offset + 5),
        width = word(offset + 7);
      if (
        frame ||
        size < 11 ||
        !height ||
        !width ||
        height > 4096 ||
        width > 4096
      )
        throw invalid();
      frame = true;
    }
    if (marker === 0xda && frame && size >= 8) return;
    offset += 2 + size;
  }
  throw invalid();
}

export async function importBackup(input: string): Promise<Garage> {
  if (
    input.length > MAX_BACKUP_BYTES ||
    new TextEncoder().encode(input).byteLength > MAX_BACKUP_BYTES
  )
    throw new Error("Varnostna kopija presega 12 MiB.");
  let data: unknown;
  try {
    data = JSON.parse(input);
  } catch {
    throw invalid();
  }
  if (
    !isObject(data) ||
    (data.version !== 1 && data.version !== 2) ||
    !Array.isArray(data.vehicles) ||
    data.vehicles.length > 10_000
  )
    throw invalid();
  inspect(data);
  const incoming = normalize(data);
  for (const v of incoming.vehicles) if (v.photo) checkThumbnail(v.photo);
  return merge(
    incoming,
    data.settings !== undefined,
    data.folders !== undefined,
  );
}

export function mergeVehicles(vehicles: Vehicle[]): Promise<Garage> {
  return merge(normalize({ vehicles }), false, false);
}

function merge(
  incoming: Garage,
  restoreSettings: boolean,
  restoreFolders: boolean,
): Promise<Garage> {
  return locked(async () => {
    const g = await load();
    const ids = unique(g.vehicles);
    const folders = unique(g.folders);
    const notifications = unique(g.notifications);
    const emptySettings =
      JSON.stringify(g.settings) === JSON.stringify(settings.parse({}));
    let restored = false;
    if (
      !ids.size &&
      !notifications.size &&
      !Object.keys(g.ownership).length &&
      folders.size === 2 &&
      JSON.stringify(g.folders) === JSON.stringify(defaults)
    ) {
      if (restoreSettings && emptySettings) {
        g.settings = incoming.settings;
        restored = true;
      }
      if (restoreFolders) {
        g.folders = incoming.folders;
        restored = true;
      }
    } else {
      g.folders.push(...incoming.folders.filter((f) => !folders.has(f.id)));
    }
    const urls = new Map(g.vehicles.map((v) => [v.id, v.url]));
    g.vehicles.push(...incoming.vehicles.filter((v) => !ids.has(v.id)));
    checkAdditions(urls, g.vehicles);
    g.notifications.push(
      ...incoming.notifications.filter((n) => !notifications.has(n.id)),
    );
    const newOwnership = Object.keys(incoming.ownership).some(
      (key) => !Object.hasOwn(g.ownership, key),
    );
    g.ownership = { ...incoming.ownership, ...g.ownership };
    const added = g.vehicles.length - ids.size;
    const changed =
      added ||
      restored ||
      newOwnership ||
      folders.size !== g.folders.length ||
      notifications.size !== g.notifications.length;
    const result = changed ? await commit(normalize(g)) : g;
    result.importReport = { added, skipped: incoming.vehicles.length - added };
    return result;
  });
}
