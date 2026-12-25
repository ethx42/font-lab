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

**Taken on a busy machine: provisional, do not use it to decide a merge. Take it again on a quiet one.**

2026-12-25, commit f4335bb. Apple silicon, 11 cores, Chrome 159.0.8154.113, Bun 1.3.10. Load average at the start of each session: 9.8, 2.6, 2.6. Sessions: 3; runs per session: load 15, drag 10, typing 10, throttled 3. It took 65.4 minutes.

Idle frame: 16.67, 16.67, 16.67, 16.67, 16.66, 16.67 ms. LCP element: span in .statusbar. Runs that never went quiet: 0. Runs repeated after an error: 0. Latest input event: 51.2 ms after its time.

### Bundle (exact bytes)

First visit: the entry files plus every built file asked for before the first letters, in 45 cold production loads.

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
| **fcp** | ms | 88 | 84 | 96 | 8.5 % | 88 / 92 / 84 | 8 | 16 |
| **lcp** | ms | 128 | 124 | 145 | 8.2 % | 128 / 132 / 132 | 4 | 8 |
| **usable** | ms | 207 | 200 | 215 | 6.8 % | 205 / 209 / 207 | 4.4 | 8.8 |
| **script** | ms | 95.4 | 93.8 | 98.2 | 4.8 % | 94.9 / 96.4 / 94.3 | 2.1 | 4.2 |
| mainThread | ms | 144 | 140 | 152 | 6.5 % | 143 / 146 / 143 | 3.7 | 7.5 |
| transferred | bytes | 482,591 | 482,591 | 482,591 | 0.0 % | 482,591 / 482,591 / 482,591 | 0 | 0 |
| requests | requests | 11 | 11 | 11 | 0.0 % | 11 / 11 / 11 | 0 | 0 |

### preview, load.warm

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **fcp** | ms | 52 | 41.6 | 56 | 14.7 % | 56 / 52 / 52 | 4 | 8 |
| **lcp** | ms | 72 | 68 | 82.4 | 11.9 % | 72 / 72 / 72 | 0 | 0.2 |
| **usable** | ms | 153 | 138 | 157 | 7.8 % | 154 / 154 / 153 | 1.3 | 2.6 |
| **script** | ms | 52.5 | 48.3 | 54.3 | 5.5 % | 51.8 / 52.5 / 52.5 | 0.7 | 1.5 |
| mainThread | ms | 110 | 101 | 117 | 8.5 % | 110 / 112 / 109 | 2.6 | 5.2 |
| transferred | bytes | 53,037 | 53,037 | 53,037 | 0.0 % | 53,037 / 53,037 / 53,037 | 0 | 0 |
| requests | requests | 11 | 11 | 11 | 0.0 % | 11 / 11 / 11 | 0 | 0 |

### preview, drag.point

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| frameMedian | ms | 16.7 | 16.7 | 16.7 | 0.0 % | 16.7 / 16.7 / 16.7 | 0 | 0.2 |
| **frameP95** | ms | 16.8 | 16.7 | 16.8 | 0.3 % | 16.7 / 16.8 / 16.8 | 0.1 | 0.2 |
| frameMax | ms | 16.8 | 16.8 | 16.8 | 0.0 % | 16.8 / 16.8 / 16.8 | 0 | 0.2 |
| **over16** | % | 0 | 0 | 0 | 0.0 % | 0 / 0 / 0 | 0 | 1 |
| over33 | % | 0 | 0 | 0 | 0.0 % | 0 / 0 / 0 | 0 | 1 |
| **workMedian** (wide) | ms | 4 | 3.6 | 4.7 | 12.5 % | 4.6 / 4 / 3.8 | 0.8 | 1.6 |
| **workP95** (wide) | ms | 5.5 | 4.8 | 6.1 | 10.2 % | 5.7 / 5.2 / 5 | 0.8 | 1.5 |
| **late** | % | 0 | 0 | 0 | 374.2 % | 0 / 0 / 0 | 0 | 1 |
| **inputMedian** | ms | 14.3 | 13.7 | 17.8 | 11.2 % | 14.5 / 14.3 / 14.2 | 0.3 | 0.8 |
| inputP95 | ms | 19.7 | 19.3 | 20.3 | 3.6 % | 20.2 / 19.7 / 19.4 | 0.8 | 1.6 |
| **busy** | % | 27 | 23.6 | 29.9 | 9.8 % | 26.5 / 28.9 / 27 | 2.4 | 4.7 |
| longFrames | count | 0 | 0 | 0 | 0.0 % | 0 / 0 / 0 | 0 | 1 |
| longTasks | ms | 0 | 0 | 0 | 0.0 % | 0 / 0 / 0 | 0 | 0.2 |

