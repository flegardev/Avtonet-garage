# Review candidate 2.0.0

**Decision · ready for engineering review, hold publication.** [Draft #9](https://github.com/flegardev/Avtonet-garage/pull/9) targets main from flagship/avtonet-garage-2.0. There has been no merge, Chrome Web Store submission, deployment or publisher change.

The [existing Store listing](https://chromewebstore.google.com/detail/fgpcanlkfjelbccblfpgmobgfmahpiia) showed 1.2.0, offered by FlegarTech. FlegarDev is the new developer branding in this candidate. Keep ID fgpcanlkfjelbccblfpgmobgfmahpiia. An unpacked development install receives a different identity.

Local ZIP avtonet-garaza-2.0.0.zip, 114,867 bytes, 17 files, SHA-256 `6bd019b8e13afdfe3cbedd946fa5bd6df1ea8c7aa55d5481b50269dceb76d44d`. Two Windows builds reproduced the digest. CI independently compares two builds on its own runner. Check that runner's checksum when using a hosted artifact.

## Release gates

1. Approve a manual-entry product and explicitly communicate removal of direct capture, website overlays, live monitoring and remote photos. If any connected behavior is required, keep the release on hold until written permission, reviewed implementation and approved real fixtures are available.
2. Review [migration and rollback](DATA_MIGRATION.md), rehearse a signed update on the original Store item in an approved test channel, verify Chrome permission prompts and profiles close to quota. Preserve independent backups.
3. Verify native launcher and side panel on supported Chrome versions, screen reader and print output. Review the slower first popup sample in [performance](PERFORMANCE_REPORT.md).
4. Confirm the latest PR checks, reconcile overlapping draft #8, review the [privacy policy](../../extension/PRIVACY.md), public policy URL, publisher identity and [Store copy](STORE_MATERIALS.md). Confirm screenshot dimensions. Require separate approval to merge and to submit.

## Rebuild and review

Use the [development commands](../../README.md). Unzip the candidate into a new directory and load its manifest directory in a disposable Chrome profile. Keep the existing installation untouched. Inspect summary, costs and private export using synthetic entries. Verify the ZIP and sidecar, review [screenshots](VISUAL_QA_REPORT.md), [known limits](KNOWN_LIMITATIONS.md) and [test evidence](TEST_REPORT.md). If an update damages state, stop rollout, preserve exports and issue a forward fix.
