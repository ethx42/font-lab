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

1. **Bundle.** A production build into a temporary folder. *Eager* is `index.html`, the script and stylesheets it links and every static import from there; *lazy* is the rest (dynamic imports, workers). Gzip level 9, brotli quality 11. A language chunk must appear as a new lazy file, and the eager totals must not grow. The comparison allows 0 bytes.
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

**1 session instead of 3: the spread and X mean little, and nothing can be decided with them.**

2026-12-24, commit 52b4795. Apple silicon, 11 cores, Chrome 159.0.8154.113, Bun 1.3.10. Load average at the start of each session: 30.4. Sessions: 1; runs per session: load 2, drag 2, typing 2, throttled 2. It took 7.3 minutes.

Idle frame: 16.67, 16.67 ms. LCP element: span in .statusbar. Runs that never went quiet: 0. Runs repeated after an error: 0. Latest input event: 13.1 ms after its time.

### Bundle (exact bytes)

| Total | Raw | Gzip | Brotli |
| --- | --- | --- | --- |
| eagerJs | 1,209,317 | 415,717 | 346,347 |
| eagerCss | 53,820 | 11,577 | 10,436 |
| eagerAll | 1,263,865 | 427,757 | 357,110 |
| allJs | 4,472,568 | 1,551,425 | 1,311,968 |

| File | When | Raw | Gzip | Brotli |
| --- | --- | --- | --- | --- |
| `assets/index.js` | eager | 1,209,317 | 415,717 | 346,347 |
| `assets/index.css` | eager | 53,820 | 11,577 | 10,436 |
| `index.html` | eager | 728 | 463 | 327 |
| `assets/lettering.worker.js` | lazy | 591,287 | 207,981 | 176,353 |
| `assets/criadero.worker.js` | lazy | 587,684 | 206,259 | 175,136 |
| `assets/fitness.worker.js` | lazy | 556,598 | 194,132 | 164,827 |
| `assets/judge.worker.js` | lazy | 524,795 | 181,165 | 154,460 |
| `assets/complete.worker.js` | lazy | 507,875 | 175,686 | 149,578 |
| `assets/font.worker.js` | lazy | 476,721 | 163,623 | 139,045 |
| `assets/Release.js` | lazy | 18,291 | 6,862 | 6,222 |

### preview, load.cold

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **fcp** | ms | 116 | 116 | 116 | 0.0 % | 116 | 0 | 0.2 |
| **lcp** (wide) | ms | 178 | 170 | 186 | 5.6 % | 178 | 0 | 55.7 |
| **usable** | ms | 284 | 278 | 291 | 3.0 % | 284 | 0 | 46.8 |
| **script** | ms | 108 | 107 | 108 | 0.7 % | 108 | 0 | 4.1 |
| mainThread | ms | 170 | 166 | 175 | 3.3 % | 170 | 0 | 31.3 |
| transferred | bytes | 482,591 | 482,591 | 482,591 | 0.0 % | 482,591 | 0 | 0 |
| requests | requests | 11 | 11 | 11 | 0.0 % | 11 | 0 | 0 |

### preview, load.warm

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **fcp** (wide) | ms | 34 | 32.4 | 35.6 | 5.9 % | 34 | 0 | 11.1 |
| **lcp** | ms | 64 | 64 | 64 | 0.0 % | 64 | 0 | 0.2 |
| **usable** (wide) | ms | 170 | 164 | 176 | 4.6 % | 170 | 0 | 44 |
| **script** | ms | 51 | 50.1 | 51.9 | 2.2 % | 51 | 0 | 6.1 |
| mainThread | ms | 105 | 103 | 107 | 2.2 % | 105 | 0 | 13 |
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
| **workMedian** | ms | 2.9 | 2.9 | 2.9 | 0.0 % | 2.9 | 0 | 0.2 |
| **workP95** | ms | 4 | 3.9 | 4.1 | 2.5 % | 4 | 0 | 0.6 |
| **late** | % | 0 | 0 | 0 | 0.0 % | 0 | 0 | 1 |
| **inputMedian** | ms | 13.2 | 13.2 | 13.2 | 0.0 % | 13.2 | 0 | 0.2 |
| inputP95 | ms | 19 | 18.9 | 19.1 | 0.5 % | 19 | 0 | 0.6 |
| **busy** | % | 23.8 | 23.5 | 24 | 1.2 % | 23.8 | 0 | 1.6 |
| longFrames | count | 0 | 0 | 0 | 0.0 % | 0 | 0 | 1 |
| longTasks | ms | 0 | 0 | 0 | 0.0 % | 0 | 0 | 0.2 |

