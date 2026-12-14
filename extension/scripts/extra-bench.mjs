// Run from extension with the old dist as argument. All inputs are synthetic.
import { chromium } from "@playwright/test";
import { readFileSync, mkdtempSync } from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
const dir = resolve("dist");
const ctx = await chromium.launchPersistentContext(
  mkdtempSync(join(tmpdir(), "ag-extra-")),
  {
    channel: "chromium",
    executablePath: process.env.EXTENSION_CHROMIUM,
    headless: true,
    offline: true,
    args: ["--load-extension=" + dir, "--disable-extensions-except=" + dir],
  },
);
try {
  const p = await ctx.newPage();
  const old = readFileSync(join(process.argv[2], "content.js"), "utf8");
  const content = await p.evaluate(async (script) => {
    let callbacks = 0,
      ms = 0;
    const Native = MutationObserver;
    window.MutationObserver = class extends Native {
      constructor(cb) {
        super((...args) => {
          callbacks++;
          const start = performance.now();
          cb(...args);
          ms += performance.now() - start;
        });
      }
    };
    const begin = performance.now();
    (0, eval)(script);
    const startup = performance.now() - begin;
    for (let i = 0; i < 100; i++) {
      document.body.appendChild(document.createElement("span"));
      await Promise.resolve();
    }
    await new Promise((resolve) => setTimeout(resolve, 750));
    return { startup, callbacks, ms };
  }, old);
  console.log(JSON.stringify({ content }));
  await p.goto("chrome://extensions");
  const id = await p.locator("extensions-item").first().getAttribute("id");
  await p.goto("chrome-extension://" + id + "/popup.html?workspace=1#9");
  p.on("dialog", (d) => d.accept());
  p.setDefaultTimeout(45000);
  for (const n of [10, 100, 1000, 10000]) {
    const bytes = Buffer.from(
      JSON.stringify({
        version: 2,
        vehicles: Array.from({ length: n }, (_, i) => ({
          id: "car" + i,
          title: "Test " + i,
          priceNum: i + 1000,
          savedAt: 1700000000000 + i,
        })),
      }),
    );
    await p.evaluate(() => chrome.storage.local.clear());
    const start = performance.now();
    await p
      .locator("[type=file]")
      .setInputFiles({
        name: "fixture.json",
        mimeType: "application/json",
        buffer: bytes,
      });
    await p
      .getByText("Uvoz končan. Vozila v garaži · " + n, { exact: true })
      .waitFor();
    const loaded = performance.now();
    const dl = p.waitForEvent("download");
    await p.getByText("Izvozi JSON").click();
    const file = await (await dl).path();
    const saved = performance.now();
    if (JSON.parse(readFileSync(file)).vehicles.length !== n)
      throw Error("count");
    console.log(
      JSON.stringify({
        n,
        bytes: bytes.length,
        importMs: loaded - start,
        exportMs: saved - loaded,
      }),
    );
  }
} finally {
  await ctx.close();
}
