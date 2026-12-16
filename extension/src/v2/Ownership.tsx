import React, { useState } from "react";
import { Download, Trash2 } from "lucide-react";
import type { OwnershipRecord, Vehicle } from "./store";
import { localDate, money, sumByMonth, sumMoney, cents } from "./cost";
import { Bars, Metrics, useFeedback } from "./toolkit";

type Props = {
  vehicle: Vehicle;
  record?: OwnershipRecord;
  save: (next: OwnershipRecord) => Promise<unknown>;
};
const categories = [
  "Nakup",
  "Servis",
  "Gorivo",
  "Polnjenje",
  "Zavarovanje",
  "Registracija",
  "Pnevmatike",
  "Števec",
  "Drugo",
];
function dateLabel(date: string) {
  return new Date(date + "T12:00:00").toLocaleDateString("sl-SI");
}

export default function Ownership({
  vehicle,
  record = { expenses: [], nextService: "" },
  save,
}: Props) {
  const [category, setCategory] = useState("Servis");
  const [region, setRegion] = useState("appointments");
  const [selected, setSelected] = useState("");
  const [limit, setLimit] = useState(20);
  const { busy, run, status, clear } = useFeedback();
  const { expenses, nextService, schedule = [] } = record;
  const sorted = expenses
    .map((expense, i) => ({ expense, i }))
    .sort((a, b) => b.expense.date.localeCompare(a.expense.date) || b.i - a.i);
  const total = sumMoney(expenses.map((e) => e.amount));
  const today = localDate();
  const months = sumByMonth(expenses);
  const years = Array.from(
    new Set([today.slice(0, 4), ...months.map(([key]) => key.slice(0, 4))]),
  )
    .sort()
    .reverse();
  const year = years.includes(selected) ? selected : years[0];
  const yearMonths = months.filter(([key]) => key.startsWith(year));
  const odometer = sorted.find(({ expense: e }) => e.km != null)?.expense.km;
  const readingsByDate = sorted.filter(({ expense }) => expense.km != null);
  const decrease = readingsByDate.find(({ expense }, index) => {
    const previous = readingsByDate[index + 1]?.expense;
    return (
      previous && expense.date !== previous.date && expense.km! < previous.km!
    );
  });
  const quantity = category === "Gorivo" || category === "Polnjenje";
  const readings = category === "Števec";
  const appointments = [
    ...(nextService
      ? [{ date: nextService, label: "Naslednji servis", i: -1 }]
      : []),
    ...schedule.map((s, i) => ({ ...s, i })),
  ].sort((a, b) => a.date.localeCompare(b.date));
  function download() {
    const anchor = document.createElement("a");
    anchor.href = URL.createObjectURL(
      new Blob([JSON.stringify({ title: vehicle.title, record }, null, 2)], {
        type: "application/json",
      }),
    );
    anchor.download = "lastnistvo-" + today + ".json";
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(anchor.href), 1000);
  }
  return (
    <section className="ag-tools" onChange={clear}>
      <div className="panel">
        <div className="row">
          <h3>{vehicle.title}</h3>
          <button onClick={download}>
            <Download size={16} /> Izvozi dnevnik
          </button>
        </div>
        <p>
          {vehicle.stage === "Kupljeno"
            ? "V lasti"
            : "Za prikaz med kupljenimi vozili nastavite fazo »Kupljeno«."}{" "}
          · Dnevnik vključuje tudi nakup in morebitne stare zapise.
        </p>
        <Metrics
          items={[
            ["Vsi izdatki", money(total)],
            [
              "Ta mesec",
              money(months.find(([m]) => m === today.slice(0, 7))?.[1] ?? 0),
            ],
            ["Leto " + year, money(sumMoney(yearMonths.map(([, n]) => n)))],
            [
              "Zadnji vnos števca",
              odometer != null ? odometer.toLocaleString("sl-SI") + " km" : "—",
            ],
          ]}
        />
        {decrease && (
          <p className="ag-caution">
            Odčitek z dne {dateLabel(decrease.expense.date)} je nižji od
            starejšega. Preverite datume in vnose.
          </p>
        )}
        {months.length > 0 && (
          <>
            <label>
              Izdatki po mesecih
              <select
                value={year}
                onChange={(e) => setSelected(e.target.value)}
              >
                {years.map((y) => (
                  <option key={y}>{y}</option>
                ))}
              </select>
            </label>
            {yearMonths.length ? (
              <Bars items={yearMonths} />
            ) : (
              <p>V izbranem letu ni zapisov.</p>
            )}
          </>
        )}
      </div>
      <div
        className="panel"
        onClickCapture={() => setRegion("appointments")}
        onSubmitCapture={() => setRegion("appointments")}
      >
        <h3>Servis in opomniki</h3>
        <p>Opomniki so vidni tukaj, brez potisnih obvestil.</p>
        {appointments.map(({ label, date, i }) => (
          <div key={i} className="ag-log">
            <strong>{label}</strong>
            <span>
              {date <= today ? "Rok je že nastopil · " : ""}
              {dateLabel(date)}
            </span>
            <button
              aria-label={"Zaključi " + label}
              disabled={busy}
              onClick={() =>
                void run(
                  () =>
                    save(
                      i === -1
                        ? { ...record, nextService: "" }
                        : {
                            ...record,
                            schedule: schedule.filter((_, k) => k !== i),
                          },
                    ),
                  "Opomnik je zaključen.",
                )
              }
            >
              Zaključi
            </button>
          </div>
        ))}
        <form
          className="row"
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const date = String(new FormData(form).get("date"));
            void run(
              () => save({ ...record, nextService: date }),
              "Servisni opomnik je shranjen.",
            );
          }}
        >
          <label>
            Naslednji servis
            <input
              key={nextService}
              name="date"
              type="date"
              required
              defaultValue={nextService}
            />
          </label>
          <button disabled={busy}>Shrani datum</button>
        </form>
        <form
          className="row"
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget,
              data = new FormData(form),
              label = String(data.get("label")).trim(),
              date = String(data.get("date"));
            if (
              await run(
                () =>
                  save({ ...record, schedule: [...schedule, { label, date }] }),
                "Opomnik je shranjen.",
              )
            )
              form.reset();
          }}
        >
          <label>
            Ime opomnika
            <input
              name="label"
              required
              pattern=".*\S.*"
              maxLength={80}
              placeholder="Menjava pnevmatik"
            />
          </label>
          <label>
            Rok
            <input name="date" type="date" required />
          </label>
          <button disabled={busy}>Dodaj opomnik</button>
          {region === "appointments" && status}
        </form>
      </div>
      <form
        className="panel"
        onSubmit={async (e) => {
          setRegion("entry");
          e.preventDefault();
          const form = e.currentTarget,
            data = new FormData(form);
          const entry = {
            category,
            date: String(data.get("date")),
            note: String(data.get("note")).trim(),
            amount: cents(Number(data.get("amount"))) / 100,
            ...(data.get("km") ? { km: Number(data.get("km")) } : {}),
            ...(data.get("quantity")
              ? { quantity: Number(data.get("quantity")) }
              : {}),
          };
          if (
            await run(
              () => save({ ...record, expenses: [...expenses, entry] }),
              "Zapis je shranjen.",
            )
          ) {
            form.reset();
            setCategory("Servis");
          }
        }}
      >
        <h3>Nov zapis</h3>
        <div className="ag-fields">
          <label>
            Vrsta zapisa
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label>
            Datum
            <input
              name="date"
              type="date"
              required
              max={today}
              defaultValue={today}
            />
          </label>
          <label>
            Opis
            <input
              name="note"
              pattern=".*\S.*"
              required
              maxLength={160}
              placeholder="Opis dogodka"
            />
          </label>
          {!readings && (
            <label>
              Znesek (€)
              <input
                name="amount"
                required
                type="number"
                step="0.01"
                min="0"
                max="10000000"
              />
            </label>
          )}
          <label>
            Stanje števca (km)
            <input
              name="km"
              type="number"
              min="0"
              max="10000000"
              required={readings}
            />
          </label>
          {quantity && (
            <label>
              Količina ({category === "Gorivo" ? "l" : "kWh"})
              <input
                name="quantity"
                type="number"
                step="0.001"
                min="0.001"
                max="100000"
              />
            </label>
          )}
        </div>
        <button className="primary" disabled={busy}>
          Dodaj zapis
        </button>
        {region === "entry" && status}
      </form>
      <div className="panel">
        <h3>Dnevnik ({expenses.length})</h3>
        {sorted.slice(0, limit).map(({ expense: e, i }) => (
          <div className="ag-log" key={i}>
            <span>
              <strong>
                {e.category ?? "Strošek"} · {dateLabel(e.date)}
              </strong>
              <br />
              {e.note}
              {e.km != null && " · " + e.km.toLocaleString("sl-SI") + " km"}
              {e.quantity != null &&
                " · " +
                  e.quantity.toLocaleString("sl-SI") +
                  (e.category === "Gorivo" ? " l" : " kWh")}
            </span>
            <strong>{money(e.amount)}</strong>
            <button
              aria-label={"Izbriši zapis " + e.note}
              disabled={busy}
              onClick={() => {
                setRegion("ledger");
                if (window.confirm("Želite izbrisati ta zapis?"))
                  void run(
                    () =>
                      save({
                        ...record,
                        expenses: expenses.filter((_, k) => k !== i),
                      }),
                    "Zapis je izbrisan.",
                  );
              }}
            >
              <Trash2 size={16} />
            </button>
          </div>
        ))}
        {!expenses.length && <p>Vpišite nakup ali prvi strošek vozila.</p>}
        {expenses.length > limit && (
          <button onClick={() => setLimit(limit + 20)}>Prikaži več</button>
        )}
      </div>
      {region === "ledger" && status}
    </section>
  );
}
