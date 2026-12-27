# Copy audit: files that do not conflict, checks that see. Second revision

Base `main` at f1066fe. It answers `break-audit-infra.md`: its four musts and its shoulds are taken. The first revision is below, and in `design-audit-infra.before-r2.md`; where they differ, this one stands. A1 is built (last section of this revision). A2 waits for the owner.

## Two pull requests

| | What | Open branches | Waits for the owner |
|---|---|---|---|
| **A1** | The tools: extractor as a function, a check for decisions on another row, `figures.ts --against`, `settle.ts`, checks that write nothing, tests under `scripts/`, and the CI step for texts and decisions (A1b) | nothing to do | no |
| **A2** | The generated files leave git | one merge of `main`, once | yes: (a) or (b) |

Both are internal. Nobody who uses the lab meets them.

## The owner's choice, for A2

**(a) The four generated files leave git.** *Recommended.*
- Sees: in each pull request, a table with every text added, removed, moved or reworded, with today's text, the English and the Spanish.
- Loses: the full list of texts to browse and search on GitHub, until PR 10 commits it once. Before that, one command writes it in 7 s.
- Costs: nothing to regenerate or merge.

**(b) `inventory.json` stays, without `line` and `col`; the other three leave.**
- Sees: the same table, and the list on GitHub, with changed rows in the diff.
- Loses: the line of each text in that list; the file and the component stay.
- Costs: a 3 MB generated file, and a run of the extractor after each change of a text. With `settle.ts`, as many conflicting pairs as (a), by the attacker's measure.

A1 is the same for both. In A2 the choice moves one file from one list to another.

## M1. A decision on another row

Keys stay as they are. The rows of a repeated text have the keys `…`, `…~1`, `…~2` in the order of the file. A use added above the others renames them all, and then every key has a decision, of another row.

- `--strict`: when a key of a repeated text lacks a decision, or a decision lacks its row, it prints **every** row of that text: line, component, code and decision.
- `check.ts` pairs the rows of each repeated text with those of the merge base, by the code of the line, the component, the context and the texts around it. It fails when a place holds what was decided for another row. Rewording a decision, or giving two rows the same one, is not a move.
- What it cannot tell apart is a warning with the lines to look at.

**Should stable keys follow, as their own change? No.**
- Nothing in a row is both unique and stable. Component and context are ambiguous in 15 of the 47 groups whose decisions differ; adding the neighbours makes them unique, but neighbours change.
- It would rename up to 138 rows in those 47 groups (465 rows in all 183 repeated texts), in `decisions/` and `unseen.json`, under every open branch.
- From PR 10 the texts leave the code and each message has its `id`, so the problem ends by itself.

## M2. Rows a reviewer can read

`figures.ts --against <commit>` prints the table. The other side is read **from git**: the compiler gets the files of the commit instead of those on the disk, with the dependencies already installed. No second checkout and no second `bun install`.

- Checked: the inventory made this way is identical, byte for byte, to the committed one at both ends of 24 comparisons between commits of `main` and open branches.
- Checked: in a clone of two commits (`--depth 2`), `--against HEAD^1` works, in 17 s. In a pull request CI checks out the merge, whose first parent is the base.
- Limit: both sides are read with this folder's rules. If a change edits a rule, the texts it touches are warnings.

## A2, once the owner chooses

**Files.**
- `.gitignore` and `git rm --cached`: four files in (a), three in (b).
- `check.ts`: stops comparing the files that left, and fails if git tracks one.
- `scripts/copy-audit/tracked.test.ts`: the same, as a test. It fails today. Resolving a merge with `git add -A` brings the files back, and this is what stops it.
- `settle.ts`: takes the files that left out of the merge instead of naming them. A branch that does not settle conflicts on GitHub, so it cannot come in unnoticed.
- `scripts/copy-audit/settle-figures.ts`: the migration's rule. In the four documents, where a branch changed only numbers, it takes `main`'s. It is a separate command, run once, and is deleted when the open branches are in.
- Documents: figures dated "at f1066fe"; the link to `reconciliation.md` becomes the command.

**The CI step** is already there from A1b, on ubuntu only, with its base and its end date. A2 changes its command to:

```yaml
run: |
  bun scripts/copy-audit/figures.ts --against HEAD^1 >> "$GITHUB_STEP_SUMMARY"
  bun scripts/copy-audit/check.ts --against HEAD^1
```

