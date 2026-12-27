# Findings against design L1 (L1a, L1b)

Method: L1a and L1b were applied to the worktree (`L1-A.patch`, then `L1-B.patch`, the author's prototype). Breaks X1 to X11 are tests in `break-L1.test.ts` (output kept outside the repository) (goes in `apps/web/src/lib/`). Browser runs are `break-L1-browser.cjs` and `break-L1-browser2.cjs`: Chromium, real server, throwaway projects. The worktree is clean again and all processes are stopped.

## Blockers

### 1. The new undo step is wiped by the next save from the other side (L1a, B008 and B009)
- `adoptSaved` (`lettering.ts:194`) still sets `past: []`. The design leaves it out as B025. But a conflict means someone else is saving this piece, and after «Usar la del servidor» the piece is clean, so their next save is adopted at once.
- Browser, two writers: after the choice, «Deshacer: Usar versión del servidor (rev 18)» is there. The other side saves once more: text `suya2`, no undo button, no `pieza/` copy, Ctrl+Z does nothing. The designer's text is nowhere. X1 gives the same: 0 undo steps.
- The same happens after accepting, and pressing Accept and getting the 409 also empties undo (`catchUpLettering`, then `adoptSaved`).
- New texts promise the opposite: «se puede deshacer hasta que recargues».
- **Change:** `adoptSaved` goes through `replacePiece` with a label, as `applyRemote` does for a typeface (`persistence.ts:353`, «Cambio remoto (…)», with its toast). That part of B025 belongs in L1a. Add X1 as a test. The label and toast need rows, and the designer's approval if new.

### 2. Undo after «Usar la del servidor», then reload: work lost with no question (L1b on L1a)
- `replacePiece` drops the browser copy but leaves `copied` pointing at that same object. Undo puts the object back, so `guardPiece` computes `copied !== comp` as false: it does not ask and does not copy.
- Browser, server stopped, reload right after Ctrl+Z: `asked []`, `copies []`; when the server is back the piece is `suya3` and nothing is offered. After waiting 1 s the copy exists and is offered, so the hole is the 400 ms before the copy timer. X2 gives the same.
- With the server up, the save sent on leaving did land in my run; that is luck of timing, not a guarantee.
- The same hole exists after any save that drops the copy, if undo returns to the last object copied (reasoned, not run).
- **Change:** set `copied = null` wherever this window's copy is dropped (one function does both). Add X2 as a test.

## Major

### 3. Accepting a proposal for a piece that is not open replaces a save nobody has looked at
- `acceptLetteringProposal` opens the other piece and at once sends the revision it has just fetched, so the server check can never refuse. X3: proposal on rev 3, list says 3, server has 9; it sends `accept over 9` and replaces it.
- With a stale list (no event stream, as through a tunnel) the note is absent too. This contradicts the L1a goal ("a save nobody has looked at is never replaced") and row 3 of its table.
- What was replaced is in undo and in the history, so it is a broken promise more than an outright loss.
- **Change:** if the piece was not open and its fetched `rev` is not `baseRev`, open it with the proposal in preview (note visible) and stop; the next click accepts.

### 4. Opening another piece while an accept is on its way mixes two pieces in one undo stack
- `open` is worked out before the request, and `leavePiece` lets a clean piece go meanwhile. The answer then runs `replacePiece` over whatever is open. X4: `logo` is open, with `past` = `otra:B`, `otra:B editada`. Undo puts piece `otra` on screen with the revision of `logo`. The unsaved edit to `otra` was cleared from `dirty` and had no copy.
- Today's code also jumps back to the accepted piece and drops that edit; the mixed undo is new.
- **Change:** when the answer arrives, replace only if the open piece is still `prop.name`; otherwise only toast and refresh the lists.

### 5. Read-only: the second visit to a piece overwrites the copy of the first
- One key per window and piece. Edit, leave, return (offer shown), ignore it and edit again: 400 ms later the first work is overwritten. X5: `kept [ "segunda" ]`. L1b's goal names read-only mode.
- **Change:** when a piece is opened and this window has its own copy, open the copy; or give each visit its own key.

### 6. Recovering puts old work over newer saved work without saying so
- X8: a copy made on rev 1, server at rev 40. The toast is the same as for a fresh copy; «Recuperar» saves the old piece as rev 41, with no conflict.
- It can be undone, but only until a reload, another piece is opened, or finding 1. The history holds rev 40, but the dashboard has no call to read a piece's history (none in `apps/web/src`). "Both sides survive" is true only on disk.
- **Change:** if the copy's `rev` is older than the saved one, do not autosave: show the existing conflict strip with the copy as "mine", or say in the toast that the saved piece is newer.

### 7. Copies pile up, and the offer is both too short and endless
- Only the newest copy of each piece is offered; recovering it leaves the older one to be offered next time, over newer work (X8 leaves `muerta0`). Nothing limits or expires them (typefaces: 20 snapshots) and there is no discard.
- The toast lasts 9 s (`store.ts:307`). A typeface's work stays in the Tester's list; a piece has no such place. With a single piece the only way back to the offer is a reload, since re-choosing the same option fires no change.
- **Change:** answer open question 2 now. Smallest option: recovering or discarding drops every older copy of that piece, and the offer stays until answered. A «Descartar» button is a new text to approve.

### 8. "After the server comes back, nothing sends the pending edits" is not fixed in the common case
- L1b resends from `loadLettering`, which runs when `server` changes or the mode is entered. If only a piece was edited, `server` never leaves `online`.
- Browser: server stopped, piece edited, server back for 15 s: status still «No se pudo guardar tras 4 intentos», server text unchanged, no offline banner. X6: 0 saves.
- **Change:** call `resave()` in `catchUpLettering`, which the reopened event stream already runs. Add X6 as a test.

### 9. The defect left out belongs in L1
- X7: 409 and the piece cannot be read gives `conflict: null, error: null`. The typeface shows «Conflicto de revisión» in the same case (`persistence.ts:230`), so the piece is not "as safe as a typeface".
- L1b widens it: `guardPiece` calls `saveLettering`, which ignores an open conflict. X10: conflict on screen, leaving is attempted, the read fails, and the strip vanishes with no error.
- With L1a alone there is no copy either.
- **Change:** in L1a, set `error` when `remote` is null. In `guardPiece` use `resave()`, which respects `conflict`.

### 10. «hasta que recargues» is not true even without finding 1
- `openComposition` sets `past: []`, so opening another piece also ends undo.
- The audit already has the right wording (`decisions/web.json:6282`): «Se puede deshacer hasta que recargues o abras otra cosa.» Use it in both texts.

### 11. Much of the change has no test
Each of these edits to `lettering.ts` leaves all 53 tests of `lettering.test.ts` and `safety.test.ts` green:
- remove `accepting` from `saveLettering`; remove the second-click guard; remove `resave()` from the `finally`; remove the project check after accept;
- break `outdated` for the open piece (so the note never shows there);
- never set `uncopied` (so «Guardado en este navegador» shows with a full disk);
- do not drop the copy in `replacePiece`.

**Change:** at least a test for `outdated`, one for `uncopied`, one for an edit during a refused accept, and those of findings 1 to 5.

## Minor

12. **The leave warning is not the typeface's rule.** `leaving` skips read-only (`!s.readOnly`, `persistence.ts:422`); `guardPiece` does not, and it also counts a gesture in course. Stricter is defensible, but "asks in the same cases as for a typeface" is wrong. Say so to the designer.
13. **Read-only with no browser store traps the designer.** `leavePiece` returns false, even after undoing back to the saved piece (X9, because undo always sets `dirty`). Today they can leave. The typeface offers «Descargar copia» in that case; the piece offers nothing.
14. **Typeface trashed from another window within 400 ms of an edit:** the piece closes, no copy, and only the typeface is mentioned (X11). The design says "its copy stays"; not in that window. The loss exists today. `syncProjects` could call `backUpPiece` before `forget`.
15. **The empty form says «se guarda en este navegador» always,** also when the browser cannot store (`uncopied`).
16. **A copy that no longer parses is kept and never mentioned.** Log it at least.
17. **If the reply to an accept is lost,** undo is empty and the old piece is only in the history, which the dashboard cannot show. The design admits it; the texts do not.
18. **Prototype patches.** `L1-all.patch` and `L1-tests.patch` (output kept outside the repository) are older than the design (two tests missing). Build from the document, or from `L1-A.patch` then `L1-B.patch`.

## Texts for the designer to approve

The plan says "the final wording never changes in Part 1"; its exception rests on the notes of the rows. The design counts three new wordings. The real list is longer.

New on screen now (Spanish):

| Text | Forced? |
| --- | --- |
| «La pieza cambió desde la última vez que la viste, así que la propuesta no se aceptó. Mira cómo está ahora y acéptala otra vez si todavía te sirve.» | a message is forced; the wording is free |
| ««{piece}» tiene cambios que no llegaron a guardarse ({hour}). Hay una copia en este navegador.» with «Recuperar» | the same; see finding 6 |
| «Recuperar lo que no se guardó» (undo label) | a label is forced; the wording is free |
| «Al aceptar se reemplaza la pieza entera, también lo que cambiaste después de esta propuesta.» + «No se puede deshacer.» becomes «Se puede deshacer hasta que recargues.» | the end is forced; the new end is inexact (finding 10) |
| Empty form: «Sin servidor: la composición se renderiza aquí pero no se guarda.» becomes «… y se guarda en este navegador.» | forced |
| Status of a piece: «Sin servidor: no se guarda» becomes «Guardado en este navegador»; «Solo lectura» becomes «Solo lectura · cambios sólo en este navegador» | forced; wordings already in use for a typeface |

FINAL wordings changed (Spanish; the English changes likewise):

| `id` | Old | New | Forced? |
| --- | --- | --- | --- |
| `lettering.conflict.message` | «Si usas esa, pierdes tus cambios sin guardar y no se puede deshacer.» | «Si usas esa, descartas tus cambios sin guardar; se puede deshacer hasta que recargues.» | the end, yes; «pierdes» to «descartas» is a preference |
| `lettering.proposal.accepted.toast` | «Propuesta aceptada. Reemplazó la pieza entera, también los cambios que no habías guardado. No se puede deshacer.» | «Propuesta aceptada.» | forced; its note orders it |
| `lettering.proposal.accept.hint` | «… No se puede deshacer.» | «… Se puede deshacer hasta que recargues.» | forced |
| `app.offline.message` | «Los cambios de la tipografía se guardan en este navegador; los de una pieza, no: no la cierres.» | «Tus cambios se guardan en este navegador.» | forced; its note orders it |
| `app.readOnly.changes.toast` | «Solo lectura: los cambios de la tipografía se quedan en este navegador. Los de una pieza se pierden al salir de ella.» | «Solo lectura: tus cambios se quedan en este navegador.» | forced, once finding 5 is fixed |
| `lettering.save.failed.error`, `lettering.save.retrying.error` | «Tus cambios solo están en esta ventana: no la cierres ni la recargues.» | adds `{copied}`: «Hay una copia en este navegador.» or the old sentence | forced |
| `lettering.new.offline.notice` | «Puedes trabajar en la pieza aquí, pero no se guarda, ni siquiera en este navegador: si cierras o recargas la página, la pierdes.» | «Puedes trabajar en la pieza aquí: se guarda en este navegador.» | forced; see finding 15 |

A judgement also changes: the notes of `proposals.accept.action` ask for the warning "in view" beside Accept. The design shows it only when the piece has changed. That is a preference, not forced.

## Checked and sound

- All 12 tests fail on `main` for the reasons given; with the prototype 205 tests of `apps/web/src/lib` and the lettering server pass, `tsc -b` ends clean and `--strict` gives 3516 rows, 0 without one, 0 orphans.
- No existing test is loosened. The existing accept test (`lettering.test.ts:212`, body `{}`) still passes.
- Only the route calls `resolve(…, 'accepted')`. MCP, the in-app agent and `auto` mode (which uses `update`) are not affected, and no agent gains a way to accept.
- Proposals saved by today's code hold `baseRev`. After a revert, the old route ignores `rev`.
- If the save before accepting fails or conflicts, nothing is accepted. The buttons are disabled in read-only.
- After taking the server's piece, undo and save use the server's revision: a newer one gives a conflict, not an overwrite.
- Browser: the strip and «Usar la del servidor» with the keyboard; the 409 toast, with the newer piece shown and the proposal still open; a second live window is not offered the first one's work.
- There is no route to rename or delete a piece, so that attack does not apply.
- The kind (both visible) and the order L1a, L1b are right. The dependency on L3 (`pieza/<id>/` on erase) is stated.

## Not checked

The whole `bun run test`; `identity.ts`; a separate `tsc -p apps/web` result; dragging performance; a real full disk or a private window (only a failing `disk.put`); a browser without `navigator.locks`; a screen reader; `FONTLAB_READONLY=1` in a browser (only in tests); Windows.
