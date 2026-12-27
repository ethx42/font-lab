# Findings: breaking the design of L3 (B011, B012, B015, B026)

Tried in a clean worktree of `main` at `8f507c2`, with `l3a.patch` and `l3b.patch` applied, a throwaway lab and headless Chromium.
Scripts (unit and browser): (output kept outside the repository).
"Today" means the same script run on `main`, with only `remove` exported and the erase loop moved out.

## Blocker

### 1. Work done while the dashboard asks where a typeface went is thrown away, or left unsaved
Section: L3b, "The change", `remove` in `Trash.tsx`.

`remove` calls `forget(id)` before the DELETE and fixes `here` before it. The design now waits up to about 8 s (`retrying`), or 15 s more per list, between the lost reply and `keep(id)` / `openAnother(id)`. The design expects the dialog to be closed in that wait ("Close the dialog before that: the sentence arrives as a toast"). Meanwhile the typeface is in `gone`, so `saveNow` (`persistence.ts:211`) and `backUp` (`persistence.ts:410`) return without doing anything. `openAnother` then sets `dirty: false` on whatever is open.

| Case | Today | With the design |
|---|---|---|
| K1: delete landed, reply lost, dialog closed, the typeface edited in the wait | the edit is in `snap/a/…` (404, then the snapshot of `syncProjects`) | `copies: []`, `dirty: false`, another typeface open: **the edit is gone, with no notice** |
| K2: the same, but the designer opened another typeface `b` and edited it | `saved: ["b:EDIT-OF-B"]` | `saved: []`, `onScreen: false`, `copies: []`: **the edit of b, which nobody deleted, is gone** |
| B2: K1 in Chromium, dialog closed with Escape | not run | open `marea-2`, `dirty: false`, toast «“Cubierta” está en la papelera.», `copies []` |
| B4: delete never arrived, edit in the wait, lab back, 12 s later | not run | `dirty: true`, `copies []`: nothing starts the save again until the next edit |

Today a slow *successful* reply has the same hole; the design widens it to every lost reply, where today's code keeps the work. B015 is about whether work is safe, so this cannot ship.

**Change.**
- On a transient error call `keep(id)` *before* asking, as today.
- When the answer is "in the trash", look at the store again: only if `project.id === id` now, put what is dirty in a snapshot (the `stash` that `syncProjects` uses), then `forget` and `openAnother`.
- If another typeface is open, touch nothing of it.
- When the answer is "here" or "nobody knows" and the project is dirty, call `backUp()` and `saveNow()`.
- Add K1, K2 and B4 as tests. The same re-check should cover the slow successful reply.

## Major

### 2. After «Recuperar», the piece does not draw again until the page is reloaded
Section: L3a, Goal and Acceptance check ("the piece draws again").

`remote` in `apps/web/src/lib/lettering.ts:343` keeps the typefaces read for pieces and is never emptied. A 404 is kept as a promise of `null` (`fetchProject`, 350), and `fontProject` returns `null` for any promise, for ever.

Browser: piece `cartel`, text «nano», in the letters of `marea`; delete `marea`; reload; open the piece; restore.
- Toast «“Marea” está de vuelta.», but the stage still shows the drawing of *another* piece («nasqa»), also after opening the piece again.
- After a reload it draws «nano».
- While `marea` is in the trash, the selector of letters names «Orgánico (pincel)», which is not what the piece uses.
- The opposite also holds by reading the code: without a reload, a piece goes on drawing with a deleted typeface.

The cache is today's, but the design's goal and its own acceptance step fail on it. **Change:** forget the id in `remote` when a typeface is deleted, restored or gone from the list (one exported function in `lettering.ts`, called where `project:deleted` and `project:restored` arrive), never keep a failed read, and test it. If it is left out, the goal and the acceptance step must say "after a reload" and the defect must be recorded.

### 3. A restore whose reply is lost can name, and open, the wrong typeface
Section: L3b, `cameBack`.

It takes the first project that is not in `before` and has the same id **or the same family**. `before` is this window's list, which is stale exactly when the connection fails. After L3a, `marea` and `marea-2` with one family is the normal case.

K3: `marea-2` made in another window, not heard of here; restore `marea`, reply lost:
`«Marea» está de vuelta como marea-2, porque otra tipografía usa marea. | opened marea-2`. In truth `marea` came back as `marea`. Three false statements, and Deshacer opens a typeface in which the designer goes on working by mistake. The two halves of a family share the family name too.

**Change:** look for `gone.id` first, and trust it only if it was not in a list read *before* the restore was sent. Take a match by family only if it is the only one; otherwise say only that it is back, with no «Abrir». Test with a stale list.

### 4. «ciérralo y vuelve a intentarlo» cannot be done once the dialog is closed
Section: L3b, "B011, end to end", 5, and open question 3.