| Blocks | Warns |
|---|---|
| a text without a rule or a decision; a decision without a row | the walk: a text without an explanation, a row without a reason, a reason nobody needs |
| a decision on another row of its text | rows of a repeated text that cannot be told apart |
| a key written twice | `findability.ts`, `spanish.ts` |
| a generated file tracked by git | |

The walk only warns because it is a recording: rewording a text it recorded leaves the old one without an explanation until somebody walks again, an hour with Chrome.

**In `plan.md`, PR 10** (M4): first run `extract.ts` and `reconcile.ts`, and commit both results as the frozen record. Only then may `convert.ts` read them. Remove the CI step in the same pull request (A1b already writes this in the plan); PR 11's gate takes its place.

**What each open branch does, once.** Branches merge, never rebase; `settle.ts` refuses to work inside a rebase.

```sh
git merge origin/main || true
bun scripts/copy-audit/settle.ts
bun scripts/copy-audit/settle-figures.ts   # only for A2's migration
bun scripts/copy-audit/check.ts            # then git commit
```

A stack goes from the bottom up. Merge A2 at a quiet moment, since it stops every open branch.

**Way back.** Revert, run the two tools, commit the files. No decision is touched.

| Task | Model | Output |
|---|---|---|
| `tracked.test.ts`, seen failing | Sonnet | the failure, pasted |
| Files, `check.ts`, `settle*.ts`, documents, the step's command | Sonnet | the diff |
| Settle the open branches in a scratch clone; compare every entry | Opus | 0 lost or altered |
| See the step red with a decision on another row, then green | Haiku | links to the runs |
| Standard checks | Haiku | output |

## A1, as built on f1066fe

Patches, in this order: `A1-tests.patch` (4 new files and `scripts/test.ts`), `A1-change.patch` (11 scripts, 4 documents). There is no `A1-audit.patch`: both generators give the four committed files byte for byte, `--explain` prints the same for the two files compared, and `identity.ts` is identical. Runs: `a1-failing.txt`, `a1-passing.txt`.

**On `main`, seen failing.** A use added above two others, two equal lines swapped, and a key written twice all end `--strict` with exit 0. `reconcile.ts --check` finds a wrong file, writes over it and ends with exit 0. With A1 the four stop, and the message names the row and both decisions.

**What differs from the paper**
- `--against` takes a commit, not a folder.
- `extract.ts` and `reconcile.ts` export `run(args, tree, write)`, so a test gives them a small repository in memory and a `write` that throws. The 24 tests take 6 s and never read the real sources' texts, which change.
- `figures.ts` pairs repeated texts by place too. By key it named the last use as the added one, which is M1's mistake again.
- If a rule changed since the base, that text is a warning. Judged with the wrong rules, `l4b` gave three false moves.
- In A1 the generated files are still in git, so `settle.ts` names them with the command that makes them, and exits 1. `check.ts` fails when one is out of date; that goes in A2.
- `reconcile.ts` lists sources with git, not with `Bun.Glob`. All paths go through one function, and a test forbids `Bun.Glob` in the audit's tools.
- A file in conflict is listed by git once per version; the extractor now reads it once.
- `findability.ts` and `spanish.ts` are warnings in `check.ts`, by your list of what blocks. Alone, they still fail.
- `plan.md` told branches to rebase; it now says merge, and has a rule for texts used more than once.

**Measured**
- 24 comparisons, 15 open heads against their base and 9 steps of `main`: 0 decisions reported on another row. 15 of them give 1 to 4 warnings, all on texts whose base lacked a decision or whose rule changed.
- The 15 heads merged with `main` plus A1 and settled: 0 of about 3,830 entries lost or altered in each. A1 itself adds no conflict. Left for a person: `Lettering.tsx` in the three old `l4*` heads, `mcp/src/index.ts` in `lac` and `lad`.
- `check.ts` takes about 80 s here; one minute of it is the walk.

**Mutations.** 27 tried on the final tests, 27 caught. Six survived earlier rounds and got a test: equal rows that cannot be told apart (two), a base with other rules, two decisions swapped without their uses, the last line break of a file, and the same message in two files.

