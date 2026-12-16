import { chromium, expect } from "@playwright/test";
import axe from "axe-core";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
const dir = path.resolve(process.argv[2] || "dist"),
  profile = fs.mkdtempSync(path.join(os.tmpdir(), "avto2-"));
const output = process.env.QA_DIR || "output/qa";
fs.mkdirSync(output, { recursive: true });
const errors = [],
  checks = {};
async function launch() {
  const ctx = await chromium.launchPersistentContext(profile, {
    headless: true,
    channel: "chromium",
    executablePath: process.env.EXTENSION_CHROMIUM,
    args: ["--disable-extensions-except=" + dir, "--load-extension=" + dir],
    viewport: { width: 1440, height: 940 },
  });
  const p = await ctx.newPage();
  await p.goto("chrome://extensions");
  const id = await p.locator("extensions-item").first().getAttribute("id");
  await ctx.setOffline(true);
  p.on("pageerror", (err) => errors.push(err.message));
  p.setDefaultTimeout(7000);
  return { ctx, p, url: "chrome-extension://" + id + "/" };
}
let { ctx, p, url } = await launch();
const btn = (name) => p.getByRole("button", { name, exact: true });
const field = (name) => p.locator('[name="' + name + '"]');
const storage = () => p.evaluate(() => chrome.storage.local.get(null));
const go = async (i) => {
  await p.locator("nav button").nth(i).click();
  await expect(p.locator("nav button").nth(i)).toHaveAttribute(
    "aria-current",
    "page",
  );
  await p.locator(".skeleton").waitFor({ state: "hidden" });
};
async function shot(name, fullPage = false) {
  await p.evaluate(() => scrollTo(0, 0));
  await p
    .locator(".toast")
    .evaluateAll((nodes) =>
      nodes.forEach((n) => (n.style.visibility = "hidden")),
    );
  await p.waitForTimeout(120);
  if (
    process.env.PROMO_DIR &&
    ["workspace", "comparison", "prices", "advisor", "costs", "light"].includes(
      name,
    )
  ) {
    const before = p.viewportSize();
    fs.mkdirSync(process.env.PROMO_DIR, { recursive: true });
    await p.setViewportSize({ width: 1280, height: 800 });
    await p.screenshot({
      path: path.join(process.env.PROMO_DIR, name + ".png"),
    });
    await p.setViewportSize(before);
  }
  await p.screenshot({ path: path.join(output, name + ".png"), fullPage });
  const overflow = await p.evaluate(
    () => document.documentElement.scrollWidth - innerWidth,
  );
  expect(overflow, name + " width").toBeLessThanOrEqual(1);
  await p.evaluate(axe.source);
  const issues = await p.evaluate(async () =>
    (
      await window.axe.run(document, {
        runOnly: {
          type: "tag",
          values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
        },
      })
    ).violations.map((v) => [
      v.id,
      v.impact,
      v.nodes.slice(0, 3).map((n) => n.target),
    ]),
  );
  checks[name] = issues;
  console.log(name, JSON.stringify(issues));
}
try {
  await p.goto(url + "workspace.html");
  await p.locator(".empty").waitFor();
  await p.keyboard.press("Tab");
  expect(await p.evaluate(() => document.activeElement.tagName)).toBe("BUTTON");
  await shot("empty");
  await go(1);
  await p.getByText("Uredi mape").click();
  await p.getByLabel("Ime mape").fill("Ogledi");
  await btn("Dodaj mapo").click();
  await expect.poll(async () => (await storage()).ag_folders?.length).toBe(3);
  await shot("folders");
  const titles = [
    "Škoda Octavia Combi",
    "Mazda 3 Skyactiv",
    "Volkswagen Golf Variant",
    "BMW 320d Touring",
  ];
  for (let i = 0; i < 4; i++) {
    await p.locator(".top .primary").click();
    for (const [k, value] of Object.entries({
      title: titles[i],
      make: titles[i].split(" ")[0],
      model: titles[i].split(" ")[1],
      priceNum: [18900, 16990, 19400, 22500][i],
      year: 2020 + i,
      mileage: 87000 - i * 6500,
      fuel: i % 2 ? "Dizel" : "Bencin",
      transmission: "Samodejni",
      url: "https://www.avto.net/Ads/details.asp?id=" + (12340 + i),
      buyerNotes: "Sintetični primer",
    }))
      await field(k).fill(String(value));
    await field("folderId").selectOption({ label: "Ogledi" });
    if (i === 0) await shot("detail");
    await btn("Shrani vozilo").click();
    await expect(p.locator(".vehicle")).toHaveCount(i + 1);
    if (i >= 1)
      await p.locator(".vehicle").first().getByText("Primerjaj").click();
  }
  await p.locator(".top .primary").click();
  await field("title").fill("Podvojeno");
  await field("url").fill("https://www.avto.net/Ads/details.asp?id=12340");
  await btn("Shrani vozilo").click();
  await expect(p.getByRole("alert")).toBeVisible();
  p.once("dialog", (d) => d.accept());
  await p.keyboard.press("Escape");
  await btn("Uredi " + titles[3]).click();
  await field("buyerNotes").fill("Preveri račune za servis.");
  await p
    .locator("dialog textarea[name=description]")
    .fill("Ni poškodovan. Smo prvi lastniki. Brez garancije.");
  await btn("Shrani vozilo").click();
  await btn("Priljubljeno " + titles[3]).click();
  await expect(btn("Priljubljeno " + titles[3])).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await btn("Tabela").click();
  await shot("table");
  await go(3);
  for (const price of ["21800", "21950", "20900"]) {
    await field("price").fill(price);
    await field("target").fill("21000");
    await btn("Shrani cene").click();
    await expect
      .poll(async () => (await storage()).ag_vehicles[3].priceNum)
      .toBe(Number(price));
  }
  await shot("prices", true);
  await go(4);
  await field("evidence").fill("Preverjena dokumentacija");
  await btn("Shrani dokazila").click();
  await expect
    .poll(async () => (await storage()).ag_vehicles[3].evidence)
    .toContain("Preverjena");
  await shot("advisor", true);
  await go(5);
  await p.getByLabel("Zunanjost – izid").selectOption({ label: "Preveriti" });
  await btn("Shrani pregled").click();
  await expect
    .poll(async () => (await storage()).ag_vehicles[3].inspection?.[0].result)
    .toBe("Preveriti");
  await p.evaluate(() => scrollTo(0, 0));
  await shot("inspection", true);
  await go(6);
  for (const [label, val] of [
    ["Gorivo (l/100 km)", "6.2"],
    ["Cena litra (€)", "1.55"],
    ["Zavarovanje", "540"],
    ["Vzdrževanje", "300"],
    ["Letni padec vrednosti (%)", "8"],
    ["Polog (€)", "4000"],
    ["Število obrokov", "48"],
    ["Letna obrestna mera (%)", "5"],
  ])
    await p.getByLabel(label, { exact: true }).fill(val);
  await btn("Shrani izračun").click();
  await expect
    .poll(async () => (await storage()).ag_vehicles[3].costs)
    .toBeTruthy();
  await p.evaluate(() => scrollTo(0, 0));
  await shot("costs", true);
  await go(7);
  await btn("Označi kot kupljeno").click();
  await field("amount").fill("255");
  await field("note").fill("Redni servis");
  await btn("Dodaj zapis").click();
  await expect
    .poll(
      async () => (await storage()).ag_ownership.avto_12343?.expenses.length,
    )
    .toBe(1);
  await p.evaluate(() => scrollTo(0, 0));
  await shot("ownership", true);
  await go(2);
  await p.locator("table").waitFor();
  await shot("comparison");
  await p.getByLabel("Samo razlike").check();
  await p.emulateMedia({ media: "print" });
  await expect(p.locator("table")).toBeVisible();
  await p.emulateMedia({ media: "screen" });
  await go(8);
  await shot("notifications");
  await go(0);
  await shot("workspace");
  await p.locator(".metrics button").nth(1).click();
  await expect(p.locator(".vehicle")).toHaveCount(1);
  await go(1);
  await expect(p.locator(".vehicle")).toHaveCount(4);
  await shot("shortlist");
  await p.getByLabel("Označi " + titles[3], { exact: true }).check();
  await btn("Arhiviraj").click();
  await expect(p.locator(".vehicle")).toHaveCount(3);
  await p.getByLabel("Aktivni izbor").selectOption({ label: "Arhiv" });
  await p.getByLabel("Označi " + titles[3], { exact: true }).check();
  await btn("Vrni v izbor").click();
  await expect(p.locator(".vehicle")).toHaveCount(0);
  await go(0);
  await btn("Zamenjaj temo").click();
  await expect(p.locator("html")).toHaveAttribute("data-theme", "light");
  await shot("light");
  await go(9);
  await shot("settings");
  const dl = p.waitForEvent("download");
  await btn("Izvozi JSON").click();
  const file = await (await dl).path();
  const data = JSON.parse(fs.readFileSync(file));
  expect(data.vehicles).toHaveLength(4);
  p.once("dialog", (d) => d.accept("IZBRIŠI"));
  await btn("Izbriši vse podatke").click();
  await expect.poll(async () => (await storage()).ag_vehicles.length).toBe(0);
  p.once("dialog", (d) => d.accept());
  await p.locator('input[accept=".json"]').setInputFiles(file);
  await expect.poll(async () => (await storage()).ag_vehicles.length).toBe(4);
  await ctx.close();
  ({ ctx, p, url } = await launch());
  await p.goto(url + "workspace.html#1");
  await expect(p.locator(".vehicle")).toHaveCount(4);
  expect((await storage()).ag_vehicles[3].buyerNotes).toBe(
    "Preveri račune za servis.",
  );
  await p.setViewportSize({ width: 390, height: 844 });
  await shot("narrow");
  await go(2);
  await p.locator("table").waitFor();
  await shot("narrow-compare");
  await p.setViewportSize({ width: 380, height: 600 });
  await p.goto(url + "popup.html");
  await p.locator(".recent").first().waitFor();
  await shot("launcher");
  await btn("Stranska plošča").click();
  await p.waitForTimeout(300);
  await expect(p.locator(".toast")).toHaveCount(0);
  const newTab = ctx.waitForEvent("page");
  await btn("Odpri garažo").click();
  const ws = await newTab;
  await ws.locator(".metrics").waitFor();
  await p.goto(url + "sidepanel.html");
  await field("notes").fill("Stranska plošča");
  await btn("Shrani zapiske").click();
  await expect
    .poll(async () => (await storage()).ag_vehicles[3].buyerNotes)
    .toBe("Stranska plošča");
  await shot("sidepanel");
  await ws
    .getByRole("button", { name: "Uredi " + titles[3], exact: true })
    .click();
  await field("notes").fill("Novejši zapis");
  await btn("Shrani zapiske").click();
  await expect
    .poll(async () => (await storage()).ag_vehicles[3].buyerNotes)
    .toBe("Novejši zapis");
  await ws.getByRole("button", { name: "Shrani vozilo" }).click();
  await expect(ws.getByRole("alert")).toBeVisible();
  await ws.close();
  await btn("Dodaj vozilo").click();
  await field("title").fill(
    "Daljši preizkusni naziv vozila z dodatno opremo in dokumentacijo ".repeat(
      2,
    ),
  );
  await field("priceNum").fill("12.500,50");
  await field("photo").setInputFiles("public/icons/icon128.png");
  await btn("Shrani vozilo").click();
  await expect.poll(async () => (await storage()).ag_vehicles.length).toBe(5);
  const extra = (await storage()).ag_vehicles[4];
  expect(extra.photo).toMatch(/^data:image\/jpeg/);
  expect(extra.priceNum).toBe(12500.5);
  await p.goto(url + "workspace.html#1");
  await p.locator(".vehicle img").waitFor();
  await shot("long-title");
  await p.evaluate(() => chrome.storage.local.set({ ag_vehicles: "corrupt" }));
  await p.getByRole("alert").waitFor();
  await shot("recovery");
  expect(errors).toEqual([]);
  expect(
    Object.entries(checks).filter(([, issues]) =>
      issues.some((x) => ["critical", "serious"].includes(x[1])),
    ),
  ).toEqual([]);
  console.log("PASS", ctx.browser()?.version());
} finally {
  fs.writeFileSync(
    path.join(output, "axe.json"),
    JSON.stringify(checks, null, 2),
  );
  await ctx.close();
}
