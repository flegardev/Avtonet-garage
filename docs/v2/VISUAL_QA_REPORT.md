# Visual QA

The baseline journey captured seven 1.2.0 views. The final Playwright pass captured 21 candidate views. All vehicle records are synthetic. The icon in the long-title test is a deliberately supplied local upload fixture. No marketplace photo appears.

| Surface | Before | 2.0 review |
|---|---|---|
| Launcher | [Old](screenshots/before-launcher.png) | [380 × 600](screenshots/launcher.png) |
| Workspace | [Old](screenshots/before-workspace.png) | [Dark](screenshots/workspace.png) · [Light](screenshots/light.png) · [Empty](screenshots/empty.png) |
| Vehicle | [Old](screenshots/before-detail.png) | [Editor](screenshots/detail.png) · [Long title and upload](screenshots/long-title.png) |
| Organization | [Old](screenshots/before-folders.png) | [Folders](screenshots/folders.png) · [Grid](screenshots/shortlist.png) · [Rows](screenshots/table.png) · [390 px](screenshots/narrow.png) |
| Comparison | [Old](screenshots/before-comparison.png) | [Desktop](screenshots/comparison.png) · [Narrow](screenshots/narrow-compare.png) |
| Analysis | Previously embedded | [Prices](screenshots/prices.png) · [Advisor](screenshots/advisor.png) · [Side panel](screenshots/sidepanel.png) |
| Buying and ownership | Previously part of detail | [Inspection](screenshots/inspection.png) · [Costs](screenshots/costs.png) · [Ownership](screenshots/ownership.png) |
| Notifications | [Old](screenshots/before-notifications.png) | [Local changes](screenshots/notifications.png) |
| Preferences | [Old](screenshots/before-settings.png) | [Settings](screenshots/settings.png) · [Recovery](screenshots/recovery.png) |

Contact-sheet inspection exposed the editor footer obscuring fields during scrolling. We separated the scrolling body, header and actions. The second pass used meaningful synthetic costs to check the expense distribution, returned to the top before page captures and checked the new vehicle summary in the side panel. A narrow table intentionally scrolls within its own region. The chart has a slider and textual observations.

The captures show browser documents. Chrome's surrounding native UI is outside the captures. The short-lived loading state was not captured. Check long translated strings again if another language is added. Verify focus traversal with a screen reader and print preview at two to four columns before release.
