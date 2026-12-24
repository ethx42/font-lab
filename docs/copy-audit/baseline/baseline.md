# Performance baseline of the dashboard

The rule this serves: a person who never changes the language pays nothing measurable for the internationalisation. A pull request is compared with these numbers; if something that decides gets worse beyond the noise, it is fixed or it is not merged.

## Run it

On a quiet machine, plugged in, with no other lab, build or agent at work:

```sh
bun scripts/copy-audit/measure.ts
```

It needs nobody. It replaces `baseline.json` and the results below. Google Chrome (or `CHROME_PATH`) and the dependencies (`bun install`) must be there. It uses ports 4477 and 5477 (`--api-port`, `--web-port`), works on a temporary copy of the sample projects and never writes to `projects/`. If the load average is high it says so, and marks the result as provisional.

| Command | Runs per session (load / drag / typing / throttled) | Time, estimated | What it gives up |
| --- | --- | --- | --- |
| *(nothing)* | 15 / 10 / 10 / 3 | about 70 min | |
| `--mode preview` | 15 / 10 / 10 / 3 | about 35 min | The dev server, which is what the designer runs. The precision of the rest is the same. |
| `--preset quick` | 6 / 4 / 2 / 1 | about 22 min | Precision. The error of a median inside the sessions grows 1.6 times for load and drag, 2.2 times for typing and 1.7 times when throttled, so more thresholds come out wide and a small regression can pass as "same". |
| `--preset quick --mode preview` | 6 / 4 / 2 / 1 | about 11 min | Both. |

All have three sessions, so all give the spread between them. The times are worked out from a short run that took 7.3 minutes on a busy machine; the results say how long the real one took. Use the full one for the baseline and for a pull request that is about to merge, and quick while working. Everything but the full one needs `--out`, so that it cannot replace the baseline by accident.

To compare a change, check it out and measure it into another folder, with the same preset as the baseline, then compare:

```sh
bun scripts/copy-audit/measure.ts --out /tmp/after
bun scripts/copy-audit/measure.ts --compare docs/copy-audit/baseline/baseline.json --out /tmp/after
```

`--compare` takes the file from *before*; `--out` is the folder with *after*. It prints before, after, difference, threshold X and verdict, and exits with 1 if a metric that decides is worse. `--all` also lists the informative metrics.

**A "WORSE" is a reason to measure again, not yet a verdict.** The three sessions of a baseline run one after another, so X does not know about another day, a warmer laptop or a Chrome update. Measure the commit before the change again within the same hour and compare against that. If it is still worse, it is worse. With a different Chrome or Bun, the baseline has to be taken again (the script warns). The bundle is the exception: its bytes are exact.

For work on one thing, always with `--out`: `--only bundle|load|drag|typing`, `--mode preview|dev`, `--runs N`, `--sessions N`. With fewer than three sessions there is no usable spread. `--serve` only starts the lab, to look at it with other tools.

## Method

1. **Bundle.** A production build into a temporary folder. Every file has a role. *Entry*: `index.html`, the script and stylesheets it links and every static import from there (the `eager` totals). *First-visit*: any other built file that the browser asked for before the `usable` marker, taken from the network events of the cold production loads, workers included. *Lazy*: the rest. The `firstVisit` totals are entry plus first-visit. Gzip level 9, brotli quality 11.

   Both the eager and the first-visit totals decide, and the comparison allows 0 bytes: a language catalog in a chunk of its own weighs on the first visit all the same if it is fetched before the first letters. Only a chunk that the default language never asks for may be added. A file counts as first-visit when at least half of the loads asked for it in time; one that only some loads did is named in a warning, to be looked at by hand.

   **Files are compared by role, not by name.** A build per language changes the names of its files, so the verdict comes from the totals of each role. The comparison also prints which files appeared and disappeared in each role (names without their hash); after such a change, a renamed file shows as one of each. A catalog sent by the API is no built file: it would show in `transferred`, which does not decide.
2. **Sessions.** Three. Each one, for the production build and then for the dev server, starts a new lab and a new browser with an empty profile, headless at 1440 × 900 and 60 Hz, and discards two loads. Then it goes round by round, one run of each scenario, so that a slow minute touches all of them a little.
3. **Before each run** the page is left, its storage is cleared and the dashboard is opened again by URL, so memory caches start empty. The run waits for half a second with no request on its way and an idle main thread, and collects garbage. Afterwards the page is abandoned with the API cut off: no edit reaches the server, and the script checks that and stops if one did. Every run starts from the same letters.
4. **Input** is real browser input sent on an absolute clock, without waiting for the page, since waiting would hide the delays. Events are spread over the phase of a frame: 120 Hz and 12 keys per second are exact multiples of a 60 Hz frame, and without that spread each run would measure its own phase.
5. **Throttled.** Drag and typing again with the CPU slowed 4 times (`-4x`).

All markers are structure (classes, ids, positions), never text, so they survive a change of language. The project is `demo` (Lab Sans, 305 glyphs, three masters).

| Scenario | What is done |
| --- | --- |
| `load.cold` | HTTP cache and storage cleared; opens `#/p=demo&m=tester&r=engine`. For the dev server only the browser is cold: Vite has already transformed the modules. |
| `load.warm` | Reload right after the cold load. |
| `drag.point` | Glyph editor, `n`: a point at the top of the arch, 3 s along a curve of 60 × 40 px to each side. |
| `drag.slider` | Weight of the family (`#p-weight`) with the Tester's text in view, 3 s, 70 px to each side. |
| `drag.margin` | Rhythm mode, `n`: its left margin, 3 s, 40 px to each side. |
| `typing.tester` | 120 characters in a row into the Tester's text, drawn by the engine. The line grows, so the last keys cost more. |
| `typing.lettering` | 15 words of 8 letters, each replacing the last, into the text of `nasqa` (organic, silver finish). The field holds 40 characters, so 120 in a row do not fit. |
| `typing.palette` | 15 searches of 8 characters (mostly glyph names, the same in every language), each replacing the last. |

The Tester is pinned to the engine (`r=engine`). By default it changes to the compiled font when the server has it ready, and the measurement would depend on when that happens.

