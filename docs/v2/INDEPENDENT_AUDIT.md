# Independent engineering audit · 14 December 2026

**Scope.** The [164-path inventory](phase2/INVENTORY.md) freezes 79e0275…bcd2716, before Phase II. It includes 81 additions, 20 modifications, four byte-identical icon moves and 59 removals. Each path was inspected programmatically from Git, including decoding text, parsing JSON, verifying images and locating selected execution, storage, navigation and marketplace markers. The removed root tsconfig uses non-strict JSON. Follow-up review concentrated on behavior and boundaries below. This is an internal second pass with parallel engineering roles. No independent external assessor or line-by-line human signoff is represented.

## Findings

High indicates potential loss of personal records, significant misstatement or uncontrolled marketplace exposure. Medium indicates misleading decisions, blocked workflows or a repeatable performance issue. Low indicates friction with a workaround. No confirmed critical defect remains in the reviewed candidate.

| Severity | Finding and evidence | Disposition |
|---|---|---|
| High | Published 1.2.0 injects controls, inspects content and schedules requests. The current notice requires a publisher decision. | Open for installed users. See [published review](PUBLISHED_REVIEW.md). Removed from candidate. |
| High | A stale reset or vehicle deletion could erase another window's changes including recent expenses. Treating absent domains as defaults could compound an interrupted restore. | Revision check, original ownership snapshot and complete revisioned batches. Store fault tests and two-window conflict journey. Older unversioned partial data cannot always be identified. |
| High | A stale vehicle form or inspection could overwrite a later save. Keying quick notes on their content discarded local text during refresh. | Compare edited fields against the open snapshot, retain typed text on conflicts. Store, UI and packaged journey checks cover distinct cases. |
| High | Old recovery and import handling needed stricter treatment of partial settings, nested keys and image payloads. | Preserve settings on partial merge, bound structure and validate thumbnail markers. Store tests cover malformed examples. This does not certify arbitrary images. |
| Medium | Cold action imported the React workspace, validation and tools before the first useful view. Large writes triggered redundant reads. | Standalone launcher, small projection, revision-aware refresh and split tool chunks. See [timings](PERFORMANCE_REPORT.md). |
| Medium | Historical ordering, duplicates, zero prices and cent differences could yield inconsistent comparisons. | Shared ordered observations, anomaly warnings, linked-listing deduplication and cent arithmetic. See domain tests. |
| Medium | Ambiguous damage statements, warranty limitations, service records and historical mileage could be interpreted too strongly. | Separate evidence, uncertainty and questions. Slovenian fixtures include negative and contradictory forms. |
| Medium | Unrepresentable amounts, missing input and repayment horizon distinctions could mislead a buyer. | Reject invalid cases, expose outstanding balance, costs and cash separately. [Independent references](DOMAIN_REVIEW.md). |
| Medium | Earlier automation exercised build output and page routes without proving archive contents or real browser surfaces. | CI extracts and exercises the ZIP. Native contexts checked separately on Windows. |
| Medium | Added CSV export could be interpreted as spreadsheet commands. | Preventive guard for whitespace, control characters, formula prefixes and escaped apostrophes. Tested round trip and real download. |
| Medium | A delayed refresh made the previous list visible at the old benchmark endpoint in all five intermediate trials. | Removed the delay, checked the expected newest title and validated change payloads against current revisions. Two store regressions cover duplicate reads and overtaken writes. |
| Low | Keyboard creation initially focused a preceding dialog control. Escape could discard an edited form. | Failed focus assertion reproduced in Chrome. Focus after showModal, dirty-close confirmation, shortcut labels and explicit session drafts. |
| Low | Narrow navigation made the selected tool difficult to locate. Re-entering common specifications was repetitive. | Selected edge indicator, forced colors, local suggestions, cloning and reusable templates. Wide comparison still scrolls internally. |

## Architecture and removals

- Compared the retired root valuation library, Webpack entry points, injected button, worker, parser and demo API with the packaged Vite graph. Keep the unsupported valuation and monitoring paths out. Legacy extraction fixtures remain test inputs. Restrict changes to the new TypeScript tree. The runtime has four direct dependencies. A separate React launcher, speculative cache of every record or another UI framework would increase startup or synchronization costs.
- The lock serializes cooperating contexts. It cannot provide crash recovery at the browser database layer. The launcher projection is derived and cannot authorize a write. Navigation uses extension-owned URLs. Manual links have a stricter identity contract than preserved historic metadata.
- Event listeners are removed on workspace cleanup. Large renders remain paginated. Point-in-time heap samples cannot exclude a long-session leak. Repeat soak and near-quota tests before general distribution. The monolithic settings and routing component remains a maintenance risk. Refactor with journey coverage if it grows.
- Reviewed the archive allowlist, icon moves, permission surface, dependency lock, CI rebuild, documentation and visual evidence. Historical reports describe their own build. Only the current release report and package sidecar should guide a decision.

## PR #8

[Overlapping draft](https://github.com/flegardev/Avtonet-garage/pull/8) changes seven paths on origin/codex/flegardev-modernization. Its root dependency changes and src/types/vehicle.ts target the removed library. README and security text need reconciliation with local-only behavior. Bug-report redaction and a pull-request checklist remain useful. Verify any security contact before adopting it. Treat #8 as partially superseded and manually port useful guidance if desired. Neither branch was merged and #8 was left open.