After `left: true` the entry is in no list. The only place with a button is the dialog still open. B3 in the browser: press «Cancelar» and the trash says «No hay nada en la papelera.», with no button at all, while the files are on the disk. If the dialog was closed during the erase, the same sentence arrives as a toast, where the retry never exists. A reload does the same. So "a failed removal is told" but the instruction is false in two of the three ways to read it. The dialog also goes on saying that «Dos» "se borra del disco con su historial…", as if it were whole.

**Change** (one of these):
- `GET /api/trash` also lists leftovers with `left: true`: shown without «Recuperar», counted, erasable. `ids()` and restore still ignore them.
- Or the sentence for the toast does not ask to retry and says what will happen: the rest goes with the next erase.

The first keeps the promise. Open question 3 then disappears.

### 5. Keeping the pin at delete lets a new typeface inherit it: a new way into B011
Section: L3b, B026 (removal of `dropReferences`), and "Not in scope", first point.

Today `ref/<id>` goes at delete. With the design it goes only if *this* browser does the erase and both lists can then be read (`clear(...).catch(() => {})` never tries again). K4, erase done from another browser, then a new typeface with the id:
- today `{ pinned: false }`
- design `{ pinned: true, comparesWith: "Alba" }`, the erased one, and a pin outlives reloads.

Snapshots already have this problem today; for the pin it is a regression. The scope note says these copies cannot be told apart, which is not enough for a loss this change introduces.

**Change:** tell copies apart when they are read. For example, on opening a typeface whose server revision is older than the pin's, or that was born after `ref.at`, ignore and drop the pin (the date of revision 0 is in the history). Or emit an event on erase so that open browsers clear, *and* retry on the next start the ids whose lists could not be read. Test K4.

### 6. Texts: one promise of B026 stays, and one decided wording is changed by preference
Every text of the design, to be approved by the designer:

| Text | Old | New | Forced? |
|---|---|---|---|
| Restore toast, other id | «“X” está de vuelta.» | «“X” está de vuelta como {id}, porque otra tipografía usa {id2}.» | Forced (B012); wording adapted from the decided one |
| Delete, reply lost | «No se pudo eliminar: Failed to fetch» | «No se pudo eliminar “X”: el laboratorio falló o se cortó la conexión. Sigue aquí, sin cambios; vuelve a intentarlo.» | Forced; the reason is a **new wording**: the decision leaves it as `{reason}` |
| Same, unknown | the same | «El laboratorio no respondió y no sabemos si “X” llegó a la papelera. …» | Forced; as decided |
| Restore, reply lost | «No se pudo recuperar “X”: Failed to fetch» | «…: el laboratorio falló o se cortó la conexión. Sigue en la papelera.» | Forced; new reason |
| Same, unknown | the same | «…no sabemos si “X” se recuperó. …» | Forced; decided, with «recuperó» for «restauró» |
| Erase, unknown | «No se pudo eliminar “X”: Failed to fetch» | «…no sabemos si “X” se eliminó. …» | Forced; as decided |
| Erase, files left | none (it said nothing) | «“X” ya no se puede recuperar, pero parte de sus archivos sigue en el disco. …» | Forced; **new wording, nobody decided it** |
| Erase dialog, one and several | «…sus propuestas y sus piezas.» | «…sus propuestas, sus piezas y las instantáneas de este navegador.» | Forced by the new behaviour |
| Delete dialog | none | «Los pasos de Deshacer de esta sesión se pierden.» | Forced (B026); the words are those of the finding, the condition "only if it is open" is new |
| FINAL `trash.usedBy.warning` (5 rows) | «…Si antes otra tipografía toma ese nombre, la pieza usará esa.» | sentence removed | Forced: false after L3a |
| FINAL `trash.erase.body` (3 rows) | last sentence «Las instantáneas guardadas en este navegador no se eliminan.» | removed, and «…y de este navegador sus instantáneas» added | The removal is ordered by its note; the addition is a **choice** |
| FINAL `trash.move.body` | «…, pero se pierden los pasos de Deshacer de esta sesión.» | taken out to a new id `trash.move.undoLost.hint` | **Preference**: the decided sentence can stay |

- **What stays false.** The dialog still says «Puedes recuperarla **cuando quieras**». B026 is about that promise, and its "Copy meanwhile" replaces it with «puedes restaurarla mientras no la elimines para siempre». The design quotes the promise and leaves it. Change it here, in today's vocabulary: «mientras no la elimines para siempre».
- **The rule of the plan.** `plan.md`, "When a pull request changes a text's row": "The final wording never changes in Part 1", and no `en`, `es` or `id` is written by hand. L3 goes before Part 1, so the design must say openly that it is an exception, limited to the forced ones.

### 7. The final message of a failed erase will contradict the new 409
`trash.eraseFailed.error` (`50aab517`), case `other`: «“{family}” **sigue en la papelera**: no se pudo eliminar. {reason}». With the new reason it reads: "is still in the Trash: it couldn't be deleted. It can no longer be restored, but some files are left". `left: true` is not in the trash. The design adds `server.error.trash.leftover` and never touches that message. **Change:** a third cause (`leftover`) in `trash.eraseFailed.error`, for the designer to approve, and a note for PR 9 and PR 10.

