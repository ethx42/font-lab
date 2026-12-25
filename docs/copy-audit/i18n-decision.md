# The i18n decision

How Font Lab will speak more than one language, why, and what is still unproven. It closes the internationalisation question of issue #34; `plan.md`, beside this file, turns it into pull requests for issue #35.

Words used here:

- **Catalog**: the file or files that hold every sentence the interface can show in one language.
- **Message**: one entry of the catalog, with an id that says what it means (`trash.restore.action`), and variables in braces (`{family}`).
- **First visit**: every file the browser downloads before the first letters are drawn. Weights are gzip unless said otherwise.
- **Control**: in the study, a test page with its texts written in the code, as the product is today. Candidates are compared with it.
- **Note**: a code and its data, `{ code, data }`, that the engine or the server returns instead of a sentence.
- **Agent**: a program that uses the lab through its tools (the MCP server, the HTTP API or the panel inside the lab).

Evidence, all under `docs/copy-audit/`: `i18n/survey.md` (libraries), `i18n/findings.md` and `i18n/measurements.md` (the study), `i18n/review.md` (an independent review that corrects the study), `i18n/prototypes/` (the code of both), `baseline/baseline.md` (the product today).

## The decision

1. **A typed catalog of our own, with no run-time dependency.** Messages are data in TypeScript. A missing message, a wrong variable or a missing plural form fails `tsc`. Plural rules, lists, numbers and dates come from `Intl`.
2. **The production build is made once per language**, with the sentences written into the code by a build plugin. A visit downloads one language and no ids. The dev server, the API server, the MCP server and the tests read the same catalog at run time, with no build step.
3. **Changing the language saves, then reloads the page.** If the work cannot be saved, the change is refused and says why.
4. **The engine, the API server and the Python pipeline return notes.** `packages/engine/src/judge.ts` stays the one place that decides what is better or worse. The dashboard turns notes into sentences.
5. **Agents always receive English**, whatever the interface language: descriptions, prompts, results and errors. An error carries a stable code and an English sentence that says how to fix the call.
6. **Saved projects are never rewritten.** New history entries, undo labels and proposal titles save a note and are read in the language of whoever looks. Older entries, saved as Spanish sentences, are shown as they were saved.
7. **What the lab generates into a project or an exported file is English**: the description, the starting brief, the default caption, the release notes.

## The requirements of issue #35

"Not shown yet" names the pull request of `plan.md` that has to show it.

| Requirement | How the choice meets it | What shows it |
| --- | --- | --- |
| **Precise.** One thing, one name | The library does not help here: a catalog can hold two names for one thing. The final names come from `names.json` and `glossary.json`, and a check looks for forbidden words in the catalog | Not shown yet: PR 11 (check), PR 39 (findability test on the finished interface) |
| **Complete.** No visible text outside the catalogs, every message in both languages | A message missing from a language does not compile. Text left in the code is found by the audit's extractor, which CI runs with a count that may only go down | Missing messages: tested in the study (`i18n/findings.md`, "Requirement by requirement"). Hard-coded text: PR 11; zero at PR 27 |
| **Reliable.** Mistakes fail the type check or CI | Missing key, wrong variable and missing plural form fail `tsc`. One exception: an id held in a variable passes `tsc` and fails only the build (`i18n/review.md`, "What the type check still catches"), so the build runs in CI | Study and review for flat messages. A plural inside a choice was not in either; a trial of nested types for this document passed under TypeScript 7.1. The real one is PR 10 |
| **Reliable.** No logic reads translated text | Eight places do today. Each is fixed before any translation, with a test that fails first | Five were tried for this document: the tests fail on today's code and pass with the fix. PR 1 to PR 8 |
| **Reliable.** Old projects open and draw the same | Nothing saved is rewritten; ids stay | `scripts/identity.ts`, in every pull request |
| **Maintainable.** Ids with meaning, notes, checks | Ids and translator notes exist for every text in `decisions/*.json`. Notes become comments beside the message; comments weigh nothing in the build (`i18n/review.md`, section 1) | PR 10, PR 11 |
| **Extensible.** Plurals, gender, lists, numbers, dates, units | `Intl.PluralRules`, `ListFormat`, `NumberFormat`, `DateTimeFormat` and `RelativeTimeFormat` behind a small formatter. Gender is a choice by a named variable | Plurals, choices and numbers: study. Lists, dates, units, a plural inside a choice and elements inside a sentence: not shown yet, PR 10 |
| **Extensible.** 40 % longer text, any reading direction | The catalog does not decide this; the layout does. `apps/web/src/styles.css` has 60 lines with physical sides and none with logical ones (`i18n/findings.md`) | Not shown yet: PR 31, with a temporary invented language |
| **Extensible.** A language is one file and its registration | See "What a new language costs" | PR 31 adds one that way and removes it |
| **No cost.** Only the active language is downloaded | Each build holds one language | Shown on the test page (`i18n/review.md`, section 2). On the dashboard: PR 12 |
| **No cost.** Bundle and first load not worse | +0.10 kB in Spanish and +0.09 kB in English on a page with the dashboard's real texts | Bytes and start-up: test page only. On the dashboard: PR 12. See "Zero is not met" |
| **No cost.** No flash of another language or of ids | The language is chosen by a script in `<head>`, before the application is asked for | None seen in the prototypes, but that script was not built. PR 12 |
| **No cost.** Dragging and typing not worse | The built code has the same literals as today, so there should be nothing to pay | **Not measured by the study or by its review.** PR 12, then every fifth migration |
| **English codebase** | Independent of the catalog | PR 42 to PR 44 |

