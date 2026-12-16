import type { Vehicle } from "./store";

const space = (s: string) => s.trim().replace(/\s+/g, " ");
const fold = (s: string) =>
  space(s).normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** Slovenian amounts and measurements. Reject ranges and mixed values. */
export function parseNumber(raw: string): number | null {
  const clean = space(raw);
  if (clean.startsWith("€") && /[^\d]$/.test(clean)) return null;
  const integral = clean
    .split(",")[0]
    .replace(/^€\s*/, "")
    .replace(/\s*(?:€|eur|km|kw|ccm|cm³|ks)$/i, "");
  if (integral.includes(".") && integral.includes(" ")) return null;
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
    /\b(?:ni bil[oa]? (?:nikoli )?(?:v )?(?:prometni nesreci|nesreci|zaleten)|ni zaleten|nikoli (?:ni bil[oa]? )?(?:poskodovan|karamboliran|zaleten)|brez (?:prometnih )?nesrec|ni (?:bilo )?poskodb|brez karambola)/,
    "Brez poškodb po navedbah prodajalca",
  ],
  [
    "poškodbe",
    /\b(?:po (?:prometni )?nesreci|popravljen\w* po (?:trku|karambolu)|po trku|zaleten|po karambolu|bil[oa]? v nesreci)/,
    "Omenjene poškodbe",
    true,
  ],
  [
    "garancija",
    /\b(?:garancij\w* (?:ne krije|ne velja za|ne vkljucuje|ne obsega|ni za|le za|samo za|z izjem|je omejena)|omejena garancij|izkljucen\w* iz garancij|jamstv\w* (?:ne krije|le za|samo za))/,
    "Omejeno kritje ali izključitev",
    true,
  ],
  [
    "garancija",
    /\b(?:garancij\w* (?:ni vec|potekla|je ze potekla)|ni (?:vec )?v garanciji|jamstv\w* (?:ni|je poteklo)|ni jamstva|ne dajem\w* garancij|brez veljavne garancij)/,
    "Brez garancije",
    true,
  ],
  [
    "servisi",
    /\b(?:servisn\w+ (?:knjig|knjizic|zgodovin|dokumentacij)\w* (?:ni|manjka|ne obstaja)|nima\w* servisn\w* (?:knjig|knjizic|zgodovin|dokumentacij)|brez racunov za servis|ni (?:dokazil|racunov) za servis)/,
    "Manjka servisna dokumentacija",
    true,
  ],

  [
    "lastništvo",
    /\b(?:ni|nisem|nismo) (?:1\.?|prva) lastni/,
    "Predhodno lastništvo",
  ],
  ["lastništvo", /\b(?:prva lastnica|iz prve roke)/, "Prvo lastništvo"],
  [
    "cena",
    /\b(?:cena (?:je )?dogovorljiva|cena (?:je )?nefiksna|cena (?:je )?stvar dogovora)/,
    "Možnost pogajanj",
  ],
  [
    "cena",
    /\b(?:brez pogajanj|cena ni (?:po dogovoru|dogovorljiva))/,
    "Fiksna cena",
  ],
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
    /\b(?:brez garancij|ni (?:vec )?garancij|nima garancij|garancij\w* (?:ni\b|je potekla|ne velja|je iztekla)|ni v garancij|ne nudim\w* garancij|brez jamstv)/,
    "Brez garancije",
    true,
  ],
  ["garancija", /\b(?:garancij|jamstv)/, "Omenjena garancija ali jamstvo"],
  ["dim", /\bne (?:dimi|kadi)\b/, "Motor naj ne bi dimil"],
  ["dim", /\b(?:dimi|kadi)\b/, "Omenjeno dimljenje", true],
  [
    "lastništvo",
    /\b(?:ni|nismo|nisem|niso) (?:bili )?prvi lastnik/,
    "Predhodno lastništvo",
  ],
  ["lastništvo", /\b(?:prvi|1\.?) lastnik/, "Prvo lastništvo"],
  ["lastništvo", /\bvec lastnikov/, "Več lastnikov"],
  [
    "cena",
    /\b(?:cena ni fiksna|cena (?:je )?po dogovoru|moznost pogajanj)/,
    "Možnost pogajanj",
  ],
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
    /\b(?:brez servisne|ni servisne|manjka servisna) (?:knjig|knjizic|zgodovin|dokumentacij)/,
    "Manjka servisna knjižica",
    true,
  ],
  [
    "servisi",
    /\b(?:servisn\w+ knjizic|servisn\w+ knjig|servisn\w+ zgodovin|servisn\w+ dokumentacij|racun\w* za servis)/,
    "Omenjena servisna dokumentacija",
  ],
  [
    "servisi",
    /\b(?:ni redno servisiran|ni bil redno vzdrzevan|ni redno vzdrzevan)/,
    "Vprašanje rednega vzdrževanja",
    true,
  ],
  [
    "servisi",
    /\b(?:redno servisiran|redno vzdrzevan|servis opravljen|opravljen servis)/,
    "Navedeno vzdrževanje",
  ],
];