### preview, drag.slider

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| frameMedian | ms | 16.7 | 16.7 | 16.7 | 0.0 % | 16.7 | 0 | 0.2 |
| **frameP95** | ms | 16.7 | 16.7 | 16.7 | 0.0 % | 16.7 | 0 | 0.2 |
| frameMax | ms | 33.4 | 33.3 | 33.4 | 0.1 % | 33.4 | 0 | 0.3 |
| **over16** | % | 0.6 | 0.6 | 0.6 | 0.0 % | 0.6 | 0 | 1 |
| over33 | % | 0 | 0 | 0 | 0.0 % | 0 | 0 | 1 |
| **workMedian** | ms | 6.3 | 6.2 | 6.4 | 2.4 % | 6.3 | 0 | 0.8 |
| **workP95** | ms | 19.9 | 19.5 | 20.4 | 2.8 % | 19.9 | 0 | 3.1 |
| **late** | % | 10.7 | 10.1 | 11.4 | 7.7 % | 10.7 | 0 | 4.6 |
| **inputMedian** | ms | 16.6 | 16.5 | 16.7 | 0.8 % | 16.6 | 0 | 0.7 |
| inputP95 | ms | 29.6 | 29.3 | 29.8 | 1.1 % | 29.6 | 0 | 1.9 |
| **busy** | % | 75.5 | 75.3 | 75.7 | 0.3 % | 75.5 | 0 | 1.5 |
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
| **workMedian** | ms | 4.1 | 4 | 4.2 | 2.4 % | 4.1 | 0 | 0.6 |
| **workP95** (wide) | ms | 6.3 | 5.7 | 6.8 | 11.0 % | 6.3 | 0 | 3.8 |
| **late** | % | 0 | 0 | 0 | 0.0 % | 0 | 0 | 1 |
| **inputMedian** (wide) | ms | 16.9 | 15.7 | 18.1 | 8.9 % | 16.9 | 0 | 8.4 |
| inputP95 | ms | 19.8 | 18.9 | 20.8 | 5.8 % | 19.8 | 0 | 6.4 |
| **busy** | % | 33.8 | 33.3 | 34.4 | 2.0 % | 33.8 | 0 | 3.8 |
| longFrames | count | 0 | 0 | 0 | 0.0 % | 0 | 0 | 1 |
| longTasks | ms | 0 | 0 | 0 | 0.0 % | 0 | 0 | 0.2 |

### preview, typing.tester

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **keyMedian** | ms | 25.4 | 25.3 | 25.4 | 0.3 % | 25.4 | 0 | 0.4 |
| **keyP95** | ms | 32.9 | 32.8 | 33.1 | 0.6 % | 32.9 | 0 | 1.1 |
| keyMax | ms | 33.9 | 33.6 | 34.1 | 1.0 % | 33.9 | 0 | 2 |
| **mainPerKey** | ms | 4.6 | 4.5 | 4.7 | 2.4 % | 4.6 | 0 | 0.6 |
| slowEvents | count | 54.5 | 54.1 | 54.9 | 0.9 % | 54.5 | 0 | 2.8 |
| eventP95 | ms | 17.4 | 16.3 | 18.5 | 8.0 % | 17.4 | 0 | 7.8 |
| longFrames | count | 0 | 0 | 0 | 0.0 % | 0 | 0 | 1 |
| longTasks | ms | 0 | 0 | 0 | 0.0 % | 0 | 0 | 0.2 |

### preview, typing.lettering

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **keyMedian** | ms | 25.6 | 25.4 | 25.8 | 1.0 % | 25.6 | 0 | 1.4 |
| **keyP95** | ms | 32.9 | 32.9 | 32.9 | 0.0 % | 32.9 | 0 | 0.2 |
| keyMax | ms | 33.6 | 33.4 | 33.8 | 0.6 % | 33.6 | 0 | 1.1 |
| **mainPerKey** | ms | 3.1 | 3.1 | 3.1 | 0.7 % | 3.1 | 0 | 0.2 |
| slowEvents | count | 49.5 | 48.3 | 50.7 | 3.0 % | 49.5 | 0 | 8.4 |
| eventP95 | ms | 16 | 16 | 16 | 0.0 % | 16 | 0 | 0.2 |
| longFrames | count | 0 | 0 | 0 | 0.0 % | 0 | 0 | 1 |
| longTasks | ms | 0 | 0 | 0 | 0.0 % | 0 | 0 | 0.2 |

