import { chromium } from "@playwright/test";
import { resolve, join } from "node:path";
import { tmpdir } from "node:os";
import { mkdtempSync } from "node:fs";
const dir = resolve(process.argv[2] || "dist");
const context = await chromium.launchPersistentContext(
  mkdtempSync(join(tmpdir(), "ag-surfaces-")),
  {
    headless: !process.env.HEADED,
    channel: "chromium",
    offline: true,
    executablePath: process.env.EXTENSION_CHROMIUM,
    args: [
      "--disable-extensions-except=" + dir,
      "--load-extension=" + dir,
      "--window-size=1280,900",
    ],
  },
);
try {
  const p = await context.newPage();
  await p.goto("chrome://extensions");
  const id = await p.locator("extensions-item").first().getAttribute("id");
  await p.goto("chrome-extension://" + id + "/workspace.html");
  await p.bringToFront();
  await p.waitForSelector("nav");
  const contexts = () =>
    p.evaluate(async () =>
      (await chrome.runtime.getContexts({})).map((x) => x.contextType),
    );
  console.log("browser", context.browser()?.version());
  const opened = await p.evaluate(async () => {
    try {
      await chrome.action.openPopup();
      return true;
    } catch (e) {
      return String(e);
    }
  });
  await p.waitForTimeout(600);
  console.log("popup", opened, await contexts());
  const view = await p.evaluate(() => {
    const w = chrome.extension.getViews({ type: "popup" })[0];
    return w
      ? {
          width: w.innerWidth,
          height: w.innerHeight,
          ready: w.document.querySelector("main")?.getAttribute("aria-busy"),
          buttons: w.document.querySelectorAll("button").length,
        }
      : null;
  });
  console.log("view", view);
  await p.evaluate(() =>
    chrome.extension.getViews({ type: "popup" })[0]?.close(),
  );
  await p.waitForTimeout(250);
  await p.evaluate(async () =>
    chrome.sidePanel.open({ windowId: (await chrome.windows.getCurrent()).id }),
  );
  await p.waitForTimeout(750);
  console.log("panel", await contexts());
  if (process.env.HEADED) await p.waitForTimeout(60000);
} finally {
  await context.close();
}
