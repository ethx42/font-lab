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

26361 literals in 344 files: 3517 are text and 22844 are skipped. They make 3476 rows. These figures are from the first extraction; the current ones are in `extraction-summary.json`.

- **Package**: web 1853, engine 696, server 482, lettering 381, mcp 38, pipeline 26
- **Audience**: person 1944, both 1234, agent 298
- **Language**: es 2454, en 752, neutral 262, mixed 8
- **Kind**: label 832, error 337, hint 219, history-message 206, check 205, button 189, tooltip 180, generated-project-data 168, description 165, agent-result 156, aria-label 129, agent-tool-description 112, judge-sentence 84, sample-text 84, toast 77, log 66, shortcut 59, status 51, export 40, option 31, agent-prompt 26, other 17, heading 15, placeholder 15, warning 7, empty-state 5, document-title 1
- **Persisted** 470, **read by code** 236, **plural** 89, **fragment** 461, **with data** 911
- **Skipped**: test-file 6838, literal-union 2980, glyph-data 2202, comparison-operand 1604, jsx-whitespace 1548, no-letters 1397, import-specifier 1391, css-class 961, type-position 928, identifier 608, python-data 465, object-key 390, dom-attribute 217, url/path 183, css-value 159, svg-path-data 137, dom-selector 132, string-operation 98, dom-event-name 97, markup 85, http-header 64, opentype-code 59, known-key 53, storage-key 50, seed-name 46, pdf-syntax 40, protocol-field 32, locale-format 24, python-docstring 19, html-attribute 12, process-argument 11, env-variable 9, model-id 5

There are more rows than Spanish interface texts because tool contracts, prompts, tool answers and server errors, mostly in English, count too, and so do fragments and names that go into the fonts.

## Known limits

- **Object keys shown raw are not literals**, so they have no row: the diff of a proposal prints parameter keys (`c.key` in `AgentPanel.tsx`).
- **Templates with no words** (`{stem} ({join})`) are skipped as `no-letters`, unless they quote or close a sentence. Their order and punctuation may still need a look when translating.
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