### preview, typing.palette

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **keyMedian** | ms | 25.4 | 25.4 | 25.4 | 0.1 % | 25.4 | 0 | 0.2 |
| **keyP95** | ms | 32.9 | 32.7 | 33.1 | 0.6 % | 32.9 | 0 | 1.1 |
| keyMax | ms | 33.5 | 33.3 | 33.7 | 0.6 % | 33.5 | 0 | 1.1 |
| **mainPerKey** | ms | 4.2 | 4.1 | 4.3 | 3.1 % | 4.2 | 0 | 0.7 |
| slowEvents | count | 67 | 63.8 | 70.2 | 6.0 % | 67 | 0 | 22.3 |
| eventP95 | ms | 20 | 16.8 | 23.2 | 20.0 % | 20 | 0 | 22.3 |
| longFrames | count | 0 | 0 | 0 | 0.0 % | 0 | 0 | 1 |
| longTasks | ms | 0 | 0 | 0 | 0.0 % | 0 | 0 | 0.2 |

### preview-4x, drag.point

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| frameMedian | ms | 16.7 | 16.7 | 16.7 | 0.0 % | 16.7 | 0 | 0.2 |
| **frameP95** | ms | 16.8 | 16.8 | 16.8 | 0.0 % | 16.8 | 0 | 0.2 |
| frameMax | ms | 25.1 | 18.5 | 31.7 | 33.1 % | 25.1 | 0 | 46.3 |
| **over16** | % | 0.3 | 0.1 | 0.5 | 100.0 % | 0.3 | 0 | 1.5 |
| over33 | % | 0 | 0 | 0 | 0.0 % | 0 | 0 | 1 |
| **workMedian** | ms | 11.2 | 10.9 | 11.5 | 3.6 % | 11.2 | 0 | 2.2 |
| **workP95** (wide) | ms | 35 | 31.1 | 38.8 | 13.8 % | 35 | 0 | 26.9 |
| **late** (wide) | % | 19.8 | 17.9 | 21.6 | 11.7 % | 19.8 | 0 | 12.9 |
| **inputMedian** | ms | 22.4 | 22.2 | 22.5 | 0.7 % | 22.4 | 0 | 0.8 |
| inputP95 | ms | 43.7 | 39.9 | 47.5 | 10.8 % | 43.7 | 0 | 26.4 |
| **busy** | % | 78.8 | 77.3 | 80.3 | 2.4 % | 78.8 | 0 | 10.4 |
| longFrames | count | 0 | 0 | 0 | 0.0 % | 0 | 0 | 1 |
| longTasks | ms | 0 | 0 | 0 | 0.0 % | 0 | 0 | 0.2 |

### preview-4x, drag.slider

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| frameMedian | ms | 16.7 | 16.7 | 16.7 | 0.0 % | 16.7 | 0 | 0.2 |
| **frameP95** (wide) | ms | 75 | 68.4 | 81.6 | 11.1 % | 75 | 0 | 46.3 |
| frameMax | ms | 91.8 | 85.1 | 98.4 | 9.1 % | 91.8 | 0 | 46.5 |
| **over16** | % | 33.5 | 33.1 | 33.9 | 1.6 % | 33.5 | 0 | 3 |
| over33 | % | 30.3 | 29.8 | 30.7 | 2.0 % | 30.3 | 0 | 3.3 |
| **workMedian** | ms | 25.7 | 25.5 | 26 | 1.3 % | 25.7 | 0 | 1.8 |
| **workP95** (wide) | ms | 100 | 93.8 | 107 | 8.0 % | 100 | 0 | 44.7 |
| **late** | % | 61.1 | 60 | 62.1 | 2.1 % | 61.1 | 0 | 7.2 |
| **inputMedian** | ms | 26.4 | 26.4 | 26.5 | 0.2 % | 26.4 | 0 | 0.3 |
| inputP95 | ms | 111 | 104 | 118 | 8.0 % | 111 | 0 | 49.2 |
| **busy** | % | 98.2 | 98.1 | 98.4 | 0.2 % | 98.2 | 0 | 1.1 |
| longFrames | count | 27 | 27 | 27 | 0.0 % | 27 | 0 | 1 |
| longTasks | ms | 1933 | 1915 | 1950 | 1.1 % | 1933 | 0 | 120 |