## What each number is

Metrics in **bold** in the result tables decide; the others help to explain.

| Metric | Meaning | What it does not tell |
| --- | --- | --- |
| `fcp` | First Contentful Paint. | It can be the connecting screen or already the dashboard, depending on which wins the race. |
| `lcp` | Largest Contentful Paint. | **It is the hint in the status bar**, the largest text of the page: the letters are SVG `<use>`, which LCP does not count. A longer or shorter translation, or another element taking its place, moves it without anything being slower. The results name the element. |
| `usable` | The first paint after the engine's first letter is in the Tester's main block (`.canvas .stage-pad .spec-block svg use`). **The load number that matters.** | |
| `script`, `mainThread` | Main-thread script time, and time in all tasks, up to `usable` (`Performance.getMetrics`). | They include the few milliseconds that the request for the counters takes to arrive. Work inside workers is not counted. |
| `transferred`, `requests` | Everything until the page is quiet. | Workers' files (they are in the bundle table) and the event stream. The local server does not compress: for the real weight use the bundle's gzip or brotli. |
| `frameMedian`, `frameP95`, `frameMax`, `over16`, `over33` | Interval between `requestAnimationFrame` timestamps. `over16` and `over33` count frames more than 1 ms over 16.7 and 33.3 ms, since the clock itself wavers between 16.6 and 16.8. | Those timestamps follow the clock: a frame that starts on time and finishes late still reads 16.7. Do not judge a drag by them alone. |
| `workMedian`, `workP95`, `late` | From the tick of a frame to the end of its paint on the main thread; `late` is the share over 16.7 ms. This is "within one frame". | The compositor and the GPU. |
| `inputMedian`, `inputP95` | From the oldest pointer event not yet handled to the end of the next frame's paint. | |
| `busy` | Share of the drag that the main thread spends working. It shows a small cost that still fits in the frame. | Once it is near 100 % it cannot grow: look at `late` then. |
| `keyMedian`, `keyP95`, `keyMax` | From the key event to the second `requestAnimationFrame` after React's commit: the change is on screen. The wait for the frame is included, so an instant answer already reads 17 to 33 ms. | In lettering, the text answers now and the piece is drawn later by a worker: that wait is not here. |
| `mainPerKey` | Main-thread time per key. As with `busy`, a small cost shows here long before it moves the latency. | |
| `slowEvents`, `eventP95` | Event Timing for `keydown`, as a cross-check. | The browser only reports events of 16 ms or more, in steps of 8. |
| `longFrames`, `longTasks` | Number of long animation frames; total time in tasks over 50 ms. | |

## Noise and threshold

Per metric: `X = max(2 × spread between the three session medians, 3 × √2 × standard error of the median inside the sessions, a floor of 0.2 ms, 1 point or 1 count)`. For bytes and requests, X is the spread, which is 0 when they repeat exactly. **Worse beyond noise** means that the median after exceeds the median before by more than the larger X of the two.

The spread is doubled because three sessions show only part of the real one; the second term covers three sessions that agree by luck. When X is over 20 % of the median (and over five floors) the table says `(wide)`: "same" then proves little, and that metric should not be the argument for merging.

The comparison has many metrics, so now and then one will cross its threshold by chance. That is the other reason to repeat before believing.

**Does it see a regression?** Tried on 2026-12-24 with the drags on the production build (3 sessions of 3 runs, busy machine):

- The same code measured twice: no metric crossed its threshold.
- The same code with 2 ms of extra work per pointer event (`--handicap 2`): `workMedian` and `busy` came out worse in the three drags. The frame intervals (`frameP95`, `over16`) did not move, which is why they do not suffice.
- With the CPU slowed 4 times, thresholds on that busy machine were too wide for any deciding metric to see it.

First load and typing have not been put to this test yet. `--handicap 2` with `--only load` or `--only typing` does it.

Known sources of noise: other programs, above all other labs (the dev server shares `apps/web/node_modules/.vite` with them); heat and battery; the server compiling the real font during and after a drag, which is part of what the designer lives with; garbage collection; and, in the first seconds, Chrome itself.

Not measured: Safari and Firefox, a 120 Hz screen (a frame there is 8.3 ms, half of what is allowed here), heavier typefaces such as `espina`, the other modes, memory, and a real network.

## Cross-check with the browser's own trace

Taken on 2026-12-24, production build, with the trace of the Chrome DevTools MCP in a visible Chrome shared with other work (2x screen, 120 Hz):

| | Trace | Same page, own instruments | Main insight |
| --- | --- | --- | --- |
| Load, 1st (new page) | LCP 2,023 ms (first byte 37, render delay 1,986) | 2,024 ms | render delay |
| Load, 2nd (cache ignored) | LCP 925 ms (first byte 37, render delay 888) | 928 ms | render delay; critical request chain 428 ms |
| Load, 3rd (cache ignored) | LCP 206 ms (first byte 2, render delay 204) | not read | render delay |
| Drag of the weight slider | INP 101 ms | 104 ms (Event Timing, steps of 8) | |

The two instruments agree on the same page. The first two loads are far from the harness, whose own browser gave 160 to 260 ms minutes apart, so the reason was looked for. The harness browser gave similar figures traced or not, and with a 2x screen; a visible window took about 1.6 times as long; and one load there, under a load average of 21, also stalled at 932 ms. The third load in the shared browser fell within the harness's range. So the slow ones came from that browser and the load on the machine at that moment, not from the measurement; which of the two weighed more was not separated.

The browser's raw trace was also recorded inside the harness browser during its own runs. LCP: within 4 ms in 18 of 18 loads. Main thread busy during a drag: 53.9 % in the trace and 53.6 % here (slider), 24.8 and 25.0 (point), 31.8 and 31.9 (margin). It also showed 8 dropped frames in the slider drag while the `requestAnimationFrame` timestamps showed none: `workMedian`, `workP95` and `late` were added for that reason.

## Results

<!-- results:start (written by measure.ts) -->

**1 session instead of 3: provisional, the spread and X mean little, and nothing can be decided with them.**

