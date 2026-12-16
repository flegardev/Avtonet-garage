# Permissions · 2.0.0

- **storage** keeps the buyer’s vehicles, folders, settings, notifications, ownership records and schema version in the local Chrome profile.
- **sidePanel** opens an extension page alongside the current tab at the user’s request. It displays the selected local record. It does not read the tab.

Removed in 2.0 are all host grants, page content scripts, background tasks, alarms and native notifications. No history, tabs, activeTab, scripting, downloads, clipboardRead, unlimited storage or optional host permission is requested. User actions open extension pages, download local Blob exports and copy selected text. See [security review](../docs/v2/SECURITY_REVIEW.md).
