# Findings

Evidence for the choice of a translation layer. The facts come first and a preference last. Sources: `survey.md` (libraries), `measurements.md` (numbers), `prototypes/` (code). Paths of the product are as they are on this branch.

The finalists: a **typed catalog** with no dependency, as data or as functions; **i18next 27** with react-i18next 18; and **Paraglide 3.5**, in its default build and in its per-locale build, which its makers call experimental.

## What decides it

1. **No candidate starts as fast as text written in the code.** Measured against `hardcoded`, the same page with the same Spanish texts inline, as the product is today. The control served twice differs by 0 to 3 ms, and every finalist is beyond that. "Not worse beyond noise" is **not met by anyone**.

   | Spanish, against the control | Entry, gzip | First visit, gzip | Title, local server | Title, local, CPU 4x slower | Title, 40 ms network |
   |---|---|---|---|---|---|
   | Control | 93.8 kB | 93.8 kB | 17 ms | 44 ms | 166 ms |
   | Typed catalog, data, `modulepreload` | -9.0 kB (-10 %) | +30.7 kB (+33 %) | +12 ms | +52 ms | +34 ms |
   | The same, import started in `<head>` | -9.0 kB (-10 %) | +30.8 kB (+33 %) | +5 ms | +48 ms | +29 ms |
   | Typed catalog, functions | -9.1 kB (-10 %) | +31.5 kB (+34 %) | +11 ms | +52 ms | +36 ms |
   | i18next | +9.4 kB (+10 %) | +48.1 kB (+51 %) | +12 ms | +65 ms | +45 ms |
   | Paraglide | +47.0 kB (+50 %) | the same | +13 ms | +30 ms | +40 ms |
   | Paraglide per-locale | +12.5 kB (+13 %) | the same | +9 ms | +28 ms | +16 ms |

   Intervals, English and the other conditions are in `measurements.md`. Part of the delay is the first `Intl.NumberFormat`: without it, and with the import started in `<head>`, the typed catalog is level with the control on a local server, but still 28 ms late with the slow CPU and 24 ms on the network. The product itself was not measured.
2. **The active language should be its own chunk, asked for in `<head>`.** Starting the import there is as good as or better than `modulepreload`, up to 24 ms at 4x on the network. With English inside the entry instead, a reader of Spanish downloads both languages (+71.8 kB) and starts later than with either chunk. The other language stays out in all but Paraglide's default build.
3. **Only the typed catalog as data stops every mistake tried in a Spanish translation at `tsc`** (but for `many`, which the prototype leaves optional and a type per language does catch: see "Another language"). i18next lets all seven pass `tsc`, and catches three of them with its own check. Paraglide needs `inlang check` for five.
4. **Paraglide's default build sends Spanish to everyone.** The per-locale build does not, and is the lightest and fastest to start, but it has no watch mode, the server must choose a folder per language, and changing language reloads the page.
5. **Nothing is slow enough to feel while dragging.** 200 controls take 0.06 ms with the text in the code, 0.08 with either catalog, 0.09 with Paraglide and 0.58 with i18next. The differences are beyond noise, and the largest is 3 % of a frame.

## Requirement by requirement

| Requirement | Typed catalog, data | Typed catalog, functions | i18next | Paraglide |
|---|---|---|---|---|
| **Precise:** one name everywhere | no help: a glossary check is ours | same | same | same |
| **Complete:** both languages have all | `tsc` | `tsc` | `i18next-cli status` in CI | `inlang check` in CI |
| Missing key at a call | `tsc` | `tsc` | `tsc` | `tsc` |
| Wrong variable in a translation | `tsc`, naming the message but not the variable | renamed: `tsc`. Left out: a script | a warning that does not fail | renamed: `tsc`. Left out: `inlang check` |
| Wrong kind of value at a call | `tsc` | `tsc` | text for a number: `tsc`. Number for text: passes | passes |
| Unhandled plural | `tsc` | `tsc` | `status` | `inlang check`; a Spanish form written `other`, as in its documentation, and not `*`, prints the id at 1,000,000 |
| Same message in browser, server and MCP | yes, no build | yes, no build | yes, no build | yes, after compiling |
| Message beside its area, notes for translators | TypeScript files with comments | same | TypeScript files; its CLI wants JSON, so there is an export step | JSON per area; notes not verified |
| Hard-coded text | our script (5 of 6 planted) | same | `lint` (2 of 6) | nothing of its own |
| Unused messages | our script | same | `status --unused`, with false alarms | `inlang check` |
| Plurals, numbers, choices | yes; **not** a plural inside a choice | anything TypeScript can say | yes | yes |
| Lists, dates, units | not built; `Intl` directly | same | formatters built on `Intl`, not tried | not tried |
| Sentence with a `<b>` inside | not built | not built | `Trans` component, not tried | not tried |
| Another language | 13 area files, one that joins them, and three lists | same | same | 13 message files and `settings.json` |
| Only the active language downloaded | yes | yes | yes | default **no**; per-locale yes |
| Flash of another language | none seen | none seen | none seen | none seen |
| First visit in English, gzip, over the same page with English inline (first run) | +29.6 kB | +30.4 kB | +46.3 kB | +42.9 kB; per-locale +12.9 kB |
| `tsc`, median (English inline: 134 ms) | 220 ms | 181 ms | 383 ms | 152 ms, after 0.4 to 0.6 s of compiling |

