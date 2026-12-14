import type { Vehicle } from "./store";

const space = (s: string) => s.trim().replace(/\s+/g, " ");
const fold = (s: string) =>
  space(s).normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** Slovenian amounts and measurements. Reject ranges and mixed values. */
export function parseNumber(raw: string): number | null {
  const match = space(raw).match(
    /^(?:€\s*)?(\d{1,3}(?:[. ]\d{3})+|\d+)(?:,(\d{1,2}))?\s*(?:€|eur|km|kw|ccm|cm³|ks)?$/i,
  );
  if (!match) return null;
  const amount = Number(
    match[1].replace(/[. ]/g, "") + "." + (match[2] ?? "0"),
  );
  return amount <= Number.MAX_SAFE_INTEGER / 100 ? amount : null;
}

export function parseAmount(raw: string) {
  return /^[\d., €\s]+(?:eur)?$/i.test(raw.trim()) ? parseNumber(raw) : null;
}

type Signal = {
  label: string;
  snippet: string;
  severity: "check" | "info";
  count: number;
  topic: string;
};
type Rule = [topic: string, match: RegExp, label: string, check?: boolean];
// Match negated clauses before positive ones. Each topic yields at most one
// interpretation per clause. No claim asserts a real mechanical condition.
const rules: Rule[] = [
  [
    "poškodbe",
    /\b(?:ni (?:bil[oa]? )?(?:nikoli )?(?:poskodovan|karamboliran)|ni nikoli bil[oa]? poskodovan|neposkodovan|brez poskodb|nekaramboliran)/,
    "Brez poškodb po navedbah prodajalca",
  ],
  [
    "poškodbe",
    /\b(?:poskodovan|karamboliran|poskodbe|poskodba)/,
    "Omenjene poškodbe",
    true,
  ],
  [
    "garancija",
    /\b(?:brez garancij|ni (?:vec )?garancij|nima garancij|garancij\w* (?:ni|je potekla|ne velja|je iztekla)|ni v garancij|ne nudim\w* garancij|brez jamstv)/,
    "Brez garancije",
    true,
  ],
  ["garancija", /\b(?:garancij|jamstv)/, "Omenjena garancija ali jamstvo"],
  ["dim", /\bne (?:dimi|kadi)\b/, "Motor naj ne bi dimil"],
  ["dim", /\b(?:dimi|kadi)\b/, "Omenjeno dimljenje", true],
  [
    "lastništvo",
    /\b(?:ni|nismo|nisem|niso) prvi lastnik/,
    "Predhodno lastništvo",
  ],
  ["lastništvo", /\b(?:prvi|1\.?) lastnik/, "Prvo lastništvo"],
  ["lastništvo", /\bvec lastnikov/, "Več lastnikov"],
  ["cena", /\b(?:ni fiksna|po dogovoru|moznost pogajanj)/, "Možnost pogajanj"],
  ["cena", /\bcena (?:je )?fiksna/, "Fiksna cena"],
  [
    "rok",
    /\b(?:ni nujna prodaja|prodaja ni nujna|ne prodajam nujno)/,
    "Prodaja brez naglice",
  ],
  [
    "rok",
    /\b(?:nujna prodaja|nujno prodam|prodaja je nujna)/,
    "Kratek rok prodaje",
    true,
  ],
  [
    "servisi",
    /\b(?:brez servisne|ni servisne|manjka servisna)/,
    "Manjka servisna knjižica",
    true,
  ],
  [
    "servisi",
    /\b(?:servisn\w+ knjizic|servisn\w+ knjig|servisn\w+ zgodovin|racun\w* za servis)/,
    "Omenjena servisna dokumentacija",
  ],
];

export function signals(description: string) {
  const found = new Map<string, Signal>();
  for (const raw of description
    .slice(0, 100000)
    .split(/(?<!\d)[.!]|[;,\n]|\b(?:ampak|vendar|toda)\b/i)) {
    const clause = fold(raw);
    if (!clause) continue;
    const seen = new Set<string>();
    for (const [topic, re, label, check] of rules) {
      if (seen.has(topic)) continue;
      const match = re.exec(clause);
      if (!match) continue;
      seen.add(topic);
      const uncertain =
        /\?|(?:\bmorda|\bmogoce|\bverjetno|\bni jasno|\bne vem)\b/.test(clause);
      const key = uncertain ? "Nejasna navedba · " + topic : label;
      const prior = found.get(key);
      if (prior) prior.count++;
      else
        found.set(key, {
          topic,
          label: key,
          snippet: space(raw).slice(
            Math.max(0, match.index - 65),
            match.index + 100,
          ),
          severity: check || uncertain ? "check" : "info",
          count: 1,
        });
    }
  }
  return [...found.values()];
}

