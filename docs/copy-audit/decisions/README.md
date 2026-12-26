# Decisions: the final wording of every text

One file per package. Each key is a key of `../inventory.json` and each entry decides one of its 3,588 rows. 27 of them, those that came with the Sagat typeface, have no entry yet; a separate change decides them. `bun scripts/copy-audit/extract.ts --strict` fails when a row has no decision or a decision has no row. The terms and names come from `../names.json`; `settled.md` tells how the disagreements were resolved, and `copy-pass/README.md` what the last reading of every text changed.

## An entry

| Field | What it holds |
|---|---|
| `id` | The message in the catalog. Several rows can share one |
| `decision` | `keep`: the Spanish stays as it is and the English is new. `change`: the Spanish changes. `move`: it goes to another place with its control, and the wording can change too. `remove`: the row stops being a text of its own; `note` says why |
| `en`, `es` | The final wording in ICU MessageFormat. Each is written for its reader, so the grammar can differ; both do the same job. Optional in a removed row |
| `note` | For the translator and for whoever moves the text: what each placeholder holds, what the code has to pass, where the text goes |
| `gender`, `surface`, `kind`, `audience`, `persisted`, `logicReads` | Only when they correct what the inventory guessed. The entry wins |

## Ids

`area.thing.role`: what the text is about and what it does there, never its words or its position. The last part is usually the role: `title`, `label`, `hint`, `action`, `error`, `toast`, `status`, `accessibleName`, `description`, `placeholder`, `history`. An id has one wording in each language. The same words with two roles (a noun in one place, a command in another) keep two ids. A removed row keeps an id so that it can be cited; if nothing else uses that id, it does not go into the catalog.

| Area | What it covers | Ids |
|---|---|---:|
| `app` | The frame of the dashboard: top bar, status, saving, shortcuts, clipboard, links | 176 |
| `projects` | The menu of typefaces, a new typeface, the italic and its upright | 49 |
| `starts` | Starting points: names, descriptions, briefs | 100 |
| `trash` | The Trash | 33 |
| `parameters` | The Parameters panel, its groups, the parameters and the adjustments of one glyph | 155 |
| `fontInfo` | Font info | 21 |
| `glyphs` | The list of glyphs and the grid | 106 |
| `glyphEditor` | Drawing: canvas, tools, forms of a glyph | 178 |
| `spacing` | Spacing and kerning | 32 |
| `tester` | The Tester and its snapshots | 102 |
| `variations` | Explore | 17 |
| `breeding` | Breeding, of a typeface and of a piece | 114 |
| `review` | What a change makes better and worse, on screen | 40 |
| `proposals` | Proposals, their cards and their titles | 56 |
| `history` | What is saved in the history and in undo | 30 |
| `agent` | The agents in the dashboard | 76 |
| `export` | Export, the file checks and the specimen | 72 |
| `lettering` | Pieces, their controls and their images | 334 |
| `palette` | The command palette | 21 |
| `engine.check` | The design checks | 140 |
| `engine.judge` | The comparison of before and after | 36 |
| `engine.draw` | Notices and refusals about a drawing | 117 |
| `engine.knob` | Parameters as the engine declares them, for people and tools | 90 |
| `engine.spacing` | What the spacing engine did | 18 |
| `engine.style` | Names of styles and forms of terminals and serifs | 27 |
| `engine.axis` | Axes | 7 |
| `engine.library`, `engine.feature`, `engine.project`, `engine.dev` | Libraries, OpenType features, a new project, developer output | 8 |
| `server.error` | Errors of the server | 82 |
| `server.tool` | Tools for agents: names, parameters, results | 191 |
| `server.prompt` | Instructions for the agents of the lab | 16 |
| `server.log`, `server.internal` | Console and internal text | 10 |
| `mcp` | The MCP server | 32 |
| `pipeline` | The font compiler | 8 |

## Fragments, plurals and choices

- A sentence that the code builds from pieces is one message. Every row of its pieces carries the same id and the whole message, and its note says “part of one message”.
- Counts are plurals inside the message, with the noun in each branch: `{count, plural, one {# glyph} other {# glyphs}}`. A choice of words or of gender is a `select` with whole sentences. Keys of a `select` are ids and are never translated.
- Numbers, percentages, signs, dates and times go through `Intl`: `{x, number}`, `{x, number, percent}`, `{x, number, ::sign-always}`, `{x, number, ::sign-except-zero}`, `{when, time}`.
- Five formats are not part of ICU MessageFormat and the formatter of the lab has to supply them: `{items, list}`; `{items, list, quoted}`, which puts the quotation marks of the language around each item (glyphs, pairs, families, pieces; never masters, ids or items that are already sentences); `{when, dateTime}`; `{when, relativeTime}`; `{bytes, fileSize}`. Pass all the items: the formatter cuts a long list, writes it with commas only and ends it with `app.list.more` (“a”, “b” and 5 more).
- Markup inside a sentence is a named element: `<b>`, `<code>`, `<kbd>`, `<link>`, `<em>`, `<small>`, `<muted>`. `'<'` and `'{'` are literal characters.
- `{mod}`, `{shift}` and `{alt}` are ⌘ ⇧ ⌥ on a Mac and Ctrl, Shift, Alt elsewhere. Against another key they are one combination, and the formatter adds the + that the words need: `{mod}Z` is ⌘Z or Ctrl+Z.

## Agents and saved texts

- “agent-facing: English only under the current rule” in a note: an agent receives the text, and today's rule is that agents receive English. The Spanish is there for the day the rule changes, and for the 1,303 rows that a person reads too (25 of them are among the 27 without an entry). 1,125 rows carry the mark, some of them in other words (“agent side: English only”). 303 are only for agents.
- A saved text (545 rows, 21 of them among the 27 without an entry) is saved as a code with its data and is written out when it is shown, in the language of whoever reads it. The code is the id of the message. The note names the data. What is copied into a font or a brief is saved in English. Nothing already saved is rewritten.

## Counts

The rows with a decision.

| Package | keep | change | move | remove | rows |
|---|---:|---:|---:|---:|---:|
| web | 504 | 1,177 | 99 | 126 | 1,906 |
| server | 47 | 432 | 0 | 24 | 503 |
| mcp | 1 | 38 | 0 | 4 | 43 |
| engine | 127 | 513 | 4 | 55 | 699 |
| lettering | 107 | 272 | 0 | 5 | 384 |
| pipeline | 20 | 3 | 0 | 3 | 26 |
| **All** | 806 | 2,435 | 103 | 217 | 3,561 |

- 2,497 distinct ids. 2,405 have a wording for the catalog; the other 92 belong only to removed rows.
- 206 messages gather 684 rows that were pieces of a sentence. 259 more ids are used by several rows with the same text.
- 3,344 rows keep a wording; 355 of them read the same in both languages: 103 sample texts (letters chosen for their shapes, or a text in its own language), 104 values written into a project or a font (names of styles, families, axes and keywords), 25 keys, and 123 other rows: names of products and trade terms (OTS, Font Bakery, Tracking, Kerning), formats without words, commands and paths.
- 217 rows are removed: ids, keys and glue between fragments that the extractor took for text, console output, dead code, tooltips that repeat the name in view, and texts folded into another message.

The files are formatted as two-space JSON. After a change, run `bun scripts/copy-audit/extract.ts`: `../inventory.json` and `../extraction-summary.json` carry the decisions and are generated.
