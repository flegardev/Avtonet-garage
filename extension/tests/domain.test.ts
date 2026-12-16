import { describe, it, expect } from "vitest";
import {
  comparableVehicles,
  signals,
  analyze,
  parseAmount,
  sample,
  stats,
} from "../src/v2/intel";
import {
  estimate,
  scenario,
  money,
  sumMoney,
  sumByMonth,
  gaps,
} from "../src/v2/cost";
import { comparison } from "../src/v2/Compare";
import { vehicleSchema } from "../src/v2/store";

// Invented Slovene descriptions only. These fixtures express conservative interpretation.
describe("Seller language", () => {
  it.each([
    ["Avto ni bil nikoli poškodovan.", "Brez poškodb"],
    ["Vozilo ni bilo v prometni nesreči.", "Brez poškodb"],
    ["Bil je popravljen po trku.", "Omenjene poškodbe"],
    ["Avto ni bil zaleten.", "Brez poškodb"],
    ["Garancija ne krije akumulatorja.", "Omejeno kritje"],
    ["Garancija ne velja za pnevmatike.", "Omejeno kritje"],
    ["Jamstvo le za menjalnik.", "Omejeno kritje"],
    ["Avto ni več v garanciji.", "Brez garancije"],
    ["Nismo prvi lastniki.", "Predhodno"],
    ["1. lastnik", "Prvo lastništvo"],
    ["Sem prva lastnica.", "Prvo lastništvo"],
    ["Cena ni po dogovoru.", "Fiksna cena"],
    ["Prodaja ni nujna.", "Prodaja brez naglice"],
    ["Servisne knjige ni.", "Manjka"],
    ["Redno servisiran s servisno knjižico.", "Omenjena servisna"],
    ["Ni redno servisiran.", "Vprašanje rednega"],
    ["Vozilo je redno vzdrževano.", "Navedeno vzdrževanje"],
    ["Ne trdim, da ni poškodovan.", "Nejasna"],
    ["Ni res, da motor ne dimi.", "Nejasna"],
    ["Ni brez garancije.", "Nejasna"],
    ["Ni nepoškodovan.", "Nejasna"],
    ["Ni bil huje poškodovan.", "Nejasna"],
    ["Morda ima garancijo.", "Nejasna"],
    ["Garancija ni potekla.", "Nejasna"],
    ["Brez garancje", "Nejasna"],
    ["Avto ni poskodovn", "Nejasna"],
    ["Servisna kniga", "Nejasna"],
    ["Baje je prvi lastnik.", "Nejasna"],
    ["Ni jasno, da je bil poškodovan.", "Nejasna"],
    ["Avto je samo malo poškodovan.", "Nejasna"],
  ])("%s", (description, label) => {
    const claim = signals(description)[0];
    expect(claim?.label).toContain(label);
    expect(claim.snippet).toBeTruthy();
    if (label === "Nejasna") expect(claim.severity).toBe("check");
  });
  it.each([
    "Ogled po dogovoru.",
    "Dostava ni fiksna.",
    "Brez servisne napake.",
    "Vozilo je v redu.",
  ])("avoids guessing from %s", (description) =>
    expect(signals(description)).toEqual([]),
  );
  it.each([
    "Ni poškodovan. Popravljen po trku.",
    "Prvi lastnik. Več lastnikov.",
    "Brez garancije, vendar je garancija vključena.",
    "Cena ni fiksna. Cena je fiksna.",
    "Servisna knjiga. Manjka servisna knjižica.",
  ])("detects conflicts %s", (description) =>
    expect(analyze({ description }).warnings.join(" ")).toContain("neskladje"),
  );
  it("distinguishes exclusions and self-reported maintenance from conflicts", () => {
    const a = analyze({
      description:
        "Garancija 2 leti. Garancija ne velja za obrabo. Redno servisiran.",
    });
    expect(a.warnings).toEqual([]);
    expect(a.missing).toContain("servisna dokumentacija");
    expect(a.questions.join(" ")).toContain("izključuje");
  });
  it("separates personal evidence from score and flags different readings without diagnosing fraud", () => {
    const v = {
      description: "Prevoženih 150.000 km. Servisne knjige ni.",
      specs: { mileage: "80.000 km", year: "2020" },
      evidence: "Računi",
      vin: "",
    };
    const a = analyze(v, new Date(2025, 0, 1));
    expect(a.annualKm).toBe(16000);
    expect(a.warnings.join(" ")).toContain("150.000 km");
    expect(a.missing).toEqual(
      expect.arrayContaining(["VIN", "servisna dokumentacija"]),
    );
    expect(a.present.length + a.missing.length).toBe(a.total);
    expect(a.score).toBe(analyze({ ...v, evidence: "" }).score);
    expect(a.questions.join(" ")).toContain("posredujete");
  });
  it("keeps historical service mileage out of current mileage checks", () => {
    const a = analyze({
      specs: { mileage: "38000" },
      description: "Zadnji servis pri 30.000 km.",
    });
    expect(a.warnings).toEqual([]);
    expect(a.annualKm).toBeNull();
  });
  it("does not divide by zero or admit future years", () => {
    for (const year of ["2025", "2026", "0000"]) {
      const a = analyze(
        { specs: { year, mileage: "36000" } },
        new Date(2025, 0, 1),
      );
      expect(a.annualKm).toBeNull();
      if (year !== "2025") expect(a.missing).toContain("letnik");
    }
  });
});

