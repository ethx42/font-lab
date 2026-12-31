# Action plan

This plan turns the audit of issue #34 into pull requests for issue #35. Where it is silent, choose what best meets the requirements of #35 and write it down.

Issue #35 carries the first half, which stands alone. The second, "Detail of PR 13 onwards", is only in `docs/copy-audit/plan.md`, because the whole does not fit in an issue.

## What is decided

1. Sentences move to a typed catalog of our own, in a new package, with no run-time dependency. A missing message, a wrong variable or a missing plural form fails `tsc`.
2. The production dashboard is built once per language, so a visit downloads one language and no message ids. If that proves too costly, the fallback is numbered ids at build.
3. The engine, the API server and the Python pipeline return a code and its data, never a sentence. The dashboard turns them into sentences. `packages/engine/src/judge.ts` stays the one place that decides.
4. Agents always receive English, with a stable code in every error.
5. Saved projects are never rewritten. New history entries save a code and its data; older ones are shown as they were saved. Ids, knob keys and folder names in saved projects stay.
6. What the lab generates into a project or an exported file is English.
7. A new installation follows the browser: Spanish for `es`, English otherwise. An existing one stays in Spanish until the designer chooses, and is told once where the setting is.
8. A pull request that renames changes no behaviour, and one that changes behaviour renames nothing else.
9. The first visit may grow by 0.3 kB for the mechanism. Measured: 0.1 kB. Zero is not possible.

## Evidence

- `docs/copy-audit/i18n-decision.md`: the approach, the case against it, the numbers. Behind it, `i18n/findings.md` and `i18n/review.md`.
- `inventory.json`: every text, with file, audience and whether it is saved.
- `docs/copy-audit/decisions/README.md`: the format of `decisions/`, the final id and wording of every text in both languages. `decisions/settled.md`: the judgements the evidence did not decide, and 14 new messages.
- `names.md` and `names.json`: the final name and place of every control. `glossary.md`: the terms. `review-log.md` and `review/ties.md`: how they were settled.
- `docs/copy-audit/behaviour-findings.md`: 77 defects, `B001` to `B077`.
- `spanish-in-code.md`: what must not be renamed. `interface-map.md`: every control today. `browser-walk/README.md`: the script that opens every screen. `browser-walk/agent-surface.md`: what agents receive. `baseline/baseline.md`: performance today. `findability/README.md`: whether a control is found by its name, with the results beside it.

**Short names.** In this plan, the documents named in this list, and any path that starts with `decisions/`, `i18n/`, `review/` or `baseline/`, are in `docs/copy-audit`. The scripts `extract.ts`, `measure.ts` and `walk.ts`, and any path that starts with `lib/` or `measure/`, are in `scripts/copy-audit`. Every other path starts at the root of the repository.

## Words used here

- **Row**: one text of the inventory. **Key**: its identifier there, such as `web:App.tsx:333a3085`.
- **Message**: one entry of the catalog. Pieces the code glues into one sentence become one message.
- **Note**: `{ code, data }`, what the engine or the server returns instead of a sentence.
- **Walk**: a run of `bun scripts/copy-audit/walk.ts`, about an hour.
- **Master**: one of the drawings a typeface is interpolated from, usually Light, Regular and Bold.

## Before PR 1

1. Read `AGENTS.md`, above all "Hard rules" and "Done means".
2. **When to start: once the audit's pull request, the one that closes #34, is merged into `main`.** The sign is that `main` has the folder `docs/copy-audit`. PR 1 starts from that `main` and is opened against `main`. If the folder is not there, do not start, not even from the audit's branch: say that #34 is not merged, and stop.
3. Work in a git worktree of your own. In each one, run `bun install`, and `uv sync` inside `pipeline/`. Without `bun install` the extractor cannot read types and answers "no rule" for texts that are fine.
4. Run `bun scripts/copy-audit/extract.ts`, then the same with `--strict`. The second ends without problems unless `main` has moved since; then settle what it lists with the rule below, as the first commit of PR 1.
5. Never edit `projects/`, touch the designer's running lab, or work on pull request #31, which is on hold.