### preview-4x, drag.margin

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| frameMedian | ms | 16.7 | 16.7 | 16.7 | 0.0 % | 16.7 | 0 | 0.2 |
| **frameP95** (wide) | ms | 41.7 | 35.1 | 48.4 | 19.9 % | 41.7 | 0 | 46.4 |
| frameMax | ms | 58.4 | 51.7 | 65 | 14.3 % | 58.4 | 0 | 46.5 |
| **over16** (wide) | % | 30.6 | 19.7 | 41.5 | 44.5 % | 30.6 | 0 | 75.9 |
| over33 | % | 6.5 | 1.8 | 11.2 | 90.0 % | 6.5 | 0 | 32.7 |
| **workMedian** (wide) | ms | 51.5 | 49.3 | 53.7 | 5.4 % | 51.5 | 0 | 15.5 |
| **workP95** (wide) | ms | 203 | 195 | 212 | 5.2 % | 203 | 0 | 58.6 |
| **late** (wide) | % | 84.3 | 80.1 | 88.4 | 6.2 % | 84.3 | 0 | 28.9 |
| **inputMedian** (wide) | ms | 56.6 | 54.3 | 58.8 | 5.0 % | 56.6 | 0 | 15.7 |
| inputP95 | ms | 214 | 206 | 222 | 4.8 % | 214 | 0 | 57.1 |
| **busy** | % | 94.9 | 93 | 96.8 | 2.5 % | 94.9 | 0 | 13.2 |
| longFrames | count | 2 | 0.4 | 3.6 | 100.0 % | 2 | 0 | 11.1 |
| longTasks | ms | 0 | 0 | 0 | 0.0 % | 0 | 0 | 0.2 |

### preview-4x, typing.tester

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **keyMedian** | ms | 25.3 | 25.1 | 25.5 | 0.9 % | 25.3 | 0 | 1.3 |
| **keyP95** | ms | 32.6 | 32.4 | 32.8 | 0.6 % | 32.6 | 0 | 1.1 |
| keyMax | ms | 34.4 | 33.9 | 34.8 | 1.6 % | 34.4 | 0 | 3.1 |
| **mainPerKey** | ms | 17.1 | 16.8 | 17.3 | 1.9 % | 17.1 | 0 | 1.8 |
| slowEvents | count | 114 | 110 | 117 | 4.0 % | 114 | 0 | 25.1 |
| eventP95 | ms | 24 | 24 | 24 | 0.0 % | 24 | 0 | 0.2 |
| longFrames | count | 0 | 0 | 0 | 0.0 % | 0 | 0 | 1 |
| longTasks | ms | 0 | 0 | 0 | 0.0 % | 0 | 0 | 0.2 |

### preview-4x, typing.lettering

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **keyMedian** | ms | 25.5 | 25.3 | 25.7 | 1.1 % | 25.5 | 0 | 1.5 |
| **keyP95** | ms | 32.8 | 32.8 | 32.8 | 0.0 % | 32.8 | 0 | 0.2 |
| keyMax | ms | 34.2 | 33.9 | 34.5 | 1.2 % | 34.2 | 0 | 2.2 |
| **mainPerKey** | ms | 10.8 | 10.7 | 10.9 | 1.3 % | 10.8 | 0 | 0.8 |
| slowEvents | count | 63 | 58.2 | 67.8 | 9.5 % | 63 | 0 | 33.4 |
| eventP95 | ms | 16 | 16 | 16 | 0.0 % | 16 | 0 | 0.2 |
| longFrames | count | 0 | 0 | 0 | 0.0 % | 0 | 0 | 1 |
| longTasks | ms | 0 | 0 | 0 | 0.0 % | 0 | 0 | 0.2 |

### preview-4x, typing.palette

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **keyMedian** | ms | 25.5 | 25.2 | 25.8 | 1.5 % | 25.5 | 0 | 2.1 |
| **keyP95** | ms | 32.9 | 32.8 | 32.9 | 0.2 % | 32.9 | 0 | 0.3 |
| keyMax | ms | 35.3 | 34.7 | 35.9 | 2.3 % | 35.3 | 0 | 4.5 |
| **mainPerKey** (wide) | ms | 15.7 | 15 | 16.3 | 5.2 % | 15.7 | 0 | 4.5 |
| slowEvents | count | 109 | 106 | 112 | 3.7 % | 109 | 0 | 22.3 |
| eventP95 | ms | 24 | 24 | 24 | 0.0 % | 24 | 0 | 0.2 |
| longFrames | count | 0 | 0 | 0 | 0.0 % | 0 | 0 | 1 |
| longTasks | ms | 0 | 0 | 0 | 0.0 % | 0 | 0 | 0.2 |