**Not run**
- Windows and macOS. A1 makes `bun run test` run the TypeScript 7 parser on Windows for the first time: look at that job before merging.
- The whole test suite, by the rule; only the three new files.
- `spanish.ts` without `--check`, which would write its dated list again.
- `walk.ts`, `agent-surface.ts`, `measure.ts`: not touched.

**Known limits.** A file renamed with its texts changes every key, and the place check does not follow it; `figures.ts` shows those rows as moved. Two equal lines with equal neighbours are a warning, not an error.

**Way back.** Revert the pull request. No decision, reason or generated file changes in it.

### A1b, on the built head 9f0b712

The builder removed the line that turns a moved decision into an error, and the 24 tests still passed. Patches: `A1b-tests.patch`, then `A1b-change.patch` (`check.ts`, `lib/places.ts`, `ci.yml`, `plan.md`). Runs: `a1b-failing.txt`, `a1b-passing.txt`, `a1b-demo.txt`, `a1b-prs.txt`, `a1b-mutations.txt`.

**1. `check.ts` is tested.** It exports `run(args, tree)`; the commit, the other tools and the exceptions can be given by a test. Nine tests assert the exit code and the sentence for each thing it blocks and each thing that only warns. The small repository of the tests now has the lines the rules' tables name, so a good tree gives exit 0.

**2. The builder's five.** All five pieces of code stay, each with a test:
- moved decision not an error: `check.test.ts`;
- a file listed once per version during a conflict: without it the extractor reads the file up to three times;
- CRLF: `.gitattributes` prevents it, but not for a file an editor saved that way; positions and texts would differ;
- a moved decision told twice in `figures.ts`;
- `--take ours` without a key: it settled as if nothing had been asked.

**3. Ruling: the CI step goes into A1.** A check nobody runs does not close the hole. `check.ts --decisions` is the part that does not depend on the owner's choice: a rule for each text, a decision for each row, no decision without a row, no key twice, no decision on another row. It does not look at the generated files or the walk, and takes 10 s instead of 90.

- **Where:** a step of `lab`, on ubuntu, after the type checks. `ubuntu-latest` is a required check of `main` (read from the branch protection), so it blocks from the day it lands.
- **Base:** `HEAD^1`, with `fetch-depth: 2`. In a pull request CI checks out the merge, whose first parent is the base branch, also in a stack. On a push to `main` it is `main` before the merge. Run in a clone of two commits: it passes on A1 itself, and stops both cases.
- **End:** the step says it lives until PR 10, and `plan.md` tells PR 10 to delete it.
- **Why not in `--strict`:** it would need the base and a second extraction in every local run, and would say nothing where the base is missing.

**A way through, found on the way.** Putting a misplaced decision back looks the same as misplacing it, so a check that blocks would have blocked the repair. `MEANT` in `lib/places.ts` lists the rows that change on purpose, with the reason. It is empty today. A line that has done its work gives a warning until it is deleted.

**The open pull requests**, each merged with `main` + A1 + A1b, settled, and checked against its base:

| PR | Result |
|---|---|
| #43, #44, #45, #50, #51, #52, #54, `l0f` | pass. #50 warns about two texts, because it changes a rule that skips them |
| #46, #47 | depends on the merge by hand of `apps/mcp/src/index.ts`, which conflicts with `main` already. Taking the branch's side loses texts of `main`: 9 errors. Keeping both sides leaves 2 rows without a decision. Both are right: whoever merges has to decide them |
| #31 `limites` | red: 3 texts without a decision. Right: it is older than the audit |

No false alarm, and no decision on another row. A pull request that conflicts gets no CI run until it is merged with `main`, and those in a stack get the step when their base has it.

**4. Records.**
- `a1-failing.txt` is made again from the patch: `settle` 9 of 9 fail; `places` and `tools` stop at an import.
- `spanish.ts --check` prints `unknown words (186)` on `main` too. It is a notice, by design: no list says yet what those words are. Its exit code is 0 because the dated list is no longer compared.
- The header line of `spanish-in-code.md` is intended. It said `--check` fails when the file is out of date, which is no longer true.
- `l4m-undo-that-save` was level with `main` at 8f359f5, when it was measured. It is 11 commits behind f1066fe.

**Mutations.** 27 on the final code, the builder's five and 22 of mine, all caught. One of mine survived a first round (`--against` ignored when a merge base exists) and its test was corrected.

