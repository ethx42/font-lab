# How the decisions were settled

The wording was written in seventeen slices. This pass made them one whole: one answer for each issue the slices reported, one id and one wording for each message, and notes that name things that exist. 278 entries changed, for these reasons (an entry can have more than one):

- 78: one id for one text.
- 77: quotation marks in lists.
- 40: notes name ids that exist.
- 37: missing id.
- 22: one id, one wording.
- 14: the text was not true to the code.
- 6: breeding steps said in words everywhere.
- 4: no stray space when a part is empty.
- 4: glossary.
- 3: valid message format.
- 3: no part said twice.
- 2: same word as the control beside it.
- 2: errors carry no codes.

`L` numbers are entries of `../review-log.md`; `B` numbers are findings of `../behaviour-findings.md`.

## Judgement calls

The evidence did not decide these. Each says what was chosen and what the other choice is.

1. **Formats for lists.** `{items, list, quoted}` puts the quotation marks round each item, because a message cannot do it for a list of unknown length. The alternative is to pass the items with their marks already on, which puts grammar back in the code.
2. **A value compared with the default.** The row of a parameter serves typefaces, pieces and skins, and “as when you opened it” is true only for a typeface. Pieces and skins get two new messages (below). The alternative is one vaguer sentence for all.
3. **The heading over the letters of a piece.** “Organic letters” is false when the letters come from a typeface; then it says “Growth on the letters” / «Crecimiento sobre las letras». The alternative is that heading for both.
4. **Lineage of a bred proposal.** Said in words, as in undo, and not as `G2×1`. The alternative keeps the short form, which only the button explains.
5. **«Recuperarlos»** stays for snapshots that were never saved. The glossary replaces «recuperar» with «restaurar» in the Trash; here nothing had been deleted. The alternative is «restaurar» everywhere.
6. **“Project” in errors for tools.** A person has typefaces; a call sends a project id, so there the word stays. The alternative is “typeface” with the id beside it.
7. **Font Bakery checks that break** are counted apart from the failures of the font (B070). The alternative is the sum of today.
8. **“Stroke end” / «Cómo acaba el trazo»** for one stroke in the Glyph editor. “Terminal” is the parameter of the whole typeface. The alternative is Terminal for both.
9. **“Spacing options” / «Opciones de espaciado»** names the side panel of Spacing & kerning, which had no name. The alternative is “Spacing”, which repeats the mode.
10. **The keyword “geometric”.** It is the right translation, and it would change the variations of three starting points unless B067 is fixed first. The alternative is to keep that keyword in Spanish in saved briefs, against the ruling that they are in English.

## Issues of the review log

105 entries of the log say **Settled**, with the messages that carry the answer. The last five group many rows.

