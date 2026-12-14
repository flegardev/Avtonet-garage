# Integration architecture

**Decision · disconnected.** The 2.0 candidate is a local buying notebook. Its extension pages use storage and sidePanel. No host grant, website injection, remote photo rendering, marketplace service worker, activation preference or network provider is available. The [operator's terms](../v2/MARKETPLACE_ANALYSIS.md) motivate this boundary. The separate [published review](../v2/PUBLISHED_REVIEW.md) covers the materially different 1.2.0.

## Runtime boundary

A user types authorized facts or restores a local backup. The editor and store use the pure [identity helper](../../extension/src/v2/identity.ts) for duplicate comparison. Recognizing an address makes no request. A deliberate outbound link opens the original site in the browser. The extension does not process its response. A manually entered price can generate a local inbox event. It cannot verify current availability.

## Executable design

The [simulation](../../extension/tests/synthetic-provider.ts) lives under tests. Vitest supplies literal scenario keys, a fake clock and a fictional permission scope. Commands pass strict validation, user preferences, unique saved-slot checks and a rolling budget before invoking the [offline classifier](../../extension/src/v2/avtonet.ts) on a hardcoded fixture. The simulation copies a minimal result into memory. Read operations return clones. There is no transport, scheduler, file reader, Chrome API, URL parameter, arbitrary markup parameter, persistent grant or production registration. The synthetic grant is a test value, never evidence of authority.

The [tests](../../extension/tests/provider.test.ts) exercise duplicate capture, consent, expiry, negative cases and the production source boundary. Run `npx vitest run tests/provider.test.ts tests/intel.test.ts` from extension. Inspect the built ZIP independently before distribution. Source scans alone cannot detect every bundler change.

## Future design, subject to approval

1. Have the operator define an approved interface and stable identifiers. Prefer a scoped API or explicit handoff. If authorization depends on a confidential client secret, stop and redesign instead of shipping it.
2. Keep the provider record separate from buyer notes. Store revocable source fields and image references under an isolated namespace with explicit expiry. Keep licensed material out of exports unless independently allowed.
3. Validate origin, response version, identifier, currency, scope and rate headers before processing. Recheck authorization and consent under the storage lock after any asynchronous step. A deleted or edited record must survive a late result without resurrection or lost notes.
4. Commit successful observations and alert events atomically. On failure expose the previous timestamp as historical. Stop work on withdrawal or denial and enforce deletion even when the browser next opens offline.

See [data contract](DATA_CONTRACT.md), [required permissions](AUTHORIZATION_REQUIREMENTS.md) and [release gates](ACTIVATION_CHECKLIST.md).
