import {
  useState,
  useEffect,
  useRef,
  lazy,
  Suspense,
  Component,
  type ReactNode,
} from "react";
import { createRoot } from "react-dom/client";
import {
  LayoutDashboard,
  CarFront,
  Scale,
  ChartNoAxesCombined,
  ClipboardCheck,
  Lightbulb,
  Calculator,
  Warehouse,
  Bell,
  Settings,
  Plus,
  ChevronRight,
  Sun,
  Moon,
  PanelRight,
  LockKeyhole,
  Pencil,
  ExternalLink,
} from "lucide-react";
import {
  load,
  update,
  exportBackup,
  importBackup,
  reset,
  MAX_BACKUP_BYTES,
  type Garage,
  type Vehicle,
} from "./store";
import { Shortlist, record, eur, type Actions } from "./Garage";
import Editor, { download } from "./Editor";
import "./base.css";
import "./tools.css";
const Compare = lazy(() => import("./Compare")),
  Inspection = lazy(() => import("./Inspection")),
  Costs = lazy(() => import("./Costs")),
  Ownership = lazy(() => import("./Ownership"));
const Advisor = lazy(() =>
    import("./Intelligence").then((m) => ({ default: m.Advisor })),
  ),
  Prices = lazy(() =>
    import("./Intelligence").then((m) => ({ default: m.Prices })),
  );
const titles = [
  "Pregled",
  "Moj izbor",
  "Primerjava",
  "Zgodovina cen",
  "Pametni svetovalec",
  "Pregled vozila",
  "Stroški lastništva",
  "Moja garaža",
  "Obvestila",
  "Nastavitve",
];
const icons = [
  LayoutDashboard,
  CarFront,
  Scale,
  ChartNoAxesCombined,
  Lightbulb,
  ClipboardCheck,
  Calculator,
  Warehouse,
  Bell,
  Settings,
];
const side = location.pathname.endsWith("sidepanel.html"),
  popup = !side && !location.search.includes("workspace");
