import { it, expect } from "vitest";
import { vehicleSchema, type Garage } from "../src/v2/store";
import {
  suggestions,
  templateOf,
  templateValues,
  bulk,
  stale,
} from "../src/v2/manual";
const v = vehicleSchema.parse({
  title: "Test",
  id: "id",
  make: "Škoda",
  model: "Moj model",
  buyerNotes: "Zasebno",
  specs: { mileage: "30000", fuel: "Dizel", vin: "posebno", service: "račun" },
  priceNum: 1000,
});
it("suggests local names and preserves free input", () => {
  expect(suggestions([v], "skoda").models).toContain("Moj model");
  expect(suggestions([], "constructor").models).toEqual([]);
});
it("never clones identity, observations, mileage or evidence", () => {
  const t = templateOf("Test", v.make!, v.model!, v.specs);
  const result = templateValues({ ...t, specs: v.specs });
  expect(result).toMatchObject({ fuel: "Dizel", title: "Škoda Moj model" });
  for (const field of [
    "id",
    "url",
    "mileage",
    "service",
    "priceNum",
    "vin",
    "buyerNotes",
    "inspection",
  ])
    expect(result).not.toHaveProperty(field);
});
it("does not undo a changed or removed row", () => {
  const g = { vehicles: [{ ...v, stage: "Kupljeno" }] } as Garage;
  expect(() => bulk(g, [v], "stage", "Zanima me")).toThrow();
  expect(() =>
    bulk({ ...g, vehicles: [] }, [v], "priority", "Visoka"),
  ).toThrow();
});
it("ignores view timestamps but detects stale private data", () => {
  expect(stale(v, { ...v, viewedAt: 42 })).toBe(false);
  expect(stale(v, { ...v, buyerNotes: "Novo" })).toBe(true);
});
