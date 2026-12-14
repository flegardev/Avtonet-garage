import type { Garage, Vehicle } from "./store";
export type Template = NonNullable<Garage["settings"]["templates"]>[number];
// Original, small reference list of factual names. The buyer's own entries extend it.
const models: Record<string, string[]> = {
  Audi: ["A3", "A4", "A6", "Q3", "Q5"],
  BMW: ["Serija 1", "Serija 3", "Serija 5", "X1", "X3"],
  Citroën: ["C3", "C4", "Berlingo"],
  Dacia: ["Duster", "Sandero", "Jogger"],
  Fiat: ["500", "Panda", "Tipo"],
  Ford: ["Focus", "Kuga", "Mondeo"],
  Honda: ["Civic", "Jazz", "CR-V"],
  Hyundai: ["i30", "Kona", "Tucson"],
  Kia: ["Ceed", "Sportage", "Niro"],
  Mazda: ["3", "6", "CX-5"],
  "Mercedes-Benz": ["Razred A", "Razred C", "Razred E", "GLC"],
  Nissan: ["Qashqai", "Leaf"],
  Opel: ["Astra", "Corsa", "Insignia"],
  Peugeot: ["208", "308", "3008", "5008"],
  Renault: ["Clio", "Megane", "Captur", "Scenic"],
  SEAT: ["Leon", "Ibiza"],
  Škoda: ["Octavia", "Superb", "Fabia", "Kodiaq", "Karoq"],
  Toyota: ["Corolla", "Yaris", "RAV4"],
  Tesla: ["Model 3", "Model Y"],
  Volkswagen: ["Golf", "Passat", "Polo", "Tiguan", "Touran", "ID.3", "ID.4"],
  Volvo: ["V60", "XC60", "XC90"],
};
const folded = (s: string) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").trim().toLowerCase();
export function suggestions(vehicles: Vehicle[], make: string) {
  const key = Object.keys(models).find((x) => folded(x) === folded(make));
  const unique = (list: string[]) =>
    [...new Set(list.filter(Boolean))]
      .sort((a, b) => a.localeCompare(b, "sl"))
      .slice(0, 200);
  return {
    makes: unique([
      ...Object.keys(models),
      ...vehicles.map((v) => v.make || ""),
    ]),
    models: unique([
      ...(key ? models[key] : []),
      ...vehicles
        .filter((v) => make && folded(v.make || "") === folded(make))
        .map((v) => v.model || ""),
    ]),
  };
}
export const reusable = [
  "fuel",
  "transmission",
  "engine",
  "power",
  "hp",
  "drive",
  "bodyType",
  "doors",
  "seats",
] as const;
export function templateOf(
  name: string,
  make: string,
  model: string,
  specs: Record<string, string>,
): Template {
  return {
    name: name.trim(),
    make,
    model,
    specs: Object.fromEntries(reusable.map((k) => [k, specs[k] || ""])),
  };
}
export function templateValues(t: Template) {
  return {
    title: [t.make, t.model].filter(Boolean).join(" ") || t.name,
    make: t.make,
    model: t.model,
    ...Object.fromEntries(reusable.map((k) => [k, t.specs[k] || ""])),
  };
}
export function stale(a: Vehicle, b: Vehicle) {
  return (
    JSON.stringify({ ...a, viewedAt: 0 }) !==
    JSON.stringify({ ...b, viewedAt: 0 })
  );
}
export function bulk<T extends "archived" | "stage" | "priority">(
  draft: Garage,
  baseline: Vehicle[],
  key: T,
  value: Vehicle[T],
) {
  const map = new Map(draft.vehicles.map((x) => [x.id, x]));
  for (const row of baseline) {
    const fresh = map.get(row.id);
    if (!fresh || fresh[key] !== row[key])
      throw Error("Izbor se je vmes spremenil. Ponovno izberite vozila.");
    fresh[key] = value;
  }
}