## The approaches compared

All on the review's test page, which holds the 1,853 dashboard texts the inventory had then (1,874 today, with 21 templates that have no words), over a control with the same layout and the texts in the code. Source: `i18n/review.md`, section 2. The control weighs 88.1 kB in Spanish.

| Approach | First visit over the control, Spanish / English | Title later than the control, local / 4 times slower CPU | Notes |
| --- | --- | --- | --- |
| Typed catalog, read at run time | +25.6 / +26.9 kB | +13 / +50 ms | No build step. Every message id is downloaded twice: at the call and in the catalog |
| Typed catalog, ids turned into numbers at build | +6.4 / +6.2 kB | +7 / +24 ms; +2 / +4 with numbers written raw | One build for all languages; could change language without a reload if texts were never read when a module loads |
| **Typed catalog, one build per language** | **+0.10 / +0.09 kB** | +6 / +22 ms; **+1 / +1** with numbers written raw | A build per language; changing language reloads |
| Paraglide, per-locale build | +12.9 / +12.8 kB | On the study's page: +9 / +28 ms | A dependency and its compiler, needed before type check, tests and server |

Two approaches were measured only in the study, on its own page of invented texts with a control of 93.8 kB, so their numbers do not belong in the table above (`i18n/findings.md`, "What decides it"):

| Approach | First visit over the control | Title, local / slower CPU | `tsc` (control 134 ms) |
| --- | --- | --- | --- |
| Typed catalog, read at run time (for reference) | +30.7 kB | +12 / +52 ms | 220 ms |
| i18next with react-i18next | +48.1 kB | +12 / +65 ms | 383 ms |
| Paraglide, default build | +47.0 kB, both languages always | +13 / +30 ms | 152 ms, after 0.4 to 0.6 s of compiling |

On the real dashboard, only weight was taken, from builds that were never opened (`i18n/review.md`, "The same on the real dashboard"). Today's entry is 415.7 kB. The run-time catalog adds 22.8 kB (5.5 %) with the dashboard's texts, and at most 38.4 kB (9.2 %) with those of the engine and of lettering. Numbered ids add 3.6 kB (0.87 %) and at most 7.1 kB (1.7 %).

### Where the study was wrong

The review found fifteen problems. Those that change the decision:

- The study concluded that nobody can meet "not worse beyond the noise". It had found that ids were the cost, and did not try removing them at build. The per-language build meets it to within 0.1 kB.
- It missed that 201 of the dashboard's 1,850 texts in `.ts` and `.tsx` files are read when their module loads (`i18n/review.md`, "Texts read before the language is there"). With a run-time catalog they throw an error unless the messages are loaded before the rest of the application.
- Its control had another layout, which flattered every candidate by 0.9 kB, and up to 1.8 kB with as many areas as the product has.
- It judged i18next too harshly on types: its check for a wrong variable in a translation can be set to fail.
- It called Paraglide's per-locale build experimental only; Paraglide's own page also recommends it for shipping one language.

The rest are in the review's own table.

## Why this one

- It is the only approach measured whose cost for someone who never changes the language is a tenth of a kilobyte.
- The source of truth is the study's preferred one: every mistake it planted in a translation was stopped by `tsc`, against none for i18next.
- It is cheap to undo. Numbers at build and sentences at build are two modes of one plugin over the same catalog, so moving between them changes no message and no call.
- The same catalog runs under plain Bun in the API server, the MCP server and the tests.

## The case against it

