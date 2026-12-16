import { afterEach, beforeEach, describe, it, expect, vi } from "vitest";
import { importCsv, exportCsv } from "../src/v2/csv";
import { MAX_BACKUP_BYTES, load, update, vehicleSchema } from "../src/v2/store";

let raw: Record<string, unknown>;
const set = vi.fn(async (patch: Record<string, unknown>) => {
  Object.assign(raw, structuredClone(patch));
});
beforeEach(() => {
  raw = {};
  set.mockClear();
  vi.stubGlobal("chrome", {
    storage: { local: { get: async () => structuredClone(raw), set } },
  });
  vi.stubGlobal("navigator", {
    locks: { request: (_name: string, run: () => Promise<unknown>) => run() },
  });
});
afterEach(() => vi.unstubAllGlobals());

describe("synthetic CSV snapshots", () => {
  it("round trips accented, quoted multiline text and distinguishes zero from empty", async () => {
    const title = 'Črn "kupe"; 2,0';
    const buyerNotes = "Preveri račune\r\nNato servis.\n";
    const g = await load();
    g.vehicles.push(
      vehicleSchema.parse({
        id: "car1",
        title,
        buyerNotes,
        make: "Škoda",
        priceNum: 10000.25,
        targetPrice: 0,
        specs: { mileage: "10.500 km" },
        negotiationNotes: "PRIVATE",
        photo: undefined,
        sellerInfo: { name: "PRIVATE", phone: "PRIVATE" },
        sellerMessage: "PRIVATE",
        description: "PRIVATE",
        evidence: "PRIVATE",
        vin: "PRIVATE",
      }),
    );
    const encoded = exportCsv(g);
    expect(encoded.startsWith("\ufeff")).toBe(true);
    expect(encoded).toContain('"10000,25"');
    expect(encoded).not.toContain("PRIVATE");
    const result = await importCsv(encoded);
    expect(result.vehicles[0]).toMatchObject({
      title,
      buyerNotes,
      priceNum: 10000.25,
      targetPrice: 0,
      make: "Škoda",
      specs: { mileage: "10.500 km" },
    });
    expect(result.vehicles[0]?.financePrice).toBeUndefined();
    expect(result.vehicles[0]?.priceHistory[0]?.price).toBe(10000.25);
    expect(set).toHaveBeenCalledTimes(1);
  });
  it.each([
    "=2+2",
    "\tX",
    "+12",
    "-4",
    "@sum(A1)",
    "\n@X",
    "   =X",
    "\u200B@A",
    "＠A",
    "'@X",
    "'Opomba",
  ])(
    "protects spreadsheet cell %# on export while preserving the original text",
    async (value) => {
      const garage = await load();
      garage.vehicles.push(
        vehicleSchema.parse({ id: "A", title: value, buyerNotes: value }),
      );
      const csv = exportCsv(garage);
      expect(csv).toContain("\"'" + value + '"');
      expect((await importCsv(csv)).vehicles[0]).toMatchObject({
        title: value,
        buyerNotes: value,
      });
    },
  );
  it("uses explicit or deterministic identifiers and retains existing edits", async () => {
    const fixture =
      'Naziv,Cena,Povezava\nPrvo,"12.456,78 €",https://www.avto.net/Ads/details.asp?id=22&utm=example\nDrugo,5000.25,';
    const result = await importCsv(fixture);
    expect(result.vehicles[0]).toMatchObject({
      id: "avto_22",
      url: "https://www.avto.net/Ads/details.asp?id=22",
      priceNum: 12456.78,
    });
    expect(result.vehicles[1]?.priceNum).toBe(5000.25);
    await update((d) => {
      d.vehicles[1]!.buyerNotes = "Moja odločitev";
    });
    const repeated = await importCsv(fixture);
    expect(repeated.importReport).toEqual({ added: 0, skipped: 2 });
    expect(repeated.vehicles[1]?.buyerNotes).toBe("Moja odločitev");
    expect(set).toHaveBeenCalledTimes(2);
  });
  it("does not restore settings from a flat snapshot", async () => {
    raw.ag_settings = { notificationsEnabled: false, theme: "light" };
    const g = await importCsv("title;model\nTest;A");
    expect(g.settings).toEqual(raw.ag_settings);
  });
  it.each([
    "",
    "Naziv",
    "ID\n1",
    "Naziv;title\nA;B",
    "Naziv;__proto__\nA;x",
    'Naziv\n"B',
    'Naziv\n"B"extra',
    'Naziv\nA"B',
    "Naziv\nA;B",
    "Naziv;Cena\nA",
    "Naziv;Cena\nA;NaN",
    "Naziv;Cena\nA;=2+2",
    "Naziv;Cena\nA;-1",
    "Naziv;ID\nA;__proto__",
    "Naziv;ID\nA;1\nB;1",
    "Naziv\nA\nA",
    "Naziv;Povezava\nA;https://avto.net.example.org",
    "Naziv;Povezava\nA;javascript:alert(1)",
    "Naziv\nA\nB\0",
    "Naziv\na\ufffd",
  ])("rejects malformed or ambiguous CSV %# without writes", async (input) => {
    await expect(importCsv(input)).rejects.toThrow();
    expect(set).not.toHaveBeenCalled();
  });
  it("checks byte size before parsing", async () => {
    await expect(
      importCsv("č".repeat(MAX_BACKUP_BYTES / 2 + 1)),
    ).rejects.toThrow(/12 MiB/);
    expect(set).not.toHaveBeenCalled();
  });
});
