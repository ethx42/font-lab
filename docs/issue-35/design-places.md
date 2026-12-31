# Places: whole where a typeface comes in

Base: `origin/main` at `760d11e`. Prototype: `places/prototype.patch` (a sketch that passes the tests below, not the final code). Nothing was committed.
Each claim is marked **[ran]** or **[read]**.

## The rule

1. **Inside the lab, every master and every instance of a typeface says all its axes.** A place that leaves an axis out means that axis's default, and the default is written in when the typeface comes in: read from the disk, sent to the server, or taken in by the page.
2. **Completing only adds.** No value that is there is changed, and a tag that is no axis stays. A typeface that is already whole comes back as the same object, so its marks, its file and its history do not change.
3. **Reading never writes.** The file gets the added axis with the next save made for another reason.
4. **A door completes, except where that would put a master on top of another one.** Then it refuses, and names both.
5. **Two kinds of place stay as they are, and are read with `placeAt`/`sameAt`:** where the page is looking, and the place a lettering piece names in another typeface. Neither belongs to the typeface.

One function in the engine does it, `wholePlaces(p)`, beside `placeAt` and `sameAt`. This is the general rule, and there is a precedent: a lettering piece is already completed in memory when it is read (`migrate` and the schema in `repair.ts`, `composition`) **[read]**.

### How much it matters today, said plainly

- None of the 60 typeface documents in `projects/` (7 current, 53 revisions) has a short place, nor a tag that is no axis **[ran]**. No starting point has a short place **[ran]**.
- Nothing in the page or in the agent tools writes a short place **[read]**. Short places come from a hand edit, or from a script that calls `PUT`.
- For whoever has one, it is worse than the sweep says. With a hand-edited short master, `main` refuses **every save** (400), refuses **every agent proposal**, and **cannot bring the typeface back from the bin** **[ran]**. The page opens it, so a designer could work on it with no save going in.

## 1. Where a place is made whole

| Option | Guarantees | To whom | What can still hand over a short place | Kind |
|---|---|---|---|---|
| **A. Where a typeface comes in (chosen)**: disk, history, bin, the server's check, the page's `sanitize` | Every reader after the entrance sees whole places | engine, server, web, compiler, agents | Scripts in `scripts/` that open `project.json` themselves; a new entrance that skips the functions | **General** |
| B. Only where it is read from disk | Hand-edited files work | server, and the page through it | `PUT`, drafts sent for preview, copies kept in the browser. **On its own it also breaks agents' changes**, see the trap below | Half of A |
| C. Only at the server's doors (`checkProject`) | What is stored from now on is whole | whoever reads a new save | A hand-edited file, which is the only place a short master exists today | Half of A |
| D. In `projectToIR` | The compiler gets whole places | compiler only | Everything that draws, measures or judges before it: default master, blend, supports, page | Special case, useful as a second guard |
| E. Nowhere; every reader uses `placeAt`/`sameAt` | Nothing by itself | each reader that remembers | Every reader that forgets, including the next one | General in words, one mend per reader in practice |

E is what #78 left, and the sweep is the evidence against it: about 17 readers did not follow. Several do arithmetic or sorting on the stored value, where `sameAt` does not help.

**The entrances, all of them [read]:**

| Entrance | Where | Today |
|---|---|---|
| `project.json` | `repair.ts`, `project` (used by `open`, so by `store.get`, the lists and the release) | short goes through |
| A revision, when a change says nothing of what it was made on | `store.ts`, `kept.of` | short |
| A revision that is looked at, restored or previewed | `store.ts`, `snapshot` | short |
| The bin | `trash.ts`, `take` | refused |
| `PUT`, preview draft, creation, proposals, restore, revisions used by a repair | `gate.ts`, `checkProject` | short master refused, short instance goes through |
| The page: what the lab sends, browser copies, snapshots | `persistence.ts`, `sanitize` | short goes through |