**The person this protects does not run a production build.** The designer uses `bun run dev`, where nothing is bundled and the plugin gains nothing. Checked for this document: no command in `package.json` or `README.md` serves a production build. Even the read-only demo (`share:prep`) runs the dev server. Only `vite preview` and the performance harness open one. So the gain is zero for today's users and the cost is real: a compiler to maintain, one build per language, and production code that differs from what is seen in dev. A bug in the plugin would show a wrong sentence only in the build. What it saves is 5.5 % of a bundle that is mostly loaded from the same machine.

The honest alternative is the same catalog with no plugin and a written tolerance of 6 % for the dashboard and 10 % with the engine's sentences (`i18n/review.md`, "The strongest case against it"). The decision stands because the ticket asks for no measurable cost and this is the only way found to meet it, and because the plugin comes after the catalog: PR 12 can be dropped without touching a message.

## The fallback

If PR 12 shows that the per-language build is too costly to keep, or that the browser starts later because a script chooses the build, use numbered ids. It is one build for all languages, +3.6 kB on the dashboard (0.87 %) and at most +7.1 kB with every sentence. The owner has to grant that tolerance, because it is above the limit.

## Zero is not met: the limit has to be 0.3 kB

The brief for this decision called for a tolerance of zero, met by the per-language build. **The evidence does not support zero.** The measured cost is 0.10 kB, the helpers for plurals and numbers, and `bun scripts/copy-audit/measure.ts --compare` allows 0 bytes, so it would refuse a correct implementation. The review asks for a fixed 0.3 kB, and the plan adopts it in PR 11. The limit is for the mechanism, with the same words on both sides. Better or longer wording also changes bytes; that is the price of the words, and is reported apart.

A second cost is time. The first `Intl.NumberFormat` of a page takes about 5 ms, or 20 on a slow CPU, in every design (`i18n/review.md`, "Start-up"). Hence a rule: a whole number under 1,000 is written without `Intl`, and nothing formats a larger one before the first letters are on screen.

## The baseline

What later pull requests are compared with. Source: `baseline/baseline.md`, commit f4335bb, production build unless said otherwise.

| Measure | Today | Threshold for "worse" |
| --- | --- | --- |
| Scripts of the entry | 415,717 bytes | exact |
| Everything a first visit downloads | 591,380 bytes | exact |
| First letters on screen, cold load | 207 ms | 8.8 ms |
| Script time until then | 95.4 ms | 4.2 ms |
| First letters, dev server, cold | 423 ms | 13.7 ms |
| Dragging a point: work per frame, 95th percentile | 5.5 ms; no late frames | 1.5 ms (wide); 1 point |
| Dragging the weight slider: the same | 17.9 ms; 7.7 % of frames late | 2.6 ms; 5.4 points (wide) |
| Dragging a margin: the same | 6.9 ms; no late frames | 2.2 ms (wide); 1 point |
| Typing in the Tester: key to screen, median and 95th percentile | 25.4 and 32.9 ms | 1 and 0.6 ms |
| Typing in a lettering piece | 25.2 and 32.6 ms | 0.3 and 0.4 ms |
| Typing in the command palette | 25.4 and 33 ms | 0.3 and 0.8 ms |

**Its one limit.** The run has three sessions. The load average at the start of the first was 9.8 on 11 cores, and 2.6 for the other two, so the first session started on a machine that was still settling. The file marks its own run provisional for that reason: do not use it to decide a merge. The baseline is to be retaken on the machine and on the day the first pull request that it judges is measured. The bytes are exact. "Wide" means that the threshold is over a fifth of the value, so "the same" proves little.

The weight slider already misses a frame, before any of this work. That is defect B024 of `behaviour-findings.md`; internationalisation must not make it worse and does not have to fix it.

To retake it, use a quiet machine, plugged in, with no other lab, build or agent at work. It takes about 70 minutes and replaces the files:

```sh
bun scripts/copy-audit/measure.ts
```

Compare a change with it:

```sh
bun scripts/copy-audit/measure.ts --out /tmp/after
bun scripts/copy-audit/measure.ts --compare docs/copy-audit/baseline/baseline.json --out /tmp/after
```

## The catalog

A new package, `packages/copy`, imports the types of the engine and of lettering. The dashboard, the API server and the MCP server import it. The engine never does. Area files keep each message near its neighbours: `trash`, `glyphEditor`, `engine` and so on.