- **L124.** A third case was missing: the first generation of a piece stands beside the piece, not beside a typeface. `breeding.compare.title`.
- **L300.** Natural tremor stands over the wording of the low-severity entries. `lettering.organic.tremor.label`, `lettering.organic.tremor.hint`.
- **L303.** One answer with L769: the reason is said when the code knows it (accepted or rejected, or no longer fits), and the message around it takes that reason. `proposals.alreadyResolved.error`, `server.error.proposal.outdated`, `proposals.acceptFailed.toast`.
- **L316.** The wording belonged to other rows of the same pattern. The row cited is about another piece being open; when the typeface changed, applying and proposing each have their own message. `breeding.apply.stale.error`, `breeding.propose.stale.error`, `breeding.propose.otherPiece.error`.
- **L318.** The wording was for the button that sets the comparison. The row cited is the failed comparison and keeps its text. `review.reference.pin.hint`, `review.effects.failed.status`.
- **L319.** A notice kept this way does not record the direction, so “darker” alone could be false. `engine.judge.wanted.tone`, `engine.judge.wanted.uneven`.
- **L320.** The sentence was for masters built differently. The row cited is about two masters of almost the same thickness. `engine.judge.wanted.step`, `engine.check.compat.structure.title`.
- **L321.** The control to move is named where there is one; a variant left out has none. `engine.judge.leftOut.heights`, `engine.judge.heights.xHeight.message`, `engine.judge.heights.ascender.message`, `engine.check.metrics.xheight.title`, `engine.check.metrics.ascender.title`.
- **L322.** The sentence was for a missing extreme point. The row cited is a contour that crosses itself. `engine.draw.notice.extrema`, `engine.draw.notice.cross`.
- **L327.** It appears after a failed save, for three actions, so “save them first” was not true and each action is named. `projects.italic.unsaved.error`.
- **L330.** The sentence was for a difference that was found. The row cited says that nothing has been compared. `engine.check.compat.path.title`, `engine.check.compat.path.unknown.title`.
- **L331.** Two checks, two messages. `engine.check.geometry.nan.title`, `engine.check.drawing.empty.title`.
- **L333.** The sentence was for pairs that are too large. The row cited is about glyphs or kerning classes that do not exist. `engine.check.kerning.max.title`, `engine.check.kerning.max.fix`, `engine.check.kerning.unknown.title`.
- **L337.** With Silver and Chrome the SVG also needs the lab. `lettering.export.offline.error`.
- **L339.** The sentence was for a parameter. The row cited is a drawing over a limit, and says which. `parameters.refused.unknown.reason`, `glyphEditor.refused.tooMany.reason`.
- **L340.** “You can’t export yet” / «Todavía no puedes exportar» opens every reason that blocks the export (L736 to L738). `export.blocked.lettersMissing.error`, `export.blocked.uprightSlanted.error`.
- **L341.** The sentences were for the license and the designer. The first row cited is about an italic exported alone. `engine.check.license.title`, `engine.check.designer.title`, `engine.check.fontInfo.fix`, `export.fileChecks.fix.italicAlone`.
- **L342.** “Recover them” / «Recuperarlos» stays: the glossary replaces that verb only for the Trash, and here nothing was deleted, it was never saved. `tester.snapshot.unsavedFound.toast`, `tester.snapshot.unsavedFound.action`.
- **L344.** The words of names.md, in use for the same control: the letters are chosen, not marked. `glyphs.complete.selectAll.button`, `glyphs.complete.selectNone.button`.
- **L345.** Undo ends on reload (B025), and the hint says so. `app.revertToSaved.action`, `app.revertToSaved.hint`, `app.revertLetters.action`.
- **L347.** “Clear activity” / «Vaciar la actividad», as in names.md: it names what is emptied. `agent.applyMode.propose.label`, `agent.applyMode.auto.label`, `agent.run.action`, `agent.activity.clear.action`.
- **L348.** The row cited is the view with both variants; the wording was for the buttons of the breeding. `breeding.breed.action`, `breeding.shuffle.name`, `breeding.propose.action`, `breeding.compare.sideBySide.label`.
- **L352.** Two rows; each says also what is replaced or deleted. `export.fonts.description`, `export.fileChecks.description`.
- **L363.** For a proposal the comparison is with the typeface as it is now, not as it was. `review.effects.comparing.status`.
- **L366.** The words in view come first and the family goes in quotation marks; names.md had the family first and now says this. `projects.menu.half.accessibleName`.
- **L367.** The words of names.md; a label drops the article, like the ones beside it. `app.axis.stop.label`.
- **L375.** Each master gets the same amount added; the values are not the same. `parameters.glyph.metrics.all.note`, `parameters.glyph.metrics.one.note`.
- **L377.** «Propuesto», the value, and not «Propuesta», the noun of the low-severity entry. `parameters.value.proposed.hint`.
- **L378.** “Go to” / «Ir a», the verb of names.md for every notice that leads to a letter or a field. `review.goToGlyph.action`.
- **L381.** In Lettering the first generation is a piece. `breeding.generation.first.hint`, `breeding.generation.hint`.
- **L382.** The view serves a typeface and a piece. `breeding.apply.button.hint`.
- **L384.** The row cited is the description, which says what replaces them. `tester.undrawn.label`, `tester.undrawn.description`.
- **L406.** The wording fitted only the move without an answer. Moving and deleting each have their message, with the cause. `trash.moveFailed.error`, `trash.eraseFailed.error`.
- **L418.** Two rows: a stroke and a contour. `glyphEditor.empty.lastContour.toast`, `glyphEditor.empty.lastStroke.toast`.
- **L423.** This message has no row in the inventory: today a slow export shows the general message of a call that took too long (app.error.timeout). The rows cited are the button “Export fonts”. It is among the new messages in decisions/settled.md.
- **L438.** «espécimen», the term of the glossary for that image. `agent.setup.mcp.example`.
- **L461.** The Spanish did not agree with a count of 1. `glyphs.complete.summary`.
- **L467.** A dismissed letter stays in the list, so «quitarla de la lista» was false. `lettering.lettersToDraw.letter.description`.
- **L474.** The paired italic does not change, so “the whole family” was false. `parameters.param.allMasters.hint`.
- **L479.** The row cited removes the adjustment of a sidebearing; it does not go back to the value on opening. `parameters.glyph.sidebearingAdjustmentRemoved.history`, `parameters.glyph.adjustmentRemoved.history`, `parameters.glyph.adjustmentAdded.history`.
- **L488.** The name of the control in names.md: Strength of automatic kerning. `spacing.kerning.strengthChanged.history`.
- **L489.** The keys are the ids that projects save: texto, titular, experimental (B049). `fontInfo.intendedUseChanged.history`.
- **L491.** Superseded by the consistency pass: the note says what your changes apply to. `parameters.masterPicker.one.note`.
- **L502.** A button with a pressed state keeps one name, as P100 says. `glyphs.notices.filter.name`.
- **L535.** The words of names.md: the axis first, as its label is in view. `app.axis.value.accessibleName`.
- **L547.** The button names the typeface, in view and in its accessible name, as in names.md. `trash.move.confirm.label`.
- **L548.** The button names the typeface, as in names.md. `trash.erase.confirm.label`.
- **L556.** The second call draws the final image of a piece, not a specimen; no codes in an error. `app.compile.failed.error`, `lettering.render.failed.error`.
- **L569.** The point moved is one of the skeleton, and the message says so. `glyphEditor.edit.keepPlaceholder`, `glyphEditor.edit.moveSkeletonPoint`, `glyphEditor.edit.thickness`, `glyphEditor.edit.leftSidebearing`, `glyphEditor.edit.rightSidebearing`, `glyphEditor.edit.advanceWidth`.
- **L575.** “Notify me again”, as the button in names.md. `review.edit.kept`, `review.edit.notifyAgain`.
- **L576.** The short form of names.md: the control shows it beside its two buttons. `review.reference.chosen.label`, `review.reference.opened.label`.
- **L577.** One answer with L788: a line of the history tells what happened. “Undo” is only the button. `history.undone`, `history.redone`.
- **L578.** No status codes in an error: they go in the detail. `app.error.cause`, `lettering.save.retrying.error`, `lettering.save.failed.error`, `lettering.loadFailed.error`, `projects.openFailed.toast`, `lettering.openFailed.error`.
- **L599.** The cases are the real fields of the brief, all of them. `proposals.change.brief.label`.
- **L624.** The count alone, as in names.md; the character set is named beside it. `glyphs.count.status`.
- **L625.** The short readout of names.md, with the glyph. `glyphs.readout`.
- **L626.** A family named in a sentence goes in quotation marks. `lettering.new.fromTypeface.title`.
- **L628.** One message for the four states of the final image, as in names.md. `lettering.finalImage.status`.
- **L633.** Each letter in quotation marks. `lettering.undrawnLetters.status`.
- **L641.** A check of Font Bakery that broke (ERROR) says nothing of the font, so it is counted apart. Today the code adds it to the failures. `export.fileChecks.summary`.
- **L643.** The sides of a kerning pair are first and second, never left and right. `spacing.readout.pair`.
- **L644.** The glyph in quotation marks. `spacing.readout.sidebearing`.
- **L665.** This wording stands over that of the low-severity entries: it says that you always edit the letter without the skin. `glyphEditor.view.skin.description`.
- **L667.** {where} was a piece of a sentence; the place is now a select inside the message. `engine.judge.counter.message`.
- **L668.** The code gives the master, so the message says it. `engine.judge.gray.message`.
- **L669.** This comparison does not look at outlines that cross; it looks at damaged letters. `engine.judge.brokenOutline.message`.
- **L675.** «Las que más» did not agree with «pares de letras». `engine.judge.many.most`.
- **L679.** People read this line, so the steps are said in words, the same as in the undo label. G, # and × stay only on the short button. `breeding.proposal.lineage.step`.
- **L695.** The export does not need Latin Core: it is a recommended minimum, so that sentence goes. `engine.check.coverage.target.title`, `engine.check.coverage.target.detail`, `engine.check.coverage.target.fix`.
- **L708.** {exceptions} is a count, not a list. `engine.check.kerning.count.title`, `engine.check.kerning.count.detail`.
- **L712.** The engine does not know which parameter changed; it gives the ones that can cause it. `engine.check.retouch.asleep.title`, `engine.check.retouch.asleep.detail`.
- **L716.** The reasons are those of L728 and L729, each a whole sentence. `engine.check.skin.undressed.title`, `engine.check.skin.undressed.detail`.
- **L722.** «Recta», the term for a straight segment, and the unit is named. `engine.draw.notice.axis`.
- **L724.** The ascender was missing, and the letter compared is o or O by its case, not by the edge. `engine.draw.notice.overshoot.flat`, `engine.draw.notice.overshoot.curve`.
- **L726.** The value is the name of a style, not of a family. `engine.style.italicOf.name`.
- **L728.** Whole sentences, listed as reasons in L716. `engine.draw.undressed.segments.reason`, `engine.draw.undressed.crossings.reason`, `engine.draw.undressed.spikes.reason`.
- **L729.** There are three cases: it can also happen both ways at once. `parameters.skin.bone.caution`.
- **L736.** The opening of L340. `export.blocked.lettersMissing.error`.
- **L737.** The opening of L340. `export.blocked.emptyDrawing.error`.
- **L738.** The opening of L340. `export.blocked.italicUpright.error`, `export.blocked.uprightSlanted.error`.
- **L739.** {reason} already opens with “You can’t export yet”, so this message does not say it twice. `export.blocked.companion.error`.
- **L748.** The Spanish was missing. `server.tool.completeAlphabet.keyLettersMissing`.
- **L749.** The Spanish was missing. `server.tool.completeAlphabet.fromParts`, `server.tool.completeAlphabet.fromParameters`.
- **L750.** Four saved titles were missing. `proposals.title.change`, `proposals.title.alphabetCompleted`, `proposals.title.skinRemoved`, `proposals.title.openTypeFeatures`, `proposals.title.glyphAdjusted`.
- **L752.** The code counts the characters of the font, not its glyphs. `export.specimen.title`, `export.specimen.summary`, `export.specimen.sample.line`.
- **L753.** The Spanish was missing. `server.log.started`.
- **L754.** The code has no status at hand for every failure, and an error carries no codes: the number goes in the detail. `agent.provider.badAnswer.error`.
- **L755.** The Spanish was missing. `server.error.toolNotForRole`.
- **L759.** “Project” stays: the text answers a call that sends a project id. A case for files was missing. `server.error.notFound`.
- **L765.** The Spanish was missing, and so was how many more there are. `server.tool.proof.notices`.
- **L766.** The status descartado would have been read as “Drawn”. `lettering.commission.status.label`, `server.error.lettersUnknown`.
- **L769.** One answer with L303. `proposals.alreadyResolved.error`.
- **L776.** This title stands over the example of L793. `engine.spacing.group.title`.
- **L777.** Left and right are whole branches, and the two facts it dropped are messages of their own: the move that was cut back and the pairs still too close. `engine.spacing.side.moved`, `engine.spacing.side.cutBack`, `engine.spacing.side.clashes`, `engine.spacing.side.follows`.
- **L778.** This wording stands over the example of L794. `engine.spacing.rationale`.
- **L780.** Liquid letters have no growth to lower. `lettering.tooComplex.growth.error`, `lettering.tooComplex.liquid.error`.
- **L787.** The keys are the ids that the code uses: propio, texto, titular (B049). `starts.use.label`.
- **L788.** One answer with L577. `history.undone`, `history.redone`.
- **L793.** The wording was an example; the title is that of L776. `engine.spacing.group.title`.
- **L794.** The wording was an example; the reason is that of L778. `engine.spacing.rationale`.
- **L840.** Two wordings listed here were wrong. Hand-cut is the name of that setting of the skin, and the slant of the liquid letters is not in degrees, so its hint says what it does.
- **L841.** Three wordings listed here gave way to the ones used elsewhere: the unsafe SVG (as in L844), the variants left out, and the typeface that is being exported (L410). The sentence about counters stood beside the wrong row; it is engine.judge.leftOut.counters.
- **L842.** The name of the card and of the command is that of names.md, without the names of the tools: OTS and Font Bakery stay in the description and as search aliases.
- **L844.** The tooltip of the mode tabs goes, as it repeats the name in view, and Forms of “{char}” says the position of the letter.
- **L846.** “Sets of whole typefaces”, since a generation is one round and a family can be two typefaces; the skin on the canvas is worded in L665. The arrow of a skin says the value it goes back to.