**Limits**
- Branch protection does not ask for a branch to be up to date. Two pull requests can each pass and be wrong together; the run on `main` then goes red. The next merge compares with that `main`, so a moved decision is told once: fix it when it is red.
- Not run: GitHub itself, Windows, macOS, the whole suite.
- `AGENTS.md` does not name the new check. I left it to you: one line under "Checks before you call work done".

**In A2** the step loses `--decisions`, and the table of `figures.ts` goes to the summary.

---

# First revision

# Copy audit: files that do not conflict, figures nobody types, checks in CI

Base: `main` at 8f359f5. Three pull requests, A1 to A3, all internal: no designer and no tool of the product meets them. Agents that work on the repository meet A2 (two commands) and A3 (a red CI step).

## The choice

1. **Commit only what cannot be computed again**: `decisions/*.json`, `browser-walk/unseen.json`, `spanish-lexicon.json`, and the recordings (`rendered.json`, `agent-surface.*`, `states.md`, `unnamed-controls.json`).
2. **Stop committing what the extractor and the reconciliation compute**: `inventory.json`, `extraction-summary.json`, `browser-walk/reconciliation.json` and `.md`. Same paths, ignored by git, made in 9 s and about 50 s.
3. **The tools call the extractor as a function**; none reads a generated file, so none can read a stale one.
4. **Documents keep dated figures** ("at 8f359f5") as the record of the audit. `figures.ts` prints today's.
5. **One command checks everything, never writes, and is one step of CI** on every system. After `main` moves a branch does nothing; if git reports a conflict in the audit, it runs `settle.ts`.

## Measured

`git merge-tree` and `git merge-file` over the remote heads of `l4a l4b l4u l4m lw la0 laa lab lac lad` (26 Dec). Nine are 62 commits behind; `l4m` was level with `main` at 8f359f5; it is 11 commits behind f1066fe.

| | Today | Prototype of this design |
|---|---|---|
| Branches that conflict with `main` | 9 of 10 (all but `l4m`) | after settling, none in the audit but one recording (`lac`). By hand: `Lettering.tsx` in the three old `l4*` heads, `mcp/src/index.ts` in `lac` and `lad` |
| Unrelated pairs of branches that conflict, remote heads | 32 of 45 (26 only in generated files); the other 13 are stacked on each other | not run on this set |
| The 24 unrelated pairs among the 8 branches that settle without hand work, newest heads | 24 | **4**: two in `store.ts` (code), two in `agent-surface.md` (`la0`/`laa` against the old `lab`) |

What the conflicts of the 9 branches with `main` are made of:

| File | Hunks | Only numbers | With content |
|---|---:|---:|---:|
| `reconciliation.json` | 407 | 388 | 19 |
| `extraction-summary.json` | 192 | 186 | 6 |
| `reconciliation.md` | 112 | 96 | 16 |
| `inventory.json` | 34 | 5 (positions) | 29 |
| `decisions/server.json`, `mcp.json` | 4 | 0 | 4, all neighbours inserted side by side; **no key was changed by both sides** |

- The 34 inventory hunks cover 2,100 rows: 1,742 differ only in `line`/`col`, 179 in another field, 179 exist on one side only.
- `unseen.json` (written by hand, not generated) and `rendered.json` conflict nowhere. `agent-surface.*` changes only when a branch records it again: `main` has one commit of it.
- Newest local heads, already level with `main` except `l4b`: 5 of 19 pairs also conflict in the figures of `README.md`, 2 in `decisions/README.md`; every such hunk is only numbers.
- In one pair both sides changed the total of rows to the same number: git merges that line cleanly and it can be wrong.
- Generated files are 31% to 84% of the lines of each branch's diff. All versions of the inventory in the local clone: 116, 17.8 MB packed.
- Keys hold no line number: `package:file:sha1(text)[0..8]`, plus `~n` for the nth equal text in a file.
- Times on a loaded 4-core machine: `extract --strict` 7 to 9 s, `reconcile` 49 to 54 s, `spanish` 11 s, `findability` 0.2 s.
- After settling, 8 of 8 branches pass the extraction and have no undecided row and no orphan; 11 of 11 settled merges keep every entry of `decisions/` and `unseen.json` from both sides (about 3,820 entries each, compared one by one). `reconcile --check` passes on the four tried (`l4m`, `lw`, `l4b`, `lab`).

