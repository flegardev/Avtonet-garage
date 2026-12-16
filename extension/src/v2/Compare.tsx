import React, { useState } from "react";
import { CarFront, Printer } from "lucide-react";
import { analyze, stats } from "./intel";
import { estimate, gaps, money, weightedRows, sumMoney } from "./cost";
import type { Vehicle } from "./store";
import "./tools.css";

export function comparison(vehicles: Vehicle[]) {
  const differences = gaps(vehicles.map((v) => v.priceNum));
  return vehicles.map((v, i) => {
    const a = analyze(v);
    let costs;
    try {
      if (v.costs) costs = estimate(v.costs);
    } catch {
      /* Incomplete legacy assumptions are omitted. */
    }
    const s = v.specs;
    const equipment = v.equipment;
    const availability = new Map([
      ["active", "Aktiven"],
      ["sold", "Prodan"],
      ["removed", "Odstranjen"],
      ["unknown", "Neznano"],
      ["expired", "Potekel"],
    ]).get(v.availability ?? "");
    const expenses = v.inspection?.length
      ? sumMoney(v.inspection.map((item) => item.repair))
      : undefined;
    const claims = a.claims.map((c) => c.snippet);
    return {
      "Cena in stroški": {
        "Oglaševana cena": money(v.priceNum),
        "Od najnižje znane cene": money(differences[i]),
        "Cena s financiranjem": money(v.financePrice),
        Pogoji: v.priceConditions,
        "Moja ciljna cena": money(v.targetPrice),
        "Moja ocena · cena nakupa": money(costs ? v.costs?.price : null),
        "Tekoči stroški na leto": money(costs?.annual),
        "Denarni izdatki · 5 let": money(costs?.five.cash),
        "Padec vrednosti na leto":
          costs && v.costs
            ? v.costs.loss.toLocaleString("sl-SI") + " %"
            : undefined,
        "Moja ocena · 3 leta": money(costs?.three.total),
        "Moja ocena · mesečno": money(costs?.monthly),
        "Moja ocena · 5 let": money(costs?.five.total),
        "Moja ocena · na km": money(costs?.perKm, 3),
        "Moja ocena · km/leto": costs && v.costs?.km?.toLocaleString("sl-SI"),
        "Zgodovina cen": stats(v)
          .history.map(
            (p) =>
              new Date(p.ts).toLocaleDateString("sl-SI") +
              " · " +
              money(p.price),
          )
          .join("\n"),
      },
      Tehnika: {
        Letnik: s.year,
        "Prva registracija": v.firstRegistration,
        "Prevoženi kilometri": s.mileage || v.mileage,
        Karoserija: s.bodyType,
        "Prostornina (cm³)": s.engine || s.displacement,
        "Moč (kW)": s.power || s.kw,
        "Moč (KM)": s.hp,
        "0–100 km/h (s)": s.acceleration,
        Gorivo: s.fuel,
        "Poraba v oglasu": s.consumption,
        Menjalnik: s.transmission,
        Pogon: s.drive,
        Barva: s.color,
        Vrata: s.doors,
        Sedeži: s.seats,
      },
      Oprema: {
        "Navedena oprema": equipment.join(", "),
        Udobje: equipment
          .filter((x) =>
            /klim|sedež|ogrev|tempomat|navigaci|carplay|android auto|udob/i.test(
              x,
            ),
          )
          .join(", "),
        Varnost: equipment
          .filter((x) =>
            /zra[čc]n|airbag|abs\b|esp\b|isofix|zavir|pasu|mrtv|varnos/i.test(
              x,
            ),
          )
          .join(", "),
      },
      Oglas: {
        Razpoložljivost: availability || "—",
        "Popolnost oglasa": a.score + " %",
        "Trditve prodajalca": claims.join("\n"),
        "Servisna dokumentacija": s.service,
        "Servisne navedbe": claims
          .filter((x) => /servis|vzdrževa/i.test(x))
          .join("\n"),
        "Moja dokazila": v.evidence,
      },
      "Moja ocena": {
        Pomembnost: v.priority,
        Ocena: v.rating ? v.rating + " / 5" : undefined,
        Zapiski: v.buyerNotes,
        "Servisna zgodovina": v.buyerChecklist.includes(0)
          ? "Označena kot preverjena"
          : undefined,
        Ugotovitve: v.inspection
          ?.filter((t) => t.result || t.note || t.repair)
          .map((t) =>
            [t.label, t.result, t.note, t.repair ? money(t.repair) : ""]
              .filter(Boolean)
              .join(" · "),
          )
          .join("\n"),
        "Takojšnja dela": money(expenses),
      },
    };
  });
}

