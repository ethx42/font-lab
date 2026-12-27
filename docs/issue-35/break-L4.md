# Breaking L4

Tried on `ec07bf2` + L4a + L4b, on plain `main`, and on L4a+L4b merged with each of the three branches. Linux, Bun 1.3.10, Chromium through Playwright, throwaway labs. "Ran" = seen; "Read" = from the code only. Scripts and screenshots: (output kept outside the repository).

## Verdicts

| Part | Verdict |
|---|---|
| L4a | **Build after changes 1, 2 and 3.** The reported defect and the blank page are fixed. Change 1 is needed as soon as L4a and #37's `l1b-piece-copy` are both in, whichever lands second |
| L4b | **Build after changes 4 and 5.** It adds two losses that `main` does not have |

The primitive needs no redesign.

## Must fix

**1. With `l1b-piece-copy`, a dropped word comes back and is saved. "No conflict is about behaviour" is false.** L4a. Ran on the merged tree.
- `l1b` copies the piece to the browser after 400 ms, also in the middle of a gesture. L4 adds gestures that end with nothing changed, and nobody drops the copy they made.
- Walk: delete `nasqa` to "n", pause 0.6 s, delete the "n", press Tab. The field shows `nasqa`. Open another piece and come back: the piece is "n", with an undo step, and the server has "n" (rev 18 to 19). It is the owner's defect again, later and out of sight.
- After Escape on a typed word, a reload offers «"nasqa" tiene cambios que no llegaron a guardarse» for the word that was dropped.
- All 168 web tests pass on that tree.
- Smallest change, tried: in `typing().done`, when the gesture changed nothing and the piece is not `dirty`, call `forgetCopy()`. The walk then keeps `nasqa` and no offer appears; the 156 tests of the lettering, safety and modes files pass. It needs its own test, in whichever pull request lands second.

**2. Going to another window counts as leaving the field.** L4a. Ran with the blur events of a window switch sent by script; a real switch could not be produced here.
- Walk: empty the field, go to another window to copy a word, come back, paste `sol`. Result: `nasqasol`. The old word came back while the person was away. The design accepts this ("change window: the first word is there").
- Smallest change: in `onBlur`, when `document.activeElement` is still the input, close the gesture and keep the draft. Not tried.

**3. The new piece's text now drops letters and moves the caret.** L4a. Ran.
- With 40 characters in the field, typing `XY` after the first letter gives `aXbcd…`: the last letter is gone, the caret is at the end, and the `Y` is lost. `main` refuses both keys and changes nothing.
- The field is still a plain input that rewrites its value on every keystroke, which is the pattern L4 exists to remove. It gives no note either.
- Smallest change: use `DraftField` with `readText`, as in the bar.

**4. The note of a glyph loses focus, and the next keys are commands.** L4b. Ran, with the same scripted window switch.
- The new `key` holds the note itself, so saving the note replaces the textarea.
- Walk: type a note, go to another window, come back, go on typing ` 3 y 5`. Focus is on `BODY`; the 3 and the 5 change mode and the screen ends in Variaciones. On `main` the note reads `mas ancha 3 y 5`.
- An outside change to the note while it is being typed does the same, and what was typed is lost (ran, through the store).
- Smallest change: keep `key={glyph}` and use `useDraft` in the textarea.
- The metadata fields (Familia and the rest) already use this kind of key on `main`. Read: same fault, older.

**5. A number half typed can become one that nobody chose.** L4b. Ran in a unit test of `ParamRow`.
- Walk: type `0.3`, the value changes from outside to 0.55, type `5`, leave. It sends `0.555`. Read: `main` keeps `0.35`.
- A number opens no gesture, so nothing holds outside changes back. "A change from outside wins" is safe only for the texts of a piece.
- Smallest change: `NumberField` keeps its draft until the field is left. "Visited but not typed sends nothing" still holds, because it depends on there being a draft.

## Should fix

**6. An empty undo step and an extra save, when a save lands during the visit.** L4a. Ran with a save slowed to 1.5 s.
- Type `x`, Ctrl+S, empty the field, leave after the save lands. The history gets a second `nasqax` and the server one more revision. The save replaces the piece object, so the "nothing changed" comparison fails.
- Change: when the save's answer arrives, renew `gestureStart` too if it is the piece that was sent. Not tried.

**7. The arrows do nothing in the axis and Tester numbers.** L4b. Ran. The design says they apply "on leaving, on Enter or with the arrows". `TopBar`, `Tester` and Grosor pass no `onStep`. `main` has no arrows there either, but there every figure applied at once. Pass `onStep`, or correct what the owner is told.

**8. Nothing stops the next field from having the old defect.** Read. The design has no check, and four ways of handling a draft remain: `DraftField`, `NumberField`, inputs remounted by `key`, and plain inputs. Finding 3 is an example inside L4a itself. Change: a test that lists the raw `<input>` and `<textarea>` elements of `apps/web` and fails on one that is not on a short list with a reason.

**9. The over-limit note is spoken on every key.** L4a. Ran: five letters over the limit give five different status texts. Announce it once (no running count in the `role="status"` text). No screen reader was used.

**10. The tests leave visible promises uncovered.** Ran: 19 mutations of mine, 19 survive (a control mutation is caught). One of them, `hold` for `send` when a composition starts, may change nothing. The ones that matter:

| Part | Not covered |
|---|---|
| L4a | Ctrl+S closing the word (the designer said so); `role="status"`; Escape not reaching what is around the field; the cleaning of the new piece's text; a caption typed back leaving no step |
| L4b | The Tester's minimum; Peso's maximum; Shift+arrow; the default word drawn when the sample is empty; Grosor being wired at all |

**11. A piece renamed by `l1b` while its text is typed loses the focus.** L4a. Ran on the merged tree: creating a piece whose name was just taken renames it about a second later; the field's `key` holds the name, so it is replaced and later letters go to `BODY`. What was typed until then is kept. Change: a key that survives the rename.

## Notes

12. The note says "caracteres" but counts code points: 25 flags give "hay 50" and 20 are kept; an `e` with a separate accent counts as two. A cut can fall inside such a pair. The field uses the schema's own rule. Ran.
13. The family emoji loses its joiners and is drawn as three people; Persian text loses its non-joiner. The schema refuses both characters already. Ran.
14. Ctrl+S on an emptied field, after an agent saved: conflict strip, though the person changed nothing. The agent's text is safe. Ran.
15. Ctrl+S in the middle of a word sends two saves of the same text, the second from the autosave. On `main` the second goes out on leaving the field. Ran.
16. After Ctrl+S mid-word, "before the typing" is what was just saved: at "s" the note says «queda «s»». Ran.
17. Deleting the typeface while a word is typed leaves `dirty: true` with no piece open. `main` leaves it false. Ran, without the other branches.
18. Undo by button on an emptied field drops the draft and undoes the step before it, in one click. Ran.
19. Enter in a Tester number now takes the focus away, as in the slider numbers. A digit typed next is a mode shortcut. Focus ran; shortcut read.
20. Typing a number equal to the rounded one shown sends nothing: 0.12345 cannot be made 0.12. Ran.
21. Escape in the new piece's name does not give back the old name. Ran.
22. In Safari the Enter that ends a composition may arrive with `isComposing` false, and would leave the field. From memory of that browser, not tried. The usual guard is `keyCode === 229`.
23. At 1000 px the note covers Grabado, Plata, Cromo, Cromo líquido, the seed and «Convertir en tipografía…» while it shows. It lets clicks through and goes on leaving. Not a defect that should hold L4a.

## What held