2026-12-24, commit 0468ecd. Apple silicon, 11 cores, Chrome 159.0.8154.113, Bun 1.3.10. Load average at the start of each session: 3.2. Sessions: 1; runs per session: load 2, drag 2, typing 2, throttled 2. It took 7.2 minutes.

Idle frame: 16.67, 16.67 ms. LCP element: span in .statusbar. Runs that never went quiet: 0. Runs repeated after an error: 0. Latest input event: 9.7 ms after its time.

### Bundle (exact bytes)

First visit: the entry files plus every built file asked for before the first letters, in 2 cold production loads.

| Total | Raw | Gzip | Brotli |
| --- | --- | --- | --- |
| firstVisitJs | 1,686,038 | 579,340 | 485,392 |
| firstVisitCss | 53,820 | 11,577 | 10,436 |
| firstVisitAll | 1,740,586 | 591,380 | 496,155 |
| eagerJs | 1,209,317 | 415,717 | 346,347 |
| eagerCss | 53,820 | 11,577 | 10,436 |
| eagerAll | 1,263,865 | 427,757 | 357,110 |
| allJs | 4,472,568 | 1,551,425 | 1,311,968 |

| File | Role | Raw | Gzip | Brotli |
| --- | --- | --- | --- | --- |
| `assets/index.js` | entry | 1,209,317 | 415,717 | 346,347 |
| `assets/index.css` | entry | 53,820 | 11,577 | 10,436 |
| `index.html` | entry | 728 | 463 | 327 |
| `assets/font.worker.js` | first-visit | 476,721 | 163,623 | 139,045 |
| `assets/lettering.worker.js` | lazy | 591,287 | 207,981 | 176,353 |
| `assets/criadero.worker.js` | lazy | 587,684 | 206,259 | 175,136 |
| `assets/fitness.worker.js` | lazy | 556,598 | 194,132 | 164,827 |
| `assets/judge.worker.js` | lazy | 524,795 | 181,165 | 154,460 |
| `assets/complete.worker.js` | lazy | 507,875 | 175,686 | 149,578 |
| `assets/Release.js` | lazy | 18,291 | 6,862 | 6,222 |

### preview, load.cold

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **fcp** (wide) | ms | 96 | 92.8 | 99.2 | 4.2 % | 96 | 0 | 22.3 |
| **lcp** | ms | 148 | 148 | 148 | 0.0 % | 148 | 0 | 0.2 |
| **usable** (wide) | ms | 224 | 215 | 232 | 4.7 % | 224 | 0 | 58.5 |
| **script** | ms | 103 | 103 | 103 | 0.4 % | 103 | 0 | 2.1 |
| mainThread | ms | 157 | 157 | 157 | 0.3 % | 157 | 0 | 2.9 |
| transferred | bytes | 482,591 | 482,591 | 482,591 | 0.0 % | 482,591 | 0 | 0 |
| requests | requests | 11 | 11 | 11 | 0.0 % | 11 | 0 | 0 |

### preview, load.warm

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **fcp** (wide) | ms | 64 | 51.2 | 76.8 | 25.0 % | 64 | 0 | 89.2 |
| **lcp** (wide) | ms | 88 | 81.6 | 94.4 | 9.1 % | 88 | 0 | 44.6 |
| **usable** (wide) | ms | 162 | 136 | 187 | 19.8 % | 162 | 0 | 178 |
| **script** (wide) | ms | 50.7 | 48.3 | 53.1 | 6.0 % | 50.7 | 0 | 16.9 |
| mainThread | ms | 105 | 90.4 | 120 | 17.6 % | 105 | 0 | 104 |
| transferred | bytes | 53,037 | 53,037 | 53,037 | 0.0 % | 53,037 | 0 | 0 |
| requests | requests | 11 | 11 | 11 | 0.0 % | 11 | 0 | 0 |

### preview, drag.point

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| frameMedian | ms | 16.7 | 16.7 | 16.7 | 0.0 % | 16.7 | 0 | 0.2 |
| **frameP95** | ms | 16.7 | 16.7 | 16.7 | 0.0 % | 16.7 | 0 | 0.2 |
| frameMax | ms | 16.8 | 16.8 | 16.8 | 0.0 % | 16.8 | 0 | 0.2 |
| **over16** | % | 0 | 0 | 0 | 0.0 % | 0 | 0 | 1 |
| over33 | % | 0 | 0 | 0 | 0.0 % | 0 | 0 | 1 |
| **workMedian** | ms | 3 | 2.9 | 3.2 | 4.9 % | 3 | 0 | 0.8 |
| **workP95** | ms | 4 | 3.9 | 4.1 | 2.5 % | 4 | 0 | 0.6 |
| **late** | % | 0 | 0 | 0 | 0.0 % | 0 | 0 | 1 |
| **inputMedian** (wide) | ms | 15.3 | 13.8 | 16.8 | 12.4 % | 15.3 | 0 | 10.6 |
| inputP95 | ms | 19.3 | 19.2 | 19.3 | 0.3 % | 19.3 | 0 | 0.3 |
| **busy** | % | 23.8 | 23.1 | 24.4 | 3.2 % | 23.8 | 0 | 4.2 |
| longFrames | count | 0 | 0 | 0 | 0.0 % | 0 | 0 | 1 |
| longTasks | ms | 0 | 0 | 0 | 0.0 % | 0 | 0 | 0.2 |

