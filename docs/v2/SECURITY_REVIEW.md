# Security review · 2.0.0 candidate

## Trust boundaries

Treat imported JSON, previous extension data and seller text as untrusted. Only extension pages need access to the profile. A user with profile access can read local data. Backups and copied text are outside the extension's control. There is no application-level encryption, account service or telemetry.

| Capability | Reason and boundary |
| --- | --- |
| storage | Five original domains, schema, revision and a bounded derived summary. Temporary drafts use session storage. No sync or unlimited storage. |
| sidePanel | Shows the local garage alongside a tab. No tab contents, URL or browsing history are required. |
| Removed | The 1.2.0 host grant, content scripts, worker, alarms and native notifications. No automatic collection, page observer, force-check message or external message receiver remains in the manifest. |

The extension-page CSP limits scripts to the package, blocks connections, object embedding, base URL changes and form submissions, and permits packaged and data images. Legacy image strings remain inert. The editable photo uses a JPEG data URL. React renders advertisement text as text. Avoid adding raw HTML sinks, style interpolation from imported data or remote image loading. The offline parser is outside the runtime entry points. Treat a future live adapter as a new security and authorization review.

## Storage and recovery

- The synchronous update callback operates on a fresh draft under the existing extension-origin Web Lock. Local writes use one awaited storage batch. Browser rejection surfaces an error. There is no assumption of crash-proof transactions across browser failures. Concurrent edits to the same field can still conflict. Avoid replacing a stale whole object in a callback.
- JSON imports are capped at 12 MiB and 10,000 vehicles, with depth and array guards. Validate the structure before writes. Reject duplicate IDs, prototype-sensitive keys, unsafe listing schemes, credentials, non-default ports, invalid expense dates and out-of-range amounts. Address validation permits HTTP(S) on avto.net and subdomains to retain older links. It does not certify a destination or verify an advertisement.
- Known consumer fields have runtime schemas. Unknown legacy properties are retained for recovery. Validate before using any of them in new features. No remote listing is contacted when importing. Restoring settings can restore in-app activity preferences. Inspect the source of a backup before import.
- Large data files and photos can still exhaust memory or profile quota. The JPEG marker and dimension check is not an image decoder or malware scanner. Use trusted backups. There is no automatic eviction. See [Data migration](DATA_MIGRATION.md) for recovery.

## Checks and release limits

The focused store suite exercises synthetic tampered JSON, rejected writes and interleaved updates with a simulated lock. It does not model a power failure or prove every concurrency interleaving. The package check independently reads the archive, verifies file bytes, entry references, permissions and CSP, and compares SHA-256 with a sidecar. A matching checksum does not authenticate a publisher. The CI job performs a high-severity dependency audit and compares the tested package against a fresh build. Consult the current run before release.

Review the published privacy page and Chrome Web Store data disclosures before submitting. Verify the update on an isolated profile, including old records near quota. These controls are not a certification of legal compliance or a penetration test.

## Phase II threat review

A malicious imported file, concurrent editor, full profile and local reader are distinct risks. No content script, external messaging endpoint or network transport is required. The archive verifier checks the permission set, CSP, filenames and launcher dependency budget. Tests keep synthetic grant logic outside the shipped graph. No direct runtime dependency was added.

- JSON and CSV both enforce 12 MiB before import. JSON walks nested keys to depth 24, rejects nonfinite numbers and validates record shapes. Backup JPEG checks require frame and scan structure with dimensions up to 4096 per side. The editor accepts local JPEG, PNG and WebP files up to 8,000,000 bytes and re-encodes to a JPEG preview at most 640×640. Malformed or unusually compressed originals can still pressure the browser decoder.
- Spreadsheet quotes alone do not neutralize formulas. Export prefixes dangerous operator forms, whitespace variants, control prefixes and literal leading apostrophes. Quoted delimiters and multiline notes round trip. External software can strip protection on subsequent saves. Use a text import mode for unfamiliar files.
- Launcher text uses textContent. No notes or seller fields enter its projection. Titles and prices remain visible in the profile. Session drafts exclude photos. Public exports are never automatic. A user can still put private information in titles or move plain files outside the profile.
- No new high-risk dependency was reported by npm audit. Tests exercise rejected writes, injected nested keys, malformed images, CSV prefixes and concurrent windows. Review the [separate version disclosures](../../extension/PRIVACY.md) before publishing. No installed legacy copy was changed.
