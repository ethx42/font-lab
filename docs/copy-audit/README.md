# Copy audit of Font Lab

- **Question** (issue #34): what does every text, name and control of Font Lab say, is it the right name in the right place, and how should the lab ship in English and Spanish?
- **Answer:** 3,588 inventoried texts, each with a decision; a bilingual glossary of 109 terms; and a typed catalog of our own, with one production build per language ([i18n-decision.md](i18n-decision.md)).
- **Plan:** [plan.md](plan.md). The part above its `CUT HERE` marker is written to replace the "Action plan" section of issue #35; the rest stays here.
- **Product code:** none changed.
- **Read with care:** the reviewers and the findability readers are models, not people. They are a stress test, not user research.

## Map of the folder

"Generated" names the script in `scripts/copy-audit/` that writes the file. "Written" means that no script there writes it. The last column is the number of the item under "Work" in issue #34.

| File | What it holds | Made | Work |
|---|---|---|---|
| `README.md` | This page | written | all |
| `plan.md` | The pull requests that follow, their tests, gates and questions for the owner | written | 6 |
| `inventory.json` | One row per text, with its file, audience and decision | generated, `extract.ts` | 1 |
| `extraction-summary.json` | Totals, skip rules with samples, readers of texts, fixed locales | generated, `extract.ts` | 1 |
| `extraction.md` | How a literal is judged, the fields of a row, known limits | written | 1 |
| `spanish-in-code.json`, `.md` | Spanish left in identifiers, file names, comments, tests and documents | generated, `spanish.ts` | 1 |
| `behaviour-findings.json`, `.md` | Defects found that are not wording | written | 6 |
| `interface-map.json`, `.md` | Every item of the interface today: what it changes, on what, and where it is | written | 2 |
| `glossary.json`, `.md` | Terms in both languages, sources, objections, and the verdicts on ADN and Lettering | written | 3 |
| `names.json`, `.md` | The final name and place of every item, and new controls | written | 2, 3 |
| `proposals.json`, `.md` | Each proposed change and its outcome | written | 2, 3, 4 |
| `review-log.json`, `.md` | Objection, answer and decision | written | 4 |
| `i18n-decision.md` | The approach chosen, the case against it, the numbers | written | 5 |
| `browser-walk/README.md` | How the walk and the reconciliation run, and what they prove weakly | written | 1 |
| `browser-walk/rendered.json`, `states.md`, `unnamed-controls.json` | What the browser showed, the states visited, controls without a name | generated, `walk.ts` | 1 |
| `browser-walk/agent-surface.json`, `.md` | What agents receive through MCP and HTTP | generated, `agent-surface.ts` | 1 |
| `browser-walk/unseen.json` | Reasons given by hand for rows the walk never showed | written | 1 |
| `browser-walk/reconciliation.json`, `.md` | Walk against inventory, both ways | generated, `reconcile.ts` | 1 |
| `decisions/*.json` | Per package, the decision and the final English and Spanish of every row | written | 4 |
| `decisions/README.md`, `settled.md` | The format, the counts, and how disagreements were settled | written | 4 |
| `decisions/copy-pass/` | The last reading of the wording: four reports, four patches and the rulings | written | 4 |
| `review/*.json`, `ties.md` | The seven reviewers' verdicts, their consolidation and the twelve rulings | written | 4 |
| `findability/README.md`, `tasks.json` | Method, limits and the answer key of the tasks | written | 4 |
| `findability/tree-*.txt`, `keys/`, `tasks-es.json`, `tasks-en.json`, `prompt-*.md` | What a test-taker reads, and the keys to score it | generated, `findability.ts --build` | 4 |
| `findability/results*.json`, `results*.md` | Scores: the current round and the first run, kept apart | generated, `findability.ts` | 4 |
| `glossary/` | The English and Spanish studies and the check of their citations | written | 3 |
| `i18n/` | Survey, measurements, findings, independent review, and `prototypes/` outside the product | written | 5 |
| `baseline/` | Performance of the dashboard today, with its method | `baseline.json` and the results block generated, `measure.ts`; the rest written | 5 |

The scripts are in `scripts/copy-audit/`, with their shared parts in `lib/`, `walk/` and `measure/`.

## Reproduce it

Run from the root of the repository, with Bun. A command works on the repository it is started in: it refuses a checkout that has its own copy of the tools (run that one), and `walk.ts`, `agent-surface.ts` and `measure.ts`, which run the lab, start only in their own. The first block changes nothing and was run in a fresh clone of this branch at commit `092fa7d`; each command exited 0 and left the tree unchanged. `extract.ts --strict` and `reconcile.ts --check` were run again after the last changes to the data.

```sh
bun install
bun scripts/copy-audit/extract.ts             # rewrites inventory.json and extraction-summary.json
bun scripts/copy-audit/extract.ts --check     # the two generated JSON files are current
bun scripts/copy-audit/extract.ts --strict    # the same, and every row is decided
bun scripts/copy-audit/spanish.ts --check     # its lexicon still speaks of this code; spanish-in-code.* are a dated list
bun scripts/copy-audit/reconcile.ts --check   # the recorded walk against the inventory; its two files are current
bun scripts/copy-audit/findability.ts --check # tasks against trees
bun scripts/copy-audit/check.ts               # all of them, and no decision went to another row since main
bun scripts/copy-audit/figures.ts --against origin/main # the rows a change adds, removes, moves or rewords, with their texts
```

| Command | What it prints when it passes |
|---|---|
| `extract.ts`, `--check`, `--strict` | `decisions: N, rows without one: 0, orphans: 0`, where N is the number of rows of the inventory. With `--check` or `--strict`, then `extract.ts: passed` |
| `spanish.ts --check` | A line of JSON totals, then `spanish.ts: passed` |
| `reconcile.ts --check` | A JSON of totals with `"unexplained": 0` and `"lacking": 0`, then `reconcile.ts: passed`. It reads the recorded `rendered.json`; it does not walk again |
| `findability.ts --check` | `35 tasks: no shared words, every target in place, every mode covered` |
| `check.ts` | Last line: `N rows, compared with <commit>: 0 errors, W warnings`. A warning does not fail it: the walk is a recording, and only another walk clears a recorded text that was reworded. A row without a reason and a reason no longer needed are errors, here and in `reconcile.ts --check` |

The next commands write files or start a lab. They were not run while writing this page.

| Command | What it needs and does |
|---|---|
| `bun scripts/copy-audit/agent-surface.ts` | Starts throwaway labs on ports 4467 and 4468, rewrites `agent-surface.*`, and ends with `<tools> tools, <records> records`; an `Unexpected:` list follows if something went wrong |
| `(cd pipeline && uv sync)`, then `bun scripts/copy-audit/walk.ts`, then `reconcile.ts` | Google Chrome, about an hour, ports 4427, 4447 and 4457 (web 5427, 5447, 5457). Rewrites the walk's files. The walk ends with `<n> of <n> states in <out>; 0 with a failed step`; it exits 1 and names the step if one failed |
| `bun scripts/copy-audit/measure.ts` | Google Chrome (or `CHROME_PATH`), a quiet machine, about 70 minutes, ports 4477 and 5477. **Replaces the baseline** |
| `bun scripts/copy-audit/spanish.ts` | Rewrites `spanish-in-code.*` and prints JSON totals, after an `unknown words` line if the lexicon lacks one |
| `bun scripts/copy-audit/measure.ts --out <after>`, then `measure.ts --compare docs/copy-audit/baseline/baseline.json --out <after>` | The comparison prints a verdict per metric and exits 1 if one that decides is worse |
| `bun scripts/copy-audit/findability.ts <answers-dir>` | Scores files named `<tree>.<model>.<n>.json` and rewrites `results.*`. The answer files of the recorded round are not in the folder; `results.json` keeps each scored choice. It prints `<n> runs scored; 0 problems in the answers`, then the first hits of each tree |

## Results in numbers

### Inventory and decisions

30,777 literals in 364 files; 3,631 are text and make 3,588 rows. 1,982 rows are read by a person, 1,303 by a person and an agent, 303 only by an agent. 545 are saved in data, 245 are read by code, 91 are plurals and 972 carry variables.

| Package | keep | change | move | remove | rows |
|---|---:|---:|---:|---:|---:|
| web | 504 | 1,177 | 99 | 126 | 1,906 |
| engine | 127 | 513 | 4 | 55 | 699 |
| server | 47 | 432 | 0 | 24 | 503 |
| lettering | 125 | 280 | 0 | 6 | 411 |
| mcp | 1 | 38 | 0 | 4 | 43 |
| pipeline | 20 | 3 | 0 | 3 | 26 |
| **All** | **824** | **2,443** | **103** | **218** | **3,588** |

The rows share 2,506 distinct ids; 2,413 of them belong to rows that are not removed. No row that is not removed lacks English or Spanish.

### Walk against inventory

91 states. 1,279 records of what agents receive.

| Direction | Total | Explained or seen | Left over |
|---|---:|---:|---:|
| Distinct rendered texts | 18,256 | all, 700 of them only as `fragments` | 0 unexplained |
| Inventory rows a person can meet | 3,285 | 2,780 seen | 505 not seen, 0 without a reason |

The reasons for the 505: agent-only path 159, needs data 108, log only 71, not reached 67, needs an external failure 46, needs a provider key 25, export only 21, unreachable 7, shown inside another 1.

### Interface map, names, glossary, proposals

The map has 543 items: control 374, indicator 39, group 34, command 29, panel 18, shortcut 18, dialog 10, menu item 7, mode 7, tool 6, menu 1. It records 28 findings. Of the 543, `names.json` renames 306, moves 44 (28 of them also renamed), keeps 217, merges 2 and removes 2; it adds 12 new ones.

The glossary has 109 terms: 94 rest on both studies, 8 on the English one, 4 on the Spanish one and 3 on a ruling of the copy pass.

| Outcome of the 178 proposals | Count |
|---|---:|
| amended | 105 |
| accepted | 38 |
| recorded for the plan | 18 |
| replaced | 15 |
| withdrawn | 2 |

### Review

Seven reviewers gave 2,867 verdicts on 1,531 targets; 1,727 object. The log has 847 entries.

| Decision in the log | Entries |
|---|---:|
| amended | 553 |
| recorded for the plan | 217 |
| accepted as proposed | 57 |
| replaced | 18 |
| withdrawn | 2 |

### Behaviour findings

77 defects, `B001` to `B077`.

| Kind | Count | | Severity | Count |
|---|---:|---|---|---:|
| other | 21 | | blocks i18n | 8 |
| logic reads text | 11 | | high | 19 |
| text promises more than code | 11 | | medium | 33 |
| accessibility | 9 | | low | 17 |
| lost work | 8 | | | |
| agent tool contract | 5 | | | |
| label opposite to effect | 5 | | | |
| control without effect | 3 | | | |
| locale hard coded | 3 | | | |
| performance | 1 | | | |

Three figures about code that reads text measure different things: 245 inventory rows are marked as read by code, `extraction-summary.json` lists 31 readers, and the plan names eight places that block translation (`B001` to `B006`, `B067`, `B068`).

### Findability

35 tasks, one run of each of three models per tree, so 105 answers per tree.

| Labels | First choice right | Most direct control |
|---|---:|---:|
| Today's Spanish | 87 % | 64 % |
| Final Spanish | 91 % | 77 % |
| Final English | 95 % | 86 % |

## "Done when", line by line

The lines are those of issue #34. The status is as of this page.

| # | Line | Status | Evidence | Limit |
|---|---|---|---|---|
| 1 | The script on a clean checkout reproduces the inventory, and script and browser lists reconcile with zero unexplained differences | **met with a limit** | The fresh-clone run above; [browser-walk/reconciliation.md](browser-walk/reconciliation.md) | The reconciliation reads a walk recorded on one machine, which was not repeated in the clone, and its `fragments` and no-letter matches are weak proofs (see below). |
| 2 | Every text has a decision, and every text not removed has its final English and Spanish | **met with a limit** | `inventory.json`, `decisions/` | The wording was judged as text by models, never seen in place or checked for overflow, and the 31 rows added after the copy pass were not read by it. |
| 3 | Every control has a justified place; every glossary term has a source or a stated reason, and an answered objection | **met** | `names.json` (no item or new control lacks a reason), `glossary.json` (none of the 109 terms lacks a source, a basis, an objection or an answer) | The objections and answers come from models; [glossary/citation-check.md](glossary/citation-check.md) covers the sources of the two studies only in part. |
| 4 | ADN and Rotulación each have a verdict that shows the best argument against it | **met with a limit** | `glossary.json` (`verdicts`), [review/ties.md](review/ties.md) | The arguments come from model reviewers. |
| 5 | The i18n choice is backed by measurements you ran | **met with a limit** | [i18n-decision.md](i18n-decision.md), `i18n/`, `baseline/` | The per-language build was measured on a test page and never ran on the real dashboard, and dragging and typing were not measured with any candidate. The baseline's first session began at a load average of 9.8 on 11 cores. |
| 6 | A fresh agent given only #35 and the repository can explain the first three pull requests without a question | **to be confirmed in the closing comment on issue #34** | that comment | Shown so far: a fresh reader explained PR 1 to PR 3 from a draft of the issue without a question on the third attempt (the first two needed 8 and 4 questions). Still to do: publish the plan in #35 and have it read there. |
| 7 | No product code changed | **met** | the diff below | |
| 8 | The pull request is green | **to be confirmed in the closing comment on issue #34** | that comment | When this page was written the pull request was still to be opened. |

Outside that list, two other deliverables of the issue also come after this page: the plan in #35 and the comment on #34 with the ten decisions.

### What is weak or unchecked

- **Reviewers and findability readers are models.** No designer, no native reader and no person has read the final names.
- **Findability** tests labels only, without layout or icons. One answer in a task is 33 points. Tasks t03 and t26 did worse with the final Spanish than with today's ([findability/results.md](findability/results.md)).
- **Performance baseline.** [baseline/baseline.md](baseline/baseline.md) holds a run of 2026-12-25 at commit `f4335bb`: three sessions of 15 load, 10 drag, 10 typing and 3 throttled runs, 65.4 minutes. Its one limit: the load average at the start of the first session was 9.8 on 11 cores (2.6 for the other two), so that session started on a machine that was still settling. The plan asks for the baseline to be retaken on the machine and on the day the first pull request that it judges is measured. The file marks its own run provisional for that reason: do not use it to decide a merge.
- **Reconciliation** ([browser-walk/README.md](browser-walk/README.md), "Limits"). `fragments` is the weakest match, since short rows can add up to a sentence by chance. A row of fewer than six letters counts as seen only when shown whole. The 31 rows without letters count as seen when any text has their shape. Some states play provider runs, server failures and QA results instead of producing them. 67 rows were not reached.
- **Glossary sources** were checked in part; [glossary/citation-check.md](glossary/citation-check.md) says what was opened and what was not found.
- **What the plan says the audit did not check** ([plan.md](plan.md), last section): the per-language build on the real dashboard; dragging and typing with any catalog; a performance baseline from a settled start; people; the final wordings on screen; any system other than Chrome on one Mac; languages other than Spanish and English, and right-to-left reading; every way logic can read a text; what rows without letters look like on screen; why a release hangs after a download (`B077`); PR 1 to PR 5 in a browser; and PR 6 onwards, whose files were only read.

## Counts that differ on purpose

No two documents are known to disagree on a current number. Two older counts look different and are dated:

- The copy pass read 3,476 entries, not 3,588: the 31 templates without letters were added to the inventory afterwards ([extraction.md](extraction.md), "Templates with no letters"), and the other rows came with later changes of the code. That pass read neither.
- `i18n/review.md` counts the 1,853 dashboard texts the inventory had before those templates; `i18n-decision.md` says so.

## What changed outside this folder

Nothing in product code. Against `main` (merge base `66f8d1c`, its tip), this command prints nothing:

```sh
git diff --stat main...HEAD -- . ':!docs/copy-audit' ':!scripts/copy-audit'
```

The branch only adds files, in `docs/copy-audit/` and `scripts/copy-audit/`.

## How to read it

**The designer, in ten minutes**

1. "What is decided", "Questions for the owner" and "Questions for the owner, continued" in [plan.md](plan.md): each question has the sentence that overrules it.
2. The twelve rulings in [review/ties.md](review/ties.md).
3. The table of the parts of the interface you use in [names.md](names.md): today's name, the new one, and why.
4. The high-severity rows of [behaviour-findings.md](behaviour-findings.md): several can lose work.

**Whoever executes the plan**

1. `AGENTS.md`, then [plan.md](plan.md) from "Before PR 1" to the end, including "Detail of PR 13 onwards".
2. [i18n-decision.md](i18n-decision.md), then `i18n/review.md`.
3. [decisions/README.md](decisions/README.md) and [decisions/settled.md](decisions/settled.md) before touching a text.
4. [extraction.md](extraction.md) and [browser-walk/README.md](browser-walk/README.md) before running the scripts.
5. [behaviour-findings.md](behaviour-findings.md), "Do not rename without a migration" in [spanish-in-code.md](spanish-in-code.md), and [baseline/baseline.md](baseline/baseline.md) before the first change.
