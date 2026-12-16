import { useState } from "react";
import { ClipboardCopy, Check, CircleHelp } from "lucide-react";
import {
  analyze,
  comparableVehicles,
  parseAmount,
  sample,
  stats,
} from "./intel";
import type { Vehicle } from "./store";
import "./intel.css";

type Props = {
  v: Vehicle;
  vehicles: Vehicle[];
  patch: (changes: Partial<Vehicle>) => unknown;
};
const eur = (n: number | null) =>
  n === null
    ? "—"
    : n.toLocaleString("sl-SI", {
        style: "currency",
        currency: "EUR",
        minimumFractionDigits: 0,
      });
const date = (t?: number) =>
  t ? new Date(t).toLocaleString("sl-SI") : "ni podatka";

export function Advisor({ v, patch }: Props) {
  const a = analyze(v);
  const [copy, setCopy] = useState("");
  const [omit, setOmit] = useState<string[]>([]);
  const questions = a.questions.filter((q) => !omit.includes(q));
  async function copyAll() {
    try {
      await navigator.clipboard.writeText(questions.join("\n"));
      setCopy("Izbrana vprašanja so kopirana.");
    } catch {
      setCopy("Kopiranje ni uspelo. Označite in kopirajte besedilo ročno.");
    }
  }
  return (
    <div className="ai-stack">
      <section className="panel">
        <div className="row">
          <span
            className="ai-score"
            style={{
              background:
                "conic-gradient(var(--accent) " + a.score + "%,var(--line) 0)",
            }}
          >
            <strong>{a.score} %</strong>
          </span>
          <div>
            <h2>Popolnost podatkov</h2>
            <p>
              {a.total - a.missing.length} od {a.total} enakovrednih podatkov je
              navedenih.
            </p>
          </div>
        </div>
        <p>
          Delež meri izpolnjenost zapisa. Stanje, zgodovino in vrednost
          preverite posebej.
        </p>
        {a.missing.length > 0 && (
          <p>
            <b>Manjkajoči podatki</b> · {a.missing.join(", ")}
          </p>
        )}
        <details>
          <summary>Za kaj šteje vsaka točka?</summary>
          <p>
            Vsaka postavka šteje enkrat. Rezultat je zaokrožen na cel odstotek.
            VIN preverjamo samo po dolžini in znakih.
          </p>
          <p>Upoštevano · {a.present.join(", ") || "še nič"}</p>
          <p>
            Omenjena servisna knjižica lahko šteje kot navedba dokumentacije.
            Obstoj in vsebino preverite sami. Zasebna dokazila na odstotek ne
            vplivajo.
          </p>
        </details>
        <details>
          <summary>Vpisani tehnični podatki</summary>
          <dl className="ai-metrics">
            {[
              ["Letnik", v.specs.year],
              ["Prevoženi km", v.specs.mileage],
              ["Gorivo", v.specs.fuel],
              ["Menjalnik", v.specs.transmission],
              ["Moč (kW)", v.specs.power],
              ["VIN", v.vin],
            ].map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value || "—"}</dd>
              </div>
            ))}
          </dl>
          <p>Oprema · {v.equipment.join(", ") || "—"}</p>
          <p>Servisna dokumentacija · {v.specs.service || "—"}</p>
        </details>
        {a.annualKm !== null && (
          <p>
            Razlika med tekočim letom in letnikom · {a.age}. Okvirno povprečje
            je {a.annualKm.toLocaleString("sl-SI")} km na leto. Datum prve
            registracije se lahko razlikuje.
          </p>
        )}
        {a.warnings.map((x) => (
          <p className="ai-check" key={x}>
            {x}
          </p>
        ))}
      </section>
      <section className="panel">
        <h2>Navedbe v opisu</h2>
        <p>
          Samodejna razlaga je lahko napačna. Primerjajte jo z besedilom in
          dokazili.
        </p>
        {!a.claims.length && (
          <p>
            {v.description
              ? "V opisu ni prepoznanih navedb."
              : "Za razlago dodajte svoj povzetek navedb prodajalca."}
          </p>
        )}
        {a.claims.map((c) => (
          <div
            key={c.label}
            className={"ai-claim " + (c.severity === "check" ? "ai-check" : "")}
          >
            <strong>
              {c.severity === "check" ? "Preverite · " : ""}
              {c.label} {c.count > 1 ? " × " + c.count : ""}
            </strong>
            <q>{c.snippet}</q>
          </div>
        ))}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            patch({
              description: String(new FormData(e.currentTarget).get("summary")),
            });
          }}
        >
          <label>
            Moj povzetek navedb
            <textarea
              key={v.description}
              name="summary"
              rows={3}
              maxLength={100000}
              defaultValue={v.description}
            />
          </label>
          <button type="submit">Posodobi razlago</button>
        </form>
      </section>
      <section className="panel">
        <h2>Vprašanja za prodajalca</h2>
        <p>
          Vprašanja se prilagodijo vpisanim kilometrom, VIN in navedbam v opisu.
          Izbor velja do zaprtja tega pogleda.
        </p>
        {a.questions.map((q) => (
          <label key={q} className="ai-option">
            <input
              type="checkbox"
              checked={!omit.includes(q)}
              onChange={(e) => {
                setOmit(
                  e.currentTarget.checked
                    ? omit.filter((x) => x !== q)
                    : [...omit, q],
                );
                setCopy("");
              }}
            />
            {q}
          </label>
        ))}
        <button
          className="primary"
          type="button"
          disabled={!questions.length}
          onClick={copyAll}
        >
          <ClipboardCopy size={16} /> Kopiraj ({questions.length})
        </button>
        <p role="status">{copy}</p>
        <h3>Moja preverjanja</h3>
        <p>
          {v.evidence?.trim()
            ? "Ta zapis ste dodali sami."
            : "Dokazil še niste zabeležili. Preverite VIN, račune in pisne pogoje garancije."}
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            patch({
              evidence: String(new FormData(e.currentTarget).get("evidence")),
            });
          }}
        >
          <label>
            Osebno preverjena dokazila
            <textarea
              key={v.evidence}
              name="evidence"
              maxLength={100000}
              rows={3}
              defaultValue={v.evidence}
              placeholder="Kaj ste preverili, kdaj in na podlagi katerega dokumenta?"
            />
          </label>
          <button type="submit">
            <Check size={16} /> Shrani dokazila
          </button>
        </form>
      </section>
    </div>
  );
}