### preview, drag.slider

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| frameMedian | ms | 16.7 | 16.7 | 16.7 | 0.0 % | 16.7 | 0 | 0.2 |
| **frameP95** | ms | 16.8 | 16.8 | 16.8 | 0.0 % | 16.8 | 0 | 0.2 |
| frameMax | ms | 16.8 | 16.8 | 16.8 | 0.0 % | 16.8 | 0 | 0.2 |
| **over16** | % | 0 | 0 | 0 | 0.0 % | 0 | 0 | 1 |
| over33 | % | 0 | 0 | 0 | 0.0 % | 0 | 0 | 1 |
| **workMedian** | ms | 5.8 | 5.8 | 5.9 | 0.9 % | 5.8 | 0 | 0.3 |
| **workP95** | ms | 18.4 | 18.4 | 18.5 | 0.2 % | 18.4 | 0 | 0.2 |
| **late** | % | 9.6 | 9 | 10.3 | 8.6 % | 9.6 | 0 | 4.6 |
| **inputMedian** | ms | 16.4 | 16.2 | 16.6 | 1.2 % | 16.4 | 0 | 1.1 |
| inputP95 | ms | 27.7 | 27.4 | 28 | 1.3 % | 27.7 | 0 | 2 |
| **busy** | % | 74.1 | 73.4 | 74.7 | 1.1 % | 74.1 | 0 | 4.5 |
| longFrames | count | 0 | 0 | 0 | 0.0 % | 0 | 0 | 1 |
| longTasks | ms | 0 | 0 | 0 | 0.0 % | 0 | 0 | 0.2 |

### preview, drag.margin

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| frameMedian | ms | 16.7 | 16.7 | 16.7 | 0.0 % | 16.7 | 0 | 0.2 |
| **frameP95** | ms | 16.7 | 16.7 | 16.7 | 0.0 % | 16.7 | 0 | 0.2 |
| frameMax | ms | 16.8 | 16.8 | 16.8 | 0.0 % | 16.8 | 0 | 0.2 |
| **over16** | % | 0 | 0 | 0 | 0.0 % | 0 | 0 | 1 |
| over33 | % | 0 | 0 | 0 | 0.0 % | 0 | 0 | 1 |
| **workMedian** (wide) | ms | 4.8 | 4.5 | 5 | 5.3 % | 4.8 | 0 | 1.4 |
| **workP95** (wide) | ms | 6.6 | 6.3 | 6.9 | 6.1 % | 6.6 | 0 | 2.3 |
| **late** | % | 0 | 0 | 0 | 0.0 % | 0 | 0 | 1 |
| **inputMedian** (wide) | ms | 16.6 | 15.5 | 17.8 | 8.7 % | 16.6 | 0 | 8.1 |
| inputP95 | ms | 19.8 | 19.2 | 20.4 | 3.5 % | 19.8 | 0 | 3.9 |
| **busy** (wide) | % | 35.1 | 33.5 | 36.6 | 5.6 % | 35.1 | 0 | 10.9 |
| longFrames | count | 0 | 0 | 0 | 0.0 % | 0 | 0 | 1 |
| longTasks | ms | 0 | 0 | 0 | 0.0 % | 0 | 0 | 0.2 |

### preview, typing.tester

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **keyMedian** | ms | 25.4 | 25.3 | 25.5 | 0.6 % | 25.4 | 0 | 0.8 |
| **keyP95** | ms | 32.9 | 32.8 | 32.9 | 0.2 % | 32.9 | 0 | 0.3 |
| keyMax | ms | 33.6 | 33.5 | 33.7 | 0.3 % | 33.6 | 0 | 0.6 |
| **mainPerKey** (wide) | ms | 8.9 | 7.9 | 9.8 | 13.8 % | 8.9 | 0 | 6.8 |
| slowEvents | count | 82.5 | 76.5 | 88.5 | 9.1 % | 82.5 | 0 | 41.8 |
| eventP95 | ms | 24 | 24 | 24 | 0.0 % | 24 | 0 | 0.2 |
| longFrames | count | 0 | 0 | 0 | 0.0 % | 0 | 0 | 1 |
| longTasks | ms | 0 | 0 | 0 | 0.0 % | 0 | 0 | 0.2 |

### preview, typing.lettering

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **keyMedian** | ms | 25.3 | 25.2 | 25.4 | 0.5 % | 25.3 | 0 | 0.7 |
| **keyP95** | ms | 33 | 32.8 | 33.2 | 0.6 % | 33 | 0 | 1.1 |
| keyMax | ms | 33.9 | 33.9 | 33.9 | 0.0 % | 33.9 | 0 | 0.2 |
| **mainPerKey** | ms | 2.5 | 2.5 | 2.5 | 1.0 % | 2.5 | 0 | 0.2 |
| slowEvents | count | 49 | 48.2 | 49.8 | 2.0 % | 49 | 0 | 5.6 |
| eventP95 | ms | 16 | 16 | 16 | 0.0 % | 16 | 0 | 0.2 |
| longFrames | count | 0 | 0 | 0 | 0.0 % | 0 | 0 | 1 |
| longTasks | ms | 0 | 0 | 0 | 0.0 % | 0 | 0 | 0.2 |

### preview, typing.palette

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **keyMedian** | ms | 25.5 | 25.3 | 25.6 | 0.7 % | 25.5 | 0 | 1 |
| **keyP95** | ms | 32.7 | 32.5 | 32.9 | 0.8 % | 32.7 | 0 | 1.4 |
| keyMax | ms | 33.9 | 33.7 | 34.1 | 0.9 % | 33.9 | 0 | 1.7 |
| **mainPerKey** (wide) | ms | 8.8 | 8.3 | 9.4 | 7.3 % | 8.8 | 0 | 3.6 |
| slowEvents | count | 94 | 88.4 | 99.6 | 7.4 % | 94 | 0 | 39 |
| eventP95 | ms | 24 | 24 | 24 | 0.0 % | 24 | 0 | 0.2 |
| longFrames | count | 0 | 0 | 0 | 0.0 % | 0 | 0 | 1 |
| longTasks | ms | 0 | 0 | 0 | 0.0 % | 0 | 0 | 0.2 |

