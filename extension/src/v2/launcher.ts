import type { Launcher } from "./store";
const byId = (id: string) => document.getElementById(id)!;
const status = byId("status");
function open(route: string) {
  void chrome.tabs
    .create({ url: chrome.runtime.getURL("workspace.html#" + route) })
    .catch(() => {
      status.textContent = "Garaže ni mogoče odpreti.";
    });
}
function valid(value: unknown): value is Launcher {
  if (!value || typeof value !== "object") return false;
  const m = value as Partial<Launcher>;
  return (
    typeof m.activity === "string" &&
    Number.isSafeInteger(m.count) &&
    Number.isSafeInteger(m.compareCount) &&
    Array.isArray(m.recent) &&
    m.recent.length <= 3 &&
    m.recent.every(
      (x) =>
        x &&
        typeof x.id === "string" &&
        typeof x.title === "string" &&
        (x.priceNum === null || Number.isFinite(x.priceNum)),
    )
  );
}
function render(m: Launcher) {
  document.documentElement.dataset.theme =
    m.theme === "light" ? "light" : "dark";
  byId("count").textContent = "Shranjeno · " + m.count;
  byId("compare").textContent = "Primerjava (" + m.compareCount + ")";
  byId("activity").textContent = m.activity;
  byId("recent").replaceChildren(
    ...m.recent.map((v) => {
      const button = document.createElement("button"),
        title = document.createElement("span"),
        price = document.createElement("b");
      button.className = "recent";
      title.textContent = v.title;
      price.textContent =
        v.priceNum === null ? "—" : v.priceNum.toLocaleString("sl-SI") + " €";
      button.append(title, price);
      button.onclick = () => open("4/" + encodeURIComponent(v.id));
      return button;
    }),
  );
  status.textContent = m.count
    ? ""
    : "Začnite z nazivom vozila. Druge podatke lahko dodate pozneje.";
}
let revision = 0;
async function refresh() {
  const ticket = ++revision;
  try {
    const { ag_launcher: m } = await chrome.storage.local.get("ag_launcher");
    if (ticket !== revision) return;
    if (valid(m)) {
      render(m);
      return;
    }
    // Legacy installs have no derived projection. Read once, without migrating on open.
    if ((await chrome.storage.local.getBytesInUse(null)) === 0) {
      if (ticket === revision)
        render({
          theme: "dark",
          count: 0,
          compareCount: 0,
          recent: [],
          activity: "Ni novih obvestil",
        });
      return;
    }
    const raw = await chrome.storage.local.get([
      "ag_vehicles",
      "ag_settings",
      "ag_notifications",
      "ag_schema",
    ]);
    if (
      raw.ag_schema !== undefined &&
      ![1, 2].includes(raw.ag_schema as number)
    )
      throw Error();
    const list = raw.ag_vehicles ?? [];
    if (
      !Array.isArray(list) ||
      list.length > 10000 ||
      !list.every(
        (v) => v && typeof v.title === "string" && typeof v.id === "string",
      )
    )
      throw Error();
    const settings = raw.ag_settings as
      { theme?: string; compare?: unknown } | undefined;
    const recent = list
      .sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0))
      .slice(0, 3)
      .map((v) => ({
        id: v.id,
        title: v.title.slice(0, 160),
        priceNum: Number.isFinite(v.priceNum) ? v.priceNum : null,
      }));
    const unread = Array.isArray(raw.ag_notifications)
      ? raw.ag_notifications.filter((x) => x && !x.read).length
      : 0;
    if (ticket === revision)
      render({
        theme: settings?.theme === "light" ? "light" : "dark",
        count: list.length,
        compareCount: Array.isArray(settings?.compare)
          ? settings.compare.length
          : 0,
        recent,
        activity: unread
          ? "Neprebrana obvestila · " + unread
          : "Ni novih obvestil",
      });
  } catch {
    if (ticket === revision)
      status.textContent =
        "Pregleda ni mogoče prebrati. Odprite garažo za obnovitev.";
  } finally {
    if (ticket === revision)
      document.querySelector("main")!.setAttribute("aria-busy", "false");
  }
}
if (new URLSearchParams(location.search).has("workspace"))
  location.replace("workspace.html" + location.hash);
else {
  for (const b of document.querySelectorAll<HTMLButtonElement>("[data-route]"))
    b.onclick = () => open(b.dataset.route!);
  byId("panel").onclick = async () => {
    try {
      const { id } = await chrome.windows.getCurrent();
      if (id == null) throw Error();
      await chrome.sidePanel.open({ windowId: id });
    } catch {
      status.textContent = "Odprite stransko ploščo v meniju brskalnika.";
    }
  };
  chrome.storage.local.onChanged.addListener(() => void refresh());
  void refresh();
}
