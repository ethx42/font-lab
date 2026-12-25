# Copy pass: web, everything outside components

Part: the 909 entries of `web.json` whose key does not start with `web:components/`. All 909 were read, with their inventory row. Source was opened for the claims that a correction rests on and for others that looked doubtful, not for every row. The corrections are in `web-rest.patch.json`.

## Counts

65 entries corrected, which are 41 messages (rows that are fragments of one message carry the same correction).

| Severity | Messages | Entries |
|---|---:|---:|
| high | 9 | 17 |
| medium | 17 | 26 |
| low | 15 | 22 |

| Check (the main one of each correction) | Entries |
|---|---:|
| 1. Terms | 18 |
| 2. Truth | 16 |
| 3. Native writing | 25 |
| 4. Mechanics | 5 |
| 5. Id | 0 |
| 6. Decision | 0 |
| 7. Errors | 1 |

One correction of terms also changes its id: `proposals.change.skinVariant.label` becomes `proposals.change.skinSeed.label`.

## Patterns

1. **An adjustment told as if it were the value.** The code stores a difference and the text named the measure. `proposals.change.leftSidebearing` (0 → 10 is the adjustment), `spacing.history.sidebearingChanged`. The same family: `history.parameterChanged` said “in every master” for a value that only the default master has, because All adds one amount to each (B043).
2. **The scope was too narrow or too wide.** `breeding.lock.letter.consequence` said “its thickness” when the lock freezes the whole typeface; `glyphEditor.outline.owned.toast` said that only two things change a drawn letter, when that is true only of the parameters.
3. **A forbidden or borrowed term survived inside a long message.** «Mitad» in `export.files.noVariableFont`; “Compiling” for the export in `export.offline.notice`; Variant for a seed in `proposals.change.skinVariant.label`.
4. **Calques.** “The same as its strokes gave” in `glyphEditor.grade.toOutline.toast`; «otra cantidad de cambio» in `breeding.set.short.message`.
5. **The name of an act reused as a notice.** `variations.applied.toast` printed «Aplicar variante.» when it was already applied; `lettering.history.letterMoved` said “move” beside “shuffled” and “adjustments removed”.
6. **Agreement with a heading that is outside the message.** «Desactualizado» under Comprobaciones and under Archivos de fuente: `export.fileChecks.when.status`, `export.fonts.revision.status`.

## For whoever applies the patch

- `variations.applied.toast` takes new placeholders, {what} and {ratio}, in place of {action}; its note is in the patch.
- `history.parameterChanged` has a third case, `shifted`, and saves {scope}; its note is in the patch.
- `history.kerningChanged` uses `::sign-except-zero`. `README.md` lists only `::sign-always`.
- `glyphEditor.canvas.name` loses its keys; `glyphEditor.canvas.keys.description`, already in `settled.md`, holds them.

## Doubts, not changed

- **⇧ or {shift}.** `glyphEditor.tool.rectangle.hint` and `glyphEditor.tool.ellipse.hint` take {shift} and {alt} from the formatter; `breeding.pick.hint`, `lettering.breedVariants.description` and the `app.shortcuts.*` messages print ⇧. Which one is the rule outside a Mac?
- **Reasons that are not sentences.** `app.save.failed.reason.*` are lower-case clauses put after “Could not save:”, while `app.error.cause` says the same causes in whole sentences. The rule `whole-messages` asks for the second form. Should both become one message? The frame is in the other part, so the reasons were left.
- **Ids of acts of the Glyph editor.** `history.glyph.segmentMoved`, `history.glyph.rectangleDrawn`, `history.glyph.ellipseDrawn` and `history.glyph.skeletonPointsReset` are the same kind of message as `glyphEditor.edit.*`. One prefix?
- **Ids of the four grades.** `glyphEditor.grade.parametric.label` beside `glyphs.grade.retouched.label`, `glyphs.grade.customSkeleton.label` and `glyphs.grade.customOutline.label`. Should the first follow the others?
- **`lettering.new.description`.** “No two letters are alike” is the promise of today. Is it true for letters that come from a typeface with no growth? It was not proved either way.
- **`export.pair.together.description`.** «Medidas verticales» avoids «métricas», which the glossary forbids for proportions and for spacing. Vertical metrics are a third thing, and «métricas verticales» is the usual name in the trade.
- **`export.fileChecks.when.status`.** It prints only the hour. A check from another day would look like one of today; would {when, dateTime} be better?
- **“Could not” and “Couldn’t”.** The four cases of this part now use the contraction. About fifteen messages in other parts, `app.save.failed.status` among them, still have the long form.
- **`glyphEditor.fresh.status`.** It says that the letter underneath is the placeholder. When the letter is already in the typeface, is it the parametric one?
- **`app.error.timeout`.** «{seconds} s» has no type. Should it be a number with a unit, like the other measures?
- **{mod}Z or {shortcut}.** `variations.applied.toast` builds the keys of Undo from {mod}; `breeding.undo.blocked.toast` takes {shortcut} whole. One form?
- **`breeding.undo.blocked.toast`.** «No se ha deshecho» beside «no se creó» in the errors of the same view. Which past tense is the rule?
- **`tester.interface.compiled.note`.** «Suavizado» stands for “rendering”, which is wider. Is the narrower word meant?
- **`tester.undrawn.description`.** The English is telegraphic (“on: … off: …”) and the Spanish is in full sentences. Should the English follow?

## Terms and rules

No term of `names.json` seemed wrong with the evidence of this part. Two gaps:

- The values of a skin are “settings” in English and «valores» in Spanish in many messages, but `parameter` forbids “Setting” for a design parameter, and `parameters.skin.refused.reason` calls them parameters. The list should say which word a skin takes.
- There is no entry for vertical metrics (see above).
