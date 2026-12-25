# The copy pass

The last reading of the final wording, after the decisions were settled. Four reviewers read all 3,476 entries, one part each and without seeing the others' work. They were models, not people, and none of them had written the wording they read. Each left a patch with its corrections and a report with its patterns and doubts. A fifth pass applied the four patches as one change, with eleven rulings and an answer to every doubt.

593 of the 3,476 entries changed, 519 of them in their wording and the rest only in the note, the id or the decision. By severity: 109 high (the text said something false or used the wrong term), 239 medium, 245 low.

| Part | Read | Corrected | High | Medium | Low | Report |
|---|---:|---:|---:|---:|---:|---|
| Web, components | 944 | 62 | 20 | 13 | 29 | `web-components.md` |
| Web, the rest | 909 | 65 | 17 | 26 | 22 | `web-rest.md` |
| Server, MCP and pipeline | 546 | 86 | 9 | 47 | 30 | `server-mcp-pipeline.md` |
| Engine and lettering | 1,077 | 194 | 53 | 48 | 93 | `engine-lettering.md` |
| **The four patches** | 3,476 | 407 | 99 | 134 | 174 | |

The rulings and the answers changed 189 entries more, and changed again some that a patch had touched. The rulings reach 84 entries and the answers 161; three entries of the patches went back to what they said (the last conflict below). In the engine part, 69 corrections only add the mark for agents to the note.

The `.patch.json` files are the record of what each reviewer proposed. The decisions have the last word: where they differ, a ruling or an answer below says why.

## Patterns

- One message with two ids, or the same thing said two ways in two files.
- The thing named by the wrong term: a skin with parameters, a typeface called a family or a font, a revision called rev.
- A sentence true for one branch of the code and false for another.
- Placeholders that carried a whole phrase, or whose name said something else.
- Spanish that followed the English word by word.
- Notes without the mark that says an agent reads the text.

## Conflicts

No key was in two patches, and no id was left with two wordings. The conflicts were of terms and of rules.

| Conflict | Resolution |
|---|---|
| The engine part said “values of the skin”; the web part asked for one word | Settings / ajustes (ruling 1) |
| “rev” became revision in `list_projects` and stayed in `list_history` and `run_checks` | Revision everywhere (ruling 6) |
| “Restore”, “goes back to” and «Volver a» for a revision | Revert / Volver (ruling 3) |
| “Couldn’t” in one part, “Could not” in the others | Contractions in what a person reads; a rule in `names.json` |
| `server.error.skinUnknown` and `server.error.skin.unknownId` | One id, `server.error.skin.unknown`, with the id asked for and the ids there are |
| `server.error.proposal.otherTypeface` and `server.error.proposalOtherProject` | The second, with both ids |
| Keys typed as ⇧ and ⌥ in some hints, taken from the formatter in others | From the formatter everywhere |
| Lists that end in “and {more} more” inside the message, and lists that the formatter cuts | The formatter cuts them all |
| `app.list.more` had two decisions for the same words | `keep` in all its rows |
| `lettering.history.letterMoved` moved to the past to match its neighbors | The neighbors move to the verb instead, so this one went back |

## Rulings

