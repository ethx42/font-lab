# Breaking the revised L3b and L3c

**Verdict: build after these changes.** The idempotency of L3c holds: every cell of its two tables came out as written, over HTTP and with `kill -9` at each step. Do not start L3b as it stands. What counts as "cannot be read" is decided by a test that is too weak (1), and the promise "never thrown away with the rest" lives only in the newest dashboard (2). L3b and L0 now both repair the trash (3).

Built on `590abce` with the three patches in order. Repro scripts: (output kept outside the repository).

## Blockers

### 1. A damaged typeface can be shown as whole, refuse to come back, and be erased by «Vaciar papelera»
`projectAt` (`trash.ts:67`) asks only `Array.isArray(p?.masters)`; `take` (`:213`) then asks `checkProject`. Whatever falls between the two is not `unread`.

`t2.ts`, entries whose `history/` is whole; only `project.json` was changed:

| `project.json` | Row | «Recuperar» |
| --- | --- | --- |
| `masters: []` | whole | 400 `not restored: ✖ Too small: expected array to have >=1 items…` |
| `{ id, masters: [1] }` | whole, revision 0, family lost | 400, seven lines of validator English |
| no `meta` | whole | 400 |
| `rev: "9"` | whole | 400 |
| `library` this lab does not know (a newer lab, or a revert) | whole | 400 `unknown glyph library` |

In the browser (`b3.cjs`), with one such entry, two whole and two `unread`: «Estas 3 tipografías se borran…» lists it, «No incluye las que no se pueden leer (2)», and it is gone from the disk.

**Why it matters.** This is defect F2 again, with a good history destroyed by the button that promises to leave such entries out. The design's table says "missing, cut short **or of something else**".

**Change.** One predicate for the row, the restore and `lastSave`: `checkProject`. Separate two cases, as L0 does: *damaged* (mend from history) and *whole but not understood by this lab* (own reason, never mended, left out of «Vaciar papelera», restore 409 in words). Test: the five rows above.

## Majors

### 2. Only the new dashboard spares an `unread` entry; the server erases it for anybody
`DELETE /api/trash/:entry` with `{}` on an `unread` entry answers 200. An older tab gets it wrong: the dashboard of `590abce` against this server (`b4.cjs`) shows two damaged entries and a whole one as three normal rows, says «Estas 3 tipografías», and leaves nothing on the disk. With the old server those entries were not listed, so **the new server exposes them to a loss that did not exist**. The same happens to an entry that is damaged after the list was read.

**Change.** The server refuses it unless the request says so: `DELETE` with `{ state: 'unread' }`, otherwise 409 with `data.state: 'unread'` and a sentence. The window sends it only from the row's own button.

### 3. The seam with L0: two repairs of the same folder, and the design describes an older L0
- `design-L0.md` says L0 goes **before** L1–L3, and its `repair` also mends entries of the trash at start. L3 says "Not on L0".
- "They differ in one thing to settle: `rev`" is out of date: L0 now takes the highest number too.
- They differ where L3 does not say: what counts as a project (`isProject` in L0, `masters` in the list, `checkProject` in `lastSave`), and a save held by another program (L0 decides nothing; L3b skips it, see 4).
- After L0, an entry that had a whole save is already mended at the next start. The row's hint and the toast «vuelve como estaba en la revisión N» then never appear: L0's notice speaks instead. Two sets of sentences for one event.

**Change.** Put L3b on top of L0 and delete `mend`, `lastSave`, `jsonAt` and the hand-made `.tmp`. Export one `mend(dir)` from `repair.ts`, used at start and by a restore, returning `{ from, kept }`. Say which text the designer sees in each case.

### 4. A file held by another program **is** taken for damage
`mend` checks only `project.json`, and only after the decision. `jsonAt` turns every error into "not there". `t5.test.ts` (the refused read is simulated with EBUSY; the rest is the real app):

- `project.json` whole but held: the row is `unread`, «No se puede leer su archivo».
- Held for the first read only (an antivirus): the restore answers 200, and the **whole** file is set aside as `.unreadable`.
- `project.json` torn and `history/2.json` whole but held: the row offers revision 1, the restore answers 200 with the work of revision 1. Revision 2 was whole all the time.

**Why it matters.** The third gives back older work with no need, and the sentence names the wrong cause.

