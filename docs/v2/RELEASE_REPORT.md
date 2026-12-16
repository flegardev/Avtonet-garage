# Review candidate 2.0.0

**Decision · ready for engineering review, hold publication.** [Draft #9](https://github.com/flegardev/Avtonet-garage/pull/9) targets main from flagship/avtonet-garage-2.0. There has been no merge, Chrome Web Store submission, deployment or publisher change.

The [existing Store listing](https://chromewebstore.google.com/detail/fgpcanlkfjelbccblfpgmobgfmahpiia) showed 1.2.0, offered by FlegarTech. FlegarDev is the new developer branding in this candidate. Keep ID fgpcanlkfjelbccblfpgmobgfmahpiia. An unpacked development install receives a different identity.

Phase II package avtonet-garaza-2.0.0.zip, 125,512 bytes, 18 entries, SHA-256 `83e237c15a308d952136e19aa34906efb35d9cfe3f177ac3de8dd26bf294a524`. Review the [audit](INDEPENDENT_AUDIT.md), [installed release risk](PUBLISHED_REVIEW.md), [partnership drafts](../partnership/README.md) and [participant protocol](USABILITY.md). The installed version needs a separate publisher decision. Cold startup missed the target by 12.9 ms. Five large collection trials reached the correct 10,000-vehicle state in a median 1.158 seconds with a slower upper tail. Keep the candidate in review pending performance acceptance and five independent usability sessions.

## Release gates

1. Approve a manual-entry product and explicitly communicate removal of direct capture, website overlays, live monitoring and remote photos. If any connected behavior is required, keep the release on hold until written permission, reviewed implementation and approved real fixtures are available.
2. Review [migration and rollback](DATA_MIGRATION.md), rehearse a signed update on the original Store item in an approved test channel, verify Chrome permission prompts and profiles close to quota. Preserve independent backups.
3. Verify native launcher and side panel on supported Chrome versions, screen reader and print output. Review the slower first popup sample in [performance](PERFORMANCE_REPORT.md).
4. Confirm the latest PR checks, reconcile overlapping draft #8, review the [privacy policy](../../extension/PRIVACY.md), public policy URL, publisher identity and [Store copy](STORE_MATERIALS.md). Confirm screenshot dimensions. Require separate approval to merge and to submit.

## Rebuild and review

Use the [development commands](../../README.md). Unzip the candidate into a new directory and load its manifest directory in a disposable Chrome profile. Keep the existing installation untouched. Inspect summary, costs and private export using synthetic entries. Verify the ZIP and sidecar, review [screenshots](VISUAL_QA_REPORT.md), [known limits](KNOWN_LIMITATIONS.md) and [test evidence](TEST_REPORT.md). If an update damages state, stop rollout, preserve exports and issue a forward fix.
