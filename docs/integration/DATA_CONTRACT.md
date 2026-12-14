# Synthetic provider contract

The executable specification accepts only an in-memory simulation. Numeric times are milliseconds from a positive, monotonically nondecreasing test clock. No live request or grant is modeled as trustworthy.

| Input | Boundary |
|---|---|
| Scope | Strict object with syntheticOnly and capture both true, boolean monitor and alerts, and a future expiresAt. Missing, invalid, expired or revoked scope denies access. |
| preferences | Explicit enabled and alerts booleans. Initially both false. Integer retentionDays from 1 to 30 can shorten the deadline. Turning off access clears all watch choices. |
| capture | Fixed slot 1–16, fixture name, gesture true. A duplicate returns duplicate without altering the saved snapshot. Unknown properties, raw URLs, HTML, arbitrary IDs and arrays fail validation. |
| watch and check | A watch toggle needs an active saved slot and monitoring scope. A check also needs that individual watch. Closed, unsaved and unselected records cannot refresh. |
| forget and revoke | Forget removes one slot and its observations. Revoke clears the simulated provider state permanently. Neither action modifies real garage records. |

An internal slot maps to an inert numeric identity. The shared helper accepts one positive numeric ID on the recognized Avto.net detail path, with no credentials or nondefault port. The normalized address drops incidental query fields. This is a local deduplication convention, pending operator confirmation. Never assume that similar vehicle titles establish identity or that an identifier is never reused.

## Record semantics

Every snapshot carries synthetic-v1 provenance, savedAt, lastAttempt, lastVerified, outcome, watched, title, observed specs, nullable priceNum in euros, separate availability and an ordered array of {price, ts}. The fixture dictionary includes alternative layouts with equivalent Slovenian mileage and grouped prices. Only known normalized fields cross the boundary. The offline parser separately models financing and asking prices. This simulation deliberately excludes financing, photos, free text, VIN and seller details from snapshots. No derived value represents a sale price.

| Outcome | Effect |
|---|---|
| checked, unchanged | Confirmation advances the verification clock. Repeated prices create no duplicate event. |
| price_changed, listing_changed | Append a distinct asking price even for a €10 movement. A price change keeps the listing active. Preserve the first observation. |
| sold, removed | Require an explicit marker. Expired has a distinct availability and maps to the removed outcome. Stop monitoring. Keep the last observed price as historical. |
| unknown, parse_failed, network_unavailable | Keep prior content and verification time. An ambiguous 404 or 410 does not prove a sale or deletion. The simulation overrides the older bare HTTP classifier assumption. |
| rate_limited, restricted | A simulated 429 stops all attempts for 24 hours. A 403 revokes access and purges the isolated test map. A local quota rejection never advances lastAttempt. |
| denied, disabled, missing, duplicate, closed, invalid | No provider attempt. Management actions can return updated or deleted. |

Price or availability alert proposals require both grant and user preference. There is no delivery channel. A maximum of ten attempts per rolling day includes saves and failed checks. Each saved item waits at least 24 hours after any attempt before a refresh. Attempts retain timestamps without identities. Deleting a record does not restore the global budget. Expiry is evaluated at every read and command from the original save time. There is no background timer.

These examples do not implement distributed rate control, offline wall-clock integrity, authenticated consent, retries, revocation delivery, activation, real identity resolution, photo licensing or a persistent deletion job.
