# Test report · 14 December 2026

Windows, Node 26.13.1, Chrome for Testing 148.0.7778.96 via the EXTENSION_CHROMIUM override, Playwright 1.61.0. The browser scripts run from extension with isolated profiles. Inputs are synthetic. Old Store packages and personal profiles are excluded from Git.

| Check | Local result |
|---|---|
| npm run validate | Passed strict type checking, ESLint, 94 Vitest cases in five files and Vite production build |
| npm audit | Zero reported vulnerabilities at test time |
| Unit and DOM | Slovenian formatting, missing and malformed data, cash and financing, negation, conflicts, sample statistics, inspection, cost arithmetic, malicious backup rejection, serialized writes and alert thresholds |
| npm run test:extension | Passed offline install, empty view, keyboard focus, four saves, duplicate URL rejection, editing, favorites and archive filters, archive and return, folders, favorite shortcut, comparison, print visibility, price changes, evidence, inspection, financed ownership scenario, purchase and expense, settings, export, typed reset, import and restart |
| Browser failure paths | An older edit could not overwrite a side-panel note. Corrupt local storage opened the recovery screen. The panel open call returned without a surfaced error. The panel document and popup were also opened in tabs for assertions. |
| Accessibility | No reported violations in 21 axe scans using wcag2a, wcag2aa, wcag21a and wcag21aa. No measured document overflow above one pixel in those views. See [scan results](screenshots/axe.json). |
| Migration | All three source versions passed old UI → same-path upgrade → edit → restart assertions. See [data migration](DATA_MIGRATION.md). |
| Packaging | The independent Python verifier accepted both local ZIPs, checked permissions, asset references, CRC, bytes and SHA-256. Two builds produced the same digest. |

## Repeat locally

Install dependencies and Chrome for Testing as in the [README](../../README.md). Run npm run validate, npm run test:extension, npm run package and python scripts/verify-package.py. The browser suite writes screenshots to extension/output/qa unless QA_DIR specifies another path. The historical and extra benchmarks require separately built trusted old packages.

For baseline reproduction place [the probe](baseline.test.js.txt) in the 79e0275 checkout under extension/tests/baseline.test.js and run npx vitest run tests/baseline.test.js with the old dependencies. The price probe used no actual marketplace traffic.

## Interpretation

The final suite resolved an integration mismatch where a comparison fixture supplied a prototype key that the storage boundary now rejects. The invalid case has its own rejection assertion. Browser automation also caught a favorites shortcut showing unfiltered records. Regression coverage now checks the count and returns to a full list.

Actual Store signing, near-quota profiles, manual assistive technology use, native toolbar sizing, native panel docking, printed pagination, third-party claims and live markup remain outside this evidence. No assertion certifies legal, security or accessibility compliance. Check the latest [draft PR](https://github.com/flegardev/Avtonet-garage/pull/9) for hosted CI.

