import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  MAX_BACKUP_BYTES,
  load,
  update,
  importBackup,
  exportBackup,
  reset,
  vehicleSchema,
} from "../src/v2/store";

// Synthetic storage fixture. Match the shape of the v1.1 release tag and 1.2 candidate.
const car = {
  id: "avto_1",
  title: "Preizkus",
  url: "https://www.avto.net/Ads/details.asp?id=1",
  folderId: "favourites",
  savedAt: 100,
  status: "price_change",
  lastChecked: 200,
  priceNum: 9990,
  buyerNotes: "Ne izbriši",
  buyerChecklist: [1, 3],
  sellerInfo: { name: "Vzorec", type: "dealer" },
  specs: { fuel: "Dizel", rawPairs: [{ label: "Gorivo", value: "Dizel" }] },
  images: ["https://example.test/no-fetch.jpg"],
  customField: "retained",
};
const versionOne = {
  version: 1,
  vehicles: [car],
  settings: { notificationsEnabled: false, checkIntervalMinutes: 42 },
  folders: [{ id: "mine", name: "Moja mapa", color: "#123456", locked: false }],
  notifications: [
    { id: "n1", message: "Preizkusno sporočilo", read: false, createdAt: 200 },
  ],
  ownership: {
    avto_1: {
      expenses: [{ amount: 10.23, note: "Olje", date: "2026-02-01" }],
      nextService: "2027-01-19",
    },
  },
};
let raw: Record<string, unknown>;
const set = vi.fn(async (values: Record<string, unknown>) => {
  Object.assign(raw, structuredClone(values));
});