function Timeline({ data }: { data: ReturnType<typeof stats> }) {
  const { history, min, max } = data;
  const [index, select] = useState(history.length - 1);
  const i = Math.min(index, history.length - 1);
  const [limit, more] = useState(20);
  if (min === null || max === null || !history.length)
    return <p>Vpišite ceno za začetek beleženja.</p>;
  const x = (j: number) =>
    history.length === 1 ? 300 : 10 + (580 * j) / (history.length - 1);
  const y = (n: number) =>
    max === min ? 70 : 126 - (112 * (n - min)) / (max - min);
  const current = history[i];
  const change = i === 0 ? null : current.price - history[i - 1].price;
  const event =
    change === null
      ? "Prva zabeležena cena"
      : change === 0
        ? "Brez spremembe"
        : (change > 0 ? "Podražitev za " : "Znižanje za ") +
          eur(Math.abs(change));
  return (
    <div>
      <div className="row">
        <strong>{eur(current.price)}</strong>{" "}
        <span>
          {date(current.ts)} · {i + 1} / {history.length} · {event}
        </span>
      </div>
      <svg
        viewBox="0 0 600 140"
        className="ai-chart"
        onPointerDown={(e) => {
          const bounds = e.currentTarget.getBoundingClientRect();
          const fraction =
            ((600 * (e.clientX - bounds.left)) / bounds.width - 10) / 580;
          select(
            Math.round(
              Math.min(1, Math.max(0, fraction)) * (history.length - 1),
            ),
          );
        }}
        role="img"
        aria-label="Zaporedje zapisanih cen. Vsi zneski so na voljo pod grafom."
      >
        {[14, 70, 126].map((n) => (
          <path key={n} d={"M0 " + n + "h600"} stroke="var(--line)" />
        ))}
        <polyline
          fill="none"
          stroke="var(--accent)"
          strokeLinejoin="round"
          strokeWidth="3"
          points={history.map((p, j) => x(j) + "," + y(p.price)).join(" ")}
        />
        <path
          d={"M" + x(i) + " 0v140"}
          strokeDasharray="4"
          stroke="currentColor"
        />
        <circle
          cx={x(i)}
          cy={y(current.price)}
          r="6"
          fill="var(--accent)"
          stroke="var(--panel)"
          strokeWidth="2"
        />
      </svg>
      {history.length > 1 && (
        <label>
          Zaporedna meritev
          <input
            type="range"
            min={0}
            max={history.length - 1}
            value={i}
            aria-valuetext={
              eur(current.price) + " · " + date(current.ts) + " · " + event
            }
            onChange={(e) => select(e.currentTarget.valueAsNumber)}
          />
        </label>
      )}
      <details>
        <summary>Vsi zapisi ({history.length})</summary>
        {history
          .slice(-limit)
          .reverse()
          .map((p, j) => (
            <div className="ai-claim" key={j}>
              <span>{date(p.ts)}</span>
              <b>{eur(p.price)}</b>
            </div>
          ))}
        {limit < history.length && (
          <button type="button" onClick={() => more(limit + 50)}>
            Prikaži starejše
          </button>
        )}
      </details>
    </div>
  );
}