## The design questions

Answered for the typed catalog, saying where another choice would change the answer.

### Who owns the sentences of the engine and of lettering

Today they write them: `Check` in `packages/engine/src/checks.ts` has `title`, `detail` and `fix`, and `Finding` in `judge.ts` has `text`. The prototype does what the ticket asks: the engine returns `{ code, data }`, a union type with the data of each code, and one function, `say(t, note)`, turns it into a sentence. A code without a sentence does not compile, because the `switch` would have an end without a value.

- **A place that works:** a new package, for example `packages/copy`, that imports the types of the engine and of lettering, holds the catalogs by area, and is imported by the web, the server and the MCP server. The engine never imports it.
- **The other way:** each catalog inside its package, under a separate entry. The message is closer to its code, but a language is then spread over several packages.

**Logic that reads the text today must change first.** `packages/engine/src/drawing-lint.ts` compares `k.detail === l.detail` (line 181) and groups by `l.detail.split(' ')[0]`, the first word of the Spanish sentence (line 184). A translation would change its results. This is the one place that a search of the packages and apps found; a search by pattern can miss others.

### English for the server and for agents

`prototypes/typed-catalog/server.ts` does it in ten lines under plain `bun`: `formatter('en', messages)` with the English file imported directly, and `say(english, note)`. The same note goes to the browser as code and data. An API error could carry `code`, `data` and the English sentence: the dashboard uses the first two and an agent reads the third. About 75 places create errors today (41 in the server, 11 in the engine, 5 in lettering, 18 in the web).

i18next does the same with `createInstance()`. Paraglide needs its compiled folder before `bun apps/server`, the tests and `tsc`.

### Spanish sentences already saved

`HistoryEntry` is `{ rev, author, message, at }`: the sentence itself is saved, and the title of an accepted proposal becomes that message. Old histories already mix languages: «Cursiva de «…»» beside `Restore rev 3` and `Edit`.

- **Old entries are shown as they were written.** Nothing tells a sentence of the lab from one that a person or an agent wrote, so translating them would be a guess. No file is rewritten.
- **New entries** keep an English `message`, so the file can be read by itself and by agents, and may add an optional `note: { code, data }`. With it the dashboard says it in the user's language; without it, it shows `message`.

### English written by the browser itself

What the lab generates must be English in every interface language, but a browser in Spanish does not download English. It happens today: `takeSnapshot` in `apps/web/src/lib/store.ts` names a snapshot `Instantánea …`, and it is saved. Two ways: save code and data and say it when it is shown, which needs no English in the browser; or a small area `generated`, English only, inside the entry. Anything composed by the server has no problem.

### Choosing the language without a flash

The prototype chooses in this order: what the user stored, the first language of the browser that the lab speaks, English. A short script in `<head>` does it before anything loads, sets `<html lang>`, and asks for that language's chunk at once. The page draws only when the messages are there: an empty page for that moment, never another language. Without the early request, the title came 40 ms later on a network of 40 ms.

- **For the owner: people who already use the lab.** They have it in Spanish without ever choosing. With this order, someone whose browser is in English would find the lab in English after the update. If a `fontlab:*` key exists and no language is stored, starting them in Spanish once would avoid the surprise.
- The rule lives twice, in the script and in `locale.ts`, so it needs a test that compares them.
- Under `vite` there are no chunks to ask for early. The start was of the same order as that of the page with English inline, with 16 more requests, 13 of them the area files.

### Web workers

They need no messages. `judge.worker.ts` and `fitness.worker.ts` would send codes and data, and the page writes the sentence. What must change is `error: e.message`, which six workers send today: a known error needs a code, and an unknown one a general sentence with the original as a detail. `lettering.worker.ts` also sends its own text, `'Sin dibujo'`. If a worker ever needs text, `format.ts` has no DOM or React in it, but it would download the catalog again.

### A made-up language 40 % longer

`prototypes/typed-catalog/src/locales/locale-xa.ts` is one file of about 10 lines: it reads the English, puts accents and adds length, and keeps the variables. Its texts came out 1.38 times as long; very short ones do not grow (`[Cløsê]`), so it should have a minimum. It compiles, and was not added to the list of languages. It was not looked at inside the lab, so **whether the layouts bear it is not known**.

### Another language

