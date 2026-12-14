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
    expect(await load()).toEqual({ ...first, revision: raw.ag_revision });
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
    const restored = await importBackup(copy);
    expect(restored).toEqual({ ...initial, revision: restored.revision });
    expect(await importBackup(copy)).toEqual({
      ...restored,
      importReport: { added: 0, skipped: 1 },
    });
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

describe("revisioned storage", () => {
  it("writes a bounded launcher and revision in the same commit without notes or contact data", async () => {
    raw.ag_vehicles = [1, 4, 3, 2, 5].map((i) => ({
      ...car,
      id: "car" + i,
      title: "Test " + i,
      url: undefined,
      savedAt: i,
      priceNum: i === 5 ? null : 0,
    }));
    const g = await update((d) => {
      d.settings.theme = "light";
      d.settings.compare = ["car5", "missing"];
    });
    expect(set).toHaveBeenCalledTimes(1);
    expect(raw.ag_revision).toEqual(g.revision);
    expect(raw.ag_launcher).toMatchObject({
      count: 5,
      theme: "light",
      compareCount: 1,
      recent: [
        { id: "car5", title: "Test 5", priceNum: null },
        { id: "car4", priceNum: 0 },
        { id: "car3", priceNum: 0 },
      ],
    });
    const text = JSON.stringify(raw.ag_launcher);
    for (const secret of [car.buyerNotes, car.sellerInfo.name, car.images[0]!])
      expect(text).not.toContain(secret);
    const copy = JSON.parse(await exportBackup());
    expect(copy).not.toHaveProperty("revision");
    expect(copy).not.toHaveProperty("ag_launcher");
    await reset(g.revision);
    expect(raw.ag_launcher).toMatchObject({
      count: 0,
      compareCount: 0,
      recent: [],
    });
  });
  it("leaves revision and launcher unchanged on interrupted migration or failed writes", async () => {
    raw.ag_vehicles = [car];
    const before = structuredClone(raw);
    set.mockRejectedValueOnce(new Error("quota"));
    await expect(update(() => {})).rejects.toThrow();
    expect(raw).toEqual(before);
    await update(() => {});
    const after = structuredClone(raw);
    set.mockRejectedValueOnce(new Error("quota"));
    await expect(
      update((g) => {
        g.vehicles = [];
      }),
    ).rejects.toThrow();
    expect(raw).toEqual(after);
    delete raw.ag_launcher;
    expect((await load()).vehicles).toHaveLength(1);
    await update(() => {});
    expect(raw.ag_launcher).toMatchObject({ count: 1 });
  });
  it("blocks partial revisioned storage and preserves surviving data for offline repair", async () => {
    await importBackup(JSON.stringify(versionOne));
    delete raw.ag_ownership;
    await expect(load()).rejects.toThrow();
    await expect(reset()).rejects.toThrow();
    expect(JSON.parse(await exportBackup())).toEqual({ recovery: true, raw });
    expect(set).toHaveBeenCalledTimes(1);
  });
  it("blocks stale reset after another context commits", async () => {
    const initial = await load();
    await update((g) => {
      g.vehicles.push(vehicleSchema.parse(car));
    });
    await expect(reset(initial.revision)).rejects.toThrow(/spremenila/);
    expect((await load()).vehicles).toHaveLength(1);
  });
  it("preserves templates and settings in a partial restore", async () => {
    const templates = [
      {
        name: "Vzorec",
        make: "Škoda",
        model: "Octavia",
        specs: { year: "2020" },
      },
    ];
    await update((g) => {
      g.settings.templates = templates;
    });
    const result = await importBackup(
      JSON.stringify({ version: 2, vehicles: [car] }),
    );
    expect(result.settings.templates).toEqual(templates);
    const backup = await exportBackup();
    await reset();
    expect((await importBackup(backup)).settings.templates).toEqual(templates);
  });
  it("keeps historical events but never revives cleared mileage or current price", async () => {
    raw.ag_vehicles = [{ ...car, mileage: "85.000 km", price: "9.990 €" }];
    await update((g) => {
      g.vehicles[0]!.specs.mileage = "";
      g.vehicles[0]!.priceNum = null;
    });
    const v = (await load()).vehicles[0]!;
    expect(v.mileage).toBeUndefined();
    expect(v.specs.mileage).toBe("");
    expect(v.price).toBeUndefined();
    expect(v.priceNum).toBeNull();
    expect(v.priceHistory).toEqual([{ price: 9990, ts: 100 }]);
  });
  it("uses integer cents for threshold alerts and sorts historical observations", async () => {
    raw.ag_vehicles = [
      {
        ...car,
        priceNum: 1.15,
        priceHistory: [
          { price: 1.15, ts: 200 },
          { price: 1.17, ts: 100 },
        ],
      },
    ];
    const next = await update((d) => {
      d.settings.priceThreshold = 0.01;
      d.vehicles[0]!.priceNum = 1.14;
    });
    expect(next.notifications).toHaveLength(1);
    expect(next.vehicles[0]!.priceHistory.map((p) => p.price)).toEqual([
      1.17, 1.15, 1.14,
    ]);
  });
  it("rejects forged JPEG thumbnails and nested prototype keys", async () => {
    for (const photo of [
      "data:image/jpeg;base64,/9j/AAAA",
      "data:image/jpeg;base64,/9j/2Q==",
    ]) {
      await expect(
        importBackup(
          JSON.stringify({ version: 2, vehicles: [{ ...car, photo }] }),
        ),
      ).rejects.toThrow();
    }
    await expect(
      importBackup(
        '{"version":2,"vehicles":[],"settings":{"templates":[{"specs":{"__proto__":{}}}]}}',
      ),
    ).rejects.toThrow();
    expect(set).not.toHaveBeenCalled();
  });
  it("merges ten thousand synthetic rows and rejects one more without truncating records", async () => {
    const vehicles = Array.from({ length: 10_000 }, (_, i) => ({
      id: "v" + i,
      title: "Test " + i,
      savedAt: i,
    }));
    const g = await importBackup(JSON.stringify({ version: 2, vehicles }));
    expect(g.vehicles).toHaveLength(10_000);
    expect(raw.ag_launcher).toMatchObject({ count: 10_000 });
    expect(JSON.parse(await exportBackup()).vehicles).toHaveLength(10_000);
    vehicles.push({ id: "extra", title: "Test", savedAt: 1 });
    await expect(
      importBackup(JSON.stringify({ version: 2, vehicles })),
    ).rejects.toThrow();
    expect(set).toHaveBeenCalledTimes(1);
  }, 20000);
});
it("restores a synthetic 2×2 JPEG produced by Chromium canvas", async () => {
  const photo =
    "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/4gHYSUNDX1BST0ZJTEUAAQEAAAHIAAAAAAQwAABtbnRyUkdCIFhZWiAH4AABAAEAAAAAAABhY3NwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAA9tYAAQAAAADTLQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAlkZXNjAAAA8AAAACRyWFlaAAABFAAAABRnWFlaAAABKAAAABRiWFlaAAABPAAAABR3dHB0AAABUAAAABRyVFJDAAABZAAAAChnVFJDAAABZAAAAChiVFJDAAABZAAAAChjcHJ0AAABjAAAADxtbHVjAAAAAAAAAAEAAAAMZW5VUwAAAAgAAAAcAHMAUgBHAEJYWVogAAAAAAAAb6IAADj1AAADkFhZWiAAAAAAAABimQAAt4UAABjaWFlaIAAAAAAAACSgAAAPhAAAts9YWVogAAAAAAAA9tYAAQAAAADTLXBhcmEAAAAAAAQAAAACZmYAAPKnAAANWQAAE9AAAApbAAAAAAAAAABtbHVjAAAAAAAAAAEAAAAMZW5VUwAAACAAAAAcAEcAbwBvAGcAbABlACAASQBuAGMALgAgADIAMAAxADb/2wBDAAcFBQYFBAcGBgYIBwcICxILCwoKCxYPEA0SGhYbGhkWGRgcICgiHB4mHhgZIzAkJiorLS4tGyIyNTEsNSgsLSz/2wBDAQcICAsJCxULCxUsHRkdLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCz/wAARCAACAAIDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAj/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFAEBAAAAAAAAAAAAAAAAAAAAAP/EABQRAQAAAAAAAAAAAAAAAAAAAAD/2gAMAwEAAhEDEQA/AJtAB//Z";
  const restored = await importBackup(
    JSON.stringify({ version: 2, vehicles: [{ ...car, photo }] }),
  );
  expect(restored.vehicles[0]?.photo).toEqual(photo);
});

it("validates the storage event and skips a second full collection transfer", async () => {
  raw = { ag_vehicles: [car] };
  const read = vi.spyOn(chrome.storage.local, "get");
  const garage = await load({ vehicles: raw.ag_vehicles, revision: undefined });
  expect(garage.vehicles[0].title).toBe(car.title);
  expect(read.mock.calls[0][0]).not.toContain("ag_vehicles");
  await expect(
    load({ vehicles: [{ id: "bad" }], revision: undefined }),
  ).rejects.toThrow();
});
it("refetches the whole collection if a later commit overtook a change event", async () => {
  raw = { ag_vehicles: [car] };
  const earlier = await update(() => {});
  await update((d) => {
    d.vehicles[0].title = "Drugo okno";
  });
  const latest = await load({
    vehicles: earlier.vehicles,
    revision: earlier.revision,
  });
  expect(latest.vehicles[0].title).toBe("Drugo okno");
});