### preview-4x, drag.point

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| frameMedian | ms | 16.7 | 16.7 | 16.7 | 0.0 % | 16.7 | 0 | 0.2 |
| **frameP95** | ms | 16.7 | 16.7 | 16.7 | 0.0 % | 16.7 | 0 | 0.2 |
| frameMax | ms | 16.8 | 16.8 | 16.8 | 0.0 % | 16.8 | 0 | 0.2 |
| **over16** | % | 0 | 0 | 0 | 0.0 % | 0 | 0 | 1 |
| over33 | % | 0 | 0 | 0 | 0.0 % | 0 | 0 | 1 |
| **workMedian** | ms | 8.4 | 8.3 | 8.7 | 3.0 % | 8.4 | 0 | 1.4 |
| **workP95** (wide) | ms | 18.2 | 15.2 | 21.2 | 20.4 % | 18.2 | 0 | 20.7 |
| **late** (wide) | % | 4.7 | 3.1 | 6.2 | 41.4 % | 4.7 | 0 | 10.8 |
| **inputMedian** | ms | 20 | 20 | 20 | 0.2 % | 20 | 0 | 0.3 |
| inputP95 | ms | 27.4 | 25.1 | 29.7 | 10.5 % | 27.4 | 0 | 16 |
| **busy** | % | 61.2 | 60.1 | 62.3 | 2.2 % | 61.2 | 0 | 7.5 |
| longFrames | count | 0 | 0 | 0 | 0.0 % | 0 | 0 | 1 |
| longTasks | ms | 0 | 0 | 0 | 0.0 % | 0 | 0 | 0.2 |

### preview-4x, drag.slider

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| frameMedian | ms | 16.7 | 16.7 | 16.7 | 0.0 % | 16.7 | 0 | 0.2 |
| **frameP95** | ms | 66.7 | 66.7 | 66.7 | 0.0 % | 66.7 | 0 | 0.2 |
| frameMax | ms | 91.7 | 85 | 98.3 | 9.1 % | 91.7 | 0 | 46.5 |
| **over16** | % | 34.6 | 33.6 | 35.5 | 3.6 % | 34.6 | 0 | 6.8 |
| over33 | % | 33 | 32.7 | 33.3 | 1.1 % | 33 | 0 | 2 |
| **workMedian** (wide) | ms | 25.8 | 25 | 26.6 | 4.0 % | 25.8 | 0 | 5.7 |
| **workP95** | ms | 93.6 | 92.7 | 94.4 | 1.1 % | 93.6 | 0 | 5.9 |
| **late** | % | 58.8 | 58.3 | 59.3 | 1.0 % | 58.8 | 0 | 3.4 |
| **inputMedian** (wide) | ms | 25.7 | 23.3 | 28 | 11.4 % | 25.7 | 0 | 16.3 |
| inputP95 | ms | 100 | 99.6 | 101 | 0.9 % | 100 | 0 | 4.9 |
| **busy** | % | 98.8 | 98.8 | 98.8 | 0.0 % | 98.8 | 0 | 1 |
| longFrames | count | 32 | 31.2 | 32.8 | 3.1 % | 32 | 0 | 5.6 |
| longTasks | ms | 2088 | 2051 | 2125 | 2.2 % | 2088 | 0 | 256 |

### preview-4x, drag.margin

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| frameMedian | ms | 16.7 | 16.7 | 16.7 | 0.0 % | 16.7 | 0 | 0.2 |
| **frameP95** | ms | 33.4 | 33.3 | 33.4 | 0.1 % | 33.4 | 0 | 0.3 |
| frameMax | ms | 41.7 | 35.1 | 48.3 | 19.9 % | 41.7 | 0 | 46.3 |
| **over16** (wide) | % | 12.2 | 10.2 | 14.2 | 20.3 % | 12.2 | 0 | 13.8 |
| over33 | % | 0.3 | 0.1 | 0.6 | 100.0 % | 0.3 | 0 | 1.8 |
| **workMedian** (wide) | ms | 37.5 | 27.9 | 47 | 31.8 % | 37.5 | 0 | 66.5 |
| **workP95** (wide) | ms | 224 | 187 | 261 | 20.6 % | 224 | 0 | 257 |
| **late** (wide) | % | 68.4 | 62.4 | 74.4 | 11.0 % | 68.4 | 0 | 42.1 |
| **inputMedian** (wide) | ms | 44.8 | 34.2 | 55.4 | 29.6 % | 44.8 | 0 | 74 |
| inputP95 | ms | 230 | 192 | 269 | 21.0 % | 230 | 0 | 270 |
| **busy** (wide) | % | 89.7 | 86.9 | 92.5 | 3.9 % | 89.7 | 0 | 19.5 |
| longFrames | count | 0 | 0 | 0 | 0.0 % | 0 | 0 | 1 |
| longTasks | ms | 0 | 0 | 0 | 0.0 % | 0 | 0 | 0.2 |

### preview-4x, typing.tester

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **keyMedian** | ms | 25.3 | 25.3 | 25.4 | 0.3 % | 25.3 | 0 | 0.4 |
| **keyP95** | ms | 32.9 | 32.8 | 32.9 | 0.1 % | 32.9 | 0 | 0.3 |
| keyMax | ms | 33.8 | 33.8 | 33.8 | 0.0 % | 33.8 | 0 | 0.2 |
| **mainPerKey** (wide) | ms | 13.8 | 13.2 | 14.4 | 5.5 % | 13.8 | 0 | 4.2 |
| slowEvents | count | 92.5 | 88.1 | 96.9 | 5.9 % | 92.5 | 0 | 30.7 |
| eventP95 | ms | 24 | 24 | 24 | 0.0 % | 24 | 0 | 0.2 |
| longFrames | count | 0 | 0 | 0 | 0.0 % | 0 | 0 | 1 |
| longTasks | ms | 0 | 0 | 0 | 0.0 % | 0 | 0 | 0.2 |

### preview-4x, typing.lettering

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **keyMedian** | ms | 25.7 | 25.6 | 25.9 | 0.7 % | 25.7 | 0 | 1 |
| **keyP95** | ms | 33.3 | 33.1 | 33.4 | 0.5 % | 33.3 | 0 | 0.9 |
| keyMax | ms | 35 | 34.4 | 35.6 | 2.3 % | 35 | 0 | 4.5 |
| **mainPerKey** (wide) | ms | 9.7 | 9.1 | 10.2 | 6.9 % | 9.7 | 0 | 3.7 |
| slowEvents | count | 63 | 60.6 | 65.4 | 4.8 % | 63 | 0 | 16.7 |
| eventP95 | ms | 16 | 16 | 16 | 0.0 % | 16 | 0 | 0.2 |
| longFrames | count | 0 | 0 | 0 | 0.0 % | 0 | 0 | 1 |
| longTasks | ms | 0 | 0 | 0 | 0.0 % | 0 | 0 | 0.2 |