## Alternatives weighed

| Option | Why not |
|---|---|
| Inventory without positions, one row per line, sorted by key | Removes most of it, not all: 3 of 9 branches still conflict with `main`, where rows are added side by side. Each branch must still regenerate, and a clean text merge can still be wrong. Totals and `reconciliation.*` need a second answer. **The fallback if A2 is refused** |
| Merge driver | Needs `git config` in each clone, and GitHub's merge does not run it |
| `merge=union` | Joins JSON lines without understanding them: invalid JSON or repeated keys |
| A bot that commits generated files | Moves every branch under its author, and races with the next merge |
| Figures in marked blocks with `--check` | A tool writes them, but they stay in git: the same lines conflict (5 of 19 pairs above) |
| Decisions sorted by key | Measured: the same 4 conflicts. Moves thousands of lines for nothing |

General or special: 1, 3 and 5 are general rules (commit sources, compute the rest; a check never writes). `settle.ts` is general for any JSON map by key. Its rule for figures in documents is a special case for the migration, deleted when the ten branches are in. The dated figures are special to a finished audit.

**What is lost.** A pull request no longer shows the inventory rows it changed. The decisions it changed still show, and `figures.ts --against <folder>` (A2) prints rows added, gone and with other facts against another checkout.

**PR 10 of the plan** freezes the inventory. It takes the file out of `.gitignore` and commits it once, as the record. After that nobody regenerates it, so it cannot conflict.

---

## PR A1: the audit's tools compute, and a check never writes

**Goal.** Every tool gets the inventory from the extractor, `--check` never writes, and a merge of decisions is one command.

**The defect.** `reconcile.ts:78` and `:83` write their two files even with `--check`. `reconcile.ts:15` and `spanish.ts` read a committed inventory that may be old. Reasons for rows that no longer need one are listed but do not fail.

**Files.**
- `scripts/copy-audit/lib/inventory.ts` (new): the body of `extract.ts`, as `extractAll(): { rows, summary, problems, orphans }`. It also fails on a key repeated inside a decisions file or in two of them; `JSON.parse` drops the first in silence today.
- `scripts/copy-audit/extract.ts`: arguments, writing and printing only.
- `scripts/copy-audit/reconcile.ts`: exports `reconcile(rows)`; writes only without `--check`; `--check` also fails on stale reasons (0 on `main`).
- `scripts/copy-audit/spanish.ts`: takes the rows from the function. Rule below.
- `scripts/copy-audit/check.ts` (new): one extraction, then the four checks; prints each problem with the command that solves it. `--check` of each tool stays.
- `scripts/copy-audit/settle.ts` (new, imports only `node:`), `scripts/copy-audit/settle.test.ts`, `scripts/copy-audit/check.test.ts` (new).
- `scripts/test.ts`: `scripts` added to `ROOTS` **and** to the glob; today a test there is never run. No other test file exists under `scripts/`.

**Rule of `spanish.ts --check`.** It stops comparing `spanish-in-code.*` with a fresh run. That file is a dated work list for PRs 42 to 44, full of `file:line`, so any edit of code makes it stale; that is the only reason it fails on `main`. It stays committed, headed with its commit (0468ecd), because the plan cites its tables; it has one commit in `main` and conflicts nowhere. The check keeps failing on what is wrong whatever the line: a document without a class, evidence that is gone, a listed name that no longer exists. Unknown words stay a notice. PR 42 regenerates it.

**Write this test first** (`settle.test.ts`, in a temporary repository):

```ts
test('two branches that add neighbouring decisions keep both', async () => {
  const repo = await repoWith({ [DECISIONS]: { a: 1, z: 1 } })
  await repo.branch('one', { [DECISIONS]: { a: 1, m: 1, z: 1 } })
  await repo.branch('two', { [DECISIONS]: { a: 1, n: 1, z: 2 } })
  await repo.merge('one', 'two')                    // git: conflict
  expect((await repo.settle()).exitCode).toBe(0)
  expect(await repo.json(DECISIONS)).toEqual({ a: 1, m: 1, n: 1, z: 2 })
})
test('a key both sides changed is named and nothing is staged', …)   // exit 1, file untouched
test('a key one side removed and the other changed is a clash', …)
```