export function analyze(v: Partial<Vehicle>, now = new Date()) {
  const s = v.specs ?? {};
  const claims = signals(v.description ?? "");
  const warnings: string[] = [];
  const topics = new Set(claims.map((c) => c.topic));
  for (const topic of topics) {
    if (claims.filter((c) => c.topic === topic).length > 1)
      warnings.push("Preverite morebitno neskladje navedb (" + topic + ").");
  }
  const km = /^[\d.\s]+(?:km)?$/i.test(s.mileage?.trim() ?? "")
    ? parseNumber(s.mileage)
    : null;
  const year = /^\d{4}$/.test(s.year) ? Number(s.year) : null;
  const age = year === null ? null : now.getFullYear() - year;
  if (age !== null && age < 0)
    warnings.push("Letnik je v prihodnosti. Preverite podatek.");
  if (s.mileage && km === null)
    warnings.push("Števila kilometrov ni mogoče razbrati.");
  const annualKm =
    km !== null && age !== null && age > 0 ? Math.round(km / age) : null;
  const vin = /^[A-HJ-NPR-Z0-9]{17}$/i.test(v.vin?.trim() ?? "");
  if (v.vin && !vin) warnings.push("Preverite obliko vpisanega VIN.");
  const fields: Record<string, unknown> = {
    znamka: v.make?.trim(),
    model: v.model?.trim(),
    letnik: year !== null && age !== null && age >= 0,
    kilometri: km !== null,
    cena: v.priceNum != null,
    gorivo: s.fuel?.trim(),
    menjalnik: s.transmission?.trim(),
    moč: s.power?.trim(),
    VIN: vin,
    oprema: v.equipment?.some((x) => x.trim()),
    opis: v.description?.trim(),
    "servisna dokumentacija":
      s.service?.trim() ||
      claims.some((c) => c.label === "Omenjena servisna dokumentacija"),
  };
  const missing = Object.keys(fields).filter((key) => !fields[key]);
  const total = Object.keys(fields).length;
  const questions = [
    vin
      ? "Ali lahko VIN primerjam z dokumenti in oznako na vozilu?"
      : "Mi lahko posredujete številko VIN za preverjanje zgodovine?",
    km === null
      ? "Koliko kilometrov ima vozilo in kako jih lahko preverim?"
      : "Ali lahko stanje števca (" +
        km.toLocaleString("sl-SI") +
        " km) preverim s servisnimi računi?",
    "Kdaj je bil opravljen zadnji servis in katera dokazila so na voljo?",
    "Je bilo vozilo kdaj poškodovano, popravljeno ali prebarvano? Ali obstajajo fotografije in računi?",
    topics.has("garancija")
      ? "Kako je z garancijo, njenim trajanjem, kritjem in izključitvami?"
      : "Ali ima vozilo še veljavno garancijo?",
  ];
  if (topics.has("lastništvo"))
    questions.push(
      "Koliko lastnikov je imelo vozilo in od kdaj je v vaši lasti?",
    );
  if (topics.has("rok"))
    questions.push("Do kdaj je možen neodvisen pregled pred nakupom?");
  if (topics.has("dim"))
    questions.push("Ali lahko ob ogledu preverimo hladen zagon motorja?");
  if (v.financePrice != null || topics.has("cena"))
    questions.push(
      "Kakšna je končna cena brez financiranja in dodatnih obveznosti?",
    );
  if (!fields.oprema)
    questions.push("Katera dodatna oprema je vključena v ceno?");
  return {
    score: Math.round((100 * (total - missing.length)) / total),
    total,
    missing,
    questions,
    claims,
    warnings,
    age,
    annualKm,
  };
}

const elapsed = (from: number, now: number) =>
  from > 0 && from <= now ? Math.floor((now - from) / 86400000) : null;
export function stats(v: Partial<Vehicle>, now = Date.now()) {
  const history = [...(v.priceHistory ?? [])].sort((a, b) => a.ts - b.ts);
  const first = history[0]?.price ?? v.priceNum ?? null;
  const latest = history.at(-1)?.price ?? v.priceNum ?? null;
  const delta = latest !== null && first !== null ? latest - first : null;
  const percent = delta !== null && first ? (100 * delta) / first : null;
  let min = first,
    max = first;
  for (const obs of history) {
    min = Math.min(min ?? obs.price, obs.price);
    max = Math.max(max ?? obs.price, obs.price);
  }
  const dropped =
    history.length >= 2 &&
    history[history.length - 2].price > history[history.length - 1].price;
  const days = elapsed(
    history[0]?.ts ?? v.firstObserved ?? v.savedAt ?? 0,
    now,
  );
  const age = elapsed(history.at(-1)?.ts ?? v.lastObserved ?? 0, now);
  return {
    history,
    first,
    latest,
    min,
    max,
    delta,
    percent,
    dropped,
    days: latest === null ? null : days,
    age,
  };
}

/** Descriptive statistics for the chosen observations only. */
export function sample(prices: number[]) {
  const sorted = prices
    .filter((n) => Number.isFinite(n) && n > 0)
    .sort((a, b) => a - b);
  const n = sorted.length;
  if (n < 3) return null;
  return {
    n,
    min: sorted[0],
    max: sorted[n - 1],
    median: (sorted[Math.floor((n - 1) / 2)] + sorted[Math.floor(n / 2)]) / 2,
  };
}