**Change.** Only a `SyntaxError` or a wrong shape is damage. Any other read error, in `project.json` or in a newer save, is "held": the row says so without offering an older revision, and a restore answers 409. L0's `readJson` already keeps the two apart.

### 5. After a restore cut short, nobody is told that an older revision came back
Newest save torn, so the row offers revision 1. The restore mends, then the move is refused (409, folder open). From then on the entry has no `state` and no `from` (`t5.test.ts`: `row after {}`). The next «Recuperar» answers 200 with the work of revision 1, labelled `rev: 2`, and by the code (`Trash.tsx:42`) the toast is only «está de vuelta». A stop after the mending does the same, and no HTTP answer carries `from`, so another window never knows.

**Change.** Record `from` in the entry's note when mending. The list and every answer of a restore, first or repeated, carry it; the toast reads the answer, not the old row.

### 6. The window says «Está en la papelera» after the server told it `erased`
`b2.cjs`, `erasedElsewhere`: the reply of a delete is lost, another window erases the entry, the repeat gets `state: 'erased'`. The toast: «“Lola” se eliminó desde otra ventana. Está en la papelera.» The trash is empty. The design lists this as out of scope, but here the answer is known and thrown away (`remove`, `Trash.tsx:76`). It is the defect this pull request exists for.

**Change.** Pass the outcome on: with `erased` (or a 404) `syncProjects` must not write that sentence. It needs one new text, for the designer to approve, e.g. «“X” se eliminó para siempre desde otra ventana.»

### 7. The answer of an erase that worked can say `state: 'left'`
`t4.ts`: finishing a half-erased entry answers **200** `{ …, state: 'left' }`; erasing an `unread` one answers 200 `{ …, state: 'unread', from }`. The field describes the entry *before*; in the repeat, and in the 409, it describes the outcome. A client that reads `state`, as the design invites, gets the opposite. Also, the 409s «Otro programa tiene abierta la carpeta…» and «Hay un release… en marcha» have no `data`, so they can only be told apart by their sentence.

**Change.** Every erase that ended answers `state: 'erased'`. Every 409 of the three routes carries `data`; the plan's PR 3 says `data` is always there. Better, put `code` in now, in PR 3's form, so that PR 9 does not have to touch the bodies again.

## Minors

