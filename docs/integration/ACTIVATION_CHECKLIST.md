# Activation gates

Status on 14 December 2026 · **blocked**. No runtime switch exists. Each unchecked item needs dated evidence and a responsible reviewer in a separate change request.

- [x] Record current restrictions and inspect the published release.
- [x] Model consent, normalization, saved state, quotas, decisions and deletion using synthetic data only.
- [ ] Product and legal reviewers verify a signed, unexpired, capability-specific agreement against [authorization requirements](AUTHORIZATION_REQUIREMENTS.md), latest terms and third-party rights.
- [ ] Operator supplies a documented API or equivalent approved method, sandbox, explicit test scope, known-good fixtures and revocation procedure.
- [ ] Security reviewers approve authentication with no embedded secrets, strict origin and identity validation, data minimization, selective grants and expiry. Prove a wrong or expired scope cannot request or persist anything.
- [ ] Engineers implement only approved capabilities in a separate reviewed build. Keep controls optional and permission prompts contextual. Verify a disabled setting or missed consent produces zero partner activity.
- [ ] QA verifies permitted layouts, private and dealer variants, redirects, stale navigation, unknown states, changed markup, removal semantics, localization, user edits during refresh, browser restart and update. Reconcile duplicates without losing buyer annotations.
- [ ] Exercise aggregate and per-item budgets, outage, 429 and Retry-After, immediate stop on denial, stale timestamps, concurrent browser contexts and recovery after downtime. Require operator approval of actual measured load.
- [ ] Demonstrate watch cancellation, revocation, per-record purge, expiry after offline time, backup restrictions, notification cleanup and preservation of independent notes.
- [ ] Review accessibility, public disclosures, privacy URL, store permissions, trademarks, migration notices, support, staged rollback and emergency shutdown with an assigned owner.
- [ ] Obtain explicit human approval for each pilot, release, merge and submission. A completed checklist does not initiate any of them.

A failed gate leaves connected behavior absent. On withdrawal, halt partner requests, cancel queued work, invalidate approved credentials, purge licensed fields under the agreement and retain only independently permitted user records.
