import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
const dir = path.resolve(process.argv[2] || "dist");
const old = JSON.parse(
  fs.readFileSync(path.join(dir, "manifest.json")),
).version.startsWith("1.");
const ctx = await chromium.launchPersistentContext(
  fs.mkdtempSync(path.join(os.tmpdir(), "agbench-")),
  {
    headless: true,
    channel: "chromium",
    executablePath: process.env.EXTENSION_CHROMIUM,
    args: ["--disable-extensions-except=" + dir, "--load-extension=" + dir],
  },
);
try {
  const p = await ctx.newPage();
  await p.goto("chrome://extensions");
  const id = await p.locator("extensions-item").first().getAttribute("id");
  const url = "chrome-extension://" + id + "/popup.html";
  const results = {
    browser: ctx.browser()?.version(),
    version: old ? "1.2" : "2",
    bytes: fs
      .readdirSync(dir, { recursive: true })
      .filter((x) => /\.(js|css)$/.test(x))
      .reduce((n, x) => n + fs.statSync(path.join(dir, x)).size, 0),
  };
  const measure = async (route, selector) => {
    await p.goto(
      route && fs.existsSync(path.join(dir, "workspace.html"))
        ? url.replace("popup.html", "workspace.html#1")
        : url + route,
    );
    await p.waitForSelector(
      selector === "main button"
        ? "main:not([aria-busy=true]) button"
        : selector,
      { timeout: 60000 },
    );
    return p.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => resolve(Math.round(performance.now()))),
        ),
    );
  };
  results.popup = [];
  for (let i = 0; i < 4; i++)
    results.popup.push(await measure("", "main button"));
  for (const n of [10, 100, 1000, 10000]) {
    const storage = await p.evaluate(async (n) => {
      const ag_vehicles = Array.from({ length: n }, (_, i) => ({
        id: "avto_" + i,
        title: "Test " + i,
        url: "https://www.avto.net/Ads/details.asp?id=" + i,
        priceNum: 10000 + i,
        savedAt: 1700000000000 + i,
        status: "active",
        specs: { year: "2020", mileage: "34000 km", fuel: "Dizel" },
        folderId: "all",
        images: [],
        priceHistory: [],
      }));
      const start = performance.now();
      await chrome.storage.local.set({ ag_vehicles });
      const written = performance.now();
      const data = await chrome.storage.local.get(null);
      const read = performance.now();
      const json = JSON.stringify(data);
      const exported = performance.now();
      JSON.parse(json);
      return {
        write: written - start,
        read: read - written,
        stringify: exported - read,
        parse: performance.now() - exported,
      };
    }, n);
    const times = [];
    for (let i = 0; i < (n >= 10000 ? 1 : 3); i++)
      times.push(
        await measure("?workspace=1#1", old ? ".vehicle-card" : ".vehicle"),
      );
    // Repeated same-hash navigations can keep the prior page alive.
    // Preserve the historical selector endpoint and check the new data separately.
    const expected = "Test " + (n - 1);
    const firstAtSelector = old
      ? null
      : await p.locator(".vehicle .name").first().textContent();
    let confirmedMs = null;
    if (!old) {
      await p.waitForFunction(
        (title) =>
          document.querySelector(".vehicle .name")?.textContent === title,
        expected,
      );
      confirmedMs = await p.evaluate(() => performance.now());
    }
    const cdp = await ctx.newCDPSession(p);
    results[n] = {
      storage,
      times,
      firstAtSelector,
      confirmedMs,
      heap: (await cdp.send("Runtime.getHeapUsage")).usedSize,
      nodes: await p.locator("*").count(),
    };
    if (n === 10000 && process.env.HEAP_CHECK) {
      await p.waitForTimeout(1500);
      await cdp.send("HeapProfiler.collectGarbage");
      results.retained = (await cdp.send("Runtime.getHeapUsage")).usedSize;
    }
    console.log(JSON.stringify(results));
  }
} finally {
  await ctx.close();
}
