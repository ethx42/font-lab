# Review of the i18n study

Independent review of `survey.md`, `measurements.md` and `findings.md`, made on 2026-12-24. Raw numbers: `review-measurements.json`. Code: `prototypes/review-compiled/`.

**In short.** In bytes, one design meets the rule for both languages. In start-up time it meets it on one condition: no number is formatted with `Intl` while the page starts (5 ms, or 20 on a slow CPU). Dragging and typing were not measured.

The study's numbers reproduce to the byte. Its conclusion, that nobody can meet "not worse beyond noise", does not hold: four fifths of the extra 30.7 kB is message ids, and the same typed catalog, compiled at build time, does not ship them. One build per language costs about 0.1 kB more than text in the code. A catalog that can change language without a reload has a floor above zero: 3.6 kB in the real dashboard, 0.9 % of its 416 kB.

Sizes are gzip level 9 unless said; 1 kB = 1,000 bytes.

## 1. Where the extra bytes come from

**Mostly message ids, written once at the call and again in the catalog:** eight tenths with the study's messages, seven with the real texts. Nothing else comes near. No translator notes or metadata are shipped, and only one language is loaded.

Each row changes one thing in the study's own 1,600 messages, in Spanish, and builds again. The rows add up.

| Part | Study's messages | Real dashboard texts |
|---|---|---|
| Ids, at the call and in the catalog | +24,497 (9,123 in the entry, 15,374 in the chunk) | +17,696 |
| What replaces a text at its call (a number and `t(...)`) and the 0.9 kB formatter | +5,367 | +5,832 |
| Variable names (`{family}` in the text, `family:` at the call), `:number`, `by` | +1,554 | +1,562 |
| Spanish `many` in 88 plurals, which the control does not have | +633 | 0 |
| Area objects spread into one | +114 | +476 |
| The texts themselves: in a chunk of their own, less inside the entry | -566 | +49 |
| **Total against the same page, same layout, texts in the code** | **+31,599** | **+25,615** |
| The study's control is itself larger, see below | -851 | -1,834 |
| **Total against the study's control** | **+30,748** | **+23,781** |

