# Review at 4080994

**Verdict: mend first, one item: A1. It is one line in `judge.ts` and a test. The rest can merge.**

No saved work is touched. No unread error is lost. «Recuperar» is safer than on `main`.

While I read, the branch moved to `9322b6d0`. My findings are at `4080994`. Where the tip already mends one, I say so; I read that part of the tip and ran nothing on it. `main` has moved too, to `6c950306`.

## (a) Regressions, or a way back that is lost

### A1. «Deshacer» of the point of comparison is lost after a visit to another typeface. Ran on both

- **Steps:** «Fijado» once, change the drawing, «Fijado» again. Open another typeface and come back while the message is up (9 s).
- **`main`:** the button is there, and gives back the first pin.
- **`4080994`:** the message is up, but its button does not return. If the message was covered meanwhile, it is gone too (read).
- **Harm:** the first pin cannot be had back in any other way: ⌘Z does not touch it, and the browser keeps only the last one. No drawing is lost.
- **Why:** `can` asks `J.getState().reference === next`. On coming back the reference is read from the browser again, so it is an equal one but another object.
- **Mend, tried:** compare `at` and `pinned` instead of the object. The probe passes and `judge.test.ts` passes (13). If it was covered while the other typeface was open, it is still dropped, because false is for good. I would accept that.
- The tip does not touch `judge.ts`.

## (b) True but minor

1. **An edit and ⌘Z lose the covered offer of an agent's save.** Ran. An agent saves, an error covers the message, the person edits and undoes, the error is closed. `main` shows the offer again; here it is gone. It is a small regression in the letter, but ⌘Z does the same work, and a test of this branch rules it ("over the first time"). The design says it knows of no `can` that turns false for a while; this is one.
2. **«Ver» goes for good if it is covered and the typeface changes, or, for a piece, if the list is emptied** (lab away, or the list fails to load). Read. The proposal is still in Propuestas.
3. **Keys with no document in them** (read): `export:<piece>.<format>`, `leave:<piece>`, `breed:apply`, `breed:propose`, `copy:<what>`. A success in one typeface takes away a failure in another. The tip names the document in all of them.
4. **The bin's entry was put back by hand even when the list was read without it.** The tip mends it.
5. **Stale «Este navegador no pudo guardar el punto de comparación»** stays after «Deshacer» goes back to a point that was kept. Nothing settles it.
6. **One typeface that could not be deleted for good, told after the window closed,** has no key, so it can come back after a later delete works. The design excuses only several at once.
7. **«… se eliminó desde otra ventana. Está en la papelera.»** has no key and is `keep`: it can come back after the typeface was restored. The same on `main`.
8. **A proposal settled from another window or by an agent** leaves the old failure here. The same on `main`.
9. **`settle` is now two things:** the store's, and the one in `persistence.ts` that saves. `Trash.tsx` uses both.

## (c) Does the code do what the description will say

- **The rule:** yes. `after` takes earlier ones with the same key; a failure takes only failures.
- **Every `about`:** right, but for the documents missing in B3. `saves`, `trash`, `proposal`, `sketch`, `order`, `reference`, `open`, `lab` and `undo` each name one thing.
- **Every `settle`:** each runs after the answer, on the way that worked. "Exported" means that the file was handed to the browser. Silent successes left without one: B5, B6, B8.
- **Every `can`:** false too soon in A1, B1 and B2. The four `always` are right: each button holds its copy. The bin, «Abrir», «Ver» of a typeface, the skins and letters, and the Criadero are right (read).
- **`later` and `keep`:** 20,000 random runs of `arrange`, 25 steps each. No error and no kept message was dropped. No unseen message was dropped with fewer than four newer unseen ones. Nothing was covered in use, and it always came to rest. The row was empty with messages waiting only when all of them were kept offers whose button cannot work now. Today that is «Recuperar» alone. It waits for ever if its typeface is never opened again, also if it was deleted. The design names the first case, not the second.
- **One sentence to word with care:** "an error no longer comes back once the same thing went well" is not true for B5, B6 and B8.

## (d) Tests

