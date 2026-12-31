# Breaking "a blocked release says why with a code"

Read against `main` f9d314f, with the three patches applied one after another in a worktree of my own. *Run* means I ran it on both sides; *read* means I only read the code.

## Verdict

| Pull request | Verdict |
| --- | --- |
| **A** | **Build after these changes**: the inner codes in `main`'s style (6), and another name for the glyph names of `drawings-empty` (3). No wording changes: 76 results compared, none differs. |
| **B1** | **Build after these changes**: `blockOf` must check what it accepts (4), and its five audit reasons must move out of B2's patch. The owner should know what it leaves in English (5). |
| **B2** | **Build after these changes**: a limit on how long the check may take (1), and a manifest that lists no files must not count as whole (2). |

Nothing found loses or damages saved work.

## Says something untrue, or answers worse than `main`

### 1. B2: a stop can wait for ever on a disk call (real; needs a disk that hangs on some files)
- `earlierOf` calls `standing`, which calls `whole` **without** `leave`. The rule in `builds.ts` is: "from `signal` on nobody waits for the disk".
- *Run*: `disk.stat` never returns for one font file of the earlier release.
  - Blocked release: `main` answers at once. B2 had not answered after 3 s.
  - Stopped release: `main` answers «Se detuvo el release… sigue intacto». With B2 neither the stop nor the release had answered after 3 s, and nothing in the code ends that wait.
- `main` is not free of this: it reads `release.json` with no limit. If the whole disk hangs, both wait. B2 goes from one call to one per file.
- Slow disks: the calls go one after another. *Run*: 20 files gave 21 `stat` calls where `main` makes none; at 40 ms each, over 400 ms more. A real family of one axis has 14 files.
- **Change:** race the check against a short limit (one second, say) and count "no answer" as "say nothing". Ask for the sizes together, not in turn. One place, `earlierOf`, covers all three callers.
- **Test:** `disk.stat` never returns for one file; a blocked and a stopped release both answer, without the sentence.

### 2. B2: it still says "intact" with nothing there (real only with a damaged or hand-edited manifest)
*Run*, with `release.json` alone in the folder:

| Manifest | Answer |
| --- | --- |
| `files: []` | «sigue intacto», `earlier: { rev: 7 }` |
| no `files` | the same |
| a `name` that leaves the folder (`../../romana/project.json`) | the same, if the size matches |
| `files` is a text | silent, correct |

- The lab never writes the first three itself.
- **Change:** no list, or an empty one, is "no". The name that leaves the folder only reads a size and gives nothing away: leave it.

### When it is silent though the release is there
- *Run*: a `stat` refused with EBUSY gives silence. `main` said the sentence. The design chooses this and it is the safe side.
- Windows: an open file normally still answers `stat`, so an antivirus should rarely cause it. Not tried on Windows.
- *Read*: a stopped release answers outside the queue of its typeface. If another release takes its place between reading the manifest and asking for the sizes, the sizes do not match and nothing is said. Rare, harmless.

### What holds in B2
*Run*: file missing, file cut short, a folder in the place of a file: silent, correct. Only `build.prev` there: said, correct. Same size with other content: said, as the design admits.
- The first draft's fault is mended. `standing` catches everything, and `full-disk.test.ts` passes (5 of its 18 tests are skipped for root, as here). A failed release keeps its own reason, code and `again` with the earlier files whole or missing.
- The pair: both halves are in one manifest (*read*), so one half's files gone means silence.
- **The design is wrong on one point:** `fonts.css` and `specimen.html` **are** in `files`. *Run* with a real release: they are the last two of 14. Deleting only the specimen removes the sentence. That is right, but the owner's text must not say they are not looked at.
- A stopped answer still carries `release` when the sentence is gone, so data and words disagree. The dashboard does not use that stop today. Minor: say it in the type.

## Wrong on a reachable path

### 3. A: `letters` means two things
- `letters-missing` gives characters (`ñ`, `Đ`). `drawings-empty` gives glyph names. *Run*: `ntilde`, `uni0394`, `AE`.
- A second reader cannot tell which it has, and would print "ntilde" as a letter or look for a glyph called "ñ".
- **Change now, while nobody reads it:** `drawings-empty` carries `glyphs`. The Spanish sentence does not change.

### 4. B1: `blockOf` trusts the code
*Run* on `blockedText`:

| Answer of the lab | What the page would show |
| --- | --- |
| `letters-missing`, `data: {}` | it throws; the page shows a `TypeError` text and not the lab's sentence |
| `place-unknown`, no `reason` | it throws |
| `place-unknown` with an inner code this page does not know | «Release bloqueado: **undefined**» |
| a `half` it does not know | «por la redonda», which is false |
| `earlier: {}` | «(rev undefined)» |

- The third is reachable: a tab left open while the lab is updated. The design promises that an unknown code keeps the server's sentence, but only the outer code keeps it.
- **Change:** `blockOf` checks the fields each code needs, the inner code included, and returns `undefined` otherwise. A `try` in `blockedText` is not enough: the third case does not throw.

### 5. B1 mends one door of two
- The same fault is told in English, without a code, when the page **saves**. *Run*: open a typeface whose file has `wgth` for `wght`, change its designer, save: 400 «invalid project: master "light" has no place on the axis wght, and it names wgth…».
- «Generar release» saves first (*read*, `actions.ts`), so with an unsaved change the card shows that English one and never B1's.
- Not a reason to stop B1. It is a named follow-up: the door already has the same note, so it can send it as `code` and `data`, and the page can use `placeReason`. Tell the owner that B1 covers a release with everything saved.

