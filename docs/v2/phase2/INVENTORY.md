# Phase I change inventory

Source comparison 79e0275…bcd2716. For removed files the baseline blob is inspected. Every other row uses the proposed blob. Text markers are triage signals. A match can be an example, test, guard, historical feature or dependency. An empty result cannot establish correctness.

|Status|Path|Blob check|Static markers|
|---|---|---|---|
|D|.env.example|16 lines|—|
|M|.github/workflows/ci.yml|47 lines|—|
|M|BEGINNER_GUIDE.md|12 lines|—|
|M|CHANGELOG.md|23 lines|amounts|
|M|MODERNIZATION_REPORT.md|3 lines|—|
|M|README.md|35 lines|terms|
|M|RELEASE_STATUS.md|3 lines|—|
|M|VERIFICATION.md|3 lines|—|
|A|docs/v2/ARCHITECTURE.md|16 lines|amounts, terms|
|A|docs/v2/AUDIT.md|26 lines|storage, amounts, terms|
|A|docs/v2/BUYER_TOOLS.md|36 lines|—|
|A|docs/v2/COMPETITOR_ANALYSIS.md|13 lines|amounts|
|A|docs/v2/DATA_MIGRATION.md|44 lines|storage|
|A|docs/v2/DESIGN_SYSTEM.md|10 lines|—|
|A|docs/v2/IMPLEMENTATION_TRACKER.md|18 lines|—|
|A|docs/v2/KNOWN_LIMITATIONS.md|8 lines|amounts|
|A|docs/v2/MARKETPLACE_ANALYSIS.md|30 lines|terms|
|A|docs/v2/PERFORMANCE_REPORT.md|25 lines|—|
|A|docs/v2/PRODUCT_REQUIREMENTS.md|14 lines|amounts|
|A|docs/v2/RELEASE_REPORT.md|18 lines|terms|
|A|docs/v2/SECURITY_REVIEW.md|26 lines|storage, terms|
|A|docs/v2/STORE_MATERIALS.md|28 lines|terms|
|A|docs/v2/TEST_REPORT.md|27 lines|—|
|A|docs/v2/VISUAL_QA_REPORT.md|19 lines|—|
|A|docs/v2/baseline.test.js.txt|14 lines|amounts, terms|
|A|docs/v2/perf-after.json|1 lines JSON|—|
|A|docs/v2/perf-before.json|1 lines JSON|—|
|A|docs/v2/perf-extra.jsonl|5 lines|—|
|A|docs/v2/screenshots/advisor.png|1440x1767|—|
|A|docs/v2/screenshots/axe.json|23 lines JSON|—|
|A|docs/v2/screenshots/before-comparison.png|1280x900|—|
|A|docs/v2/screenshots/before-detail.png|1280x900|—|
|A|docs/v2/screenshots/before-folders.png|1280x900|—|
|A|docs/v2/screenshots/before-launcher.png|380x600|—|
|A|docs/v2/screenshots/before-notifications.png|1280x900|—|
|A|docs/v2/screenshots/before-settings.png|1280x900|—|
|A|docs/v2/screenshots/before-workspace.png|1280x900|—|
|A|docs/v2/screenshots/comparison.png|1440x940|—|
|A|docs/v2/screenshots/costs.png|1440x1464|—|
|A|docs/v2/screenshots/detail.png|1440x940|—|
|A|docs/v2/screenshots/empty.png|1440x940|—|
|A|docs/v2/screenshots/folders.png|1440x940|—|
|A|docs/v2/screenshots/inspection.png|1440x2635|—|
|A|docs/v2/screenshots/launcher.png|380x600|—|
|A|docs/v2/screenshots/light.png|1440x940|—|
|A|docs/v2/screenshots/long-title.png|380x600|—|
|A|docs/v2/screenshots/narrow-compare.png|390x844|—|
|A|docs/v2/screenshots/narrow.png|390x844|—|
|A|docs/v2/screenshots/notifications.png|1440x940|—|
|A|docs/v2/screenshots/ownership.png|1440x1437|—|
|A|docs/v2/screenshots/prices.png|1440x1446|—|
|A|docs/v2/screenshots/recovery.png|380x600|—|
|A|docs/v2/screenshots/settings.png|1440x940|—|
|A|docs/v2/screenshots/shortlist.png|1440x940|—|
|A|docs/v2/screenshots/sidepanel.png|380x600|—|
|A|docs/v2/screenshots/table.png|1440x940|—|
|A|docs/v2/screenshots/workspace.png|1440x940|—|
|D|eslint.config.mjs|5 lines|—|
|D|extension/.babelrc|6 lines|—|
|D|extension/.env.example|4 lines|storage|
|M|extension/PERMISSIONS_JUSTIFICATION.md|6 lines|—|
|M|extension/PRIVACY.md|23 lines|storage|
|M|extension/README.md|3 lines|—|
|M|extension/RECOVERY.md|3 lines|—|
|M|extension/STORE_LISTING.md|3 lines|—|
|M|extension/TESTING_CHECKLIST.md|3 lines|—|
|M|extension/docs/index.html|10 lines|navigation, terms|
|M|extension/docs/privacy-policy.html|28 lines|storage|
|M|extension/eslint.config.mjs|12 lines|—|
|D|extension/generate-icons-node.js|181 lines|—|
|D|extension/generate-icons.js|74 lines|—|
|D|extension/manifest.json|48 lines JSON|terms|
|M|extension/package-lock.json|3289 lines JSON|—|
|M|extension/package.json|39 lines JSON|—|
|A|extension/popup.html|12 lines|—|
|R100|extension/src/icons/icon128.png → extension/public/icons/icon128.png|128x128|—|
|R100|extension/src/icons/icon16.png → extension/public/icons/icon16.png|16x16|—|
|R100|extension/src/icons/icon32.png → extension/public/icons/icon32.png|32x32|—|
|R100|extension/src/icons/icon48.png → extension/public/icons/icon48.png|48x48|—|
|A|extension/public/manifest.json|32 lines JSON|—|
|A|extension/scripts/bench.mjs|89 lines|storage, amounts, terms|
|A|extension/scripts/browser.mjs|298 lines|storage, amounts, terms|
|D|extension/scripts/extension-smoke.cjs|80 lines|messages, storage, amounts, terms|
|A|extension/scripts/extra-bench.mjs|92 lines|storage, amounts|
|D|extension/scripts/flagship-journeys.cjs|197 lines|storage, amounts, terms|
|M|extension/scripts/package-extension.mjs|137 lines|—|
|D|extension/scripts/package-extension.ps1|19 lines|—|
|A|extension/scripts/upgrade.mjs|151 lines|storage, amounts, terms|
|A|extension/scripts/verify-package.py|65 lines|—|
|A|extension/sidepanel.html|12 lines|—|
|D|extension/src/background/service-worker.js|177 lines|messages, storage, amounts, terms|
|D|extension/src/content/content.css|361 lines|terms|
|D|extension/src/content/index.js|50 lines|navigation, terms|
|D|extension/src/content/saveButton.js|243 lines|markup, messages, terms|
|D|extension/src/content/smartAdvisor.js|205 lines|amounts|
|D|extension/src/content/vehicleParser.js|421 lines|navigation, amounts, terms|
|D|extension/src/popup/App.jsx|177 lines|messages, storage|
|D|extension/src/popup/components/Comparison.jsx|18 lines|amounts|
|D|extension/src/popup/components/Dashboard.jsx|191 lines|amounts, terms|
|D|extension/src/popup/components/DecisionNotes.jsx|27 lines|storage|
|D|extension/src/popup/components/ErrorBoundary.jsx|65 lines|—|
|D|extension/src/popup/components/FolderManager.jsx|211 lines|storage|
|D|extension/src/popup/components/Header.jsx|150 lines|—|
|D|extension/src/popup/components/Launcher.jsx|25 lines|storage, navigation, terms|
|D|extension/src/popup/components/NotificationsPanel.jsx|113 lines|storage, terms|
|D|extension/src/popup/components/Ownership.jsx|44 lines|storage|
|D|extension/src/popup/components/Settings.jsx|163 lines|messages, storage, navigation, terms|
|D|extension/src/popup/components/VehicleCard.jsx|204 lines|storage, navigation|
|D|extension/src/popup/components/VehicleDetail.jsx|355 lines|storage, navigation|
|D|extension/src/popup/index.html|14 lines|navigation|
|D|extension/src/popup/index.jsx|19 lines|navigation|
|D|extension/src/popup/styles/flagship.css|307 lines|—|
|D|extension/src/popup/styles/globals.css|953 lines|terms|
|D|extension/src/utils/demoChrome.js|140 lines|messages, storage|
|D|extension/src/utils/demoData.js|252 lines|amounts, terms|
|D|extension/src/utils/notifications.js|61 lines|—|
|D|extension/src/utils/ownership.js|18 lines|storage|
|D|extension/src/utils/parsePrice.js|22 lines|—|
|D|extension/src/utils/priceMonitor.js|114 lines|requests, amounts, terms|
|D|extension/src/utils/storage.js|296 lines|storage, terms|
|D|extension/src/utils/vehiclePresentation.js|321 lines|—|
|A|extension/src/v2/Compare.tsx|263 lines|amounts|
|A|extension/src/v2/Costs.tsx|149 lines|amounts|
|A|extension/src/v2/Editor.tsx|389 lines|amounts, terms|
|A|extension/src/v2/Garage.tsx|555 lines|navigation, amounts|
|A|extension/src/v2/Inspection.tsx|336 lines|amounts|
|A|extension/src/v2/Intelligence.tsx|504 lines|amounts|
|A|extension/src/v2/Ownership.tsx|367 lines|—|
|A|extension/src/v2/avtonet.ts|332 lines|amounts|
|A|extension/src/v2/base.css|752 lines|—|
|A|extension/src/v2/cost.ts|146 lines|amounts|
|A|extension/src/v2/identity.ts|25 lines|terms|
|A|extension/src/v2/intel.css|123 lines|—|
|A|extension/src/v2/intel.ts|251 lines|amounts|
|A|extension/src/v2/main.tsx|752 lines|storage, navigation, amounts, terms|
|A|extension/src/v2/store.ts|442 lines|storage, amounts, terms|
|A|extension/src/v2/toolkit.tsx|88 lines|—|
|A|extension/src/v2/tools.css|302 lines|—|
|A|extension/tests/cost.test.ts|137 lines|amounts|
|A|extension/tests/draft.test.ts|44 lines|—|
|A|extension/tests/intel.test.ts|232 lines|amounts, terms|
|A|extension/tests/intelligence-ui.test.tsx|76 lines|amounts|
|D|extension/tests/ownership.test.js|7 lines|—|
|D|extension/tests/parsePrice.test.js|16 lines|—|
|D|extension/tests/priceMonitor.test.js|74 lines|amounts, terms|
|D|extension/tests/smartAdvisor.test.js|53 lines|amounts|
|D|extension/tests/storage.test.js|66 lines|storage, terms|
|A|extension/tests/store.test.ts|269 lines|amounts, terms|
|D|extension/tests/vehicleParser.test.js|38 lines|markup|
|A|extension/tsconfig.json|14 lines JSON|—|
|A|extension/vite.config.ts|7 lines|—|
|D|extension/vitest.config.mjs|2 lines|—|
|D|extension/webpack.config.js|52 lines|—|
|D|package-lock.json|3453 lines JSON|—|
|M|package.json|14 lines JSON|—|
|D|src/components/ValuationCard.tsx|65 lines|amounts|
|D|src/components/VehicleSpecGrid.tsx|41 lines|—|
|D|src/hooks/useGarage.ts|38 lines|amounts|
|D|src/services/valuationEngine.ts|136 lines|amounts|
|D|src/types/vehicle.ts|85 lines|—|
|D|src/utils/vehicleFormatters.ts|50 lines|—|
|D|tests/valuationEngine.test.ts|114 lines|amounts|
|D|tsconfig.json|41 lines non-strict JSON|—|
|D|vitest.config.ts|20 lines|—|