### dev, load.cold

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **fcp** | ms | 268 | 265 | 271 | 1.5 % | 268 | 0 | 22.3 |
| **lcp** | ms | 380 | 374 | 386 | 2.1 % | 380 | 0 | 44.6 |
| **usable** | ms | 582 | 571 | 592 | 2.2 % | 582 | 0 | 72.2 |
| **script** | ms | 260 | 259 | 261 | 0.4 % | 260 | 0 | 5.7 |
| mainThread | ms | 376 | 375 | 376 | 0.2 % | 376 | 0 | 4.3 |
| transferred | bytes | 13,788,747 | 13,788,747 | 13,788,747 | 0.0 % | 13,788,747 | 0 | 0 |
| requests | requests | 248 | 248 | 248 | 0.0 % | 248 | 0 | 0 |

### dev, load.warm

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **fcp** (wide) | ms | 124 | 118 | 130 | 6.5 % | 124 | 0 | 44.6 |
| **lcp** (wide) | ms | 210 | 202 | 218 | 4.8 % | 210 | 0 | 55.7 |
| **usable** | ms | 425 | 424 | 425 | 0.1 % | 425 | 0 | 2 |
| **script** | ms | 207 | 207 | 207 | 0.1 % | 207 | 0 | 1.1 |
| mainThread | ms | 327 | 326 | 328 | 0.5 % | 327 | 0 | 8.2 |
| transferred | bytes | 141,637 | 141,637 | 141,637 | 0.0 % | 141,637 | 0 | 0 |
| requests | requests | 248 | 248 | 248 | 0.0 % | 248 | 0 | 0 |

### dev, drag.point

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| frameMedian | ms | 16.7 | 16.7 | 16.7 | 0.0 % | 16.7 | 0 | 0.2 |
| **frameP95** | ms | 16.7 | 16.7 | 16.7 | 0.0 % | 16.7 | 0 | 0.2 |
| frameMax | ms | 16.8 | 16.8 | 16.8 | 0.0 % | 16.8 | 0 | 0.2 |
| **over16** | % | 0 | 0 | 0 | 0.0 % | 0 | 0 | 1 |
| over33 | % | 0 | 0 | 0 | 0.0 % | 0 | 0 | 1 |
| **workMedian** | ms | 5.6 | 5.4 | 5.7 | 3.1 % | 5.6 | 0 | 1 |
| **workP95** | ms | 21.8 | 21.6 | 22.1 | 1.5 % | 21.8 | 0 | 1.8 |
| **late** | % | 6.9 | 6.6 | 7.1 | 4.0 % | 6.9 | 0 | 1.5 |
| **inputMedian** | ms | 19.6 | 19.5 | 19.8 | 0.9 % | 19.6 | 0 | 1 |
| inputP95 | ms | 30.7 | 30.2 | 31.2 | 2.1 % | 30.7 | 0 | 3.6 |
| **busy** | % | 50 | 49.3 | 50.8 | 1.8 % | 50 | 0 | 5.2 |
| longFrames | count | 0 | 0 | 0 | 0.0 % | 0 | 0 | 1 |
| longTasks | ms | 0 | 0 | 0 | 0.0 % | 0 | 0 | 0.2 |

### dev, drag.slider

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| frameMedian | ms | 16.7 | 16.7 | 16.7 | 0.0 % | 16.7 | 0 | 0.2 |
| **frameP95** | ms | 16.8 | 16.7 | 16.8 | 0.3 % | 16.8 | 0 | 0.3 |
| frameMax | ms | 33.4 | 33.4 | 33.4 | 0.0 % | 33.4 | 0 | 0.2 |
| **over16** | % | 2.8 | 2.4 | 3.3 | 20.8 % | 2.8 | 0 | 3.3 |
| over33 | % | 0 | 0 | 0 | 0.0 % | 0 | 0 | 1 |
| **workMedian** | ms | 12.8 | 12.5 | 13 | 2.7 % | 12.8 | 0 | 2 |
| **workP95** (wide) | ms | 69.2 | 65.7 | 72.8 | 6.4 % | 69.2 | 0 | 24.6 |
| **late** | % | 37.7 | 37.5 | 38 | 0.8 % | 37.7 | 0 | 1.8 |
| **inputMedian** | ms | 22.4 | 22 | 22.9 | 2.6 % | 22.4 | 0 | 3.2 |
| inputP95 | ms | 89.3 | 87.6 | 91 | 2.4 % | 89.3 | 0 | 12.1 |
| **busy** | % | 91.2 | 90.8 | 91.6 | 0.6 % | 91.2 | 0 | 2.9 |
| longFrames | count | 0 | 0 | 0 | 0.0 % | 0 | 0 | 1 |
| longTasks | ms | 0 | 0 | 0 | 0.0 % | 0 | 0 | 0.2 |