### preview, drag.slider

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| frameMedian | ms | 16.7 | 16.7 | 16.7 | 0.0 % | 16.7 / 16.7 / 16.7 | 0 | 0.2 |
| **frameP95** | ms | 16.7 | 16.7 | 16.8 | 0.3 % | 16.7 / 16.7 / 16.8 | 0.1 | 0.2 |
| frameMax | ms | 16.8 | 16.8 | 33.2 | 29.5 % | 16.8 / 16.8 / 16.8 | 0 | 0.2 |
| **over16** | % | 0 | 0 | 0.5 | 255.0 % | 0 / 0 / 0 | 0 | 1 |
| over33 | % | 0 | 0 | 0 | 0.0 % | 0 / 0 / 0 | 0 | 1 |
| **workMedian** (wide) | ms | 6.2 | 5.5 | 6.6 | 8.2 % | 6.4 / 5.8 / 5.7 | 0.7 | 1.4 |
| **workP95** | ms | 17.9 | 16.8 | 20.1 | 7.2 % | 18.7 / 17.5 / 17.4 | 1.3 | 2.6 |
| **late** (wide) | % | 7.7 | 5.5 | 10.7 | 30.8 % | 8.7 / 7.7 / 6 | 2.7 | 5.4 |
| **inputMedian** | ms | 15.7 | 14.9 | 16.5 | 3.9 % | 15.8 / 15.9 / 15.3 | 0.6 | 1.1 |
| inputP95 | ms | 26.8 | 25.5 | 28 | 3.9 % | 27.5 / 26.8 / 26 | 1.5 | 3 |
| **busy** | % | 68.8 | 67.8 | 71.7 | 2.6 % | 68.7 / 70.8 / 67.9 | 2.9 | 5.8 |
| longFrames | count | 0 | 0 | 0 | 0.0 % | 0 / 0 / 0 | 0 | 1 |
| longTasks | ms | 0 | 0 | 0 | 0.0 % | 0 / 0 / 0 | 0 | 0.2 |

### preview, drag.margin

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| frameMedian | ms | 16.7 | 16.7 | 16.7 | 0.0 % | 16.7 / 16.7 / 16.7 | 0 | 0.2 |
| **frameP95** | ms | 16.7 | 16.7 | 16.8 | 0.3 % | 16.7 / 16.7 / 16.8 | 0.1 | 0.2 |
| frameMax | ms | 16.8 | 16.8 | 16.8 | 17.2 % | 16.8 / 16.8 / 16.8 | 0 | 0.2 |
| **over16** | % | 0 | 0 | 0 | 538.5 % | 0 / 0 / 0 | 0 | 1 |
| over33 | % | 0 | 0 | 0 | 0.0 % | 0 / 0 / 0 | 0 | 1 |
| **workMedian** (wide) | ms | 4.9 | 4.6 | 5.8 | 11.3 % | 5.5 / 4.9 / 4.7 | 0.8 | 1.7 |
| **workP95** (wide) | ms | 6.9 | 6.1 | 8 | 11.3 % | 7.8 / 6.7 / 6.7 | 1.1 | 2.2 |
| **late** | % | 0 | 0 | 0.5 | 200.0 % | 0 / 0 / 0 | 0 | 1 |
| **inputMedian** | ms | 15.5 | 15 | 16 | 3.7 % | 15.5 / 15.6 / 15.6 | 0 | 0.5 |
| inputP95 | ms | 19.4 | 18.7 | 20.8 | 4.4 % | 20.5 / 19.3 / 19.1 | 1.4 | 2.9 |
| **busy** | % | 34.3 | 28.1 | 37.6 | 10.5 % | 34 / 36.8 / 33.8 | 2.9 | 5.9 |
| longFrames | count | 0 | 0 | 0 | 0.0 % | 0 / 0 / 0 | 0 | 1 |
| longTasks | ms | 0 | 0 | 0 | 0.0 % | 0 / 0 / 0 | 0 | 0.2 |

### preview, typing.tester

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **keyMedian** | ms | 25.4 | 24.9 | 26 | 1.7 % | 25.7 / 25.5 / 25.2 | 0.5 | 1 |
| **keyP95** | ms | 32.9 | 32.6 | 33.3 | 0.9 % | 33.1 / 32.9 / 32.8 | 0.3 | 0.6 |
| keyMax | ms | 34 | 33.4 | 35.2 | 6.1 % | 34.8 / 33.6 / 33.8 | 1.1 | 2.3 |
| **mainPerKey** (wide) | ms | 14 | 11.1 | 15.2 | 17.8 % | 13.4 / 13.7 / 15 | 1.6 | 3.3 |
| slowEvents | count | 111 | 91 | 118 | 12.8 % | 110 / 109 / 113 | 4 | 8 |
| eventP95 | ms | 24 | 24 | 24.2 | 8.9 % | 24 / 24 / 24 | 0 | 0.2 |
| longFrames | count | 0 | 0 | 0 | 0.0 % | 0 / 0 / 0 | 0 | 1 |
| longTasks | ms | 0 | 0 | 0 | 0.0 % | 0 / 0 / 0 | 0 | 0.2 |

### preview, typing.lettering

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **keyMedian** | ms | 25.2 | 24.9 | 25.5 | 1.1 % | 25.3 / 25.1 / 25.2 | 0.1 | 0.3 |
| **keyP95** | ms | 32.6 | 32.3 | 32.9 | 0.9 % | 32.7 / 32.5 / 32.6 | 0.2 | 0.4 |
| keyMax | ms | 33.8 | 33.1 | 34.7 | 1.7 % | 34.2 / 33.4 / 33.6 | 0.8 | 1.6 |
| **mainPerKey** | ms | 2.3 | 2.2 | 2.7 | 7.4 % | 2.3 / 2.5 / 2.2 | 0.3 | 0.6 |
| slowEvents | count | 49 | 46 | 53 | 6.6 % | 52 / 49 / 48.5 | 3.5 | 7 |
| eventP95 | ms | 16 | 16 | 16 | 0.0 % | 16 / 16 / 16 | 0 | 0.2 |
| longFrames | count | 0 | 0 | 0 | 0.0 % | 0 / 0 / 0 | 0 | 1 |
| longTasks | ms | 0 | 0 | 0 | 0.0 % | 0 / 0 / 0 | 0 | 0.2 |