### preview-4x, typing.palette

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **keyMedian** | ms | 24.9 | 24.9 | 25 | 0.2 % | 24.9 | 0 | 0.3 |
| **keyP95** | ms | 32.7 | 32.6 | 32.7 | 0.2 % | 32.7 | 0 | 0.3 |
| keyMax | ms | 33.9 | 33.6 | 34 | 0.7 % | 33.9 | 0 | 1.4 |
| **mainPerKey** | ms | 12.3 | 12.2 | 12.5 | 1.5 % | 12.3 | 0 | 1 |
| slowEvents | count | 97.5 | 96.3 | 98.7 | 1.5 % | 97.5 | 0 | 8.4 |
| eventP95 | ms | 24 | 24 | 24 | 0.0 % | 24 | 0 | 0.2 |
| longFrames | count | 0 | 0 | 0 | 0.0 % | 0 | 0 | 1 |
| longTasks | ms | 0 | 0 | 0 | 0.0 % | 0 | 0 | 0.2 |

### dev, load.cold

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **fcp** (wide) | ms | 198 | 180 | 216 | 11.1 % | 198 | 0 | 123 |
| **lcp** (wide) | ms | 278 | 257 | 299 | 9.4 % | 278 | 0 | 145 |
| **usable** (wide) | ms | 452 | 418 | 487 | 9.6 % | 452 | 0 | 242 |
| **script** (wide) | ms | 241 | 234 | 249 | 3.9 % | 241 | 0 | 52.9 |
| mainThread | ms | 337 | 322 | 351 | 5.4 % | 337 | 0 | 102 |
| transferred | bytes | 13,788,731 | 13,788,731 | 13,788,731 | 0.0 % | 13,788,731 | 0 | 0 |
| requests | requests | 248 | 248 | 248 | 0.0 % | 248 | 0 | 0 |

### dev, load.warm

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **fcp** (wide) | ms | 138 | 120 | 156 | 15.9 % | 138 | 0 | 123 |
| **lcp** (wide) | ms | 216 | 197 | 235 | 11.1 % | 216 | 0 | 134 |
| **usable** (wide) | ms | 383 | 358 | 409 | 8.3 % | 383 | 0 | 178 |
| **script** | ms | 198 | 195 | 200 | 1.8 % | 198 | 0 | 19.3 |
| mainThread | ms | 318 | 302 | 333 | 6.2 % | 318 | 0 | 110 |
| transferred | bytes | 141,637 | 141,637 | 141,637 | 0.0 % | 141,637 | 0 | 0 |
| requests | requests | 248 | 248 | 248 | 0.0 % | 248 | 0 | 0 |

### dev, drag.point

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| frameMedian | ms | 16.7 | 16.7 | 16.7 | 0.0 % | 16.7 | 0 | 0.2 |
| **frameP95** | ms | 16.8 | 16.7 | 16.8 | 0.3 % | 16.8 | 0 | 0.3 |
| frameMax | ms | 16.8 | 16.8 | 16.8 | 0.0 % | 16.8 | 0 | 0.2 |
| **over16** | % | 0 | 0 | 0 | 0.0 % | 0 | 0 | 1 |
| over33 | % | 0 | 0 | 0 | 0.0 % | 0 | 0 | 1 |
| **workMedian** | ms | 5.2 | 5.1 | 5.2 | 1.0 % | 5.2 | 0 | 0.3 |
| **workP95** | ms | 16.8 | 16.7 | 16.9 | 0.6 % | 16.8 | 0 | 0.5 |
| **late** | % | 6 | 6 | 6 | 0.0 % | 6 | 0 | 1 |
| **inputMedian** | ms | 18.8 | 18.5 | 19 | 1.9 % | 18.8 | 0 | 2 |
| inputP95 | ms | 27.3 | 25.5 | 29.1 | 8.1 % | 27.3 | 0 | 12.4 |
| **busy** | % | 47.9 | 46.9 | 49 | 2.7 % | 47.9 | 0 | 7.3 |
| longFrames | count | 0 | 0 | 0 | 0.0 % | 0 | 0 | 1 |
| longTasks | ms | 0 | 0 | 0 | 0.0 % | 0 | 0 | 0.2 |

### dev, drag.slider

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| frameMedian | ms | 16.7 | 16.7 | 16.7 | 0.0 % | 16.7 | 0 | 0.2 |
| **frameP95** | ms | 16.8 | 16.8 | 16.8 | 0.0 % | 16.8 | 0 | 0.2 |
| frameMax | ms | 33.4 | 33.4 | 33.4 | 0.0 % | 33.4 | 0 | 0.2 |
| **over16** | % | 2.6 | 1.9 | 3.3 | 34.3 % | 2.6 | 0 | 4.9 |
| over33 | % | 0 | 0 | 0 | 0.0 % | 0 | 0 | 1 |
| **workMedian** | ms | 13 | 12.8 | 13.2 | 2.1 % | 13 | 0 | 1.5 |
| **workP95** (wide) | ms | 61.4 | 58.6 | 64.2 | 5.7 % | 61.4 | 0 | 19.7 |
| **late** | % | 37.1 | 37 | 37.2 | 0.4 % | 37.1 | 0 | 1 |
| **inputMedian** | ms | 21.8 | 21.6 | 22 | 1.0 % | 21.8 | 0 | 1.3 |
| inputP95 | ms | 68.2 | 64.6 | 71.7 | 6.5 % | 68.2 | 0 | 24.8 |
| **busy** | % | 89.4 | 89.2 | 89.5 | 0.2 % | 89.4 | 0 | 1.1 |
| longFrames | count | 0 | 0 | 0 | 0.0 % | 0 | 0 | 1 |
| longTasks | ms | 0 | 0 | 0 | 0.0 % | 0 | 0 | 0.2 |

