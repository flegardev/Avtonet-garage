/**
 * Offline contract tests only. Never fetch, inspect a tab or attach observers.
 * A document and a worker string both go through the same inert HTML parser.
 */
import { parse, type DefaultTreeAdapterMap } from "parse5";
import { parseNumber, parseAmount } from "./intel";
import type { Vehicle } from "./store";

type Node = DefaultTreeAdapterMap["node"];
function attr(node: Node, key: string) {
  return "attrs" in node
    ? (node.attrs.find((a) => a.name === key)?.value ?? "")
    : "";
}
const space = (v: string) => v.trim().replace(/\s+/g, " ");
const key = (n: Node) =>
  space([attr(n, "id"), attr(n, "class")].join(" "))
    .toLowerCase()
    .split(" ");
const has = (n: Node, ...classes: string[]) =>
  key(n).some((s) => classes.includes(s));

export function listingIdentity(input: string) {
  try {
    const u = new URL(input);
    if (
      u.username ||
      u.password ||
      u.port ||
      !/^https?:$/.test(u.protocol) ||
      !/^(www\.)?avto\.net$/.test(u.hostname) ||
      !/^\/ads\/details\.asp$/i.test(u.pathname)
    )
      return null;
    const ids = [...u.searchParams].filter(
      ([key]) => key.toLowerCase() === "id",
    );
    if (ids.length !== 1 || !/^[1-9]\d{0,15}$/.test(ids[0][1])) return null;
    const id = ids[0][1];
    return {
      id: "avto_" + id,
      url: "https://www.avto.net/Ads/details.asp?id=" + id,
    };
  } catch {
    return null;
  }
}

export function registration(value: string) {
  const m = space(value).match(/^(\d{1,2})\s*[./-]\s*(\d{4})$/);
  if (!m || Number(m[1]) < 1 || Number(m[1]) > 12) return undefined;
  return m[2] + "-" + m[1].padStart(2, "0");
}

type Listing = Partial<Vehicle> & {
  id: string;
  url: string;
  title: string;
  availability: "active" | "removed" | "sold" | "expired" | "unknown";
};
const labels: Record<string, string> = {
  letnik: "year",
  "leto izdelave": "year",
  "prevoženi km": "mileage",
  "prevoženih km": "mileage",
  prevoženo: "mileage",
  gorivo: "fuel",
  "vrsta goriva": "fuel",
  menjalnik: "transmission",
  moč: "power",
  "moč motorja": "power",
  motor: "engine",
  prostornina: "engine",
  pogon: "drive",
  karoserija: "bodyType",
  barva: "color",
  "število sedežev": "seats",
  "število vrat": "doors",
  "servisna dokumentacija": "service",
};

