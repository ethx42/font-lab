# Attack on the audit-files design

**Verdict: build after these changes.** Taking the four generated files out of git is right, and it removes nearly all the conflicts. Three things must change first: decisions of repeated texts can move to another row unnoticed; `figures.ts --against` is needed before the files leave, not after; and `reconcile --check` cannot block merges in its present form.

Base `8f359f5`. "Run" was run in a throwaway clone; "read" is from the code or the plan. The design's `settle.ts`, `check.ts` and `figures.ts` do not exist yet: I used its prototype `settle2.ts`.

## Musts

**M1. A decision moves to another row and every check stays green (A1). Run.**
- `criadero-fuente.ts` holds one text twice: "no proposal was created" (`…4f7ec745`) and "nothing was applied" (`…~1`).
- Branch A adds a third use above both. `--strict` says that `~2`, **line 146**, lacks a decision. That is the old last row, not the new one. Doing what it says gives exit 0, with **all three rows holding another row's decision**.
- Branch B rewords `~1`. Merged: git sees no conflict, `settle` has nothing to do, `--strict` exits 0. B's words for "apply" are now on "propose".
- Swapping two lines with equal texts (`drawing.ts:110-111`) does it with no decision edited: exit 0.
- If A moves the decisions along correctly, B's edit is a clash on `~1`, and `settle` stops (read). If both branches add a text and a `~2`, different contents clash; equal contents leave `~3` missing, so `--strict` goes red (read), but it names the wrong row again.
- It is not rare: renumbering of existing rows happened in 3 merges on `main` (8 texts) and in the three `l4*` branches. I found **no decision on a wrong row so far**, on `main` or in the ten branches.
- It gets worse with A2: the inventory diff is the only place that shows it today. It matters at PR 10, whose converter takes the English from the decision and the Spanish from the row.
- **Change, without touching keys:**
  1. When a `~n` key is missing or orphan, `--strict` prints every row of that text with its place and decision, and says the new one may not be the last.
  2. `check.ts` compares with the merge base: the same place (component, context, a neighbouring text) must keep its decision. My 20-line version (output kept outside the repository) finds both cases above and gives 0 false alarms on the 16 heads in the design's list.
- The design rejects stable keys because the component leaves 31 of 47 groups ambiguous. Component, context and both neighbours leave **0 of 47** (component and context: 15). That is good for a check, not for a key: neighbours change. Agreed: do not change the keys now.

**M2. `figures.ts --against` comes before the files leave (move to A1, or first in A2). Read.**
- A decision holds a hash, not the text: `web:lib/x.ts:4f7ec745`, `id`, `en`, `es`. After A2 a reviewer sees neither today's Spanish beside it nor where it is.
- It must print, for each row added, gone or changed: place, today's text, `id`, `en`, `es`, and M1's moves.
- "Another checkout" is not enough as written. The extractor scans its own folder, so it needs a root argument, and the other checkout needs `bun install` (the plan warns that types are missing without it). CI checks out one commit only. Say how the base is obtained.
- For the owner, put that table in the step summary of the pull request. Someone browsing GitHub loses the searchable list of texts until PR 10. Acceptable if the README says so.

**M3. `reconcile --check` must not block (A3). Run.**
- I changed «Cambiar tema» to «Cambiar de tema» and moved its decision to the new key, as the plan orders. `--strict`: exit 0. `reconcile --check`: exit 1, "1 rendered texts without an explanation, 2 rows without a reason".
- The two rows can get a hand-written reason. The old text is in the recording, so only a new walk (an hour, with Chrome) or a false rule clears it. A one-word fix would be blocked, or people would learn to write false rules.
- **Block:** the extraction with `--strict`, M1's comparison, repeated keys, and that generated files are not tracked. **Warn, in the summary:** the reconciliation. Or accept a recorded text whose row existed at the walk's commit and is gone.

**M4. A3 needs an end date. Read.** From PR 10 texts leave the code; the plan says `--strict` then "ends with problems" and "CI does not run the extractor". With A3 the branch of PR 10 goes red. PR 10 must remove the step, and PR 11's gate takes its place. PR 10 must also run the extractor before `convert.ts` reads `inventory.json`: that is a later tool that reads the ignored file, against choice 3.

## Shoulds

**S1. `settle.ts` cases (A1). Run on the prototype.**

| Case | Result |
|---|---|
| Both change a key; one removes and the other edits; run twice | stops, names the key, file untouched |
| Decisions file renamed and edited on both sides | stops, names the key |
| No conflict, or no merge in course | does nothing, exit 0 |
| Same new file on both sides; file deleted on one side | **crashes** with a git error: a stage is missing |
| Both add the same key far apart | git merges it clean, **key twice**, `settle` does not look. Only A1's repeated-key check catches it, so that check is a must of A1 |

- After a clash the person faces conflict markers in a file of up to 775 kB, and `settle` will not do the rest. Let it write everything else and take the answer: `--take ours|theirs <key>`.
- It never wrote an entry that differs from both sides. But "accepted by `--strict` and wrong" does happen, through M1.

