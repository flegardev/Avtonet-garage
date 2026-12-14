import { chromium } from "@playwright/test";
import {
  mkdtempSync,
  existsSync,
  rmSync,
  readFileSync,
  appendFileSync,
} from "node:fs";
import { join, resolve, dirname, basename } from "node:path";
import { tmpdir } from "node:os";
const [folder, label, n = "20"] = process.argv.slice(2);
const dir = resolve(folder),
  hasWorkspace = existsSync(join(dir, "workspace.html"));
const log = resolve("output", label + ".jsonl");
const old = JSON.parse(
  readFileSync(join(dir, "manifest.json")),
).version.startsWith("1.");
for (let trial = 0; trial < Number(n); trial++) {
  const profile = mkdtempSync(join(tmpdir(), "ag-phase2-"));
  const ctx = await chromium.launchPersistentContext(profile, {
    offline: true,
    headless: true,
    channel: "chromium",
    executablePath: process.env.EXTENSION_CHROMIUM,
    args: ["--disable-extensions-except=" + dir, "--load-extension=" + dir],
  });
  try {
    const p = await ctx.newPage();
    await p.goto("chrome://extensions");
    const root =
      "chrome-extension://" +
      (await p.locator("extensions-item").first().getAttribute("id")) +
      "/";
    await p.addInitScript(() => {
      if (location.protocol !== "chrome-extension:") return;
      window.marks = { reads: [] };
      const m = window.marks;
      const get = chrome.storage.local.get.bind(chrome.storage.local);
      chrome.storage.local.get = (...a) => {
        const entry = { start: performance.now() };
        m.reads.push(entry);
        const promise = get(...a);
        promise.then(() => (entry.end = performance.now()));
        return promise;
      };
      const popup = location.pathname === "/popup.html" && !location.search;
      const watch = new MutationObserver(() => {
        if (
          !document.querySelector(
            popup ? "main button" : ".vehicle,.vehicle-card",
          )
        )
          return;
        if (popup && document.querySelector("[aria-busy=true]")) return;
        m.render = performance.now();
        watch.disconnect();
        requestAnimationFrame(() => (m.frame = performance.now()));
      });
      watch.observe(document, {
        subtree: true,
        childList: true,
        attributes: true,
      });
    });
    async function run(path) {
      await p.goto(root + path);
      await p.waitForFunction(() => window.marks?.frame, undefined, {
        timeout: 45000,
      });
      return await p.evaluate(() => ({
        ...window.marks,
        dcl: performance.getEntriesByType("navigation")[0]
          .domContentLoadedEventEnd,
        heap: performance.memory.usedJSHeapSize,
        assets: performance
          .getEntriesByType("resource")
          .map((x) => [x.name.split("/").pop(), x.responseEnd]),
      }));
    }
    const cold = await run("popup.html"),
      warm = await run("popup.html");
    const row = { browser: ctx.browser()?.version(), trial, cold, warm };
    if (!old && trial < 12) {
      await p.evaluate(async () => {
        const ag_vehicles = Array.from({ length: 10000 }, (_, i) => ({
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
        await chrome.storage.local.set({ ag_vehicles });
      });
      row.large = await run(
        hasWorkspace ? "workspace.html#1" : "popup.html?workspace=1#1",
      );
      const cdp = await ctx.newCDPSession(p);
      row.large.heap = (await cdp.send("Runtime.getHeapUsage")).usedSize;
      row.large.elements = await p.locator("*").count();
    }
    appendFileSync(log, JSON.stringify(row) + "\n");
    console.log(trial, cold.frame, warm.frame, row.large?.frame);
  } finally {
    await ctx.close();
    if (
      dirname(profile) === tmpdir() &&
      basename(profile).startsWith("ag-phase2-")
    )
      rmSync(profile, { recursive: true, maxRetries: 5, force: true });
  }
}