### preview, typing.palette

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **keyMedian** | ms | 25.4 | 24.9 | 25.7 | 1.4 % | 25.4 / 25.4 / 25.4 | 0.1 | 0.3 |
| **keyP95** | ms | 33 | 32.5 | 33.4 | 1.1 % | 33.1 / 32.7 / 32.9 | 0.4 | 0.8 |
| keyMax | ms | 34.1 | 33.6 | 37.6 | 4.4 % | 35.3 / 34 / 33.9 | 1.4 | 2.9 |
| **mainPerKey** | ms | 13.1 | 11.2 | 13.9 | 8.1 % | 12.6 / 13.6 / 13.2 | 0.9 | 1.9 |
| slowEvents | count | 124 | 110 | 130 | 6.7 % | 124 / 124 / 125 | 1 | 5.8 |
| eventP95 | ms | 24 | 24 | 24 | 0.0 % | 24 / 24 / 24 | 0 | 0.2 |
| longFrames | count | 0 | 0 | 0 | 0.0 % | 0 / 0 / 0 | 0 | 1 |
| longTasks | ms | 0 | 0 | 0 | 0.0 % | 0 / 0 / 0 | 0 | 0.2 |

### preview-4x, drag.point

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| frameMedian | ms | 16.7 | 16.7 | 16.7 | 0.0 % | 16.7 / 16.7 / 16.7 | 0 | 0.2 |
| **frameP95** | ms | 16.7 | 16.7 | 16.8 | 0.3 % | 16.7 / 16.7 / 16.7 | 0 | 0.2 |
| frameMax | ms | 16.8 | 16.8 | 16.8 | 0.0 % | 16.8 / 16.8 / 16.8 | 0 | 0.2 |
| **over16** | % | 0 | 0 | 0 | 0.0 % | 0 / 0 / 0 | 0 | 1 |
| over33 | % | 0 | 0 | 0 | 0.0 % | 0 / 0 / 0 | 0 | 1 |
| **workMedian** (wide) | ms | 7.1 | 6.5 | 8.2 | 9.4 % | 8.1 / 7.1 / 7.1 | 0.9 | 1.9 |
| **workP95** (wide) | ms | 12.5 | 11.3 | 13.9 | 9.3 % | 12.9 / 11.6 / 12.5 | 1.3 | 2.6 |
| **late** | % | 1.6 | 1.1 | 2.5 | 42.4 % | 1.6 / 1.6 / 1.6 | 0 | 1 |
| **inputMedian** | ms | 17.1 | 16.4 | 18.3 | 5.2 % | 17.9 / 17.1 / 17 | 0.9 | 1.8 |
| inputP95 | ms | 24 | 22.7 | 25.9 | 5.3 % | 25.2 / 23.1 / 24 | 2.1 | 4.1 |
| **busy** | % | 51 | 49.5 | 53.1 | 3.3 % | 49.8 / 51.3 / 51 | 1.4 | 3.9 |
| longFrames | count | 0 | 0 | 0 | 0.0 % | 0 / 0 / 0 | 0 | 1 |
| longTasks | ms | 0 | 0 | 0 | 0.0 % | 0 / 0 / 0 | 0 | 0.2 |

### preview-4x, drag.slider

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| frameMedian | ms | 16.7 | 16.7 | 16.7 | 0.0 % | 16.7 / 16.7 / 16.7 | 0 | 0.2 |
| **frameP95** (wide) | ms | 65.8 | 50.1 | 66.7 | 12.4 % | 66.6 / 59.2 / 65.8 | 7.4 | 14.8 |
| frameMax | ms | 83.3 | 66.8 | 83.4 | 8.7 % | 66.8 / 83.4 / 83.3 | 16.6 | 33.2 |
| **over16** | % | 34.6 | 32.1 | 37.6 | 6.6 % | 34.6 / 32.4 / 35.5 | 3.1 | 6.3 |
| over33 | % | 32.7 | 29.3 | 33.5 | 6.1 % | 33.3 / 29.5 / 32.7 | 3.8 | 7.6 |
| **workMedian** (wide) | ms | 21.3 | 19.9 | 24.3 | 8.4 % | 20.2 / 21.2 / 22.4 | 2.3 | 4.5 |
| **workP95** | ms | 77.2 | 76.6 | 79.6 | 2.4 % | 77.2 / 78.3 / 77.7 | 1.1 | 2.2 |
| **late** | % | 58.1 | 54.8 | 61 | 4.6 % | 59.2 / 58.1 / 55.6 | 3.7 | 7.3 |
| **inputMedian** (wide) | ms | 25.5 | 20.9 | 29.6 | 14.1 % | 27.9 / 23.5 / 24.4 | 4.4 | 8.8 |
| inputP95 | ms | 85.5 | 81.4 | 88.3 | 3.2 % | 81.5 / 84.5 / 86.4 | 4.9 | 9.8 |
| **busy** | % | 98.1 | 97.2 | 98.7 | 0.7 % | 98.4 / 97.8 / 98.1 | 0.5 | 1.3 |
| longFrames | count | 34 | 31.6 | 35 | 4.7 % | 34 / 32 / 34 | 2 | 4 |
| longTasks | ms | 2065 | 1952 | 2107 | 3.1 % | 2065 / 1953 / 2070 | 117 | 234 |