**S2. Rebase (A2). Read, partly run.** The plan tells branches to rebase on `main`; the design only speaks of merges. In a rebase "ours" and "theirs" swap, so rule 4 (`--theirs`) would keep the branch's figures. `settle` also has to run at each stop: 2 stops for the 9 commits of `lw`. Detect the rebase, or say "merge, do not rebase" in the plan.

**S3. Rule 4 does more than the design needs.** It rewrites documents that git did not leave in conflict. That contradicts "only on paths git left in conflict", and it was never run. Do it as a separate command, `settle.ts --figures`, for the migration only.

**S4. One dead link.** `README.md:168` links to `browser-walk/reconciliation.md`. The design covers it.

## Who reads the files that leave

| Reader | File absent | File stale |
|---|---|---|
| `reconcile.ts:15`, `spanish.ts:36` | fails (run: `ENOENT`) | **reads it.** Run: with another branch's file on disk, `reconcile` reported a row that is not in this branch. Fixed by A1 |
| `extract.ts --check`, `--strict` | "out of date" | "out of date". A1 must drop that comparison, or it is red on every clean checkout after A2 |
| `walk.ts`, `findability.ts`, `agent-surface.ts`, `measure.ts` | do not read them | – |
| `scripts/copy/convert.ts` (PR 10, not written) | fails | **reads it** (M4) |
| i18n prototypes | take the path as an argument | a person's choice |
| Plan: "Then look at the `kind` of each new row in the inventory" (line 96); the counts at line 620 | the person must run `extract.ts` first | misleads |
| `AGENTS.md`, `CLAUDE.md`, root `README.md` | do not mention them | – |

An ignored file survives a change of branch, and `git status` stays clean (run: 3,589 rows on disk, 3,588 in the branch). Write the commit into the generated files, so that a person can see it.

## Migration

- A branch that does not settle **cannot come in unnoticed**: all 16 heads conflict with a `main` without the files (modified against deleted), so GitHub blocks them. That includes the seven that merge cleanly today.
- **But resolving it with `git add -A` brings the four files back**, and the result then merges into `main` with 0 conflicts (run, `lw`). The test on `git ls-files` is the right guard. It works from A2, because CI already runs `bun run test`, but only if A1 really adds `scripts/` to both lists of `test.ts`.
- Merge A2 at a quiet moment: it interrupts every open branch, also the ones just brought level.

## CI on two systems (read, not run)

- `extract.ts` and `spanish.ts` take paths from `git ls-files`, which gives `/`, and `.gitattributes` forces LF. The only `Bun.Glob` is in `reconcile.ts`, where a backslash would only change a printed source, not the verdict.
- Not known: whether the TypeScript 7 parser runs on the Windows runner. Run it on ubuntu only at first: texts and decisions do not depend on the system, so a second one costs a minute and proves nothing about them.
- Time here, under load 9 to 17: extraction 9 s; extraction and reconciliation together 66 and 86 s.
- A pull request from before A2 conflicts, so it gets no run on its merge until it is settled.

## `spanish.ts --check`

It would still guarantee that documents have a class, that evidence for saved names exists, and that listed names exist. On `main` its only two failures are the stale list (run). What is lost: nothing will report a **new** Spanish identifier or comment. That is no real loss today, since the check is always red and nobody reads it. Say it in the header, and that PR 42 must regenerate the list first.

## Is it worth three pull requests?

Conflicting pairs among the 24 unrelated ones, and heads that conflict with `main`:

| Option | Pairs | Heads with a conflict in the audit, of 16 | Notes |
|---|---:|---:|---|
| Today | 24 (design's figure) | 9 (all the remote heads but `l4m`; run) | |
| Four files out, **no** `settle.ts` | 14 | 3 | what is left: figures in the two READMEs, neighbours in `decisions/server.json` and `mcp.json`, `agent-surface.md`, `store.ts` |
| Inventory kept without `line`/`col`, sorted; the other three out | 14 | 3 | the same pairs; the inventory conflicts only where `decisions/` already does |
| The whole design | 4 (design's figure) | 1 (design's figure: a recording in `lac`) | |

- The large gain is one deletion. Dated figures remove most of the rest. `settle.ts` saves a few "keep both" by hand, plus the migration of ten branches.
- **The version without positions is better than the design says.** It adds no conflicting pair, still shows changed rows on GitHub, and would show M1's swaps. Its price: a 3 MB generated file, and running the extractor after each change of a text. If the owner wants to read rows on GitHub, choose it. Otherwise M2 gives the same with less in git, and I would choose that.
- **Two pull requests are enough:** A1 (tools, checks, M1, M2, `settle.ts`) and A2 (files out, figures dated, the CI step with only what may block). Before A2 the step would go red for stale files; inside it, it does not. One merge fewer for ten open branches.

## Not run

Windows and macOS. GitHub itself (that it blocks a modify/delete conflict is known behaviour, not tested). The design's own `settle.ts`, `figures.ts` and `check.ts`, which do not exist. Rule 4, and placing new keys beside their neighbours. The stacked order: I read the design's output. `reconcile` on the real branches. The case of two branches that both add `~2`. The history of `main` was checked only where the inventory was committed (9 commits); my place comparison can miss a row whose component and both neighbours changed at once.