document.body.className = popup ? "popup" : side ? "side" : "workspace";
const backup = async () => download(await exportBackup());
function Recovery() {
  return (
    <main className="panel">
      <h1>Garaže ni mogoče odpreti</h1>
      <p role="alert">
        Preverite lokalne podatke. Pred obnovitvijo prenesite kopijo in jo
        shranite na varno.
      </p>
      <button onClick={backup}>Prenesi kopijo</button>
      <button onClick={() => location.reload()}>Poskusi znova</button>
    </main>
  );
}
class Boundary extends Component<{ children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <Recovery /> : this.props.children;
  }
}
const brand = (
  <div className="brand">
    <i>
      <CarFront />
    </i>
    AvtoNet<b>Garaža</b>
  </div>
);
const busy = (
  <p role="status" className="skeleton">
    Nalagam garažo …
  </p>
);
function App() {
  const [g, set] = useState<Garage>(),
    [fatal, fail] = useState(false),
    [message, notify] = useState(""),
    [route, routeTo] = useState(location.hash),
    [editing, edit] = useState<Vehicle | null | undefined>(null);
  const rev = useRef(0);
  useEffect(() => {
    const refresh = async () => {
      const t = ++rev.current;
      try {
        const next = await load();
        if (t === rev.current) {
          set(next);
          fail(false);
        }
      } catch {
        if (t === rev.current) fail(true);
      }
    };
    const hash = () => {
      routeTo(location.hash);
      window.scrollTo(0, 0);
    };
    const problem = (e: PromiseRejectionEvent) => {
      e.preventDefault();
      notify(
        e.reason instanceof Error ? e.reason.message : "Sprememba ni uspela.",
      );
    };
    window.addEventListener("unhandledrejection", problem);
    window.addEventListener("hashchange", hash);
    chrome.storage.local.onChanged.addListener(refresh);
    void refresh();
    return () => {
      window.removeEventListener("hashchange", hash);
      window.removeEventListener("unhandledrejection", problem);
      chrome.storage.local.onChanged.removeListener(refresh);
    };
  }, []);
  useEffect(() => {
    if (message) {
      const t = setTimeout(() => notify(""), 4500);
      return () => clearTimeout(t);
    }
  }, [message]);
  const theme = g?.settings.theme || "dark";
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  if (fatal) return <Recovery />;
  if (!g) return busy;
  const [tab, key] = route.slice(1).split("/");
  const page = side
    ? tab === "3"
      ? 3
      : 4
    : titles[Number(tab)]
      ? Number(tab)
      : 0;
  const sorted = [...g.vehicles].sort((a, b) => b.savedAt - a.savedAt);
  const v =
    sorted.find((x) => encodeURIComponent(x.id) === key) ??
    (page === 7 ? sorted.find((x) => x.stage === "Kupljeno") : undefined) ??
    sorted[0];
  const chosen = g.settings.compare || [],
    unread = g.notifications.filter((n) => !n.read).length;
  const mutate = async (fn: (d: Garage) => void) => {
    const next = await update(fn);
    rev.current++;
    set(next);
  };
  const open = (i: number, id?: string) =>
    chrome.tabs.create({
      url: chrome.runtime.getURL(
        "popup.html?workspace=1#" +
          i +
          (id ? "/" + encodeURIComponent(id) : ""),
      ),
    });
  const go = (i: number, id?: string) => {
    if (popup || (side && ![3, 4].includes(i))) {
      void open(i, id);
      return;
    }
    const current =
      id ?? (i >= 3 && i <= 7 && page >= 3 && page <= 7 ? v?.id : undefined);
    location.hash =
      String(i) + (current ? "/" + encodeURIComponent(current) : "");
    if (g.settings.trackViews && id && i >= 3 && i <= 7)
      void mutate((d) => {
        record(d, id).viewedAt = Date.now();
      });
  };
  const toggle = (x: Pick<Vehicle, "id">) =>
    void mutate((d) => {
      const ids = d.settings.compare || [];
      if (ids.length >= 4 && !ids.includes(x.id))
        throw Error("Primerjate lahko največ štiri vozila.");
      d.settings.compare = ids.includes(x.id)
        ? ids.filter((i) => i !== x.id)
        : [...ids, x.id];
    });
  const actions: Actions = { g, go, edit: (x) => edit(x), mutate, toggle };
  const patch = async (changes: Partial<Vehicle>) => {
    await mutate((d) => {
      const fresh = record(d, v.id);
      for (const k of Object.keys(changes))
        if (JSON.stringify(fresh[k]) !== JSON.stringify(v[k]))
          throw Error(
            "Vozilo je bilo spremenjeno v drugem oknu. Preverite vnos.",
          );
      Object.assign(fresh, changes);
    });
    notify("Shranjeno.");
  };
  const settings = (changes: Partial<Garage["settings"]>) =>
    mutate((d) => {
      Object.assign(d.settings, changes);
    });
  const themeSwitch = (
    <button
      aria-label="Zamenjaj temo"
      title="Zamenjaj temo"
      onClick={() => settings({ theme: theme === "dark" ? "light" : "dark" })}
    >
      {theme === "dark" ? <Sun /> : <Moon />}
    </button>
  );
  const add = (
    <button className="primary" onClick={() => edit(undefined)}>
      <Plus />
      Dodaj vozilo
    </button>
  );
  const picker = (
    <select
      aria-label="Izberi vozilo"
      value={v?.id || ""}
      onChange={(e) => go(page, e.target.value)}
    >
      {sorted.map((x) => (
        <option key={x.id} value={x.id}>
          {x.title}
        </option>
      ))}
    </select>
  );
  return (
    <>
      {message && (
        <div className="toast" role="status">
          {message}
        </div>
      )}
      {editing !== null && (
        <Editor
          v={editing}
          g={g}
          close={() => edit(null)}
          remove={async () => {
            if (!editing) return;
            await mutate((d) => {
              d.vehicles = d.vehicles.filter((x) => x.id !== editing.id);
              delete d.ownership[editing.id];
              d.settings.compare = d.settings.compare?.filter(
                (i) => i !== editing.id,
              );
            });
            edit(null);
          }}
          save={async (data) => {
            await mutate((d) => {
              if (editing) {
                const x = record(d, editing.id);
                if (
                  JSON.stringify({ ...x, viewedAt: 0 }) !==
                  JSON.stringify({ ...editing, viewedAt: 0 })
                )
                  throw Error(
                    "Vozilo se je vmes spremenilo. Odprite ga znova.",
                  );
                Object.assign(x, {
                  ...data,
                  favorite:
                    data.folderId === "favourites" &&
                    x.folderId !== data.folderId
                      ? true
                      : data.favorite,
                  viewedAt: x.viewedAt,
                });
              } else {
                if (d.vehicles.some((x) => x.id === data.id))
                  throw Error("Vozilo je že v garaži.");
                d.vehicles.push(data);
              }
            });
            edit(null);
            notify("Vozilo je shranjeno.");
            if (side) go(4, data.id);
            else if (!popup && page > 1) go(page, data.id);
          }}
        />
      )}
      {popup ? (
        <main className="compact">
          {brand}
          <p>Shranjena vozila · {sorted.length}</p>
          <button className="primary" onClick={() => go(0)}>
            Odpri garažo <ChevronRight />
          </button>
          <div className="row">
            {add}
            <button
              onClick={async () => {
                const w = await chrome.windows.getCurrent();
                if (w.id != null)
                  await chrome.sidePanel.open({ windowId: w.id });
              }}
            >
              <PanelRight />
              Stranska plošča
            </button>
          </div>
          <h2>Nazadnje dodano</h2>
          {sorted.slice(0, 3).map((x) => (
            <button className="recent" key={x.id} onClick={() => go(4, x.id)}>
              <span>{x.title}</span>
              <b>{eur(x.priceNum)}</b>
            </button>
          ))}
          {!sorted.length && <p>Dodajte prvo vozilo z ročnim vnosom.</p>}
          {g.notifications[0] && <p>{g.notifications[0].message}</p>}
          <div className="row">
            <button onClick={() => go(2)}>
              <Scale />
              Primerjava ({chosen.length})
            </button>
            <button onClick={() => go(9)}>
              <Settings />
              Nastavitve
            </button>
          </div>
        </main>
      ) : (
        <div className="shell">
          {!side && (
            <aside>
              {brand}
              <nav aria-label="Garaža">
                {titles.map((title, i) => {
                  const Icon = icons[i];
                  return (
                    <button
                      key={title}
                      aria-current={page === i ? "page" : undefined}
                      onClick={() => go(i)}
                    >
                      <Icon />
                      {title}
                      {(i === 2 || i === 8) && (
                        <small>{i === 2 ? chosen.length : unread}</small>
                      )}
                    </button>
                  );
                })}
              </nav>
              <div className="signature">
                <LockKeyhole /> Samo v tej napravi
                <br />
                <b>FlegarDev</b> · 2.0
              </div>
            </aside>
          )}
          <main>
            {side && (
              <div className="row">
                {brand}
                <button onClick={() => open(0)} aria-label="Odpri garažo">
                  <ExternalLink />
                </button>
              </div>
            )}
            <header className="top">
              <div>
                <div className="kicker">
                  {side ? "STRANSKA PLOŠČA" : "OSEBNA GARAŽA"} /{" "}
                  {String(page + 1).padStart(2, "0")}
                </div>
                <h1>{titles[page]}</h1>
              </div>
              <div className="row">
                {page !== 9 && themeSwitch}
                {add}
              </div>
            </header>
            <Suspense fallback={busy}>
              {page < 2 && (
                <Shortlist key={route} {...actions} overview={page === 0} />
              )}
              {page === 2 && (
                <>
                  <div className="panel row choose">
                    <select
                      aria-label="Dodaj v primerjavo"
                      value=""
                      onChange={(e) => toggle(record(g, e.target.value))}
                    >
                      <option value="" disabled>
                        Dodaj v primerjavo
                      </option>
                      {sorted
                        .filter((x) => !chosen.includes(x.id))
                        .map((x) => (
                          <option value={x.id} key={x.id}>
                            {x.title}
                          </option>
                        ))}
                    </select>
                    {chosen.map((id) => (
                      <button key={id} onClick={() => toggle({ id })}>
                        {g.vehicles.find((x) => x.id === id)?.title || "Manjka"}{" "}
                        ×
                      </button>
                    ))}
                  </div>
                  <Compare
                    vehicles={g.vehicles.filter((x) => chosen.includes(x.id))}
                  />
                </>
              )}
              {page >= 3 &&
                page <= 7 &&
                (v ? (
                  <div key={v.id} className="stack">
                    <div className="panel row selector">
                      {picker}
                      <b>{eur(v.priceNum)}</b>
                      <button onClick={() => edit(v)}>
                        <Pencil />
                        Uredi
                      </button>
                      <button
                        aria-pressed={chosen.includes(v.id)}
                        onClick={() => toggle(v)}
                      >
                        <Scale />
                        Primerjaj
                      </button>
                      {v.url && (
                        <a
                          href={v.url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Oglas ↗
                        </a>
                      )}
                    </div>
                    {page === 4 && (
                      <section className="panel brief">
                        <h2>{v.title}</h2>
                        <p>
                          {[
                            v.specs.year,
                            v.specs.fuel,
                            v.specs.transmission,
                            v.specs.mileage &&
                              v.specs.mileage.replace(/\s*km$/i, "") + " km",
                            v.specs.power,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                        {v.buyerNotes && (
                          <p className="ag-note">{v.buyerNotes}</p>
                        )}
                        <small>
                          {v.savedAt
                            ? "Shranjeno " +
                              new Date(v.savedAt).toLocaleDateString("sl-SI")
                            : "Datum ni znan"}{" "}
                          · Brez samodejnega preverjanja
                        </small>
                      </section>
                    )}
                    {side && (
                      <>
                        <div className="row">
                          <button onClick={() => go(3, v.id)}>Cene</button>
                          <button onClick={() => go(4, v.id)}>
                            Svetovalec
                          </button>
                          <button onClick={() => open(5, v.id)}>Ogled ↗</button>
                        </div>
                        <form
                          className="panel"
                          onSubmit={(e) => {
                            e.preventDefault();
                            void patch({
                              buyerNotes: String(
                                new FormData(e.currentTarget).get("notes"),
                              ),
                            });
                          }}
                        >
                          <label>
                            Hitri zapiski
                            <textarea
                              name="notes"
                              key={v.buyerNotes}
                              defaultValue={v.buyerNotes}
                            />
                          </label>
                          <button>Shrani zapiske</button>
                        </form>
                      </>
                    )}
                    {page === 3 && (
                      <Prices v={v} vehicles={g.vehicles} patch={patch} />
                    )}
                    {page === 4 && (
                      <Advisor v={v} vehicles={g.vehicles} patch={patch} />
                    )}
                    {page === 5 && <Inspection vehicle={v} save={patch} />}
                    {page === 6 && <Costs vehicle={v} save={patch} />}
                    {page === 7 && (
                      <>
                        {sorted.some((x) => x.stage === "Kupljeno") && (
                          <div className="panel row">
                            <strong>Kupljena vozila</strong>
                            {sorted
                              .filter((x) => x.stage === "Kupljeno")
                              .map((x) => (
                                <button
                                  key={x.id}
                                  aria-pressed={x.id === v.id}
                                  onClick={() => go(7, x.id)}
                                >
                                  {x.title}
                                </button>
                              ))}
                          </div>
                        )}
                        {v.stage !== "Kupljeno" && (
                          <div className="panel row">
                            Vozilo še ni označeno kot kupljeno.
                            <button
                              onClick={() => patch({ stage: "Kupljeno" })}
                            >
                              Označi kot kupljeno
                            </button>
                          </div>
                        )}
                        <Ownership
                          vehicle={v}
                          record={g.ownership[v.id]}
                          save={(next) =>
                            mutate((d) => {
                              record(d, v.id);
                              if (
                                JSON.stringify(d.ownership[v.id]) !==
                                JSON.stringify(g.ownership[v.id])
                              )
                                throw Error(
                                  "Evidenca se je spremenila. Preverite vnos.",
                                );
                              d.ownership[v.id] = next;
                            })
                          }
                        />
                      </>
                    )}
                  </div>
                ) : (
                  <section className="panel empty">
                    <h2>Najprej dodajte vozilo</h2>
                    {add}
                  </section>
                ))}
              {page === 8 && (
                <section className="panel">
                  <div className="row">
                    <h2>Neprebrano · {unread}</h2>
                    <button
                      disabled={!unread}
                      onClick={() =>
                        mutate((d) =>
                          d.notifications.forEach((n) => (n.read = true)),
                        )
                      }
                    >
                      Označi kot prebrano
                    </button>
                    <button
                      disabled={!g.notifications.length}
                      onClick={() => {
                        if (confirm("Izbrišem vsa obvestila?"))
                          void mutate((d) => {
                            d.notifications = [];
                          });
                      }}
                    >
                      Počisti
                    </button>
                  </div>
                  {!g.notifications.length && (
                    <p>
                      Tu bodo prikazana znižanja in dosežene ciljne cene ob
                      ročnem vnosu.
                    </p>
                  )}
                  {g.notifications.map((n) => (
                    <p key={n.id}>
                      {!n.read && "● "}
                      {new Date(n.createdAt).toLocaleDateString("sl-SI")} ·{" "}
                      {n.message}
                    </p>
                  ))}
                </section>
              )}
              {page === 9 && (
                <>
                  <section className="panel stack">
                    <h2>Prikaz in zasebnost</h2>
                    <div className="row">
                      {themeSwitch}
                      {theme === "dark" ? "Temna tema" : "Svetla tema"}
                    </div>
                    <label>
                      <input
                        type="checkbox"
                        checked={!!g.settings.trackViews}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          void mutate((d) => {
                            d.settings.trackViews = checked;
                            if (!checked)
                              for (const x of d.vehicles) delete x.viewedAt;
                          });
                        }}
                      />{" "}
                      Beleži zadnje oglede znotraj garaže
                    </label>
                    <label>
                      <input
                        type="checkbox"
                        checked={g.settings.notificationsEnabled}
                        onChange={(e) =>
                          settings({ notificationsEnabled: e.target.checked })
                        }
                      />{" "}
                      Obvestila v garaži ob znižanju ali doseženi ciljni ceni
                    </label>
                    <label>
                      Najmanjše znižanje (€)
                      <input
                        type="number"
                        min="0"
                        max="10000000"
                        step=".01"
                        key={g.settings.priceThreshold}
                        defaultValue={g.settings.priceThreshold || 0}
                        onBlur={(e) => {
                          if (e.target.validity.valid)
                            void settings({
                              priceThreshold: Number(e.target.value),
                            });
                        }}
                      />
                    </label>
                    <p>
                      Podatke vnašate ročno. Razširitev ne bere strani avto.net
                      in ne preverja cen v ozadju.
                    </p>
                  </section>
                  <section className="panel stack">
                    <h2>Varnostna kopija</h2>
                    <p>
                      Kopija vsebuje zasebne zapiske in stroške. Uvoz doda
                      manjkajoče zapise in ohrani obstoječa vozila.
                    </p>
                    <button onClick={backup}>Izvozi JSON</button>
                    <label>
                      Uvozi JSON (do 12 MiB)
                      <input
                        type="file"
                        accept=".json"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          e.target.value = "";
                          if (!file) return;
                          if (file.size > MAX_BACKUP_BYTES)
                            throw Error("Kopija presega 12 MiB.");
                          if (confirm("Dodam manjkajoče zapise iz kopije?")) {
                            const next = await importBackup(await file.text());
                            set(next);
                            notify(
                              "Uvoz končan. Vozila v garaži · " +
                                next.vehicles.length,
                            );
                          }
                        }}
                      />
                    </label>
                    <button
                      className="danger"
                      onClick={async () => {
                        if (
                          prompt(
                            "Za izbris vseh lokalnih podatkov vpišite IZBRIŠI. Pred tem izvozite kopijo.",
                          ) === "IZBRIŠI"
                        ) {
                          set(await reset());
                          notify("Garaža je prazna.");
                        }
                      }}
                    >
                      Izbriši vse podatke
                    </button>
                  </section>
                </>
              )}
            </Suspense>
          </main>
        </div>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(
  <Boundary>
    <App />
  </Boundary>,
);