### preview-4x, drag.margin

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| frameMedian | ms | 16.7 | 16.7 | 16.7 | 0.0 % | 16.7 / 16.7 / 16.7 | 0 | 0.2 |
| **frameP95** | ms | 16.8 | 16.7 | 18.3 | 13.3 % | 16.8 / 16.8 / 16.8 | 0 | 0.2 |
| frameMax | ms | 33.4 | 33.3 | 36.7 | 14.8 % | 33.4 / 33.4 / 33.4 | 0 | 0.2 |
| **over16** | % | 1.7 | 1 | 2.9 | 64.9 % | 1.7 / 2.3 / 1.1 | 1.1 | 2.3 |
| over33 | % | 0 | 0 | 0.1 | 282.8 % | 0 / 0 / 0 | 0 | 1 |
| **workMedian** (wide) | ms | 11.6 | 9.9 | 14.2 | 21.8 % | 11.6 / 13.2 / 10.6 | 2.6 | 5.2 |
| **workP95** (wide) | ms | 50.8 | 45.2 | 141 | 52.5 % | 58.3 / 139 / 46.1 | 93.1 | 186 |
| **late** (wide) | % | 24.7 | 18.7 | 37.3 | 38.2 % | 25.8 / 33.1 / 18.9 | 14.3 | 28.5 |
| **inputMedian** (wide) | ms | 21.4 | 20.9 | 24.8 | 11.2 % | 21.5 / 23.8 / 21 | 2.8 | 5.5 |
| inputP95 | ms | 60 | 52.6 | 144 | 46.2 % | 65.6 / 141 / 53.8 | 87.7 | 175 |
| **busy** | % | 73.3 | 71.7 | 78.6 | 5.8 % | 72.8 / 76.7 / 72 | 4.7 | 9.4 |
| longFrames | count | 0 | 0 | 0 | 0.0 % | 0 / 0 / 0 | 0 | 1 |
| longTasks | ms | 0 | 0 | 0 | 0.0 % | 0 / 0 / 0 | 0 | 0.2 |

### preview-4x, typing.tester

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **keyMedian** | ms | 25.1 | 24.8 | 25.6 | 1.4 % | 25.5 / 25.1 / 25 | 0.5 | 1 |
| **keyP95** | ms | 32.3 | 31.8 | 33 | 1.5 % | 32.9 / 32.3 / 32.2 | 0.7 | 1.4 |
| keyMax | ms | 33.6 | 33.4 | 34.5 | 2.0 % | 34.2 / 33.6 / 33.5 | 0.7 | 1.4 |
| **mainPerKey** | ms | 10.4 | 10 | 11.1 | 5.3 % | 10.4 / 10.6 / 10.4 | 0.2 | 0.5 |
| slowEvents | count | 77 | 69.8 | 79 | 5.5 % | 77 / 78 / 70 | 8 | 16 |
| eventP95 | ms | 24 | 24 | 24 | 0.0 % | 24 / 24 / 24 | 0 | 0.2 |
| longFrames | count | 0 | 0 | 0 | 0.0 % | 0 / 0 / 0 | 0 | 1 |
| longTasks | ms | 0 | 0 | 0 | 0.0 % | 0 / 0 / 0 | 0 | 0.2 |

### preview-4x, typing.lettering

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **keyMedian** | ms | 25.4 | 25.1 | 25.8 | 1.4 % | 25.6 / 25.2 / 25.4 | 0.4 | 0.8 |
| **keyP95** | ms | 32.9 | 32.2 | 33.4 | 1.5 % | 33.3 / 32.3 / 32.9 | 1 | 2 |
| keyMax | ms | 33.8 | 33.2 | 35.5 | 2.5 % | 35.5 / 33.4 / 33.7 | 2.1 | 4.2 |
| **mainPerKey** | ms | 8 | 7.9 | 8.9 | 8.6 % | 8 / 8.1 / 8 | 0.1 | 0.2 |
| slowEvents | count | 60 | 55.8 | 62.6 | 4.8 % | 60 / 60 / 59 | 1 | 5.3 |
| eventP95 | ms | 16 | 16 | 17.3 | 12.0 % | 16 / 16 / 16 | 0 | 0.2 |
| longFrames | count | 0 | 0 | 0 | 0.0 % | 0 / 0 / 0 | 0 | 1 |
| longTasks | ms | 0 | 0 | 0 | 0.0 % | 0 / 0 / 0 | 0 | 0.2 |

### preview-4x, typing.palette

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **keyMedian** | ms | 24.9 | 24.6 | 25.8 | 1.9 % | 25.3 / 24.9 / 24.8 | 0.5 | 1 |
| **keyP95** | ms | 32.5 | 32.3 | 33.4 | 1.4 % | 33.4 / 32.5 / 32.4 | 1 | 2 |
| keyMax | ms | 33.9 | 33.2 | 34.9 | 1.9 % | 34.8 / 33.9 / 33.2 | 1.6 | 3.2 |
| **mainPerKey** (wide) | ms | 9.8 | 9.7 | 11.2 | 6.6 % | 9.9 / 11 / 9.8 | 1.2 | 2.4 |
| slowEvents | count | 92 | 85.8 | 96.2 | 4.1 % | 92 / 92 / 91 | 1 | 5.3 |
| eventP95 | ms | 24 | 24 | 24 | 0.0 % | 24 / 24 / 24 | 0 | 0.2 |
| longFrames | count | 0 | 0 | 0 | 0.0 % | 0 / 0 / 0 | 0 | 1 |
| longTasks | ms | 0 | 0 | 0 | 0.0 % | 0 / 0 / 0 | 0 | 0.2 |