### dev, drag.margin

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| frameMedian | ms | 16.7 | 16.7 | 16.7 | 0.0 % | 16.7 | 0 | 0.2 |
| **frameP95** | ms | 16.8 | 16.8 | 16.8 | 0.0 % | 16.8 | 0 | 0.2 |
| frameMax | ms | 33.3 | 33.3 | 33.3 | 0.0 % | 33.3 | 0 | 0.2 |
| **over16** | % | 1.1 | 1.1 | 1.1 | 0.3 % | 1.1 | 0 | 1 |
| over33 | % | 0 | 0 | 0 | 0.0 % | 0 | 0 | 1 |
| **workMedian** | ms | 7.5 | 7.3 | 7.7 | 3.0 % | 7.5 | 0 | 1.3 |
| **workP95** (wide) | ms | 49.3 | 43.3 | 55.4 | 15.4 % | 49.3 | 0 | 42.4 |
| **late** | % | 10 | 10 | 10.1 | 0.3 % | 10 | 0 | 1 |
| **inputMedian** | ms | 17.5 | 17.3 | 17.7 | 1.6 % | 17.5 | 0 | 1.5 |
| inputP95 | ms | 50.1 | 46.2 | 54 | 9.7 % | 50.1 | 0 | 27.2 |
| **busy** | % | 55.4 | 55 | 55.9 | 1.0 % | 55.4 | 0 | 3 |
| longFrames | count | 0 | 0 | 0 | 0.0 % | 0 | 0 | 1 |
| longTasks | ms | 0 | 0 | 0 | 0.0 % | 0 | 0 | 0.2 |

### dev, typing.tester

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **keyMedian** | ms | 25.8 | 25.8 | 25.8 | 0.0 % | 25.8 | 0 | 0.2 |
| **keyP95** | ms | 32.8 | 32.8 | 32.8 | 0.0 % | 32.8 | 0 | 0.2 |
| keyMax | ms | 44 | 39 | 49.1 | 14.4 % | 44 | 0 | 35.4 |
| **mainPerKey** (wide) | ms | 13.7 | 12.5 | 14.9 | 11.2 % | 13.7 | 0 | 8.6 |
| slowEvents | count | 92.5 | 85.7 | 99.3 | 9.2 % | 92.5 | 0 | 47.4 |
| eventP95 | ms | 20 | 16.8 | 23.2 | 20.0 % | 20 | 0 | 22.3 |
| longFrames | count | 0.5 | 0.1 | 0.9 | 100.0 % | 0.5 | 0 | 2.8 |
| longTasks | ms | 0 | 0 | 0 | 0.0 % | 0 | 0 | 0.2 |

### dev, typing.lettering

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **keyMedian** | ms | 25.1 | 24.8 | 25.4 | 1.4 % | 25.1 | 0 | 2 |
| **keyP95** | ms | 32.6 | 32.5 | 32.6 | 0.2 % | 32.6 | 0 | 0.3 |
| keyMax | ms | 33.5 | 33.5 | 33.6 | 0.1 % | 33.5 | 0 | 0.3 |
| **mainPerKey** (wide) | ms | 10.7 | 10.3 | 11.1 | 4.8 % | 10.7 | 0 | 2.9 |
| slowEvents | count | 61.5 | 53.1 | 69.9 | 17.1 % | 61.5 | 0 | 58.5 |
| eventP95 | ms | 16 | 16 | 16 | 0.0 % | 16 | 0 | 0.2 |
| longFrames | count | 0 | 0 | 0 | 0.0 % | 0 | 0 | 1 |
| longTasks | ms | 0 | 0 | 0 | 0.0 % | 0 | 0 | 0.2 |

### dev, typing.palette

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **keyMedian** | ms | 26 | 25.9 | 26.1 | 0.4 % | 26 | 0 | 0.6 |
| **keyP95** (wide) | ms | 35.8 | 33.8 | 37.8 | 6.9 % | 35.8 | 0 | 13.8 |
| keyMax | ms | 41.8 | 38.9 | 44.7 | 8.6 % | 41.8 | 0 | 20.1 |
| **mainPerKey** (wide) | ms | 13 | 12.1 | 13.9 | 8.6 % | 13 | 0 | 6.2 |
| slowEvents | count | 92.5 | 89.7 | 95.3 | 3.8 % | 92.5 | 0 | 19.5 |
| eventP95 | ms | 33 | 32.2 | 33.8 | 3.0 % | 33 | 0 | 5.6 |
| longFrames | count | 0 | 0 | 0 | 0.0 % | 0 | 0 | 1 |
| longTasks | ms | 0 | 0 | 0 | 0.0 % | 0 | 0 | 0.2 |

### dev-4x, drag.point

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| frameMedian | ms | 41.8 | 35.1 | 48.4 | 19.8 % | 41.8 | 0 | 46 |
| **frameP95** (wide) | ms | 179 | 169 | 188 | 6.7 % | 179 | 0 | 67.2 |
| frameMax | ms | 492 | 458 | 525 | 8.5 % | 492 | 0 | 232 |
| **over16** (wide) | % | 88.2 | 85.1 | 91.3 | 4.4 % | 88.2 | 0 | 21.7 |
| over33 | % | 56.1 | 50.4 | 61.7 | 12.6 % | 56.1 | 0 | 39.4 |
| **workMedian** (wide) | ms | 83.5 | 74 | 92.9 | 14.2 % | 83.5 | 0 | 66 |
| **workP95** (wide) | ms | 647 | 583 | 711 | 12.4 % | 647 | 0 | 448 |
| **late** | % | 97.4 | 95.3 | 99.5 | 2.7 % | 97.4 | 0 | 14.7 |
| **inputMedian** (wide) | ms | 89.7 | 81.4 | 98 | 11.6 % | 89.7 | 0 | 58 |
| inputP95 | ms | 677 | 611 | 742 | 12.2 % | 677 | 0 | 459 |
| **busy** | % | 94.3 | 94.2 | 94.4 | 0.1 % | 94.3 | 0 | 1 |
| longFrames | count | 14.5 | 14.1 | 14.9 | 3.4 % | 14.5 | 0 | 2.8 |
| longTasks | ms | 63 | 63 | 63 | 0.0 % | 63 | 0 | 0.2 |