It fails today because there is no `settle.ts`. In `check.test.ts`: run `reconcile.ts --check` with the time of both output files noted; they must not change. That fails today.

**What `settle.ts` does**, only on paths git left in conflict during a merge:
1. A generated file: out of the index (from A2 on; in A1 the list is empty).
2. `decisions/*.json`, `unseen.json`: three-way merge by key. An entry changed by one side wins; changed by both in different ways is a clash: it prints key, base and both sides, writes nothing to that file, and exits 1. A new key goes after the key it followed on its own side. It keeps each file's own formatting (`unseen.json` is not plain two-space JSON).
3. Anything else stays in conflict and is listed. It never commits.

**Risk and way back.** Moving `extract.ts` could change a row: the committed files must come out byte for byte the same, which is the acceptance check. Revert the pull request; no data changes.

**Acceptance.** `extract.ts` leaves the tree clean; `check.ts` exits 0 and leaves it clean; the standard checks.

| Task | Model | Input | Output |
|---|---|---|---|
| Write the tests, see them fail | Sonnet | the block above | the failures, pasted |
| Move the extractor to `lib/inventory.ts` | Sonnet | `extract.ts` | same bytes in both generated files |
| `settle.ts` | Sonnet | the three rules | tests pass |
| `reconcile`, `spanish`, `check.ts` | Sonnet | the rules above | `check.ts` exits 0, clean tree |
| Try to lose a decision with `settle.ts` | Opus | the diff | findings |
| Standard checks | Haiku | the branch | output |

Open branches: nothing to do.

## PR A2: generated files leave git, figures get a date

**Goal.** A branch that touches texts changes only code and decisions. **Depends on** A1. Merge it soon after.

**Files.**
- `.gitignore`: the four generated paths. `git rm --cached` of the four.
- `scripts/copy-audit/settle.ts`: the four paths go into rule 1. Rule 4, for the migration: in `README.md`, `decisions/README.md`, `extraction.md` and `plan.md`, when this branch's side differs from the base only in numbers, take `main`'s, **whether or not git saw a conflict**.
- `scripts/copy-audit/figures.ts` (new) and its test: prints every table of `README.md` and `decisions/README.md` from the function; `--against <folder>` compares with another checkout.
- `docs/copy-audit/README.md` (files table, "Reproduce it", figures), `decisions/README.md`, `extraction.md`, `browser-walk/README.md`: one line above the figures, "Figures at 8f359f5; `bun scripts/copy-audit/figures.ts` prints today's", and the line that links to `reconciliation.md` names the command instead.
- `docs/copy-audit/plan.md`: "The standard checks" uses `check.ts`; "When a pull request changes a text's row" drops the regeneration and the figures; PR 10 commits the snapshot.

**Formulas** (all checked against the figures at ca9e416): counts by package, decision, audience, saved, plural and variables come from the rows. Ids by area use the first segment, two for `engine.*` and `server.*`. "Pieces of one message" are ids with two or more rows and a note matching `/part of one message/i`. Marks for agents are notes matching `/agent.(facing|side)/i`. Seen and unseen come from `reconcile()`. Records are the length of `agent-surface.json`. No formula: "31 rows added after the copy pass", which is history.

**Write this test first** (`figures.test.ts`): `git ls-files docs/copy-audit` holds none of the four paths, and `figures()` on three small rows gives known counts. The first half fails today.

**What each branch does, once:**

```sh
git merge origin/main || true
bun scripts/copy-audit/settle.ts      # then git commit, if it lists nothing by hand
bun scripts/copy-audit/check.ts
```

A stack goes from the bottom up, each branch merging the one below. Prototype: `la0→laa→lab→lac→lad` and `l4a→l4u→l4b` settle alone except `lac`, by hand in `mcp/src/index.ts` and in `agent-surface.json`, a recording to make again with `agent-surface.ts`. The three `l4*` need no hand work from their newest local heads; from the remote heads, `Lettering.tsx` does. Afterwards: nothing after a merge of `main`, or `settle.ts` when two branches decide neighbouring rows.

**Risk and way back.**
- Someone opens an old local `inventory.json`. No tool reads it, so only a reader is misled; the README says to run `extract.ts` first.
- A branch that forgets to settle brings a generated file back. The test above goes red.
- Way back: revert, run `extract.ts` and `reconcile.ts`, commit the four files. Nothing is lost, since they are computed.

