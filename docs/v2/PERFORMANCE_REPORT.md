# Phase II profiling · 14 December 2026

**Cold startup improved but missed 201 ms and the 150 ms stretch goal.** The 1.2 and Phase I historical numbers of 201 and 331 ms each came from one first navigation. They were never repeated medians. The [raw observations](phase2/measurements) include slower trials and intermediate builds.

Windows build 26300, Ryzen 5 3600, Chrome for Testing 148.0.7778.96 headless, Node 26.13.1 and Playwright 1.61.0. From extension run node scripts/profile.mjs PATH LABEL 30 with an extracted package and a fresh output label. Every trial launches a disposable profile offline, opens chrome://extensions, then navigates to the popup document twice. Navigation start to the next animation frame after the button exists and aria-busy clears excludes process launch and native toolbar animation. The warm sample is the second navigation. The old 1.x button can precede data readiness. No cache purge or host load normalization. Nearest-rank p95 and population SD in milliseconds.

| Build and endpoint | n | Median | p95 | SD | Range |
|---|---:|---:|---:|---:|---:|
| 1.2 button cold |20|165.1|273.9|71.4|63.4–290.1|
| Phase I cold |20|249.4|494.1|98.0|171.6–585.4|
| Final cold |30|213.9|314.8|66.8|108–461.2|
| Phase I warm |20|44.4|72.0|14.3|30.1–77.2|
| Final warm |30|22.5|46.9|10.6|13–53.9|
| Phase I fresh shortlist document, 10k |12|426.2|465.9|15.1|409.7–465.9|
| Final fresh shortlist document, 10k |12|423.9|497.4|21.6|409.3–497.4|
| Phase I sequential collection check |5|1246.9|1276.2|34.0|1181.8–1276.2|
| Final sequential collection check |5|1157.5|1402.6|112.7|1094.2–1402.6|

## Attribution

The Phase I shared entry imported React and the garage schema before loading the full store. Its main JS alone was 285,248 bytes. The 2,884-byte launcher has static controls, no initial runtime import and no migration or React mount. Theme, recent records and counts come from one bounded projection. An empty profile checks bytes in use after a miss. Legacy profiles read four keys when necessary. The workspace still validates every record and lazy loads tools and CSV. Total JS and CSS increased from 337,903 to 364,329 bytes.

Median cold DOMContentLoaded fell from 150.0 to 86.2 ms and ready DOM from 236.7 to 183.1 ms. The first get took 41.9 versus 54.9 ms. The read instrumentation excludes getBytesInUse. Timings overlap and cannot be summed. Removing workspace initialization helped. Browser navigation and storage latency still vary. Isolated React render and schema CPU times were not measured. Popup heap samples fell from 3.4 to 1.5 MB. No static-shell timing is substituted for readiness.

Two intermediate sets of 20 gave 174.3 and 196.4 ms cold. A later set reached 253.1 ms. Alternating four blocks of ten per build yielded 252.1 versus 228.7 ms cold, p95 443.7 versus 566.8 and SD 101.3 versus 121.1. Warm medians were 37.6 versus 23.1. That intermediate package had the same launcher as final. Changing the module to a deferred classic script in a disposable copy gave 240.8 ms across 20 profiles and was discarded. These variations prevent a reliable sub-201 claim.

## Why the collection numbers differ

The fresh-document observer above starts after seeding. The older bench.mjs sequence changes the data at 10, 100, 1,000 and 10,000 rows and reopens the same hash. Its performance clock can span same-document navigation and earlier work. A generic selector could succeed on stale rows. In confirm-packed4 all five initial checks still showed Test 999. Its apparent improvement was rejected. The final implementation removes the 120 ms delay and reuses the event collection only with matching metadata. Writes still read the entire garage. Run node scripts/bench.mjs PATH with HEAP_CHECK=1. The confirmedMs column requires Test 9999 in both final and baseline. All five final trials already had the right title at the selector. The initial visible page contains 24 rows. Historical 7,737 and 1,167 ms observations remain in perf-before.json and perf-after.json and are approximate context only.

After 1.5 seconds and forced GC, sequential median heap was 9.84 versus 10.02 MB. Fresh 10k CDP snapshots without forced GC were 13.2 versus 13.6 MB. The small increase and higher tail latency merit follow-up. Earlier heap inspection found two collection references in a live React view during refresh. Reload tests on that intermediate build stabilized near 8.1 MB. This does not exclude long-session leaks or establish performance at quota.
