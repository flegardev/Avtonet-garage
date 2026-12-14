import React, { useState, useMemo } from "react";
import { Copy, Plus, Trash2 } from "lucide-react";
import { analyze, stats } from "./intel";
import { money, sumMoney, cents } from "./cost";
import {
  Metrics,
  useFeedback,
  useDraftSave,
  type VehicleTool,
} from "./toolkit";

export const legacyTasks = [
  "Preverjena servisna zgodovina",
  "Opravljen ogled in testna vožnja",
  "Preverjeni dokumenti in lastništvo",
  "Dogovorjen neodvisen pregled",
];
const tasks = [
  "Zunanjost",
  "Notranjost",
  "Motor",
  "Menjalnik",
  "Zavore",
  "Pnevmatike",
  "Podvozje in vzmetenje",
  "Elektronika",
  "Dokumenti",
  "VIN",
  "Servisna zgodovina",
  "Pretekle poškodbe",
  "Testna vožnja",
];
function task(label: string) {
  return { label, result: "", note: "", repair: 0 };
}
const results = ["Brez pripomb", "Preveriti", "Težava", "Ni relevantno"];

export default function Inspection({ vehicle: v, save: write }: VehicleTool) {
  const save = useDraftSave({ vehicle: v, save: write });
  const history = useMemo(
    () => stats({ priceHistory: v.priceHistory }).history,
    [v.priceHistory],
  );
  const [items, setItems] = useState(() => v.inspection ?? tasks.map(task));
  const [custom, setCustom] = useState("");
  const [checked, setChecked] = useState(v.buyerChecklist ?? []);
  const [budget, setBudget] = useState(String(v.maxBudget ?? ""));
  const [target, setTarget] = useState(String(v.targetPrice ?? ""));
  const [notes, setNotes] = useState(v.negotiationNotes ?? "");
  const [questions, setQuestions] = useState(() =>
    analyze(v).questions.join("\n"),
  );
  const template = () =>
    [
      "Pozdravljeni,",
      "zanima me vozilo " + v.title + ". Ali je še na voljo?",
      questions,
      "Kdaj bi bil mogoč ogled? Hvala in lep pozdrav.",
    ].join("\n\n");
  const [message, setMessage] = useState(() => v.sellerMessage ?? template());
  const { run, busy, status, clear } = useFeedback();
  const repairs = sumMoney(items.map((t) => t.repair));
  const issues = items.filter(
    (t) => t.result === "Težava" || t.result === "Preveriti",
  );
  function update(i: number, patch: Partial<ReturnType<typeof task>>) {
    setItems(items.map((item, k) => (k === i ? { ...item, ...patch } : item)));
  }
  function copy(value: string) {
    void run(async () => {
      try {
        await navigator.clipboard.writeText(value);
      } catch {
        throw Error(
          "Kopiranje ni uspelo. Označite besedilo in ga kopirajte ročno.",
        );
      }
    }, "Kopirano v odložišče.");
  }
  return (
    <form
      className="ag-tools"
      onChange={clear}
      onSubmit={(e) => {
        e.preventDefault();
        void run(
          () =>
            save({
              inspection: items,
              buyerChecklist: checked,
              negotiationNotes: notes,
              sellerMessage: message,
              maxBudget: budget ? Number(budget) : undefined,
              ...(target !== String(v.targetPrice ?? "")
                ? { targetPrice: target ? Number(target) : undefined }
                : {}),
            }),
          "Pregled in pogajanja so shranjeni.",
        );
      }}
    >
      <div className="panel">
        <h3>Priprava na ogled</h3>
        <div className="ag-ticks">
          {legacyTasks.map((task, i) => (
            <label key={task}>
              <input
                type="checkbox"
                checked={checked.includes(i)}
                onChange={(e) =>
                  setChecked(
                    e.target.checked
                      ? [...checked, i]
                      : checked.filter((k) => k !== i),
                  )
                }
              />
              {task}
            </label>
          ))}
        </div>
        {v.buyerNotes && <p className="ag-note">{v.buyerNotes}</p>}
        <h3>Ugotovitve</h3>
        <p>
          Označite ugotovitve in vpišite oceno takojšnjih stroškov. Seznam ne
          nadomešča strokovnega pregleda.
        </p>
        {items.map((item, i) => (
          <div className="ag-task" key={item.label + i}>
            <strong>{item.label}</strong>
            <select
              aria-label={item.label + " – izid"}
              value={item.result}
              onChange={(e) => update(i, { result: e.target.value })}
            >
              <option value="">Brez ocene</option>
              {results.map((result) => (
                <option key={result}>{result}</option>
              ))}
            </select>
            <input
              aria-label={item.label + " – opomba"}
              placeholder="Opomba"
              maxLength={500}
              value={item.note}
              onChange={(e) => update(i, { note: e.target.value })}
            />
            <label>
              <input
                aria-label={item.label + " – strošek (€)"}
                type="number"
                step="0.01"
                min={0}
                max={10000000}
                placeholder="0"
                defaultValue={item.repair || ""}
                onChange={(e) => update(i, { repair: Number(e.target.value) })}
              />{" "}
              €
            </label>
            {i >= tasks.length && (
              <button
                type="button"
                aria-label={"Odstrani " + item.label}
                onClick={() => {
                  clear();
                  setItems(items.filter((_, k) => k !== i));
                }}
              >
                <Trash2 size={16} />
              </button>
            )}
          </div>
        ))}
        <div className="row">
          <input
            aria-label="Nova postavka"
            placeholder="Nova postavka"
            maxLength={80}
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
          />
          <button
            type="button"
            disabled={
              !custom.trim() ||
              items.length >= 100 ||
              items.some(
                (t) => t.label.toLowerCase() === custom.trim().toLowerCase(),
              )
            }
            onClick={() => {
              clear();
              setItems([...items, task(custom.trim())]);
              setCustom("");
            }}
          >
            <Plus size={16} /> Dodaj postavko
          </button>
        </div>
      </div>
      <div className="panel">
        <h3>Priprava na pogajanja</h3>
        <Metrics
          items={[
            ["Oglaševana cena", money(v.priceNum)],
            ["Takojšnja dela", money(repairs)],
            [
              "Skupaj po ciljni ceni",
              target ? money(Number(target) + repairs) : "—",
            ],
          ]}
        />
        <details>
          <summary>Zgodovina cen ({history.length})</summary>
          {history.length ? (
            history.map((p, i) => (
              <p key={i}>
                {new Date(p.ts).toLocaleDateString("sl-SI")} · {money(p.price)}
              </p>
            ))
          ) : (
            <p>Brez opažanj.</p>
          )}
        </details>
        {issues.length > 0 && (
          <>
            <h4>Odprta vprašanja in težave</h4>
            <ul>
              {issues.map((item, i) => (
                <li key={i}>
                  {item.label} · {item.result} {item.note}
                </li>
              ))}
            </ul>
          </>
        )}
        <div className="ag-fields">
          <label>
            Ciljna cena (€)
            <input
              type="number"
              min="0"
              max="10000000"
              step="0.01"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
            />
          </label>
          <label>
            Najvišji proračun (€)
            <input
              type="number"
              min="0"
              max="10000000"
              step="0.01"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
            />
          </label>
        </div>
        {budget &&
          target &&
          cents(Number(target)) + cents(repairs) > cents(Number(budget)) && (
            <p role="alert">
              Ciljna cena z deli presega proračun za{" "}
              {money(
                (cents(Number(target)) +
                  cents(repairs) -
                  cents(Number(budget))) /
                  100,
              )}
              .
            </p>
          )}
        <label>
          Zasebni zapiski za pogajanja
          <textarea
            rows={3}
            maxLength={3000}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </label>
      </div>
      <div className="panel">
        <h3>Sporočilo prodajalcu</h3>
        <p>
          Predloge lahko uredite. Shranimo le končni osnutek sporočila. Ničesar
          ne pošiljamo.
        </p>
        <label>
          Vprašanja za prodajalca
          <textarea
            rows={5}
            value={questions}
            maxLength={2000}
            onChange={(e) => setQuestions(e.target.value)}
          />
        </label>
        <div className="row">
          <button
            type="button"
            disabled={!questions || busy}
            onClick={() => copy(questions)}
          >
            <Copy size={16} /> Kopiraj vprašanja
          </button>
          <button
            type="button"
            onClick={() => {
              if (
                window.confirm("Želite nadomestiti osnutek z novo predlogo?")
              ) {
                clear();
                setMessage(template());
              }
            }}
          >
            Obnovi osnutek iz vprašanj
          </button>
        </div>
        <label>
          Osnutek sporočila
          <textarea
            rows={8}
            maxLength={3000}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
        </label>
        <button
          type="button"
          disabled={!message || busy}
          onClick={() => copy(message)}
        >
          <Copy size={16} /> Kopiraj sporočilo
        </button>
      </div>
      <div className="panel row">
        <button className="primary" disabled={busy}>
          Shrani pregled
        </button>
        {status}
      </div>
    </form>
  );
}
