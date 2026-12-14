# Local performance · 14 December 2026

Windows, Node 26.13.1, Chrome for Testing 148.0.7778.96 headless, disposable profiles. Compared production builds from 79e0275 and 2.0.0 on the same host. Run node scripts/bench.mjs with the relevant unpacked directory from extension. Figures use wall-clock navigation to a visible first card followed by animation frame, including Playwright polling. Three reloads per size except one at 10,000. The 2.0 list exposes 24 records per page. The baseline mounted all records. These timings describe time to the initial usable list.

| Synthetic records | 1.2 median ms | 2.0 median ms | Elements before / after | JS heap MB before / after |
|---:|---:|---:|---:|---:|
|10|198|124|444 / 772|7.1 / 12.1|
|100|289|193|3,594 / 1,559|9.9 / 12.5|
|1,000|815|325|35,094 / 1,559|15.7 / 6.1|
|10,000|7,737|1,167|350,094 / 1,559|119.6 / 19.3|

Total emitted JS and CSS went from 466,849 to 337,903 bytes. First empty popup was slower, 201 to 331 ms. Median of the next three navigations was 43 to 37 ms. This measures a popup document in a tab. First navigation is sensitive to browser cache, antivirus and other activity. It excludes browser startup. The measured heap is a CDP sample after the final navigation without forcing GC. Small collections used more heap in 2.0.

| Records | Raw local set ms before / after | Raw get ms before / after | 2.0 JSON import / export ms |
|---:|---:|---:|---:|
|10|1 / 1.6|1 / 2.7|88 / 167|
|100|4.3 / 3|21.5 / 10.1|49 / 80|
|1,000|29.7 / 26.2|397.8 / 35.2|141 / 105|
|10,000|309.6 / 305.9|6,174.3 / 420.2|1,267 / 513|

One sample each. Raw calls include competing storage listeners and rendering. The separate extra-bench.mjs uses minimal records with IDs, title, timestamp and price, times file selection through success and download through local path resolution, then verifies exported count. No photos or long histories. The 10,000-item input was 768,806 bytes. File sizes and quota can dominate actual use.

A separate offline blank document executed the known 1.2 content bundle once in 1.5 ms. A burst of 100 synthetic appends separated by microtasks invoked 100 observer callbacks totaling about 0.2 ms, excluding deferred work. No marketplace page or browser injection overhead was measured. 2.0 registers no content script or observer.

Raw samples include serialization and parsing in [before](perf-before.json), [after](perf-after.json) and [additional checks](perf-extra.jsonl). No statistically significant or universal speed claim follows from these runs.
