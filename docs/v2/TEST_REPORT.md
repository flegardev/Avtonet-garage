# Test report · Phase II · 14 December 2026

Windows 10.0.26300, Ryzen 5 3600, Node 26.13.1, Chrome for Testing 148.0.7778.96, Playwright 1.61.0. Linux CI uses Node 24 and Playwright's Chromium. All local browser runs used disposable profiles, the production ZIP extracted to a directory, and synthetic records. Older source and Store packages stayed outside Git.

| Check | Result and boundary |
|---|---|
| TypeScript, ESLint, Vitest, Vite | 236 tests in nine files passed, including storage, domain, language, UI, manual entry, CSV and 17 provider tests. The [earlier hosted run](https://github.com/flegardev/Avtonet-garage/actions/runs/49369318531) covered 234 tests before two additional storage tests. Check the latest PR run for the final commit. |
| npm audit | Zero reported vulnerabilities during the local check. This is a registry snapshot. |
| scripts/browser.mjs | Offline installation, folders and four records, duplicate guard, price changes, evidence, inspection, costs, expenses, comparison, theme, backup/reset/restore, restart, side notes, stale editor, personal image and malformed-storage recovery passed. |
| scripts/phase2.mjs | Keyboard open, focus and submit, draft after reload, private fields excluded on clone, template reuse, real second Chrome window conflict, three-car CSV-assisted comparison, escaped export, batch priority and undo passed. 125% zoom returned 1.25, forced colors and reduced motion were emulated. Accessibility tree returned 929 nodes with the named add button. Landscape A4 PDF generation returned 54,197 bytes. No claim about spoken output or paper layout follows from these checks. |
| Native contexts | Using chrome.action.openPopup and chrome.runtime.getContexts, headless Chrome on the final ZIP and headed Chrome on the preceding build reported POPUP and SIDE_PANEL. Six popup buttons, aria-busy false and dimensions 380×371 headed, 380×372 headless. Registration was verified separately from page-route interactions. Desktop capture could not reliably isolate the visible panel. |
| Accessibility | [21 saved scans](phase2/screenshots/axe.json) with zero violations under the selected WCAG 2.0 and 2.1 A/AA tags. Document width assertion passed. This does not certify WCAG conformance. |
| Upgrade | [Three three-session rehearsals](DATA_MIGRATION.md) passed for 1.0.4, 1.1.0 and 1.2.0. Signed upgrades were outside this test. |
| Performance | [Raw profiles and repeated measurements](PERFORMANCE_REPORT.md). Separate navigation and large-collection endpoints. |
| Packaging | Archive entry checks, manifest, launcher budget, prohibited provider markers, script references and sidecar checksum. CI compares the extracted candidate's build with an independent rebuild. |

## Repeat from extension

Run npm ci, npm run validate, npm run package and python scripts/verify-package.py. Extract dist/avtonet-garaza-2.0.0.zip to a new directory. With Playwright Chromium installed, pass that directory as the first argument to node scripts/browser.mjs, node scripts/phase2.mjs and node scripts/native.mjs. Set EXTENSION_CHROMIUM to override the executable. Use HEADED=1 only for the native probe in an isolated desktop. For upgrade.mjs supply the previous unpacked path first, then the extracted candidate. Do not load legacy software on a connected marketplace session.

## Unverified

Chrome 116 and other supported browser builds, spoken screen readers, end-to-end keyboard use of every control, OS high contrast outside emulation, paper print quality, real browser power loss, physical quota exhaustion across OS variants, signed Store updates and independent human usability remain open. No live marketplace behavior was tested or shipped. The initial focus test failed before the showModal correction and passed afterward.
