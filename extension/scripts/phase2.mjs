import { chromium, expect } from "@playwright/test";
import { resolve, join } from "node:path";
import { tmpdir } from "node:os";
import { mkdtempSync, rmSync, readFileSync } from "node:fs";
const dir = resolve(process.argv[2] || "dist"),
  profile = mkdtempSync(join(tmpdir(), "ag-journey-"));
const ctx = await chromium.launchPersistentContext(profile, {
  offline: true,
  headless: true,
  channel: "chromium",
  executablePath: process.env.EXTENSION_CHROMIUM,
  args: ["--disable-extensions-except=" + dir, "--load-extension=" + dir],
});
try {
  const p = await ctx.newPage(),
    errors = [];
  p.setDefaultTimeout(7500);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) =>
    d.accept(d.type() === "prompt" ? "Družina" : undefined),
  );
  await p.goto("chrome://extensions");
  const id = await p.locator("extensions-item").first().getAttribute("id");
  await p.goto("chrome-extension://" + id + "/workspace.html#1");
  const btn = (name) => p.getByRole("button", { name, exact: true }),
    f = (name) => p.locator('[name="' + name + '"]'),
    go = (i) => p.locator("nav button").nth(i).click();
  const rows = () =>
    p.evaluate(
      async () => (await chrome.storage.local.get("ag_vehicles")).ag_vehicles,
    );
  await p.locator("nav").waitFor();
  await p.keyboard.press("n");
  await expect(f("title")).toBeFocused();
  for (const [k, v] of Object.entries({
    title: "Škoda Octavia Combi",
    make: "Škoda",
    model: "Octavia",
    buyerNotes: "=osebno",
    priceNum: "17000",
  }))
    await f(k).fill(v);
  await btn("Shrani predlogo").click();
  await p.getByLabel("Uporabi predlogo").waitFor();
  await btn("Shrani osnutek").click();
  await btn("Obnovi osnutek").waitFor();
  await p.reload();
  await p.locator("nav").waitFor();
  await p.keyboard.press("n");
  await btn("Obnovi osnutek").click();
  await expect(f("buyerNotes")).toHaveValue("=osebno");
  await f("title").press("Control+Enter");
  await btn("Podvoji Škoda Octavia Combi").click();
  await expect(f("buyerNotes")).toHaveValue("");
  await expect(f("priceNum")).toHaveValue("");
  await expect(f("model")).toHaveValue("Octavia");
  await f("model").fill("");
  await p.getByLabel("Uporabi predlogo").selectOption({ label: "Družina" });
  await expect(f("model")).toHaveValue("Octavia");
  await btn("Prekliči").click();
  // Retain a local draft while another real browser window commits.
  await btn("Uredi Škoda Octavia Combi").click();
  await f("buyerNotes").fill("Lokalni osnutek");
  const opened = ctx.waitForEvent("page");
  await p.evaluate(() => chrome.windows.create({ url: location.href }));
  const other = await opened;
  await other
    .getByRole("button", { name: "Uredi Škoda Octavia Combi", exact: true })
    .click();
  await other.locator('[name="buyerNotes"]').fill("=osebno2");
  await other
    .getByRole("button", { name: "Shrani vozilo", exact: true })
    .click();
  await expect.poll(async () => (await rows())[0].buyerNotes).toBe("=osebno2");
  await btn("Shrani vozilo").click();
  await expect(p.getByRole("alert")).toContainText("spremenilo");
  await expect(f("buyerNotes")).toHaveValue("Lokalni osnutek");
  expect((await rows())[0].buyerNotes).toBe("=osebno2");
  await btn("Prekliči").click();
  await other.close();
  await go(9);
  await p.locator('[accept=".csv"]').setInputFiles({
    name: "family.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(
      "Naziv;Cena\r\nVW Passat;20000\r\nToyota Corolla;19000",
    ),
  });
  await expect.poll(async () => (await rows()).length).toBe(3);
  const download = p.waitForEvent("download");
  await btn("Izvozi CSV").click();
  expect(readFileSync(await (await download).path(), "utf8")).toContain(
    "'=osebno",
  );
  await go(1);
  for (const x of ["VW Passat", "Toyota Corolla"])
    await p.getByLabel("Označi " + x).check();
  await p.getByLabel("Skupna prednost").selectOption({ label: "Visoka" });
  await expect
    .poll(
      async () => (await rows()).filter((x) => x.priority === "Visoka").length,
    )
    .toBe(2);
  await btn("Razveljavi").click();
  await expect
    .poll(async () => (await rows()).some((x) => x.priority === "Visoka"))
    .toBe(false);
  for (const card of await p.locator(".vehicle").all())
    await card.getByText("Primerjaj").click();
  await go(2);
  await expect(p.locator("table").first()).toContainText("Octavia");
  await p.emulateMedia({ forcedColors: "active", reducedMotion: "reduce" });
  const zoom = await p.evaluate(async () => {
    try {
      await chrome.tabs.setZoom(1.25);
      return await chrome.tabs.getZoom();
    } catch (e) {
      return String(e);
    }
  });
  console.log("zoom", zoom);
  await p.waitForTimeout(300);
  expect(
    await p.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBe(true);
  const cdp = await ctx.newCDPSession(p);
  const ax = await cdp.send("Accessibility.getFullAXTree");
  expect(
    ax.nodes.some(
      (x) => x.role.value === "button" && x.name?.value === "Dodaj vozilo",
    ),
  ).toBeTruthy();
  await p.emulateMedia({ forcedColors: "none", media: "print" });
  const pdf = await p.pdf({ format: "A4", landscape: true });
  expect(pdf.length).toBeGreaterThan(2000);
  expect(errors).toEqual([]);
  console.log(
    "PASS",
    ctx.browser()?.version(),
    "AX nodes",
    ax.nodes.length,
    "PDF bytes",
    pdf.length,
  );
} finally {
  await ctx.close();
  rmSync(profile, { recursive: true, maxRetries: 5, force: true });
}
