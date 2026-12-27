# Breaking L0

**Verdict: build after these changes.** Whole writes, whole reads, the stop and the claim hold. **L0a** needs two changes (2, 3), **L0b** and **L0d** small ones. **L0e must not be built as written**: its repair can hide a typeface on a full disk, replaces a document from a newer lab, and discards the newest work when it is in an open window.

Run on Linux with Bun 1.3.10 unless said; load 3 to 10. "Run" = seen; "read" = from the code. Lines are those of the tree with L0a to L0e. Scripts: (output kept outside the repository).

## Blockers (all in L0e)

### 1. On a full disk the repair takes the document away, and the lab starts «Lab Sans» and says nothing
`repair.ts:53-55` renames the bad file first and writes the new one after. If the write fails, `project.json` no longer exists. "Not there" is no trouble, so no note is made, and `index.ts:22` creates another project. A full disk is a likely cause of the damage in the first place.

Run (`full2.ts`: tmpfs of 700 kB, project of 337 kB cut to 500 bytes, 60 kB free):
```
could not repair demo/project.json: ENOSPC
GET /api/projects      [{"id":"demo-2","family":"Lab Sans",...}]
GET /api/health        "notes":[]
GET /api/projects/demo {"error":"project \"demo\" not found"}
```
This is defect 3 of the design's own list, made by the repair. With no space at all the server exits with 1, and each start leaves one more empty `demo-N` folder (seen: `demo-2`, `demo-3`).

