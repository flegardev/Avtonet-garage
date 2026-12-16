# AvtoNetGaraža 2.0.0 · FlegarDev

A local Slovenian workspace for choosing, inspecting and owning a vehicle. Save your own records, compare two to four vehicles, prepare seller questions and estimate the costs of ownership.

**Review candidate.** The [Store product](https://chromewebstore.google.com/detail/fgpcanlkfjelbccblfpgmobgfmahpiia) showed 1.2.0 on 14 December 2026. Version 2.0 removes direct Avto.net capture, website overlays, automated monitoring and remote images. Enter independent or authorized information manually. See the [operator access decision](docs/v2/MARKETPLACE_ANALYSIS.md) and [release gates](docs/v2/RELEASE_REPORT.md).

![Synthetic garage in dark mode](docs/v2/phase2/promo/workspace.png)

[Slovenska navodila](BEGINNER_GUIDE.md) · [Buyer tools](docs/v2/BUYER_TOOLS.md) · [Privacy](extension/PRIVACY.md) · [Backup and migration](docs/v2/DATA_MIGRATION.md) · [Comparison](docs/v2/phase2/promo/comparison.png)

## Development

Use Node.js 24, npm and Python 3.9+ for the independent archive verifier. The only dependency installation is inside extension. Root npm scripts forward to it.

```sh
cd extension
npm ci
npm audit --audit-level=high
npm run validate
npx playwright install chromium
npm run test:extension
npm run package
python scripts/verify-package.py
```

For watch builds use npm run dev. Use npx prettier --check src/v2 for formatting. Load extension/dist via chrome://extensions in developer mode in a disposable profile. A ZIP must be extracted first. Never remove the Store version to try a developer build. Back up existing data using the old version before any update. No service, API key or account is required.

## Phase II review

Start with the [independent audit](docs/v2/INDEPENDENT_AUDIT.md), [release decision](docs/v2/RELEASE_REPORT.md), [published-version assessment](docs/v2/PUBLISHED_REVIEW.md), [domain checks](docs/v2/DOMAIN_REVIEW.md) and [five-person protocol](docs/v2/USABILITY.md). The [synthetic provider](docs/integration/ARCHITECTURE.md) is test-only. [Partnership drafts](docs/partnership/README.md) remain unsent.

Use N to start a new record and Ctrl+Enter to save. Save a draft explicitly to keep it through a reload in that tab. Templates and cloning reuse specifications. CSV exchanges selected fields. JSON is the full backup.

## Review guide

- [Scope](docs/v2/PRODUCT_REQUIREMENTS.md), [implementation tracker](docs/v2/IMPLEMENTATION_TRACKER.md), [architecture](docs/v2/ARCHITECTURE.md) and [design system](docs/v2/DESIGN_SYSTEM.md)
- [Repository audit](docs/v2/AUDIT.md), [competitors](docs/v2/COMPETITOR_ANALYSIS.md), [security](docs/v2/SECURITY_REVIEW.md) and [permissions](extension/PERMISSIONS_JUSTIFICATION.md)
- [Tests](docs/v2/TEST_REPORT.md), [performance](docs/v2/PERFORMANCE_REPORT.md), [visual QA](docs/v2/VISUAL_QA_REPORT.md) and [limits](docs/v2/KNOWN_LIMITATIONS.md)
- [Draft Store material](docs/v2/STORE_MATERIALS.md) and [change history](CHANGELOG.md)

Historical docs/flagship and docs/screenshots describe earlier builds. The release-specific evidence lives under docs/v2.