### dev, drag.margin

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| frameMedian | ms | 16.7 | 16.7 | 16.7 | 0.0 % | 16.7 | 0 | 0.2 |
| **frameP95** | ms | 16.8 | 16.8 | 16.8 | 0.0 % | 16.8 | 0 | 0.2 |
| frameMax | ms | 41.7 | 35.1 | 48.3 | 19.9 % | 41.7 | 0 | 46.3 |
| **over16** (wide) | % | 1.7 | 0.8 | 2.6 | 67.3 % | 1.7 | 0 | 6.4 |
| over33 | % | 0.3 | 0.1 | 0.5 | 100.0 % | 0.3 | 0 | 1.6 |
| **workMedian** (wide) | ms | 7.2 | 6.8 | 7.5 | 6.3 % | 7.2 | 0 | 2.5 |
| **workP95** (wide) | ms | 68.7 | 46.4 | 90.9 | 40.5 % | 68.7 | 0 | 155 |
| **late** (wide) | % | 12.4 | 9.6 | 15.2 | 28.3 % | 12.4 | 0 | 19.6 |
| **inputMedian** (wide) | ms | 18.6 | 17.9 | 19.4 | 5.1 % | 18.6 | 0 | 5.3 |
| inputP95 | ms | 79.4 | 57.1 | 102 | 35.1 % | 79.4 | 0 | 155 |
| **busy** (wide) | % | 60.5 | 58.3 | 62.6 | 4.5 % | 60.5 | 0 | 15.1 |
| longFrames | count | 0.5 | 0.1 | 0.9 | 100.0 % | 0.5 | 0 | 2.8 |
| longTasks | ms | 0 | 0 | 0 | 0.0 % | 0 | 0 | 0.2 |

### dev, typing.tester

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **keyMedian** | ms | 25.4 | 25.3 | 25.5 | 0.5 % | 25.4 | 0 | 0.7 |
| **keyP95** | ms | 32.9 | 32.6 | 33.1 | 1.0 % | 32.9 | 0 | 1.9 |
| keyMax | ms | 34.3 | 34.2 | 34.4 | 0.3 % | 34.3 | 0 | 0.6 |
| **mainPerKey** | ms | 10.9 | 10.9 | 10.9 | 0.1 % | 10.9 | 0 | 0.2 |
| slowEvents | count | 77.5 | 75.5 | 79.5 | 3.2 % | 77.5 | 0 | 13.9 |
| eventP95 | ms | 16 | 16 | 16 | 0.0 % | 16 | 0 | 0.2 |
| longFrames | count | 0 | 0 | 0 | 0.0 % | 0 | 0 | 1 |
| longTasks | ms | 0 | 0 | 0 | 0.0 % | 0 | 0 | 0.2 |

### dev, typing.lettering

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **keyMedian** | ms | 25.4 | 25.4 | 25.4 | 0.1 % | 25.4 | 0 | 0.2 |
| **keyP95** | ms | 32.5 | 32.4 | 32.5 | 0.2 % | 32.5 | 0 | 0.3 |
| keyMax | ms | 33.1 | 33 | 33.3 | 0.5 % | 33.1 | 0 | 0.8 |
| **mainPerKey** | ms | 11 | 10.9 | 11.1 | 1.1 % | 11 | 0 | 0.7 |
| slowEvents | count | 64 | 61.6 | 66.4 | 4.7 % | 64 | 0 | 16.7 |
| eventP95 | ms | 16 | 16 | 16 | 0.0 % | 16 | 0 | 0.2 |
| longFrames | count | 0 | 0 | 0 | 0.0 % | 0 | 0 | 1 |
| longTasks | ms | 0 | 0 | 0 | 0.0 % | 0 | 0 | 0.2 |

