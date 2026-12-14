# Extension architecture

The runtime lives in extension/src/v2. Two Vite HTML inputs share one React shell. The action opens popup.html, a tab uses popup.html?workspace=1 and sidepanel.html shows the local record beside a browser tab. Hash routes keep navigation within the extension. The manifest in extension/public has no worker, script injection or host access.

| Boundary | Code | Responsibility |
|---|---|---|
| Entry | main.tsx, Garage.tsx, Editor.tsx | Navigation, settings, reactive reads, manual records, private JPEG conversion, shortlist and comparison selection |
| Data | store.ts | Zod validation without JIT, read-time migration, duplicate guards, lock, history, alerts and recovery |
| Identity | identity.ts | Extract an unambiguous numeric Avto.net details ID and normalize a new link without making a request |
| Evaluation | intel.ts, Intelligence.tsx | Slovenian signals, questions and completeness, observations, sample statistics and accessible history |
| Buyer tools | Compare, Costs, Inspection, Ownership, toolkit and cost | Independent scenarios, printable differences, checklist, drafts, personal visits and ledger |
| Future adapter | avtonet.ts | Fixture-only parse5 pipeline and outcome classifier. Unreachable from production HTML. No scheduler or transport. |

A form supplies a change to the fresh draft within navigator.locks. The store compares old prices, appends observations, derives alerts, validates the whole result and writes the local keys together. A storage change refreshes all extension contexts. The editor refuses stale replacement. Chrome local storage remains a whole-collection store. Large photo collections and frequent writes can hit quota or latency limits. Measured list costs justified pagination and lazy loading of tools. Moving all legacy records into IndexedDB would introduce a second source of truth and another recovery boundary.

For development see [setup](../../README.md), [data contract](DATA_MIGRATION.md), [tests](TEST_REPORT.md) and [privacy](../../extension/PRIVACY.md).
