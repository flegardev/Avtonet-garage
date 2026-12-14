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
  Sun,
  Moon,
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
import { stale, type Template } from "./manual";
import Editor, { download } from "./Editor";
import "./base.css";
import "./tools.css";
import { useDraftSave, type VehicleTool } from "./toolkit";
function Notes(props: VehicleTool) {
  const save = useDraftSave(props);
  return (
    <form
      className="panel"
      onSubmit={(e) => {
        e.preventDefault();
        void save({
          buyerNotes: String(new FormData(e.currentTarget).get("notes")),
        });
      }}
    >
      <label>
        Hitri zapiski
        <textarea name="notes" defaultValue={props.vehicle.buyerNotes} />
      </label>
      <button>Shrani zapiske</button>
    </form>
  );
}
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
const side = location.pathname.endsWith("sidepanel.html");
document.body.className = side ? "side" : "workspace";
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
  const [seed, plant] = useState<Template>();
  const [report, setReport] = useState("");
  const rev = useRef(0);
  const ownershipAtOpen = useRef<string | undefined>(undefined);
  const written = useRef<string | undefined>(undefined);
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
    const shortcut = (e: KeyboardEvent) => {
      if (
        e.defaultPrevented ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        document.querySelector("dialog") ||
        (e.target instanceof Element &&
          e.target.closest("input,textarea,select,[contenteditable]"))
      )
        return;
      if (e.key === "n") {
        e.preventDefault();
        plant(undefined);
        edit(undefined);
      }
    };
    window.addEventListener("keydown", shortcut);
    const problem = (e: PromiseRejectionEvent) => {
      e.preventDefault();
      notify(
        e.reason instanceof Error ? e.reason.message : "Sprememba ni uspela.",
      );
    };
    window.addEventListener("unhandledrejection", problem);
    window.addEventListener("hashchange", hash);
    // Coalesce large cross-window writes. The initiating view already receives the
    // validated result from update, so don't read and parse its own commit twice.
    let pending: ReturnType<typeof setTimeout>;
    const changed = (changes: Record<string, chrome.storage.StorageChange>) => {
      clearTimeout(pending);
      const revision = changes.ag_revision?.newValue;
      const records = changes.ag_vehicles?.newValue;
      pending = setTimeout(
        () => {
          if (!revision || revision !== written.current) void refresh();
        },
        Array.isArray(records) && records.length > 500 ? 120 : 0,
      );
    };
    chrome.storage.local.onChanged.addListener(changed);
    if (location.hash === "#1/new") {
      history.replaceState(null, "", "#1");
      routeTo("#1");
      edit(undefined);
    }
    void refresh();
    return () => {
      window.removeEventListener("keydown", shortcut);
      window.removeEventListener("hashchange", hash);
      window.removeEventListener("unhandledrejection", problem);
      clearTimeout(pending);
      chrome.storage.local.onChanged.removeListener(changed);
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
  const sorted =
    page >= 2 && page <= 7
      ? [...g.vehicles].sort((a, b) => b.savedAt - a.savedAt)
      : [];
  const v =
    sorted.find((x) => encodeURIComponent(x.id) === key) ??
    (page === 7 ? sorted.find((x) => x.stage === "Kupljeno") : undefined) ??
    sorted[0];
  const chosen = g.settings.compare || [],
    unread = g.notifications.filter((n) => !n.read).length;
  const mutate = async (fn: (d: Garage) => void) => {
    const next = await update(fn);
    written.current = next.revision;
    rev.current++;
    set(next);
  };
  const open = (i: number, id?: string) =>
    chrome.tabs.create({
      url: chrome.runtime.getURL(
        "workspace.html#" + i + (id ? "/" + encodeURIComponent(id) : ""),
      ),
    });
  const go = (i: number, id?: string) => {
    if (side && ![3, 4].includes(i)) {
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
  const actions: Actions = {
    g,
    go,
    edit: (x) => {
      ownershipAtOpen.current = x
        ? JSON.stringify(g.ownership[x.id])
        : undefined;
      plant(undefined);
      edit(x);
    },
    mutate,
    toggle,
    clone: (t) => {
      plant(t);
      edit(undefined);
    },
  };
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
    <button
      className="primary"
      title="Novo vozilo (N)"
      aria-keyshortcuts="N"
      onClick={() => actions.edit()}
    >
      <Plus />
      Dodaj vozilo <kbd aria-hidden="true">N</kbd>
    </button>
  );
  const picker = page >= 3 && page <= 7 && (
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
          seed={seed}
          templates={(next) =>
            mutate((d) => {
              if (
                JSON.stringify(d.settings.templates) !==
                JSON.stringify(g.settings.templates)
              )
                throw Error("Predloge so se spremenile.");
              d.settings.templates = next;
            })
          }
          v={editing}
          g={g}
          close={() => edit(null)}
          remove={async () => {
            if (!editing) return;
            await mutate((d) => {
              if (
                stale(record(d, editing.id), editing) ||
                JSON.stringify(d.ownership[editing.id]) !==
                  ownershipAtOpen.current
              )
                throw Error("Zapis se je spremenil. Ponovno odprite vozilo.");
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
                if (stale(x, editing))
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
            else if (page > 1) go(page, data.id);
          }}
        />
      )}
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
                      {g.vehicles.find((x) => x.id === id)?.title || "Manjka"} ×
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
                    <button onClick={() => actions.edit(v)}>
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
                      <a href={v.url} target="_blank" rel="noopener noreferrer">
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
                        <button onClick={() => go(4, v.id)}>Svetovalec</button>
                        <button onClick={() => open(5, v.id)}>Ogled ↗</button>
                      </div>
                      <Notes key={v.id} vehicle={v} save={patch} />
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
                          <button onClick={() => patch({ stage: "Kupljeno" })}>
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
                    Tu bodo prikazana znižanja in dosežene ciljne cene ob ročnem
                    vnosu.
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
                  {!!g.settings.templates?.length && (
                    <details>
                      <summary>Predloge vozil</summary>
                      {g.settings.templates.map((t, i) => (
                        <div className="row" key={i}>
                          {t.name}
                          <button
                            onClick={() => {
                              if (confirm("Odstranim predlogo?"))
                                void mutate((d) => {
                                  if (
                                    JSON.stringify(d.settings.templates) !==
                                    JSON.stringify(g.settings.templates)
                                  )
                                    throw Error("Predloge so se spremenile.");
                                  d.settings.templates?.splice(i, 1);
                                });
                            }}
                          >
                            Odstrani
                          </button>
                        </div>
                      ))}
                    </details>
                  )}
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
                    Podatke vnašate ročno. Razširitev ne bere strani avto.net in
                    ne preverja cen v ozadju.
                  </p>
                </section>
                <section className="panel stack">
                  <h2>Varnostna kopija</h2>
                  {report && <p role="status">{report}</p>}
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
                          setReport(
                            "Dodano · " +
                              next.importReport?.added +
                              " / Preskočeno · " +
                              next.importReport?.skipped,
                          );
                          set(next);
                          notify(
                            "Uvoz končan. Vozila v garaži · " +
                              next.vehicles.length,
                          );
                        }
                      }}
                    />
                  </label>
                  <h3>Izmenjava podatkov CSV</h3>
                  <p>
                    Za lastne podatke ali podatke z dovoljenjem. Izvoz vsebuje
                    tudi zasebne zapiske. Fotografije, zgodovina in stroški so
                    le v kopiji JSON.
                  </p>
                  <div className="row">
                    <button
                      onClick={async () =>
                        download((await import("./csv")).exportCsv(g), "csv")
                      }
                    >
                      Izvozi CSV
                    </button>
                    <button
                      onClick={() =>
                        download(
                          "\ufeffNaziv;Znamka;Model;Cena;Kilometri;Zapiski\r\n",
                          "csv",
                        )
                      }
                    >
                      Predloga CSV
                    </button>
                  </div>
                  <label>
                    Uvozi CSV (UTF-8, do 12 MiB)
                    <input
                      type="file"
                      accept=".csv"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        if (!file) return;
                        if (file.size > MAX_BACKUP_BYTES)
                          throw Error("CSV presega 12 MiB.");
                        if (
                          !confirm(
                            "Dodam nova vozila iz CSV? Obstoječih zapisov ne spreminjam.",
                          )
                        )
                          return;
                        const next = await (
                          await import("./csv")
                        ).importCsv(await file.text());
                        set(next);
                        const msg =
                          "CSV · Dodano " +
                          next.importReport?.added +
                          " · Preskočeno " +
                          next.importReport?.skipped;
                        setReport(msg);
                        notify(msg);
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
                        set(await reset(g.revision));
                        setReport("");
                        await chrome.storage.session.clear();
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
    </>
  );
}
createRoot(document.getElementById("root")!).render(
  <Boundary>
    <App />
  </Boundary>,
);
