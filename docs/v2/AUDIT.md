# AvtoNetGaraža engineering audit

Reviewed 14 December 2026 against [79e0275](https://github.com/flegardev/Avtonet-garage/tree/79e0275). The [Store item](https://chromewebstore.google.com/detail/fgpcanlkfjelbccblfpgmobgfmahpiia) showed 1.2.0, updated 23 October 2026, offered by FlegarTech. Google’s update endpoint returned a CRX whose background, content and popup JS matched the clean baseline build byte for byte. The repository's uncertainty about publication is resolved for 1.2.0. Preserve the existing publisher and ID. FlegarDev is the product development brand.

## History and evidence

PR #1 provided source for 1.0.4. PRs #2–5 addressed monitor retries, tooling, source recovery and estimate labeling. PR #6 introduced the full tab, buyer tools and merge recovery. PR #7 documented release uncertainty. The open draft #8 overlaps root tooling and documentation. Reconcile it before merging. The issue and release lists returned no entries at review. Historical tags v1.1.0-rc.1 and rc.2 exist. See [migration trials](DATA_MIGRATION.md).

The original suites passed 8 root and 28 extension tests. Webpack warned about the 255 KiB popup entry. The root install reported 13 audit findings including a critical one and the extension reported six below high severity. The projects had different lockfiles and execution paths. Root src/services/valuationEngine.ts set depreciation assumptions and defaulted to 2026. Its components and hooks were absent from the shipped Webpack entry points. The active 2.0 tree replaces both paths with one strict TS project and one lockfile. Old implementations and suites remain retrievable at the baseline commit.

## Findings and disposition

| Original area | Reproduced or observed behavior | Candidate treatment |
|---|---|---|
| content/smartAdvisor.js | A score starting at 50 used context-free signals. A €25,000 base multiplied by 0.85 to the power of age produced a verdict without a sample. | Removed verdict and risk rating. Equal-weight completeness, claim snippets, conflicts, questions and personal evidence have separate labels. |
| utils/priceMonitor.js | A synthetic network exception, unchanged €10,000 and €9,990 returned the same changed flag. A threshold above €50 suppressed observations. | Distinct offline response classes. No runtime network path. Local observations retain sub-threshold changes. |
| background/service-worker.js | Last check updated for a cycle even on failed lookups. The early return skipped success metadata. Price events became status and replaced history from an earlier snapshot. | No alarms, messages or worker. Separate attempted and verified times in the response contract. Active availability and buying stage stay independent. |
| content/vehicleParser.js | Document fallbacks differed from the worker's first price-like text. Financing and monthly amounts could be mistaken for cash. | One offline parse5 traversal accepts inert HTML or a document. Tests exercise ambiguity, duplicate headings, localized numbers and removal indicators. No approved live fixtures. |
| content/index.js and saveButton.js | A body-wide observer debounced every mutation by 600 ms. URL checks could miss same-URL replacements. Injected markup used HTML strings. | Removed all page execution, including the save control and the observer. No residual lifecycle or style conflict in this build. A future adapter requires fresh authorization and navigation tests. |
| utils/storage.js | Some notification mutations bypassed locks. Backup export read separate snapshots. Merge omitted settings and notifications, truncated history at 100 and could silently filter expenses. | Read one snapshot, validate stored and incoming records, use locked draft updates, preserve legacy fields and reject invalid recovery. Verify edited drafts against current records. |
| React popup, Dashboard, VehicleCard and Comparison | All results rendered at once. Price changes faded an otherwise active card. Comparison lacked cost assumptions and inspection evidence. | Page by 24, retain six recent items, show independent status, differences and ownership scenarios. |
| Manifest and privacy | Host grants, alarms, notifications, remote image requests and seller details extended beyond an offline planner. | Keep only storage and sidePanel. Retain old details privately for recovery. No remote gallery, scraping, direct save or native alerts. Review new public disclosures before any release. |

The [baseline probe](baseline.test.js.txt) ran once as extension/tests/baseline.test.js with Vitest at the baseline. It tests the price verdict and ambiguous changed flag. Other old-path findings above are source observations unless covered by [performance measurements](PERFORMANCE_REPORT.md). The new suites test the replacement behavior. A small fixture set cannot establish live compatibility.

Read the [access decision](MARKETPLACE_ANALYSIS.md), [competitor review](COMPETITOR_ANALYSIS.md), [security review](SECURITY_REVIEW.md) and [release gates](RELEASE_REPORT.md).
