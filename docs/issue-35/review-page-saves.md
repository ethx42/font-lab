# Review at 9852e29

Pull request #92, "Keep saving for as long as the tab is open". Base `f9d314f`. *Run* means I ran it; *read* means I only read the code.

## Verdict

**Merge after (a).** The code is right as it is: (a) is one line in a test and two sentences in the description. No product code has to change.

**It may go before the `loadLettering` pull request.** That one should still come next.

---

## (a) To mend here

### 1. The test of the gesture does not hold a gesture
`apps/web/src/lib/safety.test.ts:1805`. The set-up changes `glyph` in the same step as it puts the gesture in hand. The store ends a gesture when the glyph changes (`lib/store.ts`, the last subscriptions), so nothing is in hand when saving stops.
- *Run*: `gestureStart` is already null before `go()`. With `attempt(letGo)` deleted from the closer, or moved after `stop()`, the test still passes, and so do the other four files I ran.
- On `main` it fails only because the address throws, not because of the gesture.

**Mend.** Change something else of the address: `tester: { ...st().tester, size: st().tester.size + 1 }` in place of `glyph: …`. *Run*: the gesture is then in hand; the test passes on this head, and fails without `letGo` (still in hand, nothing sent).

### 2. The description promises more than is so
- **"If the page breaks while the lab is away, the edit goes to the lab by itself when the lab comes back."** True when the page has seen that the lab went («Local»), or when the line of events drops and opens again. Not true when a save is refused with a 5xx for more than 8 s and the line does not reopen. *Run* in Chromium: 502 to the save for 11 s, then a healthy lab; 15 s later nothing had been sent, with the line open all the time and with no line at all. A tunnel is this case: it carries no line, and a dead lab behind it answers 5xx. `main` does the same with a whole page, so this is no regression; but there the band has «Reintentar», and a blank page has nothing.
- **"A gesture in hand as the page goes is let go, copied and sent."** That is what the stop does, and nothing in the product calls the stop. If the page breaks in mid-drag, the edit goes when the pointer is let go, as the last test of `open.test.tsx` says. Say that instead.

---

## (b) Named items for later

1. **A save refused with a 5xx is tried again by itself.** Finding 2. A typeface has no later try; a piece has three and then gives up. General, and `main`'s.
2. **`loadLettering`** (point 1). Already next.
3. **Two conditions of `back` that no test holds** (`lib/lettering.ts`). It can lose `!s.readOnly`, or fire on every change of the store while the lab is there, and the five files still pass. The first does no harm, since `saveLettering` stops there too. The second would send an edit without its 900 ms.

---

## The eight points

### 1. Saved work
**Nothing of the lab was written over, and no edit was sent twice.** I ran the `loadLettering` fault against the real lab, in Chromium, on this head and on `main`. Steps: a piece of `demo` is open; the page is «Local» but the lab is back and the search has not asked yet; the designer opens `quebrada`; the piece of `demo` is now under `quebrada`; it is edited; the search finds the lab.

| In `quebrada` there is | View | `main` | This head |
|---|---|---|---|
| no piece of that name | open | sent, 409, nothing written | the same |
| | closed | not sent | sent, 409, nothing written |
| another piece of that name | open | sent, 409, band | the same |
| | closed | not sent | sent, 409, band |
| the very same file, as in a copied folder | open | **written** in `quebrada` | the same |
| | closed | not sent | **written** in `quebrada` |

`demo` was never changed. So what A adds is this: it sends with the view closed what `main` already sends with it open. The lab checks the number and the mark, so a same-named piece is written over only if it is byte for byte the one the edit was made on. Then the edit is a new revision, and the earlier one stays in the history.

**A correction to my earlier report.** In `break-page-breaks.md` I wrote that a piece of `a` "was saved in `b`". My fake lab checked no numbers. The real one refuses, except for the identical file. The fault is real, but milder than I said.

- A piece with unsaved work cannot be carried along by a switch: `leavePiece` refuses to leave it (*read*).
- A piece never saved, of no typeface, is not sent: the `local` condition is held by a test of `main`.

### 2. One start
- *Run* in Chromium, development: one `/health` and one line of events, as on `main`, and no error.
- `createRoot` is evaluated before `openPage()`, so with no root nothing starts (*read*). `applyUrlToStore` and `boot()` need only `location` and the store.
- **A second call** (*run*, a test of mine): two starts, one edit of each kind: one save of the typeface, one of the piece. After stopping one of the two, the other still saves.
- **Hot reload:** I tried it on the prototype, not on this head. A change in `persistence.ts`, `page.ts`, `open.tsx` or `App.tsx` reloads the page.

### 3. The stop
- The order is right in both. What is in hand is let go while the store is still heard; the address is last.
- `attempt(letGo)` hides nothing that should stop a save: if it throws, what was waiting still goes, and the error is told.
- `owed` misses one case: a piece whose timers have fired and could not send. It has its copy by then. Nothing is sent when nothing is owed (test).
- `clearTimeout(retry)` drops the try that was due after a failed save, and `retrying` stays true. Only tests stop a page, so nobody loses anything.

### 4. A start that fails
*Run* in Chromium, by making each one throw:

| | `main` | This head |
|---|---|---|
| `startPersistence`, `startLetteringAutosave` | blank | **blank**; nothing asked of the lab, nothing saved |
| `startPreview` | blank | draws and saves; told in the console. The compiled font never comes: the preview stays idle, and the page goes on with its own drawing |
| `startJudge` | blank | draws and saves; told in the console. The notices about changes never come |

If `startPersistence` throws half way, the listeners it had already added stay (*read*). With no page and no `boot()` there is nothing for them to do.

### 5. The tests
- `open.test.tsx` has seven tests, not six. *Run* on `b825dac7`, which is `main`'s behaviour: 6 fail and 1 passes, the guard. In `safety` 2 fail, one of them for part of its reason only (finding 1).
- 15 mutations, over five files. Caught: no `back`; no `local`; the piece filed under the open typeface; `back` not closed; no `guardPiece`; the address not wrapped; the autosave wrapped. Not caught and harmful: `letGo` gone or late (finding 1). Not caught and minor: the two of (b) 3; the end of the gesture, the condition `owed` and the cleared retry in the piece's stop. One more is not caught because it is a stricter rule that would also be right: sending only while the piece's typeface is the open one.
- The order of events is played by hand, but it is the real one: the line tries every 3 s and the search every 2.5 s, so either can be first. The fake lab takes any number and mark, so these tests say nothing about conflicts; `safety` does.
- No `expect` or `test(` line of `main` was removed.

### 6. The builder's two notes
Both are right, and neither is made worse by A. The promise is true for a lab that is *away and seen to be*; see finding 2 for the wording and (b) 1 for the cure.

### 7. The audit
Right kind and right place. The general rule for the console already makes it a log, and the row reads as those of `copies.ts` and `judge.ts`. *Run*: `check.ts --decisions`, 3774 rows, 0 errors, 0 warnings.

### 8. Beside #90 at `9322b6d`
*Run*: the merge has conflicts only in four generated audit files. Types are clean. `open` 7, `page` 4, `safety` 132, `Foot` 63, `messages` 12, 0 fail.

---

## Not checked
The whole suite (another agent runs it); the page broken by a real translator; Safari, Firefox, Windows; a real tunnel (I stood in for it with 502 and no line of events).

---

# Delta at 9e59b50

**Verdict: merge.** The tests are still evidence, and better evidence than at `9852e29`. Nothing to mend here.

In `apps/web` only `open.test.tsx` and `lib/safety.test.ts` changed. Outside it, `packages`, `apps/server` and `apps/mcp` are as on `main` at `6c950306`.

## (a) To mend here
None in the code or the tests. I did not read the description again: finding 2 above, its two sentences, stands unless it was changed.

## (b) Named, minor
- **The waits are recognised by their length** (`HELD = [400, 900, 3000]`). If the product changes one, for example 900 to 800, the timer runs on the real clock and `elapse()` no longer fires it. A wait of less than 4 s then still passes, only slower. A longer one fails with "still not so", which says nothing of the cause. No other code of the page uses these three lengths today, except the line's retry, which is meant.

## 1. Is the order still the product's?
**Yes.** `elapse()` runs only timers that the product has set and not cleared, so it cannot invent a send. Two liberties, both harmless:
- It fires 400, 900 and 3000 together, in the order they were set. For both kinds of document the copy is set before the save, as on the clock. The line's next try is fired while the lab is still away, and only makes a new line, which the test opens later by hand.
- `line()` fires everything held, not only the line's try. In the line-first tests the save has already had its moment, in `elapse()`, with no lab to take it. So it cannot be what sends the piece.

No retry is fired that the product would have given up: the 5 s one of a piece and the 300 ms ones of a save are not held, and no `until` lasts long enough to reach the 5 s one.

*Run*, with the change taken out in scratch edits:

| Edit | Result |
|---|---|
| none | 7 pass, 1.3 s; 7 pass also with the default limit of 5 s |
| the five product files as at `c8bf962b` (`main`'s behaviour) | **6 fail in words, 1 passes** (another view open, the search first), as the builder says |
| only `back` gone | 2 fail: the two line-first tests |
| the save set at 60 s, not 900 ms | 2 fail: a page that broke, and the drag. A late timer is not hidden |
| `pointerup` not heard | the drag test fails |

## 2. Waits and failures
- Every wait is bounded: 4 s for each `until`, at most three in a test. The whole file on `main`'s behaviour took 25 s.
- A failure is short: one line that says what was waited for, and the source around it. Six failures print 8.7 KB. It was 5.3 MB in the builder's notes.

## 3. The gesture test
*Run*: 132 pass at this head. Without `attempt(letGo)`, 131 pass and this one fails: still in hand, nothing sent. The new line that asks for a gesture in hand before the stop keeps the old mistake from coming back.

## 4. What is no longer asserted
**Nothing.** One by one, all the earlier expectations are there: some inside an `until`, some after it, or both. Two are stricter: the first edit must also leave nothing unsaved, and the gesture must be in hand first. What is looser is only time: a thing may now take up to 4 s, where it had 30 ms to 1 s. No test was about speed.

## The Linux job
I see nothing in this delta that could keep a process from ending. Intervals are fake, the held timers are only entries in a map, the stop closes the line and its silence timer, and the file ends in 1.3 s, or at once after its failures. I did not look into the other cause in the builder's notes.
