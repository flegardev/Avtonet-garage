import { listingIdentity } from "./identity";
import { parseAmount } from "./intel";
import {
  MAX_BACKUP_BYTES,
  mergeVehicles,
  vehicleSchema,
  type Garage,
  type Vehicle,
} from "./store";

// CSV is a flat, editable snapshot. JSON remains the complete backup format.
const columns = {
  id: "ID",
  title: "Naziv",
  make: "Znamka",
  model: "Model",
  priceNum: "Cena",
  year: "Letnik",
  mileage: "Kilometri",
  fuel: "Gorivo",
  transmission: "Menjalnik",
  bodyType: "Karoserija",
  engine: "Motor",
  power: "Moč",
  drive: "Pogon",
  color: "Barva",
  targetPrice: "Ciljna cena",
  financePrice: "Cena s financiranjem",
  url: "Povezava",
  buyerNotes: "Zapiski",
} as const;
type Key = keyof typeof columns;
const keys = Object.keys(columns) as Key[];
const specKeys: Key[] = [
  "year",
  "mileage",
  "fuel",
  "transmission",
  "bodyType",
  "engine",
  "power",
  "drive",
  "color",
];
const normalize = (s: string) =>
  s.trim().normalize("NFC").toLocaleLowerCase("sl");
const headers = new Map(
  keys.flatMap((k) => [columns[k], k].map((h) => [normalize(h), k] as const)),
);

// Quotes alone do not prevent spreadsheet formula interpretation. Escape the
// escape character as well, so literal leading apostrophes survive a round trip.
function risky(value: string) {
  return /^[\s\p{Cf}]*[=+@\-＝＋＠－]/u.test(value) || /^[\t\r\n]/.test(value);
}
function quote(value: string) {
  const safe = risky(value) || value.startsWith("'") ? "'" + value : value;
  return '"' + safe.replaceAll('"', '""') + '"';
}
function unescapeText(value: string) {
  if (value.startsWith("'") && (value[1] === "'" || risky(value.slice(1))))
    return value.slice(1);
  return value;
}
function cell(v: Vehicle, k: Key) {
  const value = specKeys.includes(k) ? v.specs[k] : v[k];
  if (typeof value === "number") return String(value).replace(".", ",");
  return typeof value === "string" ? value : "";
}

export function exportCsv(g: Garage): string {
  const rows = [keys.map((k) => quote(columns[k])).join(";")];
  for (const v of g.vehicles)
    rows.push(keys.map((k) => quote(cell(v, k))).join(";"));
  return "\ufeff" + rows.join("\r\n") + "\r\n";
}

function invalid(record: number, detail: string): never {
  throw Error("CSV · zapis " + record + " · " + detail);
}

// Parse quoted delimiters and embedded line breaks in a single pass.
// Reject ambiguous quotes, ragged records and excess columns before merging.
function* records(data: string) {
  const delimiter = data.split(/[\r\n]/, 1)[0].includes(",") ? "," : ";";
  let index = 0,
    record = 1;
  while (index < data.length) {
    const row: string[] = [];
    for (;;) {
      if (row.length >= keys.length) invalid(record, "Preveč stolpcev.");
      let value = "";
      if (data[index] === '"') {
        index++;
        for (;;) {
          const end = data.indexOf('"', index);
          if (end < 0) invalid(record, "Manjka končni narekovaj.");
          value += data.slice(index, end);
          index = end + 1;
          if (data[index] !== '"') break;
          value += '"';
          index++;
          if (value.length > 100_001) invalid(record, "Predolga vrednost.");
        }
      } else {
        const start = index;
        while (
          index < data.length &&
          data[index] !== delimiter &&
          data[index] !== "\r" &&
          data[index] !== "\n"
        ) {
          if (data[index] === '"') invalid(record, "Nepričakovan narekovaj.");
          index++;
        }
        value = data.slice(start, index);
      }
      if (value.length > 100_001) invalid(record, "Predolga vrednost.");
      row.push(unescapeText(value));
      if (index === data.length) break;
      const ch = data[index++];
      if (ch === delimiter) continue;
      if (ch !== "\r" && ch !== "\n") invalid(record, "Neveljavno ločilo.");
      if (ch === "\r" && data[index] === "\n") index++;
      break;
    }
    if (record > 10_001) invalid(record, "Največ 10.000 vozil.");
    yield row;
    record++;
  }
}

function price(raw: string | undefined, record: number) {
  if (!raw?.trim()) return undefined;
  const value = /^\d+\.\d{1,2}$/.test(raw.trim())
    ? Number(raw)
    : parseAmount(raw);
  if (value === null || value > 10_000_000)
    invalid(record, "Preverite znesek.");
  return value;
}

// A deterministic local ID prevents duplicates when the same hand-written CSV
// has neither a listing ID nor an ID exported by the garage.
async function keyFor(fields: Partial<Record<Key, string>>) {
  const payload = new TextEncoder().encode(
    JSON.stringify(keys.map((k) => fields[k] ?? "")),
  );
  const hash = await crypto.subtle.digest("SHA-256", payload);
  return (
    "csv_" +
    Array.from(new Uint8Array(hash), (n) =>
      n.toString(16).padStart(2, "0"),
    ).join("")
  );
}
export async function importCsv(input: string): Promise<Garage> {
  if (
    input.length > MAX_BACKUP_BYTES ||
    new TextEncoder().encode(input).length > MAX_BACKUP_BYTES
  )
    throw Error("CSV presega 12 MiB.");
  if (input.includes("\0") || input.includes("\ufffd"))
    throw Error("CSV mora biti v zapisu UTF-8.");
  const source = records(input.replace(/^\ufeff/, ""));
  const head = source.next().value;
  if (!head) invalid(1, "Manjkajo imena stolpcev.");
  const fields = head.map(
    (value) => headers.get(normalize(value)) ?? invalid(1, "Neznan stolpec."),
  );
  if (new Set(fields).size !== fields.length || !fields.includes("title"))
    invalid(1, "Preverite stolpce. Naziv je obvezen.");
  const vehicles: Vehicle[] = [];
  const ids = new Set<string>();
  const savedAt = Date.now();
  for (const row of source) {
    const n = vehicles.length + 2;
    if (row.length !== fields.length) invalid(n, "Napačno število polj.");
    const data: Partial<Record<Key, string>> = {};
    fields.forEach((key, i) => {
      data[key] = row[i];
    });
    if (!data.title?.trim()) invalid(n, "Manjka naziv.");
    const url = data.url?.trim() || undefined;
    const link = url && listingIdentity(url);
    const id = data.id || (link && link.id) || (await keyFor(data));
    if (ids.has(id)) invalid(n, "Podvojeno vozilo.");
    ids.add(id);
    const parsed = vehicleSchema.safeParse({
      id,
      title: data.title,
      make: data.make,
      model: data.model,
      buyerNotes: data.buyerNotes,
      url: link ? link.url : url,
      savedAt,
      provenance: "csv",
      priceNum: price(data.priceNum, n),
      targetPrice: price(data.targetPrice, n),
      financePrice: price(data.financePrice, n),
      specs: Object.fromEntries(
        specKeys.filter((k) => data[k]).map((k) => [k, data[k]]),
      ),
    });
    if (!parsed.success)
      invalid(n, "Preverite identifikator, naslov oglasa in podatke.");
    vehicles.push(parsed.data);
  }
  if (!vehicles.length) invalid(2, "Manjkajo vozila.");
  return mergeVehicles(vehicles);
}