1. A skin has settings / «ajustes», never parameters. New term `skin-settings`; the button `parameters.skin.shuffle.*`, the toasts, the errors and the tools say it.
2. Vertical metrics / Métricas verticales. New term `vertical-metrics`; `export.pair.together.description`.
3. Revert to this revision / Volver a esta revisión; Restore / Restaurar only for the Trash. Rule `verbs`; `projects.history.restored`, `proposals.title.restoreRevision`, `proposals.preview.unavailable`, `server.error.revisionRequired`, `server.tool.restore.description`, `pipeline.variable.noDefaultMaster.error`. The tool keeps its name. A snapshot is not a revision: Go back to the snapshot.
4. Family only for the family. `breeding.proposal.scope` and the others flagged were in the patches; the id `glyphs.notices.family.label` is now `glyphs.notices.typeface.label`. “Family name” stays: that field names the family.
5. A glyph named in a sentence is quoted, history lines included: all `glyphEditor.edit.*`, `history.glyphAdded`, `parameters.glyph.composite.note`, the items of two checks, and the family in `trash.usedBy.item`. Headings, readouts and names of cells are not sentences. Rule `quoted-names`.
6. English for agents says typeface and revision: `server.tool.runChecks.result.intro`, `server.tool.listHistory.result.entry`, `server.tool.lettering.list.item`, `.letters.description`, `.liquid.description`.
7. `shortcut.piece` says Remove adjustments: the key drops everything the letter had of its own, and does not set it to a default. The same in `lettering.keys.hint`.
8. The label of the control is the term: Presets / Valores de partida. A noun reads well over its options in both languages, and «Partir de» was the word of the starting points. The value a control starts with is «valor por defecto», so two new messages in `../settled.md` changed.
9. The five labels of Osario are in `names.json`, under Other names (`osario.knob.*`), with what each one controls. They are apart from the 543 items because the map does not list them.
10. «Tajo» is the cut and «rebanada» the piece. New term `skin-slices`; the hint of Offset and `engine.draw.undressed.height.reason`.
11. “Sign” / «signo» is forbidden as the catch-all for the characters that are neither letters nor figures. Say punctuation, symbols or characters. The sign of a number is a sign. `lettering.edition.second.hint` said «signos».

## Doubts and answers

### Web, components

| Doubt | Answer |
|---|---|
| `glyphEditor.edit.*` without quotation marks | Changed: quoted (ruling 5) |
| History and undo lines in three forms | Changed: the verb names the act and the noun a value that changed; twelve messages. Rule `undo-labels` |
| `proposals.resolved.toggle.action` counts all and shows 20 | Stands: the list is what is wrong (B073) |
| “Could not” or “Couldn’t” | Changed: contractions for people, full forms for agents only. Rule `contractions` |
| «Viste» for a skin | Changed: «cubre», like the English |
| The id `glyphs.notices.family.label` | Changed: `typeface` |
| “Things to look at” | Changed: “notices to look at”, the term, as in Spanish |
| “Whatever you save” in Breeding | Changed: “the proposals you create”; also `breeding.open.description` and `breeding.saved.status` |
| `other` is the designer in `engine.check.fontInfo.fix` | Changed: a branch `designer`, and `other` is general |
| `one` for exactly one item | Stands: true in both languages; a third language would need `=1` |
| `trash.moveFailed.error` when the second half fails | Stands: it names the one that failed. The toast of the first has to show too (B069) |
| `projects.italic.letters.more` needs a list with commas only | Changed: merged into `app.list.more`, which the formatter writes; four `engine.judge.*` messages lose their own copy |
| `uni{char}`, `{done}` | Changed: `{code}`, `{count}` |
| One message under two ids | Changed: merged into `lettering.piece.saveState.label` and `app.theme.switch.label` |
| Keys printed in hints | Stands: a tooltip is where a person learns the key. The rule keeps it out of the accessible name |
| A capitalized label inside a sentence | Stands: it is the name of a control as it is on the screen. Said in `quoted-names` |
| `app.workspace.lettering.hint` uses «rotulación» | Stands: it describes; the ban is for labels |

### Web, the rest

