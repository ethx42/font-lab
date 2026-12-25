# The findability test

Given a task and only the labels of the interface, where does someone go? The test is taken on today's labels and places and on the final ones of `../names.json`, by fresh agents who know nothing else, and the two are compared.

**The test-takers are agents standing in for people. This is a stress test of the labels, not user research.** It finds names that mislead a reader of words. It does not show what designers do, and no report may quote it as if it did.

## Files

| File | What it holds |
| --- | --- |
| `tree-before-es.txt` | Today's labels in today's places, in Spanish |
| `tree-after-es.txt`, `tree-after-en.txt` | The final labels in their final places |
| `tasks-es.json`, `tasks-en.json` | The questions a test-taker reads |
| `prompt-<tree>.md` | The whole brief of a test-taker, one for each tree |
| `tasks.json` | **Answer key.** Each task with the items that accomplish it, the most direct ones and the reason |
| `keys/<tree>.json` | **Answer key.** What each code in brackets stands for |
| `results.json`, `results.md` | Written by the scorer, for the trees in this folder |
| `results-first-run.json`, `results-first-run.md` | Nine runs on the final names before the settling and copy passes. The before tree and the tasks have not changed since; the after trees have |

## Method

1. **Trees.** `bun scripts/copy-audit/findability.ts --build` writes them from `../interface-map.json` and `../names.json`: labels only, mode › panel › group › control. Each line carries a code drawn at random, separately for each tree. A code says nothing about its line.
2. **Tasks.** Plain words that share no word with the label of any of their targets, today's or final, in either language. `--check` compares the first four letters of each word, without accents; it leaves out function words and allows only "letter" / «letra». It also checks that every task has a direct target in every tree and that every mode has a task. It runs after every build.
3. **Test-takers.** Each reads one tree, never two, and gives a first place, a second one and its confidence. Give every tree the same models and the same number of runs. The recorded round has one run of each of three models for each tree; more runs would narrow the noise.
4. **Score.** `bun scripts/copy-audit/findability.ts <answers-dir>` reads `<tree>.<model>.<n>.json`. A first choice hits when it is any of the targets; «most direct» is stricter. «Right mode, wrong control» means that it stands under the same line without indentation as a target.

Start each test-taker in a new folder outside the repository, as its working directory, with copies of only its prompt, its tree and its task list, and tell it: "Read `<folder>/prompt-<tree>.md` and follow it; your files are in `<folder>`; write your answer to `<answers-dir>/<tree>.<model>.<n>.json`." An agent started inside the repository may be given `AGENTS.md`, which names half the interface, and has the answer key within reach.

Do not build between taking the test and scoring it, and do not change the tasks between the two conditions.

## What the trees do to the labels

- A value that varies shows an example, the same in every tree (Lab Sans, «n», nube). A value that would name an answer stays generic: «(parámetro)».
- A name that only assistive technology hears today is in the tree, because that is the name the control has. What has no name at all says «sin nombre»; a nameless container also says where it is. The final tree gives a name to several of these, and some will not show on screen. The report marks with ‡ the tasks whose direct target has no name on screen today, and totals without them.
- A dialog stands under the control that opens it.
- The Parameters column and the glyph list stand once, although every mode of the typeface shows them.
- A control that takes another name in one library or with one finish has both on its line, after « / » (the ornament of Osario, the intensity of Flat color). The headings of the palette and the verdicts of the fitness dialog are left out of every tree: the map of today does not record them.
- Shortcuts are left out: today their only label is the key. So are the sentences that instruct. Commands of the palette are in, as valid targets that are never the most direct one, except where no other control exists.
- Metadata and the proposals of a piece are one line with the panel they join. The comparison point of the notices stands in the two places that show effects of the changes. The button that adjusts a parameter for one letter is in the row of every parameter, and stands once.
- The Proposals panel is in the final trees although the audit records it for the plan (P158). If it is not built, those tasks must be taken again.

## Limits

- Agents, not designers. They read every line; a person scans, recognises icons and learns.
- Labels only: no layout, icons, hints, size, state or feedback. A control that shows only under some condition is always in the tree.
- Long labels that list their options give more words to match, and a few final labels list options that today's do not.
- The people who audited the names and the author of the tasks worked from the same map. A task may favour their view of it.
- One repeated answer is not independent evidence: runs of one model tend to agree. Read the totals by model, and treat a small difference in one task as noise.
- A few controls whose name and place do not change are in the test (`control` in `tasks.json`). If they move, the difference between conditions is noise of at least that size.
- The task about the H of the heaviest version has one honest answer, an outline of its own, because the adjustments of a letter reach every master. Expect misses in every tree: that is a gap of the product, not of a name.
- Two tasks could not be asked, because no control does them: letting the lab space every letter by itself (only agents can), and comparing two versions of one letter. The test asks for the overall spacing and for the snapshot of the typeface instead.
- In the final interface, someone who goes to Width for one letter finds the button in that row. The scorer counts Width as a miss, because on its own it changes the whole family.

## On the finished interface

The implementation ticket repeats the test and must do no worse than this prediction: the total of first hits of `actual-es` against `after-es`, and of `actual-en` against `after-en`, with the same tasks, models and number of runs.

1. Write a map of the finished interface with the format of `interface-map.json`, one for each language: the label and the parent that each item really has. Keep the item ids; what the audit added keeps its `new.*` id. An item that disappeared into another must be replaced by it in `targets` of `tasks.json`.
2. `bun scripts/copy-audit/findability.ts --build --map <map.json> --as actual-es`, and the same with `actual-en`. The other trees and their keys stay as they are.
3. Take the test with `prompt-actual-es.md` and `prompt-actual-en.md`, and put the answers in one folder with those of this round.
4. Score. The report adds the comparisons with the prediction and with today. Every task that got worse needs a reason or a better name.