### dev, load.cold

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **fcp** | ms | 164 | 156 | 176 | 7.8 % | 168 / 164 / 164 | 4 | 8 |
| **lcp** | ms | 236 | 232 | 276 | 8.2 % | 240 / 236 / 236 | 4 | 8 |
| **usable** | ms | 423 | 392 | 447 | 6.1 % | 423 / 423 / 420 | 3.6 | 13.7 |
| **script** | ms | 243 | 228 | 251 | 4.1 % | 243 / 243 / 242 | 1.6 | 6.3 |
| mainThread | ms | 338 | 310 | 351 | 5.0 % | 338 / 339 / 337 | 2.3 | 5.1 |
| transferred | bytes | 13,787,251 | 13,787,251 | 13,787,259 | 0.0 % | 13,787,259 / 13,787,251 / 13,787,251 | 8 | 8 |
| requests | requests | 248 | 248 | 248 | 0.0 % | 248 / 248 / 248 | 0 | 0 |

### dev, load.warm

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **fcp** | ms | 120 | 112 | 137 | 9.9 % | 124 / 120 / 116 | 8 | 16 |
| **lcp** | ms | 188 | 180 | 228 | 11.1 % | 188 / 184 / 188 | 4 | 9.4 |
| **usable** | ms | 355 | 337 | 382 | 5.8 % | 367 / 354 / 353 | 14.5 | 29 |
| **script** | ms | 192 | 185 | 201 | 3.4 % | 198 / 191 / 192 | 6.9 | 13.8 |
| mainThread | ms | 303 | 288 | 319 | 4.6 % | 309 / 303 / 304 | 5.9 | 11.8 |
| transferred | bytes | 141,637 | 141,637 | 141,637 | 0.0 % | 141,637 / 141,637 / 141,637 | 0 | 0 |
| requests | requests | 248 | 248 | 248 | 0.0 % | 248 / 248 / 248 | 0 | 0 |

### dev, drag.point

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| frameMedian | ms | 16.7 | 16.7 | 16.7 | 0.0 % | 16.7 / 16.7 / 16.7 | 0 | 0.2 |
| **frameP95** | ms | 16.8 | 16.7 | 16.8 | 0.3 % | 16.8 / 16.7 / 16.8 | 0.1 | 0.2 |
| frameMax | ms | 16.8 | 16.8 | 33.3 | 29.5 % | 16.8 / 16.8 / 16.8 | 0 | 0.2 |
| **over16** | % | 0 | 0 | 0.6 | 255.0 % | 0 / 0 / 0 | 0 | 1 |
| over33 | % | 0 | 0 | 0 | 0.0 % | 0 / 0 / 0 | 0 | 1 |
| **workMedian** (wide) | ms | 5.8 | 4.8 | 6.1 | 10.5 % | 5.9 / 5 / 5.7 | 0.8 | 1.7 |
| **workP95** | ms | 14.8 | 12.5 | 20.2 | 22.6 % | 14.8 / 14.1 / 15 | 0.8 | 2.1 |
| **late** | % | 4.4 | 2.7 | 5.6 | 28.8 % | 4.4 / 4.1 / 4.1 | 0.3 | 1.2 |
| **inputMedian** | ms | 17.7 | 16.5 | 18.9 | 5.5 % | 17.9 / 17.5 / 17.8 | 0.5 | 1.4 |
| inputP95 | ms | 25.1 | 23.7 | 28.4 | 9.4 % | 24.5 / 25.8 / 24.9 | 1.3 | 2.6 |
| **busy** | % | 46 | 45 | 47.8 | 3.6 % | 45.8 / 46.4 / 45.6 | 0.9 | 1.7 |
| longFrames | count | 0 | 0 | 0 | 0.0 % | 0 / 0 / 0 | 0 | 1 |
| longTasks | ms | 0 | 0 | 0 | 0.0 % | 0 / 0 / 0 | 0 | 0.2 |