### 8. The erase dialog promises the snapshots go in cases where the code keeps them
`clear` keeps every copy when a live typeface or another entry has the id, when a list cannot be read, and when IndexedDB refuses (all swallowed by `.catch(() => {})`). The sentence is unconditional and shown before the act. The design's own test «what this browser keeps stays…» proves the first case; two entries with one id is a state the design says exists. Keeping is right; saying nothing is the old B011 again.

**Change:** `eraseAll` returns the ids whose copies stayed, and the dialog or a toast says so; or the sentence promises only what is sure. Needs the designer's wording.

## Minor

### 9. A 500 to an erase is told as "no answer", its reason is lost, and the rest is not tried
K5, the lab answers `500 EROFS` at once: after 6.7 s, «El laboratorio **no respondió** y no sabemos si “Equis” se eliminó», and «Ye» is not asked. Today: both are asked and the reason is shown. The lab answers a failed `rename` of its own (`move` in `trash.ts` rethrows ENOSPC, EROFS, ENOTEMPTY) this way. **Change:** after a 5xx that repeats, read the trash; if the entry is there, say it is still there. Continue with the others when the lab does answer.

### 10. An id is free again after an erase, so B012's harm stays by that road
Erase `marea`, create «Marea»: it is `marea`, and the pieces that "lose their letters for ever" draw with the newcomer, silently. The design declares it out of scope; it is the same harm the audit rates high. Ask the designer instead of deciding: the recommended answer can still be "leave it", but step 6 of the acceptance check takes it as wanted.

### 11. What the designer gets on "delete and create again", and who holds an id nobody sees
- The three changed tests are sound: only the set-up changes, every expectation stays, and the case they cover (an id already taken) is still tested. They pass.
- They do show a real habit: delete «demo», create «demo». The designer now gets `demo-2`, and nothing says why.
- An entry with a broken `project.json` holds its id for ever. It is not listed, cannot be erased (404) and «Vaciar papelera» leaves it.
- Server start with an empty lab and `demo` in the trash now makes `demo-2`; the MCP server's default active project is `demo` (`apps/mcp/src/index.ts:30`), so an agent begins on a typeface that is not there. Today it finds the new `demo`.
- **Change:** say these in "What the designer sees" and in the risks.

### 12. Tests and wording of the plan
- "Take today's loop out, word for word … `return { left, says }`" is not a pure move: today's loop has no `left`. Say what `left` is in that commit (`[]`).
- The recount of the dialog (`onLeft`, title, button) and the toast of `Ask` when closed have no test: the tests stop at `eraseAll`. They are what B011 asks for ("recompute the count"). B3 in the browser shows that the recount works.
- `forgetOpened` acts only in the window that erases. Another window that had the typeface open keeps its first state in memory and compares a newcomer with it (seen in K4: `comparesWith: "Alba"`, today as well). Add it to "Not in scope" or fix it with finding 5.

## Split
L3a is right as it is, with finding 2 inside it. L3b joins three things with different risk: B011, B026 (findings 4 to 8) and B015 (findings 1, 3, 9). B015 is the riskiest and shares only `Trash.tsx` with the rest. Separate it if it takes longer. All parts are rightly "visible to the designer". `judge.ts` (first state kept in memory) and the walk (`settle(9500)`, needed by the new wait) are within scope.

## Checked and sound
- L3a's tests fail on `main` for the stated reasons, and L3b's server test fails on L3a with 200 for 409. With the patches they pass.
- The whole suite with both patches, after the author's last fix: 892 pass, 0 fail.
- `identity.ts`: same as `main`. Both type checks: clean. `extract.ts --strict`: 3,515 rows, no problems.
- The move-only commit changes no key, id or text of the inventory: only the `component` and line of `50aab517` (and other line numbers).
- `freeId`: every id is handed out through `born` or `take`, inside the `' create'` lock, as are delete and erase, so there is no race. It reads folder names only, not files: a large trash is not slow.
- Two entries with one id, an id already taken by a live typeface, and a `relabel` cut short: handled. MCP `create_project` answers the id it got.
- Sending an erase again is safe: the entry's name holds the time to the millisecond, so it cannot hit another entry or a restored typeface (404, and copies stay because the id is held).
- A half-removed entry can never be restored.
- The pin survives delete, Deshacer and a reload, in Chromium.
- No agent tool reaches the trash. No saved format changes. A revert leaves nothing harmful.

## Suspicions, not shown
- The simulated `rm` failure does not depend on the platform, so it should run on Windows CI. Whether a really locked file fails at `rename` or at `rm` there is unknown.
- A hidden window that hears of the delete only after the erase writes its snapshot «Antes de eliminarse» under a free id, and a newcomer would show it.

## Not checked
- Windows; macOS.
- The author's ten web tests on the move-only commit, one by one.
- The interplay with the code of L1b (`pieza/…`): only its key name was read.
- Real power cuts between `rename` and `rm`.
