# Copy pass: `web:components/`

All 944 entries (697 ids) were read, each beside its source in `apps/web/src/components/`. The corrections are in `web-components.patch.json`.

## Counts

62 rows are corrected, 31 ids. A message made of several rows carries the same correction in each, so the ids are the fairer number. Each correction is counted once, under its main check.

| Severity | Rows | Ids |
|---|---:|---:|
| high | 20 | 5 |
| medium | 13 | 9 |
| low | 29 | 17 |

| Check | Rows | Ids |
|---|---:|---:|
| 1 Terms | 24 | 9 |
| 2 Truth | 11 | 5 |
| 3 Native writing | 20 | 10 |
| 4 Mechanics | 0 | 0 |
| 5 Id | 0 | 0 |
| 6 Decision | 5 | 5 |
| 7 Errors and destructive texts | 2 | 2 |

A script compared English and Spanish in all 944 rows: placeholders, plural and select branches, markup, quotation marks, and one wording per id. It found nothing to correct. The 18 rows without a wording are all `remove`.

## Patterns

1. **Family for typeface (high).** Settled L474 says “the whole typeface”, because the paired italic does not change.
   - `glyphs.complete.summary`: “the family’s parameters” is now “the typeface’s parameters”.
   - `glyphs.notices.family.label`: “about the family” is now “about the whole typeface”.
   - Outside this part, `breeding.proposal.scope` (engine) still says “the whole family at once” / «la familia entera a la vez».
2. **Words that the terms replace.**
   - `glyphs.add.name.hint`: «una alternativa de la a» is now «un glifo alternativo de la a».
   - `projects.italic.carried.paused.label`: “retouching is paused” is now “retouch is on hold”, the name in the glyph editor.
3. **Texts that the code does not bear out.**
   - `agent.setup.mcp.hint` says that the command prints yours, but it is always `mcp:config codex`.
   - `trash.moved.toast` sends one to the typeface menu, which is not there after the last typeface goes.
   - Also `starts.changeLater.hint` (“everything”) and `trash.open.description` (“deleted” for what is only in the Trash).
4. **Errors that miss a case.**
   - `glyphs.add.error.name` did not say that the name was the problem.
   - `trash.restoreFailed.toast` called a lost answer a failure, unlike the move and erase errors. The code has to pass `{cause}`.
5. **Spanish or English that follows the other language, or leaves the owner unclear.**
   - `proposals.preview.unavailable`: «no se puede ver antes» is now «no tiene vista previa».
   - `parameters.glyph.composite.note`: “it takes its outline” is now “it uses the outline of that glyph”.
6. **Decision and note disagree.**
   - `proposals.accept.accessibleName` was `change`, and its note says that it moves.
   - `app.list.more` was `change` in the Trash and `keep` in the checks, with the same Spanish.

## Doubted, not changed

| Severity | Where | Question |
|---|---|---|
| medium | `glyphEditor.edit.movePoints` and about 25 `glyphEditor.edit.*` in `lib/drawing.ts` | They write `{glyph}: move points` without quotation marks; the history lines of the Inspector write “{glyph}”: …. Both show in the same history. Which one wins? It has to change in all of them at once. |
| medium | History and undo lines | They mix infinitives (“Add glyph {glyph}”), participles (“removed”) and bare nouns (“Ink”, “{glyph}”: note). One form for all? |
| medium | `proposals.resolved.toggle.action` | It announces the full count, but the code shows only the first 20. Show all, or say 20? |
| low | “Could not” and “Couldn’t”, “cannot” and “can’t” | The catalog uses both: 25 and 34 rows, 29 and 57; in this part 5 and 11, 2 and 13. The place for the compile error says “Couldn’t”. There is no rule. |
| low | `engine.check.skin.covers.title`, `parameters.skin.description` | «La piel {skin} viste todas las letras»: «vestir» is forbidden for the act (apply), and L522 kept it as a description. Does the ban reach this sense? If so, «cubre», like the English “covers”. |
| low | `glyphs.notices.family.label` | The text now says typeface. Should the id say it too? No row outside this part uses it. |
| low | `engine.check.state.warnings` | “# things to look at” beside «# avisos por revisar» and “No notices”. L527 chose it. Should it be “# notices to look at”? |
| low | `lettering.panel.breedingNote` | “Whatever you save” although the button says Create a proposal. Other Breeding texts also say save (`breeding.pick.one.status`). |
| low | `engine.check.fontInfo.fix` | `other` is in fact the designer. A `designer` key would keep a new field from getting that sentence. |
| low | `trash.erase.body`, `trash.erase.confirm.label`, `trash.erase.title`, `engine.check.cases.showAll.label` | The branch `one` means exactly one item here. That holds in English and Spanish; a language where `one` also covers 21 would need `=1`. |
| low | `trash.moveFailed.error` | When the second half fails, the first is already in the Trash. The dialog names only the one that failed. Say both? |
| low | `projects.italic.letters.more` | It needs a list with commas only; `{items, list, quoted}` joins with a conjunction and gives «a, b y c y 5 más». |
| low | `glyphs.add` `uni{char}` and `glyphs.complete.chosen.count` | `{char}` holds a hexadecimal code, and `{done}` holds the number chosen. Better names: `{code}`, `{count}`. |
| low | `lettering.save.saved.status` and `lettering.piece.saveState.label`; `app.theme.switch.label` and the two theme labels | The same message under two ids. Merge? |
| low | `app.leftColumn.hint`, `agent.panel.toggle.hint`, `lettering.letter.shuffle.hint` | They print the key in the text, while the others leave it to its attribute. |
| low | «Ajuste de {parameter}», “Animate {axis} axis” | They put a capitalised label inside a sentence. |

## Terms and rules that look wrong in `names.json`

- **`shortcut.piece`:** “Delete adjustments” goes against the `verbs` rule (Remove for something in a set; Delete only for points). Its own Spanish is «Quitar los ajustes». `lettering.keys.hint` uses it.
- **Preset:** the term gives «Valores de partida» and replaces «partir de», but the place `group.lt.liquida.presets` is labelled «Partir de».
- **Values of a skin:** “Setting” is forbidden for a parameter and for one letter, and the Skin texts say “keeps your settings” (ruling 11). Spanish says «valores». The term Skin should state the word for its values in both languages.
- **`apply-accept`:** «vestir» is forbidden there, but the term Skin says nothing of it, and two skin texts use it (see the doubts).
- **`app.workspace.lettering.hint`:** it uses «Rotulación», which is forbidden as a label. A note should say that it is allowed as a description.