- **No expectation of `main` is weakened or removed.** I read every removed line: they are `can` added to a setup, `latest` turned into `about: 'undo'`, and imports. It is as `tests-touched.txt` says.
- **The new ones fail on `main` for the reason they claim,** by the builder's record, which I read and did not run again. The seven that stop first at the missing key are explained there.
- **The two noted ones are honest guards.** «Ver» after a failed accept, and the drag that ends as it began, guard against the first trial and say so.
- **A third is a guard too and is not noted:** "a restore that fails leaves the offer" is not in the list of failures, and by reading it passes on `main`.
- **Not held by a test:** A1, B1, and the two cases where a `can` is false only for a while.

## (e) The rule of the copy audit

- **It hides nothing today:** 3773 rows before and after, with the same texts in the same files.
- **It is wider than what it is for.** It goes by name in all of `apps/web`: any property or variable called `about`, the first value of any function called `settle` (there are five others), and the third of any called `toast`. A page text put there later would be skipped in silence. A narrower rule would name the files, or ask that the value looks like a key (`word:` or a word of `About`). Minor.
- **The tip mends this:** the rule there also asks that the value is one of the words of `About`. Read, not run.

## Before the merge

`main` (`6c950306`) and `4080994` conflict in `docs/copy-audit/extraction-summary.json`, a generated file. `rules.ts` merges by itself. Merge `main`, then run `extract.ts` and `reconcile.ts` again.

## Ran and not run

- **Ran:** one file of four probes, on `4080994` and on `main` at `6c950306`; the mend of A1 with `judge.test.ts`. Probes: `m3probe/probe.test.tsx`.
- **Not run:** the whole suite, the existing tests other than `judge.test.ts`, the audit's tools, a browser, and anything on the tip `9322b6d0`.

# Delta at 3a044b3

**Verdict: merge. Nothing of kind (a) is left. A1 is mended.**

## (a) To mend here

None.

## (b) Named

- The items below stay as they are. I object to none.
- Nothing new from `4080994..9322b6d0` or from the mend.

## 1. A1

- **Mended.** Ran my probe: after the visit the button is back, and gives the first pin.
- **The new test fails without the mend** (ran: expected `true`, received `false`; 13 pass, 1 fails) and passes with it (14).
- **It reads the reference as the product does.** The project changes in the store and `startJudge` reads the browser's storage again. Only the storage is a stand-in. The test checks that the object is another one.
- **Two pins with the same `at` and `pinned`:** needs two pins in one millisecond, which no hand does. Even then only the last message is left, since both have one key, and its button still gives back the one before it.
- **Pinned again after «Deshacer»:** the new pin has its own time and its message takes the old one away. The old button cannot come back.
- **Another window pins or lets go of the point:** what is read has another `at` or `pinned`, so the button goes. That is right.
- If the message is covered while the other typeface is open, it is still dropped. Accepted before.

## 2. The table of 15

I agree with rows 7 to 11, by reading every place that writes `past`.

- **`wayBack`:** a history is only added to, cut, cleared or, when a piece never saved takes a free name, rebuilt in memory. It is never read from the lab or the browser. Opening a typeface clears it, so an offer made before ends there, as the step itself does.
- **`undoable`:** its subscriber is the one of `main`, and takes the message away at the same change that turns `can` false. It loses nothing.

## 3. `4080994..9322b6d0`

- Nothing of kind (a). The keys of breeding are taken before the wait, so a failure is told of the document that was asked. The bin's list is changed by hand only if it could not be read.
- Ran at this head, all pass: `judge` 14, `messages` 12, `criadero` 25, `Trash` 7, `Lettering` 24.
- The rule of the audit now asks for a known key; its tests were read, not run.

## 4. The items not mended here

- **b1: ⌘Z once more does the same as the button.** Ran for a typeface and for a piece: after the agent's save, an edit and ⌘Z, both ways end with the same document, history, redo list and unsaved mark. The redo list keeps the edit.
  - **One difference:** ⌘Z follows the mode, and undoes a step of the view first if there is one. From another mode the person has to go back to undo it there (ran for the mode). The covered button would have worked from any mode. Nothing is lost.
- **b2:** «Ver» only looks; the proposal stays in the list.
- **b5, b6, b7, b8:** old messages that stay or come back. No way back and no work is in them.
- **b9:** a name.
- **«Recuperar» for a deleted typeface:** it only waits out of sight. If the typeface comes back under its id, the offer comes up again.

## Ran and not run

- **Ran:** `m3probe/probe.test.tsx`, `m3probe/b1.test.ts`, the five files above, and `judge.test.ts` without the mend.
- **Not run:** the whole suite, the audit's tools and tests, a browser.
