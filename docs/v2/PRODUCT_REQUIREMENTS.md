# Product acceptance criteria

A Slovenian buyer should be able to evaluate a shortlist without an account or connection. The product starts with independently supplied details. The seller, platform and extension do not verify each other's claims.

| Journey | Acceptance evidence | Boundary |
|---|---|---|
| Capture | Save a title alone, an optional Avto.net link, specs, notes, tags, own photo and prices. Reject repeat listing identity. | Unlinked records get separate UUIDs. Matching titles can describe different vehicles. |
| Organize | Search, switch layouts, favorite, filter, rate, archive, assign folders and progress through eight buying stages. | Recent views require consent in settings and refer only to this extension. |
| Evaluate | Review seller language, supporting details and unanswered questions. Record prices independently of alerts. Select up to four vehicles for comparison. | Three other chosen asking prices are required for sample statistics. No inferred sale value or model-specific diagnosis. |
| Prepare | Estimate annual costs and financing, record an inspection and repairs, copy a seller draft. | Editable scenarios exclude fees, no outbound messaging. |
| Own | Mark a purchase, record actual expenses and odometer, maintain dated schedules, export a ledger. | Reminders appear within the app. No external service or cloud sync. |
| Recover | Export, reset only after explicit confirmation, merge valid backups, retain existing records and reject malformed input. | Keep an independent pre-update backup. Local quota applies. |

The [browser journeys](../../extension/scripts/browser.mjs) and [test report](TEST_REPORT.md) identify exercised paths. A connected product requires a new access decision. English localization is deferred to avoid mixed-language controls.