| Task | Model | Input | Output |
|---|---|---|---|
| Test, then `figures.ts` | Sonnet | the formulas, `README.md` | the same tables as the README at 8f359f5 |
| `.gitignore`, removal, settle rules | Sonnet | this section | settling the ten branches in a scratch clone, output pasted |
| Documents | Sonnet | the list above | the diff |
| Compare every decision before and after in those ten merges | Opus | the scratch clone | 0 lost or altered |
| Standard checks | Haiku | the branch | output |

## PR A3: the audit's checks in CI

**Goal.** `main` cannot go red without anyone seeing it. **Depends on** A2 (before it, every merge would turn the other branches red).

**Files.** `.github/workflows/*.yml`: after "Typecheck dashboard", `bun scripts/copy-audit/check.ts` and `figures.ts >> "$GITHUB_STEP_SUMMARY"`, in job `lab`, so it runs on ubuntu and windows, and on macOS on `main`. `AGENTS.md`: `check.ts` joins "Checks before you call work done".

**Why a step and not a job.** A new job is not required to merge until someone changes the branch protection; a step of `lab` is as soon as it lands. Cost: about a minute on a job of 8 to 10.

**What CI does not prove**, and `check.ts` prints: the walk is a recording from 0bfe5ff with 3,476 rows. Of the 115 rows added since, 59 are explained by texts it recorded, 46 have a reason written by rule or by hand, and 10 are only for agents. A new text a person can meet needs a line in `unseen.json` or a new walk (an hour, with Chrome). `walk.ts`, `agent-surface.ts` and `measure.ts` do not run in CI.

**Test first.** On a throwaway branch, add a text without a decision: CI is green today and must be red. Then delete that branch.

**Risk and way back.** These tools have never run on Windows in CI; paths and line endings are the likely faults. Run the workflow on the branch before asking for review. If Windows fails for a reason not in our code, keep the step on ubuntu only and say so in the workflow. Way back: delete the step.

| Task | Model | Input | Output |
|---|---|---|---|
| The step, the summary, `AGENTS.md` | Sonnet | this section | the diff |
| See it red, then green, on both systems | Haiku | the branch | links to the runs |
| Review | Opus | the diff, both logs | findings |

Open branches: those that settled in A2 have nothing to do. One that lacks a decision or a reason goes red, which is the point.

---

## What I would not do

- **Change the keys.** `~n` is the weak point: adding an equal text above another renumbers it, and `--strict` sees the count, not the swap. 183 texts repeat in a file; in 47 (138 rows) the decisions differ. Adding the component to the key still leaves 31 of the 47 ambiguous, and it would rewrite the keys of the decisions under ten open branches. Instead `check.ts` could list those groups when a branch changes their count; worth it only if it happens.
- **One file per decision**, to avoid the 4 conflicts of neighbours: 3,588 files for a merge `settle.ts` does alone.
- **Keep the figures of the documents current.** They describe an audit that ended.
- **Run the browser walk in CI**: an hour, Chrome, and recordings that differ by machine.

## Not determined

- Whether the four checks pass on Windows and macOS, and their time there.
- Whether `lab` is a required check: branch protection was not read.
- `reconcile --check` on the settled `l4a`, `l4u`, `la0` and `laa`, and any check on `lac` and `lad`, which need hand work first.
- Rule 4 of `settle.ts` was tried only where git saw a conflict, and new keys were appended at the end instead of placed. The prototype also dropped `agent-surface.md`; the design keeps it, so the 2 pairs measured with it dropped are counted here as 4.

## A stale reason: the two tools differ (noted after A1 met main, a57aa52)

Intended as written above, both: `reconcile.ts --check` fails on a reason nobody needs; `check.ts` only warns about everything from the walk. Made in code by `openPoints` (`reconcile.ts`): its own `run` exits 1 on any entry, `check.ts` pushes the same entries to `warnings`. The argument given for warning, that only a new walk clears it, does not hold for a stale reason, which one deleted line clears. Not changed; with the reviewer. CI (`check.ts --decisions`) sees neither.

Ruled after the second look, and made: what an edit clears (a stale reason, a row without a reason) is an error in both commands, a text without an explanation a warning in both; `openPoints` says which.