function Comparables({ v, vehicles }: Pick<Props, "v" | "vehicles">) {
  const [ids, pick] = useState<string[]>([]);
  const [query, filter] = useState("");
  const options = comparableVehicles(v, vehicles);
  const chosen = options.filter((o) => ids.includes(o.id));
  const result = sample(chosen.map((o) => o.priceNum ?? 0));
  const ages = chosen
    .map((o) => stats(o))
    .filter((data) => !data.conflicts && data.age !== null)
    .map((data) => data.age!);
  const unknown = chosen.length - ages.length;
  const others = options
    .filter(
      (o) =>
        !ids.includes(o.id) &&
        o.title.toLowerCase().includes(query.trim().toLowerCase()),
    )
    .slice(0, 20);
  return (
    <section className="panel">
      <h2>Primerljive oglaševane cene</h2>
      <p>
        Izberite vsaj tri druga vozila s podobnim letnikom, pogonom, opremo in
        kilometri. Prikaz vključuje samo vaš izbor. Končne prodajne cene niso
        znane.
      </p>
      {options.length > 20 && (
        <label>
          Iskanje po naslovu · do 20 zadetkov
          <input
            value={query}
            onChange={(e) => filter(e.currentTarget.value)}
          />
        </label>
      )}
      {[...chosen, ...others].map((o) => (
        <label className="ai-option" key={o.id}>
          <input
            type="checkbox"
            checked={ids.includes(o.id)}
            onChange={(e) =>
              pick(
                e.currentTarget.checked
                  ? [...ids, o.id]
                  : ids.filter((k) => k !== o.id),
              )
            }
          />
          <span>
            {o.title} · {o.specs.year || "—"} · {o.specs.mileage || "—"} ·{" "}
            {eur(o.priceNum ?? null)} · {date(stats(o).lastTime)}
          </span>
        </label>
      ))}
      {result ? (
        <p>
          <b>Mediana {eur(result.median)}</b> · razpon {eur(result.min)} –{" "}
          {eur(result.max)} · število vozil {result.n}
          <br />
          {ages.length > 0 && (
            <>Najstarejša znana cena · {Math.max(...ages)} d. </>
          )}
          {unknown > 0 && <>Neznana ali sporna starost cen · {unknown}.</>}
        </p>
      ) : (
        <p>Premalo primerjav ({chosen.length}/3). Tržna ocena ni na voljo.</p>
      )}
      <p>
        Izbor je lahko pristranski ali zastarel. Mediana opisuje izbrani vzorec
        oglasov. Razlik v kilometrih nismo preračunali v denar.
      </p>
    </section>
  );
}

