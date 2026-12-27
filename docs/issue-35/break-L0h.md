# L0h, design review: what breaks

Design read whole: `design-L0h.md`. Code: `53cd940`. Verdict: **build after these changes.** The shape is right: two values, a border file, a landing, the net first. Not as written, because three of its own rules refuse ordinary use, two of its guarantees do not hold, and the order makes the builder rebuild faults on purpose.

Labels: **[run]** I ran it, **[read]** I only read it, **[sketch]** a small model of what the design says, since nothing is built.

## Two faults nobody had listed

**S13. «Volver a lo último guardado» while a save is on its way: the screen says saved and the lab has other work. [run]** A save is refused, so the banner is up. The designer edits again, or presses «Reintentar», which is the next button. A save goes out, and the banner stays up while it does. They press «Volver a lo último guardado», and the save goes in. Result: the screen has the old work, the lab has the edit, `dirty` is false, and there is no band and no error. It is still so after the next look, because the marks agree. This is S7 through another button. `backToSaved` is the same on `main` [read]. The design lists the line (392) as a plain rewrite. Its rule "not landed while a save is out" would make the button do nothing, silently.

**S14. An edit made while the page opens another typeface and the snapshot is being written is lost everywhere. [run]** *Corrected later: through any button (`switchProject`) one late edit is kept, and it takes two edits, one in each of two writes, to lose the second. With one edit it needs an open the page makes by itself. It is the same on `main` [run]; see the end of `review-L0f-independent.md`.* The save is refused, B is opened, and `settle` writes the snapshot of 33. An edit to 44 lands during that write, then B opens. 33 is in the snapshot. 44 is not in the lab, the browser or undo. The window is one browser write long, and it needs a refused or impossible save. `settle` returns «kept» for the older work and `readAndOpen` does not look again.

## Musts

