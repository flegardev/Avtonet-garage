/** Run from extension with node scripts/upgrade.mjs PATH_TO_UNPACKED_1.X [PATH_TO_2.0.0] */
import { chromium, expect } from "@playwright/test";
import { basename, join, resolve, dirname } from "node:path";
import { tmpdir } from "node:os";
import { readFileSync, cpSync, mkdtempSync, renameSync, rmSync } from "node:fs";
import assert from "node:assert/strict";

if (!process.argv[2]) throw Error("Provide an unpacked 1.x package.");
const sandbox = mkdtempSync(join(tmpdir(), "ag-upgrade-"));
const location = join(sandbox, "extension");
const profile = join(sandbox, "profile");
const executablePath = process.env.EXTENSION_CHROMIUM;
const synthetic = {
  ag_vehicles: [
    {
      id: "avto_1",
      title: "Preizkus nadgradnje",
      savedAt: 1780000000000,
      folderId: "favourites",
      url: "https://www.avto.net/Ads/details.asp?id=1",
      specs: { year: "2020", rawPairs: [{ label: "Letnik", value: "2020" }] },
      priceHistory: [
        { price: 20300, ts: 1780000000000 },
        { price: 20000, ts: 1780000100000 },
      ],
      status: "price_change",
      priceNum: 20000,
      price: "20.000 €",
      images: [],
      buyerNotes: "Prvotna beležka",
      buyerChecklist: [1, 3],
    },
  ],
  ag_folders: [{ id: "mine", name: "Ogledi", locked: false, color: "#abcdef" }],
  ag_settings: { checkIntervalMinutes: 42, notificationsEnabled: false },
  ag_ownership: {
    avto_1: {
      expenses: [{ note: "Preizkus", amount: 123.45, date: "2026-03-20" }],
      nextService: "2027-01-02",
    },
  },
  ag_notifications: [
    {
      id: "n1",
      type: "price_change",
      vehicleId: "avto_1",
      message: "Preizkus",
      read: true,
      createdAt: 1780000100000,
    },
  ],
};
const edited = "Urejeno v različici 2.0";
let initialId;
async function session(version, action) {
  const ctx = await chromium.launchPersistentContext(profile, {
    channel: executablePath ? undefined : "chromium",
    executablePath,
    headless: true,
    offline: true,
    args: [
      "--disable-extensions-except=" + location,
      "--load-extension=" + location,
    ],
  });
  try {
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto("chrome://extensions");
    const id = await page.locator("extensions-item").first().getAttribute("id");
    initialId ??= id;
    assert.equal(id, initialId);
    await page.goto(
      "chrome-extension://" +
        id +
        (version === "2.0.0"
          ? "/workspace.html#1"
          : "/popup.html?workspace=1#1"),
    );
    assert.equal(
      await page.evaluate(() => chrome.runtime.getManifest().version),
      version,
    );
    await action(page);
    assert.deepEqual(errors, []);
    console.log("PASS", ctx.browser()?.version(), version, action.name);
  } finally {
    await ctx.close();
  }
}
async function check(page) {
  await expect(page.locator(".vehicle")).toHaveCount(1);
  const data = await page.evaluate(() => chrome.storage.local.get(null));
  assert.equal(data.ag_schema, 2);
  const v = data.ag_vehicles[0],
    old = synthetic.ag_vehicles[0];
  assert.equal(v.buyerNotes, edited);
  assert.equal(v.availability, "active");
  assert.equal(v.favorite, true);
  assert.equal(v.folderId, old.folderId);
  assert.equal(v.savedAt, old.savedAt);
  assert.deepEqual(v.legacySpecPairs, old.specs.rawPairs);
  assert.deepEqual(v.priceHistory, old.priceHistory);
  assert.deepEqual(v.buyerChecklist, old.buyerChecklist);
  assert.deepEqual(data.ag_ownership, synthetic.ag_ownership);
  assert.deepEqual(data.ag_notifications, synthetic.ag_notifications);
  assert.deepEqual(
    data.ag_folders.find((f) => f.id === "mine"),
    synthetic.ag_folders[0],
  );
  assert.equal(data.ag_settings.checkIntervalMinutes, 42);
  assert.equal(data.ag_settings.notificationsEnabled, false);
}
try {
  cpSync(resolve(process.argv[2]), location, {
    recursive: true,
    filter: (f) => basename(f) !== "_metadata",
  });
  const version = JSON.parse(
    readFileSync(join(location, "manifest.json"), "utf8"),
  ).version;
  assert.ok(["1.0.4", "1.1.0", "1.2.0"].includes(version));
  await session(version, async function seed(page) {
    await page.evaluate((data) => chrome.storage.local.set(data), synthetic);
    await page.reload();
    await expect(
      page.getByText(synthetic.ag_vehicles[0].title, { exact: true }).first(),
    ).toBeVisible();
  });
  renameSync(location, join(sandbox, "old"));
  cpSync(resolve(process.argv[3] || "dist"), location, {
    recursive: true,
    filter: (f) => !f.endsWith(".zip") && !f.endsWith(".sha256"),
  });
  await session("2.0.0", async function migrate(page) {
    await page
      .getByRole("button", {
        name: "Uredi " + synthetic.ag_vehicles[0].title,
        exact: true,
      })
      .click();
    const notes = page.locator('textarea[name="buyerNotes"]');
    await expect(notes).toHaveValue(synthetic.ag_vehicles[0].buyerNotes);
    await notes.fill(edited);
    await page.getByRole("button", { name: "Shrani vozilo" }).click();
    await expect(notes).toBeHidden();
    await check(page);
  });
  await session("2.0.0", check);
} finally {
  if (
    dirname(resolve(sandbox)) === resolve(tmpdir()) &&
    basename(sandbox).startsWith("ag-upgrade-")
  )
    rmSync(sandbox, { recursive: true, force: true, maxRetries: 5 });
}