export function Prices({ v, vehicles, patch }: Props) {
  const data = stats(v);
  const [error, setError] = useState("");
  const reached =
    v.targetPrice != null && v.priceNum != null && v.priceNum <= v.targetPrice;
  const metrics = [
    ["Prva cena", eur(data.first)],
    ["Zadnja cena", eur(data.latest)],
    [
      "Sprememba",
      eur(data.delta) +
        (data.percent !== null
          ? " (" +
            data.percent.toLocaleString("sl-SI", { maximumFractionDigits: 2 }) +
            " %)"
          : ""),
    ],
    ["Najnižja", eur(data.min)],
    ["Najvišja", eur(data.max)],
    ["Dni od prve cene", data.days ?? "—"],
  ];
  return (
    <div className="ai-stack">
      <section className="panel">
        <h2>Oglaševana cena</h2>
        <dl className="ai-metrics">
          {metrics.map(([k, n]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{n}</dd>
            </div>
          ))}
        </dl>
        <Timeline key={data.history.length} data={data} />
        <p>
          Zadnji zapis cene · {date(data.lastTime)}{" "}
          {data.age != null ? " (" + data.age + " d)" : ""}
        </p>
        {data.conflicts && (
          <p className="ai-check">
            Čas ali cena v zgodovini se ne ujema z drugimi podatki. Preverite
            zapise pred primerjavo.
          </p>
        )}
        {v.priceNum == null && data.latest != null && (
          <p className="ai-check">
            Trenutna cena ni navedena. Graf prikazuje pretekle zapise.
          </p>
        )}
        <p>
          Samodejno spremljanje je izključeno. Prikazane cene lahko zastarajo.
        </p>
        {(!!v.lastAttempt || !!v.lastVerified) && (
          <p>
            Zadnji poskus · {date(v.lastAttempt)} · Uspešna potrditev ·{" "}
            {date(v.lastVerified)}
          </p>
        )}
        {v.priceConditions && <p>Pogoji · {v.priceConditions}</p>}
        {v.financePrice != null && (
          <p>Ob financiranju · {eur(v.financePrice)}</p>
        )}
        {reached && <p className="ai-check">Vpisana cena dosega vaš cilj.</p>}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const fields = new FormData(e.currentTarget);
            const price = String(fields.get("price")).trim();
            const target = String(fields.get("target")).trim();
            const priceNum = parseAmount(price);
            const targetPrice = parseAmount(target);
            if (
              (price &&
                (priceNum === null || priceNum <= 0 || priceNum > 10000000)) ||
              (target &&
                (targetPrice === null ||
                  targetPrice <= 0 ||
                  targetPrice > 10000000))
            ) {
              setError(
                "Vnesite pozitiven znesek do 10.000.000 € v obliki 12.500,50.",
              );
              return;
            }
            if (!price && targetPrice === (v.targetPrice ?? null)) {
              setError("Vnesite novo ceno ali spremenite cilj.");
              return;
            }
            setError("");
            patch({
              ...(price ? { priceNum } : {}),
              ...(targetPrice === (v.targetPrice ?? null)
                ? {}
                : { targetPrice: targetPrice ?? undefined }),
            });
          }}
        >
          <div className="row">
            <label>
              Nova cena (€)
              <input
                key={v.priceNum}
                name="price"
                inputMode="decimal"
                placeholder="npr. 12.500"
              />
            </label>
            <label>
              Ciljna cena (€)
              <input
                key={v.targetPrice}
                name="target"
                inputMode="decimal"
                defaultValue={v.targetPrice?.toLocaleString("sl-SI")}
              />
            </label>
            <button type="submit" className="primary">
              Shrani cene
            </button>
          </div>
          {error && <p role="alert">{error}</p>}
          <p>
            <CircleHelp size={14} /> Prazno polje za novo ceno ohrani zadnjo
            ceno. Izbris cilja izključi opozorilo zanj.
          </p>
        </form>
      </section>
      <Comparables v={v} vehicles={vehicles} />
    </div>
  );
}