describe("Amounts and observations", () => {
  it.each([
    "€ 1.500 €",
    "€ 1.500 EUR",
    "1.000 000",
    "1.000 000,00 EUR",
    "1,250.00",
    "10 km",
    "12.34",
    "∞",
  ])("declines %s", (raw) => expect(parseAmount(raw)).toBeNull());
  it("uses the same sorted, exact duplicate-free history across price views", () => {
    const p = [
      { ts: 200, price: 0.1 },
      { ts: 100, price: 0.3 },
      { ts: 200, price: 0.1 },
    ];
    const s = stats({ priceHistory: p }, 300);
    expect(s.history).toHaveLength(2);
    expect(s.delta).toBe(-0.2);
    expect(s.percent).toBeCloseTo(-66.6667, 3);
    expect(s.lastTime).toBe(200);
    expect(s.dropped).toBe(true);
    expect(s.conflicts).toBe(false);
    expect(p[0].ts).toBe(200);
    const v = vehicleSchema.parse({
      id: "synthetic",
      title: "Test",
      priceHistory: p,
    });
    expect(
      comparison([v])[0]["Cena in stroški"]["Zgodovina cen"].split("\n"),
    ).toHaveLength(2);
  });
  it("flags mismatched last price, future clocks and concurrent values", () => {
    const priceHistory = [{ ts: 900, price: 8 }];
    expect(stats({ priceHistory, priceNum: 10 }, 1000).conflicts).toBe(true);
    expect(stats({ priceHistory }, 100)).toMatchObject({
      conflicts: true,
      age: null,
    });
    expect(
      stats({ priceHistory: [...priceHistory, { ts: 900, price: 9 }] })
        .conflicts,
    ).toBe(true);
    expect(
      stats({
        priceHistory: [
          { ts: 1, price: 0 },
          { ts: 2, price: 2 },
        ],
      }).percent,
    ).toBeNull();
  });
  it("preserves zeros and exact cent differences", () => {
    expect(gaps([0.3, 0.1, null, -1, Infinity])).toEqual([
      0.2,
      0,
      null,
      null,
      null,
    ]);
    expect(gaps([0, 5])).toEqual([0, 5]);
    expect(sample([NaN, Infinity, -4, 5, 8, 2])).toEqual({
      n: 3,
      min: 2,
      max: 8,
      median: 5,
    });
    expect(sumMoney([0.1, 0.2])).toBe(0.3);
    expect(sumMoney([1.005, 2.095])).toBe(3.11);
    expect(
      sumByMonth([
        { date: "2026-01-01", amount: 0.1 },
        { date: "2026-01-31", amount: 0.2 },
      ]),
    ).toEqual([["2026-01", 0.3]]);
    expect(money(12500.5).replace(/\s/g, " ")).toBe("12.500,50 €");
  });
});