### dev-4x, drag.slider

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| frameMedian | ms | 33.4 | 33.4 | 33.4 | 0.1 % | 33.4 | 0 | 0.2 |
| **frameP95** | ms | 133 | 133 | 133 | 0.0 % | 133 | 0 | 0.2 |
| frameMax | ms | 542 | 535 | 548 | 1.5 % | 542 | 0 | 46.3 |
| **over16** (wide) | % | 75.8 | 71.2 | 80.5 | 7.7 % | 75.8 | 0 | 32.4 |
| over33 | % | 35.3 | 31.6 | 39.1 | 13.3 % | 35.3 | 0 | 26.2 |
| **workMedian** | ms | 72.2 | 70.8 | 73.6 | 2.5 % | 72.2 | 0 | 10 |
| **workP95** (wide) | ms | 547 | 530 | 564 | 3.9 % | 547 | 0 | 120 |
| **late** | % | 96 | 95.9 | 96.1 | 0.1 % | 96 | 0 | 1 |
| **inputMedian** | ms | 77.1 | 76 | 78.2 | 1.8 % | 77.1 | 0 | 7.8 |
| inputP95 | ms | 569 | 551 | 588 | 4.1 % | 569 | 0 | 130 |
| **busy** | % | 95.3 | 95.2 | 95.4 | 0.2 % | 95.3 | 0 | 1 |
| longFrames | count | 10.5 | 9.3 | 11.7 | 14.3 % | 10.5 | 0 | 8.4 |
| longTasks | ms | 1083 | 1037 | 1129 | 5.4 % | 1083 | 0 | 323 |

### dev-4x, drag.margin

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| frameMedian | ms | 83.3 | 70 | 96.8 | 20.1 % | 83.3 | 0 | 93.3 |
| **frameP95** (wide) | ms | 485 | 387 | 584 | 25.3 % | 485 | 0 | 685 |
| frameMax | ms | 633 | 593 | 673 | 7.9 % | 633 | 0 | 278 |
| **over16** | % | 94 | 93.5 | 94.6 | 0.7 % | 94 | 0 | 3.9 |
| over33 | % | 89 | 84.5 | 93.6 | 6.4 % | 89 | 0 | 31.8 |
| **workMedian** (wide) | ms | 436 | 188 | 685 | 71.2 % | 436 | 0 | 1730 |
| **workP95** (wide) | ms | 1241 | 876 | 1606 | 36.7 % | 1241 | 0 | 2541 |
| **late** | % | 100 | 100 | 100 | 0.0 % | 100 | 0 | 1 |
| **inputMedian** (wide) | ms | 444 | 194 | 694 | 70.3 % | 444 | 0 | 1738 |
| inputP95 | ms | 1253 | 907 | 1598 | 34.5 % | 1253 | 0 | 2407 |
| **busy** | % | 96.6 | 96.5 | 96.6 | 0.1 % | 96.6 | 0 | 1 |
| longFrames | count | 16.5 | 16.1 | 16.9 | 3.0 % | 16.5 | 0 | 2.8 |
| longTasks | ms | 488 | 420 | 556 | 17.4 % | 488 | 0 | 474 |

### dev-4x, typing.tester

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **keyMedian** | ms | 39.9 | 39.2 | 40.5 | 2.0 % | 39.9 | 0 | 4.5 |
| **keyP95** (wide) | ms | 58.9 | 56.9 | 60.8 | 4.2 % | 58.9 | 0 | 13.7 |
| keyMax | ms | 65.5 | 62 | 69.1 | 6.8 % | 65.5 | 0 | 24.8 |
| **mainPerKey** | ms | 42.5 | 41.5 | 43.4 | 2.8 % | 42.5 | 0 | 6.6 |
| slowEvents | count | 121 | 121 | 121 | 0.0 % | 121 | 0 | 1 |
| eventP95 | ms | 60 | 56.8 | 63.2 | 6.7 % | 60 | 0 | 22.3 |
| longFrames | count | 29.5 | 27.5 | 31.5 | 8.5 % | 29.5 | 0 | 13.9 |
| longTasks | ms | 207 | 81.4 | 333 | 75.8 % | 207 | 0 | 875 |

### dev-4x, typing.lettering

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **keyMedian** | ms | 47.5 | 47.2 | 47.7 | 0.7 % | 47.5 | 0 | 2 |
| **keyP95** | ms | 58.4 | 58.1 | 58.6 | 0.5 % | 58.4 | 0 | 1.6 |
| keyMax | ms | 138 | 137 | 138 | 0.3 % | 138 | 0 | 2 |
| **mainPerKey** | ms | 44.6 | 44.3 | 44.9 | 0.8 % | 44.6 | 0 | 2 |
| slowEvents | count | 135 | 135 | 135 | 0.0 % | 135 | 0 | 1 |
| eventP95 | ms | 56 | 56 | 56 | 0.0 % | 56 | 0 | 0.2 |
| longFrames | count | 63 | 61.4 | 64.6 | 3.2 % | 63 | 0 | 11.1 |
| longTasks | ms | 352 | 351 | 352 | 0.1 % | 352 | 0 | 2.8 |

### dev-4x, typing.palette

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **keyMedian** | ms | 27.9 | 27.9 | 28 | 0.3 % | 27.9 | 0 | 0.4 |
| **keyP95** | ms | 111 | 108 | 115 | 3.6 % | 111 | 0 | 22.3 |
| keyMax | ms | 140 | 134 | 146 | 5.2 % | 140 | 0 | 40.7 |
| **mainPerKey** (wide) | ms | 32.7 | 30.9 | 34.5 | 6.9 % | 32.7 | 0 | 12.6 |
| slowEvents | count | 133 | 131 | 135 | 1.9 % | 133 | 0 | 13.9 |
| eventP95 | ms | 72 | 65.6 | 78.4 | 11.1 % | 72 | 0 | 44.6 |
| longFrames | count | 19 | 19 | 19 | 0.0 % | 19 | 0 | 1 |
| longTasks | ms | 558 | 416 | 699 | 31.7 % | 558 | 0 | 984 |

<!-- results:end -->
