# Copy extraction

`scripts/copy-audit/extract.ts` lists every text of Font Lab that a person or an agent can see. It reads the source, not the running app, and gives every string literal, template literal and JSX text of the scanned files one answer: it is a text, or a named rule says why it is not. A literal that no rule knows makes the run fail.

## Run it

```
bun scripts/copy-audit/extract.ts                   # regenerate the two JSON files and print the totals
bun scripts/copy-audit/extract.ts --check           # fail if they are out of date (writes nothing)
bun scripts/copy-audit/extract.ts --strict          # --check, and every row must be decided and translated
bun scripts/copy-audit/extract.ts --explain <file>  # every literal of one file, with what was decided about it
```

Every run fails on a literal without a rule, on Spanish text that lands in a skip not meant for it, on a file without a surface, and on a logic reader that has moved. When that happens nothing is written. `--check` also fails on orphan decisions, that is, keys in `decisions/` that match no row.

## Files

| File | What it is |
|---|---|
| `docs/copy-audit/inventory.json` | generated: one row per text, one per line |
| `docs/copy-audit/extraction-summary.json` | generated: literals per package and file, skip rules with reasons and samples, `localeFixes`, `logicReaders`, `notScanned` |
| `docs/copy-audit/decisions/<pkg>.json` | by hand: `id`, `decision`, `en`, `es`, `note`, `gender`, and overrides of `surface`, `kind`, `audience`, `persisted`, `logicReads`, by row key |
| `scripts/copy-audit/lib/parse.ts` | reads TypeScript, CSS, HTML and Python into literals, each with the chain of places it goes to |
| `scripts/copy-audit/lib/rules.ts` | the tables: skips, kinds, audience, what is saved, which code reads a text |
| `scripts/copy-audit/lib/surfaces.ts` | file to surface |
| `scripts/copy-audit/lib/lang.ts` | language guess |

## How a literal is decided

1. **Syntax**: imports, types, keys, comparisons, class names, DOM attributes and the like are skipped by where they stand.
2. **Single files** (`OWN`): exceptions with their reason, such as option values that the dashboard shows raw.
3. **Where it goes** (`SINKS`): the chain of calls, properties and variables around it, nearest first (`prop:text < call:toast#0`).
4. **Type**: a single ASCII word where the compiler expects a closed set of values is a key.
5. **Content**: paths, CSS values, SVG data, identifiers and glyph names.
6. What is left and reads as language is a text, with the default kind of its file. What is left and does not is an error of the run.

A piece inside another literal follows the literal that holds it: `` `Se ${heavy ? 'cierran' : 'abren'}` `` is three rows, and the two words are fragments whose `within` names the sentence.

## Reading a row

- **key**: package, file and hash of the text; it survives moving the text within its file. A repeated text gets `~1`, `~2` in source order, so removing one copy renumbers the later ones.
- **text**: data appears as `{name}`, or `{0}` when the expression has no name. A JSX sentence broken by data is one row; one broken by an element (`<b>`) is several, all `fragment`.
- **fragment**: the text is not whole by itself: it is part of another, touches one, or starts or ends with a space.
- **persisted**: the text is stored in a project, a proposal, the history or an exported file, so old data keeps the old words.
- **logicReads**: code decides something from these words. Change both together. `lib/rules.ts` finds each reader by its source, so the line stays right.
- **audience**: `person`, `agent` or `both`, from tables per file and kind in `lib/rules.ts`.
- **context** and **component**: where it stands and in which function.

## Totals

30777 literals in 364 files: 3631 are text and 27146 are skipped. They make 3588 rows. The figures count what the decisions correct (kind, audience, saved). `extraction-summary.json` holds the current ones.