**1. `Given` can be forged without a cast, and the store can be written with the old `place`. [run, `tsc` with the app's own settings]**

| Written | As designed | With the change below |
| --- | --- | --- |
| `{ ...by, doc: aProject }` | compiles | refused |
| `Object.assign({}, by, { doc })` | compiles | compiles; the run-time check refuses it |
| `structuredClone(by)` | compiles | compiles; the run-time check refuses it |
| `JSON.parse(…)`, or anything typed `any` | compiles | compiles; the run-time check refuses it |
| a literal by hand | refused | refused |
| `S.setState(old)`, `({ ...old, dirty: false })`, `(s) => ({ ...s })`, or an object in a variable | all compile | all refused |

The spread is the natural slip, and it is M7 again. The source test looks for `as Given`, so it does not see it. The six refusals the designer tried are the easy ones. Change:
- `Given` is a class with a `#` field and a private constructor, made only in `given.ts`. The landing asks `#lab in by` and throws.
- The parameter of the public `setState` is `Partial<Omit<S, 'place' | 'out'>> & { place?: never; out?: never }`.

**2. `dirty` must be closed too.** The public `setState` still takes `dirty: false` [run]. S7, S10, S11 and S13 are all the same lie: `dirty: false` over work the lab does not have. The designer is right that *deriving* it is visible, because a typeface's undo always leaves it true. Stored is fine, but then it is a third truth and needs a keeper. The invariant: *not dirty and no drag means that the screen is the document of `madeOn`, or, with no lab read yet, this browser's copy of it.* Let only the landing files write false; the public `setState` takes `dirty?: true`; the store's own actions keep theirs. The program checks the invariant after every step.

**3. `opened` as described refuses ordinary openings.**
- After a refused save, `settle` answers «kept» and **leaves `dirty` true** [run: `dirty` is true at the moment B is adopted]. `land(opened)` over work in hand answers `'held'`, so B never opens. `opened` has no `kept`. Give it one, compared by object. That also closes S14.
- `still` taken before asking is false whenever `settle` saved something [run: `a 5` becomes `a 6`]. So edit A, click B, and the answer is `'stale'`. Today `still` is asked only when the id is the same; for another id the turn decides. `opened` needs the turn, not the place.

**4. Say what "a save is out" means, and what every door answers then.**
- The text says no document lands while a save is out, and also that a save may outlive its typeface. Taken together, B cannot open while A's save is out. The rule must compare `out.id`.
- `out` ends before `inflight` does: during a 409, `saving` is already false while the save is still reading and deciding [read]. S7 must wait for `inflight`. Name both, or make `out` last to the end.
- `land` has no answer for this case, and `accept`, `resume` and `backToSaved` all reach it.
- `backToSaved` waits as `takeTheirs` will (S13, with its test).
- If anything throws between, a stuck `out` now stops every document from the lab. End it in a `finally`.

**5. Change the order: the faults first, then the shape.** L0h-2 wants S7, S10 and S11 to go on failing while `land` is built to refuse them. The builder would have to weaken `land`, and pass `kept` in the accept only to cover an edit, then undo it. It also means that the riskiest PR runs with rule 2 and the slow answers switched off. Mine:

1. The program and the test helper (internal).
2. S7 to S11, S13 and S14 for typefaces, on today's code (visible). Four of them already have small patches.
3. Typefaces to the new types (visible for S12 and the hidden button only), with **all** rules of the program on.
4. Pieces to the new types (internal, unless must 8 is decided).

The designer gets the fixes sooner, and 3 and 4 become changes of shape that must change nothing. Each is green and mergeable by itself. Between 3 and 4 the pieces keep `markOf`/`marked` and their rows in the old list, so that test is edited in 3 by removing rows only.

**6. `seed` would quietly rewrite the tests.** I recorded every direct `setState` of the old fields in the six test files (355 tests passing). **50 of the 62 places set a state the new types cannot say as written** [run]:

| What the test sets | Places |
| --- | --- |
| a number that is not that of `saved` | 32 |
| not dirty, and the screen is another object than `saved` | 16 |
| null mark, with work in hand | 14 |
| a band that offers another document than `saved` | 13 |
| a band without a mark | 11 |
| a mark that is not that of `saved` | 6 |
| a number, a null mark and no `saved` | 5 |
| `saving` with nothing sent | 5 |

Some are only a matter of object identity, or leftovers of the test before, but each needs a decision. The design names one and says it "sends the same". It does send the same, but `compare` treats null and unsaid differently, so another branch would be tested. In L0h-1 the helper is truly nothing; the rewriting happens later, in a fixture nobody reads, and every test stays green. The ruling can stand with three conditions:
- `seed` **throws** when `flat` does not give back exactly what was asked for;
- each place that throws is rewritten by hand to a state a real path makes, listed in the PR;
- it writes once, not twice.

**7. The new source test is not stricter. [run and sketch]** Three mutants against the old list: a new caller that puts the lab's document, a new function that ends a save, a new function that raises a band. The old test fails on all three. Written in the new words (`land(…)`, `notSent(…)`), all three pass the three rules. The old list made a *new caller* be looked at; the new test looks only at who writes. Keep the three rules **and** a list of who calls `land`, each door and `notSent`, with the kind of landing. Then the claim is true and the ruling holds. "Seen failing" must include those three mutants.

**8. S10 in pieces is not only a correction: the owner should decide.** The fault is real [run, edit and drag: the work is only in undo, with no copy in the browser]. But:
- the test, «a gesture in course when the accept is answered is its own undo step, under the accept», came with a commit about undoing what replaced a piece. It asserts wanted behaviour, that the drag is not mixed into the accept's step;
- the screen itself says «Al aceptar se reemplaza la pieza entera, también lo que cambiaste después de esta propuesta.»

A band there contradicts that sentence for an edit made one second later. I still think the band is better, because work kept only in undo is lost with the window. So: recommend it, put both facts to the owner, and do not present it as a test that asserted a fault.

**9. The program: no known seed survives the change, and it is not steady yet.** Forty seeds, five runs [run]. Two of the three on a quiet machine gave the same trace, **the third did not**. Both under load differed again. The kinds and counts of findings I compared (four of the five runs) were the same. The designer's "same trace" is luck of the sample. So:
- "No sleeping" must include the product's own timers (900 ms, 400 ms, the 5 s limit of the history), not only the answers. Assert steadiness by running a seed twice and comparing traces.
- With gates and two streams, seeds 182, 314 and 445 mean nothing. Keep the **lists of steps**, not the seeds: one for each of M5, M7 and S7 to S14, replayed always.
- In the ordinary suite: those lists plus the random runs that fit. The 2,000 runs on request, with the mix of steps that found M7 as a second mix. Even that one found it once in 350.
- Pieces with their PR, and two real windows later: agreed.

## Shoulds

1. **One decision, two adapters.** Two whole landings keep the risk that found each fault twice; S10 is in both kinds today. Of the five rows that justify two, four are about what the caller asks first or how history is written. Put the choice (`held`, `stale`, a save out, the new `place`, the new `dirty`) in one pure function in `place.ts`, and leave each kind to write its work and its undo step. The cost is small: the pure functions are already shared, and one table of tests covers both.
2. **`Still` stops a forgotten check, not a late one.** `land(by, here(), …)` after the wait compiles [run] and always says yes: that is M4. Let `given.ts` take the place before it asks and return the document and its `still` together.
3. **`putBack` must not lose what the lab has.** With the basis equal to the known document it stays `given`. When it is another or unsaid, the known one stays as `newer` without a choice. Read plainly, "named" would make it "none known", and the button and the reasons would go.
4. **S7's wait can be long.** A save retries for 8 s and one request may take 15 s. The button would do nothing visible meanwhile, so "difference: none" is not true. Disable it while it waits; that needs no text.
5. **After an accept that lands `'stale'`,** look again: its event was ignored while the accept was out.
6. **`backToSaved` with a band up** would now bring the newer document, not the one last saved here. Say so, or hide it.

## The designer's corrections, each run

| Claim | Result |
| --- | --- |
| S10 is also in pieces | **True**, for an edit and for a drag |
| S12 also when the document taken is the one offered | **True**: rev 6 on screen, band offers rev 6. The second half differs from what I saw: an edit made then is **not saved**, because the band stops it. That is worse than told. C6 should say it |
| `land` cannot be the only one to end a save | **True**: a 400 ends `saving` with no document |
| Line 525: the old number stays, «Mantener la mía» is refused once and **the band comes again** | **Half true.** The number stays and the first try is refused, but the second goes in by itself, with and without marks: two sends, one click, no band. Not a fault the designer sees; drop it from the visible list |

## Each fault against the new types

| | Refused by |
| --- | --- |
| M1 two boots | nothing here; one boot at a time stays |
| M2 basis dropped by «Recuperar» | compile time: `putBack` asks for it |
| M3 accept with a band | a rule, C7 |
| M4 a late answer | compile time if the check is forgotten; nothing if it is late (should 2) |
| M5 `saved` taken for the basis | compile time |
| M6 mark of another document, on disk | nothing here; the digest stays |
| M7 own copy offered as the lab's | compile time for a plain object; nothing for a spread or `any` until must 1 |
| S7, S13 | a rule |
| S8, S9 | a rule; no type touches them |
| S10, S11, S14 | run time, `'held'`, once `opened` has `kept` |
| S12 | structure: a landing builds a new `place` |

So the types remove M2, M5, M7 and S12. The rest is `land` or rules. That is worth building, but "it does not compile" should be said of those four only.

**After a reload** nothing is `Given` until the lab is read; a copy gives `named` or `unsaid`. That is right. **"None known"** is reachable in every reader listed, and I found no reader missing. With no lab document, `explain` must return no letters, so that «Deshacer solo…» is not shown.

## Saved work, and what it leaves out

Read, not run: nothing on disk changes shape. Records of `main` and `53cd940` map to `named` or `unsaid` as the table says; a null mark in a snapshot stays unsaid, as today. An old page beside a new one is as safe as today, and going back is a revert. The one new effect is that S9 fills the 20 snapshots a little faster.

What it leaves out is rightly left out, except `dirty` (must 2) and `backToSaved` (must 4).

## The coordinator's rulings

| Ruling | My view |
| --- | --- |
| The program first | yes, then the faults, then the types (must 5) |
| `seed` and `flat` | yes, if `seed` throws (must 6) |
| The list replaced by a stricter test | not as written (must 7) |
| S10 in pieces | recommend yes, but it is the owner's (must 8) |

## What I ran and what I did not

**Run**, in a worktree of my own, since removed: `tsc` on 18 lines of the types; twelve probes on the fake lab of `ghost.test.ts`; three mutants of the writers' list; the record of the tests' own states; the program, 40 seeds five times. **Sketch:** the three new source rules, written from the design's text. **Only read:** S7, S8, S9 and S11 this time (run in earlier looks), saved records, how S13 looks on `main` (run later: the same). **Not checked:** a browser, Windows, the whole suite, and whether the lines of section 4 of the design are unreachable. Making them throw first is the right way to find out.
