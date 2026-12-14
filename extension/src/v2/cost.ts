/** All amounts in EUR. Values are hypothetical user inputs, never market estimates. */
export const groups = [
  [
    "Nakup in financiranje",
    [
      ["price", "Nakupna cena (€)"],
      ["down", "Polog (€)"],
      ["months", "Število obrokov", 600],
      ["rate", "Letna obrestna mera (%)", 100],
      ["loss", "Letni padec vrednosti (%)", 100],
    ],
  ],
  [
    "Vožnja",
    [
      ["km", "Kilometri na leto"],
      ["litres", "Gorivo (l/100 km)"],
      ["perLitre", "Cena litra (€)"],
      ["kwh", "Elektrika (kWh/100 km)"],
      ["perKwh", "Cena kWh (€)"],
    ],
  ],
  [
    "Letni izdatki v evrih",
    [
      ["insurance", "Zavarovanje"],
      ["registration", "Registracija"],
      ["inspection", "Tehnični pregled"],
      ["maintenance", "Vzdrževanje"],
      ["tyres", "Pnevmatike"],
      ["parking", "Parkiranje"],
      ["vignette", "Vinjeta"],
      ["repairs", "Rezerva za popravila"],
    ],
  ],
] as const;

export type Assumptions = Record<string, number>;
export const fields = groups.flatMap(
  ([, items]) => [...items] as readonly (readonly [string, string, number?])[],
);
export function scenario(price?: number | null): Assumptions {
  return {
    ...Object.fromEntries(fields.map(([key]) => [key, 0])),
    km: 15000,
    price: price ?? 0,
  };
}
export function estimate(a: Assumptions) {
  if (
    fields.some(
      ([key, , max]) =>
        !Number.isFinite(a[key]) || a[key] < 0 || a[key] > (max ?? 10_000_000),
    )
  )
    throw Error("Preverite obseg in vnesite vsa števila.");
  if (a.price <= 0) throw Error("Vnesite nakupno ceno.");
  if (!Number.isInteger(a.months) || !Number.isInteger(a.km))
    throw Error("Vnesite celo število obrokov in kilometrov.");
  if (a.down > a.price) throw Error("Polog ne sme preseči cene.");
  if (!a.months && (a.rate || a.down))
    throw Error(
      "Pri nakupu brez financiranja nastavite polog in obrestno mero na nič.",
    );
  if ((a.litres > 0 && !a.perLitre) || (a.kwh > 0 && !a.perKwh))
    throw Error("Vnesite še ceno za izbrani vir energije.");
  const breakdown: [string, number][] = [
    ["Gorivo", (a.km / 100) * a.litres * a.perLitre],
    ["Elektrika", (a.km / 100) * a.kwh * a.perKwh],
    ...groups[2][1].map(([key, title]): [string, number] => [title, a[key]]),
  ];
  const annual = breakdown.reduce((sum, [, n]) => sum + n, 0);
  const upfront = a.months ? a.down : a.price;
  const principal = a.price - upfront;
  const rate = a.rate / 1200;
  // expm1 avoids cancellation on small nominal interest rates.
  const payment = !a.months
    ? 0
    : rate
      ? (principal * rate) / -Math.expm1(-a.months * Math.log1p(rate))
      : principal / a.months;
  function horizon(years: number) {
    let balance = principal,
      interest = 0;
    for (let i = 0; i < Math.min(years * 12, a.months); i++) {
      const charge = balance * rate;
      balance = Math.max(0, balance + charge - payment);
      interest += charge;
    }
    const loss = a.price * (1 - (1 - a.loss / 100) ** years);
    return { interest, loss, total: annual * years + loss + interest };
  }
  const three = horizon(3),
    five = horizon(5);
  return {
    annual,
    breakdown,
    upfront,
    payment,
    three,
    five,
    monthly: five.total / 60,
    perKm: a.km ? five.total / (5 * a.km) : null,
  };
}
export function money(value: number | null | undefined, digits = 2) {
  return value == null || !Number.isFinite(value)
    ? "—"
    : value.toLocaleString("sl-SI", {
        style: "currency",
        currency: "EUR",
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
      });
}
export function weightedRows<T extends { group: string }>(
  rows: T[],
  weights: Record<string, number>,
) {
  return rows
    .filter((r) => weights[r.group] !== 0)
    .sort((a, b) => (weights[b.group] ?? 1) - (weights[a.group] ?? 1));
}
export function gaps(prices: (number | null | undefined)[]) {
  const min = Math.min(
    ...prices.flatMap((p) =>
      typeof p === "number" && Number.isFinite(p) ? [p] : [],
    ),
  );
  return prices.map((p) => (p == null || !Number.isFinite(p) ? null : p - min));
}
export function localDate(date = new Date()) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}
export function sumByMonth(expenses: { amount: number; date: string }[]) {
  const months = new Map<string, number>();
  for (const entry of expenses) {
    const month = entry.date.slice(0, 7);
    months.set(month, (months.get(month) ?? 0) + entry.amount);
  }
  return [...months].sort(([a], [b]) => b.localeCompare(a));
}