- **Package**: web 1906, engine 699, server 503, lettering 411, mcp 43, pipeline 26
- **Audience**: person 1982, both 1303, agent 303
- **Language**: es 2507, en 780, neutral 293, mixed 8
- **Kind**: label 811, error 353, hint 231, history-message 222, check 207, button 193, generated-project-data 189, description 168, tooltip 165, agent-result 156, aria-label 131, agent-tool-description 112, sample-text 105, judge-sentence 84, toast 82, log 75, shortcut 60, status 57, export 40, heading 32, option 32, other 29, agent-prompt 26, placeholder 14, warning 8, empty-state 5, document-title 1
- **Persisted** 545, **read by code** 245, **plural** 91, **fragment** 475, **with data** 972
- **Skipped**: test-file 10314, literal-union 3480, glyph-data 2223, comparison-operand 1687, jsx-whitespace 1555, import-specifier 1427, no-letters 1408, type-position 968, css-class 966, identifier 617, object-key 501, python-data 465, dom-attribute 219, url/path 178, css-value 159, svg-path-data 137, dom-selector 132, string-operation 99, dom-event-name 97, markup 85, http-header 65, opentype-code 59, known-key 55, storage-key 52, seed-name 46, pdf-syntax 40, protocol-field 32, locale-format 24, python-docstring 19, html-attribute 12, process-argument 11, env-variable 9, model-id 5

There are more rows than Spanish interface texts because tool contracts, prompts, tool answers and server errors, mostly in English, count too, and so do fragments and names that go into the fonts.

## Templates with no letters

A template made only of values and punctuation is a text when both are true:

1. It goes to a place that a person reads: its call, property or variable has a kind in `OWN` or `SINKS` that is not `log`, and its audience is not `agent`.
2. It joins values into a phrase: there is a space between two of its values (`{label}: {value}`).

Its pieces follow it, so ` (+{0})` and the `+` of a signed number are rows too, with `within`. Two places had no kind and now have one: the detail lines of the drawing checks (`say` in `checks.ts`), and `failure` and `paramsProblem`, whose result is shown as an error.

The rest stays skipped as `no-letters`: number and value formats (`{n}%`, `{x},{y}`), CSS values, paths, keys and ids; lines that only agents read; templates whose values touch with no space between them or are joined by a new line; and wordless pieces that a function returns or a variable holds with no kind known there, such as the joins of `judge.ts`. `browser-walk/README.md` lists the ones of these that a person meets.

The rule moved 31 literals from skipped to text and added 31 rows. No row was lost and no key changed. These are all of them:

| Key | Line | Text | What it is | Decision |
|---|---:|---|---|---|
| `web:components/Chrome.tsx:f2222ed9` | 152 | `{MOD} + / −  /  {MOD}0` | keys of the zoom, in the sheet of shortcuts | `app.shortcuts.keys.zoom` |
| `web:components/Inspector.tsx:2a778f32` | 153 | `{glyph}: {k} {0}{Math}` | undo step of a sidebearing | `spacing.history.sidebearingChanged` |
| `web:components/Inspector.tsx:a979ef10` | 153 | `+` | its plus sign | `spacing.history.sidebearingChanged` |
| `web:components/Inspector.tsx:e0714e9b` | 286 | `{label}: {v}` | undo step of a field of the font info | `fontInfo.changed.history` |
| `web:components/LetteringInspector.tsx:174f686e` | 135 | `{title}: {label}` | undo step: a preset of a piece | `lettering.history.presetApplied` |
| `web:components/LetteringInspector.tsx:5bfaadcb` | 159 | `{label}: {label2}` | undo step: an option of the finish | `lettering.history.finishOptionChosen` |
| `web:components/Review.tsx:cdcb3684` | 39 | `{stem} ({join})` | title of a check that fails in several masters | `review.byMaster.title`, removed |
| `web:components/Review.tsx:b25404e1` | 39 | `{detail} {at}: {detail2}` | its detail, one more master | `review.byMaster.item` |
| `web:components/Review.tsx:a220a04d` | 41 | `{at}: {detail}` | its detail, the first master | `review.byMaster.item` |
| `web:components/Trash.tsx:a286671c` | 19 | `{what}: {why}` | failure in the Trash | `trash.failure`, removed |
| `web:lib/drawing.ts:3c55a00d` | 100 | `{name}: {label}` | undo step of a drawing | `glyphEditor.edit`, removed |
| `web:lib/drawing.ts:a286671c` | 119 | `{what}: {why}` | toast: a drawing refused | `glyphEditor.refused`, removed |
| `web:lib/drawing.ts:3c55a00d~1` | 126 | `{name}: {label}` | undo step of a drawing | `glyphEditor.edit`, removed |
| `web:lib/drawing.ts:3c55a00d~2` | 153 | `{name}: {label}` | undo step of a drawing | `glyphEditor.edit`, removed |
| `web:lib/drawing.ts:022cfbf1` | 222 | `{name}: {0}` | undo step of a drawing | `glyphEditor.edit`, removed |
| `web:lib/drawing.ts:022cfbf1~1` | 308 | `{name}: {0}` | undo step of a sidebearing or the advance | `glyphEditor.edit`, removed |
| `web:lib/proposals.ts:3c55a00d` | 141 | `{name}: {label}` | a setting of the skin, in a proposal | `proposals.change.skinSetting.label` |
| `web:lib/store.ts:eefe19f1` | 228 | `{refused}: {why}` | toast: a change refused | `app.change.refused.toast` |
| `web:lib/store.ts:497137d0` | 263 | `{label} → {0} ({who})` | undo step of a parameter | `history.parameterChanged` |
| `web:modes/Rhythm.tsx:48b539ff` | 88 | `{name}: {0} {1}{r}` | undo step of a sidebearing | `spacing.history.sidebearingChanged` |
| `web:modes/Rhythm.tsx:a979ef10` | 88 | `+` | its plus sign | `spacing.history.sidebearingChanged` |
| `server:draw.ts:571d6339` | 30 | `{where}: {problem}` | why a path cannot be read | `server.error.outlinePath` |
| `server:draw.ts:b20aa7d7` | 113 | `"{name}": {why}` | why a drawing is refused | `server.error.drawingRefused`, removed |
| `server:gate.ts:a286671c` | 17 | `{what}: {why}` | why a project is refused | `server.error.projectRefused`, removed |
| `server:tools.ts:174f686e` | 228 | `{title}: {label}` | title of the proposals that complete the alphabet | `proposals.title.alphabetCompleted` |
| `server:worker.ts:9e8365bc` | 57 | `{cmd}: {error}` | error of the font process | `server.error.worker.failed` |
| `engine:checks.ts:cee0b0dd` | 287 | `{name}: {detail}{0}` | a letter in the detail of the drawing checks | `engine.check.drawing.notice.item` |
| `engine:checks.ts:62db84f5` | 287 | ` (+{0})` | its count of more notices | `engine.check.drawing.notice.item` |
| `engine:problems.ts:974b9cdc` | 61 | `{who}: {why}` | why parameters are refused | `engine.draw.refused.where`, removed |
| `lettering:breed-liquid.ts:63ffeb5a` | 171 | `{k} {knobs}→{knobs2}` | what a variant changes, in the reason of its proposal | `breeding.proposal.parametersChanged.item` |
| `lettering:breed-organic.ts:d7f1becb` | 190 | `{KNOB_NAME} {knobs}→{knobs2}` | the same, for organic letters | `breeding.proposal.parametersChanged.item` |

## Known limits

- **Object keys shown raw are not literals**, so they have no row: the diff of a proposal prints parameter keys (`c.key` in `AgentPanel.tsx`).
- **Some templates with no words are still skipped**: see “Templates with no letters”. Their order and punctuation may need a look when translating.
- **Regular expressions are not inventoried.** The ones known to read Spanish are in `logicReaders`; that table was built by reading the code and is not derived. A row names its first reader; `logicReaders` counts them all.
- **Audience and persisted are tables per file and kind**, not a data-flow analysis. Check a row before a decision that rests on them.
- **Words put into a saved message are saved too**, but only the message says `persisted`: `Lo quiero así: {short}` or `{label}: {value}` take labels and names from other rows. Only the titles of `checks.ts` are marked for it.
- **`plural` is a heuristic**: a condition that compares a count with 1, or a plural helper. It takes in a few conditions that choose another sentence, and misses pairs of functions such as `WANTED` in `accepted.ts`.
- **`lang` is a guess** from small words, then from the vocabulary of the inventory, then from the file. Single words can be wrong.
- **`kind` of JSX text** comes from its tag, class and role; many are plain `label`.
- **Python and CSS are read with regular expressions**, enough for the files there are now.
- Messages of outside programs (Font Bakery, OTS, zod, the model providers) and texts inside saved projects are not in the source, so they are not here. Names of tools and glyph names are skipped as identifiers.
- Comments in feature code are skipped as `opentype-code`: they do not reach the compiled font.
- The guard against skipped Spanish sees accents and small words. A lone word without them, such as `letras`, passes; those were reviewed by hand once.
- `localeFixes` lists fixed locales and default languages. Numbers written with `toFixed` or `String` always use a decimal point and are not listed.
