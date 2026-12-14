# Published 1.x review

**14 December 2026 · High priority.** The installed 1.2.0 path can inspect a listing before a user clicks Save and revisit saved URLs on a schedule. The [operator's notice](https://www.avto.net/AvtonetPravnoObvestilo.pdf) effective 1 December restricts these uses. The evidence supplied contains no written authorization. Escalate to the publisher for a decision on exposure now. A draft pull request cannot change installed copies. This is a technical risk assessment without a determination of liability or Chrome policy compliance.

## What was verified

The [Chrome Web Store listing](https://chromewebstore.google.com/detail/fgpcanlkfjelbccblfpgmobgfmahpiia) displayed 1.2.0, updated 23 October 2026, offered by FlegarTech. It describes direct saving, a local shortlist, comparison and backups, and qualifies automatic checks. It lists website content in Privacy and links to [the main-branch privacy policy](https://github.com/flegardev/Avtonet-garage/blob/main/extension/PRIVACY.md). The listing predates the notice reviewed here. No conclusions are drawn about earlier terms, actual usage, user counts or operator enforcement.

The downloaded update artifact was inspected offline. CRX SHA-256 was `671193807a2246eabc1386b12e1f05cf45accaa8434495fa005c2bc681b66a85`. Comparison with a local [79e0275 build](https://github.com/flegardev/Avtonet-garage/tree/79e0275/extension) confirmed exact matches for all three executable bundles, both CSS files and popup HTML. The Store manifest includes an update URL. Matching executable bytes support a source review. Hashing alone does not authenticate a signature.

| File | SHA-256 of extracted 1.2.0 |
|---|---|
| background.js | cb1fb87f47412b0b41528ded727c3936ed19fe7fc64b64d6ecfe675f1c798277 |
| content.js | 7b521608d0db585a04161727473f1a893b9a76147a5a6a545b14c166b0c53c94 |
| popup.js | 81abde0a3d3c56431efe800370afda5b28c65b14782390d67fe6b0918a47c8d5 |

Earlier local source builds from PR #1 (1.0.4) and v1.1.0-rc.2 (1.1.0) likewise declare storage, alarms, notifications, a module worker and content JS/CSS over `*://*.avto.net/*`. These are historical source comparisons, with no claim that both were distributed binaries. See [migration trials](DATA_MIGRATION.md). We made no extension requests to the marketplace or its sellers during this review.

## Findings by severity

Severity reflects release urgency. Critical blocks continuation of a behavior absent authorization. High warrants prompt action because the behavior is already shipped. Medium addresses user understanding and recovery.

| Severity | Evidence in the matching source | Exposure and mitigation |
|---|---|---|
| Critical | [Content entry](https://github.com/flegardev/Avtonet-garage/blob/79e0275/extension/src/content/index.js) runs at document idle, observes body changes and inserts controls. [Advisor injection](https://github.com/flegardev/Avtonet-garage/blob/79e0275/extension/src/content/saveButton.js) calls the collector independently of the save click. | Broad HTTP(S) subdomain access. Detail detection reads title, pricing, images, seller details including phone, specs, equipment and description. Reading precedes any explicit decision to store. The operator's §§5.2–5.3 restrict programmatic access. Remove host grants, scripts and automatic analysis. |
| Critical | [Worker](https://github.com/flegardev/Avtonet-garage/blob/79e0275/extension/src/background/service-worker.js) schedules on installation and startup. Default 60 minutes, normalized interval 1–1,440 minutes. Manual force-check also exists. Batches of three use a three-second gap. [Monitor](https://github.com/flegardev/Avtonet-garage/blob/79e0275/extension/src/utils/priceMonitor.js) requests saved HTTP(S) Avto.net URLs without credentials, bypassing cache with a 15-second timeout. | An active record may trigger recurring requests without a per-vehicle opt-in. Muting notifications leaves checks active. A failed or restricted request does not stop future cycles. Remove the worker, alarms and force-check route. A slower interval alone cannot cure the permission gap. |
| High | [Vehicle card](https://github.com/flegardev/Avtonet-garage/blob/79e0275/extension/src/popup/components/VehicleCard.jsx) renders thumbnail addresses. The collector stores image addresses and seller details. | Image requests may disclose network metadata to original hosts. §§6.1–6.5 raise separate rights issues. Stop remote loads, disable content copying, separate historical records from newly authorized material and review retention rights. No central FlegarDev analytics or listing service was identified. |
| High | The [versioned policy](https://github.com/flegardev/Avtonet-garage/blob/79e0275/extension/PRIVACY.md) covers local data, checks, seller information, notes, expenses and notifications. Image-host access appears under an older candidate heading. The save-oriented explanation omits pre-click extraction and exact scheduling. | Disclose automatic access and timing prominently while 1.x is available. Verify public privacy categories, personal information, exports and consent against actual use. Publish version-specific policies alongside each other. Merging a 2.0-only policy at the linked main URL before rollout could misdescribe existing installs. |
| High | Failed checks and an unchanged price share the same flag. A cycle timestamp can advance without verification. The page advisor uses an arbitrary depreciation baseline. | Stale records and speculative signals can influence spending decisions. Mark legacy timestamps unverified, remove valuation and retain the original observations. See [audit](AUDIT.md). |
| Medium | [Storage](https://github.com/flegardev/Avtonet-garage/blob/79e0275/extension/src/utils/storage.js) removes a vehicle independently of the notification stream and ownership store. JSON exports can contain private notes and seller data. | Explain retention and deletion options, protect backups, validate recovery and review orphaned records before data cleanup. Do not silently discard existing user data. |

## Decision options for the publisher

1. **Immediate containment.** Review any existing written agreement and seek qualified advice. Pending that decision, consider pausing distribution to new users and publishing guidance on temporarily disabling the installed extension without uninstalling. A listing change alone does not reliably stop existing workers. Avoid further live trials.
2. **Targeted same-item update.** If the comprehensive redesign needs more review, consider a smaller maintenance release removing all marketplace execution and remote images while preserving access to local records and export. Verify signed upgrades, privacy text, disabled features and backup safety. This option is a recommendation, not a built patch.
3. **Disconnected 2.0.** Prefer a verified same-item migration after the [release gates](RELEASE_REPORT.md). Explain the removal of one-click saving and automatic checks before rollout. Keep the existing publisher identity and review the new side panel permission. The [Chrome disclosure requirements](https://developer.chrome.com/docs/webstore/program-policies/disclosure-requirements) call for transparent handling and prominent notice of changes.
4. **Future connected pilot.** Require a separately scoped written agreement, operator-approved interface, fresh security review and [activation gates](../integration/ACTIVATION_CHECKLIST.md). A partnership discussion cannot itself authorize prior or future activity.

No listing was changed, no developer or operator contacted, and no release, suspension or rollout initiated.
