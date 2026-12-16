import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  estimate,
  gaps,
  localDate,
  money,
  scenario,
  sumByMonth,
  weightedRows,
} from "../src/v2/cost";
import Compare, { comparison } from "../src/v2/Compare";
import Inspection from "../src/v2/Inspection";
import Ownership from "../src/v2/Ownership";
import Costs from "../src/v2/Costs";
import { vehicleSchema } from "../src/v2/store";

// Synthetic examples. No external listings or financial offers involved.
describe("ownership scenarios", () => {
  const base = scenario(20000);
  it("counts cost of use, not the cash principal", () => {
    const cash = estimate({ ...base, loss: 10 });
    expect(cash.upfront).toBe(20000);
    expect(cash.payment).toBe(0);
    expect(cash.three.total).toBeCloseTo(5420);
    expect(cash.five.total).toBeCloseTo(8190.2);
    expect(cash.monthly).toBeCloseTo(cash.five.total / 60);
  });
  it("can finance with no interest", () => {
    const c = estimate({ ...base, months: 60, down: 5000 });
    expect(c.payment).toBe(250);
    expect(c.upfront).toBe(5000);
    expect(c.five.total).toBe(0);
  });
  it("accrues only interest paid during each period", () => {
    const one = estimate({ ...base, months: 1, rate: 12, down: 5000 });
    expect(one.payment).toBeCloseTo(15150);
    expect(one.three.total).toBeCloseTo(150);
    const six = estimate({ ...base, months: 72, rate: 6 });
    expect(six.three.interest).toBeLessThan(six.five.interest);
    expect(six.five.interest).toBeLessThan(six.payment * 72 - 20000);
    expect(six.payment).toBeCloseTo(331.46);
  });
  it("supports both sources of energy, annual allowances and a zero-mileage case", () => {
    const x = {
      ...base,
      km: 10000,
      litres: 4,
      perLitre: 1.55,
      kwh: 10,
      perKwh: 0.2,
      insurance: 400,
      tyres: 100,
      repairs: 200,
    };
    const c = estimate(x);
    expect(c.annual).toBeCloseTo(1520);
    expect(c.perKm).toBeCloseTo(0.152);
    expect(estimate({ ...x, km: 0 }).perKm).toBeNull();
  });
  it.each<Record<string, number>>([
    { km: -5 },
    { months: 6.5 },
    { down: 22000 },
    { rate: 10 },
    { loss: 102 },
    { km: Infinity },
    { price: NaN },
    { litres: 5 },
  ])("rejects incomplete or invalid scenarios %o", (patch) =>
    expect(() => estimate({ ...base, ...patch })).toThrow(),
  );
  it("formats zero, missing money and dates", () => {
    expect(money(null)).toBe("—");
    expect(money(0)).toContain("0,00");
    expect(localDate(new Date(2026, 0, 1, 0, 1))).toBe("2026-01-01");
    expect(
      sumByMonth([
        { date: "2025-01-02", amount: 15 },
        { date: "2025-01-01", amount: 10 },
        { date: "2026-02-02", amount: 1 },
      ]),
    ).toEqual([
      ["2026-02", 1],
      ["2025-01", 25],
    ]);
  });
});
describe("comparison and local-only views", () => {
  const vehicle = vehicleSchema.parse({
    id: "synthetic",
    title: "Synthetic <img src=x>",
    priceNum: 1000,
    availability: "unknown",
    equipment: ["ISOFIX"],
    costs: scenario(1000),
    specs: { service: "Servisna knjiga" },
  });
  it("rejects prototype keys before rendering", () =>
    expect(() =>
      vehicleSchema.parse({ ...vehicle, availability: "__proto__" }),
    ).toThrow());
  const other = vehicleSchema.parse({
    id: "other",
    title: "Drugi",
    priceNum: 1250,
  });
  it("ignores unknowns and weights groups, not cars", () => {
    expect(gaps([10, null, 12, undefined])).toEqual([0, null, 2, null]);
    expect(gaps([null])).toEqual([null]);
    expect(
      weightedRows([{ group: "A" }, { group: "B" }, { group: "C" }], {
        A: 0,
        C: 3,
      }),
    ).toEqual([{ group: "C" }, { group: "B" }]);
    const [a, b] = comparison([vehicle, other]);
    expect(a.Oprema.Varnost).toBe("ISOFIX");
    expect(a.Oglas["Servisna dokumentacija"]).toBe("Servisna knjiga");
    expect(b["Cena in stroški"]["Od najnižje znane cene"]).toBe(money(250));
    expect(b["Cena in stroški"]["Moja ocena · 5 let"]).toBe("—");
  });
  it("renders escaped buyer tools without a network or Chrome runtime", () => {
    const save = async () => {};
    for (const element of [
      createElement(Compare, { vehicles: [vehicle, other] }),
      createElement(Inspection, { vehicle, save }),
      createElement(Ownership, { vehicle, save }),
      createElement(Costs, { vehicle, save }),
    ]) {
      const html = renderToStaticMarkup(element);
      expect(html).not.toContain("<img src=x>");
      expect(html).toContain("ag-tools");
    }
  });
});