## Issues between the slices and the names

- **Choose all.** «Elegir todas», the wording of `names.md` (L344).
- **Terminal.** The parameter is Terminal; the end of one stroke is “Stroke end” (judgement call 8).
- **Marks in lists.** Every list of glyphs, pairs or names has its quotation marks from the list format; lists of masters, ids and whole sentences have none.
- **Groups of parameters.** Explore, Breeding, the checks and the Parameters panel share the ids `parameters.group.*`. There are no others.
- **Sidebearings and kerning.** A sidebearing is left or right; the two sides of a pair are first and second (L643).
- **`G2×1`.** Words in the proposal and in undo (L679); the short form only on the button.
- **Failed accept or reject.** The reason when the code knows it, inside one message for both (L303, L769).
- **A composite glyph.** The note names only the base, the one part the code knows (`parameters.glyph.composite.note`).
- **Stop.** The agent has “Stop”; the axis has “Stop axis animation” (L367).
- **Family in the errors of the Trash and of an export.** Both name the typeface (`server.error.trash.folderLocked` for L409, `server.error.trash.busyExporting` for L410); the code has to pass it (B069).
- **`mix`.** A person reads “the share of each master in the mix”; an agent gets the name of the field (`engine.draw.refused.mix.reason`).
- **Reset of a parameter.** `parameters.value.backToOpening.label` for a typeface, `parameters.value.resetToDefault.label` for pieces and skins.
- **Reference of the comparison.** For a proposal, the typeface as it is now (L363).
- **Paired italic.** “The whole typeface”, never “the whole family”, because the italic does not change (L474).
- **`.notdef`.** The lab draws it; the sentence about spaces was false for it (`glyphEditor.space.status`).
- **A typeface that cannot be restored.** Nobody is told to repair a file by hand: it says that it is still in the Trash, unchanged (`server.error.trash.restoreInvalid`).
- **render_specimen.** The description gives the real default rows (minimum, default and maximum of the first axis), and the result tells a trial of parameters from the saved typeface.
- **Errors without codes.** Status numbers go in the detail (L578, L754).