- **The reported defect.** `nasqa nasq nas na n (empty)`, then `sol`: one step, one revision. On `main` it stays at "n".
- **What the stage draws**, at one key every 1.1 s: `nasq`, `nas`, `na`, `n`, then `nasqa` when the field is empty. Nothing is sent between keystrokes, so other tabs and agents see nothing and there is no save to revert.
- **Through empty and back to the same word:** no step, no revision. Finding 6 is the exception.
- **Agents.** A save by an agent during a composition does not land under it; leaving then shows the usual conflict choice. Neither side is lost.
- **Compositions** (through the browser's protocol): in the middle of a word, cancelled, and cut short by leaving.
- **The blank page.** Confirmed on `main` with the caption's Entrada (`ZodError`); fixed. Pasting invisible characters in the other text fields I reached, in seven modes, blanked nothing else.
- **A paste of 100,000 letters:** 235 ms, then about 70 ms per Backspace.
- **Cost per keystroke**, median of 30: 9.1 ms against 7.7 on `main`; to the next frame 16.9 against 16.8. Renders were not counted.
- **Tabbing** through 17 numbers sends nothing and adds no step.
- **Numbers:** `1,45`, `-15`, `1e3`, `.5`, letters and empty behave as designed. Tamaño and Interlínea still have no maximum, as on `main`.
- **Both themes:** the note is clearly legible in the computed colours; contrast ratios were not calculated.
- **The split.** L4a alone: its 14 tests pass, `tsc` reports nothing, and the strict audit reports no orphans and no missing rows. With L4b the strict audit exits 0.
- **Existing tests:** none changed or removed.
- **Merges:** 92 pass with `l1a`, 168 with `l1b`, 110 with `l3a`. All aborted.

## Decisions for the owner

1. **Numbers in the Tester and the axis stop being live.** Typing 200 in Tamaño draws nothing until Enter or leaving; today it draws at each figure. The sliders stay live. I would keep the design and add the arrows.
2. **The drawing jumps back to the old word when the field is empty**, and then follows the new one. It is honest with the note. The other choice is to leave the last drawing until the next letter.
3. **Going to another window with the field empty.** I recommend keeping it empty (finding 2).

## Not checked

The whole suite; `bun run check`; `identity.ts`; Firefox, Safari, macOS; a real IME; a real window switch; a screen reader; screen magnification; the mouse wheel over a number; accepting a proposal, restoring an older revision or losing the server mid-word; a second tab saving (an API save stood in for it); changing mode by click mid-word (my script did not find the button); closing the tab mid-word (the script typed in the wrong state, so its result is not used); the merged trees in a browser, except `l1b`; findings 1 and 11 on the later branches of #37, if any.

# Review of the built branches

`l4a-draft-fields` at `b75865b`, `l4b-other-fields` at `403d6d5`, and both on `origin/l1b-piece-copy` (`6d23ee5`) through `L4-with-L1b.patch`. Linux, Bun 1.3.10, Chromium. "Ran" = seen; "Read" = from the code only. Scripts: (output kept outside the repository).

## Verdicts

| Branch | Verdict |
|---|---|
| `l4a-draft-fields` | **Ready for the owner after changes 1 and 2.** One is three lines of CSS; the other is a wrong statement in the audit and the design |
| `l4b-other-fields` | **Ready for the owner**, once it stands on the corrected L4a |
| With `l1b-piece-copy` | The patch solves both findings. L4a and `l1b` must not both land without it |

No way was found to lose, double or mix a value. The two losses L4b had added are gone.

## Findings

**1. Must (L4a). The note hides buttons that still act.** Ran.
- It covers five to seven controls at 1000 and 1280 px, one at 1440 and none at 1920.
- "It lets clicks through" makes it worse: clicking on the note at 1280 px pressed the hidden Plata. The finish went from mono to silver, with an undo step.
- Right place: just below the whole bar, still in line with the field. Tried in the page at the four widths: it covers no control.

  ```css
  .subbar { position: relative; }
  .subbar .draft { position: static; }
  .subbar .draft-note { left: auto; top: calc(100% + 4px); }
  ```
- Its price: at 1000 px, where the bar has four rows, the note is about 105 px below the field. The red border keeps the link. Putting it in the flow of the bar would move the drawing each time it appears.

| Window | Controls covered now (empty field) | Note's top now | Note's top moved | Covered when moved |
|---|---|---|---|---|
| 1000 | Grabado, Plata, Cromo, Cromo líquido, seed, Convertir… | 80 | 182 | none |
| 1280 | Grabado, Plata, Cromo, Cromo líquido, seed, PNG, PDF | 80 | 150 | none |
| 1440 | Convertir… | 81 | 122 | none |
| 1920 | none | 81 | 90 | none |

The long-text note is one line and covers the same finishes. The list of covered controls is by position, so a control behind a corner counts.

**2. Must (L4a). An emptied new piece says nothing, though the design and the audit say it does.** Ran: no note and no `aria-invalid`; only the over-limit note appears there.
- The new piece uses `fitting`, not `readText`. Not adding the note is right: "if you leave, «…» stays" would be false there, since the field may stay empty and «Crear» is disabled.
- So correct the statements: point 6 of "What changes on screen" in the design, and the reason of `d7f5c316` in `unseen.json`, which should lose "or of a new one".

**3. Should (L4a). Undo after Tab still leaves a half word in the captions of «Pie».** Ran.
- Type `hola` in Entrada, press Tab, press Ctrl+Z. The caption becomes "hol", as one more step. A second Ctrl+Z gives the original back, and leaving saves it.
- `main` does the same kind of thing ("ho" in one run), so it is not a regression.
- Cause: Tab lands on another text field, so the browser's own undo runs, and it then moves the focus back to Entrada. The field closes its visit before the focus arrives.
- Change, not tried: decide whether the field was left after the event, not during it. Until then, say that the fix covers fields followed by a list.

**4. Should (L4a). The guard's list of what it cannot see is honest but incomplete.** Ran on its own code.

| Shape | Result |
|---|---|
| Handler from another file, passed by name | caught |
| The same, called with the text | passes; listed |
| Custom hook, spread on the input | caught |
| Custom hook, used by name | passes; listed as a setter with a rule |
| `<select>` | not read; **not listed** |
| `contentEditable` | not read; listed |
| Own wrapper with the rule where it is used | passes; **not listed** (the list says "a component of a library") |
| `onKeyDown` or `onBeforeInput` that refuses keys | passes; **not listed** |
| `ref` with its own listeners | passes; **not listed** |

  Of the five shapes asked for: two are caught in one of their two forms, three are not caught. Add the four missing lines to the comment. A `<select>` only gives valid values, so it needs no check. The cheapest gain is to refuse `onBeforeInput`, and `onKeyDown` with `preventDefault`, on a raw field.

**5. Note (L4b). One mutation survives:** taking away the `onKeyUp` that closes an arrow press beside a slider. All 208 tests of `apps/web/src` pass without it. Several presses would then be one undo step, and nothing would be saved until the field is left. The line is `main`'s; a test is cheap now.

**6. Note (L4b). "Too big goes to the end of the range" is true only for the axis and Peso.** Ran. Tamaño, Interlínea and Tracking have no top: 9000 in Tamaño draws 9000 px, as on `main`. Say it so in the pull request.

**7. Note (L4b). The committed reconciliation is stale in line numbers only.** Ran: regenerating changes 528 lines, and with line numbers masked there is no difference. `main` is stale in the same way, so the builder's choice follows the house. L4a's is exact.

## 1. The earlier findings

| Earlier finding | Now | How |
|---|---|---|
| 1. Dropped word came back with `l1b` | Fixed. Other piece and back: `nasqa`, no save. Reload after Escape: no offer | Ran on the merge |
| 2. Window switch | Fixed: the field stays empty and `sol` pastes as `sol` | Ran, blur sent by script |
| 3. New piece's text at 40 | Fixed: `aXYbcd…`, caret after the Y | Ran |
| 4. Glyph note's focus | Fixed: `mas ancha 3 y 5`, same mode | Ran, blur sent by script |
| 5. Half-typed number | Fixed: 0.2, outside 0.11, 5, Enter gives 0.25 over 0.11 | Ran, real save |
| 6. Extra undo step | Fixed: no step, no second save | Ran, slowed save |
| 7. Arrows | Fixed | Tests and mutations; not in the browser |
| 8. Guard | Exists; see 4 above | Ran |
| 9. Announcement | Fixed: one text for five more letters | Ran |
| 10. Mutations | 18 of 19 caught; the survivor is 5 above. It replaces an old one whose line is gone | Ran |
| 11. Rename on the merge | Fixed: the focus stays and the typing goes on | Ran |

My 15 new mutations of the second revision's code: all caught. The merged tree: 185 tests pass and `tsc` is clean.

## 2. Changes from outside

Real saves by the API while a field had the focus.

| Case | Result |
|---|---|
| Number half typed, agent saves | The document takes the agent's value at once and the field keeps the draft. Enter applies it whole, as one step; undo gives the agent's value |
| The same, then Escape | The agent's value stays. On `main` Escape applied what was typed over it |
| Text field focused, not typed in | The agent's text shows at once |
| Text typed, then the agent saves | On leaving, the conflict strip. Same as `main` |
| Text emptied, the agent saves, left empty | The agent's text arrives |
| Text emptied, the agent saves, `sol` typed over it | The conflict strip. On `main` it became `ochosol`, saved with no warning |
| In another window with the field empty, the agent saves, back and `sol` | `sol` as a step over the agent's text |

**The agent is never held.** Its save is accepted at once with a new revision; only the designer's screen waits. A field that is focused but untouched holds nothing. One with something typed, or emptied, holds the update from view for as long as it stays so. Going to another window ends the wait.
- **Against `main`:** a typed word waits the same. Going to lunch with the field emptied one letter at a time waits on both. Emptying it by selecting all waits only here, because `main` refuses that key.
- **What is missing on both:** nothing says that a newer version exists until the field is left. I would not hold the pull requests for it.

## 4. Undo after leaving

- Ran on `main`: type `sol` over `nasqa`, Tab, Ctrl+Z. The piece becomes "n" with a gesture left open.
- Ran on the built branch, in the piece's text: Ctrl+Z gives `nasqa`, Ctrl+Shift+Z and Ctrl+Y give `sol`, each as one clean step.
- In the Tester, after Tab from Tamaño, neither undo nor redo touches the number.
- The captions are finding 3. The glyph note and the family data were not tried.

## 5. Contrast

| | Dark | Light | WCAG AA |
|---|---|---|---|
| Note, text on its background | 11.12 | 17 | 4.5: passes |
| Red border against the field | 5.67 | 4.39 | 3: passes |
| Red border against the bar | 5.84 | 5.16 | 3: passes |

The note's own background is close to the bar's (1.29 and 1.04); its shadow separates it. Not a WCAG failure, since the text carries it.

## 6. Numbers, key by key

Ran. The field always shows what is typed; only the document stops at the end of the range, so it is not a rewrite.

| Field | Typed | The document gets | After leaving |
|---|---|---|---|
| Axis, from 400 (400 to 900) | 9000 | 400, 400, 900, 900 | 900 |
| Axis, from 900 | 550 | 900, 900, 550 | 550 |
| Axis, from 550 | 5 | 550 | 400 |
| Interlínea | 1,45 | 1, 1, 1.4, 1.45 | 1.45 |
| Tracking | -15 | 0, -1, -15 | -15 |
| Tamaño, from 8 | 1e3 | 8, 8, 1000 | 1000 |
| Tamaño | empty | nothing | the number from before |

## 7. The audit commits

- `extract.ts --strict` and `reconcile.ts --check` exit 0 on both heads, with `"lacking": 0`.
- The commit is needed and its wording matches the neighbouring `not-reached:` rows. The reason of `e0f88c51` is true in both places. The one of `d7f5c316` is half false (finding 2).

## 8. What the designer will see

Both parts are visible changes and wait for the owner.

**L4a**
1. A piece's text can be emptied. Red border, a note, and the drawing goes back to the word from before.
2. More than 40 characters stay in the field with a note; the drawing has the first 40.
3. Escape gives the word back in the piece's text and in the captions.
4. Enter leaves those fields; on an emptied text it does nothing.
5. An accent is drawn once it is finished.
6. Pasting invisible characters in «Pie» no longer blanks the page.
7. A word typed back as it was leaves no undo step.
8. Ctrl+Z, Ctrl+Shift+Z and Ctrl+Y work with the focus on a list, **in every mode**. The design names only the undo of the piece.
9. Ctrl+S in the middle of a word saves it once. With nothing to save it adds no revision; on `main` it adds one.
10. New piece: a full text no longer refuses keys and has the over-limit note; a capital in the name shows as typed until the field is left; Enter leaves both fields and Escape undoes what was typed.
11. After going to another window, the half-typed text is still there.

**L4b**
1. The axis value and Peso can be typed whole and emptied; too small waits, too big stops at the end.
2. The four Tester numbers take a comma, a point, a minus sign and being emptied; below the minimum they settle on it when left.
3. Escape gives the number from before, in every number.
4. Arrows, and Shift for the larger step, in the axis, the Tester and Grosor.
5. Enter in the axis and Tester numbers leaves the field.
6. Grosor stays between 0.1 and 4 when typed.
7. The sample words can be emptied; the default word is drawn meanwhile.
8. The glyph note and the family data show outside changes, keep the focus after a window switch and undo with Escape.
9. In Añadir glifo, a letter and its accent typed apart are one character.
10. The Enter that ends a composed letter no longer runs a command or opens a glyph.

## Not checked

The whole suite; `bun run check`; `identity.ts`; Firefox, Safari, macOS; a real IME; a real window switch; a screen reader; accepting a proposal mid-word; an agent's save of the typeface itself, as opposed to a piece; Ctrl+S on an emptied field after an agent's save, and deleting the typeface mid-word, in the browser (my last run of both was spoiled by a reloaded module; the mutations that cover them are caught); the moved note in the light theme; merges with `l1a` alone and `l3a`, which the designer reports.

# Review of L4 on main (ec92497, 5e6d0b2)

Base `4733d37`. Chromium, dev build, throwaway copies of the sample projects, `5e6d0b2` beside plain `4733d37`. `ec92497` was checked by tests, `tsc` and reading, not in a browser. Not tried: Firefox, Safari, macOS, a real IME, a real screen reader, a real window switch (simulated by events).

## Verdict

- **`l4a-draft-fields` (`ec92497`): open the PR as is.** No must. Two lines are missing in its list of what changes (below).
- **`l4b-other-fields` (`5e6d0b2`): open after must 1**, which needs a decision by the owner and a true text, and at most a few lines of code.

## Must

### 1. L4b: after typing a number in the Tester or the axis, Ctrl+Z undoes and saves something else

The design declares this price for the sample text only. It is wider: it holds for every value the history does not keep (Tamaño, Interlínea, Tracking, the axis and Peso), and with Enter in the very field just typed in.

Reproduction, project `demo`, `#/p=demo&m=tester&g=n&wght=400`: set «Altura de x» to 560, Enter. Click the number of Tamaño (96), type 60, Enter, Ctrl+Z.

| Then Ctrl+Z | `4733d37` | `5e6d0b2` |
|---|---|---|
| Tamaño 60, Enter | Tamaño 96, typeface untouched | Tamaño stays 60; Altura de x 560 to 530, saved (two revisions on) |
| Tracking 20, Enter | Tracking 0, typeface untouched | Tracking stays 20; Altura de x undone and saved |
| Axis 700, Enter | axis goes back, typeface untouched | axis stays 700; Altura de x undone and saved |
| Sample text, then click Tamaño | sample text back, focus returns to it, typeface untouched | sample text stays; Altura de x undone and saved |
| Tamaño 60, Tab (focus on a slider) | Altura de x undone and saved | the same |

(On `main` the axis went back to 800, a step on the way to 700, not to 400: that undo was poor too.)

Where: `apps/web/src/components/DraftField.tsx:93` (Enter leaves), `:65` (`data-idle`), `apps/web/src/lib/nav.ts:13`, `apps/web/src/App.tsx:43`.

It is not one of the "three undeclared changes": it is the result of two of them together (Enter leaves; undo is the lab's in an idle field). A designer expects Ctrl+Z to undo what they just typed, or to do nothing, not to change the typeface in silence. It can be redone, and the last row shows `main` already does it from a slider, so it is not a new kind of behaviour, only a much more common one.

Recommended: keep the rule, which is right for everything the history does hold, and say what was undone. The name exists already: `lastLabel` is «Deshacer: Altura de x → 560 (Regular)». A toast with it on undo or redo by keyboard while in the Tester, or with the focus on a field of a view value, also covers the last row. Making only these fields not idle is the weaker choice: it brings back `main`'s undo for them, but not after Enter, since Enter now leaves. If the owner accepts it as built, the PR must say it for all five values and with Enter, not for the sample text alone.

## Should

2. **The note hides the one useful part of «Sin dibujo todavía…»** (`apps/web/src/styles.css:151`, `apps/web/src/modes/Lettering.tsx:438`). Paste 60 letters with no drawing: at all eight widths from 1000 to 1920 px the note covers «Sin dibujo todavía: ж», that is, which letters are missing. What stays in view is the end, «…a ni al exportarla.». The design says "part of its text". Nothing there can be pressed, and the list on the left marks each letter «sin dibujo», so it does not block. Putting that strip above the bar with the other two would end it.
3. **The PR's list lacks what an undo across fields does.** See "What changes on screen".

## Notes

4. A typed, unapplied draft in a field that is not live is lost in silence on reload: the glyph note and a parameter's number (533 typed, Ctrl+S, reload: old value, no question). Ctrl+S does not apply it either. The same on `main`; the question on leaving looks only at the documents. Worth a task of its own.
5. «Recuperar» or «Usar la del servidor» pressed without moving the focus (a scripted click; some assistive tools do this) leaves the field showing the draft over the new document: field `guion`, document `copias5`. Leaving the field shows the document. Typing on makes the draft the document, with the recovered piece one undo step back. Nothing is lost. By mouse or keyboard the field shows the right word.
6. After a browser undo has crossed into another caption, the word of the second one cannot be redone: `hola`, Tab, `zz`, Ctrl+Z twice, redo gives nothing back of `zz`. `main` left worse there: two extra steps and the first caption lost.
7. The guard: of 11 shapes with a rule, 7 are caught and `onKeyDown` is on its written list. Two are neither: `type="number"` (the browser itself hides what it cannot read), and a function with a rule called like a `useState` setter elsewhere in the same file. A `maxLength` is on its list only when it counts otherwise than the document. It refuses three correct shapes: `e.currentTarget.value`, a handler with a block body, and a setter list with a last comma. Failing on the safe side; a line in its comment is enough.
8. Neither commit range has the attribution lines the session asks for. Read in the log only.

## The six points

### 1. Earlier findings

- **Must 1, the note.** Closed. Measured at 1000, 1100, 1200, 1280, 1366, 1440, 1600 and 1920 px (dark) with an emptied text, 60 letters, 60 letters without drawing, and a word of 40 letters emptied: no control under it, always inside the window and the bar, two lines at 1000 to 1200 px with the 40-letter word. At 800 and 900 px it also stays inside. In the new-piece form (1000, 1280, 1920 px) it covers nothing. «Pie» has no notes. The light theme and the two L1b strips are taken from the builder's walk, not measured again; the strips are above the bar and the note hangs from the bar. The left edge is sound.
- **100 px away at 1000 px.** For a screen reader it is tied: `aria-describedby` points at it, `aria-invalid` is set, `role="status"`. For a person the red border is the only link; it is the only red field and the note names the word, so it is acceptable.
- **Must 2.** Point 6 of the design now says what happens; seen again: an emptied new piece shows no note.
- **Should 3, undo.** Closed. It is one place: `useField`, for `DraftField`, `DraftArea` and `NumberField`. A family name left with Tab: on `main` Ctrl+Z changed neither the document nor, in my run, the field (the designer saw the field alone come back; I did not). The glyph note on `main`: the document went back and the field kept the old text. On the branch field and document go back together, in one step. Tried and correct: two captions, a caption and a parameter, one number to the next, a letter dragged on the stage after a typed word (two undos, two redos), after Escape, after Enter, after an outside save, Meta+Z and Meta+Shift+Z outside typing, an undo sent by the browser's own menu (`execCommand`), with and without typed text, and a simulated window switch.
- **Should 4, guard.** Closed, with note 7. **Notes 5 and 6.** Closed; the mutation on the arrow's release is now caught.

### 2. With L1b

- The browser copy holds **the document, not the draft**: `mitad` typed, copy `mitad`; emptied, copy holds the word from before; 45 letters typed, copy holds 40; Escape removes the copy.
- «Recuperar» with a draft in the field, by mouse and by keyboard: the draft is applied and saved first, then the copy comes with the conflict strip. Both words survive. As on `main`.
- «Usar la del servidor» by mouse, with letters typed under the strip: field and document show the server's word; the typed one is an undo step.
- Leaving the page with a draft in the piece's text loses nothing the document can hold: the gesture is closed, copied and sent. For fields that are not live see note 4.
- Two windows typing in the same piece: conflict strip on leaving, no silent overwrite.

### 3. The visible effect in the Tester

Must 1.

### 4. What changes on screen, missing from the list

- L4b: undo after a value of the Tester or the axis (must 1).
- L4b: the axis and Tester numbers select their content on arrival, so the first figure typed replaces the number. On `main` it was added at the cursor.
- L4a: Ctrl+Z after a caption left with Tab undoes the whole word in one step. On `main` it took letters and left an extra step.
- L4a: when the undo of typed letters runs out, one press may only move the focus to the field typed in before, changing nothing; the next one is the lab's.
- L4a: the note covers the names of the letters without drawing while it shows (should 2).

The other points of both lists agree with what I saw or had checked in the earlier review.

### 5. Mutations

24 of my own on the lines new in this revision, over five test files: 19 caught, L4b's line in `NumberField` among them. Five survive, none a defect today:

| Mutation | Meaning |
|---|---|
| only `historyUndo` is ignored from afar, not `historyRedo` | the redo half of the rule has no test |
| a field typed back to its own word counts as idle | the difference has no test |
| the note takes clicks (`pointer-events`) | no control is under it now |
| the note loses `width: max-content` | looks only |
| the guard's scan of the files trusts any name | cannot show on a clean tree |

`tsc`, `extract.ts --strict` and `reconcile.ts --check` exit 0 on both heads. The five test files: 140 pass on `5e6d0b2`; 127 on `ec92497` (four files there). The whole suite was not run.

### 6. The console

Not L4's. `useBlobUrl` (`apps/web/src/lib/hooks.ts:48`, not touched by L4) revokes the old image's address before the page has put the new one in, so an image still loading finds nothing. Four quick rounds typed at 15 ms: 0 and 1 on `4733d37`, 2 and 2 on the branch; none at 0, 40 or 90 ms. My counts are too small to compare the two; the builder's (10 and 8) agree. Harmless.

Note: at the end of this review the named branches had moved on by a merge of `main` (`b2c6691`, `26c37ba`). This review covers `ec92497` and `5e6d0b2` only.

# Review of L4's fourth round (2af143d, 9fcf86c, 14e960a)

Chromium, dev builds, throwaway copies of the projects, beside `main` at `577360d`. L4b's head was walked for the rule, the message and the strips; L4a's head for its own key cases; L4u's head read-only. Not tried: Firefox, Safari, macOS, a real screen reader, a list chosen with a real mouse, no server.

## Verdict

- **`l4a-draft-fields` (`2af143d`): open as is.**
- **`l4u-undo-says` (`9fcf86c`): open as is.**
- **`l4b-other-fields` (`14e960a`): open after musts 1 and 2.** One change of about five lines in `apps/web/src/lib/history.ts` closes both. No redesign: the rule held in every other sequence tried.

## Must (both L4b)

### 1. The undo button names one step and takes another, and saves it

`#/p=demo&m=tester&g=n&wght=400`. Set «Altura de x» to 563, Enter. Click «Texto de prueba», End, type ` uno`, Ctrl+Z (the browser's: the text is back). The button says «Deshacer: Texto de prueba». Click it: the text does not change, **Altura de x goes back to its earlier value, unsaved mark on**, message «Se deshizo: Altura de x → 563 (Regular).». The same with Tamaño: type 60, Ctrl+Z, click «Deshacer: Tamaño».

Why: pressing the button leaves the field, `settled` drops the visit that ended where it began, and `step` goes on to the typeface. The name was read before that (`history.ts:22`, `nextStep` does not settle).

### 2. After an undo inside the field, the next Ctrl+Z puts the text back

Same place. Type ` uno`, press the left arrow (or click in the text to move the caret), Ctrl+Z: the text is back. Tab, Ctrl+Z: **« uno» returns**. A third Ctrl+Z takes it away again.

Why: `endVisits` (`history.ts:25-36`) ends the visit at any arrow, Home, End or pointer release, also when these only move the caret. The browser's undo is then recorded as a second step of the person's. This is also false to the rule as written, "one visit to a field is one step": type, Home, type, End, type, Tab leaves three steps.

### The fix, tried

- An arrow or a pointer let go ends a visit only when nothing is being typed: `undoesTyping(document.activeElement) || end()`. Leaving the field still ends it.
- `nextStep` reads `settled(s.views)`.

With it, `tsc` is clean, the 66 tests of four files pass, both cases above behave, the button does what it says, and a held arrow and a tap in Tamaño are still two steps. It also answers the builder's first question: **inside the field the undo is the browser's, and the lab's step follows what the field holds**. If the text is back at its start there is no step; if it is half way, one Ctrl+Z outside gives the start. The step is never stale.

Tests to add: (a) sample text typed and put back by the browser's undo: the button names the typeface's step, or is off; (b) typed, arrow key, browser's undo, blur: no step; (c) typed, Home, typed, blur: one step.

## Should

3. **In the Criadero of Variaciones the keys and the button disagree** (L4b). Open it, set the weight to 700, Ctrl+Z: the weight stays, though the button says «Deshacer: Weight». Its keys take Ctrl+Z first (`apps/web/src/modes/Criadero.tsx:155`) to go back a generation or take back a child just applied. The button does give the weight back. The keys have priority on `main` too, but the rule and the button now promise otherwise. Either ask the view's step first there, or write it in "what is not covered".
4. **Taking back an applied child from the Criadero of a piece says nothing** (L4u; read, not run): `undoApplied` calls the piece's `undo` directly (`apps/web/src/lib/criadero.ts:244`, `criadero-lettering.ts:46`). The list says "every undo and redo by the keys". Say it there too, or narrow the sentence.

## Notes

5. The tooltip says «Deshacer: Weight» for the field labelled «Peso»: the axis name comes from the typeface. The person may not match them.
6. In a list, choices by letter without leaving it are one step (Bold, then Light: one Ctrl+Z skips Bold); by arrows they are one each. Two choices by script in «Textos…» are also one; whether a real mouse gives two was not seen.
7. A button of the view that is on or off (Motor, Faltantes, A/B) leaves no step, so Ctrl+Z after it takes back the value set before it. As designed.
8. The strip pushes the bar down 29 px while the person types. At 1440 px the place of «Grabado» becomes the strip, so a click already aimed there does nothing. Harmless, but the bar moves again each time the last undrawn letter goes.

## The seven points

### 1. The rule

Held, with the field, typeface, `rev`, unsaved mark, requests and both buttons looked at after each step:

- Tamaño, Altura de x, Tracking, then undo and redo to both ends (redo brings only the typeface back: the declared price).
- Tab chains; a held arrow (one step); a tap; typed then two arrows; a slider dragged, and Ctrl+Z in the middle of the drag.
- Escape, the same number, the same number twice: no step for what changed nothing.
- An autosave landing in the middle of a number and between steps.
- An agent's save: the steps go, Ctrl+Z takes back «Cambio remoto (agente)» and says so. A save conflict: the steps stay and work; «Usar la del servidor» ends them.
- The animation, a change of section and back, reload: the steps go. «Ver instancia» twice, the strip of Glifo, the track, palette undo and redo: right.
- A typeface arrow still held: that change goes first.

Accepting a proposal with steps on the stack, and switching typeface, were read only: both end the steps.

### 2. What the builder saw

- **Sample text and Enter:** musts 1 and 2.
- **«Textos…» open:** not a must. An open list owns the keyboard, in any page. I saw the same with «Instancia»: Ctrl+Z does nothing while open, Escape closes it, and the next Ctrl+Z takes back that choice, then the earlier one, then the typeface. The order is the true one.
- **«(CtrlZ)»:** the same on `main`: `MOD` is `⌘` on a Mac and `Ctrl` elsewhere, with no plus. So «⌘Z» on macOS, «CtrlZ» on Windows and Linux. Not L4's. The design writes «(Ctrl+Z)», which is not what shows.
- **The strip's delay:** the first undrawn letter took 0.83 s on the branch and 0.84 s on `main`, in the old position; the next ones 35 to 50 ms on both. The strip waits for the drawing, and the first drawing is the slow one (up to 1.9 s once, on a loaded machine). Not L4's. The field moves from y 53 to 82, once, with focus and text kept; on `main` it does not move.
- **Three real strips** (recovery, conflict, missing letters) at 1000, 1280 and 1920 px, dark and light, with 60 letters and emptied: no overlap, the note covers no control and no text, the four buttons of the strips can be reached, no sideways scroll.
- **The 'rd' tests:** 10.5 and 10.9 s on `main`, 10.9 and 11.1 s on L4b, on a quieter machine, for the three that match `rd`. The same on `main`, not L4's: 85 s was the load.

### 3. The message

- Right name each time for parameters, the glyph note, text and finish in Composición, an agent's change and a version from the server. Nothing on an empty stack. Behind the new-piece form the undo returns nothing (read). Read-only: undo does work there, on screen only, so the message is true.
- Repeated, it is replaced. The live region gets one addition and one removal each time.
- Nothing false found. «→ 590» names what was undone; the wording says so.
- **A step of the view without a message: right.** The value is in the bar in sight, and the message is for what may be out of sight. A message on every step of a size would be noise.

### 4. Memory and cost

130 visits leave 100 steps. 100 undos take 2 ms in the store, drawing aside. 100 keys in a text of 120 000 characters (the field has no limit) take 7 ms and leave one step. The heap reading did not move. Nothing is kept across typefaces (read, and by mutation).

### 5. Mutations

26 on the new lines, four test files: 24 caught. Two survive:

| Survivor | Missing test |
|---|---|
| "Completar" moves the weight without a step | mount `Review` with two masters, press the second one's name, `step('undo')`: the location is the first again and `past` is the same |
| no limit of 100 | 101 visits with different sizes: 100 steps, and 100 undos end at the first visit's value, not at the original one |

### 6. What passed before

On L4a and L4b: an emptied field keeps the word and leaves no step; 60 letters stay with the note; Ctrl+S with nothing to save adds no revision (this and the two before seen again on both); «Pie» undone whole after Tab; undo on a list. Escape in a number and the figures key by key, on L4b. `tsc` clean on both. Tests: 127 pass on L4a (three files), 162 on L4b (five files).

### 7. The lists of screen changes

True, with these missing:

- **L4b 10:** the steps end with a change of section, mode or master, with «Animar eje» and with someone else's save; Ctrl+Z is then the typeface's again. It is in the design, not in the list.
- **L4b 11:** not true in the Criadero for the keys (should 3), nor in must 1 until fixed.
- **L4u 1:** the exceptions: a step of the view, the «Deshacer» of another message, and the Criadero.
- **L4a 14:** by 29 px, or more where the strip wraps.

# Review of L4's fifth round (4d6a9b9, bb9bb39)

| Part | Verdict |
|---|---|
| L4a (`2af143d`, unchanged) | Open the PR as is |
| L4u (`4d6a9b9`) | Open the PR as is |
| L4b (`bb9bb39`) | Open the PR as is. Should 1 is small and can go in before or right after |

No must. Must 1 and must 2 of the fourth round are fixed. "Ran" below means Chromium at 1440 px on the built heads, with throwaway copies of the projects; "read" means only read.

## 1. Undo inside a field

My two sequences of the fourth round now give what the rule says: once the browser has taken back what was typed, the button names «Altura de x → …», no step is left after leaving, and the next Ctrl+Z undoes the typeface and says so.

Tried on top of those, each followed by the browser's undo, leaving the field and Ctrl+Z twice. In all of these no undone text came back and the button did what it named:

- Sample text: paste, cut all, select all and type, Delete to empty, Backspace to empty over two visits, drag and drop of text inside the field, an input method's composition (committed and cancelled, sent through the browser's debugging protocol), Escape, undo as a command of the page, the button in the middle of a visit, browser redo after leaving.
- Visits: typed, left, back, undone there; two and three visits undone in a row; undone and typed again; the field losing focus and getting it back.
- Numbers: typed and then an arrow, paste, delete to empty, wheel (changes nothing).
- «Texto» of a piece: typed and undone leaves no step on `bb9bb39`; on `main` it leaves an empty step «Texto». An improvement to mention for L4a.

**Should 1. An agent's save in the middle of a visit brings an undone text back.** Ran. Type «AAA» in Texto de prueba; an agent saves the typeface; Ctrl+Z in the field takes «AAA» back; Tab; Ctrl+Z puts «AAA» on screen again.

- Cause: the save changes the typeface's history, so `viewOver` drops all view steps, the open visit among them. The browser's undo then opens a visit that starts at «…AAA».
- Against the rule: the field held the same on arriving and on leaving, so there should be no step.
- Harm: one extra press and a text that returns. The typeface is not touched and the button names what it does, so I do not call it a must.
- Fix: when the steps are dropped while a visit is open in a typed field, keep where that visit began. Test: the sequence above.

**The «Textos…» list: not a defect.** Choosing a text is a step of its own. While the list is open the popup has the keyboard; once closed, the first Ctrl+Z takes back the choice and the next one «Altura de x». That is the true order.

**Note 1.** When a field has nothing more to undo, Chromium moves the focus to the field edited before it (from Texto de prueba to «Altura de x»). It does so on `main` too. There the next Ctrl+Z did nothing; on the branch it is the lab's and undoes that step, with its message. The order is right, but someone holding Ctrl+Z in the sample text goes on into the typeface.

**Note 2.** Typed in one visit, undone past it in the next and typed again is one step, back to the start of the earlier visit. Consistent with the fix.

## 2. The merge `735bd56`

Nothing lost. The two resolved files equal the designer's. Outside `history.ts` and its test, L4u's change over its parent and the merge's change over L4b are the same lines. All tests of both parents are there: 11 and 6, with 3 in common, make 14. `tell()` is the only place that writes the two messages, used by `step` and `undoApplied`; `nextStep` feeds both the buttons and the palette; `endVisits` came through as L4b had it and is changed only by `6bf0796`.

## 3. The Criadero

Ran in both, piece and Variaciones:

| Way | Result |
|---|---|
| Ctrl+Z after applying, from G0 or from G1 | Child taken back, session back where it was, «Se deshizo: Criadero G0 #2.» once |
| Undo and redo buttons | Taken back and redone, with their messages |
| «Deshacer» in the applied message | Taken back, no second message |
| Something else changed after applying (Variaciones) | Not taken back and not said to be; the old message explains |
| Ctrl+Shift+Z after taking a child back | A generation forward or nothing; the child is not redone. As on `main` |
| Child redone with the button, then Ctrl+Z | Nothing, without a message. As on `main` |
| Apply, then weight 650, then Ctrl+Z | The child goes, with its message, though the button said «Deshacer: Weight» |

**(b) as built is honest for the buttons and the palette in every state I reached**: G0, G1, child applied, taken back, redone, weight changed, enlarged view, after the help sheet, and closed again (the shortcut comes back). The last two rows of the table are what (b) costs, and the owner should see the last one before choosing.

Two places still speak of the shortcut:

- **Note 3.** The help sheet, opened inside the Criadero, says «Deshacer / rehacer» with Ctrl+Z. It is the general list and the same on `main`; the status bar says the Criadero's own «⌫ o CtrlZ atrás».
- **Note 4.** After an arrow in the weight field, the focus is still there and Ctrl+Z undoes the weight, not a generation. The button is right; the status bar is not, for that moment.

**Should 2, not for these PRs (same on `main`).** In the Criadero of Variaciones, «La fuente cambió después de aplicar «…»: deshazlo con ⌘Z.» is false: Ctrl+Z there does nothing or goes back a generation. The piece's text says «en el lienzo» and is right. The same message appears if the child was taken back with Ctrl+Z and one then presses «Deshacer» in the applied message, which stays on screen: nothing had changed after applying. With L4u it now stands next to «Se deshizo: …», so it shows more. Suggested text: «La tipografía cambió después de aplicar «{action}»: usa el botón Deshacer de arriba.», and remove the applied message once its child is taken back.

## 4. «aplicada a la pieza» in Variaciones

It is on `main` too (ran), in `applyCriadero` of `apps/web/src/lib/criadero.ts`, one text for both kinds. L4u does not cause it. The text is already decided in the copy audit: `breeding.applied.toast`, row `web:lib/criadero.ts:45039690`, «{action}» se aplicó a la tipografía / a la pieza. Nothing for the owner to decide and nothing for these PRs.

## 5. Mutations

33 on `bb9bb39` against `history.test.ts`: 29 caught, 4 survive. The two survivors of the last pass ("Completar" and the limit of 100) are now caught, and so is a limit of 99.

| Survivor | Worth a test? |
|---|---|
| **Should 3.** The window hears the browser's undo after the field instead of before (`addEventListener` without `true`) | Yes. By reading, the third fix rests on that order, and today only a comment holds it. The test's window has no phases: assert the third argument |
| The palette's redo shows the shortcut in the Criadero | Yes, one line; undo is covered |
| Only arrows end a visit, not Page, Home or End | Optional |
| `bred` missing from the palette's dependencies | No: it cannot change while the palette is open |

`history.test.ts` passes on both heads (6 and 47). Type check of `apps/web` clean on both.

## 6. What the PR descriptions must tell the owner

- **L4a:** typing in «Texto» of a piece and undoing it there no longer leaves an empty «Texto» step.
- **L4u:** taking back an applied child with Ctrl+Z now says so. Without a message: going back or forward a generation, and Ctrl+Z after redoing a child with the button, which does nothing (as on `main`). The designer's list lacks this last one.
- **L4b:** while something is typed, Ctrl+Z is the browser's, and one visit to a field is one step however the caret moved. The undo of a view value gives no message. In the Criadero the buttons and the palette no longer show the shortcut.
- **L4b, for the choice (a)/(b):** the example with the weight and the applied child, above.
- **L4b, known limits:** an agent's save drops the steps of the view (and should 1, if it is not fixed first); holding Ctrl+Z in the sample text goes on into the typeface (note 1).

## Not run

The whole suite; Firefox, Safari, macOS; a real input method; a real switch to another window (only the field's loss of focus); drag and drop from outside the field; this round's own check of the audit scripts; the builder's 1920 px walk and screenshots were not looked at.

# Attack on L4c's design

**Verdict: build it after these changes. The structure is right; no redesign.** Tracks plus one clock is the simplest shape that gives one order. Two rules at its edges rest on timing or on a wrong assumption (must 1 and 2), and the proof offered for L4c1 does not prove it (must 3).

"Ran" means on `b6e0f9f`, in Chromium or with its tests, or in a model of my own where the code does not exist. "Read" means only read.

## Must

**1. "In view" cannot be "the Criadero is mounted".** `App.tsx` draws the mode through `useDeferredValue`: the old screen stays up while the new one is prepared.

- Ran: after leaving Variaciones the Criadero was still on screen for 116 ms (Tester), 206 ms (Glifos, 24 tasks of the browser) and 50 ms (Composición), on a quiet machine.
- In that time the design has the breeding track in view next to the piece's. A Ctrl+Z in Composición could take back a generation of the typeface.
- **Change:** `inView` needs both: the screen is mounted, and the stores say it is its mode, with no proposal over it. The same goes for the pen and Glifo. Test: change the mode in the store while the Criadero is still mounted, then ask `nextStep`.

**2. `n: Infinity` for what is in hand keeps a fault of today.** Ran: Altura de x changed, then Tamaño 60, then a gesture that changes nothing. The button names «Tamaño»; undo takes back Altura de x, and it would be saved.

- Cause: undo ends the gesture, which leaves no step, and then goes on to the typeface's previous one without looking at the clock. A gesture refused at its end goes the same way (read).
- With `Infinity` the typeface is still chosen first, so the wrong step still goes.
- **Change:** `step` first ends the gesture, then chooses by the clock. If ending it left a step, that one is the newest and goes. If it was refused, the press ends there. `Infinity` is then needed only by the pen, and two parts can never tie.

**3. "The existing tests pass unchanged; that is the proof of no change on screen" is not true.** Ran: 16 faults put by hand into the lines L4c1 rewrites, against 13 test files. **12 pass unnoticed.** Nine of them, put in together, also pass the other 8 test files of `apps/web`; the other three were not run there.

| Not noticed today | |
|---|---|
| Undo of the typeface leaves it marked as saved, so the undo is never saved | the worst |
| Someone else's save leaves no step; or keeps the redo | |
| An edit keeps the redo: typeface; piece | |
| A recovered copy, and «Volver a lo guardado», keep the redo | |
| The limit of 300 of the typeface | |
| The revision's message for an undo and for a redo («Deshacer: …», «Rehacer: …») | agents read it in the history |
| «Deshacer» in the message of an agent's save does nothing | |
| The name on the button in Composición | |

Noticed: the piece's limit of 200, the gesture ended by undo and by redo, and undo behind the «Componer con…» form.

**Change:** L4c1's first commit is these 12 tests, passing on today's code. The refactor comes after.

## Should

**1. Eight sessions are too few for "one order".** Model: 20,000 random walks of 14 actions, then undo to the beginning, comparing the screen at each step.

| Sessions kept | Walks where undo did not give back what was on screen |
|---|---|
| 8, as designed | 673 |
| 1,000 | 0 |
| 2 | 19,309 |

The document always comes back. What is lost, without a word, is the generations of a session pushed out: apply nine children in a row and undo them all. Change: a session is kept while a step of its document can still lead to it, and only the others count towards the eight.

**2. The redo of a child survives a new litter.** Apply a child, Ctrl+Z, breed another generation, Ctrl+Z, Ctrl+Shift+Z twice: the second one applies the child again and changes the typeface. The button names it and a message says it, so it is honest. It is not "as in any editor", as the design says.

- Two independent parts was the argument for ending the redo by part. These two are not independent: a child comes out of a generation.
- My model agrees with the designer's about the list with redo ended by part: 20,000 walks of 40 moves, no difference. The same walks show what that rule means: in 19,611 a new step left an older redo of another part alive. That is good for the view and doubtful here.
- Change: a new breeding step also ends the redo of its document when the next redo there is an applied child. The view goes on ending nothing.

**3. "The compiler asks for it" holds halfway.** Ran, with the sketch's types:

| Case | Compiles? |
|---|---|
| The name is in the union and the entry is missing | No, as promised |
| A new store has a `Track`, uses `did`, and nobody adds its name to the union | **Yes**: steps that no key can reach |
| A step written by hand with `n: 0` | **Yes** |
| An entry whose `next` always answers nothing | **Yes** |

Change: a track is made with `track(part)`, where `part` is a key of `PARTS`, and `Stamp` is a type only `steps.ts` can make. Say in the design that the third is held by a test.

**4. The pen has no answer for redo.** Ran: three points drawn, Ctrl+Shift+Z. The typeface is redone under the unfinished path (Altura de x 577 came back; the path stayed). The button after that undoes the typeface with the path still in hand, which the design does cover. Change: a point taken off can be redone, and while a path is in hand no other part answers either way.

**5. Several ⌫ should be one step.** Going G3, G2, G1, G0 to look leaves three steps, and going back to G3 a fourth, though nothing changed. Let a run of moves between generations be one step from where it began, and none if it ends there, as a visit to a field already is. It makes the two keys easier to learn: after ⌫⌫⌫, one Ctrl+Z returns to where one was working.

**6. Where question 1 is built.** L4c1 says no change on screen and existing tests unchanged; the view steps that stay change both. It belongs to L4c2, with `began` going there too.

- The rewrite of the three assertions is not a loosening if the new ones say what happens: the weight, then the child, then the older edit.
- They must also cover redo: after undoing a weight and editing the typeface, «Rehacer» still offers the weight. Today it does not.
- A view step holds the whole set of axes. If an agent's save changes the axes, going back must keep only the ones that exist (read; nothing in the dashboard changes axes).

**7. Texts.** The new names go against decisions already made in the copy audit:

| Design | Problem | Suggested |
|---|---|---|
| Nueva camada: G2 / New set: G2; the same for «Ir a G1», «Nueva tirada: G1» | `breeding.edit.step` already writes the generation in full inside step names, because G, # and × leave them | Nueva camada: generación 2 / New set: generation 2 |
| Último punto / Last point | The glossary says «nodo» in Spanish and forbids «punto» for it | Último nodo / Last point |
| Fijar: Color / Keep fixed: Color | That group is decided as Grosor y contraste / Thickness & contrast | Use the label from the catalog, never a written word |
| «Nueva tirada», «Variación» | Decided as «Otra camada al azar» and «Cuánto cambian». Right on the day, two names to change later | One key for the button and the step |

- The design says the new names are read in «Se deshizo: …», and also that a part seen in place is not told. Say which. I recommend not told, as the view.
- `breeding.breed.hint` with «Deshacer» is true, and dropping the question is right.
- The bar «⌫ atrás · CtrlZ deshacer» is true in every state and written as the other bars write it.
- «…o ⌘Z, la devuelve con esta camada» on «Aplicar» is not "now true everywhere": after a weight, Ctrl+Z gives back the weight first. It also writes ⌘ on every keyboard. Drop the key and leave «Deshacer».
- The two messages removed: right.

**8. Take the agent's message out of L4c2.** Ran: an agent saves, I change Altura de x to 555, I press «Deshacer» in the message «agente actualizó el proyecto»: my change goes and the agent's stays. It is on `main`, needs no text and no answer from the owner, and `lib/lettering.ts` already has the right check. A small pull request of its own, first.

## Note

**Whole states and L0f: the design is right.** Traced in Chromium. My edit saved (revision 2), an agent saves (3), then:

| Key | Said | Saved |
|---|---|---|
| Ctrl+Z | «Se deshizo: Cambio remoto (agente).» | On 3, gives 4: without the agent's change |
| Ctrl+Z | «Se deshizo: Altura de x → 541…» | On 4, gives 5 |
| Redo twice | Both named | Gives 6: the agent's change is back |

- Not L0f's fault: there, work made on one document falls on another without anyone knowing. Here one passes through a step with the agent's name, the save is made on the revision the lab has now, and the revision taken back stays in the history. After L0f the mark is that of the lab's current document, so it is accepted for the right reason.
- If the agent saves again while the undo is still unsaved, the conflict notice appears and nothing is written over (ran).
- An accepted proposal and a restored revision arrive the same way (read). Another typeface and back empties the document's steps (read).
- The price: one cannot take back one's own older edit and keep the agent's newer one. As today.

**The React effect runs in time.** Ran in development, with StrictMode: after an edit, an undo and a remote replacement made outside React, the session had followed the document before the next task of the browser, four times out of four. The drawing took 145 to 300 ms and the keys wait for it. Only two events in one task can get in between, which real keys do not do.

- The guard is still right to have. By construction it must compare the document itself (the object `Kind` was made from) with the one on the table, not a revision or a flag.
- I found no state where it would wait for ever: both kinds are rebuilt whenever the document object changes, also after a save.

**A litter bred again is the same.** Ran: three breedings of two generations each, one after breeding other litters first, in three typeface libraries (sans, deco, fractura) and two kinds of piece (liquid, organic). Same children and genomes each time. Two generations took 2.3 to 4.4 s for a typeface here. Meanwhile ↵ and «Aplicar» do nothing, as today, and Ctrl+Z works, since a step holds no litter.

- One exception, read: if a worker fails, its litter is the parent alone with the reason. Bred again it may come out whole.

**Order.** With sessions kept (should 1), undo to the beginning gave back every earlier screen in 20,000 walks, and redo to the end gave the last one, also with the Criadero opened and closed. Two steps cannot share a clock value: one counter in one module. The removal of a step by the «Deshacer» of a message broke no undo; the redo differs in 3,434 walks, and in the one I read it is should 2: the child taken back stays to be redone.

**Limits.** 60 generations with 100 steps are some 50 kB of references (worked out, not measured), and nothing holds a litter. At the hundredth change the oldest goes: after a hundred undos, the next takes an edit of the typeface older than the generations lost, with its name.

**Agents.** Adding nothing is right. An agent's save during breeding leaves the session aside, and undoing it brings the session back. What agents do read is the message of the revision, «Deshacer: …», which must 3 asks to be tested.

**Way back.** L4c2 first, then L4c1, is right, and nothing is on disk. L4c2 holds three changes that could be reverted apart: the Criadero, the pen, the messages. Three pull requests, or at least three commits that can each be reverted.

## Only the owner can decide

1. Values of the view stay in the order after the typeface changes. I recommend yes; it replaces a sentence already approved.
2. Going back a generation can be undone. I recommend yes, with a run of moves as one step (should 5).
3. After taking back a child and breeding again, whether redo may still apply that child. I recommend no (should 2).
4. The texts, with the corrections of should 7.

## Not run

L4c itself, which does not exist; the designer's own model, which I did not find among the working files (rebuilt from its description); a real worker failure; a production build; a slow or busy machine; Firefox, Safari, macOS; L0f; a proposal accepted, a revision restored and a change of typeface between steps; the whole suite.


# Review of round 6 and the toast fix (85a24e4, 15015b7)

**Verdict.** The additions are right: I found no fault in their behaviour. But `main` moved while this was reviewed (`3ff915d`, pull request 40, the trash), and **none of the three heads merges with it any more**.

| Pull request | Verdict |
| --- | --- |
| L4a `bc11023` | after this change: merge `main` and solve the conflict (must 1) |
| L4u `85a24e4` | its own change is ready as is; it needs the merged L4a below it |
| L4b `15015b7` | its own change is ready as is; the same, plus one test I recommend (should 1) |

## Must

1. **Merge `main` (`3ff915d`) into L4a, then up the stack.** Ran: a trial merge of each head conflicts in `apps/web/src/modes/Lettering.tsx` and in four generated files of the copy audit. In `Lettering.tsx` I saw two conflicting places, the import list and the helpers at the top: `main` brings `renderKey` and drops `keyOf`; L4a drops `clean`. Keep `renderKey` and what L4a imports, and neither `keyOf` nor `clean`. `lib/lettering.ts` and `lib/safety.test.ts` merge by themselves, which is not a proof that they agree: `main` changed 181 lines of the first. After it: type check, the guard for fields, `LetteringText`, `lettering`, `safety` and `Lettering` tests, the copy audit generated again, and a short browser run of a piece's text, also in a piece whose typeface is missing (new on `main`). The figures in the three texts that say "exactly `main`'s" are of the older `main`.

## Should

1. **L4b: nothing tests that ordinary typing does not open the visit before.** Ran: with `undone` answering every `beforeinput` instead of only `historyUndo`, all 58 tests pass, yet two visits to a field become one step. The code is right today. Test in `patch-L4b-round6-test.diff` (kept outside the repository; it applies to `15015b7`): passes on the branch, fails with that mutation.

## 1. Round 6

**The path is closed.** Ran in Chromium at `15015b7`: type in the sample text, the typeface changes under the visit, undo in the field, Tab, Ctrl+Z. The text did not come back, and Ctrl+Z took the outside change and said so, in each way in:

| Way in | Result |
| --- | --- |
| an agent's save; also in «Tamaño valor» and «Valor wght» | closed |
| two saves in one visit | closed |
| another tab's save | closed |
| a revision restored from outside | closed |
| a proposal accepted from outside | closed |
| a proposal accepted on screen | the click leaves the field, so the visit is over; Ctrl+Z takes back «Aceptar: …» |
| a conflict, «Usar la del servidor» | the same; Ctrl+Z goes back to the designer's copy |
| a conflict, «Mantener la mía» | the typeface does not change, so the steps stay and go back in order |

Typing on after the save leaves one step, from where the visit began.

**Remembering the start opened nothing I could find.**

- Mode changed in mid visit after a save: nothing remembered (ran). Another typeface, section, master, or the weight moved by the lab: forgotten (tests; each mutation is caught).
- A field removed in mid visit: Chromium sends `focusout` and the visit ends (ran, by removing the element). Where a browser sends none, the next `focusout`, or the next pointer or arrow let go outside a typed field, ends it; the start is only read by a value of the same name (read).
- A composition with a save in the middle, then undo: closed (ran, composition sent by script).
- Text dragged within the field, save, undo: closed (ran).
- The browser's undo as an editing command, which is how I stand in for the Edit menu: `beforeinput` comes with `historyUndo`, and it behaves as the keys (ran; the menu itself was not clicked).
- `document.execCommand('undo')` sends `input` and no `beforeinput`: undoing into the visit before then leaves a second step. Only a script does that, and the lab has none. Not a finding.
- Autofill, Firefox and Safari: not run. By reading, an undo that came without `beforeinput` would only leave one step too many, as above; it cannot touch the document.

**Mutations.** 23 on `view.ts` and `history.ts`; 18 caught, 5 survive:

| Survivor | Judgement |
| --- | --- |
| any `beforeinput` opens the visit again | a real gap: should 1 |
| the listener is not removed | not tested; no effect seen by reading, since hearing it twice gives the same result |
| `beforeinput` heard in the capture phase | the same result: that is the point of the change |
| the remembered start read before the last step | the same value in both |
| an older start kept over a newer step | needs two values changed in one visit; I found no way to do that |

## 2. The toast fix

Right. The readers of the list are the message area, which draws it, and `undoable` in `lib/drawing.ts`, which only asks whether its message is still there. No effect, focus return or animation depends on a new list (read). The new tests assert the right thing: the same list and no reader called for an id that is not there, and only the given one gone. Three mutations, three caught.

## 3. The merge `15015b7`

Nothing dropped: 342 tests in L4b's parent plus the 2 new ones make 344. L4u's change is there line for line. The only title missing, `a field with a rule is a DraftField`, was renamed by L4b. Option (b) is absent: no `hint.criadero` or `useBreeding`, and the tooltip texts are as on `main`.

## 4. Browser at `15015b7`

At 1280 x 800 and 1920 x 1080, on throwaway copies. 1280: delete to the last letter in a piece's text, «Tamaño valor», «Valor wght» and «Altura de x valor»; notices in a piece; outside save in three fields; the browser's undo in the axis value (400, 700, back to 400, no step left); both conflicts. 1920: the sample text, «Tamaño valor», «Valor wght» and «Nota del glifo» emptied; notices by key and button; the ways in above. The console was clean in all runs.

## 5. The three texts

- `pr-L4b.md`, "The sixth round": "`main` never had the fault" is misleading. Ran on `main` (`5a5a86d`): in the axis value every key is rewritten (700 becomes 800) and Ctrl+Z in the field does nothing. Say: "on `main` the browser's undo does nothing there, because the field rewrites what is typed".
- `pr-L4b.md`: "17 of 18 … the one left gives the same result" holds for that set; add the gap of should 1, or the test.
- `pr-L4b.md`: "The last merge had no browser run" and "has not been through that review" are no longer so; the same second phrase in `pr-L4u.md`, and there "the fix to the messages had no browser run": the notices were seen at `15015b7`, which holds it.
- All three: the merge of `main` is said to be up to date with `5a5a86d`; it is not after must 1. `LOCAL-CHECKS` and `FINAL-HEAD-AND-CI` are still to be filled in.
- The numbers of new tests (8; 13 and 50) and the commit lists agree with the branches.

## Not run

The whole suite; the resolved merge with `3ff915d`, which does not exist yet; Firefox, Safari, macOS; a real input method; the Edit menu itself; autofill; a real window switch; the light theme; the Criadero of «Variaciones»; the family fields at this head; a save that fails.

**Added at the end.** While this was written the coordinator's worktrees moved: L4a to `ac2ddcb` (the guard for fields names files with `/`, for Windows) and L4u to `0deade9`, with the merge of that into L4b under way. They do not hold `3ff915d`, so must 1 stands. I have not reviewed or run those new commits.


# Review of L4m, built (9e9cf2c)

**Verdict: merge as is, once the owner says so. No musts.** I found no way to make the button undo anything but its own save. In two cases it is missing or does nothing when it could do better; neither loses work, neither is worse than `main`, and each has a later place.

## Shoulds

1. **After an undo and a redo of the save, the button does not come back** (ran). The save is the last step again, but redo makes a new entry and `wayBack` compares entries. Ctrl+Z still works. It can only be missing, never wrong. Belongs to L4c1, whose steps should keep their identity through undo and redo; a test there. Until then the pull request must not say that the button is there whenever the save is the last step.
2. **A piece's button that does nothing** (ran, with the form opened by script). An agent saves the piece; within the 9 seconds the designer presses «Componer con esta fuente» and then «Deshacer». The piece's undo refuses while that form is up, the message closes, and nothing is undone or said. By reading it is the same on `main`. Belongs to L4c4: the button is not drawn while the store would refuse.
3. **The press from inside a field** (below): L4c4 too.

For the pull request's text: the builder's line «with L4u it should say "Se deshizo…"» is wrong; see 6.

## 1. The button's truth

It comes from the stores: the last entry of `past`, asked when the message is drawn and again when pressed. Nothing from what is mounted, no timer, no age. `Toasts` listens to both `past`.

| Case, Chromium at 1280 | Result |
| --- | --- |
| Two tabs | each tab's button undoes its own message's save; the other tab gets it as a new save, and its older button goes |
| A save with a proposal in preview | the button undoes the save; the preview does not matter |
| A proposal accepted after the save | by the store the button goes; my run met a conflict here (I pressed Accept with the undo not yet saved), so the clean case is read, not run |
| A piece saved with the typeface up, and the reverse | each undoes its own document, out of sight, and it is saved |
| A save during a drag of «Altura de x» | a conflict, as on `main`: no message, no button |
| A drag begun after the save | the button goes when the knob is let go; Ctrl+Z on the drag brings it back |
| A revision restored from outside | it is a save of its own, with its own button; the older button goes and comes back in order |
| The undo cannot be saved (a 500 made in the browser) | the undo stays on screen, not saved, as any edit |
| The bound (300 steps in the typeface, 200 in a piece; not 100) | pushed out of the history and all undone: no button, and `run` changes nothing. Typeface run by script in the page; piece read |
| Reload | message and history both go |
| Another typeface, and back | the message stays, without button |

A knob being dragged, or a piece's text being typed, leaves the button drawn until it is let go. The check on press covers it.

When a second save arrives while the keyboard is on the first button, that button goes and the focus falls to the page. Low; a rule for the focus belongs with L4c4.

## 2. Pressing it while typing in a field

Ran: typed 555 in «Altura de x» and pressed; the same with a letter typed in a piece's text. Leaving the field makes the value a step, the button goes under the pointer, the message stays, nothing is undone.

- **What a designer expects:** the agent's change gone and their own value kept. One line of history cannot give that. Of what it can give, this is the right one: on `main` the same press takes back what they had just typed and leaves the agent's change. Here nothing is lost, and Ctrl+Z twice gets there.
- **It is still a click that says nothing.** They see their value land and the button go, but not why.
- **It is narrow.** Only with something new typed: focus alone, the same number typed again, or the sample text and size do not matter, and the button undoes the save (all ran).
- **L4a does not change it** (read): its fields also send on leaving, and the piece's text is also a change in hand.
- **Not now; L4c4.** Hiding the button while a change is in hand would cover the piece's text but not the numbers, the note or the family, whose typed value no store knows. Half a rule is worse to explain than this one. A message would need a new text, which this change does not have. In L4c4 one answer can cover every field. The pull request should name it under "Known and not fixed".

## 3. Two saves

Ran: only the newest has a button. Pressing it gives the older one its button back, and that one undoes the older save. Ctrl+Z on the newer does the same. With redo between, should 1 applies: no button on the one redone, the right one on the other. Never the wrong save.

## 4. Mutations

16 on the change; 15 caught. The survivor is the name given to the step of what is in hand when the button is pressed (`lastLabel`): not worth a test, since a real press leaves the field first and names it there.

## 5. The audit

Right. The two rows become one, with the same id, decision, `en` and `es`; the note is worded anew. In the inventory (3,588 rows to 3,587) only positions changed otherwise. Ran at this head: `--strict` gives 27 rows, all from the Sagat typeface; `--check` gives 4 without a reason and 0 texts without an explanation; the tree stays clean.

## 6. Merging it under the L4 stack

- **`lib/store.ts`, L4u and L4b:** keep both fields in the type of a message: `latest?: true` from L4u and `can?: () => boolean` in `action` from here. Nothing else in that file conflicts. The conflicts in `modes/Lettering.tsx` and the audit come from #40, not from this; generate the audit files again.
- **`persistence.ts` and `lettering.ts`** merge alone. Check that both keep `action: wayBack(…)`: neither the old closure of the piece nor the bare undo may return. `wayBack` takes L4u's `undo`, which gives back a name.
- **«Se deshizo…» is not told by this button, and should not be.** L4u tells it in `step`, for keys, buttons and palette, not in `undo()`; the button calls `undo()`. That is the approved exception: the message has just named the action. Nothing to add. If it were ever wanted, it belongs in L4u's list of exceptions and `lib/history.ts`, not here.
- With L4b, a weight set after the save is not a step of the typeface: the button stays and undoes the save, and the values of the view lose their steps, as with any change of the typeface (read).

## Not run

The whole suite and the type checks (the builder's log says clean); 1920 and the light theme; the merged stack with L4m in it; a disk that really fails (the 500 was made in the browser); a proposal accepted with nothing pending; the 200 steps of a piece; Firefox, Safari, macOS; a screen reader.


# The merges of main and the Windows fix, as built (1a3afb1, 2e43262, d1eb99c)

**Verdict: all three merge as is, once the owner says so, in order: L4a, L4u, L4b.** No musts. All three merge cleanly with `main` at `f1066fe`, and CI is green at these heads on Ubuntu and Windows.

## 1. The merge of `3ff915d` (`c03a38a`)

Right in text and in meaning. Outside the generated files only `Lettering.tsx` differs from what git merges alone, and only in the two places expected: `renderKey` in, `keyOf` and `clean` out.

- `lib/lettering.ts`: the two sides do not touch the same thing. L4a changes gestures, saving and the field's seat; `main` changes how typefaces are read and what is drawn (read). The render key leaves out the revision, so the revision L4a writes into the piece on saving does not draw it again.
- The case not run before, a **missing caption typeface**, ran in Chromium at `d1eb99c`, 1280 dark, on «naswa» of Espina, whose caption uses `demo`. The typeface was deleted while the word was half typed: the focus and the text stayed, and the stage said why it cannot draw. Typing, leaving, undo, redo and editing «Línea 1» worked, with one save for each. The word emptied there showed its note, without covering the stage's. Restored in the middle of a word: it was drawn again without reload, the word went on, and the server got it. Console clean.

## 2. The later merges

- For each of the nine merges I compared the commit with git's own merge of its parents. Apart from the two conflicts known (`Lettering.tsx`, the title in `raw-fields.test.ts`) only generated files differ. No source hunk is lost.
- Tests counted by file and title: none lost, none off. 1,072, 1,080 and 1,117 at the three heads (lines that declare a test).
- `extract.ts --strict` and `reconcile.ts --check` pass at the three heads, with 0 rows without a decision and 0 without a reason, and running both tools leaves the tree clean.

## 3. Windows (`994c2ca`, `6a3db8f`)

The guard asserts what it did: the same rule, the same files skipped (the tests and `DraftField.tsx`), every name written with `/`. L4b keeps its larger title and its empty list of exceptions. With `named` as the identity, the new test fails (ran). In the stack's own changes nothing else walks files or compares paths. The builder's list of the older walks was not checked again; CI on Windows passes.

## 4. The test (`aec8f68`)

As given, line for line.

## 5. The READMEs (`b68290b`)

The figures I counted again are right at that commit: literals, rows, decisions, ids, audiences, saved rows and the walk. One is already old at L4a's own head: 31,262 literals became 31,442 with `1a3afb1`, which brought `main`'s new test. L4u and L4b stay as known. For the change that will write them by tool; not a reason to wait.

## For whoever merges next

L4m conflicts with L4u and L4b in the type of a message in `lib/store.ts` and in four generated audit files, as said in its review. Whichever goes second solves it. Its branch has moved to `3c7ba15`, which I have not read.

## Not run

The whole suite (CI ran it); the type checks; `identity.ts`; 1920 and the light theme; the browser at the heads of L4a and L4u; Firefox, Safari, macOS. Of the READMEs, the counts by area and of messages were not checked.


# The two fixes for the review bot (fe4d34f, 74ba4ed, 3d27cf0)

**Verdict: all three merge as is, once the owner says so and CI is green at these heads** (it was still running). No musts.

## 1. The renamed piece

- **It is the whole of the fault.** What tells "nothing was changed" is that the piece and the start of the gesture are one object. The rename made two of it; now it makes one for each original, in the piece, the gesture and the steps, in a single write.
- **The test is right.** It goes through the save, a 409, the rename and the real field. With the fix taken out it fails with one step too many and something left to save, which is the fault (ran).
- **Browser, at `3d27cf0`, 1280 dark.** The first save was held in the browser, the name was taken from outside through the API, and the save was then let go to the real server, which answered 409.

| Case | What happened |
| --- | --- |
| field emptied while the save waits, then left | «Ya había otra pieza llamada «vacia»: la tuya ahora se llama «vacia-2».»; the field stayed empty with the focus; on leaving, «nasqa» was back; no step, undo off, saved once, Ctrl+Z did nothing |
| the same, then «sol» typed before leaving | one step, «Texto», saved; Ctrl+Z gave back «nasqa», said so and saved it |
| no field held | renamed and saved, no step, as before |

In each the other piece kept its text on the server. The console had the 409, which is expected, and one image that was not found while the preview redrew, already listed as harmless in the text of L4a.

- **`done()`: leave it.** It is not the same fault. There, a change that did not exist became a step. Here every step is real; only its object is not the one kept as saved. For it to matter, a change must end while a save is on its way, a second gesture must be open when the answer comes, and both must be undone before the next save. Then the same content is sent once more: one revision too many, nothing lost, nothing on screen. `main` has it already (read, not run). It fits L4c1, which gives steps an identity.

## 2. The guard

- It asserts what it did: same rule, same list, same files. On every file it reads, at the three heads and on `main`, the old reader and the new one give the same attributes, and none throws (ran: 34, 34, 28 and 37 fields).
- One file of the repository cannot be read, `modes/Lettering.test.tsx`, line 61. The guard skips tests, so it does not matter today.
- `4837e42`: only the wrong quote in the first message. Its other three are right.
- The sentence of the pull request is right but short. Two pairs can also hide a rule: a field with an `onBlur` between two such quotes was read as good (ran). An escaped quote in a string does the same. Proposed: "a quote or bracket inside a regular expression or a comment, or an escaped quote in a string: where they happen to pair, it reads on without a word and can miss a rule; where they do not, it fails and says where."

## 3. The merges up

Nothing lost. Outside the generated files both are what git merges alone, and what each brings is line for line the change of L4a. L4b's larger guard has the fix; its tests and those of the text field pass at the three heads, 34 each. Both audit checks pass, and the tools leave the tree clean. `3d27cf0` merges cleanly with `main` at `f1066fe`.

## Not run

The whole suite, the type checks, `identity.ts`; CI, not finished; the browser at the heads of L4a and L4u; two real tabs (the name was taken through the API); a save that times out during the rename; Firefox, Safari, macOS.