### dev, drag.slider

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| frameMedian | ms | 16.7 | 16.7 | 16.7 | 0.0 % | 16.7 / 16.7 / 16.7 | 0 | 0.2 |
| **frameP95** | ms | 16.8 | 16.8 | 16.8 | 0.2 % | 16.8 / 16.8 / 16.8 | 0 | 0.2 |
| frameMax | ms | 33.4 | 33.4 | 50 | 20.3 % | 33.4 / 50 / 33.4 | 16.6 | 33.2 |
| **over16** | % | 2.3 | 1.7 | 3.4 | 27.4 % | 2.3 / 2.3 / 2.3 | 0 | 1 |
| over33 | % | 0 | 0 | 0.6 | 131.4 % | 0 / 0.6 / 0 | 0.6 | 1.1 |
| **workMedian** | ms | 12.8 | 11.8 | 13.5 | 5.4 % | 12.8 / 12.8 / 12.9 | 0.2 | 0.5 |
| **workP95** (wide) | ms | 61.3 | 50.8 | 66.7 | 13.7 % | 57.5 / 63.8 / 61.1 | 6.3 | 12.6 |
| **late** | % | 37.4 | 33.7 | 38.8 | 6.0 % | 36.2 / 37.8 / 37.6 | 1.7 | 3.3 |
| **inputMedian** | ms | 21.7 | 21 | 22.5 | 2.8 % | 21.7 / 22.1 / 21.6 | 0.5 | 1.1 |
| inputP95 | ms | 66.5 | 57 | 81.2 | 16.0 % | 63.1 / 73.6 / 64.1 | 10.5 | 21 |
| **busy** | % | 89.3 | 88.7 | 90.1 | 0.7 % | 89.4 / 89.5 / 89.3 | 0.2 | 1 |
| longFrames | count | 0 | 0 | 1 | 142.0 % | 0.5 / 0 / 0 | 0.5 | 1 |
| longTasks | ms | 0 | 0 | 0 | 0.0 % | 0 / 0 / 0 | 0 | 0.2 |

### dev, drag.margin

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| frameMedian | ms | 16.7 | 16.7 | 16.7 | 0.0 % | 16.7 / 16.7 / 16.7 | 0 | 0.2 |
| **frameP95** | ms | 16.8 | 16.7 | 16.8 | 0.3 % | 16.8 / 16.8 / 16.8 | 0.1 | 0.2 |
| frameMax | ms | 33.3 | 31.6 | 33.4 | 15.7 % | 33.3 / 33.4 / 33.3 | 0.1 | 0.2 |
| **over16** | % | 0.6 | 0.5 | 1.7 | 64.7 % | 0.6 / 1.1 / 1.1 | 0.6 | 1.1 |
| over33 | % | 0 | 0 | 0 | 0.0 % | 0 / 0 / 0 | 0 | 1 |
| **workMedian** | ms | 7 | 6.2 | 7.6 | 7.6 % | 7.5 / 6.8 / 7.3 | 0.7 | 1.4 |
| **workP95** (wide) | ms | 39.9 | 30.4 | 47.2 | 16.5 % | 40.6 / 41.8 / 33.6 | 8.2 | 16.4 |
| **late** | % | 9.4 | 7.8 | 10.6 | 10.5 % | 10 / 9.5 / 8.7 | 1.3 | 2.6 |
| **inputMedian** | ms | 17.5 | 16.8 | 18.3 | 4.5 % | 17.6 / 17 / 17.5 | 0.6 | 1.1 |
| inputP95 | ms | 43.7 | 38.6 | 50.8 | 11.0 % | 43.7 / 47.7 / 42 | 5.7 | 11.3 |
| **busy** | % | 51 | 50.4 | 53.2 | 2.8 % | 50.9 / 51 / 51.1 | 0.1 | 1 |
| longFrames | count | 0 | 0 | 0.1 | 300.0 % | 0 / 0 / 0 | 0 | 1 |
| longTasks | ms | 0 | 0 | 0 | 0.0 % | 0 / 0 / 0 | 0 | 0.2 |

### dev, typing.tester

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **keyMedian** | ms | 25.8 | 25.3 | 26.4 | 1.5 % | 26 / 25.7 / 25.6 | 0.4 | 0.8 |
| **keyP95** | ms | 33.1 | 32.8 | 33.5 | 1.1 % | 33.2 / 33 / 33 | 0.2 | 0.4 |
| keyMax | ms | 36.8 | 33.7 | 43.7 | 9.7 % | 37.1 / 36.2 / 39.2 | 3 | 6 |
| **mainPerKey** | ms | 19.4 | 17.1 | 19.7 | 7.7 % | 19.5 / 19.3 / 19.5 | 0.2 | 0.3 |
| slowEvents | count | 117 | 110 | 119 | 4.2 % | 117 / 117 / 116 | 1.5 | 3 |
| eventP95 | ms | 24 | 24 | 24 | 6.1 % | 24 / 24 / 24 | 0 | 0.2 |
| longFrames | count | 0 | 0 | 0 | 0.0 % | 0 / 0 / 0 | 0 | 1 |
| longTasks | ms | 0 | 0 | 0 | 0.0 % | 0 / 0 / 0 | 0 | 0.2 |

### dev, typing.lettering

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **keyMedian** | ms | 25.3 | 24.9 | 25.6 | 1.0 % | 25.4 / 25.1 / 25.3 | 0.4 | 0.8 |
| **keyP95** | ms | 32.6 | 32.2 | 33 | 0.9 % | 32.8 / 32.6 / 32.4 | 0.4 | 0.8 |
| keyMax | ms | 33.7 | 33.2 | 35.1 | 2.1 % | 34 / 33.6 / 33.4 | 0.6 | 1.2 |
| **mainPerKey** | ms | 9.9 | 9.8 | 10.2 | 2.3 % | 9.9 / 10 / 9.9 | 0.1 | 0.2 |
| slowEvents | count | 55.5 | 51 | 59 | 5.5 % | 56.5 / 54.5 / 54.5 | 2 | 4 |
| eventP95 | ms | 16 | 16 | 16 | 0.0 % | 16 / 16 / 16 | 0 | 0.2 |
| longFrames | count | 0 | 0 | 0 | 0.0 % | 0 / 0 / 0 | 0 | 1 |
| longTasks | ms | 0 | 0 | 0 | 0.0 % | 0 / 0 / 0 | 0 | 0.2 |