## Messages with no row today

They need a place in the catalog and in the code; the inventory has no key for them. The reviewers did not see the wording of `proposals.rejected.toast`, the two about the default, `spacing.sidePanel.name` and `engine.check.drawing.notice.item`. The new controls of `names.md`, and its accessible names for regions that have none today (Letter view, Control lines), have no row either: their wording is there.

| Id | English | Spanish | Where |
|---|---|---|---|
| `proposals.accepted.toast` | “{title}” is now in your typeface and saved. | «{title}» ya está en tu tipografía, y guardada. | After Accept, with Undo (L414) |
| `proposals.rejected.toast` | You rejected “{title}”. | Rechazaste «{title}». | After Reject, with Undo, once it can be undone (B014) |
| `lettering.proposal.accept.hint` | Accepting replaces the whole piece, with anything you changed after this proposal. | Al aceptar se reemplaza la pieza entera, también lo que cambiaste después de esta propuesta. | Beside Accept, always in view (L415). It has its row since L1, `web:modes/Lettering.tsx:475b385f` |
| `glyphEditor.backgroundImage.remove.description` | This can’t be undone. | No se puede deshacer. | Description of Remove, until it can be undone (L419) |
| `export.fonts.slow.error` | The export is taking longer than usual and may still be running in the lab. The previous files are gone. | La exportación tarda más de lo normal y puede que siga en marcha en el laboratorio. Los archivos anteriores ya no están. | When the page stops waiting (L423, B010) |
| `parameters.value.default.hint` | Default: {value} | Valor por defecto: {value} | Mark of the slider, in pieces and skins |
| `parameters.value.changedFromDefault.hint` | Changed from the default ({value}) | Distinto del valor por defecto ({value}) | Description of the slider, in pieces and skins |
| `app.axis.marks.description` | Masters at {masters, list}; instances at {instances, list} | Másteres en {masters, list}; instancias en {instances, list} | Description of the axis slider (L379) |
| `app.save.revision.hint` | Revision {revision} | Revisión {revision} | Hint of the saved state |
| `glyphEditor.canvas.keys.description` | ↵ selects a point, Tab goes to the next one, and the arrow keys move it. | ↵ elige un nodo, Tab pasa al siguiente y las flechas lo mueven. | Description of the canvas, taken out of its name (L087) |
| `palette.search.name` | Search for a command | Buscar un comando | Name of the field (L393) |
| `palette.results.name` | Results | Resultados | Name of the list (L393) |
| `spacing.sidePanel.name` | Spacing options | Opciones de espaciado | Name of the side panel |
| `engine.check.drawing.notice.item` | {more, plural, =0 {“{glyph}”: {notice}} one {“{glyph}”: {notice} It has # more notice.} other {“{glyph}”: {notice} It has # more notices.}} | {more, plural, =0 {«{glyph}»: {notice}} one {«{glyph}»: {notice} Tiene # aviso más.} other {«{glyph}»: {notice} Tiene # avisos más.}} | One letter in the detail of the drawing checks |

## Inventory: what the extractor missed

Three texts had no row, because the rule `no-letters` skipped every template made only of placeholders and punctuation. The rule was mended and the three are five rows now, with 26 more of the same kind: `../extraction.md`, “Templates with no letters”, has the rule and the list.

| File and line | Literal | Rows | Final message |
|---|---|---|---|
| `apps/web/src/components/Inspector.tsx:153` | `{glyph}: {key} {sign}{value}` (reads “n: lsb +5”) | `web:components/Inspector.tsx:2a778f32`, `:a979ef10` | `spacing.history.sidebearingChanged` |
| `apps/web/src/lib/store.ts:263` | `{label} → {value} ({who})` | `web:lib/store.ts:497137d0` | `history.parameterChanged` |
| `packages/engine/src/checks.ts:287` | `{name}: {detail}` and `(+{count})` | `engine:checks.ts:cee0b0dd`, `:62db84f5` | `engine.check.drawing.notice.item` |

Not missed: «{family} cursiva» (`apps/web/src/lib/pair.ts:5`) has its row and is `projects.italic.name`; “This can’t be undone” for the background image is not in the code today, so it is a new message.

## What changed in the names and in the log

`names.json` and `names.md`:

- False for what the control does: the strip under the letter says “View in {master}”, since it also names the masters not in view; `shortcut.modes` covers several keys, so it is “Go to a mode”; Forms of “{char}” says which letter of the piece it is, as a piece can repeat one; the two halves of a family start with the words in view.
- The readout of the Glyph editor uses the bar of the interface. The apostrophes are typographic.
- Sixteen names were missing and have a section, Other names: the groups of the command palette, the verdicts and states of the conversion check, the intensity of Flat color, the side panel of Spacing & kerning and `mix`. The copy pass added five more, the labels of Osario.
- Two rules say more: axes that a person names are shown as written, and lists get their marks from the format.

`review-log.json` and `review-log.md`: the settled entries carry the final wording, the ids and the reason; the objections and answers are as they were. A wording listed under L840 to L846 that no longer agreed with the decisions was replaced.

`behaviour-findings.json` and `.md`: B067 to B072 are new. B067 and B068 are two more places where the logic reads a text, and both block the translation. B069 lists the data that the final wording needs from the code and the tests that assert today's sentences.

`../inventory.json` and `../extraction-summary.json` were generated again, because they carry the decisions.
