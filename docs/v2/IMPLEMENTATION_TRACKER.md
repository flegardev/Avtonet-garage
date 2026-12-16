# 2.0 implementation tracker

Branch flagship/avtonet-garage-2.0 • baseline 79e0275

| Track | Owner | Contract / status |
|---|---|---|
| Marketplace & advisor | intelligence | intel.ts and Intelligence.tsx, synthetic inputs only |
| Storage & security | data | store.ts, validated locked Garage draft, owns history and alerts |
| Costs, comparison, inspection, ownership | cost | typed vehicle views, no remote access |
| UX, integration, QA, CI, release | lead | Vite MV3, Slovenian React, Playwright, reports and draft PR |

Baseline passed 8 root and 28 extension tests. Store 1.2.0 scripts match local build. No marketplace execution allowed in this candidate. See final reports for acceptance evidence.

## Review handoff · 14 December 2026

All four workstreams integrated. Strict type checking, lint, 94 automated tests, 21 browser captures, three same-path migration rehearsals and two identical local packages passed. The [first hosted run](https://github.com/flegardev/Avtonet-garage/actions/runs/49306590060) passed installation, audit, validation, Chromium journeys, package comparison and artifact upload. Read the latest checks on [draft #9](https://github.com/flegardev/Avtonet-garage/pull/9) before any decision.

Pending human gates are listed in [release report](RELEASE_REPORT.md). Marketplace execution stays disabled. No merge, submission or release.

## Phase II · bcd2716 baseline

| Owner | Scope | Evidence |
|---|---|---|
| Lead | 164-path inventory, launcher profiling, manual workflows, workspace, browser QA, CI, packaging and PR | INDEPENDENT_AUDIT, PERFORMANCE_REPORT, TEST_REPORT, VISUAL_QA_REPORT |
| Storage | Storage threat model, transaction safety, CSV and migrations | SECURITY_REVIEW, DATA_MIGRATION |
| Domain | Advisor, financial reference tests, contextual decision support | DOMAIN_REVIEW |
| Integration | Synthetic contracts, published product review, partnership materials | docs/integration, docs/partnership, PUBLISHED_REVIEW |

Boundary agreed before development. No website access by the candidate, no sent proposals and no change to the Store item. Preserve old package for direct comparison.

## Phase II handoff

The four parallel scopes are integrated. See [audit](INDEPENDENT_AUDIT.md), [profile](PERFORMANCE_REPORT.md), [tests](TEST_REPORT.md), [authorization](../integration/ACTIVATION_CHECKLIST.md) and [draft proposal](../partnership/README.md). Publication remains on hold per [release report](RELEASE_REPORT.md).