### dev, typing.palette

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **keyMedian** | ms | 26.4 | 25.8 | 26.8 | 1.6 % | 26.2 / 26.4 / 26.4 | 0.3 | 0.5 |
| **keyP95** | ms | 42.9 | 36.8 | 44.7 | 8.7 % | 43.7 / 42 / 39.7 | 4 | 8.1 |
| keyMax | ms | 48.8 | 47.6 | 49.9 | 31.1 % | 48.8 / 49.1 / 48.2 | 0.9 | 1.8 |
| **mainPerKey** | ms | 18.4 | 17.6 | 18.9 | 6.8 % | 18.2 / 18.5 / 18.6 | 0.4 | 0.8 |
| slowEvents | count | 119 | 115 | 121 | 5.3 % | 119 / 118 / 120 | 1.5 | 3 |
| eventP95 | ms | 40 | 40 | 40 | 7.3 % | 40 / 40 / 40 | 0 | 0.2 |
| longFrames | count | 0 | 0 | 1 | 178.9 % | 0 / 0 / 0 | 0 | 1 |
| longTasks | ms | 0 | 0 | 0 | 538.5 % | 0 / 0 / 0 | 0 | 0.2 |

### dev-4x, drag.point

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| frameMedian | ms | 16.7 | 16.7 | 36.6 | 47.3 % | 33.3 / 16.7 / 16.7 | 16.6 | 33.2 |
| **frameP95** (wide) | ms | 78.3 | 66.7 | 120 | 63.7 % | 83.3 / 66.7 / 78.3 | 16.6 | 33.2 |
| frameMax | ms | 417 | 133 | 477 | 46.7 % | 450 / 133 / 417 | 317 | 634 |
| **over16** (wide) | % | 45.9 | 37.3 | 70.6 | 33.1 % | 64.6 / 44.3 / 42.4 | 22.2 | 44.5 |
| over33 | % | 20.8 | 19.7 | 35.2 | 56.4 % | 26.8 / 21.6 / 20.4 | 6.4 | 12.8 |
| **workMedian** (wide) | ms | 82.2 | 57.7 | 101 | 23.1 % | 58.1 / 66.2 / 83.9 | 25.8 | 51.5 |
| **workP95** (wide) | ms | 552 | 492 | 680 | 15.3 % | 552 / 510 / 585 | 74.8 | 150 |
| **late** | % | 96.1 | 94.5 | 97.2 | 1.2 % | 96.3 / 94.9 / 95.3 | 1.4 | 2.9 |
| **inputMedian** (wide) | ms | 91 | 60.6 | 107 | 22.8 % | 61.2 / 71.2 / 94.7 | 33.5 | 67 |
| inputP95 | ms | 558 | 497 | 673 | 13.6 % | 558 / 522 / 584 | 62.4 | 125 |
| **busy** | % | 93.5 | 93.3 | 94.1 | 0.4 % | 93.9 / 93.5 / 93.5 | 0.4 | 1 |
| longFrames | count | 16 | 14 | 19.2 | 12.6 % | 16 / 19 / 16 | 3 | 6 |
| longTasks | ms | 57 | 53 | 64.6 | 7.9 % | 64 / 56 / 57 | 8 | 16 |

### dev-4x, drag.slider

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| frameMedian | ms | 16.7 | 16.7 | 36.6 | 47.2 % | 33.3 / 16.7 / 16.7 | 16.6 | 33.2 |
| **frameP95** (wide) | ms | 117 | 103 | 139 | 26.5 % | 117 / 104 / 117 | 12.6 | 25.1 |
| frameMax | ms | 483 | 453 | 533 | 10.4 % | 517 / 467 / 467 | 50 | 100 |
| **over16** (wide) | % | 46.3 | 42.2 | 55.1 | 16.1 % | 52.4 / 43.4 / 44 | 9 | 17.9 |
| over33 | % | 17.1 | 12.8 | 26.8 | 55.0 % | 20.6 / 17.1 / 17.3 | 3.6 | 7.1 |
| **workMedian** (wide) | ms | 64.4 | 57.2 | 94 | 24.4 % | 62.4 / 90.6 / 64.4 | 28.3 | 56.5 |
| **workP95** (wide) | ms | 441 | 395 | 523 | 12.8 % | 507 / 433 / 420 | 86.7 | 173 |
| **late** | % | 94.8 | 92.3 | 96.2 | 2.9 % | 93.5 / 94.8 / 95.8 | 2.3 | 4.6 |
| **inputMedian** (wide) | ms | 65.7 | 58.8 | 101 | 26.3 % | 65.7 / 95.6 / 64.3 | 31.3 | 62.6 |
| inputP95 | ms | 483 | 415 | 548 | 12.5 % | 535 / 454 / 444 | 91.3 | 183 |
| **busy** | % | 94.8 | 94.4 | 95.2 | 0.3 % | 94.8 / 94.9 / 94.7 | 0.2 | 1 |
| longFrames | count | 10 | 8.6 | 12.6 | 30.6 % | 10 / 10 / 9 | 1 | 2.6 |
| longTasks | ms | 778 | 656 | 1072 | 33.0 % | 882 / 778 / 686 | 196 | 392 |