### dev, typing.palette

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **keyMedian** | ms | 25.5 | 25.3 | 25.6 | 0.7 % | 25.5 | 0 | 1 |
| **keyP95** | ms | 32.7 | 32.5 | 33 | 0.9 % | 32.7 | 0 | 1.7 |
| keyMax | ms | 34 | 34 | 34 | 0.0 % | 34 | 0 | 0.2 |
| **mainPerKey** | ms | 8.2 | 8.2 | 8.2 | 0.4 % | 8.2 | 0 | 0.2 |
| slowEvents | count | 76.5 | 76.1 | 76.9 | 0.7 % | 76.5 | 0 | 2.8 |
| eventP95 | ms | 16 | 16 | 16 | 0.0 % | 16 | 0 | 0.2 |
| longFrames | count | 0 | 0 | 0 | 0.0 % | 0 | 0 | 1 |
| longTasks | ms | 0 | 0 | 0 | 0.0 % | 0 | 0 | 0.2 |

### dev-4x, drag.point

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| frameMedian | ms | 75 | 68.4 | 81.6 | 11.1 % | 75 | 0 | 46.3 |
| **frameP95** (wide) | ms | 363 | 339 | 387 | 8.1 % | 363 | 0 | 165 |
| frameMax | ms | 608 | 602 | 615 | 1.4 % | 608 | 0 | 46.5 |
| **over16** | % | 95 | 93.8 | 96.1 | 1.5 % | 95 | 0 | 8 |
| over33 | % | 78.7 | 67.3 | 90 | 18.0 % | 78.7 | 0 | 79 |
| **workMedian** | ms | 158 | 156 | 161 | 2.1 % | 158 | 0 | 18.5 |
| **workP95** | ms | 717 | 702 | 733 | 2.7 % | 717 | 0 | 108 |
| **late** | % | 98.2 | 96.8 | 99.6 | 1.8 % | 98.2 | 0 | 10 |
| **inputMedian** | ms | 156 | 156 | 156 | 0.2 % | 156 | 0 | 2.1 |
| inputP95 | ms | 723 | 699 | 747 | 4.2 % | 723 | 0 | 167 |
| **busy** | % | 94.7 | 94.5 | 94.9 | 0.2 % | 94.7 | 0 | 1.2 |
| longFrames | count | 19.5 | 17.5 | 21.5 | 12.8 % | 19.5 | 0 | 13.9 |
| longTasks | ms | 96 | 80.8 | 111 | 19.8 % | 96 | 0 | 106 |

### dev-4x, drag.slider

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| frameMedian | ms | 45.9 | 42.5 | 49.2 | 9.1 % | 45.9 | 0 | 23.1 |
| **frameP95** (wide) | ms | 325 | 246 | 404 | 30.3 % | 325 | 0 | 550 |
| frameMax | ms | 633 | 620 | 647 | 2.6 % | 633 | 0 | 92.8 |
| **over16** | % | 77.7 | 76.9 | 78.6 | 1.4 % | 77.7 | 0 | 5.9 |
| over33 | % | 52.3 | 50.5 | 54.1 | 4.3 % | 52.3 | 0 | 12.7 |
| **workMedian** (wide) | ms | 182 | 164 | 200 | 12.3 % | 182 | 0 | 125 |
| **workP95** (wide) | ms | 707 | 672 | 742 | 6.2 % | 707 | 0 | 246 |
| **late** | % | 89.3 | 88.4 | 90.1 | 1.2 % | 89.3 | 0 | 5.8 |
| **inputMedian** (wide) | ms | 233 | 196 | 270 | 19.7 % | 233 | 0 | 256 |
| inputP95 | ms | 759 | 710 | 808 | 8.0 % | 759 | 0 | 340 |
| **busy** | % | 95.4 | 95.3 | 95.5 | 0.1 % | 95.4 | 0 | 1 |
| longFrames | count | 13.5 | 12.3 | 14.7 | 11.1 % | 13.5 | 0 | 8.4 |
| longTasks | ms | 1469 | 1383 | 1554 | 7.3 % | 1469 | 0 | 594 |