**The trap.** Completing only the file and not the history breaks something that works. A change that says nothing of its base (agents' changes) compares the document with its own history. One whole and one short would look like two different documents, and the change is refused with «Esto se hizo sobre otra versión del documento». A prototype without the two history lines fails exactly there **[ran]**. The file, `kept.of` and `snapshot` must change in the same commit.

**Rejected: a separate TypeScript type for a whole place.** It would make a forgotten entrance a compile error, but every literal place in code and tests would have to change. One test that walks all the entrances gives most of that for far less.

## 2. What is stored

- **Is a file rewritten because it was read?** No, today or with this design. After reading a hand-edited file its bytes are the same **[ran]**.
- **Is it acceptable that the next save adds the axis?** Yes. It is one added line per short place, visible in a diff, holding the value the lab was already using. Taking the line out gives the old form back. One limit: a hand-edited form is in no revision, before or after this change, because the lab never saved it.
- **When the default of an axis changes, which is right?** The completed one. A master is a drawing made at a point, and moving the default must not move the drawing. Example **[ran]**, drawings of weight 50, 90 and 150 at 0, 50 and 100, and the default moves from 50 to 100:

  | | at 0 | at 50 | at 100 |
  |---|---|---|---|
  | Before | 50 | 90 | 150 |
  | Default moved, place stored whole | 50 | 90 | 150 |
  | Default moved, place left short | 50 | **70** | **90** |

  The short one lands on another master and the letters change with no word.
- **This has happened here.** `espina` moved the default of GROW from 50 to 100 between revisions 4 and 5 **[ran, on copies]**. Its places were whole, so nothing moved.
- **Does completing change the meaning of saved work?** Not at the moment of completing. It fixes the meaning from the next save on. A file edited by hand twice, first to a short place and later to a new default, still follows the new default if no save came between.
- **Who can change a default today?** Nobody in the page. No agent tool either: a proposal has no field for axes, masters' places or instances (`ProposalPatch`). Only a whole-document `PUT` (as `scripts/espina.ts` does), a hand edit, or a restore, which brings its own axes and places together **[read]**.

## 3. What a door does with a short place

**Today.** Masters are refused in `packages/engine/src/problems.ts:112`. Nobody checks instances. I found no sign that the difference is meant: the check came with the limits on knobs (`45e89ae`, 22 December), before there was a rule for short places, and its message does not mention instances **[read]**.

**From now on**, for both: complete it, and answer 200 with the whole document. An agent sees the added axis in the answer to its `PUT`.

**One refusal stays**, for a master that would land on another:

> `master "regular72" has no place on the axis opsz, and at its default, 12, it would stand where "regular12" does: say its place`

- It is a check of consistency, not an exception to the rule. In a family with a master at every corner, forgetting an axis on any master away from the default lands it on another master, so real mistakes are still caught.
- It keeps the existing test `limits.test.ts:64` (a master with no place is refused) passing, unedited **[ran]**.
- It applies only to a place that is *sent* short. A file from the disk or the bin that has such a pair still opens, as today.

**What gets quieter.** A mistyped tag (`opzs`) on a master that collides with none is refused today. It would be completed, and the stray tag kept. Refusing unknown tags would make saved work with a retired axis impossible to save, so I do not propose it.

## 4. `placeAt`, `sameAt` and the readers of the sweep

Both functions stay. `sameAt` is still how two places are compared, and `placeAt` how a place leaves for the compiler.

| Readers | What happens |
|---|---|
| `defaultMaster`, `gridParams`, `mixAt`, `knobsAt`, order of masters, `weightClass`, `heaviestMaster`, `supports.ts`, `draw.ts:143`, `preview.ts:10` | **No change needed.** They are right once places are whole. I ran default master, grid width, blend and supports: short is wrong, completed equals whole **[ran]**; the rest **[read]** |
| `compile.py:384`, the `KeyError` | **Mended by the entrance [ran].** Mend the hand-off too: `projectToIR` says every axis of each master and no other, as it already does for instances. The compiler gets no rule of its own |
| `compile.py:131`, whether the family leans | Compares the whole record, so a stray tag on the default master hides it. The same hand-off line mends it **[read]** |
| `TopBar.tsx:144,147`, the `NaN%` tick | Mended by the entrance **[ran]**. **Open pull request #81 already mends the instance mark**: do not do it twice |
| `Canvas.tsx:52`, ghosts of other weights | A fault with whole masters too, when the address leaves an axis out. **#81 mends it** |
| `CommandPalette.tsx`, `Inspector.tsx`, `drawing.ts:88,178` | Right with whole places. #81 changes the first two |
| `release.ts`, two comparisons and the family of a cut | Right with whole places. Change them anyway, small: they are copies of the rule (see 5) |
| Cache keys | No change |
| `judge.ts:289`, `letter.ts:31`, `TopBar.tsx:75` | Right today. Not worth a change of their own |

## 5. The release branch: do not merge it; keep its tests

`release-compares-whole-places`, `29473c4` and `70a2302`. Merging it into `main` now also conflicts in the generated copy audit **[ran]**.

- **It mends a real fault, in one reader.** On `main`, the specimen of a typeface *without* a variable font drops the cuts whose instance leaves an axis out: Prisma shows one cut of four **[ran]**. With the entrance, the release never sees a short place.
- **It is larger than it needs to be.** It adds an `axes` parameter to `cutFamilies` and a second way of writing keys.
- **The remark of its builder is right [read].** `fonts.css` keys by the font's axes, which are empty there, so by the place as written; the specimen keys by the typeface's axes. Two masters at one place written differently would share a key in one and not in the other.

**Take the simpler form, in PR 2:** the two comparisons use `sameAt`, and `own` looks for the master among the *font's* masters and asks for the family with that master's own key. `cutFamilies` and `placeOf` do not change, so both files use one key.

I ran the branch's test file against that form: 10 of 11 pass, including four of its five new tests. The fifth fails on its first line, which compares the internal key of a font whose places were shortened by hand. What it goes on to check, the families shown in the specimen, is right **[ran separately]**. Keep the four, and keep the fifth without that line.

This change is also *required* by the hand-off in section 4. With a stray tag on a master, the font's place and the typeface's would have different keys, and the cut would lose its family.

## 6. A file edited by hand, with a short master

**Repair it in memory when it opens.** It is written with the next save.

- **Not the repair path on disk** (`mend` in `repair.ts`, `POST …/repair`). That path is for a file that is damaged or lost: it goes *back to an earlier revision*, so it would throw away the hand edit. This file is not damaged.
- **Not a refusal.** It opens today, and must keep opening.
- With the prototype it opens whole, saves, takes proposals, and comes back from the bin; a family of four letters with a short master releases (500 on `main`, 200 with the prototype) **[ran]**.

**One cost, for such a file only.** A tab left open across the update holds the mark of the short form. Its next save gets 409, nothing is changed **[ran]**, and the page should ask which version to keep **[read]**. Likewise a QA after the update makes the release again once, since the release carries the old mark **[read]**.

## 7. The cut

### PR 1. A typeface comes in with its places whole
- **Files:** `packages/engine/src/project.ts` (`wholePlaces`), `packages/engine/src/problems.ts` (the refusal), `apps/server/src/gate.ts`, `repair.ts`, `store.ts`, `trash.ts`, `apps/web/src/lib/persistence.ts` (`sanitize` only), `apps/server/src/places.test.ts`, `packages/engine/src/places.test.ts`, a page test, one line in `AGENTS.md`, the copy audit.
- **Tests that fail first**, all written and run on `main` (`places/doors.test.ts`, `places/page.test.tsx`):

  | Test | On `main` |
  |---|---|
  | a file edited by hand opens with its places whole, and reading it writes nothing | `opsz` missing |
  | what was opened of it can be saved, and the save says the axis | 400 `master "regular12" has no place on the axis opsz` |
  | an agent can propose on it | refused, same reason |
  | one with its history edited the same way takes a change that says nothing of what it was made on | refused; **and refused as "another version" if the history lines are forgotten** |
  | it goes to the bin and comes back | `not restored: master "regular12" has no place…` |
  | a door takes a place that leaves an axis out, of a master as of an instance, and answers it whole | 400 |
  | a tag that is no axis stays in the file | `opsz` missing |
  | an old revision is read whole, with the mark of what is read | `opsz` missing |
  | a master whose missing axis would put it on another one is refused with both names | only one name |
  | the page takes in an instance that leaves an axis out | tick at `NaN%`. After #81 this passes without `sanitize`: assert on the place itself |

- **Still to write:** a copy kept in the browser from before the update, short, against the lab's whole one, is *the same work* and leaves no «otra versión» notice. That is why `sanitize` must complete too.
- **For the builder:** the server's function for what comes from the disk must let through what is not a typeface (`repair.ts` decides that). The prototype does it with a `try`, as `drawable` beside it does. `snapshot` must not add a `project` field to a save that has none. Leave out the prototype's lines in `Canvas.tsx`, and in `applyUrlToStore` unless question 4 is answered yes.
- **Models:** the strongest writes `wholePlaces`, the refusal and the history lines, and another instance of it reviews; the middle one writes the tests and the page line; the small one runs the type checks, `identity.ts` and the copy audit.
- **Risk:** medium in reach, low in effect. Every read of a typeface passes through it, and a whole one comes back untouched. **Way back:** revert. Files saved meanwhile hold whole places, which the old code reads well.
- **Kind: visible**, by the measure of #82: a file that could not be saved now can. It waits for the owner. No new text in the page.

### PR 2. What goes to the compiler, and the specimen
- **Files:** `packages/engine/src/project.ts` (one line in `projectToIR`), `apps/server/src/release.ts` (three expressions), `packages/engine/src/places.test.ts`, `apps/server/src/new-skin.test.ts` (from the branch).
- **Tests that fail first:** "what goes to the compiler says every axis of each master, and no other" (**ran** on `main`: gives `{wght: 400, GONE: 5}`), and the branch's tests, whose failures its builder recorded; I confirmed the wrong rows on `main` with a script.
- **Two things for its text.** A typeface with no axes keeps its place as written: completed by no axes, all masters would share one key. And `scripts/identity.ts` shows two changed rows, `mid:prisma` and `mid:espina`. The only difference is the place written in the preview's record; everything else in it is equal **[ran]**. The other 34 rows are the same, among them the seven saved typefaces and every starting point.
- **Models:** the middle one builds, the strongest reviews, the small one runs the checks.
- **Risk:** low. **Way back:** revert.
- **Kind: internal** once PR 1 is in. Close the release branch when it merges.

### Order
- PR 1 can go **now, in parallel** with #81 and #82. It shares `project.ts` with #82, in another part of the file, and no source file with #81. The generated copy audit will need regenerating after each merge.
- PR 2 goes **after #82**, which changes the line next to it, and after PR 1.

## What I ran

In my own worktree at `760d11e`, now clean. Output is in `places/`.

- Ten server and engine tests on `main`: 10 fail (`on-main.txt`). With the prototype: 10 pass (`full.txt`). With the prototype minus the history and snapshot lines: 2 of the 9 server tests fail (`naive.txt`).
- Three page tests: 2 fail on `main`, 3 pass with the prototype.
- Existing tests with the prototype, my new ones included: 201 pass over the server and engine files I chose, 380 over the page files, 0 fail (`final-server.txt`, `final-web.txt`). An earlier set that added `disk` and `supports`: 186 pass, with the prototype one step before its final form. Both type checks are clean.
- Real releases through the Python compiler, on `main` and with the prototype (`real-main.txt`, `real-proto.txt`).
- The branch's own test file against the reduced form (`branch-tests.txt`), and the specimen's families on `main` and with it.
- `scripts/identity.ts` on both, and the two previews that differ, compared without the place.
- A moved default and an old tab's mark (`probe.txt`). The scan of the 60 saved documents, and `wholePlaces` over them: all 60 come back as the same object.

## What I only read

The bodies of #81 and #82 and the source diff of #82; that no page control or agent tool writes axes or places; the compiler's `is_italic`; the page's band after a 409; the second release after the update; the readers marked so in section 4.

**Where the sweep is wrong or short**
- "It opens and draws, but cannot be released" is too mild: it cannot be saved, proposed on or brought back from the bin either.
- The canvas fault is not only for hand-edited masters. It also needs only an address that leaves an axis out, with the typeface already open.
- "URL in and out; completes from the default master" holds when a typeface opens. An address edited or followed while it is open puts the short place in the page as it is **[ran]**.
- The dropped cut in the specimen happens only without a variable font. The sweep does not list the specimen, and the task's summary leaves that condition out.
- The rest of what I checked holds: the `KeyError`, the wrong default master, the wrong grid width and blend, `known: false`, the `NaN%` tick, `PUT` accepting a short instance.

## Not checked

- The whole test suite, Windows and macOS, and a real browser.
- Speed. The work is one pass over at most 16 masters and 64 instances per read; I did not measure it.
- The page with an open tab across an update, start to finish.
- Font Bakery on the released files.
- The prototype merged with #81 or #82.

**Seen on the way, not part of this**
- Two masters written in full at the same place are accepted by every door, and the variable release then fails with «el compilador falló» and nothing about the cause **[ran]**. Question 3.

## Questions for the owner

1. **When a master or an instance does not say its value on some axis, may the lab write in the default?** I recommend yes. It is what the lab already understands, and it lets such a file be saved again. It costs one added line per missing value the next time that typeface is saved.
2. **If the default of an axis is changed one day, should the drawings stay where they were made?** I recommend yes: moving the default should not change any letter. The cost: whoever does want a drawing to follow the default has to move it on purpose.
3. **Should the lab say so when two masters stand at exactly the same place?** Today it says nothing, and the release fails without a reason. I recommend a notice in the checks that names both, as a separate small change. The cost is one more text to approve. Refusing to save instead would lock whoever already has such a file.
4. **When a link does not mention an axis, and that typeface is already open, should the page go to that axis's default?** Today, and after #81, the page behaves as if it were there, but the missing axis is not written in the address. I recommend leaving it: there is no visible fault left once #81 is in. Changing it costs a line and a test.

# Rulings for pull request 2

Read at `8e2d8ab` on `main` `1504f46`. **[ran]** = `places-2/rulings-probe.ts`, with a stand-in for the compiler; the rest is read. These overrule "PR 2" above where they differ, its "internal" included.

## 1. The refusal before compiling

- **Status 409.** The request is sound and the stored typeface is not, as in the other blocks of a release. The door keeps its 400, because there the request itself carries the typeface.
- **One question in the engine:** `placesProblem(p): string | null`, "why some place is not known", exported from `problems.ts`. It holds the masters' and the instances' places and nothing else. `projectProblem` asks it too, so the sentence has one source.
- **Not `projectProblem`.** A weight of 401, over the limit of 400, is refused at the door and reaches the compiler today **[ran]**. That stays.
- **`projectProblem` must answer what it does today, in the same order:** for each master its place and then its parameters, and then the instances. Asking `placesProblem` first would change which fault is named when there are two. Both can share `placeProblem`; the builder keeps the order, and a test pins it.
- **It must read what nobody has checked.** A file with no `instances`, or with a master with no `location`, opens and answers a release with the lab's 500 **[ran]**. `releaseProblem` runs outside the `try`, so a question that throws would lose that answer. With no places to read it answers null, by the same guard as `wholePlaces`, and the release goes on to fail as it does now.
- **Where it is asked:** in `releaseProblem`, first. That gives `Release bloqueado: ` + sentence, and `Release bloqueado por la cursiva: ` or `por la redonda: ` for the other half, with words that already exist.

| Caller | Asks? |
|---|---|
| Release from the page, `build_release` of the agents and MCP, and a QA that has to build first | yes: all three pass through `build` in `release.ts` |
| QA of a release already built from this same document | no: nothing is compiled |
| Preview, specimen image, checks | no: they draw one place and hand the compiler no masters' places. A typeface that opens must go on being seen, or nobody can mend it |
| `scripts/ci-build.ts`, `scripts/fidelity.ts` | not in this pull request: they are run by us and fail loudly |

## 2. A mistyped instance: in

- Today `Bold` under `{wgth: 700}` goes to the compiler as a Bold standing at 400: a style called Bold that is a Regular **[ran]**. A wrong font without a word is worse than a refusal.
- It is the same question, so leaving it out would take a special case. Two instances at one point go on passing.
- **The refusal also covers what does not fail today.** With a skin that breaks the axis, a Bold under `{wgth: 800}` goes out as a second "Regular 400", with the same file name as the real one; a typeface with that single master goes out as "Regular 400" **[ran]**. So there is no exception for a typeface without a variable font.

## 3. The italic of a pair: right

Both halves go out in one package, so neither is compiled when either cannot be. It holds both ways: asked from the italic, a fault in the upright blocks too. The half at fault is named by the prefix.

## 4. Who may assume whole places

- **The rule:** *nobody compares two places key by key. Two places are compared as points, with `sameAt`, or by a key made from `placeAt`.* Wholeness is not enough: a whole place may keep a stray tag, and then its keys differ from those of the same point in the IR.
- **Where whole is guaranteed:**
  - a typeface, by the entrances of #86 (`store.get`, a revision, the door, `sanitize`), except the masters and instances that nobody can place;
  - inside a release, with no exception, once ruling 1 has been asked;
  - the IR, by `projectToIR`, which writes every axis of each master and no other. With no axes it leaves the place as written.
- **So `specimenHtml` is mended, and does not complete anything.** Its cuts and `own` find the master with `sameAt`, and look the family up by `placeOf(placeAt(q.axes, …))`. It needs this for the stray tag alone: once the IR drops `GONE`, looking up a place that still says `GONE` finds nothing and the cut loses its family. Short places then come out right for free.
- `cutFamilies` and `facesCss` read only the IR, and may go on trusting it.
- **The tests** may hand short places to `specimenHtml`: they pin the rule of comparison. They may not hand it an IR with short places, which nothing can make any more.

## 5. Visible: it waits for the owner

- What the designer reads at Export changes, and some typefaces that went out with a wrong style now stop. No new text: two approved pieces are joined, though the page will show an English sentence after a Spanish prefix.
- The other two parts (the IR and the specimen) are internal. One pull request is simpler, and then all of it waits.
- **What the owner must be told:** "If a typeface's file was edited by hand and it is not clear where one of its masters or styles stands, Export stops before making any file and says which one and why; until now it said only that the compiler had failed, or made a font with a wrong style. None of your typefaces is like that."

## 6. For the tests writer

**Change**
1. `new-skin.test.ts`, "one place written two ways is one family": drop the first expectation, the IR with short masters. It asks for an input that cannot exist, and would push the builder to clean the IR twice. Keep the second.
2. `places.test.ts`, the three refusals: ask for the whole text, not `stringContaining`. `Release bloqueado: ` + sentence, and `Release bloqueado por la cursiva: ` + sentence for the pair. As they are, a missing or wrong prefix passes.

**Add**
3. A mistyped instance: 409 with its sentence, nothing compiled.
4. The pair asked from the italic, with the fault in the upright: `Release bloqueado por la redonda: `.
5. A mistyped master under a skin that breaks the axis: 409. It does not fail in the compiler today, so only this test stops an exception for it.
6. QA with no release yet: the same 409, nothing compiled.
7. A release made before the fault: after the refusal its files and `release.json` are byte for byte the same.
8. Guards, which pass today:
   - a parameter past its limit still reaches the compiler;
   - a short master that can be completed still reaches it, with every axis said;
   - two whole instances at one point still reach it;
   - a file with no `instances`, and one with a master with no `location`, still answer the 500 of today;
   - `projectProblem` names the first master's parameter before the second master's place.
9. Engine: `placesProblem` answers null for a parameter past its limit, and the door's sentence for a place.

**Fine as they are:** the engine test and its guard (completing with no axes would break it), and the stray tag through a release, which fails with `projectToIR` mended alone and so holds ruling 4.

**Out, still open:** two whole masters at one place. The door takes them and the variable release fails with no reason. It needs its own sentence, so it is the owner's.

# The build of pull request 2

Read at `c58370d`. The patch is `places-2/rule-build.patch`.

**1. One source: yes, as built. Do not change the order.** What had to be single is the judgement and its words, and both live in `placeProblem`, reached only through `ofMaster` and `ofInstance`. Which fault is named first belongs to each question: the door goes master by master, the release asks only for places. Null when there are no places to read is right: those files are not a question of places. My ruling had their text wrong: today's 500 says «el compilador falló», as the build has it.

**2. `remove` is wrong; it should be `change`.** The other "only glue" rows are removed because the engine's reason, once whole, needs no opening. This one does: the engine's sentence says what is wrong with a master, and nothing in it says that the export stopped for that. The note of the row says so itself (the reason "takes the opening"), and the message for the other half of a family counts on it: "The opening here does not repeat that you can't export: {reason} says it". So: `You can’t export yet. {reason}` / `Todavía no puedes exportar. {reason}`, with {reason} the engine's message, chosen by its code, in the reader's language. In the patch.

The text of today stays as built.
- The engine's sentence alone does not work: it loses that the release stopped, and `build()` names the italic or the upright by replacing the words «Release bloqueado:», so a fault in the other half would be told as one of this typeface.
- Three Spanish sentences written in `release.ts` would be a second wording of what the engine already says: a one-off.
- The general form is a code with its data, worded by whoever shows it. It is already designed: PR 3 of `docs/copy-audit/plan.md` ("A blocked release says why with a code"), which depends on nothing. It lists five cases and this is a sixth, whose data is the engine's refusal. The Spanish of the reason needs the engine's refusals to carry codes too. Both are wider than places, so not in this pull request.

For the owner: "If a typeface file has a master or a style whose position is not known, the release now stops and says so, but the message starts in Spanish and gives the reason in English («Release bloqueado: master "Bold" has no place on the axis wght…»), until refusals carry a code and the page writes them whole in its language." Recommendation: accept the mix now, and do PR 3 of the copy plan next, with this sixth case.

**3. `projectToIR`: not through a release; yes when called directly. Fix it in this pull request.** A release refuses a short place, and a stray tag beside a whole place changes neither order nor weight. But the `ir` job on a file that opens with a mistyped place, `scripts/identity.ts` (raw files) and any direct call can hand it one. Tried with an axis whose default is 500 and masters 800, none, 300: they came out in that order, unsorted, and the middle one was written at 500 with weight 400. Before this build the place was short as well; now it is whole and contradicts its own weight, so the build made the contradiction and should close it. The patch reads order, weight and place from one value. A `wght` written where the typeface has no such axis still gives the weight, as today.

Left out: `defaultMaster` finds the default only among places written whole, so for such a direct call the metrics come from the first master. It has many other callers, the page among them, and no release can reach it.

**4. Places first: right.** Until the place is mended the door refuses every save, so a person told first to draw letters could not store them.

The patch was tried on `c58370d`: its test fails on the build and passes with the patch; `packages/engine/src/places.test.ts` 29 pass, the server's `places` 42, `new-skin` 11 and `italic` 8, the engine's `italic` 7, `supports` 12 (with the 60 s limit the suite uses); `tsc -b` clean; the audit check gives 0 errors; every starting point hashes as on the build.

# After the independent review

Against `41de9f7`. The patch is `places-2/rule-review.patch`; its run is `rule-review.log` beside it.

**1. The reassurance: mended here, for every block.** `main` said it in this case and this pull request took it away, so it is ours to give back. No new words and no special case: the 409 is now thrown inside the `try` of `build`, whose `catch` already ends every refusal with «El release anterior (rev N) sigue intacto.» when there is one. All the things that block a release gain it (missing letters, empty drawings, an empty canvas, a pair with the wrong slant). With no earlier release nothing is added. PR 3 of the copy plan keeps it as it is: the code and data travel in the same error.

**2. The two files that came out right: the ruling stands, and the description must say so.** They came out right by luck: an instance that names only another axis cannot be told from a mistyped one, and `null` is written, not left out. The door already refuses to save both, and the release must not be laxer than the door. No special case for either.
Wording for `null` or a text: leave it. A place on an axis is a number, so "has no place" is true, and the planned text adds what to do: "Give it a number there." Nothing now, nothing new later.
In the description, replace "What it did not refuse went out wrong without a word" with: "Of what it did not refuse, some went out wrong without a word. Two kinds of hand-edited file came out right and now stop too: a style whose position is `null`, and a family of one master with a style that names only another axis. The door already refuses to save both."

**3. `fonts.css`: mended here.** Yes, it is the one place found where an accepted typeface comes out worse than on `main`, and this pull request caused it. `cutFamilies` now answers one family per master, in their order, and the specimen asks for the master at its place. `placeOf` is gone. It also mends the same loss on `main` when both masters are written whole. Whether two whole masters may share one place stays open, in its own pull request, with its own sentence: with a variable font that release still fails with no reason.

**4. Tests.** Written, each failing under its mutation:
- places before owed letters, in `releaseProblem`;
- masters before instances in `placesProblem`, held as "the same one the door names": saving and exporting must not name different faults;
- masters in the order of the first axis, whichever it is;
- 400 when no weight is said anywhere: a 0 would go into the font as its weight;
- points 1 and 3.

Not written: the specimen's cuts read with the upright's axes. An italic is made with its upright's axes, so a test would need a pair that the lab does not make.

One expectation was changed, not loosened: the test of the release left byte for byte now also asks for the sentence of point 1.

**5. The file name: confirmed.** The compiler names the variable font after the master at the default place, and compares the place exactly. With a stray tag it did not find it and took the first master. For the description: "One accepted case changes, for the better: when only some masters lean and the default one also names a tag that is no axis, the variable font now gets the right file name, with or without `-Italic`. The tables are the same; the file name and its address in `fonts.css` change."

The description also has to drop "The page does not add that the earlier release is intact", and list these changes.

**For the owner, in plain words:**
- "When Export stops before it begins, for any reason, it now also says that your earlier release is intact, if there is one."
- "Export now refuses whatever the lab would refuse to save because a position is not known. Two rare kinds of hand-edited file that used to come out right will stop too, until their position is written. None of the 60 saved documents and revisions is refused."
- "The reason is still in English after a Spanish opening, until the next pull request of the copy plan."

**Later, by name:** PR 3 of the copy plan (codes for a blocked release, this one as its sixth case); "two whole masters at one place".

**Checked.** `tsc -b` clean; copy audit 0 errors and the old warning; engine `places` 31 pass; server `places` 44, `new-skin` 12, `italic` 8, `lettering` 43, `builds` 22, `stop` 54, `unable` 19; 0 fail. Before the code, 3 of the new expectations failed (two of point 1, one of point 3); the others guard what was already right. 7 of 7 mutations caught. Not run: the whole suite, real fonts, a browser.
