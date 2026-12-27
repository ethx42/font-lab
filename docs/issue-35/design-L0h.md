# L0h. One way in for what the lab says (second revision)

Design only. Read at `53cd940` (branch `l0f-replace-from-what-you-had`, PR #56). Line numbers are of that commit; after L0h-2 they move, so use the function names. Paths without a folder are under `apps/web/src/lib/`. Commands use Bun 1.3.10, the version of CI.

**Goal.** Four facts are one value today spread over five fields and written from many places: what the lab last had, what the work here was made on, what is being asked of the designer, and whether a save is out. They become two values with one type, and only a document the lab gave can get into them.

**Marks.** **[new]** and **[changed]** are against the first revision (`design-L0h.r1.md`). What has no mark is as it was. Labels of evidence: *run*, *read*, *not run*.

## 0. What changed

| Ruling | Where | In short |
| --- | --- | --- |
| 1 `Given` cannot be forged | 1.2 | a class with a `#` field, asked at run time. Of twelve forgeries, the compiler refuses seven and only run time catches five |
| 2 `dirty` closed | 1.4 | one invariant, one keeper |
| 3 `opened` | 2.2 | asks the turn, and knows what is being left. Table of states |
| 4 a save is out | 1.5 | by id, in two steps, ended in a `finally` |
| 5 order | 5 | net, faults, typefaces, pieces. Which fixes are thrown away is named |
| 6 `seed` throws | 5, L0h-1 | the 50 of 62, by kind. No expectation changes |
| 7 source test | 2.5 | three rules and a list of callers |
| 8 S10 in pieces | 3.3 | both outcomes written; the copy was tried |
| 9 the program | 4 | steady by construction; lists of steps |
| 10 one decision | 2.1 | `decide` in `place.ts`, two adapters |
| 11 S13, S14, line 525 | 3 | fixed in L0h-2; 525 in L0h-3 |

**One ruling I would overturn, with a run: «`backToSaved` waits» (rulings 4 and 11).** See 3.1.

**One new fault, S15,** found by the net: work of a finished drag that no copy holds. See 3.1.

## 1. The state

### 1.1 The facts

| Fact | Today | Tomorrow |
| --- | --- | --- |
| The work on screen | `project` / `comp`, `gestureStart` | the same |
| What it was made on | `serverRev` + `serverMark`, and `saved` when it happens to be that document | `place.madeOn`, stored |
| The lab's last known document, or none | `saved`, or `conflict.remote` when there is a band and it is newer | **derived**: `known(place)` |
| Whether the designer has to choose, and between what | `conflict` | `place.newer.choice`, stored; the other side is always `known(place)` |
| Whether a save is out, and what it carries | `saving`, and `s` captured inside `saveNow` | `out`, stored |
| Whether there is work not saved | `dirty` | `dirty`, stored. See below |
| Why the last save did not go in | `saveError`, `unsaved` / `error` | the same, written only where a save ends |

### 1.2 `given.ts`, the border with the lab **[changed]**

```ts
class LabDocument<T> {
  readonly #lab = true
  private constructor(readonly doc: T, readonly rev: number, readonly mark: string | null) {}
  static of<T>(doc: T, rev: number, mark: string | null) { return new LabDocument(doc, rev, mark) }
  static is(x: unknown) { return typeof x === 'object' && x !== null && #lab in x }
}
export type Given<T> = LabDocument<T>        // the type goes out, the class does not
export const isGiven = (x: unknown) => LabDocument.is(x)
```

`rev` is apart from `doc.rev`, because undo compares by object: `seenAs(by, body, same)` returns the same number and mark with the object that is on screen, **only if `same(by.doc, body)`**.

What is exported asks the lab: `readTypeface`, `sendTypeface`, `acceptTypeface`, `typefaceIn(error)` for a 409 that carries the document, and the same four for pieces. They call `api.…` when they run, so the tests that replace `api.lettering.get` keep working. `sanitize` moves here and `persistence.ts` exports it again.

**The document and its `still` come together [new].** `readTypeface(id)` takes the place **before** it asks, and returns `{ by, still }`. `land(by, here(), …)` written after the wait compiled and always said yes: that was M4 again.

**What stops each forgery** (*run*: `tsc` with the app's settings, and a test):

| Written | `tsc` | Run time |
| --- | --- | --- |
| `{ ...by, doc }` | **refused** | refused |
| `{ doc, rev, mark }` by hand | **refused** | refused |
| `setState({ ...old })`, `setState(old)`, the same in a variable, `setState((s) => ({ ...s }))` | **refused** | refused |
| `setState({ dirty: false })` | **refused** | refused |
| `Object.assign({}, by, { doc })` | passes | **only here** |
| `structuredClone(by)` | passes | **only here** |
| a value typed `any` | passes | **only here** |
| `JSON.parse(…)` | passes | **only here** |
| `setState(x)` with `x: any` | passes | **only here** |

So there are two run-time checks: `decide` begins with `if (!isGiven(by)) throw`, and the public `setState` throws when its argument has `place`, `out` or `dirty: false`. A copy with the class's prototype is refused too (*run*).

```ts
type Shut = { place?: never; out?: never; dirty?: true }
type Partly = Partial<Omit<State, 'place' | 'out' | 'dirty'>> & Shut
type Open = Omit<StoreApi<State>, 'setState'> & { setState: (p: Partly | ((s: State) => Partly)) => void }
```

The full writer, `inside`, goes only to the two landing files.

### 1.3 `place.ts`: pure, no store, no texts

```ts
/** What the work here was made on. */
export type MadeOn<T> =
  | { readonly is: 'given'; readonly by: Given<T> }                       // a document the lab gave this window
  | { readonly is: 'named'; readonly rev: number; readonly mark: string } // a copy of this browser says which, and we do not have it
  | { readonly is: 'unsaid'; readonly rev: number }                       // a copy that does not say: the lab asks its history
  | { readonly is: 'new' }                                                // on nothing: the lab has never had it
export type Choice = { readonly reason: 'remote' | '409'; readonly author?: string }
/** The lab's latest, only while it is not what the work was made on. `choice`: the designer has to say which one stays. */
export type Newer<T> = { readonly remote: Given<T>; readonly choice: Choice | null }
export type Place<T> = { readonly madeOn: MadeOn<T>; readonly newer: Newer<T> | null }
/** A save on its way: of which document, what it carries, what that was made on, and how far it is. */
export type Out<T> = { readonly id: string; readonly sent: T; readonly from: MadeOn<T>; readonly step: 'sent' | 'deciding' }
```

Each store holds `place` and `out` in the place of `saved`, `serverRev`, `serverMark`, `conflict` and `saving`. Readers: `known`, `revOf`, `basisOf` (a mark, null or undefined, as `Basis` today), `pending` (the band, or null), `sameBasis` (number and mark, never the object).

**What each fault meets [changed].** "It does not compile" is true of four only:

| Closed by | Faults |
| --- | --- |
| the types | M2, M5, M7, S12 |
| `decide`, at run time | S10 and S11 (`'held'`), the write half of S14, a late answer (`'stale'`) |
| a rule of the caller | S7, S8, S9, S13, S15, the other half of S14, M3 |
| nothing here | M1 (one boot at a time) and M6 (the digest of the copy) stay as they are |

**`madeOn` keeps the document,** not only its number. With a band up, the lab may go back to the document the work was made on under another number: the band goes and the work is saved (*run* at `53cd940`). That needs the older document while the band offers the newer. Test A3 is written before anything moves.

### 1.4 `dirty` **[changed]**

Stored, not derived: deriving it changes what undo leaves in a typeface, which the designer sees. But it is closed.

> **The invariant.** With no unsaved work and no drag in hand, the screen is the document of `madeOn`, or, while no lab has been read, this browser's copy of it.

**Who keeps it:** `decide`. Every `false` comes out of it or out of a door in the two landing files. The public `setState` takes only `dirty?: true`. The store's own actions (`edit`, `endGesture`, `undo`, `redo`) keep their writes; a piece's undo may clear it, only by comparing with `known`. The program checks the invariant after every step from L0h-3 on.

`inHandOf(s) = s.dirty || !!s.gestureStart` is the one name for "there is work in hand".

### 1.5 "A save is out" **[new]**

A save of *this* document is out from `send()` until its outcome has been decided. `out.id === the id on screen` is part of the question: a save of A does not stop B.

| | Today | `out` |
| --- | --- | --- |
| sent, not answered | `saving` true, `inflight` set | `step: 'sent'` |
| answered 409, being read and decided | `saving` **false**, `inflight` still set | `step: 'deciding'` |
| over | both off | `null` |

`saving`, for the status bar, is `step === 'sent'`: what it shows does not change. `inflight` stays as the promise callers wait for, and is made and cleared next to `out`. `out` ends in a `finally`: a throw in between must not stop every later document.

What each door answers while a save of this document is out:

| Door | `sent` | `deciding` |
| --- | --- | --- |
| `opened` the same id, `took`, `same`, `base` | `'busy'`, nothing written | decided as usual: this is how a 409 is settled |
| `opened` another id | as usual | as usual |
| `offered`, `heard` | lands: neither touches the work | lands |
| `mine` | lands, as now; the next save carries the new basis | lands |
| `back()` | lands, **and stays unsaved** | the same |
| `wentIn`, `notSent` | end it | — |

`'busy'` is never an answer to a click. `takeTheirs`, `look` and `resume` wait for `inflight` first; if they still get it, they wait and ask again, three times, as `look` does today.

## 2. One decision, two adapters **[changed]**

### 2.1 `decide(here, by, still, how)`, in `place.ts`

```ts
export type Here<T> = { id: string; work: T; dirty: boolean; drag: boolean; place: Place<T>; out: Out<T> | null }
export type Landing<T> =
  | { as: 'opened'; id: string; leaving?: T }  // `leaving`: the work just kept, by object
  | { as: 'took'; instead?: T }                // in the place of what is here. `instead`: what the designer agreed to replace, by object
  | { as: 'same' }                             // the work here is already this one
  | { as: 'base' }                             // what the work was made on, under this number and mark
  | { as: 'mine' }                             // the designer keeps theirs over this one
  | { as: 'heard' }                            // the lab has this; nothing to ask
  | { as: 'offered'; choice: Choice }          // the band
  | { as: 'wentIn'; out: Out<T> }              // the answer to a save
export type Ruling<T> = { say: 'stale' | 'held' | 'busy' } | { say: 'landed'; place: Place<T>; dirty: boolean; out: Out<T> | null }
```

`land.ts` and `land-piece.ts` are thin: read the store into `Here`, call `decide`, and if it landed write **once** `place`, `dirty`, `out`, the work, and the undo step in the way of its kind. They return `say`. They decide nothing.

| Stays different, and where | Typeface | Piece |
| --- | --- | --- |
| What was here, when the lab has an unrelated one | snapshot first (caller) | one undo step (adapter) |
| "The lab only went on from here" | asked (caller) | not asked |
| An event with work in hand | the band (caller) | nothing (caller) |
| A taken name | cannot happen | a free one (caller) |

**The table both kinds are tested with** (*run* on a trial of `decide`, `still` true):

| | clean | unsaved | drag | save out | deciding | save of another out |
| --- | --- | --- | --- | --- | --- | --- |
| `opened` same id | landed | held | held | busy | held | landed |
| `opened` other id | landed | held | held | held | held | landed |
| `opened` other, `leaving` | landed | landed | held | landed | landed | landed |
| `took` | landed | held | held | busy | held | landed |
| `took`, `instead` | landed | landed | held | busy | landed | landed |
| `same` | landed | landed | landed | busy | landed | landed |
| `base` | landed | landed, unsaved | landed | busy | landed, unsaved | landed |
| `mine` | landed, unsaved | the same | the same | the same | the same | the same |
| `offered` | landed | landed, unsaved | landed | landed, unsaved | landed, unsaved | landed |
| `back()` | landed | landed | landed | landed, unsaved | landed, unsaved | landed |

With `still` false every row but `wentIn` is `'stale'`. `wentIn` is true wherever we are: another document on screen, only `out` ends; the basis moved, the lab's document becomes `newer`; the work moved on, it stays unsaved (*run*).

`same` with a drag in hand must not be asked by the caller, as `compare` already takes care.

### 2.2 `opened`, corrected **[changed]**

As first written it refused B after a refused save of A (`'held'`), and after a save of A that went in (`'stale'`). Two changes:

1. For another id, `still` is **the turn** (`turn === opening`), not the place. For the same id it is the turn and the place, as today.
2. `leaving: project`: the work `settle` has just kept. It counts only while it is still that object, and never with a drag in hand.

| Who asks | State when the document arrives | Answer | The caller then |
| --- | --- | --- | --- |
| open B, A clean | clean | landed | — |
| open B, A's save went in | clean, new number of A | landed | — |
| open B, A's save refused, snapshot kept | unsaved, `leaving` is it | landed | — |
| the same, and one more edit during the snapshot (S14) | unsaved, another object | held | settles again, and asks again |
| open B, a drag began meanwhile (S11) | drag | held | `letGo()`, settles, asks again |
| open B, then C before B arrives | the turn is C's | stale | nothing: C opens |
| reconnection reads A again, nothing changed | clean | landed | — |
| the same, A saved or replaced meanwhile | the place moved | stale | opens it again |
| the same, a save of A out | sent | busy | waits for it, asks again |
| A is in the bin | `leave()` came first, so clean | landed | — |
| start-up, on the empty placeholder | clean | landed | — |
| a piece, after `leavePiece` | clean | landed | — |
| a piece left read-only, with its copy | unsaved, `leaving` is it | landed | — |

"Asks again" is at most three times; then the open is given up with the existing `offerCopy`, as when `settle` answers `'lost'`.

### 2.3 The other doors

They carry no document of the lab: `begin(project)`, `fromCopy(project, rev, mark)`, `leave()`, `send()`, `notSent(out, why, then?)`, and:

- **`back()` [new].** The work of `madeOn.by`, one undo step, `place` untouched, so a band that is up stays up. It exists only while `madeOn` is `given`; otherwise its button is not shown.
- **`putBack(work, rev, mark)` [changed].** «Recuperar» does not lose what the lab has: with the basis equal to the known document, `madeOn` is that `given`; with another basis or none, the known one stays as `newer` **without a choice**, or with the band if there was one.

`notSent(…, then?)` takes a landing and writes both at once: `saveLettering` 392 and 401 are one write today, and the autosave listens in between two.

### 2.4 Every writer today, and what it becomes

`d` marks a line that writes only `dirty`.

| `persistence.ts` | Writes | Becomes |
| --- | --- | --- |
| 49, 57 `adopt` | conflict, saved, number, mark, dirty | `land(opened)` from `readAndOpen`; `begin` from `emptyLab`; `fromCopy` from `goOffline` |
| 77, 79 `recoverSnapshot` | number, mark, conflict, dirty | `putBack` |
| 203, 204, 206 `goOffline` | the record of provenance, mark, dirty | inside `fromCopy`; all three lines go |
| 250 `reconnect` | d | `leave` |
| 262 `resume` | saveError | stays |
| 318 `saveNow` | saving, saveError | `send` |
| 330, 331 | all | `land(wentIn)` |
| 336, 342, 357, 362, 364 | saving, saveError, unsaved | `notSent` |
| 352 | conflict | `land(offered)` |
| 354 | saveError | stays, after `notSent` |
| 392 `backToSaved` | dirty, project | **[changed]** whole: the door `back()`; some letters: `edit` as now |
| 425, 427 `openAnother` | conflict, dirty | `leave`. Needed: if the next typeface cannot be opened, `boot` follows, and with `dirty` set it would go back to the one in the bin |
| 448 `syncProjects` | unsaved | stays |
| 468 `resolveConflict` | conflict, all of `held`, dirty | `land(mine)` |
| 496, 497 `takeTheirs` | all | `land(took)` |
| 520 `compare` | saved | `land(heard)` |
| 522 | all but dirty | `land(base)` |
| 523 | all | `land(same)` |
| 525 | conflict | `land(offered)` |
| 532 | all | `land(took)` |

| Elsewhere | Writes | Becomes |
| --- | --- | --- |
| `store.ts` 254, 262-265, 274, 280 | d | the same |
| `store.ts` `replaceProject` | all | goes. Its only four callers in the product are `persistence.ts` 57, 496, 532 and `actions.ts` 128 |
| `actions.ts` 128 `acceptProposal` | all | `land(took)`; `'held'` or `'stale'`: `look` |

| `lettering.ts` | Writes | Becomes |
| --- | --- | --- |
| 88, 94, 103, 112 | d | the same; `unsaved()` compares with `known` |
| 160 `loadLettering` | all | `leave`, which for a piece also takes it off the table |
| 239 `openComposition` | all | `land(opened)`, or `land(base)` when it was open and is recovered over |
| 259 `replacePiece` | all | `land(took)` |
| 280 `adoptSaved` | number, mark | `land(same)` |
| 319 `createComposition` | all | `begin` |
| 345, 353 `saveRenamed` | saving | `notSent` |
| 365 `saveLettering` | saving | `send` |
| 369, 371 | all | `land(wentIn)` |
| 388, 405, and the last write of its `catch` | saving, error | `notSent` |
| 392 | saving, number, mark | `notSent`, then `land(base)` |
| 401 | saving, conflict, error | `notSent`, then `land(offered)` when it could be read |
| 422, 423 `resolveLetteringConflict` | all | `land(took)` / `land(mine)` |
| 484 `putBack` | number, mark, conflict | `putBack` |
| 540 `recoverLeft`, 582 `openLeft` | all | `fromCopy`, or `begin` under another name |
| 650 `acceptLetteringProposal` | all | `land(took, instead)`, after keeping the copy (section 3, S10 in pieces) |
| 687 `meetRefused` | conflict | `land(offered)` |

### Readers of `saved` that need "none known"

| Reader | With none |
| --- | --- |
| `recover` | nothing is equal to it: the copy is kept and offered |
| `leftBehind` | `saved.id === id` meant "this one is on screen": use `project.id`, and `project` as what was here (with work in hand it has already returned) |
| `compare` | the same-as-`madeOn` rule asks for `madeOn.is === 'given'`; otherwise it does not apply |
| `explain` | the sentence it already ends with, with no letters: «El laboratorio no aceptó los últimos cambios.» |
| `backToSaved` and its button in `Chrome.tsx` | the button is not shown |
| `putBack` | nothing to offer: the lab is met when it comes |

`explain` with no lab document returns **no letters**, so «Deshacer solo…» is not shown.

### 2.5 The test that reads the sources **[changed]**

It takes the place of the three lists in `ghost.test.ts`. L0h-3 only *removes* rows of typefaces from the old test; L0h-4 removes what is left.

**Three rules.** (1) Only `land.ts` and `land-piece.ts` import `inside` or `decide`. (2) `as Given`, `as unknown as`, `as Still`, `as never` or `as any` next to `place:`, `out:` or an argument of a landing appear nowhere outside `given.ts`, `mark.ts` and `*.fixture.ts`. (3) `api.getProject`, `api.putProject`, `api.accept` and the same of `api.lettering` are called only in `given.ts`, plus `fetchProject`, `syncProjects` and `findLeft`, each with its reason.

**And the list of callers,** one row for each: file, function, door, kind.

```
persistence.ts readAndOpen      land opened      persistence.ts saveNow       send, wentIn, notSent, offered
persistence.ts takeTheirs       land took        persistence.ts resolveConflict  mine
persistence.ts compare          land heard, base, same, offered, took
persistence.ts recoverSnapshot  putBack          persistence.ts goOffline     fromCopy
persistence.ts emptyLab         begin            persistence.ts backToSaved   back
persistence.ts openAnother, reconnect  leave     actions.ts acceptProposal    land took
```

Pieces add theirs in L0h-4. The list is found by the names of the calls, so a new caller fails until a person adds its row. That is what the old list did.

**Seen failing** with each forbidden thing once, **and with the breaker's three mutants**: a new function that lands a document; a new one that calls `notSent`; a new one that lands `offered`. The three pass the rules and must fail the list. *Not run: there is no `land` yet.*

## 3. The faults

### 3.1 In L0h-2, on today's code **[changed]**

All of these were tried together as one patch (`l0h2-fixes.trial.patch`, 111 lines with its context). *Run*: every list below fails without it and passes with it; 40,000 random runs (20,000 of each mix) go from 2,511 findings of rule 2 to **none**, and rules 1, 3 and 4 have none; what is left is S12, 4 times. The ten touched test files plus the net: 399 pass, 0 fail.

| | The rule | Where | After L0h-3 |
| --- | --- | --- | --- |
| **S7** «Usar la del servidor» during a save | `resolveConflict('theirs')` waits for `inflight`, then takes what is offered *then*. While it waits the button is disabled: with a failing lab it can be 8 s and more | `resolveConflict`, the band | stays |
| **S8** a refused save writes older work over a newer copy | the copy is written from the state at that moment, not from what was sent, unless its typeface has left the screen | `saveNow` 357 | stays; number and mark come from `place` |
| **S9** «Recuperar» over unsaved work | what is not saved becomes a snapshot first, if none in the list has the same work | `recoverSnapshot` | stays |
| **S10** an edit or a drag while an accept is answered | not covered: `look` meets the two and raises the band | `acceptProposal` | **the `if` is thrown away** (`'held'` says it); the call to `look` stays |
| **S11** a drag in hand when a reconnection opens | `readAndOpen` settles with a drag too, not only with `dirty` | `readAndOpen` | **the condition is thrown away** (`'held'`) |
| **S13** «Volver a lo último guardado» during a save | see below | `backToSaved` | **`!!inflight` is thrown away** (`back()` says it) |
| **S14** an edit during the snapshot of an open | `settle` looks again after the snapshot, and writes another if the work changed | `settle` | stays; `leaving` is the last line behind it |
| **S15 [new]** a finished drag has no copy | a drag that ends sets the 400 ms copy, as an edit does | `startPersistence` | stays |

The three thrown away are one condition each. That is their smallest form, and none is built to be kept.

**S10, two details.** `look` answers «gone» while `expect.accepting` is on, so the accept ends it first. Raising the band directly from `actions.ts` also worked, but it added a row to the expectation of the old source test; through `look` **no expectation changes** (*run*).

**S13: I would overturn «`backToSaved` waits».** Both ways were run with the same list: a save is refused, the designer edits, a second save goes out, and they press the button.

| | At the end |
| --- | --- |
| it waits for the save | screen and lab have **the edit** they asked to leave. The click did nothing they can see, and with a failing lab it does nothing for 8 s or more |
| it is one more edit on top: `dirty` stays true while a save is out | at once the screen has the last saved; the save goes in as rev 6, and the last saved goes after it as rev 7. The edit is in undo and in the history |

Both keep the rules. Only the second does what the button says, and it is the smaller change. The pending copy is kept until that second save. If the ruling stands, the wait is two lines in the same place and nothing else in this design changes, but for the row `back()`.

**S14.** By a button it needs a refused save and two edits, one in each of two disk waits of a few milliseconds; with one edit, only when the page opens a typeface by itself. The loop is bounded by the designer's hand: it repeats only if the work changed.

**S15.** Steps: the lab is down, a drag is held still 400 ms or more, it ends, and the machine or the browser dies. The timer of the copy ran in mid-drag, when nothing was yet unsaved; ending the drag changes `dirty` but not the work, so no other copy is set. *Run*: 5 s later there is still no copy under `open/`, and after a restart and a reconnection the work is nowhere. Closing the window properly is safe, and with the lab up the autosave covers it within 900 ms. `main` has the same condition (*read*).

**Beside the lists,** a named test in `safety.test.ts` or `ghost.test.ts` for what the rules cannot see: S9, the entry and its existing sentence when the browser refuses it; S10, the band's text and that nothing was sent; S7, the disabled button and a second click; C7, with a band up «Aceptar» sends nothing (passes today, and fails without its guard).

### 3.2 In L0h-3

**S12.** A landed document builds a new `place`, and a new one has no `newer`. Test C6, both halves: the band goes; **and an edit made then is saved** (today it is not: the band stops it).

**Line 525 [changed].** The lab has the same work as the band under a new number. Today the band keeps the old number and mark; «Mantener la mía» is refused once and the second try goes in by itself. No band comes back, so I withdraw that claim. **Right:** the band keeps its question and takes the new number and mark, and one click is one save. `decide(offered)` always writes the document it was given (*run*: 6 becomes 7). The number in the band's sentence follows it. Closed in L0h-3 with a test that counts the requests: one, not two.

**After an accept that lands `'stale'`,** `look` runs, since its event was ignored while the accept was out.

### 3.3 S10 in pieces: the owner's **[changed]**

*Run* at `53cd940`: an edit or a drag made while the accept is answered is covered, shown as saved, and only undo has it. Against changing it: an existing test wants a drag to be its own undo step under the accept, and the screen says «Al aceptar se reemplaza la pieza entera, también lo que cambiaste después de esta propuesta.»

**Until answered (in L0h-4, a commit of its own).** The accept covers it as today, but first this browser keeps it: `keepPiece` with a window name of its own, written and looked at again until the work stops changing. No text and no band. Tried (`l0h4-piece-copy.trial.patch`, 2 files). *Run*: the screen has the proposal, nothing is offered at that moment, the copy is there, `ghost`, `safety` and `lettering` pass 325 of 325 with no expectation changed. One consequence to know: **the next time the project's pieces are loaded, the existing offer of unsaved pieces shows it**, because that is what reads those records.

| The owner says | Then |
| --- | --- |
| leave it | nothing more. The commit stays |
| close it as in typefaces | one commit: the caller stops passing `instead`, `decide` answers `'held'`, and the caller lands `offered` with the existing sentence. The copy commit is reverted. The expectation of «a gesture in course when the accept is answered…» changes, and the sentence of the screen with it, through its row |

Nothing in L0h-1, 2 or 3 depends on the answer.

## 4. The net **[changed]**

A trial exists and works with **no change to any line of the product** (`L0h-1-any-order.trial.txt`, about 270 lines, part of them for exploring). The constant `GRACE` of the first revision is not needed.

**Steady by construction.** The file replaces the clock: `setTimeout`, `clearTimeout`, `setInterval`, `clearInterval`, `Date`, `performance.now`, `AbortSignal.timeout`. Time passes only when a step says so. Between two timers it lets every promise that can go on do so (two turns of `setImmediate`, the real one). The persistence is really started, so the 400 ms, the 900 ms, the 8 s and the 5 s of the history are the product's own. No wall clock, no sleep, no order given by the machine. *Run*: 60,000 random lists, each played twice in a row: none differed in the trace (20,000 at `53cd940`, 40,000 with the fixes). Getting there took one thing the builder must keep: the modules hold state between plays. `owed`, the copy of «a» a full browser still owes, is written only when «a» itself is copied, so the end of every play opens «a» and lets it be written. Without that, 2 in 2,000 differed.

**The steps are words,** so a list of words is a test: `edit drag drop dropback save undo`, `accept mine theirs tosaved`, `recover N`, `open X`, `plain X` (the page opens it by itself), `agent`, `swap lower|same|higher[-alone]`, `event reconnect down up refuse allow full room`, `twin [bare]` (what a gone window left), `close` (the browser says it is closing), `crash` (nothing says it), `wait N`. Answers wait at gates: `late X` reaches the lab late, `slow X` is answered late, `next X` lets one go, `let X` lets it go and stops holding.

**The rules**

| | | Asserted in random runs from |
| --- | --- | --- |
| 1 | the lab is never written over by work made on another document | L0h-1 |
| 3 | a band never offers what the lab never had | L0h-1 |
| 4 | clean means equal to the lab; unsaved work has a visible reason | L0h-1 |
| 2 | unsaved work is somewhere that outlives the window. Undo does not | L0h-2 |
| 5 | a band never offers what is already here | L0h-3 |
| 6 | the invariant of 1.4 | L0h-3 |

At `53cd940` the random runs find nothing of 1, 3 and 4 in 40,000 (*run*), so they can be asserted from the first day. S7 and S13 do break rule 4, but chance did not reach them: the lists do.

**The lists, replayed always**

| | Steps | At `53cd940` |
| --- | --- | --- |
| clean | `edit, wait 1000, agent, event, edit, drag, drop, wait 1000, close` | nothing |
| M5 | `twin, agent, close, recover 0` | nothing |
| M7 | `agent, edit, close, edit, down, close, recover 0` | 2 (it is S9) |
| S7 | `twin, agent, close, edit, late put, save, recover 0, theirs, let put` | 4 |
| S8 | `edit, late put, refuse, save, edit, wait 1000, let put, crash` | 2 |
| S9 | `twin, refuse, close, edit, recover 0, wait 1000, close` | 2 |
| S10 | `slow post, accept, edit, let post, close`; and with `drag` | 2, 2 |
| S11 | `slow get, plain a, drag, let get` | 2 |
| S12 | `drag, agent, event, dropback, event` | 5 |
| S13 | `refuse, edit, save, allow, edit, late put, save, tosaved, let put, wait 100` | 4 |
| S14 | `refuse, edit, save, slow disk, open b, edit, next disk, edit, let disk` | 2 |
| S14, by itself | `refuse, edit, save, slow disk, plain b, edit, let disk` | 2 |
| S15 | `drag, wait 400, drop, crash` | 2 |

S8 ends in `crash` and not `close`: a proper close writes the copy again and hides it.

**Two mixes.** `USUAL` has every step; `AWAY` has the lab often down and windows closing, and is the one that finds M7. **Ordinary suite:** the lists twice, and 1,000 runs of each mix: **10.4 s** in all here (*run*). **On request:** `RUNS=20000 bun test apps/web/src/lib/any-order.test.ts`, about 2.5 minutes for both mixes. That run is part of accepting L0h-2, 3 and 4, and any later change to `land*.ts`, `place.ts` or `persistence.ts`.

**What it does not see:** pieces, until L0h-4; two real windows (one state per process); a browser that evicts or corrupts records; deleted typefaces; saves that do not say their mark (rule 1 leaves them out: L0g); the real server; anything in how it looks. Work that a full browser refused, and the page said so, is not counted as lost.

## 5. Four pull requests **[changed]**

| | | Class |
| --- | --- | --- |
| **L0h-1** | the net and the test helper | internal |
| **L0h-2** | S7 to S11, S13, S14, S15 on today's code | **visible** |
| **L0h-3** | typefaces on the new state; S12 and line 525 | **visible** |
| **L0h-4** | pieces on the new state; the copy of 3.3 | internal, unless the owner closes S10 there |

Structure is apart from behaviour, no fault is rebuilt on purpose, and the riskiest change (3) runs with every rule of the net on. Each is green by itself, stacked on the one before, and reverted from last to first.

### L0h-1, in full

**Files.** New: `any-order.test.ts`, `any-order.fixture.ts` (the clock, the lab, the gates, the steps, the rules), `state.fixture.ts` (`seed`, `flat`) and `state.fixture.test.ts`. Changed: the set-up lines of `ghost`, `safety`, `lettering`, `persistence`, `snapshot-name`, `criadero`, `limits` and `drawing` `.test.ts`. **No product file.**

**Commit 1. The clock, the lab and the lists.** From the trial, without its parts for exploring (`SHRINK` stays: it gives the shortest list that still breaks a rule). A list says what it is known to show:

```ts
const LISTS: Record<string, { steps: string[]; shows: Rule[] }> = {
  M5: { steps: ['twin', 'agent', 'close', 'recover 0'], shows: [] },
  S7: { steps: ['twin', 'agent', 'close', 'edit', 'late put', 'save', 'recover 0', 'theirs', 'let put'], shows: [4] }, // L0h-2
```

The test asks for **exactly** those rules. So the faults of today are written down and the suite is green, a fix that works makes its list fail until `shows` is emptied, and a list that stops catching is seen. Each list is played twice and the two traces must be the same.

**Commit 2. Chance.** The two mixes, seeds 1 to 1,000 of each, with rules 1, 3 and 4 asserted. The first 100 of each are played twice for the trace. A failure says the seed, the list, its shortest form, and the command to repeat it.

**Commit 3. `seed` and `flat`, doing nothing.** `seed(store, { …the same names… })` is `setState`; `flat(state)` returns what it is given; in each file `const st = () => S.getState()` becomes `flat(S.getState())`. The whole change to the tests is seen to do nothing, on the old code.

**Commit 4. `seed` throws on what the new types cannot say.** Still over the old store. It compares what was asked with what `place`, `out` and `dirty` could give back, and throws with the field and both values. The set-ups that throw are rewritten by hand in this commit, by the table below, and listed in the PR. Written once, in one `setState`.

**The set-ups, by kind.** The breaker counted 50 places of 62 that set old fields. I recorded all direct writes of the tests, those that inherit a state too: 186 places, of which 56 leave the store in a state the types cannot say, 26 of them writing a field themselves. The kinds overlap.

| Kind | Breaker | Is it the test or the type | What the set-up says instead |
| --- | --- | --- | --- |
| a number that is not that of `saved` | 32 | the test. Nearly all come from one line, `lettering.test.ts:35`: a piece on the table at number 3, with `saved` left from the test before | the piece **was opened** at 3: `saved: piece` as well |
| not unsaved, and the screen is another object than `saved` | 16 | the test: no path leaves a clean screen the lab did not give | it was opened: `saved` is what is on screen. In `drawing:12`, `limits:14` and `snapshot-name:39` there is no lab: `begin` |
| null mark with work in hand | 14 | neither: an older lab sends no marks. `given` with `mark: null` says it, and sends the same | as it is |
| a band that offers another document than `saved` | 13 | neither: it is what a band is. `newer` is one and `madeOn` the other | as it is |
| a band without a mark | 11 | neither, as above | as it is |
| a mark that is not that of `saved` | 6 | the test in two (`ghost:537`, `ghost:881` change the mark alone, to mean "another took its place"); in the rest the mark is simply the one the lab gave | `named`, with the known document as `newer` with no choice |
| a number, a null mark and no `saved` | 5 | the test: `safety:1372` means a copy that does not say what it was made on | `serverMark: undefined`, which is what `recoverLeft` writes for such a copy |
| `saving` with nothing sent | 5 | the test: a save began (`criadero:91`), or was left on by the test before | `seed` makes the `Out` from what is on screen |

**So the types are not too narrow for any of them, and no expectation changes.** *Run*: with 33 places corrected to "it was opened" and one to "it does not say", by a hook in the two stores, no inexpressible state is left in the nine files and all their tests pass but one, the source test, which reads the sources and so meets the hook's own lines. What was not run is `seed` by hand, line by line. `null` and `undefined` marks are not the same to `compare`, so `safety:1372` is the one to look at in review: another branch runs, with the same result. **If any test needs its expectation changed, the builder stops and names it.**

**Seen catching, with no old code in the branch.** Two ways, both in the PR as output:

1. On the old commits. `git worktree add --detach <somewhere> c99298a`, the same for `e21c930`, `bun install`, copy the two `any-order` files in, run, remove. Nothing is committed there.

| *Run* | list M5 | list M7 | 1,000 of `AWAY` | 1,000 of `USUAL` |
| --- | --- | --- | --- | --- |
| `c99298a` | **rule 1** | rule 3 | rule 1 ×19, rule 3 ×5 | rule 1 ×8 |
| `e21c930` | nothing | **rule 3** | rule 3 ×5 | neither 1 nor 3 |
| `53cd940` | nothing | no 1 or 3 | no 1, 3 or 4 | no 1, 3 or 4 |

2. On the branch, by hand and undone: take `markOf(s.saved) === (s.serverMark ?? null) &&` out of `compare`, and M5 gives rule 1; put `s.saved` for `(fromLab(s.saved) ? s.saved : null)` in `recoverSnapshot`, and M7 gives rule 3 (*run*, both). A reviewer can repeat this in a minute.

**The helper is shown harmless:** the whole suite before commit 3 and after commit 4, the same number and names of tests, and `git diff` of the test files with no changed line holding `expect(`.

**Time added:** about 10.4 s of one file, which runs beside others. **Risk:** the clock is of the whole process. The file puts everything back in `afterAll`; *run* first in one process with ten other files, all pass. Before merging: 20 runs in a row, and three in CI on Windows, where it has not been tried. If the product began to wait for something the clock does not hold, the two traces would differ and the test would say so.

**The PR says it does not cover** the list at the end of section 4; that rules 2 and 5 are not yet asserted by chance, and why; and that S7 to S15 are still there, each with its list.

### L0h-2. The faults

**Files.** `persistence.ts`, `actions.ts`, the band in `Chrome.tsx` (the disabled button), the tests. **Commits:** one for each of S7, S8, S9, S10, S11, S13, S14, S15, in that order. Each begins with its list in `any-order.test.ts` changed to `shows: []`, seen failing, and its named test if it has one. M7's `shows` should empty with S9 (the fixes were run together, not one by one). The last commit asserts rule 2 in the random runs and runs the 40,000.

S9 uses one helper for the sentence «La instantánea dura lo que esta ventana…», in `persistence.ts`; the one in `store.ts` stays, so no row of the table comes or goes. **Risk.** S9 fills the 20 snapshots a little faster. S10 shows a band where there was none.

### L0h-3. Typefaces

**Files.** New: `given.ts`, `place.ts`, `land.ts`, `place.test.ts` (the table of 2.1), `land.test.ts`. Changed: `persistence.ts`, `store.ts`, `actions.ts`, `mark.ts`, `Chrome.tsx`, `Release.tsx`, `preview.ts`, `criadero-fuente.ts`, `state.fixture.ts`, the source test.

**Commits.** (1) `given.ts`, `place.ts` and their table, used by nobody. (2) `land.ts` and the doors; the store holds `place` and `out`; `seed` and `flat` over them. (3 to n) One caller at a time, in the order of 2.4. Then the throwing lines of section 6, the removals, and last the source test with its list. The suite and the net are green at each.

**First failing:** A1 (a start with no lab: `known` is null and the work says what it was made on), A2 (the source test and the three mutants), C6 with both halves, the one request of line 525. **Passing before and after:** A3, C7, every list. Rules 5 and 6 are asserted at the end.

`flat` gives back: `saved`, the document of `newer` when it has no choice, else that of `madeOn` if given, else null; `conflict`, `newer` with its choice; `saving`, `out?.step === 'sent'`. After (2), `seed` throws if `flat` does not return what was asked.

**Risk.** The largest of the four. A second write where there was one, seen by a listener in between. A selector that builds an object on each call makes a component draw for ever: `pending(s.place)` returns a stored one. `land` is synchronous and nothing gains an `await`.

### L0h-4. Pieces

The net learns pieces first, on the old code: edit, drag, save, agent, another file, recover, undo, both buttons, accept, another piece, a taken name. Then `land-piece.ts` and the callers of `lettering.ts`, `LetteringInspector.tsx`, `modes/Lettering.tsx`, `Encargos.tsx`, `criadero-lettering.ts`, `Chrome.tsx`. Then the copy of 3.3. The flat fields and the old source lists end here.

**Risk.** What a save sends when it knows no mark is not the same: a piece sends `null` for "there was none" and leaves it out otherwise; a typeface leaves out both. `basisOf` gives the three values and each kind keeps its own line that sends. Anything new the net finds in pieces is reported before it is fixed.

### Saved work, in all four

| Records in this browser | Written by | Read by L0h |
| --- | --- | --- |
| `open/…`, `pieza/…` with no `mark` | `main` | `unsaid`: sent saying nothing, as `53cd940` does |
| the same with `mark` | `53cd940` | `named` |
| `local/…` with no `mark/…` | `main` | `unsaid` |
| `mark/…` as `{ of, mark }` | `53cd940` | `named` if the digest agrees, else `unsaid` |
| `snap/…` with or without `basis` | both | with: `named` or `unsaid`. Without: over the lab's document, as now |

No key, no shape and no version of the database changes, and `place`, `out` and `Given` are never written to disk or sent. So nothing is converted, a page of before and one of after can be open together, and **the way back is to revert**: the older page reads all that the newer one wrote. `scripts/identity.ts` does not touch any of this; it is run all the same.

### Tasks by model

| | Strongest | Middle | Small, in its own worktree after `bun install` |
| --- | --- | --- | --- |
| L0h-1 | commits 1 and 2; the two old commits | 3 and 4, from the table of kinds | standard checks; 20 runs in a row |
| L0h-2 | S7, S10, S13, S14; review | S8, S9, S11, S15, named tests | standard checks; 40,000 runs |
| L0h-3 | `place.ts`, `land.ts`, `compare`, `saveNow`, section 6 | components, readers, `place.test.ts` from the table | the same |
| L0h-4 | pieces in the net; `saveLettering`, `openComposition`, accept | other callers, components | the same; the sequences in Chromium |

Each is reviewed by the strongest model, by one that did not build it.

**Standard checks.** `bun run test` on the touched files, then the whole suite once per PR; `bun run typecheck` **and** `bunx tsc --noEmit` in `apps/web`, which the first does not cover; `extract.ts --strict` after `git add` of the new files, `reconcile.ts --check`, `check.ts`; `scripts/identity.ts` equal to `main`. The mutations of L0f that are about these files, again on L0h-2 and L0h-3: each must still be caught, or be impossible to write.

## 6. What goes away, in L0h-3

| Goes | Because | Shown unreachable by |
| --- | --- | --- |
| `browserOwn`, `ofThisBrowser`, `fromLab` in `mark.ts` | a browser's copy is not a `Given` | the compiler, and A1 |
| `lab ? … : null` built from `fromLab(s.saved)` in `recoverSnapshot` | `known` | the same |
| `if (!markOf(saved)) serverMark: undefined` in `goOffline` | `fromCopy` says `unsaid` | "with no server at start…" and the older-page tests |
| `markOf(s.saved) === (s.serverMark ?? null)` in `compare` (M5) | `madeOn` carries its own document | step below, and the tests of M5 |
| `held()` and `replaceProject` | `land` | the source test |
| `conflict: null` in `adopt`, `takeTheirs` | a new `place` has no band | step below |
| The three lists of writers | the stricter test | |

**How the builder shows it, before removing a guard.** One commit puts, where the guard was, a line that throws if the guard would have decided anything. Then the touched test files and the 40,000 runs of the net pass. Nothing thrown: the next commit removes it. The list of what was run goes in the PR. A throw means the claim in this table is wrong and the guard stays, with a test.

**Stays,** and must not be taken for leftovers: `owed` (S1), the digest of the copy (M6), one boot at a time (M1), `opening`/`underWay`, `threeTries`, `here()`/`asking`, the band guard in accept (C7), `expect`. They are about order in time or about the disk, not about which document this is. `expect.accepting` stays outside the state on purpose: it is a lock between two functions, and says nothing of a document.

## 7. What the designer sees **[changed]**

| | Difference | Text | PR |
| --- | --- | --- | --- |
| S7 | the screen ends with what the lab has; the button is disabled while it waits | none | 2 |
| S8, S15 | none until the window dies; then what is offered is the latest | none | 2 |
| S9 | one more snapshot, «Sin guardar, 14:32» | existing | 2 |
| S10 | the band, in place of the edit disappearing | existing: «El servidor tiene una versión más nueva (rev 7) que no incluye tus últimos cambios.» | 2 |
| S11, S14 | the work is kept: saved, or in a snapshot | existing | 2 |
| S13 | «Guardado» no longer stands over a document that is not the lab's; one more save goes out | none | 2 |
| S12 | the stale band goes, and what is edited then is saved | none | 3 |
| Line 525 | the band's number follows the lab's | the same sentence | 3 |
| No lab document known, and a save refused | «Volver a lo último guardado» is not offered: it would bring back this browser's own copy and call it saved | none | 3 |
| Pieces, S10 | an offer the next time pieces are loaded | existing | 4 |

**No new text,** so no new row and nothing to translate.

**Texts must not change by accident either.** The key of a row is its file and a hash that includes the names inside `${…}`. So: sentences and undo labels stay in the files they are in, and are passed to `land`; `conflictText` keeps its parameters and its `remote.rev`; the undo label of «Usar la del servidor» keeps a local `remote` (`conflict` for a piece); `modes/Lettering.tsx` keeps a local `conflict` with `.rev` and `.name`. A selector must return a stored object, never a new one: `pending(s.place)` does, and a component builds what else it needs afterwards. One that builds an object on each call makes the component draw for ever.

## 8. Not in this item

| What | Where it goes |
| --- | --- |
| What to do with work that does not say what it was made on | L0g, the owner's decision. Here it only gets a name, `unsaid`, and one place to change |
| A function that says why a proposal cannot be accepted. Today a band or unsaved work stops Accept without a word beside the button | its own item: needs a text of the owner |
| A proposal made on another document with the same number, not marked as out of date | its own item: a new field |
| The server | nothing changes |
| `dirty` derived, and the same undo for both kinds | after L0h, if wanted: visible |
| Copies and `owed` as one module | not needed for any of the faults |

## Open questions for the coordinator

1. **S13:** one more edit, or wait? I recommend the first, with the run of 3.1.
2. **S15** is new and I put it in L0h-2: one condition, with its list. Say if it should go elsewhere.
3. **S10 in pieces,** for the owner. I recommend closing it as in typefaces. Nothing waits for it.
4. The kept copy of 3.3 is offered at the next load, by the screen that exists. Is that inside "no text, no band"? If not, it must have a record of its own that nothing offers, and then nobody finds it.

## Where the code contradicts the reviews, the rulings or the first revision

- The first revision said `Given` could not be made by hand: true only of the easy cases. It said the same seeds gave the same trace: luck of the sample. It said the source test was stricter: it was not. It said the band of line 525 comes again: it does not.
- "Out from the program: seeds of M5 and M7" (182, 314, 445): they mean nothing in the new program. The lists replace them.
- The list for M7 also shows S9 on `53cd940`, so "M7 passes" there means *no rule 3*.
- The breaker's 50 of 62 mixes two things: states no path makes, and states that are only written in old names. Null marks and bands are the second.
- S7 and S13 were not reached by chance in 40,000 runs. Without the lists the net would be silent about them.
- `out` must outlive `saving`: during a 409 `saving` is already false while the save is still deciding.

## What I could not determine

- Whether the net is steady on Windows. Nothing in it uses the machine's clock, but it was not run there.
- Whether `seed` rewritten by hand meets something the hook did not.
- Whether a listener depends on two of today's separate writes being separate. The net and the suite would show it.
- Whether the lines of section 6 are truly unreachable: that is why they throw first.
- What the net will find in pieces.

**Run,** in worktrees of my own at `53cd940`, `c99298a` and `e21c930`: the net (lists, both mixes, the mutants); the fixes of 3.1 with ten touched test files; the copy of 3.3 with three; the types against twelve forgeries, with `tsc` and at run time; `decide` against its table; the record of the set-ups and their correction. **Only read:** the writers' tables, saved records, `main` for S15. **Not run:** the whole suite, a browser, Windows, `land.ts` in the product, the new source test.