### dev-4x, drag.margin

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| frameMedian | ms | 113 | 109 | 116 | 3.7 % | 113 | 0 | 23.4 |
| **frameP95** (wide) | ms | 864 | 795 | 933 | 9.9 % | 864 | 0 | 478 |
| frameMax | ms | 975 | 955 | 995 | 2.6 % | 975 | 0 | 139 |
| **over16** | % | 89.8 | 87.3 | 92.2 | 3.4 % | 89.8 | 0 | 17.3 |
| over33 | % | 89.8 | 87.3 | 92.2 | 3.4 % | 89.8 | 0 | 17.3 |
| **workMedian** (wide) | ms | 1221 | 1173 | 1269 | 4.9 % | 1221 | 0 | 336 |
| **workP95** | ms | 1720 | 1711 | 1729 | 0.7 % | 1720 | 0 | 63 |
| **late** | % | 100 | 100 | 100 | 0.0 % | 100 | 0 | 1 |
| **inputMedian** (wide) | ms | 1223 | 1158 | 1287 | 6.6 % | 1223 | 0 | 448 |
| inputP95 | ms | 1711 | 1703 | 1719 | 0.6 % | 1711 | 0 | 54.2 |
| **busy** | % | 97.2 | 97 | 97.3 | 0.2 % | 97.2 | 0 | 1.1 |
| longFrames | count | 9 | 9 | 9 | 0.0 % | 9 | 0 | 1 |
| longTasks | ms | 787 | 609 | 964 | 28.2 % | 787 | 0 | 1234 |

### dev-4x, typing.tester

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **keyMedian** | ms | 45.6 | 45.5 | 45.7 | 0.2 % | 45.6 | 0 | 0.6 |
| **keyP95** (wide) | ms | 61.9 | 59.7 | 64.2 | 4.5 % | 61.9 | 0 | 15.6 |
| keyMax | ms | 70.3 | 70 | 70.6 | 0.6 % | 70.3 | 0 | 2.2 |
| **mainPerKey** | ms | 47.3 | 46.3 | 48.4 | 2.8 % | 47.3 | 0 | 7.3 |
| slowEvents | count | 121 | 121 | 121 | 0.0 % | 121 | 0 | 1 |
| eventP95 | ms | 60 | 56.8 | 63.2 | 6.7 % | 60 | 0 | 22.3 |
| longFrames | count | 43.5 | 40.7 | 46.3 | 8.0 % | 43.5 | 0 | 19.5 |
| longTasks | ms | 284 | 139 | 428 | 63.7 % | 284 | 0 | 1006 |

### dev-4x, typing.lettering

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **keyMedian** | ms | 50.2 | 49.4 | 51 | 2.1 % | 50.2 | 0 | 5.9 |
| **keyP95** | ms | 59.9 | 59.8 | 59.9 | 0.1 % | 59.9 | 0 | 0.4 |
| keyMax | ms | 146 | 141 | 151 | 4.2 % | 146 | 0 | 34.3 |
| **mainPerKey** | ms | 46.5 | 46.1 | 47 | 1.2 % | 46.5 | 0 | 3.1 |
| slowEvents | count | 135 | 135 | 135 | 0.0 % | 135 | 0 | 1 |
| eventP95 | ms | 56 | 56 | 56 | 0.0 % | 56 | 0 | 0.2 |
| longFrames | count | 71 | 67.8 | 74.2 | 5.6 % | 71 | 0 | 22.3 |
| longTasks | ms | 495 | 465 | 524 | 7.4 % | 495 | 0 | 203 |

### dev-4x, typing.palette

| Metric | Unit | Median | p10 | p90 | CV | Session medians | Spread | X |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **keyMedian** | ms | 28.4 | 28.3 | 28.6 | 0.9 % | 28.4 | 0 | 1.4 |
| **keyP95** (wide) | ms | 116 | 112 | 120 | 3.9 % | 116 | 0 | 25 |
| keyMax | ms | 143 | 141 | 144 | 1.6 % | 143 | 0 | 12.5 |
| **mainPerKey** | ms | 33.9 | 32.9 | 34.8 | 3.4 % | 33.9 | 0 | 6.5 |
| slowEvents | count | 134 | 133 | 135 | 0.7 % | 134 | 0 | 5.6 |
| eventP95 | ms | 72 | 72 | 72 | 0.0 % | 72 | 0 | 0.2 |
| longFrames | count | 20 | 19.2 | 20.8 | 5.0 % | 20 | 0 | 5.6 |
| longTasks | ms | 562 | 552 | 571 | 2.0 % | 562 | 0 | 64.1 |

<!-- results:end -->