- **The premise was right:** moving the texts to a chunk costs nothing (-0.6 and +0.05 kB). What costs is naming them.
- **Ids weigh as much as the texts.** Those made here for the real texts average 20.6 characters (the study's, 21.2); the real texts average 24.6 and the study's filler 46. Gzip also looks back only 32 kB, so the second copy of an id is not free even inside one file.
- **Notes:** comments beside messages already vanish in the build. Stripping them saves 0.
- **Filler** compresses like real text. Its fault is its length, which makes ids look relatively cheaper than they are.
- **The control has another layout:** one array and one helper per area, against one file of calls in every candidate. That made the study's gap 0.9 kB too small (1.8 kB with 58 real areas).

Method: `bytes.ts`, `bytes2.ts` and `empty.ts` (the same page with every text emptied). The two last steps of the table come from that empty page.

## 2. Can a design meet the requirement?

**Yes: one build per language, with the typed catalog as the source.** The call `t('trash.isBack', { family })` stays in the code. In a production build, a plugin of about 95 lines replaces it with the sentence.

### Method

- **Texts:** the 1,853 dashboard rows of `inventory.json`, one message per row, repeats and fragments included, plus 11 messages the test page asks for by name. The control and all variants read the same file.
- **English is a stand-in:** the Spanish with each letter replaced by another. Same length and redundancy, no shared words. It says nothing about real English, which will have its own length.
- **Control:** the same page with the texts in the code, one language, and the calls in one file as in the variants.
- Every variant below was opened in Chromium: all 1,864 sentences are equal to those of the study's formatter, except (c) chosen at build, checked in Spanish only, and (b) as data, which was only weighed.

### Bytes

| Variant | Language | Entry | First visit, raw | First visit, gzip | Brotli | Over the control, gzip / brotli |
|---|---|---|---|---|---|---|
| Control | es | 88.1 | 289.4 | 88.1 | 76.4 | |
| | en | 88.0 | 288.7 | 88.0 | 76.5 | |
| Study: typed catalog | es | 83.3 | 392.4 | 113.8 | 98.4 | **+25.6** / +22.0 |
| | en | 83.3 | 391.7 | 114.9 | 99.7 | **+26.9** / +23.1 |
| (a) Notes stripped | both | | | the same | | none are shipped |
| (b) Ids become numbers | es | 76.0 | 308.6 | 94.6 | 79.9 | **+6.4** / +3.5 |
| | en | 76.0 | 307.9 | 94.3 | 80.1 | **+6.2** / +3.6 |
| (b) with texts as data and numbered variables | es | 76.2 | 306.6 | 94.0 | 79.4 | **+5.9** / +3.0 |
| (c) Named exports, chosen at load | es | 82.9 | 402.3 | 119.9 | 104.9 | **+31.8** / +28.5 |
| | en | 82.9 | 401.6 | 120.0 | 105.5 | **+31.9** / +29.0 |
| (c) Named exports, chosen at build, inlined by Rolldown | es | 90.8 | 300.5 | 90.8 | 78.6 | **+2.7** / +2.2 |
| | en | 90.6 | 299.8 | 90.6 | 78.7 | **+2.6** / +2.2 |
| **(d) One build per language, texts inlined** | es | 88.2 | 289.6 | 88.2 | 76.4 | **+0.10** / +0.04 |
| | en | 88.1 | 288.9 | 88.1 | 76.7 | **+0.09** / +0.14 |
| Paraglide per-locale, for comparison | es | 101.0 | 344.1 | 101.0 | 87.1 | +12.9 / +10.7 |
| | en | 100.8 | 343.4 | 100.8 | 87.3 | +12.8 / +10.8 |

The 0.1 kB of (d) are the helpers for plurals and numbers, which the control lacks. They do not grow with the messages.

### The same on the real dashboard

`product.ts` builds a copy of `apps/web` (Vite 8.4.4) and takes the inventoried texts out of its code. The untouched copy gives 415,716 bytes, against 415,717 in the baseline. **Bytes only: these builds were not run.**

| | Texts taken | Entry | First visit | Over today |
|---|---|---|---|---|
| Today | 0 | 415.7 | 415.7 | |
| Study's layout | dashboard, 1,836 | 410.4 | 438.5 | **+22.8 (5.5 %)** |
| (b) numbers | dashboard, 1,836 | 402.1 | 419.3 | **+3.6 (0.87 %)** |
| Study's layout | and engine, lettering: 2,923 | 406.2 | 454.1 | +38.4 (9.2 %) |
| (b) numbers | and engine, lettering: 2,923 | 393.2 | 422.8 | +7.1 (1.7 %) |

- The rows with engine and lettering are an upper bound: the catalog there also holds texts that the entry had dropped as unused.
- Inlining was tried too and gives -8 bytes, but that only proves the tool puts texts back where they were. The evidence for (d) is the prototype.
- Numbers follow the order in which modules arrive, so two runs differ by up to 0.2 kB.

### Start-up

Title in ms over the control in the same language, with a 95 % bootstrap interval. 20 loads each, random order, load average 13 to 16. Real texts, Spanish.

| | Local, 1x | Local, 4x slower CPU | 40 ms, 1x | 40 ms, 4x |
|---|---|---|---|---|
| Control again (noise) | +2 (-2 to +7) | +2 (-5 to +13) | +2 (-2 to +4) | -1 (-8 to +5) |
| Study: typed catalog | +13 (+10 to +17) | +50 (+45 to +62) | +30 (+27 to +33) | +64 (+55 to +70) |
| (b), import started in `<head>` | +7 (+4 to +11) | +24 (+16 to +34) | +8 (+5 to +13) | +24 (+17 to +33) |
| (d) | +6 (+3 to +8) | +22 (+13 to +35) | +6 (+2 to +10) | +22 (+16 to +30) |
| **(d), numbers written as the control does** | +1 (-3 to +3) | +1 (-3 to +7) | +2 (-1 to +4) | -8 (-14 to 0) |
| (b), numbers written as the control does | +2 (-1 to +8) | +4 (-3 to +11) | +5 (+2 to +8) | -2 (-9 to +8) |

The last two rows come from a second run with its own control, whose repeat gave +1, +3, 0 and -5. The -8 of (d) is therefore noise, not a gain. The +5 of (b) at 40 ms is just outside the noise.

**All the delay of (d) is the first `Intl.NumberFormat` of the page, not the layer.** The control prints numbers raw; the variants format them (`1,404` in English; Spanish separates from 10,000). That is a gain in correctness with a price: about 5 ms, or 20 on a slow CPU. It is avoidable at start: whole numbers below 1,000 look the same in both languages, so they need no formatter. The dashboard calls `toLocaleString('es')` in several places today; whether one runs during its start was not checked.

Drawing 200 controls again takes 0.053 ms in (d) and in the control, 0.057 in (b) and 0.065 in the study's catalog. The step for (b) is at the edge of the noise.

### What each variant does and asks

| | Study's catalog | (b) Numbers | (c) Exports, at build | (d) Inlined |
|---|---|---|---|---|
| Other language in the first visit | no | no | no | no |
| Flash of a language or an id | none seen; empty until the chunk arrives | the same | impossible after the right build is chosen | the same as (c) |
| Change of language | in place | in place | reload, whole bundle again | reload, whole bundle again |
| Asks of the build | nothing | the plugin | two builds, `inlineConst: 'all'`, an alias; no plugin | the plugin, two builds |
| Asks of who writes | nothing | keys written at the call, not in a variable | each message an `export`; functions, not data | the same as (b) |
| Server, MCP, tests, dev server | unbuilt | unbuilt, with the study's formatter | unbuilt | unbuilt, with the study's formatter |

- **Build time:** the dashboard takes about 3.5 s to build here, so (d) about 7 s. Angular compiles once and then writes each language into the result, which avoids the second build ([docs](https://angular.dev/guide/i18n/merge)).
- **Picking the build:** a script in `<head>` can start the entry of the right language, so no server rule is needed. This was not built.
- **Cache:** changing language in (d) downloads the 416 kB again, against about 17 kB for a chunk in (b).
- **Unsaved work:** a reload must first wait for the save. `persistence.ts` already listens to `beforeunload`; the path was not tried.

### What the type check still catches

`tsc` reads the source, which (b) and (d) do not change, so **they lose nothing**. The plugin adds a second net.

| Broken | `tsc`, study's source, (b), (d) | The build of (b) and (d) | `tsc`, (c) exports |
|---|---|---|---|
| Key missing in Spanish | fails | fails | fails |
| Key only in Spanish | fails | passes | fails |
| Variable renamed in Spanish | fails | fails | fails |
| Variable left out in Spanish | fails | passes | **passes** |
| Plural `other` missing | fails | passes | fails |
| Plural `many` missing in Spanish | passes as written; **fails** once the type asks for it | passes | the same |
| Call: wrong variable name | fails | fails | fails |
| Call: wrong type of value | fails | passes | fails |
| Call: unknown key | fails | fails | fails |
| Call: key held in a variable | passes, and is safe at run time | **fails** | passes |

- **Spanish `many`:** the study tried its per-language type beside the catalog. Wired into the whole catalog it works: `tsc` named the two plurals that lacked `many`, passed when they were added, and failed again when another was deleted.
- **The last row is the real constraint** of (b) and (d). A label table must hold `t('…')` results or functions, not ids.

### Outside React

- **Engine and lettering:** `say(t, note)` with `{ code, data }` compiles in both modes, although `data` is not a literal object.
- **Server and MCP:** `server.ts` runs under plain Bun with the same source and writes English.
- **Workers:** Vite applies `plugins` to workers only in dev; a build needs `worker.plugins` ([docs](https://vite.dev/config/worker-options)). With it, a worker writes the right sentences in both modes. Without it, they are still right, but the worker carries the run-time catalog, both languages as chunks.

### Texts read before the language is there

**201 of the dashboard's 1,850 texts in `.ts` and `.tsx` files sit outside any function**, in constants that run when the module loads (`Tester.tsx` 33, `Inspector.tsx` 23, `drawing.ts` 23). With the study's `t`, they throw (`current` is not a function yet; tried). No type catches it, and the study does not mention it.

- In place, each must become a function, or it keeps the old language.
- If a language change reloads the page, they can stay, provided the messages load before the app's modules (`await start(l)`, then `import('./App')`). In (d) production needs nothing.

### (e) Anything better?

Nothing found beats (d).

- **Rolldown `chunkImportMap`** saves cache when hashes change, not bytes. **`inlineConst: 'all'`** is what makes (c) work: switched off, (c) is +8.7 kB. Its default, `smart`, is documented for conditions only and was not tried.
- **Numbers per area** (`$m[3][7]`) are no smaller than one number: +6.6 kB.
- **Paraglide per-locale** is (d) from someone else, at +12.9 kB, because each message stays a function.

## 3. Is the method sound?

**Mostly yes. The measuring is careful; the control and the reading have faults.**

- **Reproduced to the byte:** control 93,781 and typed catalog 124,529 in a first visit; functions, i18next and Paraglide within 0.1 kB.
- **Reproduced within the spread:** the typed catalog's title over the control, on the study's messages with 12 loads: +11, +52, +35 and +68 ms, against the study's +12, +52, +34 and +70.
- **How it was served:** production builds, brotli, `no-store`, a new browser context for each load, headless Chromium, CPU and network slowed through DevTools, 25 rounds in random order, the first left out. All sound.
- **"Title"** is when the heading enters the page, not when it is painted. It is fair between variants, since all 200 controls enter with it.
- **Type-safety matrix:** nine of its entries for the typed catalog were broken again here, by another script; all agree.

**Survey.** I opened the pages behind sources 1 to 4, 6, 7, 9, 16, 18, 20, 24, 28, 29 and 30, and asked the registry again. All versions, dates and release counts are right. Two claims are not supported as written:

1. "i18next's linter requires only what whole numbers below one million select [9]" is said of ICU and MF2 messages only. The prototype uses i18next's own format, where that check does not run.
2. "Its makers call it experimental" is true of the per-locale option, but the same page also calls it "the recommended approach for shipping only the active locale's messages" [20]. Leaving that out tilts the comparison.

The others (5, 8, 10 to 15, 17, 19, 21 to 23, 25 to 27) were not reopened.

## 4. What the rule should be

**Keep the rule. (d) meets it in bytes. It meets it in start-up time only if no number is formatted with `Intl` at start, or if the owner accepts that cost by name.** Two corrections to how it is checked:

1. **Count everything a first visit downloads.** The baseline's method (`baseline/baseline.md`, step 1) allows 0 bytes, but only on *eager* files, and expects a language as a new *lazy* file. By that gate the study's catalog passes, 5 kB lighter, while every visitor downloads 23 kB more.
2. **Allow a fixed 0.3 kB, not 0.** The helpers for plurals and numbers take 0.1 kB in any design. Zero would refuse correct plurals.

| | Default language (English) | Spanish |
|---|---|---|
| (d) | text in the code, +0.1 kB | the same |
| (b), dashboard texts | about +3.6 kB, 0.9 % of 416 kB | the same |
| (b), all sentences | at most about +7.1 kB, 1.7 % | the same |
| Study's catalog | +22.8 kB, 5.5 % | the same |

- Nobody pays for the other language in any of them.
- The dashboard rows were measured in Spanish. English should pay the same, since the overhead does not depend on the text; its own sentences may be longer or shorter than today's Spanish.
- **If the language must change without a reload, 3.6 kB is the smallest cost found**, about 2 bytes per message for the number that stands where the text was. The owner would have to grant about 1 % now and 2 % with the engine's sentences. The test page gives a higher figure for the same variant, 6.4 kB; I did not isolate why. The rule should use the dashboard's, because it is the real code, and be checked again on the first area that is moved.
- **Numbers with separators** cost 5 ms at the first one, 20 on a slow CPU, in every design. Either avoid them at start, as above, or accept it by name.
- **Dragging and typing were not measured** in any variant. (d) leaves the same literals in the code as today, so nothing should change there; (b) adds a lookup per text drawn.

## Problems found in the study

| # | Severity | Problem |
|---|---|---|
| 1 | High | Concludes that the requirement cannot be met without having tried to compile the catalog, though it had found that ids were the cause and that a build step could remove them. |
| 2 | High | Texts read when a module loads (201 in the dashboard) throw with the proposed `t`. Not mentioned. |
| 3 | High | "The rest is mostly ids" is left without a budget, and the overhead is reported as the price of a translation layer rather than of this layout. |
| 4 | Medium | The product was not measured, although a build in a temporary folder is enough for bytes. |
| 5 | Medium | The control's layout differs from the candidates', and flatters every candidate by 0.9 kB. |
| 6 | Medium | English rows are compared with the Spanish control. Against the same texts in English, +32.1 kB is +28.0. |
| 7 | Medium | The candidates format numbers and the control does not. The study isolates `NumberFormat` as a diagnosis, but its verdict table still charges it to the layer. |
| 8 | Medium | The typed catalog carries 88 `many` forms that the control lacks (0.6 kB), while the text says `many` is left out on purpose. |
| 9 | Medium | The filler is twice as long as real dashboard texts, so the overhead looks smaller relative to the text than it is. |
| 10 | Medium | "Plural `many` absent" was tested on a message that never had one, so nothing was removed. The per-language type was not wired into the catalog. |
| 11 | Medium | i18next's "warning only" for a wrong variable in a translation is the default, not a limit: `lint.checkTranslationPlaceholders` can be set to `'error'`. Its rows in the type-safety matrix are too harsh. |
| 12 | Medium | The test that shortens ids gives 18.2 kB. It leaves short ids in both places, so it understates them: removed, they are 24.5 kB. |
| 13 | Low | Paraglide's per-locale build is presented as experimental only; its page also recommends it. |
| 14 | Low | The linter's rule for `many` is cited for a format it does not cover. |
| 15 | Low | The dev server, which is what the designer runs, was measured in fixed order with 13 area files. The real texts come from about 60 files; one catalog file for each would add that many requests per language. Not measured. |

One more, in the baseline and not in the study, **High**: its bundle check counts eager files only (section 4), so it would pass a first visit 23 kB heavier.

## Recommendation

**Write the messages as the study proposes, and compile them for production with one build per language (d).**

- The source is the study's typed catalog: ids with meaning, notes as comments, one type for every mistake, `many` required in Spanish. In dev, in the server, in the MCP server and in the tests it runs as it is, with the study's formatter.
- The choice is cheap to reverse. (b) and (d) are two modes of one plugin over the same source, so moving between them changes no message and no call.
- Changing language reloads the page in every mode, dev included. That keeps one behaviour, and lets the 201 constants stay.
- Before it is adopted, the plugin needs what the prototype lacks: source maps, calls found by their binding and not by the name `t`, and a test that compares every compiled sentence with the formatter's.

### The strongest case against it

**The person this protects does not run a production build.** The designer uses `bun run dev`, where nothing is bundled and (d) saves nothing. There the gain is zero, and the price is real: a compiler to maintain, two builds, and production code that differs from what is seen in dev. A bug in it would show a wrong sentence only in the build. The 23 kB it removes are 5.5 % of a bundle that is mostly loaded from the same machine.

If the owner sees it that way, the honest answer is the study's catalog with no plugin, and a written tolerance of 6 % for the dashboard and 10 % with the engine's sentences, not a rule that is met on paper because a chunk does not count.