| Doubt | Answer |
|---|---|
| ⇧ or {shift} | Changed: `{shift}` and `{alt}` everywhere. Rule `keys` |
| Reasons that are not sentences | Changed: “Couldn’t save. {reason}”; three reasons are now `app.error.cause`, and the newer revision is a sentence of its own |
| `history.glyph.*` or `glyphEditor.edit.*` | Changed: the second, for the four |
| `glyphEditor.grade.parametric.label` | Changed: `glyphs.grade.parametric.label` |
| “No two letters are alike” | Changed: “each letter can be different”. Two equal letters of a typeface come out equal when nothing grows on them |
| «Medidas verticales» | Changed (ruling 2) |
| `export.fileChecks.when.status` with only the hour | Changed: `{when, dateTime}` |
| “Could not” in other parts | Changed, as above |
| `glyphEditor.fresh.status` | Changed: the parametric letter when the letter is in the typeface, the placeholder when it is not; needs `{inFont}` |
| `app.error.timeout` | Changed: a plural with the word seconds; also `server.error.worker.timeout` |
| {mod}Z or {shortcut} | Changed: `{mod}Z`, like all the others |
| Which past tense | Changed: preterite for what just happened, perfect for what holds until now. Rule `past-tense` |
| «Suavizado» | Changed: «su forma de dibujar las letras» |
| `tester.undrawn.description` in telegraphic English | Changed: whole sentences |
| The word for what a skin has; vertical metrics | Rulings 1 and 2 |

### Server, MCP and pipeline

| Doubt | Answer |
|---|---|
| `server.tool.runChecks.result.intro` | Changed (ruling 6) |
| “rev” in `list_history` | Changed: no exception |
| `server.error.pair.taken` without a next step | Changed: one for creating, one for pairing; needs `{action}` |
| A timeout tells an agent to undo | Stands for people; the agent needs a code and a step of its own (B056) |
| `server.error.toolNotForRole`, `server.error.notFound` | Stand until the code passes the data (B056) |
| Nudges on a glyph drawn whole | Changed: a third reason, `noSkeleton` |
| “Growth” and “Web density” for liquid letters | Changed: a branch by source |
| `lettering.save.tooLarge.error` without a next step | Changed: shorten the text or remove adjustments, the two things that make the file grow |
| `lettering.fitness.notYet.error` | Changed: one reason per line |
| «El diseñador» or «quien diseña» | Changed: «quien diseña» in thirteen messages |
| Parameters with no description | Stand: there is no text to decide. They should get one (B074) |
| «Signos» in `lettering.edition.second.hint` | Changed (ruling 11) |
| The English word for going back to a revision; the word sign | Rulings 3 and 11 |

### Engine and lettering

| Doubt | Answer |
|---|---|
| “Drawings with errors” | Changed: “Drawings to correct”. That level does not stop an export, and “errors” said that it did |
| Less, Medium, More beside Poco, Medio, Mucho | Stands: each is how its language labels three steps, and both follow `names.json` |
| “Letters” for any glyph in the checks | Stands: the everyday word, and the list beside it says which |
| «Girada» | Stands: only letters and figures arrive, both feminine |
| `lettering.unsafeSvg.error` without a next step | Stands: the drawing comes from the lab, so nothing a person repeats is sure to fix it. The reason goes in the detail |
| `starts.brief.keyword.geometric` | Stands: the wording is right and the search is what reads it (B067) |
| “A 13° slant” | Changed: without the figure, which stops being true when the designer moves Slant (B072) |
| Slices, Osario | Rulings 9 and 10 |

## What the code has to give

B069 gathers the data that these messages need and the code does not pass. B073, B074 and B075 are new; B019, B056 and B072 say more.

## Checked, and not checked

A script checked every entry: the messages parse as ICU, an id has one wording, both languages use the same placeholders with the same choices, there are no straight quotation marks in the text for people except around keys and data of the tools, and forbidden words were looked at one by one where the meaning decides. `bun scripts/copy-audit/extract.ts --strict` passes.

Not checked:

- The texts on the screen. Nobody has seen them in their place, so what overflows or is cut is not known. «Valores de partida» and the reasons of a failed save are the first to look at.
- Whether each new placeholder is easy to pass. The code was read, not changed.
- A person. No reader whose first language is English or Spanish, and no type designer, has read the result.
- `../../review-log.md` keeps the wording of its day; it was not brought up to date.
- At the time of the copy pass `../../plan.md` had been written before it: it counted 72 findings, B001 to B072, where there were 75, up to B075, and for B072 it compared two angles, while the final wording gives none. The plan was brought up to date afterwards; `../../behaviour-findings.md` now holds 77.