export function parseListing(
  input: string | Document,
  url: string,
): Listing | null {
  const identity = listingIdentity(url);
  const html =
    typeof input === "string" ? input : input.documentElement?.outerHTML;
  if (!identity || !html || html.length > 2_000_000) return null;
  const nodes: Node[] = [];
  const texts = new Map<Node, string>();
  const text = (n?: Node) => (n ? (texts.get(n) ?? "") : "");
  const tag = (n: Node) => ("tagName" in n ? n.tagName : "");
  let size = 0;
  function walk(n: Node, depth = 0): string {
    if (depth > 100 || nodes.length > 40_000 || size > 4_000_000)
      throw Error("Oversized listing");
    if (
      [
        "script",
        "style",
        "template",
        "noscript",
        "aside",
        "footer",
        "nav",
      ].includes(tag(n)) ||
      ("attrs" in n && n.attrs.some((a) => a.name === "hidden"))
    )
      return "";
    nodes.push(n);
    const value = space(
      "value" in n
        ? n.value
        : "childNodes" in n
          ? n.childNodes.map((c) => walk(c, depth + 1)).join(" ")
          : "",
    );
    texts.set(n, value);
    size += value.length;
    return value;
  }
  try {
    walk(parse(html));
  } catch {
    return null;
  }
  const heading = nodes.filter(
    (n) => tag(n) === "h1" || has(n, "classifiedadtitle", "ad-title"),
  );
  const title = text(heading[0]);
  const status =
    text(
      nodes.find((n) =>
        has(n, "listing-status", "sold-badge", "prodano-badge"),
      ),
    ) || title;
  const base = { ...identity, title, provenance: "fixture" };
  if (
    /^(?:oglas ni najden|oglas je bil umaknjen|oglas ni več na voljo)[.!]?$/i.test(
      status,
    )
  )
    return { ...base, availability: "removed" };
  if (/^oglas je potekel[.!]?$/i.test(status))
    return { ...base, availability: "expired" };
  if (/^(?:prodano|sold)\b/i.test(status))
    return { ...base, availability: "sold" };
  if (!title || new Set(heading.map(text)).size > 1 || title.length > 300)
    return null;
  const specs: Record<string, string> = {};
  const listing: Listing = {
    ...base,
    availability: "unknown",
    specs,
    equipment: [],
    images: [],
  };
  const cash = new Set<number>(),
    finance = new Set<number>();
  const conditions = new Set<string>();
  const price = (label: string, value: string) => {
    const line = space(label + " " + value);
    if (/po dogovoru|ni fiksna|po ponudbi|na povpraševanje/i.test(line))
      conditions.add(line);
    if (/obrok|mese[cč]|polog|na mesec|od\s*\d/i.test(line)) return;
    const amount = parseAmount(
      value.replace(
        /^(?:(?:redna|gotovinska) )?cena(?: (?:ob financiranju|s financiranjem))?\s*:?\s*/i,
        "",
      ),
    );
    if (amount === null || amount <= 0 || amount > 10000000) return;
    if (/financ|leasing/i.test(line)) finance.add(amount);
    else cash.add(amount);
  };
  function pair(label: string, value: string) {
    label = label.replace(/:$/, "").trim().toLowerCase();
    if (!value || value.length > 240) return;
    if (
      /^(?:(?:redna|gotovinska) )?cena(?: (?:ob financiranju|s financiranjem))?$/.test(
        label,
      )
    ) {
      price(label, value);
      return;
    }
    if (label === "prva registracija")
      listing.firstRegistration = registration(value);
    if (label === "znamka") listing.make = value;
    if (label === "model") listing.model = value;
    if (label === "vin") listing.vin = value;
    if (
      label === "prodajalec" &&
      /^(zasebnik|trgovec|fizična oseba|pravna oseba)$/i.test(value)
    )
      listing.sellerType = value;
    if (!Object.hasOwn(labels, label)) return;
    const field = labels[label];
    if (field === "mileage") {
      const km = parseNumber(value.replace(/\s*km$/i, ""));
      if (
        km !== null &&
        Number.isInteger(km) &&
        /^[\d .]+(?:km)?$/i.test(value)
      )
        specs.mileage = String(km);
    } else if (field === "power") {
      const kw = value.match(/(\d+(?:,\d+)?)\s*kw\b/i);
      const hp = value.match(/(\d+)\s*(?:km|ks|hp)\b/i);
      if (kw) specs.power = kw[1];
      if (hp) specs.hp = hp[1];
    } else if (field === "year") {
      if (/^\d{4}$/.test(value)) specs.year = value;
    } else specs[field] = value;
  }
  for (const n of nodes) {
    const children =
      "childNodes" in n ? n.childNodes.filter((c) => tag(c)) : [];
    if (tag(n) === "tr" || has(n, "spec-row", "property-row"))
      pair(text(children[0]), children.slice(1).map(text).join(" "));
    if (tag(n) === "dl")
      children.forEach((c, i) => {
        if (tag(c) === "dt" && children[i + 1] && tag(children[i + 1]) === "dd")
          pair(text(c), text(children[i + 1]));
      });
    if (
      has(n, "price", "price-main", "cena", "finance-price", "cash-price") &&
      text(n).length < 160
    ) {
      const parent = "parentNode" in n ? n.parentNode : null;
      const financed =
        has(n, "finance-price") ||
        !!(
          parent &&
          (has(parent, "finance", "financing", "finance-price") ||
            (/financ|leasing/i.test(text(parent)) &&
              text(parent).length < 120 &&
              text(parent).split(/€|EUR/i).length === 2))
        );
      price(financed ? "financiranje" : "", text(n));
    }
    if (has(n, "opis", "oglas-opis", "description-text"))
      listing.description = text(n).slice(0, 100000);
    if (has(n, "oprema", "equipment"))
      listing.equipment = [
        ...new Set(
          children
            .filter((c) => tag(c) === "li")
            .map(text)
            .filter((v) => v && v.length < 160),
        ),
      ];
  }
  listing.priceNum = cash.size === 1 ? [...cash][0] : null;
  if (finance.size === 1) listing.financePrice = [...finance][0];
  if (conditions.size) listing.priceConditions = [...conditions].join(" · ");
  if (
    listing.priceNum != null ||
    listing.priceConditions ||
    listing.financePrice != null
  )
    listing.availability = "active";
  return listing;
}