**Change.** Write the new document whole under its temporary name first, then keep the old one, then rename (the order of L3b's `mend`). A repair that fails leaves a note (`document.unreadable`, or a new code). «Lab Sans» is created only when no folder with a valid id exists, readable or not. Test: a repair whose write fails with ENOSPC; the folder is byte for byte as before, and there is a note.

### 2. A document from a newer lab is replaced by an older one
The design says that a whole document this lab does not take is not touched. That is true of pieces only. For a project, anything that fails `isProject` (`masters` is a list, `meta` exists) is `damaged`, even when it parses.

Run (`p1.ts`): project at rev 9 whose `masters` is an object, saved so in its history too. After the start: rev 9 with the content of rev **2**; note `document.recovered, rev: 2`. The newer file is kept aside, but the typeface on screen went back, and going back to the newer lab does not bring it back.

The same test is also too weak on the other side:
- `{"masters":[],"meta":{}}` passes as whole. `GET /api/projects` throws and the **server does not start** (`TypeError … paths[1]`, exit 1). That is defect 2 of the design's list, still open.
- A snapshot of that shape is chosen as "newest whole save" and becomes the document.

**Change.** Three answers from one predicate: does not parse, or is empty or `{}` → `damaged`; parses and passes `checkProject` → whole; any other → `invalid`, never repaired. `newest` uses `checkProject` too. `list()` guards each project by itself. Also asked by `break-L3r.md`, finding 1.

### 3. The newest work is in the open window, and the repair makes the window lose it
When the newest snapshot is damaged too, the document comes back with the **old content and the newest number** (`rev: last.top`). A window that holds that revision sees the same number and does nothing.

Run in Chromium (`b1.cjs`): dashboard open at rev 3 («Una v3»), nothing unsaved; lab killed, `project.json` and `history/3.json` cut, lab started.
```
server:  "family":"Una v2","rev":3
same window, 9 s later:  «Una v3», no toast, no notice in the menu
after a reload:          «Una v2»; the notice is now in the menu
```
Limits: it takes both files damaged, which a stop can no longer do after L0a. It is what a lab already damaged, or a bad disk, can hold, and those are what the repair is for.

The whole work was on screen, and reloading, which is what one does after a restart, dropped it. Two causes: the number, and `announce()` runs only in `boot` and `resume`, not when the event stream comes back (`catchUp`).

It also makes one revision mean two things: the history lists rev 3 as «m3» while the document holds rev 2, and rev 3 cannot be opened.

**Change.** A recovery is a save of its own: number highest **+ 1**, own snapshot and line («Recuperado de la revisión N»). `catchUp` asks for the health notes. When a window or its browser copy holds a higher or different content than what was recovered, offer it. This also answers open question 1: the notice lasts, because it is in the history. Same number rule for L3b.

## Majors

### 4. A refused save appears in the history as if it had been made (L0a)
The design says "a history that says N while the document is N−1 cannot happen" and measures 0. It is true of `index.jsonl` only. `readHistory` (`history.ts:33-38`) adds a line for any `N.json` without one, and the snapshot is written before the document.

- Run (`p1.ts`): document rename refused with EBUSY; the save answers an error; document rev 2; `list_history` → `[3, "refused"], [2, …]`.
- Run (`chaos.ts`, `kill -9`): history ahead of the document in **86 of 330** checks with L0, **9 of 210** on `main`. L0 made it more frequent, not impossible.

An agent then reads a revision that is not there as the latest.

**Change.** `readHistory(folder, upTo)`: leave out what is above the document's revision. Test: the refused save above.

### 5. L0 makes the half-accepted proposal more than twice as likely (L0a)
Accepting is two writes, and each now waits for the disk. After `kill -9` in a loop of accepts, "applied to the project, still open in the list": **47 of 110** rounds with L0, **12 of 70** on `main`. Accepting it again applies it again over later work. Run (`p2.ts`): accepted, designer edits the same field, accepted again → the designer's edit is replaced by the agent's (rev 3, `agent`). It can be undone, but nothing says so.

The design states F7 as a limit. It does not say that it gets worse.

**Change.** Put the proposal's id in the history entry of the save. `resolve` looks for it since `baseRev`: if there, only mark it. No new file, and old labs ignore the field. If left out, state the number.

### 6. A merge conflict in `projects/` is "repaired" without a word (L0e)
`projects/` is in Git, history included (333 files). A conflicted `project.json` does not parse, and neither do the snapshots of the same numbers.

Run: two branches, two saves each, `git merge`, lab started. Document: rev 4 with the content of **rev 2, the common base**: neither side. When one side had one save more, that side won. The conflicted file is moved to `.unreadable` in the middle of the merge. The notice says «estaba dañado o a medias». On `main` the project answers an error and the file stays.

**Change.** A file with `<<<<<<<` markers is not damage by a stop: do not touch it, say it. More generally, apply to documents the rule already applied to `.tmp`: one written less than a minute ago may be somebody else's write; look again before deciding.

### 7. Deleting a piece by hand no longer works: it comes back at each start (L0e)
No screen, route or tool deletes a piece, so removing `lettering/<name>.json` is the only way. The repair takes "missing, with a history" for "a stop in its first save". Run (`p1.ts`): deleted, started: back; deleted again, started: back.

**Change.** "Missing" is repaired only when the history holds a single save (its first), which is the only case a stop can produce. With more, leave it and say nothing for a piece; note it for a project.

### 8. L0e breaks a test that is now on `main`
On `ec07bf2`, `server.test.ts` «a release file that is not there, or is a folder, is a 404; one that cannot be read is not» expects 500 for EBUSY; L0e answers 503 (24 pass, 1 fail). The new answer is better, but a test must be changed: say so in the pull request, and check L2a's reason for 500.

### 9. What holds the design up is not tested
18 changes and a control tried against the six new server test files (`mut.py`, `mut.log`). **10 of 18 not caught**:

| Change | Caught |
| --- | --- |
| no `fsync` of the file; no `fsync` of the folder | no, no |
| **document written before its snapshot** | **no** |
| second signal not ignored (the test's name says "twice even") | no |
| SIGHUP not listened to; no 5 s limit | no, no |
| claim does not wait for one that is leaving | no |
| **a `held` document is repaired over**; a `held` newer snapshot is skipped | **no, no** |
| `_encargos` not swept | no |
| history not sorted; no quiet time (twice); one log line per reader; read-only notes; `rest` counted; no lock; number of the recovered document | yes |

**Change.** At least: the order of the three writes (record the calls), both `held` cases (EACCES or a replaced read), the limit, and the wait.

## Minor

10. **The claim waits 3 s, a stop may take 5 s.** Run, with a held file simulated (rename replaced): three saves queued, SIGINT, second lab started at once → first gone at 5,015 ms, second already refused. Ctrl-C and start again then fails for a healthy single lab. Change: wait `STOP_LIMIT` + 1 s, from one constant.
11. **The refusal can name the wrong process.** `.lab.json` of a killed lab stays until the next one writes its own, last. Run: `claimFolder` on a held folder with an older `.lab.json` names the older one (with a real lab the gap is its start, or a `.lab.json` that could not be written); "stop it" then points at whoever has that pid. Change: the one that takes the claim removes `.lab.json` at once; without it the sentence already works.
12. **EACCES and EPERM are always "another program has it open".** `diskProblem` called with each. On Linux and macOS they mean permissions: closing programs never helps. A read-only disk (EROFS) gives the generic 500. Change: that sentence only for EBUSY, or on Windows; one more for "no permission to write in the folder". It is a text for the designer.
13. **Ctrl-C leaves a false trace.** The signal reaches the drawing process too: `[muestra] ended by itself with code 130: the next request starts another` (run, with every process signalled as a terminal does). Change: say and count nothing while stopping.
14. **A save lost from the history is silent.** Line and snapshot both torn: the revision vanishes from the list, no note. Opening it is a 500 (`SyntaxError`). A line `{"rev":2}` is accepted with no author, message or date, though its snapshot is whole. Change: a line needs its four fields, otherwise use the snapshot; note a revision that cannot be read.
15. **The history without its index reads every save on each call.** 8,000 saves of 5 kB: 15 ms with the index, 595 ms without, 337 ms cut in half, every time. "The index is never rewritten" makes it permanent. Change: rewrite it whole when lines are missing, under the lock.
16. **A restore under another id costs 7 to 11 times more**, with the ` create` lock held: 300 saves, 38 and 34 ms on `main`, 282 and 381 ms with L0. In proportion, several seconds for 8,000. Change: no `fsync` per file in `relabel`; one at the end.
17. **The notice does not give the date**, only «rev 12», and says nothing of what may be missing. Add the save's date and message, and «lo posterior no se pudo leer» when a newer number exists. The path of the kept file is not on screen either.
18. **A project damaged while the lab runs**: the design says 500 "with a sentence"; the browser shows the server's sentence only for 503 (`persistence.ts`, `explain`). Read.
19. **Saved files lose their permissions**: 600 becomes 644 after a save (run). Copy the mode of the file replaced.
20. **An empty project folder** (a stop inside `create`) holds its id for ever, unseen and unsaid (`una` → `una-2`).
21. **`/files` on `ec07bf2` has the very pattern L0a forbids**: `exists()` then `bytes()` on one `Bun.file` (`app.ts`), and the new test leaves `app.ts` out by name. 293 of 2,353 such reads were cut in my run. A download during a release can be short. One line: `bytes()` alone.
22. **L0b is not quite internal**: Ctrl-C may take 5 s and a second one does nothing. Print a line after 0.5 s.

## Fit

- **On `ec07bf2`.** The patches do not apply plainly: `inventory.json` and `extraction-summary.json` conflict. Leaving those two out, all five apply with a three-way merge and no conflict in code; `extract.ts` rebuilds them; `tsc` twice and `--strict` clean. Tests: only finding 8 fails.
- **`l1a-piece-undo`**: one conflict in code, the imports of `lettering/store.ts` (the design says none: out of date). Keep both.
- **`l1b-piece-copy`**: that one and the imports of `persistence.ts`.
- **`l3a-trash-holds-ids`**: `store.ts` as the design says, the imports of `persistence.ts`, and two it does not name: `apps/mcp/src/index.test.ts` and `decisions/mcp.json`. Keep both.
- Resolved so, `tsc` is clean on the three. L1b: `lettering` 48, `notes` 2, `persistence` 12, `safety` 93 pass. L3a: `trash` 16, `repair` 6, `mcp` 10, `lettering` 50, `persistence` 12, `safety` 18, `traces` 5 pass. L1a's own test files were not run by themselves.

**One function with the trash.** In `repair.ts`, used at the start, and by a restore:
```ts
mend(dir, { id? }): Promise<
  | { state: 'whole' }
  | { state: 'mended'; from: { rev; at; message }; rev: number; kept?: string }
  | { state: 'damaged' | 'held' | 'invalid' }>
```
Rules: `checkProject`; `held` decides nothing; new file first, then the old one aside, then the rename; number highest + 1 with its own snapshot. L3b deletes `mend`, `lastSave` and its hand-made `.tmp`. The caller speaks: the start leaves a note, the restore answers `from`.

**Split.** L0a, L0b, L0c as they are, with the changes above. Cut L0e in two:
- **L0e1, say it:** notes on screen and to agents, the 500 and 503 sentences, no «Lab Sans» beside something unreadable, `.tmp` swept. It writes nothing in a document.
- **L0e2, repair:** after L3b's rules are agreed, so that `mend` is written once.

L0d can go before L0c if it takes `logSafe` with it: it protects more.

**Left out of what the review asked.** F16: unfinished swaps in health (passed to L2b, stated). F1: `relabel` cut part-way in the trash is whole per file, not as a set. F9: a lab from before L0d holds no claim, so old and new together are not detected: state it.

## Open questions and decisions

| Question | Recommendation | Cost |
| --- | --- | --- |
| Repair without asking | Yes, only for what does not parse and only with 1, 2, 3 and 6 fixed | the changes above |
| A second lab does not start | Yes | 10 and 11: a few lines |
| The texts | 12 and 17 change two and add one | the designer's reading |
| 1. How long a notice lasts | In the history (finding 3); no new place to keep it | none beyond 3 |
| 2. `.unreadable` and Git | Do not ignore, as proposed; show the path on screen | one text |
| 3. A button to delete an unreadable project | Not here: L3b has the row for it | none |
| 4. A folder that cannot be locked | Warn and go on, but as a note in health too, not only on the console | one code, one text |

## Claims checked and found true

| Claim | Author | Mine |
| --- | --- | --- |
| `exists()` then `json()` on one `Bun.file` cuts, 1.3.10 | 1320 of 10697 | 313 of 2433; `json()`, `text()`, `readFile` alone 0 |
| The same on 1.4.5 | 1827 of 17120 | 263 of 2298. Also `size` then `text()`, and `exists()` then `bytes()` |
| `kill -9`: no document cut | 0 | 0 in 110 rounds of saves, pieces, accepts, history restores, trash and back; `main` 1 cut in 70 and a piece's saves blocked by 500 |
| No save answered 200 is lost | — | 0 of 110 |
| Readers during 500 saves of ~470 kB | 0 bad | 0 of 14,964 requests, 500 saves; `main` 313 of 4,045 (health left out) |
| Small save, median / p95 | 0.63–0.68 → 2.55–3.10 | 0.42 / 1.3–1.4 → 1.9–2.4 / 4.9–5.0 ms |
| Big save | 8.7–10.8 → 13.1–15.3 | 18–21 / 25–35 → 23–24 / 29–33 ms |
| Nothing is sent while dragging | "at most once per pause" | 0 `PUT` in a 2 s drag, 1 after |
| Repair, 47 projects and 8,000 saves | 7.9 ms | 28.5 ms, max 44.8 |
| One lab per folder | — | 40 of 40 same-instant starts leave one; starts after `kill -9`; read-only beside it; three `--watch` restarts |
| Stop while a client keeps saving | — | 340 ms, 20 more saves answered, last answer = disk. With the limit reached, the console says so and that request gets no answer |
| New tests fail before | — | yes for each patch; several only because the module is missing |
| `readJson` put back as it was | — | caught 5 of 5 |
| `tsc`, `--strict` after each patch | clean | clean, once the new files are in the index: before `git add`, `--strict` reports orphans |
| New server tests on Bun 1.4.5 | — | all pass |

- **`fsync`**: on every save, four calls (snapshot, its folder, document, its folder). It buys a power cut, not a stop. What a power cut can still lose: the line of the index, a move to or from the trash, a new project's folder name.
- **Temporary files**: never listed as documents. 88 were left after 70 kills in under two minutes, and go at the first start a minute later.
- **Release and stop**: SIGTERM cuts it (68 and 80 ms, connection closed) and, 4 s into it, leaves part of the files in `build/`, unsaid. As on `main`; L2b's.
- **Notes** hold only paths relative to the projects folder, and no more than one per document. The console does print absolute paths.
- **Windows** (read): a file open elsewhere makes the rename fail with EPERM, EBUSY or EACCES, and 2.5 s of tries cover it. `documents.test.ts` test 1 would show a failure there; the full-disk test is Linux only and the stop test is skipped.

## Not attacked

Windows, macOS, a real power cut, a network folder, a rename across devices (the temporary file is in the same folder, so it does not arise; a symlinked folder works). A claim left by another machine or another user. What the dashboard shows when `bun run dev` is refused (its port was not mine). A real file held open. `list_projects` through a real MCP client (its test only). The whole suite (of the files touched, the server's `italic`, `limits`, `trash`, `logging`, `lettering` and the new ones pass on `ec07bf2` with L0). `identity.ts`. LA's patches on top. Cost with the browser and other agents idle.

# Attack on L0a4, L0d's port and L0e1b

On `l0a2-accept-once` (`1215c26`, which has `main` at `577360d`) merged by hand with #40 (`5e339de`), Linux, Bun 1.3.10. "Run" means tried here; "read" means from source. None of the three parts has code, so what was run is the code they start from, or a stand-in. Nothing ran on Windows or macOS, and this machine has no IPv6.

| Part | Verdict |
| --- | --- |
| L0a4 | **Build after these changes** (A1 to A4) |
| L0d, start and port | **Build after these changes** (P1, P2). T5 is sound |
| L0e1b | **Build after these changes** (R1 to R4) |
| Rebase of L0b and L0c | Safe if B1 and B2 are written into the instructions |

# Part 1. L0a4

## Must

**A1. One failed read still applies a proposal twice, over the designer's later work** (run). The design leaves `history.ts` alone because a list that cannot be read "is not written over". But accepting decides with that list. `readHistory` reads a missing line from its save with `.catch(() => null)`, says so in the console, and answers without it. `appliedIn` then finds nothing.
- Reproduction: accept; put back `proposals.json` and `index.jsonl` as they were before (the lab stopped between the document and its line, which is the case L0a2 exists for); the designer saves weight 77; refuse one read of `history/1.json` with EIO; accept again. Answer 200, revision 3, **weight 111**: the later work is replaced. Without the fault it is noted and nothing is applied.
- A `readdir` of `history/` that fails once does the same (read), and so does the piece's `resolve`, which shares the function (read).
- Fix: accepting needs an answer that says which saves could not be read. If one of them is after the proposal's `baseRev`, refuse. Listing stays tolerant, and so does rejecting.

**A2. For the projects folder itself, ENOENT does not mean empty** (run). The goal says "only ENOENT means that it is not there". A disk that is unplugged, or a folder renamed or moved by a sync program, gives ENOENT for the root.
- Run, with the root renamed under a live lab: `GET /api/projects` → `200 []`; `GET /api/projects/mine` → 404; creating «Mine» → 201 as `mine`, revision 0, in a new folder; health says nothing.
- In the dashboard (read): `syncProjects` takes the empty list, asks for the open typeface, gets the 404 that "only says it is gone", and calls `forget` and `dropReferences`. The browser's own copy and the comparison states are dropped, and the toast says it is in the trash. Unsaved work goes first to a snapshot.
- Fix: absent is empty only when the lab starts. After that, a root that is not there is #40's 503. `get` must ask the same before it says 404.

**A3. The restore answers with an error when it is done** (run). `put` is repaired; its mirror is not. `recover` moves the entry, emits `project:restored`, and then reads the project again. EIO on that read: 500, the typeface is in the lab, and asking again gives 404 “trash entry not found”. Fix: answer with what was read before the move, as in `put`.

**A4. `relabel` uses a sentence that is false there** (read, from the design). For `lettering/` and `history/` it takes "the sentence of the trash that exists": “The trash (`_papelera`…) cannot be read, so no id can be given out without risking one that it holds”. The trash can be read; a folder inside one typeface cannot. Whoever follows it looks in the wrong place, and this is the refusal that can last for ever. It needs a sentence of its own, with the name of the folder.

## Should

**A5. `build/release.json` in `relabel` is not harmless** (run, up to the QA itself). The design leaves it because "the next release writes another". QA does not make a release when the revision is the same, and a restore keeps the revision. With the move refused once (EBUSY), the restored `mine-3` keeps `release.json` with `paths` in `mine/build/…`: the next QA would check **the other typeface's fonts** and write the result as its own. Fix: if it cannot be moved, stop, as for the rest; or have `qa` refuse paths outside its folder.

**A6. A restore cut twice, with two ids, leaves the first id inside for good** (run). Try 1 takes `mine-2` and fails in `history/`; meanwhile `mine-2` is taken; try 2 takes `mine-3`, writes it in `project.json` and fails before `proposals.json`; try 3 works. Result: `mine-3` with proposals `mine-2~…`, whose `projectId` is another typeface. `was` knows only the entry's id and the last one tried. The code is older than L0a4, but L0a4 makes failed tries ordinary. Fix: read every name before writing any, and keep the ids tried.

**A7. One damaged file can block another family for ever.** With a pair of its own and nobody found, `companion(id, sure)` throws if *any* `pair.json` or project could not be read. That is the state of an upright whose italic is in the trash (run: today its new italic is made, 201). One damaged `pair.json` in an unrelated family then stops it every time, and the answer does not say which file.
- **Which of the two is right?** The design: stop. The reviewer's rule loses a tie that cannot be rebuilt.
- **But there is no way out on screen.** The dialog of «Cursiva» shows the text of the answer, today “Internal server error (see the server log)”, in English. Until L0e1 the only way is by hand, without being told which file.
- Fix: the refusal names the file, and it comes with L0a4, not with L0e1.

**A8. Two table rows would not fail for the reason given.**
- “EIO once on `project.json` during a deletion”, today `null`: with one refusal the first read is `get`, before anything moves, so the answer is 500 and the test **passes today** (run). `null` needs the second read. After the fix that read no longer goes to the trash, so a fault tied to that path never fires and the test proves nothing. Refuse the second read of any `project.json`, and assert that the refusal happened.
- “EIO once on the entry” (`take`): three reads, three answers today: 404, then 400 “not restored: expected object, received null”, then 500 with the restore done (A3) (run). One test for each.

**A9. Not tested:** A1, A2, A3, A5; `freeId` with `stat` refused; the 503 of a list in the dashboard; a second try after each refusal.

## Every other read taken for absent

| Where | What a failed read does | |
| --- | --- | --- |
| `usersOf`, lettering | the warning before deleting a typeface leaves out the pieces that use it: `[]` with one EIO | run. **Repair here**: somebody decides with it |
| `store.list()` at the start | the only typeface is damaged: 0 typefaces, so “Lab Sans” is made beside it | run; L0e1's `vacant()` closes it |
| `proposalById`, both | a false 404 for the designer and for agents, who read that the proposal does not exist | read; writes nothing |
| `companion` for a release | a release without its italic | read; said to L2 |
| lettering `list` | a piece is missing from the list; a new one of its name gets 409 and is renamed, nothing lost | read |
| `readJson`, a **folder** at the file's path | absent, by design of L0a. For `project.json`, a 404 | read; harmless |
| `proposals` in the web's `lettering.ts`, two places | one failed read empties the list of proposals on screen | read; keep the list there was |
| `copies.ts`: `localOf`, `ownPiece`, `unsavedUnder` | the browser's copy is not offered; it stays kept | read |
| `sketch.ts`: `openSketch` | the sketch is not shown, and a new one replaces it | read |
| `saveNow`, 409 whose read fails | «Conflicto de revisión», with nothing to choose | read; see R4 |
| `apps/mcp`, `api()` | a 200 whose body is cut or is not JSON is a success with `text: undefined`: the agent is not told that it failed | read; for LA |
| `apps/mcp`, `available()` | no list of ids in the hint | read; harmless |

## Windows and network folders

- **Ordinary saves are not touched**: `PUT` asks nothing new. Only create, italic, link, restore and erase get stricter.
- **`patiently` covers the reads badly for this use.** A read waits 150 ms, only for EBUSY; `stat` and `readdir` wait for nothing. That is right for a list and short for whoever is about to write, who waits 2.5 s for the write itself. So a passing scanner would be a refused italic, not sent again by the dashboard. Give `sure` reads, and the names, the eight waits.
- EPERM on Windows can also mean a folder being deleted. Not absent, so the design is right to refuse; with the wait it passes by itself.
- Network folders (ESTALE, ETIMEDOUT, EIO) refuse, rightly. One that goes away is A2.

## The rule for loops

- **Could not be reproduced**: eight forms of the loop with a 1 ms sleep, 7 s and 14 s; the same eight, 7 s each, with `setImmediate` and with `stat`. All ended. This does not disprove what the builder saw; it does say that the text claims more than can be shown.
- **Checkable?** By reading, yes. The test proposed is weak: it does not see `for (; !x;)`, `while (!x && …)`, `if (x) break`, nor a function that reads the variable; and `while (true)` matches unless left out (`limits.test.ts` has one inside a string).
- `AGENTS.md` is read by every agent for every task. **Recommended:** leave the rule in `watch.fixture.ts`, with a reproduction or without the “never”, and change the two loops to a promise that is resolved (`Promise.withResolvers`), which needs no rule. They are the only two of that form in the repository.

# Part 2. L0d: the start and the port

**T5 is sound.** Run under `bun --watch` on 1.3.10: `process.exit(1)` in a `catch` ends the process and it is not started again; a bare `throw` leaves it alive. One price to write down (read): while somebody edits the server, a mistake between the claim and `listen` now ends the whole `bun run dev`, where today the next save of the source brings it back.

**The claims on Bun 1.3.10 hold** (run, port 4551):

| Port held by, and address asked | `Bun.serve` | `node:net` |
| --- | --- | --- |
| the same | EADDRINUSE | EADDRINUSE |
| `0.0.0.0`, asked `127.0.0.1`, and the reverse | EADDRINUSE | EADDRINUSE |
| `127.0.0.1`, asked `localhost` | EADDRINUSE | EADDRINUSE |
| nobody, `192.0.2.1` | **EADDRINUSE** | EADDRNOTAVAIL |
| nobody, `no-such-host.invalid` | **EADDRINUSE** | an error with no code |
| nobody, `::` without IPv6 | **EADDRINUSE** | an error with no code |

## Must

**P1. “Use that one” is wrong in the case it is written for** (read). The claim is asked first. An ordinary lab on the same folder never reaches this line: the claim refuses it before. So whoever reads `port.lab` has in front of them:

| The lab that answers | “Use that one” |
| --- | --- |
| Ordinary, **another folder** (the usual case: two checkouts) | the wrong typefaces, and work done in them |
| Read-only, any folder | nothing can be saved there |
| From before L0d, the same folder | right |

- **Worse with `bun run share:prep`** beside the working lab: the one that starts is read-only, the one that answers is not, and the line sends the designer to share by tunnel the lab that can be **written**.
- Fix: health gives, on loopback and not in the public demo, a short mark of its folder (a hash, not the path). Same mark: "use that one". Another: "a lab on another projects folder". No mark: say that it is not known. And a read-only start never says to use one that is not.

**P2. The way to run both leaves the agents in the wrong lab** (read). `.mcp.json` and the other committed configs say `FONTLAB_URL: http://127.0.0.1:4317`. With `PORT` and `LAB_API` as the sentence says, the new dashboard is right and every agent of that checkout goes on writing in the **first** lab, where `demo` exists too, so nothing fails. The design says of this case only "it notices nothing". The README already has the whole answer (`PORT` in `.env`, `mcp:config --write`, `LAB_API`): the sentence should name `FONTLAB_URL` or point there.

## Should

**P3. A third lab cannot save.** Vite takes 5317, then 5318, then 5319; `CORS_ORIGINS` has only the first two. From the third, every save is 403, which the dashboard reads as «Solo lectura — demo pública» (read). Say "both", as now, and no more.

**P4. A bad `PORT` is not refused** (run): `PORT=abc` listens on a random port, `70000` on 65535, with no error. `port.address` ends in "Check HOST and PORT" and never appears for the likeliest mistake. Check it before listening.

**P5. IPv4 and IPv6** (read; no IPv6 here). The lab listens on `127.0.0.1`; the dashboard asks `localhost`. Another program on `[::1]:4317` does not stop the lab, and where `localhost` is `::1` first, the dashboard talks to that program without a word. Older than L0d. Naming `127.0.0.1` in `vite.config.ts` and in the sentences closes it.

## Notes

- **P6. False only for a moment:** the port let go between the question and the sentence. Starting again works. Two labs at the same instant on two folders: the second finds the first answering; if it is still starting, that is the silent case, and it waits.
- **P7. An imitator** gains nothing, as the design says. A lab whose loop is busy for over 1 s counts as nobody and is asked again: right.
- **P8. Proxy variable:** a plain socket is the right answer. Keep its mutation.
- **P9. The 12 s:** two lines, at 0.5 and 6.5 s, while the dashboard, already up, shows «Conectando» for 8 s and then the offline notice, and comes back by itself. Enough.
- **P10. Windows, not run:** ports reserved by the system give EACCES, which ends rightly in `port.address`. That a second `listen` on a taken port fails, and that nothing passes with `SO_REUSEADDR`, must be a test of the Windows run before the merge. The 12.9 s orphan reads "another program has it" after 6 s: true, and the tied worker removes it.
- **P11. A test missing:** a read-only start beside an ordinary lab, and one lab on another folder. They are the two cases of P1.

# Part 3. L0e1b

**"Our own save" is safe** (read, with one part run). Equal work means that adopting its revision loses nothing, whoever saved it. If an agent or another window saved on top, the work differs and the conflict is still shown. The comparison itself holds (run): seven sample projects, four kinds of edit each, and one of them with optional keys added in two orders, come back equal to what was sent. It compares text, so the order of the keys counts: a key put at the front of the project, which no edit of the dashboard was seen to do, came back different and would be a false conflict, not a loss.

## Must

**R1. A `GET` waiting its turn in the browser is not a lab that does not answer** (run, in Chromium). Over HTTP/1.1 a browser opens six connections per server, for all its tabs, and the time in the queue counts for the 5 s. Six requests of 8 s in one tab; in another, `GET /api/projects` with a limit of 5 s: `TimeoutError` at 5,000 ms, with a lab that answers in 2 ms. Two in a row and the dashboard says that the lab is lost, just when it is working most: releases, QA and drawings take minutes. The 60 s saves hold connections for longer too.
- Fix: before calling it lost, look at the events. The one connection they share gets a `ping` every 15 s; if one came within 20 s, the lab is alive, and the read is asked again.

**R2. A dead line with unsaved work now takes 60 s to be noticed** (read). The goal is to never take "a stalled connection for a working one for 23 s". `saveNow` is what finds a lost connection while somebody works, and its request now holds for 60 s; `retrying` has then used up its 8 s, so there is no second try. For that minute:
- «Guardando» stays, Ctrl+S returns the same request, and nothing says it is stuck;
- `applyRemote` waits for it, so an agent's change is not shown;
- opening another typeface waits for it in `settle()`, without a sign;
- a piece tries four times: some 255 s in place of 75 s.
- Closing the tab is safe: the copy of the browser is written after 400 ms, and the window asks.
- Fix: do not cut the save, but ask `/api/health` when it passes some 5 s. If it does not answer either (with R1's care), show the lost connection and let the save go on.

**R3. Two rules contradict each other, and a test contradicts #40.**
- `listOld` is "false as soon as **any** list is taken"; the test says that an older list that arrives late does not clear it. `take` in #40 accepts that older list, since the newer one failed and left no mark. The turn that failed must be kept, and only a later one clears it.
- "Four reads at most" in 11 s of 503, and "focus: one read". Both go through `syncProjects`, which goes through `retrying`: **7 reads in 8 s** when each fails at once (run, same waits). Either one read without `retrying` for focus and for the quiet timer, or other numbers. «Reintentar» also needs to say that it is working for those 8 s.

**R4. The 409 whose read fails is left out** (read). The answer of a 409 has only the number, so the work of the lab has to be asked for. If that read fails, today: «Conflicto de revisión», no choice, and every later save repeats it. With own saves this is the likeliest moment for it, since the line has just failed. Treat it as a save not yet answered: keep what was sent, and ask again.

## Should

**R5. A false choice remains:** our save lands, its answer is lost, an agent saves on top. The conflict is shown, and «la mía» writes over the agent's work, although the agent's has ours inside. `history/<our revision>` in the lab says whether it was ours; then theirs can be taken as an ordinary remote change when nothing was edited since.

**R6. The reason for the 5 s is out of date.** "The lab itself may wait 2.5 s for a file that another program holds" is true of writes. A read waits 150 ms (`disk.ts`, and line 234 of the design). The same mistake is in the notes for the rebase: "a held document is now waited for up to 2.5 s before its note, in the list too". If L0a4 gives long waits to the reads of whoever writes (above), keep the list out of them.

## Notes

- **R7. Slow machines:** the list took 1.8 to 4.8 ms for 47 typefaces, so 5 s leaves room for a cold disk. What makes it slow is a queue (R1), not the disk.
- **R8. Focus:** asking only with `listOld`, and not twice at once, is enough. Several windows ask once each.
- **R9. Server limit:** a `PUT` held for 45 s with `idleTimeout: 30` was answered (run): the lab does not cut the 60 s. The development proxy was not tried.
- **R10. Tests missing:** six connections busy; a 409 whose read fails; an event of an agent during a save that hangs; another typeface opened during one.

# Part 4. The rebase of L0b and L0c

Tried with a three-way apply on `l0a2-accept-once`, without #40. L0b conflicts in `lab.ts` and `store.ts`; L0c in those, `trash.ts`, `lettering/store.ts` and `lettering/encargos.ts`. L0b resolved by hand: types clean, 33 of 33 in `links`, `turns`, `history` and `stop`.

**B1 (must). L0c brings back what #40 and L0a4 close, with types clean.** It was written before them and swallows the failure at each place:

| Line of L0c | Taken as it is |
| --- | --- |
| `freeId`: `documents.names(root).catch(() => [])` | the projects folder counts as empty again: a typeface is replaced. In the trial without #40 it went in **with no conflict** |
| `pairOf`: `documents.read(…).catch(() => null)` | a second italic |
| `describe`: `.catch(() => null)`, twice | a false 404, and `null` after the move |
| `trash.list`: `documents.names(bin).catch(() => [])` | an empty trash |

Keep L0a4's line each time and change only the reader inside it. `documents.names` throws the bare error, so where it replaces `namesIn` the 503 and its sentence must be put back. L0a4's `absent.test.ts` is the net: run it after each step.

**B2 (must). `answerFor(root)` is in the same block as L0b's `createLocks()`.** Taking L0b's side drops it, with types clean, and the lab stops flushing the folders above a document. One test of `links.test.ts` catches it (run: 32 of 33). Without that file in the run, nothing does.

**The rest:**

| Where | What L0a does now | Wrong if |
| --- | --- | --- |
| end of `createStore` | `reads`, `writes`, `reader`; read-only refuses the writes | L0b's or L0c's `return` is taken: a read-only lab can write. `withLock`, `idle` and `documents` go in `reads`, or the type of `reader` lacks them |
| type `Lab` | has `reader` | theirs: it goes. Keep all three: `reader`, `notes`, `leave` |
| `born` | no `mkdir`; `writeWhole` makes the folders | ours whole: L0c's `making` is lost, and a typeface being born is noted as missing. Keep `making`, without the `mkdir`. #40's check of `made.id` goes before it |
| `encargos.ts`, `lettering/store.ts` | `refusing`, `ACCEPT_OUTDATED` | only the imports conflict; the types catch it |
| `trash.ts` | `makeFolder`, moves in turn | L0c's import has none of them; the types catch it |
| `stop.ts` | a save is up to three writes, each waiting up to 2.5 s | nothing breaks, but the comment of `STOP_LIMIT` (5 s, "more than a file held by another program is insisted on") is no longer true: 7.5 s. Correct it, or the number, and with it `CLAIM_WAIT` |

# For the owner

1. **Sentences of L0a4.** The design says there are none. Missing: a folder inside a typeface that cannot be read on restoring (A4); a `pair.json` that cannot be read or is damaged, with its name (A7); a proposal that cannot be accepted because a save cannot be read (A1); the projects folder that was there and is not (A2; #40's may do).
2. **`server.log.port.lab`** should not be approved as it is: P1 and P2 change what it says. It becomes two or three lines. The other four can be.
3. **A save that takes long** (R2): what is shown after some 5 s, and with which words.
4. Not a sentence: whether a damaged `pair.json` stops the family. Recommended: yes, if the refusal names the file.

## Not attacked

Windows, macOS, IPv6 and a network folder; a real browser on L0e1b, which has no code; the development proxy with a request held; the QA of A5 to its end; a rebase with #40 and L0a4 inside; the tests of L0c after its rebase; the whole suite.

---

# Second attack (L0a4, L0a5, L0d's port, L0e1b)

On the second revision of `design-L0.md`. “Run” means run on Bun 1.3.10, Linux, on `l0a2-accept-once` at `52dd2f1`; “read” means from the code or the design. None of the four parts has code, so what was run is the code of today that the design keeps or relies on.

| Part | Verdict |
| --- | --- |
| L0a4 | **Build after these changes** (S1 to S4) |
| L0a5 | **Build after these changes** (S5). The button waits (S6) |
| The rule for loops and its fixture | Build as is, with two small corrections. Not in CI |
| L0d's port | **Build after these changes** (S7, S8) |
| L0e1b | **Build after these changes** (S9) |
| The sixteen texts | Eleven change; see the end |

## The first findings: closed or not

| Finding | State |
| --- | --- |
| A1 | Closed for a damaged revision. **Half open for the folder**: when `history/` itself can never be listed, the way out in the sentence is not one (S10) |
| A2 | Closed for the paths that the design names. **Open for four others**: S1, S2, S3, S4 |
| A3, A6, A7, A8, A9 | Closed |
| A4 | Closed. The new sentence has a small error (texts) |
| A5 | Closed, but no sentence is given for a `release.json` that cannot be *moved* |
| P1 | “Use that one” is gone. **A clause is still wrong in two rows**: S7 |
| P2 | Closed for the agents. **Open for the dashboard**: S8 |
| P3 to P11 | Closed. P10 stays a condition of the merge: nothing here ran on Windows |
| R1 | Closed while the line of events lives. **Open for some 23 s when only that line dies**: S9 |
| R2, R3, R4, R5, R6, R10 | Closed on paper |
| R7, R8, R9 | Notes. R9 is still not tried through the development proxy |
| B1, B2 | Closed: the design has both rules, line by line, and asks for one more test of `answerFor` |

## L0a4. Must

**S1. The projects folder can still be made again while it is gone, and that ends the 503.** `makeFolder` is not the only one that makes folders.

- `Bun.write` makes the missing folders above a file by itself (run: with the root renamed, `Bun.write('projects/x/build/qa.json')` leaves `projects/x/build/qa.json`). `release.ts` uses it for `release.json`, `qa.json`, `fonts.css` and the specimen.
- `lettering/tools.ts` calls `mkdir(…, { recursive: true })`; the Python worker calls `mkdir(parents=True)`, twice (read). A release or a QA takes minutes, which is ample time to unplug a disk.
- `makeFolder`, as designed, never makes the root. But with an **empty mount point** the root is there, so it makes `<id>` inside it (read).
- After any of the three the folder is “there, with something”: the 503 ends, the list is `200 []`, the typefaces are 404, and creating one writes in the ghost.
- **Fix, both halves.** (a) Only whoever creates or restores a typeface may make `projects/<id>`; everybody else needs it to be there. Exports and releases go through that same door, and the worker makes only what is below `build/`, which the lab has made. (b) “Something” means a folder with a valid id, or `_papelera`. A valid id whose folder has no `project.json` and no `history/` does not count.
- Tests: the root renamed, then emptied, during a release, a QA and an export of a piece: no folder made, still 503.

**S2. Deleting a typeface drops the browser's copy before the lab has answered** (read, `components/Trash.tsx`, `remove`). It calls `forget(id)` and only then `api.deleteProject(id)`. If the answer is the new 503, `keep(id)` brings back the permission to save, but the local copy and the pending one are gone. On a 404 the same, without looking in the Trash: exactly what the new rule forbids. It works also for a typeface that is not open, which has no other copy in memory.
- **Fix:** stop its saves first (`gone.add`), drop the copies only after a 200 or when it is seen in the Trash. Put the rule inside the function that drops, so that no caller can skip it.
- Test: delete with 503, and with 404 and an empty Trash: `local/`, `open/` and `ref/` still there.

**S3. The way out in `server.error.projects.gone` makes the ghost.** “If you moved it on purpose, start the lab again”: the lab starts with the old path, finds nothing, and makes a new folder with «Lab Sans» there. The designer sees her typefaces replaced by a sample. The sentence has to name `FONTLAB_PROJECTS_DIR`. Corrected below.

**S4. A folder with another document of the same id can be written over without a conflict** (run). The design says that “a save of an older revision there is a conflict”. After a reconnection it is not. `resume` compares only when the lab's revision is **greater**; if it is the same or lower it takes that number and saves on top.

| The lab now has, under the same id | Unsaved work, then `reconnect()` |
| --- | --- |
| an older revision, another content | saved on top, no conflict, no word |
| the same revision, another content | the same |
| a newer revision | conflict, as it should |

- This is how the two stated limits meet: the disk is missing at the start, the lab makes `demo` in the ghost, somebody works on it, the disk comes back with the real `demo`. With the same number, also an ordinary save goes through: the lab compares only numbers (read).
- It destroys no file: the version written over stays in the history as its revision, if it had one there. But nobody is told.
- **Fix:** in `resume`, when the revision is not greater, compare the content with `saved`; different is a conflict. After L0d the mark of the folder in `/api/health` says it sooner: if it changed since this window opened, compare before anything is sent.
- And when nothing was unsaved (run): the other document replaces the one on screen and, 400 ms later, the copy in `local/<id>`. No snapshot is left. When what arrives is not newer than what was here and differs, put the old one in a snapshot first.

## L0a4. Should

**S10. When the folder of the history cannot be listed, “reject and ask for another” is not a way out.** `unread` holds the folder whatever the `baseRev`, so the next proposal is refused too. That case needs the other ending: check that the lab may read that folder. Two endings of one message, below.
- For one damaged revision the way out is real: a new proposal is made on today's revision, after the damage. But every proposal made before the damage is stopped for ever, one refusal each, so the sentence must hold for the tenth as for the first. It does.
- **The agent is not told why.** Only the designer accepts, so the 503 never reaches the agent; it sees “rejected”. Whoever rejects should have the reason sent along, or the agent repeats the same proposal, which is what is wanted here, or gives up. A note, not a blocker.
- Rejecting one that *had* been applied leaves it noted as rejected, and the new one may repeat the change. Hence “look whether the change is already there” in the sentence.

**S11. “Nothing at all in it” is too strict.** A `.DS_Store`, or L0d's own `.lab.lock`, which Windows does not let anybody delete while the lab has it open, makes an emptied folder count as full. Leave out of the count every name that starts with a dot. S1(b) covers it.

**S12. When the folder comes back, nothing sends the work again** (read). After a 503 the notice stays until the next edit or «Reintentar»: `saveNow` tries for 8 s, and the autosave needs a change. With a folder that comes and goes, whoever has stopped typing keeps «No se guarda» for hours. When a list succeeds after one that failed, save what is pending once. This belongs in L0e1b.

**S13. The copy is there, but nobody offers it after a reload** (read). With the folder swapped, `boot` opens the first typeface of the list and rewrites `fontlab:lastProject`. `local/<id>` and `open/<id>/…` stay in the browser with no door to them: `recover` only looks at the id that opens. Say so in the limits, or, better, offer them when the wanted typeface is neither in the list nor in the Trash.

**S14. The long waits add up.** 2.5 s is for one file. Accepting may read many revisions, and joining reads every `pair.json`, while the dashboard cuts every other write at 15 s. Give the request one budget of 2.5 s, not each file.

**Notes.**
- `makeFolder` one level at a time: two saves at once both make `history/`. EEXIST has to be taken as made, if it is a folder. Beside `links` nothing else changes: a folder that returns has another identity, or the same one and its flush is still true.
- 404 and “in the Trash” by id alone can match an older entry of the same id, after a swap or a merge of Git. Ask also that the entry's revision is not lower than the one here.
- Automatic snapshots share the limit of 20 with the ones that the designer takes. A folder that comes and goes fills it with «Sin guardar…». It is so today.
- A list that is `[]` for a moment on a network disk gives 503, and no client drops anything on it. An agent in the middle of a tool gets the sentence; nothing is half done, but for a release, which S1 covers.
- Two folders to merge by hand after the first limit: **yes, that can happen**, and the lab cannot do it. On macOS a ghost folder under `/Volumes` makes the system mount the disk under another name, so the lab stays on the ghost for good (known behaviour, not run). Safest: when `FONTLAB_PROJECTS_DIR` names a folder that does not exist, refuse to start and say so, instead of making it. That is the owner's (below).

## L0a5. Must

**S5. `server.error.pair.unreadable` tells people to repair a file by hand, which the audit has already decided against**, and it may send them to the wrong file. `docs/copy-audit/decisions/settled.md`: “Nobody is told to repair a file by hand.” Besides, `{file}` can belong to another typeface than `{family}` (a pair with nobody, and some damaged `pair.json` elsewhere), so “that typeface” has two readings, and the instruction is to delete. Corrected below: it names the file, says what goes on working, and does not say to delete.

## L0a5. Should

- `relabel`, when `build/release.json` cannot be moved: there is no sentence, and “cannot be read” would be false. The one of the lab for a folder that another program has open serves (`server.error.trash.folderLocked`).
- `restoring.json` that cannot be read on the second try: say that it stops, like any other read of `take`.
- `pair.json.unreadable`: a second damaged file writes over the first. Add the date to the name.

## S6. The button «Dejarla sin pareja» (must, if it is wanted)

What it does, as written: renames one damaged `pair.json`, if it is still damaged when looked at.

- **It can undo a good pair.** The usual cause is a merge of Git with its markers: the token is still in the file. The italic keeps its own good `pair.json`. After the button the upright has “no pair”, and with no pair nothing else is asked: creating an italic goes on, and there are two. The first is left with a pair that nobody answers, and no notice.
- **It can act on another typeface** than the one in the dialog, when the file is another's. “Dejar**la**” does not say which.
- It shows only beside the refusal, in the dialog to create or join an italic. That is right.
- It destroys nothing for good: the file is put aside, and the two can be joined again by hand (read, `tie`).

**Do not ship it like this.** First look for the half that is left: a typeface of the other kind whose token nobody answers. If there is exactly one, offer to pair them again, which repairs. Only with none, offer to leave it without a pair, and then with the name: «Dejar «{family}» sin pareja» / “Leave “{family}” without a pair”. Until then the refusal alone is enough: it stops only the italic.

## The rule for loops

- The fixture, run 9 times with the machine at a load of 7 to 12: the loops did not end in 8 (`immediate` 5 of 6, `read` 3 of 3). The defect is real, and less shy than the design says.
- **The line for `AGENTS.md` can be checked**: a reviewer looks for a loop in a test whose condition is a `let` that another function changes. Good as it is.
- **Worth committing: yes, by hand only.** It is the only proof of an odd rule, and the way to retire it. In CI, even allowed to fail, it is noise: the answer depends on the load and nobody reads a red that is permitted.
- Correct two things: it leaves a folder of 300 kB in `/dev/shm` at each run (remove it at the end), and it only runs on Linux (say so). “Ten times true” must also ask for a quiet machine: with load it gave true 1 time of 9.

## L0d's port. Must

**S7. “Or have both” is dangerous advice in two rows of the table.** The table says that every clause is true in each. It is true that one *can* have both; two labs that write in one folder lose saves (24, 15 and 20 rounds of 40, by the design's own measure).

| Row | Why |
| --- | --- |
| ordinary, on a folder that cannot be locked; the same folder | the lock is just what is missing |
| any; from before L0d, “it does not say” | the old lab holds no claim, and two checkouts of one person often share a folder |

**Fix:** offer both only when the folder is another, or one of the two is read-only. Otherwise only “stop it”. A third value in the message; below.

**S8. “For good, `PORT` in `.env`” leaves the new dashboard on the first lab** (run on a small package with the same scripts as the root, not on two real labs). The server reads `.env`; `LAB_API` in `.env` does not reach the dashboard, neither with `bun run dev` nor with `bun run web` (both print `undefined` for it; `.env.example` says as much). With `PORT=4400` in `.env` and nothing else, the new lab listens on 4400 and its dashboard goes on saving in 4317. The README row must say that `LAB_API` goes in the command every time, or `vite.config.ts` must read the root's `.env`. The second is one line and closes it: `LAB_API ?? http://127.0.0.1:${PORT ?? 4317}`, with `loadEnv` on the root.

## L0d's port. Should

- **Health must not touch the disk.** The mark is “asked each time”. L0e1b asks health to know whether the lab is alive, every 2.5 s: on a network disk that hangs, health would hang too and a live lab would be called lost. Work it out when the lab takes its claim, and again when `ids()` sees the folder come back.
- **The mark, checked.** It gives nothing away: 12 figures of a hash, no path. Where there is no birth time (`0` for `/tmp` here, run) it can be worked back to an inode number, which is of no use to anybody. A page of another origin cannot read it (`CORS_ORIGINS`); whoever reaches the port when `HOST` is open to the network already has the whole API. It does say, for good, that two addresses are the same folder: acceptable in the public demo.
- **Wrong “another”:** the same folder through two mounts, or from a container, can have another device number. The claim does not help there either. The design states it for network disks; add containers. Wrong “same”: needs device, number and birth all equal; only without birth time, across machines. Negligible, and harmless after S7.
- **README.** The section exists: “Troubleshooting” in `README.md`, **«Solución de problemas»** in `README.es.md`. The Spanish line has to name the Spanish one. The row must say: what to do for one time and for good; `LAB_API` (S8); how to write it in PowerShell (`$env:PORT=4400; …`), since `PORT=4400 bun run dev` does not work there; the agents (`mcp:config --write`, a new start of the harness); and the two dashboards that can save.
- **Windows, what CI must show before the merge:** a second `listen` on a taken port fails, with and without asking to share; a port reserved by the system ends in `port.address`, not in “in use”; the port is free again within the 6 s after the first lab is ended. By reading alone I cannot say more.

## L0e1b. Must

**S9. Two clocks contradict each other.** A line of events that is dead is opened again after 35 s (`SILENCE`, “does not change”); the lab is lost after 12 s of silence. When *only that line* dies and the lab is well, from second 12 to 35 there is nothing heard but the answers, and a request that waits its turn behind six slow ones times out: “lost”, with a lab that works. That is R1 again.
- And “12 to 15 s, whatever is being done” is not what the rule says: lost needs a *timeout*, so with nothing in flight nobody asks, and it takes the 35 s.
- **Fix:** one clock. At 12 s without a word: ask health and open the line of events again, both at once. Lost only when neither says anything within 3 s more. That covers the idle window too.

## L0e1b. Should

- **A machine that slept, or a tab that was stopped.** On waking, the last word is older than 12 s and the request in flight is past its time: both conditions are true before one ping can arrive, so “lost”, a notice, and back in 2.5 s (read). Count the 12 s only while the tab runs: if the clock jumped by more than one tick, begin again and ask health. The work is safe either way: the copy of the browser is written 400 ms after each change.
- **Background tabs.** A tab slowed to one timer a minute still gets its messages, so what was “heard” is up to date, if it is noted when the message comes and not by a timer. Say it in the design. The tab that holds the line, asleep: Chrome does not freeze a tab with a lock that others wait for ([its documentation](https://developer.chrome.com/blog/freezing-on-energy-saver)); my attempt to force it in Chromium did not stop the tab, so it proves nothing. Safari and Firefox: not known. S9 covers the case, provided that a *follower* that hears nothing opens a line of its own. That tab closed: the lock passes to the next, as today.
- **A proxy that holds back the pings** (not the development one, not tried): it is the case “without events”, two timeouts in a row. But the design says that “nothing is saved there”, which is only true of the public demo. A lab behind such a proxy does save. Keep the save going, as in the other rows, and correct the sentence.
- **`settleSent`: “the revision it was made on: it did not land, it is sent again”** must also compare the content with `saved`. The same number with another content is S4, and would be written over.
- **`settleSent`: “theirs already has ours inside” is not always so.** Another window that chose «la mía», or somebody who went back to an earlier revision, also saves on top. What the design does then is still right: it is what would have happened had the answer arrived, and ours is in the history. Nothing is overwritten without a conflict. Correct the reason, not the rule.
- **The comparison** must be of the bytes sent with the bytes stored, both without revision and date, before `sanitize`. `sanitize` on one side only can make two equal documents differ. The lab stores a typeface as it comes (read), and a piece with its defaults filled in: there, `sameContent`, which fills both.
- What was sent is kept in memory only. After a reload the pending copy becomes a snapshot that is offered, even if it had landed and somebody saved on top. No loss; say it.

**Notes.** The cost of the pings is nothing: one short message every 5 s for each browser, not each tab; agents hold no such line. `STOP_LIMIT` of 8 s: Windows ends a program some 5 s after its terminal is closed, so there it is never reached; the way of writing covers it. While the lab is alive and a save hangs, opening another typeface can still wait up to 60 s: accepted, since it is said.

## The texts, against the rules

What was wrong, by rule of `docs/copy-audit/names.md`:

- **7 and 8, quotation marks.** Text 16: “{id}” in the Spanish is **wrong**; it is «{id}». A file named in a sentence takes them too: «{file}» / “{file}”.
- **4.** Only the English *Trash* has a capital inside a sentence. In Spanish, «la papelera».
- **16.** *Recuperar* is not used; *Restaurar* is only for the Trash.
- **18.** What just happened goes in the preterite: «No se aplicó nada».
- **19.** What a person reads in English says *can’t* and *couldn’t*.
- **14.** Seconds in a sentence are a plural with the word.
- No forbidden word for its term, and nobody is blamed. «Sin pareja» is right: *pareja* is only forbidden for a pair of kerning.

## Texts as they should go to the owner

**1. `server.error.proposal.savesUnreadable`** (changed; two endings, S10)
- ES, a revision: No se sabe si «{title}» ya se aplicó, porque no se puede leer «{file}». Ahora no se aplicó nada. Vuelve a intentarlo. Si sigue igual, mira si el cambio ya está hecho; si no lo está, rechaza la propuesta y pide otra.
- EN: The lab can’t tell whether “{title}” was already applied, because “{file}” can’t be read. Nothing was applied now. Try again. If it stays the same, look whether the change is already there; if it isn’t, reject the proposal and ask for another.
- ES, the folder: No se sabe si «{title}» ya se aplicó, porque no se puede leer la carpeta «{file}». Ahora no se aplicó nada. Comprueba que el laboratorio pueda leer esa carpeta y vuelve a intentarlo.
- EN: The lab can’t tell whether “{title}” was already applied, because the folder “{file}” can’t be read. Nothing was applied now. Check that the lab can read that folder, then try again.

**2. `server.error.projects.gone`** (changed, S3)
- ES: La carpeta de proyectos no está en su sitio, o está vacía. Puede que su disco se haya desconectado o que alguien la haya movido. El laboratorio no ha borrado nada. Devuélvela a su sitio y podrás seguir. Si la moviste a propósito, para el laboratorio y arráncalo con la ruta nueva en FONTLAB_PROJECTS_DIR.
- EN: The projects folder isn’t in its place, or is empty. Its disk may have been disconnected, or somebody may have moved it. The lab has deleted nothing. Put it back and you can go on. If you moved it on purpose, stop the lab and start it with the new path in FONTLAB_PROJECTS_DIR.

**3. `projects.missing.message`** (changed: capital, and the copy is only of the typeface)
- ES: «{family}» ya no está en el laboratorio, y tampoco en la papelera. La tipografía sigue entera en esta ventana: descarga una copia antes de cerrarla.
- EN: “{family}” is no longer in the lab, nor in the Trash. The typeface is still whole in this window: download a copy before you close it.

**4. `server.error.pair.unreadable`** (changed, S5)
- ES: No se sabe si «{family}» ya tiene pareja, porque no se puede leer «{file}». No se creó ni se cambió nada, y lo demás sigue funcionando. Vuelve a intentarlo. Si sigue igual, ese archivo está dañado: no lo borres, porque puede unir una redonda con su cursiva.
- EN: The lab can’t tell whether “{family}” already has a pair, because “{file}” can’t be read. Nothing was created or changed, and everything else still works. Try again. If it stays the same, that file is damaged: don’t delete it, because it may tie an upright to its italic.

**5. `server.error.trash.entryUnreadable`** (changed: capital, marks)
- ES: No se pudo restaurar «{family}», porque no se puede leer «{file}». Sigue en la papelera. Comprueba que el laboratorio pueda leer ese archivo y vuelve a intentarlo.
- EN: “{family}” couldn’t be restored, because “{file}” can’t be read. It is still in the Trash. Check that the lab can read that file, then try again.

**6. `server.log.port.lab`** (changed, S7). `{both}` is `yes` when the folder is another or one of the two is read-only.
- EN: [font-lab] a lab{access, select, readOnly { (read-only)} other {}} is already running at {url}, {folder, select, same {on this same projects folder} another {on another projects folder} other {and it does not say on which projects folder}}. {both, select, yes {Stop it and start again, or have both: start this one with PORT=<number> and LAB_API=http://127.0.0.1:<number>. Your agents go on with the lab that their FONTLAB_URL names: to bring them here, see “Troubleshooting” in README.md.} other {Stop it and start again. Two labs on one projects folder can lose what you save.}}
- ES: [font-lab] ya hay un laboratorio{access, select, readOnly { (solo lectura)} other {}} en {url}, {folder, select, same {con esta misma carpeta de proyectos} another {con otra carpeta de proyectos} other {y no dice con qué carpeta de proyectos}}. {both, select, yes {Páralo y vuelve a arrancar, o ten los dos: arranca este con PORT=<número> y LAB_API=http://127.0.0.1:<número>. Tus agentes siguen con el laboratorio que diga su FONTLAB_URL: para traerlos aquí, mira «Solución de problemas» en README.es.md.} other {Páralo y vuelve a arrancar. Dos laboratorios con una misma carpeta de proyectos pueden perder lo que guardas.}}

**7. `server.log.port.waiting`** (changed)
- EN: [font-lab] port {port} is in use and does not answer. Waiting {seconds, plural, one {# second} other {# seconds}}, in case a lab that has just stopped still holds it…
- ES: [font-lab] el puerto {port} está ocupado y no responde. Se espera {seconds, plural, one {# segundo} other {# segundos}}, por si aún lo tiene un laboratorio que acaba de parar…

**8. `server.log.port.taken`** (only the end)
- EN: … see “Troubleshooting” in README.md.
- ES: … mira «Solución de problemas» en README.es.md.

**9. `server.log.port.address`**, **10. `server.log.port.invalid`**, **11. `server.log.startFailed`**: as they are. In 10, `{value}` goes through `logSafe`, as `{reason}` does.

**12. `proposals.alreadyApplied.toast`** (changed: tense)
- ES: «{title}» ya se había aplicado, en la revisión {revision}. No se volvió a aplicar y no cambió nada.
- EN: as it is.

**13. `server.error.requestTooLarge`**: as it is. The size goes through the format of the language, from the real limit, not typed.

**14. `app.save.slow.status`**: as it is, both.

**15. `projects.list.outdated.status`** (English only)
- ES: as it is.
- EN: The list of typefaces may be out of date: it couldn’t be read again.

**16. `lettering.typefaceUnknown.status`** (changed: marks, *can’t*)
- ES: Esta pieza usa la tipografía «{id}», que no está en la última lista que se pudo leer. Puede que esa lista no esté al día.
- EN: This piece uses the typeface “{id}”, which isn’t in the last list that could be read. That list may be out of date.

**The button `pair.forget.action`:** not to be approved as it is (S6).

## For the owner

1. **The button «Dejarla sin pareja»:** leave it out until the lab can look for the half that is left. Recommended.
2. **A damaged pair stops creating or joining an italic:** yes, as the design recommends.
3. **A projects folder that was named and is not there when the lab starts:** make it, as today, or refuse and say so? Recommended: refuse. It is the only thing that stops the ghost folder, and with it two folders to merge by hand. It costs one step to whoever begins with a new folder.
4. **The texts above.**

## Not attacked

Nothing on Windows, macOS, Safari or Firefox; no network disk; no real unplugging (the folder was renamed); no release under way while its folder goes (only `Bun.write` alone was run, the rest is read). `alive.ts` and `settleSent` do not exist yet: what is said of them is of the design.

# Third attack (L0f, home.ts, mendPair, the clock)

On the third revision of the design. **Run** means run on `l0a2-accept-once` at `52dd2f1`, in temporary projects folders, or in Chromium; **read** means from the code or the design. None of L0f, `home.ts`, `mendPair` or `alive.ts` exists yet: what is run is the ground they stand on.

## S1–S14, on paper

- S1 closed: `home.ts`. No writer of the lab is missing from its table; its sentence about the scripts is wrong (T5).
- S2 closed: `stopSaving` and `dropCopies(entry)`.
- S3 closed: question 2, and text 5 names `FONTLAB_PROJECTS_DIR`.
- S4 closed for the saves by `PUT` and for the reconnection. **Open for accepting and restoring** (T1) and for a lab that went back (T2).
- S5 closed: nobody is told to repair a file.
- S6 closed: the button is gone. What replaces it can still make a wrong pair (T3, T4).
- S7 closed: `{both}`.
- S8 closed in the usual cases; two are left (T12).
- S9 closed: one clock. It brings T6 and T9.
- S10 closed: two endings.
- S11 closed: names with a dot do not count.
- S12 closed: what is pending is saved once, when the list is back.
- S13 closed: the copy opens, with the notice.
- S14 closed: one limit for each request.

## Musts

**T1. Accepting and restoring still write over another document (L0f).** The mark protects `PUT` only. Accepting a piece compares `seen`, a number, and then replaces the whole piece. Restoring a revision goes through `update`, which compares nothing. *Run, through the store:* the file changed for another with the same number, then:

    piece accept over OTRA: now AGENTE | OTRA anywhere on disk: false
    restore over OTRA:      now Mine   | OTRA anywhere on disk: false

The other version is in no file of the typeface afterwards, history included. This is also an agent's work going over another document: the agent proposes, the designer accepts by number.
*Fix:* `accept` (typeface and piece) and `restore` take `basedOn` too, compared inside the turn; another mark is the 409 of a save, and goes through `meet`. Automatic mode has no browser: it applies its patch on whatever is there. Say so as a limit.
*Tests:* the two above.

**T2. “Unless the lab's own history has it” is wrong when the lab has gone back (L0f).** A Git checkout or a backup can bring back an older `project.json` and leave the newer files of `history/` in place. *Run:*

    here rev 5, lab has 3 | history/5 is the same work | the list shows [3, 2, 1, 0]
    two saves later, history/5 holds other work

By the rule, `history/5` equals what was here, so it is “an ordinary step forward”: the screen goes back two revisions with no snapshot and no notice. The list of revisions does not show 5, and the second save writes over it. Then what was on screen is nowhere.
*Fix:* the history counts only if the lab's number is **higher** than the one here. Equal or lower: always a snapshot. And if the history cannot be read (not said in the design), a snapshot as well: one too many loses nothing.
*Also, in the server:* `saveWithHistory` says that nothing is ever replaced by something kept nowhere, and here it does replace `history/<n>.json`. A save should not write over a revision with other content. Taking the next free number would do it, but check it against `appliedIn`. It may be its own PR.

**T3. A family name is not proof (`mendPair`, second row).** An upright «Lab Sans» whose damaged file shows no token, and a loose italic «Lab Sans» whose own upright was deleted for good: exactly one candidate, same name, and the lab ties two typefaces that never were a pair. Creating the real italic is then refused, “because now it is known that there is one”. (Read: nothing makes names unique, and the first typeface of every new folder has the same one.) It also contradicts question 1, which promises the owner that it is rebuilt “solo cuando la otra mitad demuestre cuál era”.
*Fix:* drop the row. With no token the lab stops and names the candidate; the person joins them, one step, by the way that the design already has.

**T4. A copied folder hides the real italic (`mendPair`, “a token that nobody answers”).** *Run up to the point where `mendPair` would start:* an upright with its italic; the upright's folder copied by hand under another id; then the upright's `pair.json` damaged by Git's marks:

    the italic's token is still written in the damaged file: true | the italic is answered by: copia

The italic is answered, so it is not a candidate. There is none, every other pair could be read, and the third row says “nobody claims this typeface”: the file is put aside and a **second italic** is made. That is the defect this section exists to stop.
*Fix:* before the third row, look for the token of **every** pair in the damaged file, answered or not. If one is there and it is answered, stop and name it.

**T5. Without `parents` in `worker.py`, CI goes red.** Five scripts and a fixture send the worker an `outDir`, and `scripts/ci-build.ts` first deletes its own and relies on the worker to make it. *Run with that one change, in a clean checkout:*

    FAILED: build_release: FileNotFoundError … out/ci/demo

The scripts are `ci-build`, `slice`, `contract`, `deco-release` and `cubierta`; `fidelity.ts` and `fidelity.fixture.ts` send one too. Those whose parent folder already exists go on working.
*Fix:* the scripts make their folder before asking, in the same commit; or the worker refuses only when the **parent** of `outDir` is missing and the lab sends a flag. The first is simpler. The table's line “the scripts write in `out/`” should say that they do it through the worker.

**T6. Every tab opening its own line of events uses up the browser's connections (`alive.ts`).** “A tab that does not hold the line opens one of its own.” *Run in Chromium, HTTP/1.1:*

    5 tabs with a line of their own; health from another tab: ok, 3 ms
    6 tabs with a line of their own; health from another tab: TimeoutError, 3000 ms

With six tabs open, one line that dies leaves six lines and no connection for anything else: no save, no list, no health. The pings arrive, so the lab is “alive” and nothing says what is wrong; a save waits its 60 s. Nothing in the design closes those lines. It is what sharing one line was made to prevent.
*Fix:* a follower never opens a line. At 12 s it asks health, and asks the tab that holds the line, by the channel, to open it again. If that tab does not answer, one follower takes over, by a lock, and only one.
*Test:* six tabs, the line dead: one line at every moment, and a save goes through.

## Shoulds

**T7. A copy that is right looks like another version (L0f).** The copy in `local/<id>` is written when the work changes, with the number of before the save, and not again after it. *Run:* after an ordinary save the lab has revision 6 and the copy has the work of 6 under the number 5. If the window then closes without its last write, and an agent saves 7, `history/5` is not that work: a snapshot and text 2, though the lab has it in `history/6`. A false notice, and one of the 20 places.
*Fix:* write number and mark of the copy again when the save is answered; and look in the history from the number here up to the lab's.

**T8. An ordinary event can bring another document (L0f).** The file is changed underneath, then an agent saves on it: the event has a higher number, so it goes the old way, with an undo and no snapshot. A reload loses it. If the number is equal or lower, `applyRemote` ignores the event and the window shows the old document until something is edited (read).
*Fix:* the event carries the mark of the document it was made on. If it is not the one here, `meet`.

**T9. A dead line is not noticed while the designer works (`alive.ts`).** Any answer counts as heard, and the previews answer all the time. So the 12 s never come, the line is not opened again, and «En vivo» stays while an agent's changes do not arrive. The same in a hidden tab that holds the line: its ticks come late, and each one starts the count again.
*Fix:* one clock for “lost”, as designed; and the line of events is opened again when **the line** has been silent for 12 s, whatever else answers. That does not bring S9 back, since it never says “lost”.

**T10. An identity that changes by itself (`home.ts`).** Some network disks and container volumes give a folder another number each time they are mounted or asked (not run: there is none here). Each change means `project:changed` to every window, and a save during which it changes is a 503; if it changes at every question, nothing is ever saved, with the work intact and a sentence that does not explain it.
*Fix:* when the identity differs, compare the claim before beginning again. `.lab.json` gets a random value for this run; if it is still the one this lab wrote, it is the same folder and only the identity is updated. That file is L0d's, so it is not new in the saved projects.

**T11. A swap in the middle of a write (`home.ts`).** The identity is asked just before the **document** is placed, but `history/<n>.json` is written before that: over the other folder's own revision `n`, if it has the same id. A release asks once and then writes by path for up to minutes: it leaves the fonts of one folder in the `build/` of another. (Read.)
*Fix:* ask before the history too, and before `release.json`; if it changed, 503. The fonts are made again by any release.

**T12. `PORT` can still differ in two cases (S8).** *Run:*

| | Server (Bun) | Dashboard (`loadEnv`) |
| --- | --- | --- |
| `PORT=` left empty | `""`, which is 0: any free port | `http://127.0.0.1:`, port 80 |
| `.env.local` 4500 and `.env.development` 4600 | 4500 | 4600 |
| `.env` and `.env.development` only | 4600 | 4600 |

So the limit is not only `vite preview`. *Fix:* empty means not set, in both halves; and the limit says “`.env.local` together with `.env.development`”. Also, `scripts/mcp-config.ts` reads only `.env`: with `PORT` in `.env.local` or in the shell it writes the wrong address for the agents.

**T13. “0 differences” (text 1).** The count does not see everything that makes two documents differ. *Run:* a master more or less, an instance less, or notices accepted: 0. The notice would say that there is another version with “0 diferencias”. The corrected text is below. The two cases that exist today have the same defect.

## Notes

- **The mark holds.** *Run:* the mark of what a piece's save answers is that of the next read. Spaces and line ends do not count. Another order of the keys does change it, and so may another version of the lab: `meet` then compares the work, and since it compares text, another order of keys in the file is still a false conflict. It asks one question too many and loses nothing. Say it under “Not covered”.
- **Cost.** 3.1 ms for 707 kB with the `JSON.stringify` included; the 0.65 ms of the design seems to be the hash alone. The list and the events do not need it. No objection.
- **Agents, L0f and LA.** `apps/mcp` has no `PUT` and no `baseRev`: its tools run in the lab. L0f adds a header and an optional field to a route that LAd's keys do not use. No contradiction with #43–#47 found (LAd read; the others by their routes only).
- **A proposal made on another document with the same number** is not shown as out of date: it keeps a number. The mark in the proposal would close it, and is a new field in a saved file: the owner's, and not needed for T1.
- **An older dashboard still open** sends no `basedOn` and is as unsafe as today, until it is reloaded. Said in the design.
- **A tab asleep, one clock:** a hidden tab whose ticks come once a minute starts its count again each time and asks health. It is never “lost”. Harmless.
- **The gap that the design states** (a dead line and six requests over 15 s): not in ordinary use with one or two tabs; a release and a QA are one request each. T6 is how it would become ordinary.
- **A marker for an empty mount point.** `.lab.lock` stays in the folder after the first run. It cannot tell an empty mount point from a new folder, but it can tell an **emptied** folder from both, at no cost. For the rest, with the variable set and the folder empty, a line in the terminal saying that it is empty and gets «Lab Sans» is enough. No new file.
- **`pair.json.unreadable-<date>`** is never read again and does not pile up: one for each repair. Git sees it, so it can be committed by mistake. Acceptable, and the design says it.
- **The exception for Git's marks** is sound once T3 and T4 are in: with the token as the only proof, nothing is guessed.

## Verdicts

| Part | |
| --- | --- |
| L0f | Right idea, and first in the order. **Not to be built before T1 and T2**; T7 and T8 in the same PR |
| `home.ts` | **Good, with T5.** T10 and T11 before the merge |
| `mendPair` | **Not as it is:** T3 and T4. Both make it smaller or stricter |
| `alive.ts` | The one clock is right. **Not with a line for each tab** (T6); T9 with it |
| S8 | **Good**, with the empty `PORT` |

## The owner's list

Safe to show after **one change**, text 1:

- ES: El laboratorio tiene ahora otra versión de esta tipografía (revisión {revision}), que no viene de la que tenías aquí{count, plural, =0 {.} one {: # diferencia.} other {: # diferencias.}}
- EN: The lab now has another version of this typeface (revision {revision}), which doesn’t come from the one you had here{count, plural, =0 {.} one {: # difference.} other {: # differences.}}

Three entries are true only if the design changes, not their words:

- **Question 1** promises proof: true with T3.
- **Question 4** promises to ask if the content does not match, and a snapshot if nothing was unsaved: true with T1 and T2.
- **Text 7** names «Emparejar con su redonda…». The button says «Unir con su redonda…» today: the new name, already decided, has to be in the code before L0a5 or with it.

The other texts, as they are.

## Not attacked

No network disk, container volume, Windows, macOS, Safari or Firefox. No real unplugging, and no release under way during a swap. The branches of LA were not run together with this one.