export default function Compare({ vehicles }: { vehicles: Vehicle[] }) {
  const [group, setGroup] = useState("");
  const [different, setDifferent] = useState(false);
  const [missing, setMissing] = useState(false);
  const [weights, setWeights] = useState<Record<string, number>>({});
  if (vehicles.length < 2 || vehicles.length > 4)
    return (
      <div className="panel">
        Za primerjavo izberite od dve do štiri vozila.
      </div>
    );
  const data: Record<string, Record<string, string | undefined>>[] =
    comparison(vehicles);
  const groups = Object.keys(data[0]);
  const scenarios = vehicles.flatMap((v) => (v.costs ? [v.costs] : []));
  const mixedDistance = new Set(scenarios.map((s) => s.km)).size > 1;
  const absentRunning = data.some(
    (v) => v["Cena in stroški"]["Tekoči stroški na leto"] === money(0),
  );
  const rows = weightedRows(
    groups.flatMap((g) =>
      Object.keys(data[0][g]).map((label) => {
        const values = data.map((d) => d[g][label] || "—");
        return {
          group: g,
          label,
          values,
          diff: new Set(values).size > 1,
          lacks: values.includes("—"),
        };
      }),
    ),
    weights,
  ).filter(
    (row) =>
      (!group || row.group === group) &&
      (!different || row.diff) &&
      (!missing || row.lacks),
  );
  return (
    <section className="ag-tools ag-compare">
      {mixedDistance && (
        <p className="ag-caution">
          Ocene temeljijo na različnih letnih razdaljah. Pred primerjavo
          uskladite kilometre.
        </p>
      )}
      {absentRunning && (
        <p className="ag-caution">
          Vsaj en izračun ne vključuje tekočih stroškov. Preverite predpostavke.
        </p>
      )}
      <div className="panel ag-no-print">
        <div className="row">
          <label>
            Skupina
            <select value={group} onChange={(e) => setGroup(e.target.value)}>
              <option value="">Vse skupine</option>
              {groups.map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
          </label>
          <div className="ag-ticks">
            <label>
              <input
                type="checkbox"
                checked={different}
                onChange={(e) => setDifferent(e.target.checked)}
              />
              Samo razlike
            </label>
            <label>
              <input
                type="checkbox"
                checked={missing}
                onChange={(e) => setMissing(e.target.checked)}
              />
              Manjkajoči podatki
            </label>
          </div>
          <button onClick={() => window.print()}>
            <Printer size={16} /> Natisni primerjavo
          </button>
        </div>
        <details>
          <summary>Moje uteži</summary>
          <p>
            Višja utež pomakne skupino na vrh primerjave. Nič jo skrije. Uteži
            veljajo za ta pogled.
          </p>
          <div className="ag-fields">
            {groups.map((g) => (
              <label key={g}>
                {g}
                <select
                  value={weights[g] ?? 1}
                  onChange={(e) =>
                    setWeights({ ...weights, [g]: Number(e.target.value) })
                  }
                >
                  {[0, 1, 2, 3].map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        </details>
      </div>
      <div
        tabIndex={0}
        role="region"
        aria-label="Vodoravna primerjava"
        className="ag-table-wrap"
      >
        <table style={{ minWidth: 156 + vehicles.length * 210 }}>
          <caption>
            Označene vrstice se razlikujejo. Črtica pomeni, da podatek ni na
            voljo. Stroške primerjajte ob enakih predpostavkah.
          </caption>
          <thead>
            <tr>
              <th scope="col">Podatek</th>
              {vehicles.map((v) => (
                <th key={v.id} scope="col">
                  {v.photo ? (
                    <img alt="" src={v.photo} />
                  ) : (
                    <CarFront size={26} aria-hidden="true" />
                  )}
                  <span title={v.title}>{v.title}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ group, label, values, diff }) => (
              <tr key={group + label} className={diff ? "ag-diff" : undefined}>
                <th scope="row">
                  <small>
                    {group}
                    {diff ? " · razlika" : ""}
                  </small>
                  {label}
                </th>
                {values.map((value, i) => (
                  <td key={vehicles[i].id}>{value}</td>
                ))}
              </tr>
            ))}
            {!rows.length && (
              <tr>
                <td colSpan={vehicles.length + 1}>
                  Brez zadetkov. Spremenite filtre ali uteži.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