type Outcome =
  | "checked"
  | "unchanged"
  | "price_changed"
  | "listing_changed"
  | "removed"
  | "sold"
  | "restricted"
  | "rate_limited"
  | "network_unavailable"
  | "parse_failed"
  | "unknown";
type Result = {
  outcome: Outcome;
  lastAttempt: number;
  lastVerified?: number;
  listing?: Listing;
};

/** Classify a supplied response. Failures never carry a fresh listing or success timestamp. */
export function assess(
  v: Partial<Vehicle>,
  status: number,
  body: string,
  now = Date.now(),
): Result {
  const fail = (outcome: Outcome) => ({
    outcome,
    lastAttempt: now,
    lastVerified: v.lastVerified,
  });
  const ok = (outcome: Outcome, listing: Listing) => ({
    outcome,
    lastAttempt: now,
    lastVerified: now,
    listing,
  });
  const identity = listingIdentity(v.url ?? "");
  if (!identity || (v.id && v.id !== identity.id)) return fail("unknown");
  if (status === 0) return fail("network_unavailable");
  if (status === 429) return fail("rate_limited");
  if ([401, 403, 451].includes(status)) return fail("restricted");
  if ([404, 410].includes(status))
    return ok("removed", {
      ...identity,
      title: v.title ?? "",
      availability: "removed",
    });
  if (status !== 200) return fail("unknown");
  if (
    /<(?:title|h1)[^>]*>\s*(?:captcha|access denied|preverjanje dostopa|just a moment|verify you are human)/i.test(
      body,
    )
  )
    return fail("restricted");
  const parsed = parseListing(body, identity.url);
  if (!parsed) return fail("parse_failed");
  if (parsed.availability === "unknown") return fail("unknown");
  if (parsed.availability === "sold") return ok("sold", parsed);
  if (parsed.availability === "expired" || parsed.availability === "removed")
    return ok("removed", parsed);
  if (
    parsed.priceNum != null &&
    v.priceNum != null &&
    parsed.priceNum !== v.priceNum
  )
    return ok("price_changed", parsed);
  if (!v.lastVerified) return ok("checked", parsed);
  const changed =
    (
      [
        "title",
        "description",
        "financePrice",
        "priceConditions",
        "availability",
        "priceNum",
        "vin",
        "make",
        "model",
        "sellerType",
        "firstRegistration",
      ] as const
    ).some((k) => (v[k] ?? null) !== (parsed[k] ?? null)) ||
    Object.keys({ ...v.specs, ...parsed.specs }).some(
      (k) => v.specs?.[k] !== parsed.specs?.[k],
    ) ||
    JSON.stringify(v.equipment ?? []) !== JSON.stringify(parsed.equipment);
  return ok(changed ? "listing_changed" : "unchanged", parsed);
}
