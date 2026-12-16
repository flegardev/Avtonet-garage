import { describe, it, expect } from "vitest";
import { JSDOM } from "jsdom";
import {
  analyze,
  signals,
  parseNumber,
  parseAmount,
  sample,
  stats,
} from "../src/v2/intel";
import {
  assess,
  listingIdentity,
  parseListing,
  registration,
} from "../src/v2/avtonet";

// Entirely synthetic, no marketplace fixtures, requests or seller data.
const url = "https://www.avto.net/Ads/details.asp?id=999001&ref=example";
const html =
  '<h1>Primer 2</h1><div class="price">12.400,50 €</div><div class="finance-price">11.999 €</div>' +
  "<table><tr><td>Prevoženih km:</td><td>45.000 km</td></tr><tr><td>Prva registracija</td><td>6/2021</td></tr></table>" +
  "<dl><dt>Moč motorja:</dt><dd>85 kW (116 KM)</dd><dt>Gorivo</dt><dd>Bencin</dd></dl>" +
  '<ul class="oprema"><li>Klima</li><li>Klima</li><li>ABS</li></ul>' +
  '<div id="opis">Ni poškodovan. Drugo vozilo ni več na voljo.</div>' +
  '<script>prodano</script><aside><span class="price">1 €</span></aside>';
const v = {
  url,
  priceNum: 12400.5,
  title: "Primer 2",
  availability: "active",
  lastVerified: 20,
};
describe("Shared offline adapter", () => {
  it("normalizes explicit price, specs, date and ID identically for inert strings and DOM", () => {
    const dom = new JSDOM(html);
    const parsed = parseListing(html, url);
    expect(parsed).toEqual(parseListing(dom.window.document, url));
    expect(parsed).toMatchObject({
      id: "avto_999001",
      url: url.split("&")[0],
      priceNum: 12400.5,
      financePrice: 11999,
      availability: "active",
      specs: { mileage: "45000", power: "85", hp: "116", fuel: "Bencin" },
      equipment: ["Klima", "ABS"],
      firstRegistration: "2021-06",
    });
    expect(parsed?.specs).not.toHaveProperty("year");
    expect(parsed?.sellerType).toBeUndefined();
    dom.window.close();
  });
  it.each([
    "https://avto.net.invalid/Ads/details.asp?id=2",
    url + "&ID=4",
    "https://avto.net@invalid.test/Ads/details.asp?id=2",
    "javascript:alert(1)",
    "https://avto.net/?id=4",
    url.replace("999001", "x"),
  ])("rejects foreign or ambiguous URL %s", (bad) =>
    expect(listingIdentity(bad)).toBeNull(),
  );
  it.each([
    "<h1>A</h1><div class=price>od 500 € na mesec</div>",
    "<h1>A</h1><div class=finance-price>9.999 €</div>",
    "<h1>A</h1><div class=price>polog 2.000 €</div>",
    "<h1>A</h1><div class=price>8.000 €</div><div class=price>9.000 €</div>",
    "<h1>A</h1><div class=price>Cena po dogovoru</div>",
    "<h1>A</h1><p>400 €</p>",
  ])("rejects misleading price %s", (s) =>
    expect(parseListing(s, url)?.priceNum).toBeNull(),
  );
  it("keeps explicitly labeled finance separate even when nested", () => {
    const fixture =
      '<h1>Test</h1><p>Cena ob financiranju <span class="price">7.500 €</span></p><dl><dt>Gotovinska cena</dt><dd>8.500 €</dd></dl>';
    expect(parseListing(fixture, url)).toMatchObject({
      priceNum: 8500,
      financePrice: 7500,
    });
    expect(
      parseListing(
        '<h1>Test</h1><div class="price">Cena ob financiranju 7.500 €</div>',
        url,
      ),
    ).toMatchObject({ priceNum: null, financePrice: 7500 });
    expect(parseAmount("90000 km")).toBeNull();
    expect(parseAmount("83 kW")).toBeNull();
    expect(parseAmount("12.750,22 EUR")).toBe(12750.22);
  });
  it("rejects identity mismatch for monitoring", () => {
    expect(assess({ ...v, id: "avto_9876" }, 200, html)).toMatchObject({
      outcome: "unknown",
      lastVerified: 20,
    });
  });
  it("requires a single title and declines oversize fixtures", () => {
    expect(parseListing("<h1>A</h1>" + html, url)).toBeNull();
    expect(parseListing(html + " ".repeat(2_000_000), url)).toBeNull();
    expect(registration("13/2020")).toBeUndefined();
  });
  it.each([
    ["1.200,50 €", 1200.5],
    ["0 km", 0],
    ["2\u00a0345 km", 2345],
    ["€ 1 800", 1800],
    ["1,200.20", null],
    ["", null],
    ["0.00", null],
    ["10–20 €", null],
    ["-50", null],
  ] as const)("normalizes %s", (s, n) => expect(parseNumber(s)).toBe(n));
});