The final wordings in `decisions/*.json` are written in ICU MessageFormat, the usual notation for plurals and choices (`{count, plural, one {…} other {…}}`). The study's prototype cannot hold all of them. They need five things it lacks: a plural inside a choice, lists (some with each item in quotation marks), dates and units, signed numbers and percentages, and elements inside a sentence. `decisions/README.md` defines the formats. A script turns the ICU text into typed data; nobody retypes a sentence.

A trial for this document typed a message as a string, a plural or a choice whose cases are messages in turn. Under TypeScript 7.1 it accepted correct catalogs and refused a missing message, a variable renamed inside a nested case, an unknown case and a plural form missing from a nested plural. It was a trial of types only.

**Spanish `many`.** Spanish has a third plural form, used for exact millions. The review recommends requiring it. The plan makes it optional, with `other` as its stand-in, because no count in the lab reaches a million, and every form is downloaded: 88 of them weighed 0.6 kB (`i18n/review.md`, section 1), twice the limit. A language's file declares which forms are required, so Polish would have to supply `few` and `many`.

**«y» and «e».** `Intl.ListFormat` in Spanish writes «rn e hi», which the engine's own function gets wrong today. It looks at the first character of the item, so if the item already carries its quotation marks it writes «y», which is wrong. The formatter therefore gives `Intl` the bare items and puts the marks on the parts it returns (`formatToParts`): «rn» e «hi». Checked under Bun 1.3.10.

## What a new language costs

- **One file**, `packages/copy/src/languages/<code>.ts`, with every message, and **one registration** in `packages/copy/src/languages.ts`: its code, its own name, its reading direction and the plural forms it needs. English and Spanish split that file by area because people edit them; a new language may do the same or stay whole.
- **The type check** names every message that is missing, has other variables or lacks a plural form.
- **The build** makes one more folder. The dashboard builds in about 3.5 seconds today, so two languages take about 7 (`i18n/review.md`, "What each variant does and asks"). Readers of the other languages download nothing more.
- **CI** builds it and compares every compiled sentence with the formatter's.
- **People** still have to judge the wording, look at the layouts and, for a language read from right to left, look at every screen.

## The default language

- **A new installation** follows the browser: Spanish for `es` and its variants, English otherwise.
- **An existing installation** stays in Spanish until the designer chooses, and is told once where the setting is.
- The choice is kept in the browser.

**The sign of an existing installation is the browser's own memory, not projects on disk.** The brief for this decision named both. The repository tracks seven sample projects (`git ls-files projects`), so a fresh clone has projects too, and an English speaker would be given Spanish. The usable sign is a key the dashboard already writes, such as `fontlab:lastProject` (`apps/web/src/lib/persistence.ts`). It must be read before the dashboard starts, because opening any project writes it. The consequence: the same designer in a new browser, or with its data cleared, counts as new.

## Questions for the owner

None blocks the start. Each has a recommendation that applies unless the owner writes the sentence that overrules it.

| Question | Recommendation | To overrule, write |
| --- | --- | --- |
| How much heavier may the first visit be? | 0.3 kB for the mechanism, not zero | "I accept 1 % now and 2 % with all sentences" (then numbered ids and one build), or "I accept 6 % and 10 %, no plugin" (then no compile step) |
| What does an existing installation show first? | Spanish, with one notice of where the setting is | "Follow the browser for everyone" |
| In what language are the starting brief and the default caption written? | English, for both, as everything the lab generates. The audit's translator objects: after creation they are the designer's own text (`review/ties.md`, 12) | "These two texts are the designer's own" (then the interface language at creation, once) |
| Is the family-wide panel called «Parámetros» or «ADN»? | Parameters / «Parámetros», with "the DNA of your typeface" as its subtitle (`review/ties.md`, 1) | "I want the panel to have a character of its own" |
| Is «Lettering» or «Rotulación» the Spanish for one-off pieces? | «Lettering», with «rotulación: logotipos y títulos» as its subtitle (`review/ties.md`, 2) | "The Spanish interface speaks Spanish" |
| The joins knob runs backwards: 1 means no thinning (B018) | Rename it "Join thickness" / «Grosor en las uniones». Saved values stay | "Invert the control" (then a tested migration, or a control that shows the opposite of what is saved) |

## What is not known

- The per-language build has never run with the real dashboard. Its numbers come from a test page.
- The script that chooses the build in `<head>` was not built, and it may start the download later than a plain script tag.
- Dragging and typing were not measured with any candidate.
- Everything was measured on one Mac, in Chrome. Nothing on Windows, Linux, Safari or Firefox.
- The review's English was the Spanish with its letters replaced, of equal length. What the real English weighs is unknown.
- The dev server with one catalog file per area and language was not measured with the real number of areas.