**The performance baseline does not block PR 1 to PR 11.** PR 11 retakes it, and PR 12 is the first judged by it. For the point "Fast" of "Done means", PR 1 to PR 5 measure nothing: no code they touch runs while a point is dragged (PR 1's remarks are computed 350 ms after it stops). PR 6 to PR 10 compare dragging and typing with `main` on one machine: in each worktree `bun scripts/copy-audit/measure.ts --only drag --out /tmp/before` (or `/tmp/after`), then `--compare /tmp/before/baseline.json --out /tmp/after`; the same with `--only typing`.

**Branches.** One branch per pull request, in the order of their numbers. From PR 2 on, if the one before is not merged yet, start from its branch, open the pull request against that branch and say so in its first line; CI runs all the same. Otherwise start from `main`. When the one before is merged, merge `main`; never rebase. "Depends on. Nothing" speaks of the code only: the branches do conflict, in `rules.ts` and in the generated files. After that merge, `bun scripts/copy-audit/settle.ts` merges `decisions/*.json` by key, and the extractor and `reconcile.ts` write the generated files again: never merge those by hand.

**Models.** "Run as Fable" in #35 and the models of the tables are the first choice. If one is not available, use the most capable you have, also to orchestrate, and say which in the pull request. If you cannot start agents, do the tasks yourself in order, make the review a separate last pass over the diff and "Done means", and say in the pull request that nobody else reviewed it.

**The owner's comments.** Those on #34 and #35 overrule this plan. If you cannot read GitHub, say so and follow the plan.

## The standard checks

"Standard checks" below means all of these. Paste their output in the pull request.

```sh
bunx tsc -p tsconfig.json
bunx tsc -p apps/web
bun run test
bun scripts/copy-audit/extract.ts            # writes inventory.json and extraction-summary.json
bun scripts/copy-audit/extract.ts --strict   # must end without problems
bun scripts/copy-audit/reconcile.ts          # writes browser-walk/reconciliation.*
bun scripts/copy-audit/check.ts              # must end with 0 errors; paste its warnings
bun scripts/identity.ts > /tmp/after.json    # in a worktree of main: > /tmp/before.json
diff /tmp/before.json /tmp/after.json        # must print nothing
```

- **Identity.** Run both sides on one machine. Until PR 28 the files must be equal, with nothing left out, because no text that goes into a font changes. #35 speaks of leaving out the family description: only PR 29 needs that, and adds the option.
- To run one test file alone, add `--timeout 60000`, as `bun run test` does.
- `bun run test` stops a file that has not ended after `FILE_LIMIT_S` of `scripts/test-limits.ts` (`--file-limit` gives another). It stops that file's own process only: what the process started is left running and keeps the log open, and the run does not wait for it (seen on Linux, not tried on Windows).
- **Browser check**: the screens touched are used in a throwaway lab, with the keyboard too. The command is in #35, "Working rules". To try a tool through MCP on that lab, start `apps/mcp/src/index.ts` with `FONTLAB_URL=http://127.0.0.1:<p>`. For its projects folder use a copy of the samples of `main`: they are the "saved projects from before the change", and one of them is opened, saved, undone and exported.
- **Review**: a new Opus agent that did not write the change receives the diff, this section and "Done means", and is asked to break it: mixed languages, overflow, wrong plural, stale names, lost work. Its findings are fixed or answered.

These are the tasks of every pull request, the first three when it has that section. Each one names only what it adds.

| Always | Model | Input | Output |
| --- | --- | --- | --- |
| Write the test first and see it fail | Sonnet | "Write this test first" | the failure, pasted in the pull request |
| Make the change | Sonnet | "The change" | the diff |
| Change rules and decisions | Sonnet | "Rules and decisions" | `--strict` without problems |
| Run the standard checks | Haiku | the branch | their output |
| Browser check | Sonnet, then Opus looks | the branch, the list of screens | screenshots; what is wrong in them |
| Review | Opus | the diff, "Done means" | findings with file and line |

## When a pull request changes a text's row

Valid for PR 1 to PR 9; from PR 10 the inventory is frozen. The key of a row is the file and a hash of the text. Names of variables are part of the text, so another way of writing the code gives another key. `--strict` prints the new keys as "lacks id" and the old ones as "orphan".

**The final wording never changes in Part 1.** `decisions/*.json` already holds the final message, and every new row is that same message or a piece of it. So no `en`, `es` or `id` is written by hand:

1. **The text was rewritten or moved.** Rename the key of its old entry to the new key and leave the whole entry as it is. If the new row is in a file of another package, move the entry to that package's file.
2. **One text became several.** Each new row gets a copy of the entry of the message it is now a piece of.
3. **A piece was cut out that belongs to several messages.** New entry with three fields: `id`, that of the first of those messages; `decision`, `remove`; `note`, saying which messages it opens or closes.
4. **The text is gone,** or one of two equal texts is. Delete its entry.
5. **A new literal that is an id or a code, not a text,** gets no entry. It gets a rule with `skip('identifier')` in `lib/rules.ts`.
6. **The text is used more than once in the file.** The keys end in `~1`, `~2`… in the order of the file, so a use added, removed or moved renames the ones below it, and the key that lacks an entry is the last one, not the new one. Move the entries so that each row keeps its own. `--strict` lists the rows of such a text; `check.ts` fails when a row has the decision of another, and CI runs that part of it. A text that leaves a file and comes to another (a file renamed, or the sentences PR 7 carries to `words.ts`) is compared as one text, so it needs its decisions on the right rows there too. The step "Copy audit" compares with the first parent of what it checks out: after a rebase merge, and when the workflow is started by hand on a branch, that is only the last commit, so a move made in an earlier one is not seen. `main` takes merge commits. To change rows on purpose, say it in `MEANT` of `lib/places.ts`. Three things pass it, so look for them yourself. Among equal lines a wrong carry can be no more than a warning, because any order of them may be what the source now says: read the rows it lists. Two decisions that differ only in `note` are not compared (`figures.ts --against` shows the note). Two functions swapped and renamed at once are not seen.

**Limit of the reconciliation.** A row meant for both a person and an agent counts as seen when either met it. When this was written, 136 rows were seen only through an agent's record (129 meant for both, 7 for a person only): the walk has no record of them on screen, so their place there cannot be taken as walked. They are the rows `reconcile` reports as seen and stops reporting when it reads `agent-surface.json` as empty; the states listed in `reconciliation.json` do not give the number, since a row keeps five of them and an agent's record with its exact text is taken before the screen's texts are searched. The answer is to count "seen" per audience, which is a change of its own.

**In `rules.ts`:** when a defect is fixed, delete the line of `LOGIC_READERS` that described it. When code moves to another function or constant, change the rule that named the old one. Then look at the `kind` of each new row in the inventory: it must be the one the old row had. A wrong kind does not fail `--strict`. Change the rules first, because the extractor writes nothing while a rule is missing. **Run `git add` on every new file before the extractor**: it reads only files git knows, and says nothing of the others. PR 1 to PR 5 list their changes below; with them, each one alone and the five together end `--strict` without problems. When many texts move to another file as they are, as in PR 7, a script renames the keys: the hash stays and only the file changes. The rules that name the old file have to name the new one too.

---

# Part 1. Defects that block translation

Eight places in the code read the Spanish sentences, or build them in a way no other language can follow: `B001` to `B006`, `B067` and `B068` in `behaviour-findings.md`. The words on screen do not change in this part, except one «y» in PR 7 that should be «e».

The tests of PR 1 to PR 5 were tried against the code of the audit's branch, in a throwaway copy: each fails today for the reason given and passes with the fix described. With the five together, both type checks pass and `scripts/identity.ts` gives the same 34 results.

## PR 1. Two remarks about a drawing are never taken for one

**Goal.** The designer sees every remark about a drawn letter, also the one lost today, in any language.

**The defect (B001).** `lintGlyph`, in `packages/engine/src/drawing-lint.ts`, joins the same remark made on several masters. For remarks that point at no particular segment, its key is the id plus **the first word of the Spanish sentence**: `l.detail.split(' ')[0]`. A letter that falls short both at the baseline and at the top gets two sentences that begin with «El extremo recto…», so the second is dropped. Just above, `inherited` compares whole sentences (`k.detail === l.detail`) to decide whether a fault was already in the library's own letter.

**Scope.** Remarks carry data, and the two comparisons use it. The Spanish sentences stay letter for letter. Not in scope: moving the sentences out of the engine (PR 23).

**Files.** `packages/engine/src/drawing-lint.ts`, `packages/engine/src/drawing-lint.test.ts`, `lib/rules.ts`, `decisions/engine.json`, and the two generated files.

**Depends on.** Nothing.

**Write this test first**, at the end of `packages/engine/src/drawing-lint.test.ts`:

```ts
describe('one remark per cause, whatever its words', () => {
  const p = newProject('x', 'X'), every = p.masters.map((m) => m.id)
  const box = (d: (m: Project['masters'][number]) => string) => ({ ...p, glyphEdits: { I: { drawing: { kind: 'outline' as const, masters: Object.fromEntries(p.masters.map((m) => [m.id, { d: d(m), adv: 300 }])) } } } })
  const overshoots = (q: Project) => lintGlyph(q, 'I').filter((l) => l.id === 'overshoot')
  test('a letter short at the baseline and at the top gets both remarks', () => {
    const short = box((m) => `M50 10V${m.params.capHeight - 10}H150V10Z`)
    expect(overshoots(short).map((l) => l.masters)).toEqual([every, every])
  })
  test('a round letter wrong at the bottom and at the top gets both remarks', () => {
    const ring = (m: Project['masters'][number]) => { const y = 30, t = m.params.capHeight - 30, c = (y + t) / 2; return `M250 ${y}C360 ${y} 450 ${y + 110} 450 ${c}C450 ${t - 110} 360 ${t} 250 ${t}C140 ${t} 50 ${t - 110} 50 ${c}C50 ${y + 110} 140 ${y} 250 ${y}Z` }
    const round = { ...p, glyphEdits: { C: { drawing: { kind: 'outline' as const, masters: Object.fromEntries(p.masters.map((m) => [m.id, { d: ring(m), adv: 500 }])) } } } }
    expect(lintGlyph(round, 'C').filter((l) => l.id === 'overshoot').map((l) => l.masters)).toEqual([every, every])
  })
  test('the same trouble with another amount in each master is still one remark', () => {
    const low = box((m) => `M50 ${10 + every.indexOf(m.id)}V${m.params.capHeight}H150V${10 + every.indexOf(m.id)}Z`)
    expect(overshoots(low).map((l) => l.masters)).toEqual([every])
  })
})
```

Run `bun test packages/engine/src/drawing-lint.test.ts`. Today the first two fail: each receives one list of masters and expects two. The third passes today and must keep passing: it stops the fix from putting the measured amount in the key, which would show one remark per master.

**The change.**

- Add to `DrawingLint` an optional `data: { what: 'stem' | 'side' | 'flat' | 'curve' | 'span'; line?: LintLine; got: number[]; want: number | number[] }`, with `LintLine = 'baseline' | 'xHeight' | 'ascender' | 'capHeight'`. The agents' tools that draw return the remarks, so `data` shows there too. `got` is what was measured and `want` what was expected, each rounded with `Math.round`:

| `what` | `got` | `want` |
| --- | --- | --- |
| `stem`, `side` | the odd widths, rounded first and then without repeats, in the order found | the width in the reference letter |
| `flat` | one number, the height of the flat end | the height of the line |
| `curve` | one number, the height of the curve | the height the curve of the reference letter reaches |
| `span` | `[lowest, highest]` of the drawing | `[descender, top of the line]` |

- `agreementLints` fills it: `compare` receives `'stem'` or `'side'` instead of «Asta» or «Lado curvo», and chooses between those two words inside its sentence, with no table. `line` receives a `LintLine` instead of «la línea de base» and the rest; a constant `LINES` keeps the four Spanish names.
- **Both remarks of `line` store `data.line`**: the flat end (`what: 'flat'`) and the curve (`what: 'curve'`). The second test fails without the latter.
- `lintContours` fills it for the `metrics` remark, with `what: 'span'`.
- In `lintGlyph`, the key of a remark that has no contour becomes `` `${l.id}:${l.data?.what}:${l.data?.line}` ``, and `inherited` compares `data`, amounts included, instead of `detail`.

**Rules and decisions.** In `rules.ts`, delete the reader with `detail.split(' ')[0]`, and in the rule for `^call:compare#2` replace `text('check')` with `skip('identifier')`. In `engine.json`, two keys are renamed and nothing else changes:

| Row that goes | Row that comes | Its `id` |
| --- | --- | --- |
| `{what} de {join}; en la {letter} mide {n0}.` | the same with `{0}` for `{what}` | `engine.draw.notice.stem` |
| `El extremo recto queda en {n0}; {name} está en {n02}.` | the same with `{LINES}` for `{name}` | `engine.draw.notice.overshoot.flat` |

«Asta», «Lado curvo» and the four names of lines keep their keys.

**Acceptance check.** Standard checks. All tests of `drawing-lint.test.ts` pass, among them "converting any letter brings no remarks". A reviewer draws a letter I ten units short at both ends and sees two remarks under «Para revisar», in `apps/web/src/components/DrawingNotes.tsx`.

**Risk and way back.** A letter can show more remarks than before: that is the fix. Too many would fail the tests that expect none. Nothing is saved, so reverting the commit is enough.

## PR 2. A check says which master it is about

**Goal.** The review list joins the same trouble in several weights by its data, so it works in any language.

**The defect (B002).** `byWeight`, a private function in `apps/web/src/components/Review.tsx`, finds the master by looking for « (Bold)» at the end of a check's title: `c.title.endsWith(...)`. A sentence that names the weight elsewhere would stop being joined, in silence.

**Scope.** Seven checks carry the id of their master, their titles stop naming it, and the name is added where the title is shown. What people read stays the same. Agents read the same titles; in `run_checks` without a proposal, where the answer is the list of checks as JSON, each of the seven also gains a field `master` with the id. Not in scope: `legibility.counter`, which names the master at its end, without brackets and is not joined today.

**Files.** `packages/engine/src/checks.ts` and its test; `apps/web/src/components/Review.tsx`; `apps/web/src/lib/review.ts` and `apps/web/src/lib/review.test.ts` (new here); `apps/server/src/tools.ts`; `lib/rules.ts`; `decisions/engine.json` and `decisions/web.json`; the two generated files.

**Depends on.** Nothing.

**Write these tests first.** In `packages/engine/src/checks.test.ts`, inside `describe('runChecks')`:

```ts
test('a check about one master carries its id, and its title does not name it', () => {
  const p = newProject('broken')
  p.masters[0].params = { ...p.masters[0].params, ascender: 600 }
  const c = runChecks(p, controlBuilt(p)).find((x) => x.id === 'metrics.ascender')!
  expect([c.master, c.title.includes(p.masters[0].name)]).toEqual([p.masters[0].id, false])
})
```

It fails today. Then the new file `apps/web/src/lib/review.test.ts`, which fails because `./review` does not exist:

```ts
import { expect, test } from 'bun:test'
import type { Check } from '@lab/engine'
import { byWeight } from './review'

const masters = [{ id: 'light', name: 'Light' }, { id: 'bold', name: 'Bold' }]
const line = (title: string, detail: string, glyphs: string[]): Check => ({ id: 'legibility.aperture', severity: 'warn', title, detail, glyphs })
const closed = (master: string, detail: string): Check => ({ id: 'legibility.aperture', severity: 'warn', title: 'Closed aperture', master, detail, glyphs: ['c', master === 'bold' ? 'e' : 'a'] })

test('the same check in two masters is one line that names both, in any language', () => {
  expect(byWeight([closed('light', 'aperture 0.30.'), closed('bold', 'aperture 0.20.')], masters)).toEqual([
    line('Closed aperture (Light, Bold)', 'Light: aperture 0.30. Bold: aperture 0.20.', ['c', 'a', 'e']),
  ])
})
test('a check of one master keeps its detail and names it; one of the whole font is left alone', () => {
  const whole: Check = { id: 'coverage.missing', severity: 'warn', title: 'Missing (Bold)', detail: 'x' }
  expect(byWeight([closed('bold', 'aperture 0.20.'), whole], masters)).toEqual([line('Closed aperture (Bold)', 'aperture 0.20.', ['c', 'e']), whole])
})
test('two values of one check are two lines', () => {
  const ratio = (master: string, r: string): Check => ({ id: 'legibility.xRatio', severity: 'warn', title: `Ratio ${r}`, master, detail: 'd' })
  expect(byWeight([ratio('light', '0.60'), ratio('bold', '0.62')], masters).map((c) => c.title)).toEqual(['Ratio 0.60 (Light)', 'Ratio 0.62 (Bold)'])
})
```

**The change.**

- `Check` gains `master?: string`. It is set, and the name leaves the title, in `metrics.ascender`, `metrics.xheight`, `metrics.descender`, `spacing.tabular`, `kerning.max`, `legibility.xRatio` and `legibility.aperture`.
- `checks.ts` exports `checkTitle(check, masters)`, which returns the title followed by « (name)» when the check has a master and `masters` has that id. In any other case it returns the title alone: it never shows an id and never throws.
- `byWeight` moves to `apps/web/src/lib/review.ts` and receives the masters, not their names. The move is part of the fix and not a rename: the function is private to a component, a test cannot import it there, and it keeps its name. Make it a commit of its own. It joins checks with the same id and title, both with a master. The title stays in the comparison because `legibility.xRatio` holds a figure: two figures are two lines today. **The checks it returns have the whole title and no `master`**, so that nothing adds the name twice; `apps/web/src/lib/judge.ts` uses that title for the undo label.
- In `apps/server/src/tools.ts`, `run_checks` has two branches. **Without a proposal**, each check returned has its title replaced by `checkTitle(check, p.masters)` and keeps `master`; the text and `data` are the same list. **With a proposal**, only the lines of text go through `checkTitle`: the checks it settles with `p.masters`, because they speak of the font as it was, and all the others with `after.masters`. `data` holds the checks as the engine gives them, title without the name and `master` beside it.

**Extra tasks.** Haiku: find any other reader of a check's title. Input: `grep -rn "\.title" packages/engine/src apps/server/src apps/web/src`. Output: list of path and line; Opus opens each.

**Rules and decisions.** In `rules.ts`, delete the reader with `title.endsWith(`; the one with `c.id + c.title` stays. In `engine.json`, seven keys are renamed: those of `engine.check.` followed by `metrics.ascender.title`, `metrics.xheight.title`, `metrics.descender.title`, `spacing.tabular.title`, `kerning.max.title`, `legibility.xRatio.title` and `legibility.aperture.title`. Each new row is the old text without ` ({name})`. In `web.json`, the three entries `review.byMaster.*` go from `web:components/Review.tsx:` to `web:lib/review.ts:`: `{stem} ({join})`, `{detail} {at}: {detail2}` and `{at}: {detail}`. Keep the variable names `stem`, `at` and `detail` and the hashes stay. If your code writes one of the three no more, delete its entry.

**Acceptance check.** Standard checks, and `bun test apps/server/src/compare.test.ts --timeout 60000`. A reviewer creates a typeface from **Neutra**, sets «Apertura» to 0.2 in Light and Bold, and sees one line, «Apertura cerrada (Light, Bold)», before and after the change. The check exists only below 0.3 and only when the brief lists `ui` among its uses, as Neutra's does.

**Risk and way back.** A program that takes the weight from a title in the `data` of `run_checks` with a proposal has to read `master`; through the MCP server agents receive only the text. Accepted notices do not depend on titles: their key is the id and the glyph (`packages/engine/src/accepted.ts`). Revert the commit.

## PR 3. A blocked release says why with a code

**Goal.** The HTTP reply says with a code and data what blocks a release and in which half of the family, and no sentence is edited to say it.

**The defect (B003).** When the other half of a family (its upright or its italic) stops a release, `apps/server/src/release.ts` replaces the words «Release bloqueado:» inside the sentence of `releaseProblem`. Any change to that sentence breaks the replacement in silence.

**Scope.** `releaseProblem` and `pairProblem` return a code and data; one function writes the same Spanish sentences; the reply to the browser gains `code` and `data` beside `error`. Agents read the same sentence as today: `apps/mcp/src/index.ts` and `apps/server/src/agent.ts` pass on only the message, and PR 9 adds the code there. Not in scope: codes for the other errors (PR 9), and the defect that a failed release deletes the previous files (B010, later).

**Files.** `apps/server/src/release.ts`, `apps/server/src/italic.test.ts`, `lib/rules.ts`, `decisions/server.json`, and the two generated files.

**Depends on.** Nothing.

**Write this test first**, in `apps/server/src/italic.test.ts`, before the test "an italic alone still goes out, and QA says what it misses":

```ts
test('a release stopped by the other half says which half, as data and in words', async () => {
  const id = (await mate('romana'))!, p: Project = (await call('GET', `/api/projects/${id}`)).body
  const empty = { kind: 'outline' as const, masters: Object.fromEntries(p.masters.map((m) => [m.id, { d: '', adv: 500 }])) }
  const put = await call('PUT', `/api/projects/${id}`, { project: { ...p, glyphEdits: { ...p.glyphEdits, n: { drawing: empty } } } })
  expect(put.status).toBe(200)
  const r = await call('POST', '/api/projects/romana/release', {})
  expect([r.status, r.body]).toEqual([409, { error: 'Release bloqueado por la cursiva: esta letra tiene el dibujo vacío: n. Dibújalas o quita su dibujo.', code: 'drawings-empty', data: { half: 'italic', glyphs: ['n'] } }])
  await call('POST', `/api/projects/${id}/restore`, { rev: p.rev })
})
```

Run `bun test apps/server/src/italic.test.ts -t "the italic is a new project|stopped by the other half"`; the first name is there because it creates the italic that the second uses. Today the sentence matches and `code` and `data` are missing.

**The change.**

- A type `Problem`, `{ code, data }`. `data` is always there, empty when there is nothing to say. `half` (`'upright'` or `'italic'`) is there only when the trouble is in the other half of the family.

| `code` | `data` | When |
| --- | --- | --- |
| `letters-missing` | `{ letters, half?, earlier? }` | letters not drawn yet |
| `drawings-empty` | `{ glyphs, half?, earlier? }` | drawings with nothing in them |
| `canvas-empty` | `{ half?, earlier? }` | an empty canvas with no letter drawn |
| `italic-upright` | `{ earlier? }` | the italic has a master without slant |
| `upright-slanted` | `{ earlier? }` | the upright has a slanted master |
| `place-missing` | `{ kind, id?, name?, axis, half?, earlier? }` | a master or an instance has no place on an axis |
| `place-unknown-axis` | `{ kind, id?, name?, axis, stray, half?, earlier? }` | the same, and it names a tag that is no axis |
| `place-taken` | `{ kind, id?, name?, axis, other, half?, earlier? }` | the same, and a master already stands at the default |

- `releaseProblem` and `pairProblem` return `Problem | null`. `letters` holds all of them; only the sentence stops at thirty.
- `sayProblem(problem)` writes the sentence. It has a constant `head`: «Release bloqueado por la cursiva:» or «por la redonda:» with a `half`, «Release bloqueado:» without. Each of its five cases returns `${head}` and the rest of today's sentence.
- `build` adds `half: mate.half` to the `data` of whichever of the first three the other project has, and throws `new HttpError(409, sayProblem(why), why)`. `HttpError` already sends its third argument to the browser (`apps/server/src/errors.ts` and `onError` in `apps/server/src/app.ts`).

**Extra tasks.** Opus: compare the five sentences before and after, for one and for several letters, and for each half. Input: the diff. Output: a table in the pull request.

**Rules and decisions.** In `rules.ts`, delete the reader with `replace('Release bloqueado:'`. The rule for `release.ts` that names `releaseProblem`, `pairProblem` and `call:replace#1` has to name the new places: its pattern becomes `/^returned < var:sayProblem|^var:(head|ALONE)\b/`. Without that, the sentences pass as text of an exported file (`export`) and nothing complains; check that every one of them has the kind `error`. In `server.json`:

- Five keys are renamed and nothing else changes. Each new row is the old text with `{head}` for «Release bloqueado:» (and the names of your variables). The ids: `export.blocked.lettersMissing.error` for the missing letters, and also for the empty canvas; `export.blocked.emptyDrawing.error`; `export.blocked.italicUpright.error`; `export.blocked.uprightSlanted.error`.
- «Release bloqueado por la {0}:», «cursiva» and «redonda» keep their keys, and so do «esta letra tiene», «estas letras tienen» and «…».
- One new row, «Release bloqueado:», gets `{ "id": "export.blocked.lettersMissing.error", "decision": "remove", "note": "The opening of the five sentences that block an export. Each final message, export.blocked.*, has its own opening inside." }`. The inventory grows by that row.

**Acceptance check.** Standard checks. `bun test apps/server/src/italic.test.ts apps/server/src/lettering/lettering.test.ts --timeout 60000` passes; the second file asserts one of these sentences whole and is not edited. A reviewer empties a letter of an italic, asks for the release of its upright and reads the same words as before.

**Risk and way back.** A sentence that changed by accident; the comparison table is there for that. Nothing is saved. Revert the commit.

## PR 4. A brief weighs the same in Spanish and in English

**Goal.** When an agent asks for variations of a typeface, the words of its brief push them the same way in both languages.

**The defect (B067).** `briefBias`, in `apps/server/src/tools.ts`, runs the patterns of `BRIEF_BIAS` over the project's brief to decide where `generate_variations` looks. `/geometr|técnic|…/i` matches "geometric" and not «geométrica», because of the accent. The starting points Prisma, Órbita and Sigilo say «geométrica» in their brief. Once PR 29 writes those briefs in English, the pattern would start to match and the same seed would give other variations. Tried on all fourteen starting points: the bias changes in those three, and the variations in Prisma and Órbita.

The pattern reads the **brief** (purpose, uses, personality, references, constraints, intent), not the font's description.

**Scope.** Accents are removed before the patterns run. Not in scope: patterns for other languages (`B048`).

**Files.** `apps/server/src/tools.ts`, `apps/server/src/variations.test.ts`. No rule and no decision changes; the extractor only regenerates `extraction-summary.json`.

**Depends on.** Nothing. PR 29 depends on it.

**Write this test first**, at the end of `apps/server/src/variations.test.ts`:

```ts
test('a brief moves the variations the same in Spanish and in English', () => {
  const p = newProject('x', 'X'), of = (personality: string[]) => variations({ ...p, brief: { ...p.brief, personality } }, { n: 4, seed: 5, spread: 0.4 } as never).bias
  for (const [es, en] of [['geométrica', 'geometric'], ['técnica', 'technical'], ['cálida', 'warm'], ['orgánica', 'organic'], ['elegante', 'elegant'], ['compacta', 'compact']])
    expect([es, of([es])]).toEqual([es, of([en])])
})
```

It fails today on «geométrica».

**The change.** In `briefBias`, the joined text goes through `.normalize('NFD').replace(/\p{M}/gu, '')`. In `BRIEF_BIAS`, the alternatives with an accent or an ñ are written without it (`pequen`, `calid`, `ludic`, `tecnic`, `organic`, `solid`), or they would never match again.

**Extra tasks.** Sonnet runs, Opus looks: contact sheets of Prisma and Órbita, same seed, before and after. Input: `generate_variations` in a throwaway lab. Output: two images per typeface in the pull request.

**Acceptance check.** Standard checks, and the four contact sheets.

**Risk and way back.** **This one does change a result.** For a typeface with «geométrica» in its brief, the same seed gives other variations from now on: squarer, with less contrast, as the pattern always meant. No saved project, drawing or release changes. If the designer prefers the old sheets, the way back is to leave `geometr` out of the pattern, which also keeps both languages equal.

## PR 5. Pasting is known by the action, not by its label

**Goal.** When the lab refuses a drawing, it says whether it was pasted or drawn, in any language.

**The defect (B068).** In `apps/web/src/lib/drawing.ts`, `addPaths(label, …)` receives the words for the undo step and compares them, `label === 'pegar'`, to choose between «No se pegó» and «No se dibujó». Translate the label where it is passed and a failed paste would say that nothing was drawn.

**Scope.** `addPaths` receives an id. The words stay. Not in scope: `'trazo'` and `'contorno'`, which are values that travel in the clipboard and not text.

**Files.** `apps/web/src/lib/drawing.ts`, `apps/web/src/modes/glyph/Canvas.tsx`, `apps/web/src/lib/limits.test.ts`, `lib/rules.ts`, `decisions/web.json`, and the two generated files.

**Depends on.** Nothing.

**Write this test first**, in `apps/web/src/lib/limits.test.ts`, before the test "points stop at the edge of the paper":

```ts
test('a drawing refused says whether it was pasted or drawn, by what was done and not by its label', () => {
  const many = Array.from({ length: L.contours + 1 }, (_, i) => rectangle({ x: i, y: 0 }, { x: i + 5, y: 5 }))
  addPaths('paste', 'contorno', many)
  addPaths('rectangle', 'contorno', many)
  expect(st().toasts.map((t) => t.text.split(':')[0])).toEqual(['No se pegó', 'No se dibujó'])
  addPaths('paste', 'contorno', [rectangle({ x: 0, y: 0 }, { x: 50, y: 50 })])
  expect(st().past.at(-1)?.label).toBe('n: pegar')
})
```

Run `bun test apps/web/src/lib/limits.test.ts`. Today it fails: both messages say «No se dibujó».

**The change.** A table in `drawing.ts` gives each action its undo label: `paste` («pegar»), `stroke` («dibujar un trazo»), `contour` («dibujar un contorno»), `rectangle` («dibujar un rectángulo») and `ellipse` («dibujar una elipse»). The first argument of `addPaths` is one of those five ids. Its callers are `pastePaths` (twice), the end of a draft in the same file, `Canvas.tsx`, and two calls in `limits.test.ts` that pass «dibujar un trazo» and now pass `stroke`. Call the table `ADDED`.

**Rules and decisions.** In `rules.ts`, the rule for history messages of the dashboard (it starts with `^call:(edit|change|endGesture|addPaths|`) loses `addPaths` and gains `|^prop:\w+ < var:ADDED$`. In `web.json`, the keys of «dibujar un rectángulo» and «dibujar una elipse» are renamed, because they move from `Canvas.tsx` to `drawing.ts`. «pegar» is now written once, so its second entry, the one whose key ends in `~1`, is deleted. One of the three equal rows `{name}: {label}` becomes `{name}: {ADDED}`: rename the entry that ends in `~2`.

**Acceptance check.** Standard checks. A reviewer pastes more than 400 contours and reads «No se pegó»; draws a rectangle, and the undo step still says «dibujar un rectángulo».

**Risk and way back.** An action left without its label does not compile. Revert the commit.

## PR 6. Parameter groups have an id apart from their name

**Goal.** The names of the parameter groups can change or be translated without emptying a group.

**The defect (B004).** «Proporciones», «Color», «Forma», «Remates» and «Ritmo» are both the heading on screen and the value of `ParamSpec.group` that gathers the parameters. The list is repeated in five files.

**Scope.** Ids `proportions`, `stroke`, `shape`, `terminals` and `spacing`, one exported list, and one table of Spanish labels. The headings stay as they are. Not in scope: the two new groups and the parameters that change group (PR 37).

**No migration is needed.** `B004` speaks of saved lock names. None were found: the locks of the breeding mode live in memory (`apps/web/src/lib/criadero.ts`), and no file under `projects/` holds a `group:` name. Saved proposals name them in prose and stay as saved.

**Files.** `packages/engine/src/params.ts` (the type and 38 parameters), `packages/engine/src/breed-font.ts`, `apps/web/src/components/Inspector.tsx`, `apps/web/src/lib/criadero-fuente.ts`, `apps/web/src/lib/variations.ts`, `apps/web/src/modes/Variations.tsx`, `apps/server/src/agent.ts` (prints the group in the agent's prompt), their tests `packages/engine/src/breed-font.test.ts` and `apps/web/src/lib/variations.test.ts`, and `lib/rules.ts`. In `apps/web/src/components/CommandPalette.tsx`, the comparison with its own group «Glifos» gets the same treatment.

**Depends on.** Nothing.

**Tasks.** Sonnet: first a test in `packages/engine/src/breed-font.test.ts`, "group ids are not words of the interface", that expects every `PARAM_SPECS[i].group` to be one of the five ids, and the exported list to hold the five in the order given above; then the change. In `PARAM_SPECS` the groups are interleaved, and its order is not touched. Haiku: search for the five Spanish names in `packages`, `apps` and `scripts`, output path and line. Opus: reads the search result and the order of the lists.

**Acceptance check.** Standard checks. A test with a fixed seed breeds the same child before and after: write its expected value on `main` first.

**Risk and way back.** **The order of the groups and of `PARAM_SPECS` must not change**: breeding draws random numbers by position, so another order gives other children for the same seed. The seeded test detects it. Revert the commit.

## PR 7. The judge returns codes, and one module writes its sentences

**Goal.** What a change makes better or worse can be said in any language, with one source for the judgement.

**The defect (B005).** `judge.ts` builds sentences with Spanish grammar: `nameOf` chooses «el» or «la», `and` chooses «y» or «e», `accepted.ts` turns «de el» into «del». One is wrong today: «rn» y «hi» should read «e».

**Scope.** `Finding.text` becomes `Finding.note`, a union of codes with their data. A new module, `packages/engine/src/words.ts`, holds the three grammar functions and every sentence, moved as they are, with `sayFinding(note)`. Only «y» changes, to «e» before «hi». Not in scope: thresholds, order and ids of the findings; the catalog (PR 23).

**Files.** `packages/engine/src/judge.ts`, `packages/engine/src/accepted.ts`, `packages/engine/src/words.ts` (new here); their readers `apps/web/src/components/Judge.tsx`, `apps/web/src/components/Review.tsx`, `apps/web/src/lib/judge.ts`, `apps/server/src/tools.ts`; tests `packages/engine/src/judge.test.ts`, `packages/engine/src/judge-quiet.test.ts`, `apps/server/src/compare.test.ts`; `lib/rules.ts` and `decisions/engine.json`; `AGENTS.md`, where it says that the sentences are written in `judge.ts`. 78 texts of the inventory.

**Depends on.** Nothing.

**Tasks.** A script (Sonnet writes it) saves every finding of `judge` between each starting point and three seeded variations of it, on `main`: id and sentence. Sonnet: a test in `judge.test.ts`, "a finding carries a code and data, and no sentence", then the move. Script again: the same list from the branch. Opus: reads the difference, which must be only the «e».

**Acceptance check.** Standard checks, the two lists, and `bun scripts/juez.ts` with its sheets looked at.

**Risk and way back.** A finding that changes id would wake notices the designer had accepted; the list detects it. Revert the commit.

## PR 8. History and undo save what happened, not a sentence

**Goal.** A history entry written from now on can be read in the language of whoever opens it.

**The defect (B006).** The message of a history entry, the label of an undo step and the name of a snapshot are Spanish sentences. The last undo label is sent to the server as the message of the save.

**Scope.** `HistoryEntry` and `SaveMeta` in `apps/server/src/store.ts` gain an optional `note: { code, data }` beside `message`. `edit`, `endGesture`, `replaceProject` and `takeSnapshot` in `apps/web/src/lib/store.ts` accept a text or a note. The messages the server writes by itself (created, restored, italic made, born from a piece) carry a note. `message` keeps today's words until PR 29. The labels of each screen turn into notes when that screen is moved (PR 13 to PR 22). Not in scope: rewriting any saved file.

**Files.** `apps/server/src/store.ts`, `apps/server/src/app.ts`, `apps/server/src/lettering/store.ts`, `apps/server/src/lettering/routes.ts`, `packages/lettering/src/species/project.ts`, `apps/web/src/lib/store.ts`, `apps/web/src/lib/persistence.ts`, `apps/web/src/lib/api.ts`, `apps/web/src/lib/lettering.ts`.

**Depends on.** Nothing.

**Tasks.** Sonnet: tests first, in `apps/server/src/server.test.ts`: "a save with a note keeps it in the history", "an entry saved before notes is returned as it was", "a note that is not a code and plain data is refused"; then the change. Opus: which data each code keeps, so that an entry still makes sense after a glyph or a master is renamed (ids and the names of that moment, never a formatted number).

**Acceptance check.** Standard checks. A project saved by `main` opens, saves, undoes and shows its old history; its `history/` files from before are byte for byte the same.

**Risk and way back.** This one writes to saved projects. The field is optional and an older version of the lab ignores it, so reverting loses only the notes. Test that by opening with `main` a project saved by the branch.

## PR 9. Every error has a code

**Goal.** An agent can act on an error by its code, and the dashboard can say it in its own words.

**The defect (B023).** The dashboard shows the server's `error` string as it comes, so people read validator output in English and agents read Spanish.

**Scope.** `HttpError` requires a code; `badRequest` and `notFound` too, so a missing one fails `tsc`. The replies of `apps/server/src/worker.ts` and the errors sent by the browser workers carry one. Agents get it too: `apps/mcp/src/index.ts` and `execute` in `apps/server/src/agent.ts` put it before the message, `[code] message`. The words stay. Not in scope: showing sentences by code (PR 26) and turning agents' errors into English (PR 40).

**Files.** `apps/server/src/errors.ts`, `apps/mcp/src/index.ts`, `apps/server/src/agent.ts`, and every file that throws, found with `grep -rnE "new HttpError\(|badRequest\(|notFound\(" apps/server/src`; the workers `apps/web/src/lib/*.worker.ts`; `pipeline/fontlab/worker.py`.

**Depends on.** PR 3, which sets the form of code and data.

**Tasks.** Sonnet: a test in `apps/server/src/server.test.ts`, "every refusal carries a code", over one bad call per route; the change of type; then the calls that `tsc` names. The codes are the `server.error.…` ids of `decisions/server.json`. Opus: whether two causes share a code that an agent would treat differently.

**Acceptance check.** Standard checks. `bun scripts/copy-audit/agent-surface.ts` runs, and the only difference in its output is the codes.

**Risk and way back.** An agent that compares whole answers sees the code in front. Revert the commit.

---

# Part 2. The catalog and its checks

## PR 10. The catalog, with the trash as its first area

**Goal.** A developer can add a sentence with plurals and variables, in one place, and the type check stops a mistake. The designer sees no difference.

**Scope.** The package, the converter from the decisions, and one real area read at run time: the trash (`apps/web/src/components/Trash.tsx`, 54 texts), chosen because it has plurals, dates and dialogs. Not in scope: English on screen, the language setting, the compiled build.

**Files, all new.**

- `packages/copy/package.json` (`@lab/copy`) and `packages/copy/src/index.ts`.
- `packages/copy/src/types.ts`: a message is a string, `{ plural, of }` or `{ select, of }`, whose cases are messages in turn. Variables are written `{name}`, or with a kind: `{count:number}`, `{change:signed}`, `{share:percent}`, `{letters:list}`, `{letters:quotedList}`, `{at:dateTime}`. The prototype to start from is `i18n/prototypes/typed-catalog/src/types.ts`; it cannot nest and has only `number`.
- `packages/copy/src/format.ts`: the formatter. Whole numbers under 1,000 are written without `Intl`. `Intl` objects are made when first needed.
- `packages/copy/src/languages.ts`: the registration of each language: code, own name, reading direction, required plural forms.
- `packages/copy/src/languages/en/` and `packages/copy/src/languages/es/`: one file per area. Each language's `index.ts` joins them.
- `packages/copy/src/say.ts`: a note to a sentence, one `switch` in which a code without a sentence does not compile.
- `apps/web/src/lib/copy.ts`: `t(id, variables)` for the dashboard, and a component for sentences with an element inside (a link, a bold word).
- `scripts/copy/convert.ts`: reads `decisions/` and `inventory.json` and writes the files of one area.

`apps/web/src/main.tsx` changes: it loads the catalog, then imports `./App`. 201 texts of the dashboard are read when their module loads (`i18n/review.md`), so the order matters.

**What the converter does.**

- The decisions are in ICU MessageFormat, with its quotation rule: `'{'` is a brace to be shown. The converter parses them itself, with tests.
- English comes from the decisions. **Spanish comes from the inventory: today's words**, so that nothing changes on screen. The final Spanish waits for PR 32 to PR 34.
- Rows that share an id become one message. When today's sentence is glued from several rows (205 messages, `decisions/README.md`), the converter writes them in order beside the message, and a person joins them.
- Four formats are the lab's own and not ICU's: a list, a list with each item in quotation marks, a relative time and a file size. The same README defines them.
- A choice in the middle of a sentence is turned into whole sentences, one per case. If a message would come out with more than twelve, the converter stops and names it: it is split by hand.
- The 206 texts decided as `remove` are of three kinds, and the `note` of each says which. A piece of a longer sentence goes into that sentence. An id, a key or console output is not a text: it stays in the code and goes to the allowlist. A text people see today and will not see later enters the catalog under its own id with a mark, `retired`, and PR 34 deletes it.
- The 14 messages of `decisions/settled.md`, "Messages with no row today", come from its table. Each enters the catalog with the pull request that first shows it, and not before, or it counts as unused.
- Texts only agents read are skipped. They stay in English beside their tool, in `apps/server/src/specs.ts` and its like, which `AGENTS.md` makes their one source. Their `es` column is not used.

**The inventory is frozen from here.** Texts start to leave the code, so `inventory.json` and `decisions/` stay as the record of the audit and are not regenerated or edited again. The extractor stops scanning `packages/copy/src/languages/`. So here leave out the plain `extract.ts`, which would rewrite them, and run only `--strict`, which writes nothing. It ends with problems, and may list only rows of `Trash.tsx` and the two generated files as out of date; paste the list. **Delete the step "Copy audit" of `.github/workflows/ci.yml` in this pull request**: it runs the same check, which fails by design from here. PR 11 replaces the check with the gate.

**Depends on.** PR 1 to PR 9.

**Tasks.** Opus: `types.ts` and `format.ts`, with tests that use `@ts-expect-error` for each mistake of the table "What the type check still catches" in `i18n/review.md`, and one for each inside a nested case. Sonnet: converter and the trash area. Script: converts every area into a temporary folder and type checks it, to learn now which messages do not fit. Opus: what to do with those.

**Acceptance check.** Standard checks. `bun test packages/copy`. All areas convert. The trash shows the same texts in a walk before and after (`--only` with its states, listed by `--list`), and moving to the trash, restoring and erasing work with the keyboard. Dragging and typing compared with `main`.

**Risk and way back.** The dashboard gets heavier until PR 12, by the texts of one area; say by how much. If the nested types make `tsc` slow (control 134 ms, prototype 220, `i18n/findings.md`), report it before going on. Revert the commit.

## PR 11. CI refuses text outside the catalog

**Goal.** Nobody can add a hard-coded text, an unused message or a forbidden name without CI saying so.

**Scope.**

- A mode `--gate` in `extract.ts`. It compares the visible texts left in the code with a new file, `hardcoded.json`, beside it, which holds a number per source file. More than the number fails; fewer fails too, until the number is lowered. It reaches an allowlist of sample texts and proper names in PR 27.
- `scripts/copy/check.ts`, new: messages nobody uses, ids that are not written whole at the call, words that `names.json` forbids.
- `compare-walks.ts`, new, in the same folder: takes two folders written by `walk.ts --out` and prints the texts that only one of them shows, by state.
- In `.github/workflows/ci.yml`: both checks, and `bun run --cwd apps/web build`. CI does not build the dashboard today.
- The tolerance: `measure.ts --compare` accepts 0.3 kB of growth on the first visit and prints it. Today it accepts 0 bytes.
- The baseline again, quiet, on the machine and day PR 12 is measured: `bun scripts/copy-audit/measure.ts`, about 70 minutes.

The gate takes the place of the extractor in the standard checks.

**Files.** Those named, `measure/report.ts`, `baseline/baseline.md` and `baseline.json`, `AGENTS.md` ("Checks before you call work done", and the exceptions listed in #35).

**Depends on.** PR 10.

**Tasks.** Sonnet: the scripts and CI. Script: the first `hardcoded.json`. Haiku: the baseline, on a quiet machine. Opus: tries to get a text past the gate in six ways (attribute, template, conditional, constant, CSS, worker) and says which pass.

**Acceptance check.** Standard checks. A branch with each planted mistake fails CI, with a message that says what to do. CI green on ubuntu and windows.

**Risk and way back.** False alarms teach people to raise the number, so the reviewer asks why whenever one goes up. Way back: remove the CI step.

## PR 12. One production build per language

**Goal.** A visit to a production build downloads one language and no message ids.

**Scope.** The build plugin, the script that builds each language, and the page that chooses. The dev server does not change. While only Spanish exists on screen, English is built with the trash alone and used only in tests.

**Files.** New: `apps/web/copy-plugin.ts`, `apps/web/build.ts`. Changed: `apps/web/vite.config.ts`, `apps/web/package.json` (script `build`), `apps/web/index.html`, `measure/bundle.ts` and `lib/lab.ts`, which run `vite build` themselves. They have to use the new script and weigh one language alone, starting from `dist/<code>/index.html`, because the chosen page no longer names its scripts in its HTML.

**How.**

- The plugin runs only in the build (`apply: 'build'`). Its `transform` replaces `t('id', { … })` with the sentence. Start from `i18n/prototypes/review-compiled/plugin.ts`, about 95 lines. It lacks source maps, following the import of `t` instead of its name, and the kinds and nesting of PR 10.
- Vite 8 offers `transform` the parsed tree and a `magicString` during a build, both marked experimental; returning that object as `code` gives the source map. If it is absent, the plugin must fail and not skip the file.
- Workers are bundled apart. Plugins of the main configuration do not reach them in a build, so the plugin is also given in `worker.plugins`, a function that returns new instances.
- `apps/web/build.ts` calls Vite's `build()` for each registered language, with `outDir` `dist/<code>`, `base` `/<code>/` and `build.manifest: true`. Then it writes `dist/index.html`: a script in `<head>` reads the saved language, and adds the stylesheet and the module script of that build, taken from its manifest. The page does not redirect, so the address and its `#` stay.

**Depends on.** PR 11.

**Tasks.** Opus: plugin, with a test that compiles **every message of every language with sample values and compares it with the formatter's result**. Sonnet: build script and page. Haiku: measures.

**Acceptance check: this one decides whether the approach stays.** Standard checks, the comparison test, and:

1. `bun scripts/copy-audit/measure.ts --compare` in full. The first visit grows 0.3 kB at most, and the first letters, dragging and typing are not worse.
2. The browser asks for no file of the other language (network list, pasted).
3. No flash: a recording of ten cold loads with the CPU slowed four times shows no other language, no id, and no empty page that `main` does not show.
4. An id held in a variable stops the build with a clear message.

**If it fails:** switch the plugin to its other mode, numbered ids, one build for all languages (+3.6 kB on the dashboard, 0.87 %, `i18n/review.md`), and ask the owner to grant it before going on. If the owner prefers no plugin, drop this pull request; no message changes in either case.

**Risk and way back.** A wrong sentence only in the build. The comparison test is the defence. Nobody serves a production build today.

---

# PR 13 to PR 44, and what comes later

The detail of each is in the file `plan.md` of `docs/copy-audit`, below the line "Detail of PR 13 onwards". Read that before starting any of them.

| Part | Pull requests | Depends on |
| --- | --- | --- |
| **3. Texts move to the catalog; the Spanish stays** | **PR 13** to **PR 22** dashboard, by area. **PR 23**, **PR 24** engine. **PR 25** lettering package. **PR 26** server and pipeline. **PR 27** starting points | PR 11 |
| **4. English and the language setting** | **PR 28** English catalog, numbers, dates. **PR 29** what the lab writes into projects and files. **PR 30** language setting, not yet offered. **PR 31** layouts | Part 3 |
| **5. The final Spanish words** | **PR 32** to **PR 34**, by area | Part 4 |
| **6. Controls that move** | **PR 35** to **PR 38**, by group. **PR 39** English is offered | Part 5 |
| **7. What agents receive** | **PR 40**, **PR 41** | PR 39 |
| **8. The English codebase** | **PR 42** to **PR 44** | Part 7 |

**L1 to L13** are the defects that are not about translation. They can start at any time, and **L1 to L3 can lose the designer's work, so they go first if there is someone free**: L1, a lettering piece is as safe as a typeface; L2, a failed release leaves the previous files; L3, the trash restores what was thrown away.

# Gates of every pull request

Some gates cannot be met at the start; the second column says from when. Where this table and "Quality gates" of #35 differ, follow this table.

| Gate | Applies |
| --- | --- |
| The description answers each point of "Done means", with evidence | always |
| `scripts/identity.ts` gives the same result: this work never alters a drawn letter | whole files equal, except in PR 29, which leaves the description out |
| Projects saved before the change open, save, undo and export | always, in the browser check, with a copy of the samples of `main` |
| The screens touched are used in a real browser, keyboard included, and the screenshots are looked at | always, in Spanish |
| The same in English | from PR 30. Before it, English is not on any screen |
| A full walk, every screen and state | PR 13 to PR 28 in Spanish, for their area; every state in both languages at PR 30 and PR 39 |
| A reviewer who did not write it tried to break it, and every finding is fixed or answered | always |
| The extractor ends `--strict` without problems | PR 1 to PR 9. From PR 11, `--gate` |
| First load, bundle, dragging and typing are not worse than the baseline beyond its noise, with 0.3 kB allowed. Measure a "worse" twice | from PR 12. PR 6 to PR 10 are compared with `main` |
| CI is green on ubuntu and windows. macOS is checked after merging | always |
| No Spanish outside the Spanish catalog, sample texts, brand names and `README.es.md` | new names and comments, always. The whole repository, at PR 44 |
| No personal data and no local path: the repository is public | always |
| Merged only with permission | always |

# Questions for the owner

None blocks the start. The recommendation applies unless the owner writes the last column.

| | Question | Recommendation | To overrule, write |
| --- | --- | --- | --- |
| 1 | How much may the first visit grow? (PR 11) | 0.3 kB for the mechanism. Zero is impossible with correct plurals | "I accept 1 % now and 2 % later", for numbered ids; or "I accept 6 % and 10 %, no plugin", to drop PR 12 |
| 2 | What does an existing installation show? (PR 39) | Spanish, and one notice | "Follow the browser for everyone" |
| 3 | In what language are the starting brief and the default caption? (PR 29) | English. Against it: they are the designer's own text (`review/ties.md`, 12) | "These two texts are the designer's own" |

Three more, for PR 32 to PR 34, are in the second half: «Parámetros» or «ADN»; «Lettering» or «Rotulación»; rename the joins knob or invert it.

# What the audit did not check

The full list closes the same file. What matters most: the build per language has never run on the real dashboard (PR 12 is its first proof); only agents have read the final names; for the 31 rows with no letters, "seen on screen" proves little; PR 1 to PR 5 were never seen in a browser.

---

<!-- CUT HERE: what follows is not pasted into issue #35 -->

# Detail of PR 13 onwards

# Part 3. Texts move to the catalog, and the Spanish stays

Fifteen pull requests with one recipe. The words on screen do not change, so the proof is that a walk shows the same texts before and after.

## The recipe

| Step | Who | Input | Output |
| --- | --- | --- | --- |
| 1. Walk `main` | Haiku | `bun scripts/copy-audit/walk.ts --only <states> --out <before>` | the folder |
| 2. Convert the area | script | `bun scripts/copy/convert.ts <area>` | catalog files, with a list of glued sentences |
| 3. Join glued sentences | Sonnet | that list, the code | one message each, with today's words and the final variables |
| 4. Replace texts with calls | Sonnet | the code, the catalog | the diff |
| 5. Labels of undo and history of that screen become notes | Sonnet | PR 8 | the diff |
| 6. Values that are both id and visible word get a label from the catalog; the id stays (B049) | Sonnet | the table "Do not rename without a migration" in `docs/copy-audit/spanish-in-code.md` | the diff |
| 7. Lower the numbers of `hardcoded.json` | script | the gate | no text of the files left |
| 8. Walk the branch and compare | Haiku | `bun scripts/copy-audit/compare-walks.ts <before> <after>` | the difference |
| 9. Read the difference | Opus | step 8 | every line explained, or fixed |

- Some final messages need data the code does not pass yet. `B069` lists them. The area's pull request passes the data; if that takes more than a few lines, it keeps today's variables and says which message waits for Part 5.
- If the final variables cannot say today's sentence, list the message in the pull request with both texts. That is the only change of words allowed, and the reviewer approves each.
- Rows that a walk cannot show (a failure that is hard to provoke) are tested by calling the function. `docs/copy-audit/browser-walk/README.md` tells where such rows are listed.
- **Acceptance check of each**: the standard checks, no unexplained difference between walks, screenshots of the area, and `bun scripts/copy-audit/measure.ts --only bundle` with `--compare`. PR 16 and PR 22, which hold the drawing canvas and the pieces, also run the drags and the typing in full.
- **Risk of each**: a sentence that loses a variable or a plural. **Way back**: revert; areas do not depend on each other. Each depends on PR 11 only, so they can be written at the same time. They touch the same `index.ts`, so they are merged one after another.
- PR 12 may still be open while these are written.

## The split

Counts are rows of `docs/copy-audit/inventory.json`, by its field `file`. Paths of the dashboard are under `apps/web/src/`.

| PR | Goal: what can now be said in any language | Files | Rows |
| --- | --- | --- | --- |
| **PR 13** | The window: bars, glyph list, toasts, modes | `apps/web/index.html`, `styles.css`, `App.tsx`, `components/TopBar.tsx`, `components/Chrome.tsx`, `components/GlyphRail.tsx`, `lib/store.ts`, `lib/hooks.ts`, `lib/warm.ts`, `lib/engine.ts`, `lib/preview.ts` | 236 |
| **PR 14** | Command palette, new typeface, italic, saving and connection | `components/CommandPalette.tsx`, `lib/actions.ts`, `components/Starts.tsx`, `components/Italic.tsx`, `lib/pair.ts`, `lib/copies.ts`, `lib/persistence.ts`, `lib/api.ts` | 221 |
| **PR 15** | Parameters, skin, the selected glyph | `components/Inspector.tsx`, `components/ParamRow.tsx`, `components/SkinSection.tsx`, `components/DrawnLetters.tsx`, `lib/skin.ts`, `lib/limits.ts` | 169 |
| **PR 16** | The glyph editor | `modes/glyph/`, `lib/drawing.ts`, `lib/sketch.ts`, `components/DrawingNotes.tsx` | 216 |
| **PR 17** | The grid of glyphs, completing an alphabet, spacing | `modes/GlyphsGrid.tsx`, `modes/Rhythm.tsx`, `components/AddGlyph.tsx`, `components/Complete.tsx` | 119 |
| **PR 18** | Variations and breeding | `modes/Variations.tsx`, `modes/Criadero.tsx`, `lib/variations.ts`, `lib/criadero.ts`, `lib/criadero-fuente.ts`, `lib/criadero-lettering.ts` | 155 |
| **PR 19** | The Tester | `modes/Tester.tsx`, `lib/texts.ts` | 137 |
| **PR 20** | Review, judgement and release | `components/Review.tsx`, `components/Judge.tsx`, `lib/judge.ts`, `modes/Release.tsx` | 182 |
| **PR 21** | Agents and proposals, with a label for every key of a proposal (B047) | `components/AgentPanel.tsx`, `lib/proposals.ts` | 131 |
| **PR 22** | Lettering pieces | `modes/Lettering.tsx`, `components/LetteringInspector.tsx`, `components/LetterFields.tsx`, `components/LetterRail.tsx`, `components/FormStrip.tsx`, `components/FitnessPanel.tsx`, `components/Encargos.tsx`, `lib/lettering.ts`, `lib/lettering.worker.ts` | 285 |
| (PR 10) | The trash | `components/Trash.tsx` | 55 |
| | **Dashboard** | | **1,906** |
| **PR 23** | The engine's judge, checks, remarks and problems, as notes | `packages/engine/src/`: `judge.ts`, `accepted.ts` (78 rows, in `words.ts` since PR 7), `checks.ts`, `drawing.ts`, `drawing-lint.ts`, `problems.ts`, `supports.ts`, `perception/` | 289 |
| **PR 24** | The engine's parameters, spacing, completion and breeding | the rest of `packages/engine/src/`, except `styles/`, `project.ts`, `italic.ts` | 261 |
| **PR 25** | The lettering package | `packages/lettering/src/`, except `starts.ts` | 337 |
| **PR 26** | What the server and the pipeline say to people | `apps/server/src/` where `audience` is `person` or `both` (241), `pipeline/fontlab/` (26), `apps/mcp/src/index.ts` where it is `person` (3) | 270 |
| **PR 27** | Starting points and presets | `packages/lettering/src/starts.ts` (74), `packages/engine/src/styles/`, `packages/engine/src/project.ts`, `packages/engine/src/italic.ts` (149) | 223 |
| (PR 40, PR 41) | Texts only agents read: they do not enter the catalog | `apps/server/src/` (262), `apps/mcp/src/index.ts` (40) | 302 |
| | **All** | | **3,588** |

**Rows with no letters.** 31 of these rows are templates made only of values and punctuation, such as `{label}: {value}`. `docs/copy-audit/extraction.md`, “Templates with no letters”, lists them. Eleven are only glue and go away when their messages are whole; the others keep a message, because a language may need another order.

**How the split is proved complete.** Every row belongs to one line of the table: 1,906 + 289 + 261 + 337 + 270 + 223 + 302 = 3,588, the total of `docs/copy-audit/extraction.md`. From PR 11 the gate proves it by itself: at the end of PR 27 its count is zero outside the allowlist. If the code changed since the audit, the gate decides and not this table.

**What is particular to some.**

- **PR 14** carries over the texts that promise that a lettering piece is safe in the browser. They are false today (B007). Do not correct the sentence here; the defect has its own pull request, L1.
- **PR 15**: twenty-three texts of `Inspector.tsx` are read when the module loads (`docs/copy-audit/i18n/review.md`). That works as long as `main.tsx` loads the catalog first.
- **PR 23** to **PR 25**: the engine and the lettering package return notes; the sentences go to `packages/copy/src/say.ts`, and neither package imports it. The server uses `say` with the Spanish catalog until PR 40, so agents read the same as today. `packages/engine/src/words.ts` disappears in PR 23. Run `bun scripts/copy-audit/agent-surface.ts` before and after: no difference.
- **PR 24** also gives the spacing engine's limiting pair as data, because `scripts/spacing.ts` cuts words out of its sentence (B071).
- **PR 26**: the dashboard shows the sentence of the error's code, and the server's own string only as a detail marked as English (B023). Data that ends in a file (the specimen page, 20 pipeline rows that name OpenType features) stays where it is and goes to the allowlist: it belongs to the font and not to the interface.
- **PR 27** moves labels and hints. What `starts.ts` and the presets write **into a project** (brief, description) is not interface: it stays in the code, in Spanish until PR 29, and goes to the allowlist. `make` must not read the catalog, or the language would change the project.

---

# Part 4. English and the language setting

English is finished and tested in this part, and shown to the designer only at the end of Part 6. Reason: the final English names controls and places that do not exist until PR 35 to PR 38. Until then it can be chosen by whoever tests, with the address parameter of PR 30.

## PR 28. The English catalog, and numbers and dates by language

**Goal.** Every message exists in English, and figures, dates and lists follow the language.

**Scope.** The English of every area is read by a person for the first time inside the product. Dates and hours (B050), figures, percentages and lists (B051), relative times (B053) and the marks of keyboard shortcuts, which read CtrlZ outside a Mac (B075), go through `packages/copy/src/format.ts`. In Spanish this changes some figures: the same limit reads 1,35 in one place and 1.35 in another today, and will read 1,35. Figures inside files, seeds, ids, versions and what agents read stay plain. `<html lang>` follows the language. Not in scope: `languages` of a new typeface (B052, later).

**Files.** `packages/copy/src/languages/en/`; the places found with `grep -rnE "toLocale|toFixed" apps/web/src packages`; `apps/web/index.html`.

**Depends on.** PR 13 to PR 27.

**Tasks.** Haiku: lists every `toFixed` and `toLocale`. Opus: which are for people. Sonnet: the change, with tests at 59 and 60 minutes, 23 and 24 hours, 999, 1,000 and 10,000, in both languages. Opus: reads the English area by area against `docs/copy-audit/names.md` and `docs/copy-audit/glossary.md`.

**Acceptance check.** Standard checks. The Spanish walk differs only in figures and dates, each listed. No Spanish word in the English catalog outside the allowlist.

**Risk and way back.** The first figure formatted costs about 5 ms, 20 on a slow CPU; nothing formats one before the first letters are drawn. The load measure detects it. Revert the commit.

## PR 29. What the lab writes is English

**Goal.** A new typeface, its history and its files are in English, whatever the interface language, and earlier ones stay as they are.

**Scope.** Description (Quebrada's gives an angle that is not the typeface's; the final wording gives none, B072) and starting brief in `packages/lettering/src/starts.ts` and `packages/engine/src/styles/`, the default caption of a piece, `message` of new history entries and titles of proposals made by the lab (both keep their note), the specimen page and the release notes. Not in scope: starting text in a sample language, brand names, and anything a person typed.

**Files.** Those, `packages/engine/src/project.ts`, `apps/server/src/release.ts`, `apps/server/src/store.ts`, `packages/lettering/src/liquid/style.ts`, `scripts/identity.ts`.

**Depends on.** PR 4, PR 8, PR 28.

**Tasks.** Sonnet: an option `--without-description` in `scripts/identity.ts`, which empties `meta.description` before hashing. It does not exist today and #35 asks for the comparison without it. Then compare: in a worktree of `main`, replace its `scripts/identity.ts` with the branch's (`git show <branch>:scripts/identity.ts > scripts/identity.ts`), and run `bun scripts/identity.ts --without-description` on both sides. Sonnet: the texts, from the decisions whose `kind` is `generated-project-data`. Opus: which rows of that kind a person sees as interface.

**Acceptance check.** Standard checks, with identity compared by the new option: no difference. A test creates every starting point and finds no Spanish in brief and description. The variations of every starting point with a fixed seed are those of PR 4. Projects saved before open, save, undo and export, and `git status projects` is clean.

**Risk and way back.** An agent quotes an English brief to a Spanish designer; that is the owner's question number 3. Reverting leaves projects made meanwhile in English, which are valid.

## PR 30. The language setting, tested and not yet offered

**Goal.** The dashboard can run in either language, and changing it never loses work.

**Scope.**

- `apps/web/src/lib/language.ts`, new. The language comes from the address parameter `lang`, then from what the browser saved, then Spanish. `apps/web/src/main.tsx` and the page of PR 12 share that rule.
- The change: finish the gesture under way, save the typeface (`saveNow` in `apps/web/src/lib/persistence.ts`) and the piece (`leavePiece` in `apps/web/src/lib/lettering.ts`, which already waits, retries and answers whether it is safe). If either still has unsaved work, refuse and say why. `saveNow` returns nothing and gives up in silence when offline, so look at `dirty` and `conflict` afterwards. If all is safe, store the language and reload.
- The control and its command, hidden behind the address parameter. **The audit did not name them**: there is no entry in `names.json`. Use "Language" / «Idioma», beside the light and dark theme, which `names.md` describes as the place for choices about the program and not about the typeface.
- `open` in `scripts/copy-audit/walk/driver.ts` accepts the language.

**Depends on.** PR 28. Not on L1: the change refuses instead of trusting the browser copy that pieces do not have.

**Tasks.** Sonnet: tests first, in `apps/web/src/lib/language.test.ts` (new): "refuses while the piece cannot be saved", "refuses while the typeface has a conflict", "refuses offline with unsaved work", "saves and then reloads", "with nothing to save, reloads at once"; then the change. Haiku: a walk in each language.

**Acceptance check.** Standard checks. Every state of the walk in English shows no Spanish except project data and the allowlist, and the other way round. A person changes the language with an unsaved piece and the server stopped, and loses nothing.

**Risk and way back.** Lost work, the worst outcome of this plan. The five tests and that trial are the defence. Reverting leaves everyone in Spanish.

## PR 31. Layouts hold longer text and either direction

**Goal.** A third language can be added without breaking a screen.

**Scope.** The 60 lines of `apps/web/src/styles.css` with physical sides (`docs/copy-audit/i18n/findings.md`) use logical ones (`margin-inline-start`, `inset-inline-start`), except where the side belongs to the drawing: the canvas of a glyph is not mirrored. Widths fixed for a Spanish word go. Clipped names keep their full accessible name.

**How it is proved.** A temporary language, `packages/copy/src/languages/xa.ts`, one file and one registration, whose texts are the English ones 40 % longer and accented. A script writes it; `docs/copy-audit/i18n/prototypes/typed-catalog/src/locales/locale-xa.ts` is the model. Walk every state with it, once from left to right and once from right to left. Then remove it in the same pull request, and give the removed diff in the description.

**Files.** `apps/web/src/styles.css`, components with inline widths, the driver of the walk.

**Depends on.** PR 30.

**Tasks.** Script: the language. Haiku: walks, and a list of elements whose content is wider than their box. Sonnet: fixes. Opus: looks at every screenshot.

**Acceptance check.** Standard checks. No clipped text without a reason; Spanish and English screenshots the same as before within the areas not named in the pull request; the file and its registration were all it took.

**Risk and way back.** A layout moved by accident in Spanish. Compare screenshots before and after. Revert the commit.

---

# Part 5. The final Spanish words

The final Spanish of `docs/copy-audit/decisions/` replaces today's. Because of Part 3 this is a change of data: the converter writes it. Of 543 items of the interface, 306 change name (`docs/copy-audit/names.md`).

**Findability is the bar.** The audit gave agents a tree of labels and 35 tasks. They read labels only: this is a stress test, not research with users (`docs/copy-audit/findability/README.md`).

| Labels (`docs/copy-audit/findability/results.md`) | First choice right | Went to the most direct control |
| --- | --- | --- |
| Today's Spanish | 87 % | 64 % |
| Final Spanish | 91 % | 77 % |
| Final English | 95 % | 86 % |

The finished interface may not fall below the last two rows. Two tasks got worse with the final Spanish and need watching: bringing A and V closer (t03), from three right answers of three to two; and rejecting the lab's g to draw it by hand (t26), from one to none. A difference of one answer can be chance.

Each of these pull requests repeats the test with the labels as they stand: write the map, `bun scripts/copy-audit/findability.ts --build --map <map.json> --as actual-es`, let the agents answer, and score with `bun scripts/copy-audit/findability.ts <answers folder>`. Until PR 38 the controls that move are still in their old place, so the figure is reported and not required; no other task may get worse without a reason.

| PR | Goal | Scope | Depends on |
| --- | --- | --- | --- |
| **PR 32** | The designer reads the final names in the bars, palette, dialogs, parameters, glyph list and glyph editor | areas of PR 10 and PR 13 to PR 17 | PR 31 |
| **PR 33** | The same in the Tester, exploring, review, export, agents and lettering | areas of PR 18 to PR 22 | PR 32 |
| **PR 34** | Checks, remarks, parameters, starting points and errors use the final words; no `retired` message is left | areas of PR 23 to PR 27 | PR 33 |

**Scope common to the three.** Words only. No control moves, no id or saved value changes. A sentence that sends the reader to a place that has not moved yet keeps today's place; the ones concerned are the items with `moved: true` in `names.json`, and the sentences that name them. They are listed in the pull request and finished in PR 35 to PR 38. The `retired` messages leave the catalog and the code. The messages that still wait for data (B069) get it. «Adelgazamiento en uniones» becomes «Grosor en las uniones» (B018): the label now says what the number does, and the value and the control stay.

**Files.** `packages/copy/src/languages/es/`, the calls whose text is removed, and the tests that assert Spanish copy: the table "Tests that depend on Spanish copy" in `docs/copy-audit/spanish-in-code.md` lists them.

**Tasks.** Script: `convert.ts` with the final Spanish. Sonnet: calls and tests. Haiku: walks and the findability round. Opus: reads each screen as a designer would, in both languages, and the findability result.

**Acceptance check.** Standard checks. The walk shows no old name (`scripts/copy/check.ts` knows the forbidden words) and screenshots of every area are looked at. One name per thing: screen, shortcut sheet, palette, accessible name.

**Risk and way back.** The designer does not find something. The findability round is the early warning, and the description carries a table of old and new names. Reverting restores the old words at once, since only data changed.

---

# Part 6. Controls that move

44 items change place (`docs/copy-audit/names.md`). Moving needs code, so each group is a pull request of its own, and names do not change here. All four share: standard checks, a walk in both languages, a findability round, and the keyboard path from the old place to the new one. **Way back of each**: revert; nothing saved depends on a place.

## PR 35. Spacing and kerning in one place

**Goal.** The designer finds overall spacing, automatic kerning, its strength and the list of manual pairs in the mode where spacing is done.
**Scope.** The kerning group and the overall spacing leave the parameters panel for a side panel of the spacing mode. New: the list of manual pairs, so that nobody removes what cannot be seen. Not in scope: a button for automatic spacing (B039), the keyboard trap of the canvas (B016, L5).
**Files.** `apps/web/src/components/Inspector.tsx`, `apps/web/src/modes/Rhythm.tsx`, their catalog areas.
**Depends on.** PR 34.
**Tasks.** Sonnet: the move, with a test that each control still writes the same field. Opus: the panel at 1280 pixels wide and in the 40 % longer language.
**Acceptance check.** As above, and task t03 of the findability test at 67 % or more.
**Risk.** A slower drag of a margin with a panel beside it: `bun scripts/copy-audit/measure.ts --only drag`, compared.

## PR 36. Font info has a place of its own

**Goal.** Name, author, license, version and intended use open from the typeface menu, and the brief can be edited after creation.
**Scope.** The group «Familia y metadatos» becomes a dialog, "Font info" / «Información de la fuente», with the control of the brief that does not exist today. The lines of the review that name a missing field open it (part of B038).
**Files.** `apps/web/src/components/Inspector.tsx`, `apps/web/src/components/TopBar.tsx`, `apps/web/src/components/Review.tsx`, a new `apps/web/src/components/FontInfo.tsx`.
**Depends on.** PR 34.
**Tasks.** Sonnet: dialog, with tests of saving and undoing each field. Opus: focus goes in, stays, and returns to the menu.
**Acceptance check.** As above; every field is saved, undone and kept after a reload.
**Risk.** An edited brief changes the bias of variations (PR 4); say so beside the field.

## PR 37. Parameter groups hold what their name says

**Goal.** Optical corrections and ornament have groups of their own, and each knob is where its name leads.
**Scope.** The groups `optical` and `ornament`; the knobs that `names.json` moves between groups; the finish of a piece into its panel; the adjustment of a parameter for one glyph, which goes to the row of that parameter; the controls that choose what the changes are compared with, beside those changes. The group «Ritmo» disappears.
**Files.** `packages/engine/src/params.ts`, `apps/web/src/components/Inspector.tsx`, `apps/web/src/lib/variations.ts`, `packages/engine/src/breed-font.ts`, `apps/web/src/modes/Lettering.tsx`, `apps/web/src/components/LetteringInspector.tsx`, `apps/web/src/components/Review.tsx`.
**Depends on.** PR 6, PR 35.
**Tasks.** Opus: first, whether breeding and variations keep using the five old groups. They draw one random number per group, so new groups change the children of every seed. Recommendation: a second field, `family`, holds the old group for those draws, and `group` is only for the panel. Sonnet: the change.
**Acceptance check.** As above, the seeded test of PR 6 unchanged, and task t12 at 67 % or more.
**Risk.** The order of `PARAM_SPECS` must not change; the seeded test detects it.

## PR 38. One place for proposals

**Goal.** The designer sees every proposal, of the typeface and of the piece, in one panel with one count.
**Scope.** The panel "Proposals" / «Propuestas», with what today is split between the agents panel and the lettering inspector (B021). Rejecting a piece's proposal is offered wherever accepting is. Not in scope: reopening a rejected one (B014) and previewing a restored revision (B013), in L4.
**Files.** New `apps/web/src/components/Proposals.tsx`; `apps/web/src/components/AgentPanel.tsx`, `apps/web/src/components/LetteringInspector.tsx`, `apps/web/src/lib/proposals.ts`, `apps/web/src/lib/lettering.ts`.
**Depends on.** PR 34. The largest of the four; if the diff passes some 600 lines, first move the card to its own file in a pull request that changes nothing else.
**Tasks.** Opus: the states (none, one, many, resolved, of a piece that is not open). Sonnet: the panel. Haiku: walk.
**Acceptance check.** As above. A proposal made through the MCP server, for a typeface and for a piece, appears, is previewed, accepted and undone.
**Risk.** Accepting a piece's proposal drops newer edits today (B009). Do not widen the way to it: merge L1 first if this one is ready before.

## PR 39. English is offered

**Goal.** A person chooses the language, and a new one is greeted in their own.
**Scope.** The control and the command of PR 30 come into view. A new installation follows the browser. An existing one stays in Spanish and sees one notice, once, that says where the setting is. The sign of an existing one is what the browser keeps, `fontlab:lastProject` or `fontlab:theme`, **read before the dashboard starts**, because opening a project writes the first. Projects on disk are not a sign: the repository brings seven.
**Files.** `apps/web/src/lib/language.ts`, `apps/web/src/main.tsx`, `apps/web/build.ts`, `apps/web/src/components/TopBar.tsx`, `apps/web/src/lib/actions.ts`, `README.md`, `README.es.md`.
**Depends on.** PR 35 to PR 38.
**Tasks.** Sonnet: tests, "a new browser in es-MX starts in Spanish", "a new browser in fr starts in English", "a browser that has used the lab stays in Spanish and is told once", "a choice wins over the browser"; then the change. Haiku: the full walk in both languages, the findability round for `actual-es` and `actual-en`, and the full measure. Opus: every task that fell, with its reason or a better name.
**Acceptance check.** Standard checks. Findability not below 91 % and 77 % in Spanish, 95 % and 86 % in English, with the same tasks, models and number of runs. The performance table before and after, for #35. No text of one language in the other, except project data and the allowlist.
**Risk and way back.** A designer finds the lab in another language: the tests of the four cases. Way back: hide the control and return to Spanish, one constant.

---

# Part 7. What agents receive

An agent reads tool names, descriptions, prompts, results and errors. `docs/copy-audit/browser-walk/agent-surface.md` lists them and marks those in Spanish or mixed. Contract values do not change: tool names, parameters, the values `texto`, `titular` and `experimental` of the intended use, the ids of starting points and the states of a commission.

## PR 40. The lab's tools and errors speak English to agents

**Goal.** An agent reads one language, and every error tells it how to fix the call.
**Scope.** The server says notes and errors with the English catalog. The texts only agents read, in the table of Part 3, get their final wording from the `en` column, and the parameters that have no description get one (B074). The agent inside the lab still answers in the language of the person. Not in scope: what a tool accepts or refuses (B054 to B057, L12).
**Files.** `apps/server/src/specs.ts`, `apps/server/src/tools.ts`, `apps/server/src/draw.ts`, `apps/server/src/agent.ts`, `apps/server/src/render.ts`, `apps/server/src/app.ts`, `apps/server/src/release.ts`. The server tests that assert Spanish.
**Depends on.** PR 26, PR 28, PR 39: until PR 26 the dashboard shows these same strings to people.
**Tasks.** Script: the final wordings into the code, by key. Sonnet: joins and tests. Haiku: `bun scripts/copy-audit/agent-surface.ts`. Opus: plays an agent that knows only the descriptions, makes one proposal of each kind and provokes each error through the MCP server.
**Acceptance check.** Standard checks. `agent-surface.ts` finds no Spanish except project data. The dashboard shows errors in the chosen language.
**Risk and way back.** Another description can change how an agent uses a tool; Opus's trial is run before and after with the same requests. Revert the commit.

## PR 41. The MCP server and the lettering tools

**Goal.** The same for whoever connects from another harness, and for lettering.
**Scope and files.** `apps/mcp/src/index.ts`, `apps/server/src/lettering/specs.ts`, `apps/server/src/lettering/tools.ts`, `apps/server/src/lettering/encargos.ts`, `apps/server/src/lettering/routes.ts`. In `AGENTS.md`, the names that changed.
**Depends on.** PR 40.
**Tasks, acceptance check, risk and way back.** Those of PR 40, with `compose_lettering`, `reroll_letter` and `list_commissions`.

---

# Part 8. The English codebase

Nothing a person sees changes here. Source: `docs/copy-audit/spanish-in-code.md`. Its list "Do not rename without a migration" is the limit, and **no migration is proposed**: no defect requires one. Knob keys, skin ids, folder names, starting-point ids and the names of random streams stay. Renaming a stream would change what a seed draws.

| PR | Goal | Scope | Depends on |
| --- | --- | --- | --- |
| **PR 42** | A developer reads identifiers in English | The 70 rename candidates among 165 identifiers. The 72 that are data and the proper names (Criadero, Osario, Espina) stay. By package, one commit each | PR 41 |
| **PR 43** | Files and folders have English names | The files under `apps/`, `packages/` and `scripts/` of the table "File and folder names", with their references. Images and dated documents under `propuestas/`, `reports/` and `research_notes/` stay: history, and links from outside | PR 42 |
| **PR 44** | Tests and living documents are in English, and the work closes | Spanish left in test titles and fixtures that is not data. `propuestas/analisis-espina.md`, the one living document in Spanish, because `AGENTS.md` judges lettering by it. `AGENTS.md` and `README.md` say how to add a text and a language, and that the codebase is in English. Closing comment for the designer | PR 43 |

**Tasks.** Script: renames with the TypeScript language service, never by search and replace, since `contorno` and `cortes` are data in one use and free in another. Haiku: searches for what is left. Sonnet: documents. Opus: each name that is data in one place and not in another.

**Acceptance check.** Standard checks, without PR 29's option. `bun scripts/copy-audit/spanish.ts` runs again and its tables hold only what stays, with a reason. The walk shows no difference. The diff of PR 42 and PR 43 has no line that is not a rename. In PR 44, a new agent with only `README.md` and `AGENTS.md` adds a sentence and a language in a throwaway copy.

**Risk and way back.** A renamed id that was data: old projects stop opening, or draw something else. The identity check and opening every project of `projects/` detect it. Revert the commit.

---

# Later pull requests, L1 to L13: defects that are not about translation

They come from `docs/copy-audit/behaviour-findings.md`, which has the evidence and what to do. They are not mixed with the work above and can start at any time. **L1 to L3 can lose the designer's work: do them first, before Part 3 if there is someone free.** Each begins with a test that fails and follows "Done means".

| PR | Goal | Defects |
| --- | --- | --- |
| **L1** | A lettering piece is as safe as a typeface: copy in the browser, warning on leaving, undo after a conflict or an accepted proposal | B007, B008, B009 |
| **L2** | A failed release leaves the previous files, a release never hangs after a download, an export can be waited for or stopped, and a check that broke is not counted as a fault of the font | B010, B028, B070, B077 |
| **L3** | The trash restores what was thrown away, under its own name, and says the truth when a reply is lost | B011, B012, B015, B026 |
| **L4** | Proposals and history can be trusted: preview of a restored revision, reopening a rejected one, no work dropped in silence | B013, B014, B025, B027, B029, B040 |
| **L5** | Spacing works with a keyboard and a screen reader | B016, B017 |
| **L6** | States, menus, dialogs and shortcuts are accessible. Two new controls of `names.json`: skip to the canvas, and keyboard shortcuts in the status bar | B030, B031, B032, B033, B034, B035 |
| **L7** | Controls that do nothing say why or are not offered, and Osario's knobs have names of their own | B019, B020, B044, B046 |
| **L8** | The seed button, single keys and the palette do one predictable thing. New controls of `names.json`: breeding variants of a piece, apart from its seed; a new piece; copying a link in the Tester | B022, B036, B037, B042, B043, B059 |
| **L9** | The weight slider drags within a frame | B024 |
| **L10** | What is missing in the place of the task: the rest of the review's links, automatic spacing, deleting and renaming a piece, free names | B038, B039, B041, B045 |
| **L11** | A brief in any language, and a new typeface's languages from the interface | B048, B052 |
| **L12** | Tools refuse wrong input and say how to fix it | B054, B055, B056, B057 |
| **L13** | Counts, duplicates and small inconsistencies | B058, B060, B061, B062, B063, B064, B066, B073, B076 |

The others are in the plan above: B001 to B003 in PR 1 to PR 3, B067 in PR 4, B068 in PR 5, B004 to B006 in PR 6 to PR 8; B018 in PR 34, unless the owner prefers to invert the control; B021 in PR 38; B023 in PR 9 and PR 26; B047 in PR 21; B049 in the recipe of Part 3; B050, B051, B053 and B075 in PR 28; B074 in PR 40; B069 in Part 3 and Part 5; B071 in PR 24; B072 in PR 29. B065 was not confirmed and needs nothing.

---

# Questions for the owner, continued

| | Question | Recommendation | To overrule, write |
| --- | --- | --- | --- |
| 4 | Is the panel called «Parámetros» or «ADN»? (PR 32) | «Parámetros», with «el ADN de tu tipografía» as subtitle | "I want the panel to have a character of its own" |
| 5 | «Lettering» or «Rotulación»? (PR 33) | «Lettering», with «rotulación: logotipos y títulos» as subtitle | "The Spanish interface speaks Spanish" |
| 6 | The joins knob runs backwards (PR 34) | Name it «Grosor en las uniones» / "Join thickness"; numbers stay | "Invert the control": a pull request of its own, with a tested migration |

---

# What the audit did not check, in full

- **The per-language build on the real dashboard.** Its cost was measured on a test page. PR 12 is the first real proof.
- **Dragging and typing** with any catalog.
- **A performance baseline from a settled start.** The present one has three sessions, but the first began at a load average of 9.8 on 11 cores (2.6 for the other two). The file marks its own run provisional for that reason: do not use it to decide a merge.
- **People.** The reviewers and the readers of the findability test are agents. No designer has read the final names.
- **The final wordings on screen.** They were judged as text, not in their place, and never for overflow.
- **Systems.** Chrome on one Mac. Not Safari, Firefox, Windows, Linux, a 120 Hz screen or a real network.
- **Languages other than Spanish and English**, and reading from right to left.
- **Every way a logic can read a text.** Eight places were found by search and by reading. The last two turned up after the list seemed closed, so another is possible: the reviewer of every migration looks for one.
- **Rows with no letters, on screen.** The walk counts such a row as seen when any text has its shape, so for those 31 rows "seen" proves little. Seven were looked for by hand and not found; `docs/copy-audit/browser-walk/README.md`, "Limits", names them.
- **Why a release hangs after a download** (B077). It was seen every time and not explained.
- **PR 1 to PR 5 in a browser.** Their fixes were run as tests in a copy, never seen on screen, and are not in the repository.
- **PR 6 onwards.** The files were read and the types of the catalog were tried in a small program. Nothing else was.