## 6. One shape, one style
- Outside, it agrees with `main`: `error` and `code` have the same names, `code` is kebab-case, the extra fields go at the top level through `HttpError`. No code is also one of `FAILURES`. No other 4xx of the lab has a `data` field, so `refusalOf` picks up nothing else (*read*).
- **I found no reason against your ruling.** Suggested names: `place-missing`, `place-unknown-axis`, `place-taken`. `refused.masterPosition` is also false for an instance, which gets it too.
- What it changes in the draft:
  - `problems.ts`: the type, `placeNote`, `sayPlace`.
  - `apps/web/src/lib/blocked.ts`: the three cases.
  - Four test files: `places.test.ts` of the engine and of the server, `blocked.test.ts` of lettering and of the page.
  - The notes in `decisions/engine.json`, `web.json` and `lettering.json` that say "returns code `refused.…`". The decision **ids** stay, and so do the texts and the inventory.
- Do it in A. After B1 it would cause the «undefined» of finding 4.

## A's promise: "no wording changes" holds
I ran one script through the real route on `main`, on A and on A+B1+B2, and compared the 76 results by program. Three rows come from a second script that ran on `main` and on A+B1+B2 only; they say so.

| Sentence | Cases | `main` against A |
| --- | --- | --- |
| Drawings empty | 1, 2, 30, 31 glyphs, each with and without an earlier release | equal |
| Letters missing | 1, 30, 31 (compared on A+B1+B2, whose server sentences are A's) | equal |
| Canvas empty | with and without an earlier release | equal |
| Place unknown | nine faults of a master or an instance, with and without an earlier release | equal |
| Stopped by the other half | 1 and 2 empty drawings and a place, each for «cursiva», «redonda» and its own | equal |
| Italic not slanted, upright slanted | both | equal |
| Release that was stopped | files whole, and one gone | equal |
| Release that failed (500) | no earlier one, and one whole (compared on A+B1+B2) | equal |
| The door, 400 | four faults, sent, and saved from a file that has them (compared on A+B1+B2) | equal |

- QA of a blocked family gives the same status and sentence as its release in every case above.
- The 409 thrown inside the `try` gets its full stop and last sentence as before.
- The agent inside the lab passes on only the message (*read*): equal. Through MCP the text is equal (*read*).
- Kept faults of `main`, not of A: «faltan 1 letras», «esta letra… Dibújalas», and a list of 31 empty drawings cut at 30 with no «…». B's data makes them easy to mend later.

## Is the data enough?
Yes for the count, the half, the axis (tag and name), the stray tag, the master at the default and the earlier release, once 3 is mended. Two notes:
- `earlier` is not in MCP's `structuredContent`, though the sentence inside `error` speaks of it. A program there would have to read it from prose. Pass it on: one field.
- "Has no place" may mean that the file holds `"400"` as text or `null`. `place-missing` comes **only** from those, because a place that is simply absent is filled in on reading. The data does not say so. Minor.

## The door (#86)
Same status, same sentence, no new field: four faults *run* on both sides. `projectProblem` goes through `sayPlace`, so the two cannot drift.

## The copy audit
- *Run* on each step: `extract --strict` passes on all three. No row is without a decision, none is an orphan. A stays at 3773 rows, B has 3779.
- `check.ts`: A clean, **B1 alone 5 errors** (its reasons are in B2's patch, as the design says), B clean.
- No sentence of the block falls into "text of an exported file". One leaves it, rightly: «El release anterior…» was `export`, for a person, `persisted`; now it is `error`, for both, not persisted.
- The new rule is the same trap turned round: `/./` makes **any** text in the two `blocked.ts` an error. Fine while they hold only sentences. Say so in the comment.

## The cut and the order
- **A is invisible to the designer.** An agent through MCP gets a new `structuredContent`; its text is the same. I would call A internal.
- **#90:** no source file of the app is shared. `scripts/copy-audit/lib/rules.ts` is, and it merges by itself. Conflicts: `extraction-summary.json` with A, and also `inventory.json` with B1. Both are generated.
- **"The page that breaks":** its pull request C changes `apps/web/src/lib/api.ts`, and so does B1. Other lines, but the design's "no source file is shared" is not true.
- **#60 (`origin/rescate`): not "a few lines".** It is 644 commits behind and already conflicts with `main` in 59 files, with 7 conflicts in `release.ts`. A adds one file (`decisions/lettering.json`) and one conflict in `release.ts`: `releaseProblem` and `pairProblem`. The `catch` of `build` was in conflict already. **A should go first**; waiting for #60 saves nothing.
- Order: A, then B1 and B2 in either order once the audit reasons are moved.

## B1's sentences
- They are one rule: a start made from `kind`, `name` and `axis`, and an ending for each of three codes. Not five special cases.
- They match the audit's final text except «master», the axis by its tag, and a comma before «y nombra».
- **Untrue in one case**, *run*: a master with `wght: "400"` as text beside a leftover tag of a removed axis (`GROW`). It says "correct the name of the axis"; the cure is the number. Only by hand-editing a file. The English has the same limit. Minor.
- **«Ponle un número» and «Corrige el nombre del eje» name something the dashboard cannot do.** I found no control that changes the place of a master or an instance (*read*). The file has to be edited, or an older revision restored. The words are already decided in the audit, so this is for the owner: accept them, or add where it is done.
- An empty name gives «el master «»». Minor; the id is in the data.
- English: the page has none yet; the decided one says the same as the Spanish.

## Not checked
- Windows and a network disk: the hang, the slow disk and EBUSY were made by replacing `disk.stat`.
- A real MCP client reading `structuredContent`; the design's MCP and card tests are still to be written.
- The card in a browser. I tested the function, not the screen.
- A release replaced by another lab in the middle of the check: read only.
- `builds.test.ts` and `italic.test.ts` were not run. `stop`, `full-disk`, both `places` and both `blocked` were, all passing on the last step, and both type checks are clean there.