8. **A missing note makes a repeat move something.** The design says a note that cannot be written "moves nothing", "only a repeat would miss it". `t7.ts`: note lost at the delete, typeface brought back, same delete with its key: 200, and the typeface is in the trash again. The same with a torn note (`t1.ts`) and, by design, after 30 days. It ends in the trash, so it can be undone. Change: correct the sentence, and flush the note (L0's `writeJson`).
9. **A note is trusted without a look at its shape.** `became: 'zz'` or no `id`: restore answers 200 `{ already: true }` with no `id`, and the window goes on with `undefined`. `id: '../../etc'` is echoed. Change: check with `validId`; otherwise treat it as no note.
10. **A clock set back breaks the trail.** Restored, clock 5 s back, deleted again: the old restore answers 200 `{ id, already }` while the typeface is in the trash (`t5.test.ts`), because `deletedAt >= n.at` compares clocks. Change: before answering `restored`, look whether that id is in the lab.
11. **`tidy` costs on every delete, restore and erase, under the lock.** Delete, restore, erase: 6 / 6 / 5 ms with few notes, 31 / 53 / 246 ms with 1,000, **1.5 / 2.9 / 2.2 s with 10,000** (one `stat` each, and `all.includes` inside the loop). Following one typeface deleted and restored 200 times: 172 ms; 2,000 times: 60 s, with everything else waiting. Neither is near for a person. Change: a `Set`, tidy at start and at most once a day, and one directory read per trail.
12. **`<entry>.note.json.tmp` left by a stop is never removed** (still there after 40 days, `t3.ts`).
13. **One `rev`, two contents.** After mending from revision 1 with revision 2 torn, the typeface is "revision 2" with the work of 1; its history lists revision 2, and opening it is a 500. A client that still holds the old revision 2 saves over it with no conflict (`t2.ts`). Change, in L3b and L0 alike: highest **+ 1**, written as a save of its own ("recovered from revision 1").
14. **A torn line in `history/index.jsonl`** survives the restore, and the history then answers 500. L0a fixes it; one more reason for the order in 3.
15. **The erase dialog of an `unread` entry** says the usual sentence. It does not say that the entry can still be restored from revision N; only the row did. Change: repeat it there.
16. **`from.at` is passed as found.** `at: "ayer"` or an object reaches the client as it is; by the code, the row would then print an invalid date. Change: check it, else use `updatedAt`.
17. **The tests let through ten of nineteen lines changed on purpose** (`mut.txt`), among them the one of 1. Files run: `trash.test.ts` for the server; `Trash.test.tsx` and `persistence.test.ts` for the web. Not caught:
    - `Array.isArray(p?.masters)` → `p?.id`; `checkProject(save.project)` → no check; `save.at ??` removed
    - `left ||= f === going` → `left = true` (another entry's leftovers would be blamed on this one)
    - `later` sorted backwards; the note written in place and not by rename; `EBUSY` not retried
    - the check of an empty or long `key`; `if (!gone.already)` before stopping runs (the design claims "stops no run again")
    - `if (!asking.has(p.id))` before a key is dropped

    Eight were caught, and one made the tests hang until the time limit. Add a test for each of the ten.

## The author's two deviations

- **The note beside the entry: right.** An erase leaves nothing to write in, and a mark inside would travel into Git and copies. It is a weaker record than the ruling's in one way only: it can be lost apart from the folder (8).
- **The client's `key`: right, and needed.** Without it the repeat takes the newcomer (`t1.ts`, `no-key repeat`), which is today's behaviour and stays for older tabs. The design should say so.

## The four questions

1. **The id after an erase.** Leave it free until F13. Holding it for 30 days costs `x-2` to whoever begins again, and only delays the same confusion.
2. **The toast for `demo-2`.** Approve, as its own small change. Cost: one text.
3. **«Vaciar papelera» leaves out the unreadable.** Yes, but only with 1 and 2; today the promise is not true.
4. **The texts.** Approve the three "not confirmed" sentences: they say only what is known. Hold the `unread` ones until 3 decides who speaks. «No se puede leer su archivo» needs a sister for "held" (4) and one for "from a newer lab" (1). Two more are missing: 6 and 15.

## Claims checked and found true

- **Table of answers**, every cell, over HTTP with the server killed between request and repeat: `t1.ts`. Two deletes, two restores, and a restore with an erase at once: one does it, the others are told how it ended.
- **Newcomer after an erase**: with its key, a repeated delete, erase or restore never touched it.
- **Table of stops**, `kill -9` at 12 points (note, move, each step of mending, relabelling, erase): the repeat ended each as written, and a third request agreed (`t4.ts`).
- A key used for another id is a new delete there; it takes nothing else.
- **Mending**: empty, cut, `{}`-like and missing files come back from the newest save that parses; the bad file is kept, never overwritten; with nothing whole, 409 and no change.
- **The note** matches no entry name, is ignored by the list and by `ids()`, and `projects/_papelera/` is in `.gitignore`. Nothing in `pipeline/` or `scripts/` reads the trash. It holds an id, a random key and a time.
- **Browser**: lost replies of delete, restore and erase, lab stopped, read-only, two windows deleting at once, brought back elsewhere. Work done before and during the wait was in the snapshot «Antes de eliminarse»; so was the unsaved work of a second window. Apart from 6, each sentence seen matched the table (compared by reading).
- **Agents over stdio**: trashed, `unread`, `left` and erased all read `project "x" not found`, the projects there are, and that only the designer deletes or recovers one. One that came back as `x-2` is in that list. No tool deletes, restores from the trash or erases (the tool `restore` is for revisions).
- **The move-only patch** only moves, with one dead parameter (`onLeft`), as the design says.
- **The four expectations from 404 to 200** are each forced by the ruling. Three now check the whole answer; the erase in `erasing takes one entry off…` checks only the status.
- **Checks**: both type checks clean and `--strict` without problems after each patch (3,512, 3,523, 3,534 rows).
- **Later head** (`6927bce`): code, tests and decisions apply cleanly, types are clean, 61 tests pass. Only the two generated files conflict; run the extractor. `--strict` ends with rows that lack an id there, and does so without these patches too.

## Not attacked

Windows, macOS and a real lock (simulated only); power cuts; a real `ENOSPC`; the whole suite and `identity.ts`; `unread` halves of a pair and lettering inside an `unread` entry (code read only); an agent's `create_project` racing each step (only creates between steps, over HTTP); a real release or `git commit` with notes present (code and `.gitignore` read); L3b and L3c merged with L0's or L1b's code; the final Spanish and English wordings.
