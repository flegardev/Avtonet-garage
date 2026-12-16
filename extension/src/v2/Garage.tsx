import { useState, useMemo } from "react";
import {
  Copy,
  Star,
  LayoutGrid,
  List,
  Search,
  SlidersHorizontal,
  Scale,
  ArrowUpRight,
  FolderPlus,
  Archive,
  Trash2,
  Pencil,
} from "lucide-react";
import { bulk, templateOf, type Template } from "./manual";
import { analyze, parseNumber, stats } from "./intel";
import type { Vehicle, Garage } from "./store";
import { stages, status } from "./Editor";
export type Actions = {
  g: Garage;
  go: (page: number, id?: string) => void;
  clone: (template: Template) => void;
  edit: (v?: Vehicle) => void;
  mutate: (fn: (draft: Garage) => void) => Promise<void>;
  toggle: (v: Vehicle) => void;
};
export const eur = (n?: number | null) =>
  n == null ? "Cena ni znana" : n.toLocaleString("sl-SI") + " €";
export const record = (g: Garage, id: string) => {
  const v = g.vehicles.find((x) => x.id === id);
  if (!v) throw Error("Vozilo ni več na voljo.");
  return v;
};
export function Art({ v }: { v?: Vehicle }) {
  if (v?.photo) return <img className="art" src={v.photo} alt={v.title} />;
  return (
    <svg
      className="art"
      viewBox="0 0 400 150"
      fill="none"
      stroke="currentColor"
      aria-hidden="true"
    >
      <path
        opacity=".2"
        strokeDasharray="3 5"
        d="M22 125H380M90 15V140M311 15V140M15 45H385M20 105H380"
      />
      <path
        strokeWidth="2"
        fill="currentColor"
        fillOpacity=".08"
        d="M34 110L30 99 35 89 34 71 59 65 104 42Q117 36 156 36L191 37Q211 38 226 46L269 68Q323 71 351 82L367 96 370 109 343 113C343 67 279 68 279 114H122C122 68 58 68 58 113Z"
      />
      <path d="M74 66L113 46Q129 40 158 41L185 42Q205 43 219 49L255 68Z M155 41L150 67 M160 41L158 67M118 70L114 79 128 107 232 107 241 88 238 69 M34 76L74 79 64 84 35 83M268 71L257 103 164 105 M127 75H140 M172 75H185 M322 81L354 86 362 94 336 90Z M349 100L366 99M122 88L279 82" />
      {[90, 311].map((x) => (
        <g key={x} transform={"translate(" + x + " 107)"}>
          <circle r="23" strokeWidth="2" />
          <circle r="16" />
          <circle r="5" />
          {Array.from({ length: 10 }, (_, i) => (
            <path
              key={i}
              d="M-1 -5L-4 -15"
              transform={"rotate(" + 36 * i + ")"}
            />
          ))}
        </g>
      ))}
    </svg>
  );
}
function Folders({ g, mutate }: Actions) {
  const [name, set] = useState("");
  return (
    <details className="panel">
      <summary>Uredi mape</summary>
      <form
        className="row"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!name.trim()) return;
          await mutate((d) => {
            d.folders.push({
              id: crypto.randomUUID(),
              name: name.trim(),
              color: "#f47920",
              locked: false,
            });
          });
          set("");
        }}
      >
        <input
          required
          maxLength={40}
          aria-label="Ime mape"
          placeholder="Ime mape"
          value={name}
          onChange={(e) => set(e.target.value)}
        />
        <button>
          <FolderPlus />
          Dodaj mapo
        </button>
      </form>
      {g.folders
        .filter((f) => !["all", "favourites"].includes(f.id) && !f.locked)
        .map((f) => (
          <div key={f.id} className="row">
            {f.name}
            <button
              aria-label={"Preimenuj " + f.name}
              onClick={() => {
                const s = prompt("Ime mape", f.name)?.trim();
                if (s)
                  void mutate((d) => {
                    const folder = d.folders.find((z) => z.id === f.id);
                    if (folder) folder.name = s.slice(0, 40);
                  });
              }}
            >
              <Pencil />
            </button>
            <button
              aria-label={"Odstrani " + f.name}
              onClick={() => {
                if (confirm("Odstranim mapo in ohranim vozila?"))
                  void mutate((d) => {
                    d.folders = d.folders.filter((z) => z.id !== f.id);
                    for (const v of d.vehicles)
                      if (v.folderId === f.id) v.folderId = "all";
                  });
              }}
            >
              <Trash2 />
            </button>
          </div>
        ))}
    </details>
  );
}
export function Shortlist(props: Actions & { overview: boolean }) {
  const { g, go, edit, mutate, toggle, overview } = props;
  const [filter, set] = useState<Record<string, string>>(
      location.hash === "#1/favorites" ? { type: "Priljubljeni" } : {},
    ),
    [table, layout] = useState(false),
    [page, paginate] = useState(0),
    [batch, select] = useState<string[]>([]);
  const [undo, setUndo] = useState<(() => Promise<void>) | null>(null);
  async function apply<K extends "stage" | "priority" | "archived">(
    key: K,
    value: Vehicle[K],
  ) {
    const rows = g.vehicles.filter((v) => batch.includes(v.id));
    await mutate((d) => bulk(d, rows, key, value));
    select([]);
    setUndo(() => async () => {
      await mutate((d) => {
        const current = new Map(d.vehicles.map((x) => [x.id, x]));
        for (const row of rows) {
          const x = current.get(row.id);
          if (!x || x[key] !== value)
            throw Error("Vnos je bil spremenjen. Razveljavitev ni mogoča.");
          x[key] = row[key];
        }
      });
      setUndo(null);
    });
  }
  const all = g.vehicles,
    chosen = g.settings.compare || [];
  const change = (k: string, s: string) => {
    if (k !== "sort") select([]);
    set({ ...filter, [k]: s });
    paginate(0);
  };
  const options = (k: string, title: string, list: string[]) => (
    <select
      aria-label={title}
      value={filter[k] || ""}
      onChange={(e) => change(k, e.target.value)}
    >
      <option value="">{title}</option>
      {[...new Set(list.filter(Boolean))].map((s) => (
        <option key={s}>{s}</option>
      ))}
    </select>
  );
  const active = all.filter((v) => !v.archived);
  const results = useMemo(() => {
    const f = filter;
    const fits = (x: number | null | undefined, min: string, max: string) =>
      (!min && !max) ||
      (x != null && (!min || x >= Number(min)) && (!max || x <= Number(max)));
    return all
      .filter((v) => {
        if (overview) return !v.archived;
        if (Boolean(v.archived) !== (f.type === "Arhiv")) return false;
        if (
          f.q &&
          ![
            v.title,
            v.make,
            v.model,
            v.buyerNotes,
            v.description,
            v.vin,
            ...(v.tags || []),
            ...v.equipment,
          ]
            .join(" ")
            .toLocaleLowerCase("sl")
            .includes(f.q.toLocaleLowerCase("sl"))
        )
          return false;
        if (f.folder && v.folderId !== f.folder) return false;
        if (
          (f.type === "Priljubljeni" && !v.favorite) ||
          (f.type === "Znižana cena" && !stats(v).dropped) ||
          (f.type === "Manjkajo podatki" && !analyze(v).missing.length)
        )
          return false;
        if (f.tag && !v.tags?.includes(f.tag)) return false;
        if (!Object.keys(f).length) return true;
        if (
          !fits(v.priceNum, f.min, f.max) ||
          ((f.from || f.to) &&
            !fits(parseNumber(v.specs.year || ""), f.from, f.to)) ||
          (f.km && !fits(parseNumber(v.specs.mileage || ""), "", f.km))
        )
          return false;
        return Object.entries({
          make: v.make,
          model: v.model,
          fuel: v.specs.fuel,
          transmission: v.specs.transmission,
          stage: v.stage || stages[0],
          priority: v.priority || "Običajna",
        }).every(([k, s]) => !f[k] || s === f[k]);
      })
      .sort((a, b) =>
        f.sort === "Najcenejši"
          ? (a.priceNum ?? Infinity) - (b.priceNum ?? Infinity)
          : f.sort === "Moja ocena"
            ? (b.rating || 0) - (a.rating || 0)
            : f.sort === "Zadnji ogledi"
              ? (b.viewedAt || 0) - (a.viewedAt || 0)
              : b.savedAt - a.savedAt,
      );
  }, [all, filter, overview]);
  const p = Math.min(page, Math.max(0, Math.ceil(results.length / 24) - 1));
  const recent = g.settings.trackViews
    ? active
        .filter((x) => x.viewedAt)
        .sort((a, b) => (b.viewedAt ?? 0) - (a.viewedAt ?? 0))
        .slice(0, 3)
    : [];
  const visible = results.slice(p * 24, p * 24 + (overview ? 6 : 24));
  return (
    <>
      {overview ? (
        <>
          <section className="metrics">
            {[
              ["V izboru", active.length, 1],
              ["Priljubljeni", active.filter((v) => v.favorite).length, 1],
              ["Za primerjavo", chosen.length, 2],
              [
                "Kupljena vozila",
                active.filter((v) => v.stage === "Kupljeno").length,
                7,
              ],
            ].map(([label, n, i]) => (
              <button
                key={label}
                onClick={() =>
                  label === "Priljubljeni"
                    ? (location.hash = "1/favorites")
                    : go(Number(i))
                }
              >
                <span>{label}</span>
                <b>{n}</b>
              </button>
            ))}
          </section>
          {recent.length > 0 && (
            <div className="row">
              <strong>Zadnji ogledi</strong>
              {recent.map((x) => (
                <button key={x.id} onClick={() => go(4, x.id)}>
                  {x.title}
                </button>
              ))}
            </div>
          )}
          <div className="row">
            <h2>Nazadnje shranjeno</h2>
            <button className="end" onClick={() => go(1)}>
              Ves izbor <ArrowUpRight />
            </button>
          </div>
        </>
      ) : (
        <>
          <section className="panel">
            <div className="row">
              <label className="search">
                <Search />
                <input
                  placeholder="Poišči vozilo, oznako ali zapis"
                  aria-label="Išči"
                  value={filter.q || ""}
                  onChange={(e) => change("q", e.target.value)}
                />
              </label>
              {options("type", "Aktivni izbor", [
                "Priljubljeni",
                "Znižana cena",
                "Manjkajo podatki",
                "Arhiv",
              ])}
              <select
                aria-label="Mapa"
                value={filter.folder || ""}
                onChange={(e) => change("folder", e.target.value)}
              >
                <option value="">Vse mape</option>
                {g.folders.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.id === "all" ? "Brez mape" : f.name}
                  </option>
                ))}
              </select>
              {options("sort", "Najnovejši", [
                "Najcenejši",
                "Moja ocena",
                ...(g.settings.trackViews ? ["Zadnji ogledi"] : []),
              ])}
              <button
                aria-label="Mreža"
                aria-pressed={!table}
                onClick={() => layout(false)}
              >
                <LayoutGrid />
              </button>
              <button
                aria-label="Tabela"
                aria-pressed={table}
                onClick={() => layout(true)}
              >
                <List />
              </button>
            </div>
            <details>
              <summary>
                <SlidersHorizontal /> Filtri · {results.length} zadetkov
              </summary>
              <div className="filters">
                {options(
                  "make",
                  "Znamka",
                  all.map((v) => v.make || ""),
                )}
                {options(
                  "model",
                  "Model",
                  all.map((v) => v.model || ""),
                )}
                {options(
                  "fuel",
                  "Gorivo",
                  all.map((v) => v.specs.fuel),
                )}
                {options(
                  "transmission",
                  "Menjalnik",
                  all.map((v) => v.specs.transmission),
                )}
                {options(
                  "tag",
                  "Oznaka",
                  all.flatMap((v) => v.tags || []),
                )}
                {options("stage", "Faza nakupa", stages)}
                {options("priority", "Prednost", [
                  "Visoka",
                  "Običajna",
                  "Nizka",
                ])}
                {Object.entries({
                  min: "Cena od (€)",
                  max: "Cena do (€)",
                  from: "Letnik od",
                  to: "Letnik do",
                  km: "Največ km",
                }).map(([k, l]) => (
                  <label key={k}>
                    {l}
                    <input
                      type="number"
                      min="0"
                      value={filter[k] || ""}
                      onChange={(e) => change(k, e.target.value)}
                    />
                  </label>
                ))}
                <button
                  onClick={() => {
                    set({});
                    paginate(0);
                  }}
                >
                  Počisti filtre
                </button>
              </div>
            </details>
          </section>
          <Folders {...props} />
          {undo && (
            <div className="row panel" role="status">
              Izbor je posodobljen. <button onClick={undo}>Razveljavi</button>
            </div>
          )}
          {!!batch.length && (
            <div className="row panel">
              Označeno · {batch.length}
              <button
                onClick={() => {
                  void apply("archived", filter.type !== "Arhiv");
                }}
              >
                <Archive />
                {filter.type === "Arhiv" ? "Vrni v izbor" : "Arhiviraj"}
              </button>
              <select
                aria-label="Premakni v mapo"
                value=""
                onChange={(e) => {
                  const id = e.target.value;
                  void mutate((d) => {
                    for (const v of d.vehicles)
                      if (batch.includes(v.id)) {
                        v.folderId = id;
                        if (id === "favourites") v.favorite = true;
                      }
                  });
                  select([]);
                }}
              >
                <option value="" disabled>
                  Premakni v mapo
                </option>
                {g.folders.map((f) => (
                  <option value={f.id} key={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
              <select
                aria-label="Skupna faza"
                value=""
                onChange={(e) => void apply("stage", e.target.value)}
              >
                <option value="" disabled>
                  Faza nakupa
                </option>
                {stages.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
              <select
                aria-label="Skupna prednost"
                value=""
                onChange={(e) => void apply("priority", e.target.value)}
              >
                <option value="" disabled>
                  Prednost
                </option>
                {["Visoka", "Običajna", "Nizka"].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
              <button onClick={() => select([])}>Prekliči</button>
            </div>
          )}
        </>
      )}
      {!visible.length ? (
        <section className="empty panel">
          <Art />
          <h2>{all.length ? "Ni zadetkov" : "Začnite s prvim vozilom"}</h2>
          <p>
            {all.length
              ? "Preverite filtre ali arhiv."
              : "Za primerjavo zadostujeta že naziv in cena. Podrobnosti lahko dodate pozneje."}
          </p>
          <button className="primary" onClick={() => edit()}>
            Dodaj vozilo
          </button>
        </section>
      ) : (
        <div className={table ? "vehicleTable" : "cards"}>
          {visible.map((v, i) => {
            const diff =
              v.priceHistory.length > 1 && v.priceNum != null
                ? v.priceNum - v.priceHistory[0].price
                : 0;
            return (
              <article className="vehicle" key={v.id}>
                <div className={"cover tone" + (i % 4)}>
                  <Art v={v} />
                  <span>{v.stage || stages[0]}</span>
                </div>
                <div className="info">
                  <button className="name" onClick={() => go(4, v.id)}>
                    {v.title}
                  </button>
                  <p>
                    {[
                      v.specs.year,
                      v.specs.fuel,
                      v.specs.mileage?.replace(/\s*km$/i, "") &&
                        v.specs.mileage.replace(/\s*km$/i, "") + " km",
                    ]
                      .filter(Boolean)
                      .join(" · ") || "Podatki še niso vneseni"}
                  </p>
                  {v.tags?.length ? (
                    <div className="tagline">
                      {v.tags.slice(0, 3).join(" · ")}
                    </div>
                  ) : null}
                  <strong>{eur(v.priceNum)}</strong>{" "}
                  {diff !== 0 && (
                    <small className={diff < 0 ? "discount" : ""}>
                      {diff > 0 ? "+" : ""}
                      {eur(diff)}
                    </small>
                  )}
                  {v.availability !== "unknown" && (
                    <small> · {status[v.availability || ""]} ob vnosu</small>
                  )}
                  {v.rating ? <small> · {v.rating}/5</small> : null}
                </div>
                <div className="actions">
                  {!overview && (
                    <input
                      type="checkbox"
                      aria-label={"Označi " + v.title}
                      checked={batch.includes(v.id)}
                      onChange={(e) =>
                        select(
                          e.target.checked
                            ? [...batch, v.id]
                            : batch.filter((x) => x !== v.id),
                        )
                      }
                    />
                  )}
                  <button
                    aria-label={"Priljubljeno " + v.title}
                    aria-pressed={!!v.favorite}
                    onClick={() =>
                      void mutate((d) => {
                        const x = record(d, v.id);
                        x.favorite = !x.favorite;
                      })
                    }
                  >
                    <Star fill={v.favorite ? "currentColor" : "none"} />
                  </button>
                  <button
                    aria-label={"Uredi " + v.title}
                    onClick={() => edit(v)}
                  >
                    <Pencil />
                  </button>
                  <button
                    title="Novo vozilo z enakimi tehničnimi podatki"
                    aria-label={"Podvoji " + v.title}
                    onClick={() =>
                      props.clone(
                        templateOf(
                          v.title,
                          v.make || "",
                          v.model || "",
                          v.specs,
                        ),
                      )
                    }
                  >
                    <Copy />
                  </button>
                  <button
                    aria-pressed={chosen.includes(v.id)}
                    onClick={() => toggle(v)}
                  >
                    <Scale /> Primerjaj
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
      {!overview && results.length > 24 && (
        <div className="row">
          <button disabled={!p} onClick={() => paginate(p - 1)}>
            Nazaj
          </button>
          {p + 1} / {Math.ceil(results.length / 24)}
          <button
            disabled={(p + 1) * 24 >= results.length}
            onClick={() => paginate(p + 1)}
          >
            Naprej
          </button>
        </div>
      )}
    </>
  );
}