describe("Attempt and confirmation are independent", () => {
  it.each([
    [429, "rate_limited"],
    [401, "restricted"],
    [403, "restricted"],
    [0, "network_unavailable"],
    [500, "unknown"],
    [503, "unknown"],
    [302, "unknown"],
    [200, "parse_failed"],
  ] as const)("status %i never advances verification", (code, outcome) => {
    expect(assess(v, code, "", 30)).toEqual({
      outcome,
      lastAttempt: 30,
      lastVerified: 20,
    });
  });
  it("keeps challenge, missing price and removed states separate", () => {
    expect(assess(v, 200, "<title>Access denied</title>").outcome).toBe(
      "restricted",
    );
    expect(assess(v, 200, "<h1>Vehicle</h1>").outcome).toBe("unknown");
    expect(assess(v, 404, "").outcome).toBe("removed");
    expect(assess(v, 410, "").outcome).toBe("removed");
    expect(
      assess(v, 200, "<h1>Oglas je potekel</h1>").listing?.availability,
    ).toBe("expired");
    expect(assess(v, 200, "<h1>Prodano</h1>").outcome).toBe("sold");
  });
  it("retains availability on a small discount and requires matching content for unchanged", () => {
    const r = assess({ ...v, priceNum: 12401 }, 200, html, 30);
    expect(r).toMatchObject({
      outcome: "price_changed",
      lastVerified: 30,
      listing: { availability: "active" },
    });
    expect(assess({ url }, 200, html).outcome).toBe("checked");
    expect(assess({ ...v, ...r.listing }, 200, html).outcome).toBe("unchanged");
    expect(
      assess({ ...v, ...r.listing }, 200, html.replace("Bencin", "Dizel"))
        .outcome,
    ).toBe("listing_changed");
  });
});

describe("Slovenian claims, evidence and price history", () => {
  it.each([
    ["Ni poškodovan.", "Brez poškodb"],
    ["Brez garancije.", "Brez garancije"],
    ["Ne dimi.", "Motor naj ne bi dimil"],
    ["Smo prvi lastniki.", "Prvo lastništvo"],
    ["Cena ni fiksna.", "Možnost pogajanj"],
    ["Nujna prodaja.", "Kratek rok prodaje"],
    ["Je morda poškodovan?", "Nejasna navedba"],
  ])("interprets %s in context", (s, label) => {
    const found = signals(s);
    expect(found).toHaveLength(1);
    expect(found[0].label).toContain(label);
    expect(found[0].snippet).toBeTruthy();
  });
  it("counts duplicates and conflicting claims", () => {
    const a = analyze({ description: "Ne dimi. Ne dimi. Včasih dimi." });
    expect(a.claims[0].count).toBe(2);
    expect(a.warnings[0]).toContain("neskladje");
    expect(a.missing).toContain("VIN");
    expect(a.questions.join(" ")).toContain("hladen zagon");
  });
  it("uses explicit documentation fields without claiming proof", () => {
    const a = analyze({
      specs: { service: "Pogovor z lastnikom" },
      vin: "skrajšana",
      description: "Garancija je potekla. Prodaja ni nujna.",
    });
    expect(a.missing).not.toContain("servisna dokumentacija");
    expect(a.missing).toContain("VIN");
    expect(a.claims.map((c) => c.label)).toEqual([
      "Brez garancije",
      "Prodaja brez naglice",
    ]);
  });
  it("shows a transparent count, preserves zero and never estimates a market value", () => {
    const a = analyze(
      { specs: { year: "2020", mileage: "0 km" }, priceNum: 0 },
      new Date(2025, 0, 1),
    );
    expect(a.age).toBe(5);
    expect(a.annualKm).toBe(0);
    expect(a.score).toBe(25);
    expect(a).not.toHaveProperty("estimatedValue");
  });
  it("orders observations, identifies first discount, handles missing and zero", () => {
    const ordered = stats(
      {
        priceHistory: [
          { ts: 2, price: 98 },
          { ts: 1, price: 100 },
        ],
      },
      86400001,
    );
    expect(ordered).toMatchObject({
      first: 100,
      latest: 98,
      delta: -2,
      percent: -2,
      dropped: true,
      min: 98,
      max: 100,
      days: 1,
    });
    expect(stats({ priceNum: 0 }).percent).toBeNull();
    expect(stats({}).latest).toBeNull();
  });
  it("requires three positive asking prices and supports odd and even samples", () => {
    expect(sample([0, 5, 9])).toBeNull();
    expect(sample([7, 3, 4])).toEqual({ n: 3, min: 3, max: 7, median: 4 });
    expect(sample([10, 12, 25, 5])?.median).toBe(11);
  });
});