The ticket asks for two things that pull apart: a message beside its area, and a language in one file. With areas, a language is 13 files here, one that joins them, and three lists: `LOCALES`, the `import()` map, and the script in `<head>`, where the prototype repeats the ids by hand. The script should be written from the first list. One file per language also works, as the made-up one shows, and then the areas are only prefixes of the ids.

**The plural type should ask each language for its own forms, and already for Spanish.** Bun and Chrome agree: Spanish has `one`, `many` and `other`, with `many` for 1,000,000; English has `one` and `other`. The prototype asks for `one` and `other` everywhere, so a missing Spanish `many` compiles, and so does a missing Polish `few`.

`typed-catalog/src/plurals-per-language.ts` shows the change: a list of forms per language, and a type made from it. `tsc` then refuses Spanish without `many` (`TS2741`), English with it (`TS2353`) and Polish without `few`. Types cannot know that the list is right, so `check-plurals.ts` compares it with `Intl`. It was tried apart, not built into the catalogs. Its price is a third form in every Spanish plural («1.000.000 de piezas»), read only at exact millions. `i18next-cli status` already knows the forms of each language.

### Right to left

The layer does not get in the way: the direction can be one more field of the list of languages, set with `lang`. The rest is work of its own:

- `apps/web/src/styles.css` has 60 lines with physical sides (`margin-left`, `left:`, `text-align: left`) and none with logical ones.
- The canvas, the coordinates and the specimens must stay left to right whatever the interface does.
- A name in Latin letters inside a right-to-left sentence needs isolation marks. No prototype adds them.

### What CI would run

1. `tsc` on both projects, as today. With the typed catalog this covers missing and extra messages, variables, plurals and choices.
2. A script like `check-copy.ts`: hard-coded text and unused messages, 0.2 s for 80 files of the dashboard. It found 803 places there, so it needs a list of what is pending, or to go area by area.
3. A test that renders every message in every language, with a count for each plural category.
4. A test that the script in `<head>` and `locale.ts` choose the same.
5. A check of the build: a sentence that exists only in Spanish is not in the entry.
6. The list of plural forms of each language is the one of `Intl`.

With i18next: also the JSON export, `status`, and `lint` read by a script, because a wrong variable is only a warning there. With Paraglide: also the compile step, before `tsc` and the tests, on the three systems. Everything here ran on macOS only.

## Open risks

- **Sentences with elements inside.** The dashboard has up to 35 (counted by a script, some may not be sentences), such as `Viendo una <b>propuesta</b>`. No prototype has one. The typed catalog needs an addition for them; i18next and Paraglide have an answer that was not tried.
- **A message that is missing breaks the page.** Where i18next shows the id and Paraglide falls back to English, the typed catalog as data throws `TypeError: m is not an Object` while drawing. `tsc` stops it in CI, but `vite` does not check types, so the designer can meet it while someone edits. `format.ts` should return the id and report it; the prototype does not.
- **Size.** Looking a message up by id costs its id twice, in the chunk and at the call. Cutting the ids short saved 18 kB gzip of 126, which is the whole distance to Paraglide per-locale. Doing that in the build is possible, and is one more thing to keep.
- **Two errors to improve.** When a variable is wrong in a translation, `tsc` names the message but not the variable. The last case of a choice in Paraglide must be `*`, so a case added later falls there silently.
- **Filler.** Real translations may change the sizes somewhat.
- **What was not measured** is listed at the end of `measurements.md`; first of all, dragging and typing in the lab.

## Preference

**The typed catalog, with messages as data**, the language as its own chunk started in `<head>`, and plural forms per language. The control does not change this preference, but it says the price: about 31 kB more in a first visit, and 5 ms later on a local server or some 50 on a slow CPU. It is the only one in which every mistake that was tried in a Spanish translation, with that plural type, fails the check that everyone already runs. It works the same in the browser, in the server, in the MCP server and in the tests, with no build step. Among those that can change language in place, it is the lightest. Data is preferred to functions because a script can read it, count it and stretch it, and because a variable left out of a translation does not compile; functions check faster and can say anything.

### The strongest case against it

- **It is ours to keep.** About 65 lines, but 21 are types that read variables out of a string, which few people will want to touch; a later TypeScript could treat them differently. i18next made 104 stable releases in a year, and other people fix it.
- **It does less.** A plural inside a choice, lists, and elements inside a sentence must be written the day they are needed. Each is small; together they are how a small thing becomes a library.
- **It is not the fastest to start.** Against the control, a first visit in Spanish is 18 kB lighter with Paraglide per-locale than with the catalog, and on a slow CPU its title comes about 20 ms sooner (72 against 92 to 96). If the lab were served as a build and a reload to change language were acceptable, it would beat the typed catalog on the very requirement that nobody meets.
- **Translators have no tool for it.** If translation goes to people outside the repository, i18next, or FormatJS with ICU, would be the safer choice.

What would change the preference: outside translators; Paraglide's per-locale build leaving the experimental stage; or a first load in the real lab where those 20 ms matter.