describe("Independent present-value reference", () => {
  // Payment, 3/5-year interest, remaining balance, economic cost and cash flow.
  // Reference generated separately with 60-digit decimal discount factor sums.
  it.each([
    [
      20000, 0, 72, 6, 331.457758, 2827.832625, 3738.650644, 3851.185172,
      13047.832625, 19928.850644, 27887.465472,
    ],
    [
      42000, 10000, 84, 38, 1093.006734, 34135.136938, 51763.069246,
      18182.665232, 50317.136938, 76962.489246, 83580.404014,
    ],
    [
      12000, 0, 36, 100, 1059.376488, 26137.553559, 26137.553559, 0,
      34189.553559, 39051.673559, 46137.553559,
    ],
    [
      24000, 5000, 48, 5, 437.556578, 1863.232328, 2002.715736, 0, 13167.232328,
      19830.955736, 34002.715736,
    ],
    [100, 0, 600, 100, 8.333333, 300, 500, 100, 5127.1, 8540.951, 8500],
  ])(
    "price %d, down %d, duration %d, rate %d",
    (price, down, months, rate, payment, i3, i5, left, t3, t5, cash) => {
      const x = estimate({
        ...scenario(price),
        down,
        months,
        rate,
        loss: 10,
        maintenance: 1600,
      });
      expect(x.payment).toBeCloseTo(payment, 5);
      expect(x.three.interest).toBeCloseTo(i3, 5);
      expect(x.five.interest).toBeCloseTo(i5, 5);
      expect(x.five.remaining).toBeCloseTo(left, 5);
      expect(x.three.total).toBeCloseTo(t3, 5);
      expect(x.five.total).toBeCloseTo(t5, 5);
      expect(x.five.cash).toBeCloseTo(cash, 5);
      expect(x.perKm).toBeCloseTo(t5 / 75000, 6);
      expect(x.monthly).toBeCloseTo(t5 / 60, 6);
    },
  );
  it("accepts full down payment and zero interest without imaginary debt", () => {
    const x = estimate({
      ...scenario(15000),
      months: 120,
      down: 15000,
      rate: 9,
      loss: 100,
    });
    expect(x).toMatchObject({
      payment: 0,
      totalInterest: 0,
      principal: 0,
      five: { cash: 15000, remaining: 0, total: 15000 },
    });
    const y = estimate({ ...scenario(12000), months: 120, rate: 0 });
    expect(y.five).toMatchObject({ cash: 6000, remaining: 6000, total: 0 });
  });
  it.each([
    ["EV", 0, 0, 18, 0.2, 360],
    ["petrol", 7, 1.5, 0, 0, 1050],
    ["diesel", 5, 1.6, 0, 0, 800],
    ["hybrid", 4, 1.5, 10, 0.2, 800],
  ] as const)(
    "checks %s energy",
    (_, litres, perLitre, kwh, perKwh, annual) => {
      const a = {
        ...scenario(14000),
        litres,
        perLitre,
        kwh,
        perKwh,
        km: 10000,
      };
      expect(estimate(a).annual).toBeCloseTo(annual);
      expect(estimate({ ...a, km: 10000000 }).annual).toBeCloseTo(
        annual * 1000,
      );
      expect(estimate({ ...a, km: 0 }).perKm).toBeNull();
    },
  );
  it.each([-1, 0.5, 601, NaN, Infinity])("declines duration %d", (months) =>
    expect(() => estimate({ ...scenario(1000), months })).toThrow(),
  );
  it("rejects incomplete, fractional-cent and unrepresentable assumptions", () => {
    expect(() => estimate({ price: 1000 })).toThrow();
    expect(() => estimate(scenario(1.005))).toThrow();
    expect(() =>
      estimate({ ...scenario(100), km: 1e7, litres: 1e7, perLitre: 1e7 }),
    ).toThrow();
  });
});

it("uses one price per linked listing and excludes unavailable and self references", () => {
  const v = vehicleSchema.parse({
    id: "synthetic",
    title: "Test",
    url: "https://www.avto.net/Ads/details.asp?id=1",
    priceNum: 100,
  });
  const other = {
    ...v,
    id: "other",
    url: "https://www.avto.net/Ads/details.asp?id=2",
  };
  const options = comparableVehicles(v, [
    v,
    { ...v, id: "same", url: v.url + "&ref=test" },
    other,
    { ...other, id: "copy", url: other.url + "&other=1" },
    { ...other, id: "sold", availability: "sold", url: "" },
    { ...other, id: "x", archived: true, url: "" },
  ]);
  expect(options.map((v) => v.id)).toEqual(["other"]);
});
