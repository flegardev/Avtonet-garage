# Data migration and recovery

## Before updating

1. Preserve the existing Chrome Web Store item fgpcanlkfjelbccblfpgmobgfmahpiia. An unpacked directory receives its own identity and storage. Never uninstall the original to test an update.
2. In the previous version export the complete JSON backup. Keep it private, encrypted outside the extension and unmodified. Record the counts of vehicles, folders, expenses and notifications. Keep a second copy before attempting recovery.
3. For testing use a disposable profile with synthetic data. Do not copy real profile data to a test fixture or repository. Close other garage windows during a recovery.

## Migration contract

Version 2 reads all five established keys in one call. A read validates and converts in memory without persisting. The first successful edit writes the validated state and ag_schema = 2 as one batch under the ag-storage-write Web Lock. Unknown future schemas or malformed records stop normal updates rather than silently replacing records. There is no automatic backup before an edit.

| Key | Conversion and handling |
| --- | --- |
| ag_vehicles | Retains IDs, saved dates, raw listing details, notes and buyerChecklist indices. Moves specs.rawPairs to legacySpecPairs. The favourites folder initializes the independent favorite flag. Legacy price_change becomes active availability while status remains historical. LastChecked never establishes lastVerified. |
| ag_folders | Keeps custom folders. Adds missing all and favourites defaults. |
| ag_settings | Retains legacy options. Old check intervals are inactive. |
| ag_notifications | Keeps history and read flags. New price alerts are local entries. |
| ag_ownership | Retains dated expense entries, including records without a category, and nextService. Existing ownership keys win during merges. |

Price observations retain their original price and ts values. When no history exists, a numeric saved price with a known save date seeds the series. A 1.x history that already lost earlier prices remains incomplete. Neither skipped changes nor a missing original price can be reconstructed reliably. New prices are appended independent of alert thresholds. A repeated unchanged price adds no event.

## Restore and rollback

- Use Nastavitve → Uvozi JSON for complete version 1 or 2 backups up to 12 MiB and 10,000 vehicles. The ownership-only export is a report. It cannot restore a garage.
- Imports add absent records and preserve existing IDs. They restore settings and default folder metadata in an otherwise empty garage with only the default folders. A conflicting URL under another ID can reject the import. Keep the original file and reconcile conflicting entries in a separate copy. Review restored preferences, especially local view tracking.
- Check counts, notes, prices, folder assignments, alerts and service dates after restoring. A small input file can expand after normalization. Storage quota failure requires freeing space or reducing optional photos in a copy. Do not reset the only copy of a garage.
- If opening fails, use Prenesi kopijo. An unreadable schema yields a recovery envelope with recovery=true and raw keys, intended for offline repair. Preserve it unchanged. It is deliberately rejected by normal import. Test repaired versioned JSON in a clean disposable profile first.
- If a release must be rolled back, stop rollout, retain both exports, and ship a corrected build with a higher version on the same item. Do not point a 1.x build at migrated storage. For a laboratory rollback, restore the pre-update profile snapshot in isolation. The 1.2 importer omits some domains and cannot consume version 2. There is no guaranteed in-place downgrade.

## Verification · 14 December 2026

On Windows, headless Chromium 148.0.7778.96 passed all three sessions of scripts/upgrade.mjs. The source was the extracted Store 1.2.0 CRX, SHA-256 671193807a2246eabc1386b12e1f05cf45accaa8434495fa005c2bc681b66a85. The test excluded _metadata, loaded the old package offline and seeded synthetic data through real Chrome storage. It checked the old UI, closed Chromium, replaced the unpacked extension at the same path with a 2.0.0 development build, verified the unchanged test ID and edited the original note through the new UI. Both immediately and after a second browser restart it verified the note, checklist, favorite, custom folder, raw pairs, timestamp, price history, availability, expense, reminder, settings, notification history and schema version.

Run from extension after npm ci and npm run build with Playwright Chromium installed. Supply a trusted unpacked 1.2.0 directory. Optionally set EXTENSION_CHROMIUM to the test executable.

    node scripts/upgrade.mjs /path/to/unpacked-1.2.0 dist
    npx vitest run tests/store.test.ts

This is an unpacked-path upgrade rehearsal using one synthetic vehicle. It does not exercise Chrome Web Store signing, real personal data, profiles at quota, or every historical release. The v1.1.0-rc.2 source informed the fixture shape. Older Store binaries were not tested by this script.

### Additional historical trials

The same upgrade script passed the full three-session sequence on local source builds of 1.0.4 (PR #1 head dce47bd) and 1.1.0 (tag v1.1.0-rc.2). These were built with the recovered 1.2.0 Webpack toolchain. The fixture deliberately included all five domains, including fields that the earlier UI did not create. These trials verify storage retention across the version transition. They are not binary comparisons to older Store releases.

## Phase II confirmation

All three source versions passed again against the extracted Phase II ZIP. Nine sessions included seeding, an edit after replacement, then a cold reopen. All checks used isolated offline profiles. The old records are never migrated merely by opening the popup.

Each successful write now includes a fresh ag_revision and a derived ag_launcher in the same batch. A revisioned batch missing any original domain or a supported schema blocks normal work. Revisionless historic profiles still permit absent domains. Earlier partial writes cannot always be distinguished from historic defaults. Corrupt state exports a recovery envelope with the readable original domain keys instead of an empty garage. Keep it private and repair a separate copy before normal import. The derived summary and transient draft are excluded from normal backups.

A reset checks the displayed revision. Vehicle deletion checks the original ownership snapshot. Bulk edits check the target fields, and a conflicting save leaves the editor open for copying. The workspace validates the change event collection against freshly read metadata. A revision mismatch triggers a full read. Writes always reload the full state under the lock. JSON restore into existing records keeps local duplicates and merges missing entries. CSV is a bounded flat import. Review the added/skipped report. A session draft survives reload in its tab only and is cleared by reset or session end.

Regression coverage includes a rejected storage batch, partial revision, stale reset, duplicate tracking parameters, partial settings restore, preserved historical observations after clearing a price, exact cent thresholds, malformed thumbnail, a valid canvas image and 10,000 rows plus overflow. These fault simulations do not establish atomicity after power loss. Never retry by silently clearing existing data.