export function signals(description: string) {
  const found = new Map<string, Signal>();
  for (const raw of description
    .slice(0, 100000)
    .split(
      /(?<!\d)[.!]|(?<=\d)\.(?=\s+(?!lastnik))|[;\n]|,(?!\s*da\b)|\b(?:ampak|vendar|toda|čeprav|kljub temu|in tudi|in občasno|in včasih)\b/i,
    )) {
    const original = fold(raw);
    const clause = original
      .replace(/\bposkodovann\b/g, "poskodovan")
      .replace(/\bposkodovn\b/g, "poskodovan")
      .replace(/\bgarancje\b/g, "garancije")
      .replace(/\bservisna kniga\b/g, "servisna knjiga")
      .replace(/\bni\s+bil\s+nikol\b/g, "ni bil nikoli");
    if (!clause) continue;
    const seen = new Set<string>();
    for (const [topic, re, label, check] of rules) {
      if (seen.has(topic)) continue;
      const match = re.exec(clause);
      if (!match) continue;
      seen.add(topic);
      const multipleNegation =
        /\b(?:ni (?:res|znano|dokazano|potrjeno)|ne trdim|ne morem (?:reci|trditi|potrditi)|ne zagotavljam|ni brez|ni bil brez|ni bil neposkodovan|ni bil nekaramboliran|ni bil ne|ne drzi|ni zatrjevano|ni neposkodovan|ni nekaramboliran|ni ne|ne pomeni|ni nemogoce|ne morem jamciti|ni nujno|ni mogoce potrditi|ni razvidno|ne vemo|brez zagotovila)\b/.test(
          clause,
        );
      const uncertain =
        original !== clause ||
        multipleNegation ||
        /\?|\b(?:morda|mogoce|verjetno|ni jasno|ne vem|naj bi|domnevno|baje|menda|po vsej verjetnosti|ce je|lahko da|nisem preprican|nismo prepricani)\b/.test(
          clause,
        ) ||
        (topic === "poškodbe" &&
          /\b(?:le|samo|manjse|vecje|vecjih|vidnih|trenutno|od toce|razen|vidne|hujse|resneje|huje|mocneje|prej|karoserija)\b/.test(
            clause,
          )) ||
        (topic === "garancija" &&
          /\b(?:ni potekla|ni se potekla|ni izkljucena|ni omejena|ni obvezna|ni bila uveljavljena|ni vkljucena v ceno|moznost|dopla[cč]ilo)\b/.test(
            clause,
          ));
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
  const opposing = [
    ["poškodbe", "Brez poškodb", "Omenjene poškodbe"],
    ["garancija", "Brez garancije", "Omenjena garancija"],
    ["dim", "Motor naj", "Omenjeno dimljenje"],
    ["lastništvo", "Prvo lastništvo", "Predhodno"],
    ["lastništvo", "Prvo lastništvo", "Več lastnikov"],
    ["servisi", "Manjka", "Omenjena servisna"],
    ["cena", "Fiksna cena", "Možnost pogajanj"],
    ["rok", "Kratek rok", "Prodaja brez"],
  ];
  for (const [topic, left, right] of opposing) {
    const labels = claims.filter((c) => c.topic === topic).map((c) => c.label);
    if (
      labels.some((l) => l.startsWith(left)) &&
      labels.some((l) => l.startsWith(right)) &&
      !warnings.some((x) => x.includes("(" + topic + ")"))
    )
      warnings.push("Preverite morebitno neskladje navedb (" + topic + ").");
  }
  const km = /^[\d.\s]+(?:km)?$/i.test(s.mileage?.trim() ?? "")
    ? parseNumber(s.mileage)
    : null;
  const year =
    /^\d{4}$/.test(s.year?.trim()) && Number(s.year) > 0
      ? Number(s.year)
      : null;
  const age = year === null ? null : now.getFullYear() - year;
  if (age !== null && age < 0)
    warnings.push("Letnik je v prihodnosti. Preverite podatek.");
  if (s.mileage && km === null)
    warnings.push("Števila kilometrov ni mogoče razbrati.");
  if (s.year && year === null) warnings.push("Letnika ni mogoče razbrati.");
  if (km !== null) {
    const odometer =
      /(?:prevoženih|prevozenih|prevoženo|prevozeno|stanje števca|stanje stevca|kilometri|števec|stevec)\s*[:=]?\s*(\d{1,3}(?:[. \u00a0]\d{3})+|\d+)\s*km\b/gi;
    for (const match of (v.description ?? "").matchAll(odometer)) {
      const other = parseNumber(match[1]);
      if (other !== null && other !== km) {
        warnings.push(
          "V opisu je navedeno »" +
            match[0] +
            "«, v podatkih pa " +
            km.toLocaleString("sl-SI") +
            " km. Preverite datuma odčitkov.",
        );
        break;
      }
    }
  }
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
    moč: s.power?.trim() || s.hp?.trim(),
    VIN: vin,
    oprema: v.equipment?.some((x) => x.trim()),
    opis: v.description?.trim(),
    "servisna dokumentacija":
      !claims.some(
        (c) => c.topic === "servisi" && c.label.startsWith("Manjka"),
      ) &&
      ((s.service?.trim() &&
        !/^(?:ni|brez|ne|manjka|neznano)\b/.test(fold(s.service))) ||
        claims.some((c) => c.label === "Omenjena servisna dokumentacija")),
  };
  const missing = Object.keys(fields).filter((key) => !fields[key]);
  const present = Object.keys(fields).filter((key) => Boolean(fields[key]));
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
  if (claims.some((c) => c.label === "Omejeno kritje ali izključitev"))
    questions.push(
      "Katere dele in posege garancija izključuje? Mi lahko pokažete pisne pogoje?",
    );
  if (claims.some((c) => c.label === "Kratek rok prodaje"))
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
    present,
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
  const seen = new Set<string>();
  const history = (v.priceHistory ?? [])
    .filter(({ price, ts }) => {
      const key = ts + "_" + price;
      if (
        !Number.isFinite(price) ||
        price < 0 ||
        !Number.isSafeInteger(ts) ||
        ts < 0 ||
        seen.has(key)
      )
        return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => a.ts - b.ts);
  const first = history[0]?.price ?? v.priceNum ?? null;
  const latest = history.at(-1)?.price ?? v.priceNum ?? null;
  const delta =
    latest !== null && first !== null
      ? (Math.round(latest * 100) - Math.round(first * 100)) / 100
      : null;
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
  const lastTime = history.at(-1)?.ts ?? v.lastObserved;
  const age = elapsed(lastTime ?? 0, now);
  const conflicts =
    (lastTime ?? 0) > now ||
    (v.priceNum != null && v.priceNum !== latest) ||
    history.some((event, i) => i > 0 && event.ts === history[i - 1].ts);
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
    lastTime,
    conflicts,
  };
}

/** Descriptive statistics for the chosen observations only. */
export function comparableVehicles(subject: Vehicle, vehicles: Vehicle[]) {
  // Avoid counting the same linked advert more than once in legacy collections.
  const identity = (v: Vehicle) => {
    if (!v.url) return "local:" + v.id;
    try {
      const url = new URL(v.url);
      const id = [...url.searchParams].find(
        ([k]) => k.toLowerCase() === "id",
      )?.[1];
      return id
        ? "listing:" + id
        : "url:" + url.origin + url.pathname + url.search;
    } catch {
      return "local:" + v.id;
    }
  };
  const seen = new Set([identity(subject)]);
  return vehicles.filter((v) => {
    if (
      v.id === subject.id ||
      v.archived ||
      v.priceNum == null ||
      !Number.isFinite(v.priceNum) ||
      v.priceNum <= 0 ||
      ["sold", "removed", "expired"].includes(v.availability ?? "")
    )
      return false;
    const key = identity(v);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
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