### dev-4x, drag.margin

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| frameMedian | ms | 50 | 50 | 66.6 | 12.9 % | 66.6 / 50 / 50 | 16.6 | 33.2 |
| **frameP95** (wide) | ms | 117 | 100 | 403 | 67.8 % | 383 / 100 / 117 | 283 | 567 |
| frameMax | ms | 500 | 483 | 570 | 7.3 % | 567 / 483 / 483 | 83.4 | 167 |
| **over16** | % | 85.7 | 82.8 | 89.5 | 4.7 % | 86.7 / 85.7 / 85 | 1.7 | 3.3 |
| over33 | % | 68.3 | 61.8 | 78.4 | 11.3 % | 77.8 / 64.3 / 68.3 | 13.5 | 27 |
| **workMedian** (wide) | ms | 89.8 | 84.2 | 112 | 13.3 % | 110 / 87.4 / 89.8 | 22.4 | 44.9 |
| **workP95** (wide) | ms | 630 | 583 | 1491 | 47.5 % | 1466 / 602 / 594 | 872 | 1744 |
| **late** | % | 97.6 | 94.7 | 100 | 2.5 % | 100 / 97.6 / 95.1 | 4.9 | 9.8 |
| **inputMedian** (wide) | ms | 96.5 | 87 | 116 | 14.1 % | 113 / 88.2 / 96.5 | 24.6 | 49.1 |
| inputP95 | ms | 633 | 597 | 1529 | 47.4 % | 1508 / 608 / 633 | 900 | 1799 |
| **busy** | % | 96.3 | 96 | 96.7 | 0.3 % | 96.6 / 96.2 / 96.3 | 0.4 | 1 |
| longFrames | count | 16 | 14.6 | 17.4 | 10.2 % | 17 / 15 / 17 | 2 | 4 |
| longTasks | ms | 267 | 153 | 418 | 50.3 % | 376 / 162 / 267 | 214 | 428 |

### dev-4x, typing.tester

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **keyMedian** | ms | 35.8 | 35.2 | 37.5 | 2.4 % | 37.5 / 35.8 / 35.8 | 1.8 | 3.6 |
| **keyP95** | ms | 49.8 | 48.8 | 52 | 2.9 % | 51.7 / 48.8 / 49.5 | 2.9 | 5.7 |
| keyMax | ms | 56.9 | 52.4 | 60.8 | 6.4 % | 54 / 58 / 56.9 | 4 | 8 |
| **mainPerKey** | ms | 37 | 36.4 | 38 | 1.9 % | 37.9 / 36.9 / 36.7 | 1.3 | 2.6 |
| slowEvents | count | 121 | 121 | 121 | 0.0 % | 121 / 121 / 121 | 0 | 1 |
| eventP95 | ms | 48 | 48 | 49.6 | 5.1 % | 48 / 48 / 48 | 0 | 0.2 |
| longFrames | count | 16 | 12 | 19.2 | 17.1 % | 19 / 15 / 12 | 7 | 14 |
| longTasks | ms | 0 | 0 | 0 | 0.0 % | 0 / 0 / 0 | 0 | 0.2 |

### dev-4x, typing.lettering

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **keyMedian** | ms | 44.7 | 44.3 | 46 | 1.7 % | 45.8 / 44.7 / 44.6 | 1.1 | 2.3 |
| **keyP95** | ms | 52.5 | 51 | 54.4 | 2.6 % | 54.2 / 52.5 / 52 | 2.2 | 4.4 |
| keyMax | ms | 67 | 65.1 | 69.9 | 3.7 % | 69 / 66.6 / 65.3 | 3.7 | 7.4 |
| **mainPerKey** | ms | 41 | 40.4 | 42.1 | 1.8 % | 41.9 / 41 / 40.5 | 1.4 | 2.9 |
| slowEvents | count | 134 | 132 | 135 | 0.9 % | 135 / 132 / 134 | 3 | 6 |
| eventP95 | ms | 51.2 | 48 | 56 | 6.1 % | 56 / 51.6 / 48 | 8 | 16 |
| longFrames | count | 50 | 46.6 | 58.2 | 10.2 % | 57 / 50 / 49 | 8 | 16 |
| longTasks | ms | 230 | 223 | 283 | 10.9 % | 282 / 277 / 223 | 59 | 118 |

### dev-4x, typing.palette

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **keyMedian** | ms | 27.8 | 27.2 | 28.1 | 2.0 % | 27.8 / 27.9 / 27.6 | 0.3 | 0.5 |
| **keyP95** (wide) | ms | 96.3 | 77 | 104 | 13.7 % | 103 / 77.5 / 80.4 | 25.3 | 50.5 |
| keyMax | ms | 125 | 122 | 135 | 6.2 % | 132 / 124 / 124 | 8.6 | 17.2 |
| **mainPerKey** (wide) | ms | 25.6 | 25.1 | 28.7 | 7.2 % | 28.1 / 25.1 / 25.6 | 3 | 6 |
| slowEvents | count | 108 | 104 | 120 | 8.2 % | 117 / 106 / 106 | 11 | 22 |
| eventP95 | ms | 64 | 60.8 | 64.6 | 4.4 % | 64 / 62 / 64 | 2 | 4 |
| longFrames | count | 17 | 14 | 18.2 | 12.2 % | 18 / 14 / 14 | 4 | 8 |
| longTasks | ms | 261 | 98.2 | 403 | 52.7 % | 380 / 110 / 261 | 270 | 540 |

<!-- results:end -->