beforeEach(() => {
  raw = {};
  set.mockClear();
  vi.stubGlobal("chrome", {
    storage: { local: { get: async () => structuredClone(raw), set } },
  });
  let tail: Promise<unknown> = Promise.resolve();
  vi.stubGlobal("navigator", {
    locks: {
      request: (name: string, run: () => Promise<unknown>) => {
        expect(name).toBe("ag-storage-write");
        const next = tail.then(run, run);
        tail = next;
        return next;
      },
    },
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe("legacy records and recovery", () => {
  it("uses a read-only upgrade, separates price events from availability and preserves raw pairs", async () => {
    raw = { ag_vehicles: [car] };
    const first = await load();
    expect(set).not.toHaveBeenCalled();
    expect(first.vehicles[0]).toMatchObject({
      availability: "active",
      favorite: true,
      sellerType: "dealer",
      customField: "retained",
      legacySpecPairs: car.specs.rawPairs,
      priceHistory: [{ price: 9990, ts: 100 }],
    });
    expect(first.vehicles[0]?.lastVerified).toBeUndefined();
    await update(() => {});
    expect(raw.ag_schema).toBe(2);
    expect(await load()).toEqual(first);
  });
  it("preserves all five domains, including settings, through reset and a repeated restore", async () => {
    const initial = await importBackup(JSON.stringify(versionOne));
    expect(initial.settings).toEqual(versionOne.settings);
    expect(initial.ownership).toEqual(versionOne.ownership);
    expect(initial.notifications).toEqual(versionOne.notifications);
    expect(initial.folders).toContainEqual(versionOne.folders[0]);
    expect(initial.vehicles[0]).toMatchObject({
      buyerNotes: car.buyerNotes,
      buyerChecklist: [1, 3],
    });
    const copy = await exportBackup();
    expect(JSON.parse(copy).version).toBe(2);
    expect((await reset()).vehicles).toEqual([]);
    expect(await importBackup(copy)).toEqual(initial);
    expect(await importBackup(copy)).toEqual(initial);
  });
  it("keeps local edits and merges missing cars only", async () => {
    await importBackup(JSON.stringify(versionOne));
    await update((g) => {
      g.vehicles[0]!.buyerNotes = "Moje";
      g.ownership.avto_1!.expenses[0]!.amount = 32;
      g.settings.theme = "dark";
    });
    const result = await importBackup(
      JSON.stringify({
        ...versionOne,
        vehicles: [car, { id: "two", title: "Drugi" }],
      }),
    );
    expect(result.vehicles).toHaveLength(2);
    expect(result.vehicles[0]!.buyerNotes).toBe("Moje");
    expect(result.ownership.avto_1!.expenses[0]!.amount).toBe(32);
    expect(result.settings.theme).toBe("dark");
  });
  it("never truncates the previous 100 observations when adding another", async () => {
    raw.ag_vehicles = [
      {
        ...car,
        priceHistory: Array.from({ length: 100 }, (_, i) => ({
          ts: i,
          price: 10089 - i,
        })),
      },
    ];
    const g = await update((d) => {
      d.vehicles[0]!.priceNum = 9900;
    });
    expect(g.vehicles[0]!.priceHistory).toHaveLength(101);
    expect(g.vehicles[0]!.priceHistory[0]).toEqual({ ts: 0, price: 10089 });
  });
  it("does not invent a price for an empty listing", async () => {
    raw.ag_vehicles = [{ ...car, priceNum: null }];
    expect((await load()).vehicles[0]!.priceHistory).toEqual([]);
  });
  it("refuses to mutate a newer or corrupt schema and preserves a recovery copy", async () => {
    for (const data of [
      { ag_schema: 3 },
      { ag_vehicles: null },
      { ag_vehicles: {} },
    ]) {
      raw = data;
      await expect(update(() => {})).rejects.toThrow();
      expect(JSON.parse(await exportBackup())).toEqual({ recovery: true, raw });
      expect(set).not.toHaveBeenCalled();
    }
  });
});

describe("write serialization and prices", () => {
  it("retains concurrent price, expense and note edits with one batch per operation", async () => {
    raw.ag_vehicles = [car];
    await Promise.all([
      update((g) => {
        g.vehicles[0]!.buyerNotes = "Urejeno";
      }),
      update((g) => {
        g.vehicles[0]!.priceNum = 9989;
      }),
      update((g) => {
        g.ownership = versionOne.ownership;
      }),
    ]);
    const result = await load();
    expect(result.vehicles[0]).toMatchObject({
      buyerNotes: "Urejeno",
      priceNum: 9989,
      availability: "active",
    });
    expect(result.notifications[0]).toMatchObject({
      type: "price_change",
      oldPrice: 9990,
      newPrice: 9989,
    });
    expect(result.ownership).toEqual(versionOne.ownership);
    expect(set).toHaveBeenCalledTimes(3);
  });
  it("collects changes independently of alerts and suppresses duplicate prices", async () => {
    await update((g) => {
      g.settings.priceThreshold = 500;
      g.vehicles.push(vehicleSchema.parse({ ...car, targetPrice: 9985 }));
    });
    for (const price of [9989, 9989, 9985, 9984])
      await update((g) => {
        g.vehicles[0]!.priceNum = price;
      });
    const g = await load();
    expect(g.vehicles[0]!.priceHistory.map((p) => p.price)).toEqual([
      9990, 9989, 9985, 9984,
    ]);
    expect(g.notifications).toHaveLength(1);
    expect(g.notifications[0]?.type).toBe("target");
    await update((d) => {
      d.settings.notificationsEnabled = false;
      d.vehicles[0]!.priceNum = 8000;
    });
    expect((await load()).notifications).toHaveLength(1);
  });
  it("reports quota failure without optimistic success or poisoned lock", async () => {
    raw.ag_vehicles = [car];
    set.mockRejectedValueOnce(new Error("quota"));
    await expect(reset()).rejects.toThrow(/prostor/);
    expect(raw.ag_vehicles).toEqual([car]);
    await reset();
    expect(raw.ag_vehicles).toEqual([]);
  });
  it("rejects a second save with the same listing ID and different tracking parameters", async () => {
    raw.ag_vehicles = [car];
    await expect(
      update((g) =>
        g.vehicles.push(
          vehicleSchema.parse({
            ...car,
            id: "new",
            url: car.url + "&ref=demo",
          }),
        ),
      ),
    ).rejects.toThrow(/že/);
    expect(set).not.toHaveBeenCalled();
  });
});

describe("untrusted JSON", () => {
  it.each([
    "{",
    "{}",
    '{"version":1,"vehicles":[],"__proto__":{}}',
    JSON.stringify({ ...versionOne, version: 3 }),
    JSON.stringify({ ...versionOne, vehicles: [car, car] }),
    JSON.stringify({
      ...versionOne,
      ownership: {
        avto_1: { expenses: [{ note: "X", amount: 1, date: "2025-02-29" }] },
      },
    }),
    ...[
      { id: "constructor" },
      { id: "\ud800" },
      { availability: "__proto__" },
      { rating: 99 },
      { priceNum: -5 },
      { title: {} },
      { url: "javascript:alert(1)" },
      { url: "https://avto.net.invalid/x" },
      { url: "https://user@www.avto.net" },
      { photo: "data:image/svg+xml;base64,Zg==" },
      { buyerChecklist: [{}] },
    ].map((patch) =>
      JSON.stringify({ ...versionOne, vehicles: [{ ...car, ...patch }] }),
    ),
  ])("rejects malformed or unsafe backup %# before writes", async (input) => {
    await expect(importBackup(input)).rejects.toThrow();
    expect(set).not.toHaveBeenCalled();
  });
  it("enforces upload byte limits before parsing", async () => {
    await expect(
      importBackup("č".repeat(MAX_BACKUP_BYTES / 2 + 1)),
    ).rejects.toThrow(/12 MiB/);
    expect(set).not.toHaveBeenCalled();
  });
});
