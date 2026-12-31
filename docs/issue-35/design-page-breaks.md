# The page that breaks keeps saving

Design only, on `main` `f9d314f`. Paths with no folder are under `apps/web/src/`. *Run* means I tried it; *read* means I only read the code. The prototype is `design-breaks/prototype.patch` beside this file: it proves the shape and is not the code to merge. The bun scenes are in `design-breaks/open.test.tsx`, the Chromium ones in `design-breaks/scenes.cjs`.

**Goal.** When the page fails to draw, the designer is told, and what they did goes on being saved for as long as the tab is open.

**Three pull requests, in this order.**

| | What | Who sees it |
|---|---|---|
| **A** | Saving belongs to the tab. Every stop runs | visible, no new text |
| **B** | A page or a view that breaks says so | visible, new texts |
| **C** | One reconnection at a time; a slow lab is found | visible, no new text |

The guess was right, with one change: A alone closes the case the owner accepted for #87, before there is any notice. B needs A. C needs only A, and must wait for "Messages 3".

---

## 1. The defects on `main`

1. **Saving ends with React's tree.** `App.tsx:111-116` starts persistence, preview, the piece's autosave and the judge in an effect, and stops them when `App` goes. `main.tsx` has no boundary, so any error while drawing takes `App` away. The window stays blank.
2. **It is easy to reach.** *Run*, built page, Chromium:
   - a page translator puts each text in its own element, and the next edit breaks the page;
   - the export view is a file of its own (`App.tsx:32`). If it cannot be fetched, pressing its button blanks the whole page.
3. **The case the owner accepted for #87 is real.** *Run*, that exact scene: the lab goes, an edit is made, the page breaks, 12 s pass, the lab comes back. The lab never gets the edit; on reload it is offered with «Recuperar». If the lab is back sooner it can get there: with 1.5 s it did, because a save goes on trying for up to 8 s (`GRACE_MS`, line 105).
4. **A stop that throws keeps the next from running** (`App.tsx:115`). Inside `startPersistence` (`lib/persistence.ts:690-702`), `putUrl()` runs before the listeners are taken off.
5. **A gesture in hand holds the save back.** The stop does not end it. *Run*: a broken page keeps the gesture and never sends it.
6. **The piece's autosave drops what it owed** (`lib/lettering.ts`, the last line of `startLetteringAutosave`): the copy (400 ms) and the save (900 ms) are cleared.
7. **Reconnections overlap** (`lib/persistence.ts:259`). «Reintentar» leaves the search running, so its next answer starts a second reconnection. *Run*: with unsaved work the lab is asked for its list twice. `boot()` joins a second call; `resume()` does not. I found no wrong save from it. I did not find two search timers alive at once: the overlap is of reconnections.
8. **A lab whose `/health` takes over 2.5 s is never found again.** The limit in `lib/api.ts:139` equals the interval. *Run*: at 4 s, still «Local» after 20 s.
9. **The notice after «Reintentar» comes late.** *Run*: 1.9 s after the press, once, when the search finds the lab a second time.

---

## 2. The lifetime

**Rule: what works on the stores lives as long as the tab. What React draws can go at any time, and owns nothing that anyone would miss.**

| Owner | What |
|---|---|
| The tab (`lib/page.ts`, begun by `open.tsx` before anything is drawn) | saving and its copies, the address, the line to the lab, the search, the piece's autosave, the preview, the judge, the first `boot()` |
| React | what is seen; the keyboard (`useGlobalKeys`); the theme on the document |

- **`startPersistence` and what it returns** keep their meaning from #87: the stop does at once what was waiting, and leaves no timer. What changes is who calls it. **In the product, nobody.** The tests do, and they are the reason `ended` and `listening` stay. Do not remove them here.
- **StrictMode** mounts twice what React owns. The start is outside React, so development does one start and one `boot()`, not two joined.
- **Hot reload.** `main.tsx` and `open.tsx` must not accept updates: a changed module of `lib` then reloads the page, as today. Do not add `import.meta.hot`. If `App.tsx` becomes refreshable one day, saving will not notice.
- **`visibilitychange` to hidden** stays the moment when everything is copied and sent.
- **`pagehide` is not a stop.** It ends a gesture, as today. A page kept by the browser and shown again goes on with its timers.
- **Back and forward cache.** Nothing is added. The page holds a lock while open (`lib/copies.ts:48`), which I believe keeps it out of that cache in Chrome. Not tried in any browser.
- **Order.** The tab's subscriptions now come before those of the components. An error in a component's listener can no longer come before saving.

---

## 3. PR A. Saving belongs to the tab

**Scope.** Who starts and stops; the stops, each on its own; what the piece's autosave owes. **Out:** any notice, the search, how a save meets another document.

**Files.** New: `open.tsx`, `open.test.tsx`, `lib/page.ts`, `lib/attempt.ts`. Changed: `main.tsx`, `App.tsx`, `lib/persistence.ts` (the closer only), `lib/lettering.ts` (`startLetteringAutosave` only), `lib/safety.test.ts`, the audit files.

**Depends on.** Nothing.

### Tests first
The first commit adds `openPage()` with today's behaviour, so that the tests fail for what they assert and not for an import:

```tsx
export const openPage = () => ({ stop: () => {}, page: <StrictMode><App /></StrictMode> })
```

`main.tsx` draws `openPage().page`. The tests draw the same thing, with the real `App`, on `lib/dom.fixture.ts`. The page is broken by a store value that a component cannot read (`toasts: null`), then put back.

| Test | File | Asserts | On `main` |
|---|---|---|---|
| **the lab is away, an edit is made, the page breaks, the lab comes back: the edit is in the lab with no reload** (the exact scene) | `open.test.tsx` | before: not in the lab, a pending copy here. After one turn of the search: in the lab, nothing unsaved, no pending copy | fails, *run*: the edit never arrives and the copy stays |
| a page that broke goes on saving: an edit that was waiting, and one that comes later | `open.test.tsx` | both arrive | fails, *run*: the second does not |
| a stop that throws does not keep the others from running | `open.test.tsx` | with `history.replaceState` throwing: every listener is off, and the piece's stop ran | fails, *read* |
| a gesture in hand as the page stops is let go, and sent | `lib/safety.test.ts`, on `onHold` | no gesture; one save, with it | fails, *read* |
| a piece that is stopped is copied and sent at once | `lib/safety.test.ts`, with `withPiece` | the copy is kept, the piece is sent, no timer of 400 or 900 ms | fails, *read* |
| a piece stopped with nothing owed writes nothing | the same | no copy, no save | passes: a guard |

The whole `open.test.tsx` was *run* on both sides: 4 of 4 fail on `main` and pass on the prototype. With A alone, 2 pass and the 2 of PR B fail.

**The any-order net.** Nothing in A may change its lists or their `shows`: that is the check that saving did not change. `ghost.test.ts` is run too.

### The change
```ts
// lib/attempt.ts: one of several that must all run. What it throws is told, and stops none of the others
export const attempt = <T>(run: () => T): T | undefined => { try { return run() } catch (err) { console.error('[font-lab]', err) } }

// lib/page.ts
export const startPage = () => {
  attempt(applyUrlToStore)
  const stops = [startPersistence, startPreview, startLetteringAutosave, startJudge].map(attempt)
  void boot()
  return () => stops.forEach((stop) => stop && attempt(stop))
}
```
- `App.tsx` loses the effect of lines 111-116 and its imports. `openPage` returns `stop: startPage()`.
- **The closer of `startPersistence`, in this order:** `attempt(letGo)` while it still listens; stop listening to the store; `stopListening()`; `ended = true`; the listeners; the copy; the save; **the address last**, with `attempt`.
- **The closer of the piece's autosave:** end the gesture; stop listening; clear both timers and `retry`; if either was owed, `guardPiece()`, which already means "the window may go: copied and sent". Each timer sets itself to `undefined` as it fires, or "owed" is always true.
- **Do not add an `ended` to the pieces.** I tried it: 9 tests of `modes/LetteringText.test.tsx` fail, because they retry with no autosave running. What this leaves: a save of a piece that fails after a stop can set its 5 s retry. Only tests stop a page.

**Acceptance.** Standard checks. `safety`, `ghost`, `lettering`, `persistence`, `any-order`, `events`, `LetteringText` pass with no expectation changed, except where the new order of the stop is what is asserted. *Run* on the prototype: all of them pass. Then section 6, scenes 1 to 3.

**Risk.** The start runs before the first drawing. If it throws, the page must still draw: that is what `attempt` is for. **Way back:** revert; nothing stored changes.

---

## 4. PR B. A page that breaks says so

**Scope.** One component, in two places. **Out:** finding out why it broke, sending reports, a way to undo from the notice.

**Files.** New: `components/Guard.tsx`, `components/Guard.test.tsx`. Changed: `open.tsx`, `App.tsx` (one wrap), `lib/page.ts`, `lib/store.ts`, `lib/persistence.ts` (`backUp`, `leaving`), `styles.css`; in `scripts/copy-audit/`, `lib/surfaces.ts` and `lib/rules.ts`; `docs/copy-audit/decisions/web.json` and the generated audit files. **Not `Chrome.tsx`.**

**Depends on.** A.

### Where it sits
1. **Around the whole `App`**, in `open.tsx`. The last resort.
2. **Around the view in the canvas**, inside `Canvas` and below `ModeBar`, with `key={mode}`. The rest stays: other views, undo, saving, the choice of typeface. Going to another view and back draws it again.

These two first. The side panels are one line each with the same component, and can follow if they are seen to break. The top bar, the banners, the foot and the dialogs belong to the whole page.

### What it shows
**Not in the row of #88.** The row may be what broke, and it is inside the tree that went. Its messages also pass, and this one must stay until it is acted on. The notice of the page stands outside `App`. The notice of a view stands where the view was. While the page is broken, messages wait in the store unseen, so the notice itself says where the work is.

**Where the work is** comes from both stores, in `lib/page.ts`:

| State | When |
|---|---|
| in the lab | nothing unsaved, nothing in hand, and not the `local` typeface |
| being saved | unsaved, and the copy is still being written |
| in this browser | unsaved, and the copy holds exactly what is on screen |
| only in this window | the browser refused the copy; or it is `local` work, which a reload with a lab does not offer again |

- For that, a typeface says what a piece already says: `copied` and `uncopied` in the store. `copied` replaces the private `backed` of `lib/persistence.ts`, and `leaving` reads it. The worst of the two, typeface and piece, is told.
- Without "being saved", the notice flashes "only in this window" for the 0.4 s of the copy. The prototype does that.

### What works under it, and what it never does
- **As it catches:** `letGo()`, the piece's gesture, then the copy and the save at once, each in `attempt`.
- **Saving, reconnection and what agents save** go on: they are the tab's.
- **Recovery:** after «Recargar», as today.
- **«Recargar» only reloads.** `beforeunload` still asks when something has no copy.
- **Never silent.** React writes each caught error and its component to the console. Leave its `onCaughtError` alone.
- **Never a loop.** Nothing draws again by itself: only a press, or another view. Do not reset on a change of the project: an effect that edits and then throws would go round for ever.
- **No changing text beside an element.** Each sentence that changes sits in an element with its own `key`. A translator may have wrapped the text, and React would break again on the notice.
- If the notice itself breaks, the window goes blank as today, and saving goes on because of A.

### Tests first
The first commit adds a `Guard` that only passes its children on.

| Test | File | Asserts | Without the change |
|---|---|---|---|
| a page that breaks says so, and says where the work is | `open.test.tsx` | the title, «Recargar», and the error told | fails, *run* |
| a gesture in hand as the page breaks is let go, and saved | `open.test.tsx` | no gesture; the lab has it | fails, *run* |
| the notice says where the work is, in each of the four states, for a typeface and for a piece | `components/Guard.test.tsx` | the sentence and the buttons | fails |
| a view that breaks leaves the rest of the page, and another view opens | `components/Guard.test.tsx` | the mode bar and the foot are there; `reset` by mode | fails |
| a view that goes on failing is drawn once per press | the same | the number of draws stays still over 5 s with edits coming in | fails |
| an error is told, not swallowed | the same | the console got it | guard |

**Decisions.** The rows of section 5; the surface «Page that broke»; `[font-lab]` in `lib/attempt.ts` is a log and gets a rule. *Run*: `--strict` asks for exactly these.

**Acceptance.** Standard checks; section 6, scenes 1 to 6. With the keyboard: the focus goes to the notice's first button, and a screen reader hears it (`role="alert"`).

**Risk.** A view that breaks no longer looks like a crash, so it may go unreported: the console line is all there is. **Way back:** revert.

---

## 5. What the designer sees, for the owner to approve

| New text | Spanish | English |
|---|---|---|
| Page, title | La página no se puede mostrar | This page can’t be shown |
| Page, in the lab | Algo falló al dibujarla. Tu trabajo está guardado en el laboratorio. | Something went wrong while drawing it. Your work is saved in the lab. |
| Page, being saved | Algo falló al dibujarla. Guardando lo último… | Something went wrong while drawing it. Saving your latest changes… |
| Page, in this browser | Algo falló al dibujarla. Lo último aún no está en el laboratorio. Hay una copia en este navegador, y al recargar podrás recuperarla. | Something went wrong while drawing it. Your latest changes are not in the lab yet. There is a copy in this browser, and you can recover it after you reload. |
| Page, only here | Algo falló al dibujarla. Lo último solo está en esta ventana. Descarga una copia antes de recargar. | Something went wrong while drawing it. Your latest changes are only in this window. Download a copy before you reload. |
| Button | Recargar | Reload |
| View | Esta vista no se puede mostrar. Lo demás sigue funcionando. | This view can’t be shown. The rest still works. |

Already in the page: «Descargar copia» / "Download a copy", «Reintentar» / "Try again". The prototype has an earlier wording.

**Seen differently, with no new text**
- **A:** if the page breaks while the lab is away, the edits go in by themselves when it comes back. This closes what the owner accepted for #87.
- **B:** a notice where there was a blank window. A view that cannot be fetched no longer takes the page with it.
- **C:** «Servidor disponible: reconectado.» comes at once after «Reintentar», not up to 2.5 s later. A slow lab is found again.

**Agents:** no tool changes. They read edits that used to wait for a reload.

---

## 6. The Chromium scenes

On the built page, with a proxy between page and lab, on `main` and on the branch. `scenes.cjs` has them, as A, B1, B2, C, D and E. *Run* with the prototype:

| | Scene | `main` | Prototype |
|---|---|---|---|
| 1 | the text of the page is wrapped as a translator does; an edit | blank; the lab has the edit | notice; the lab has it |
| 2 | **the lab goes, the page breaks on an edit, 12 s pass, the lab comes back** | the lab never gets it; «Recuperar» after a reload | in the lab with no reload |
| 3 | opened with no lab, edited, the lab comes | saved | saved |
| 4 | the export view cannot be fetched | blank | a notice in the canvas, and another view opens |
| 5 | `/health` takes 4 s | not found in 20 s | found and saved |
| 6 | «Reintentar» | notice after 1.9 s | after 0.1 s, once |

In scene 3 the page did not break in either: the wrapped text was not where React moved anything. Its broken half is held by the bun test. The builder adds: the page broken and an agent's save arriving; two tabs, the leading one broken; the piece in Lettering instead of the typeface; the development page, with one line to the lab after hot reload.

---

## 7. PR C. One reconnection at a time

**Scope.** The search, `reconnect`, and the limit of `/health` for the search. **Out:** what `resume` decides, and the limit of `/health` in `boot` and `resume`.

**Files.** `lib/persistence.ts`, `lib/api.ts` (one parameter), `lib/safety.test.ts`, the audit files.

**Depends on.** A, and "Messages 3", which edits the same lines.

**Tests first**, in `lib/safety.test.ts`, on `inPage`:

| Test | Asserts | On `main` |
|---|---|---|
| a reconnection by hand ends the search, and is the only one | with unsaved work and a slow list: one list asked for, one notice, no search left | fails, *run*: two lists |
| the lab is back by hand: said once, as it is back | one notice when the press is answered, none at the next turn | fails: none at first, one later |
| a lab that takes 4 s to answer is found | the search asks with a limit above its interval, and a late good answer counts | fails, *run* with real timers |
| a reconnection that fails searches again, with one search | one search | guard |

**The change**
- `reconnect()` is one at a time, as `boot()` is: `coming ??= comeBack().finally(…)`.
- It ends the search as it sets out. If it fails, `goOffline` begins another, as today.
- **It says the notice itself**, when the page was away and is now online, whoever asked.
- `api.health(timeout = 2500)`; the search passes 10 s. The turns stay at 2.5 s, so up to four questions can be out. The first good answer wins, and the rest find no search. A lab that hangs and comes back is then found as fast as now, which one question at a time would not give.
- A refusal to leave the work (`keepPlaceholderPiece`, or a snapshot that could not be kept) ends the search, as an automatic try does today: otherwise the same message comes back every 2.5 s.

**Acceptance.** Standard checks; the any-order net unchanged; scenes 5 and 6.

**Risk.** «Reintentar» pressed during an automatic try joins it. **Way back:** revert.

---

## 8. The related work

| | Place | Why |
|---|---|---|
| **L0h-2** (S7 to S11, S13 to S15) | after A | both touch `startPersistence`: A its closer, S15 one condition in the subscription. A is small and changes no rule of saving, so L0h-2 rebases on it at once. S7 is in `Chrome.tsx`, which none of these touches |
| **L0h-3** | after C | it rewrites the doors that `resume` goes through |
| **"Switching project while reconnecting keeps the old piece"** | its own pull request, after A | `loadLettering` gives the new project's id with the old piece still there when the page is not online. By reading, a piece with unsaved work could then be saved in the other typeface: it deserves more than a line here. A does not make it likelier. C shortens the time in which it can happen |

**This design must not pre-empt:** when a copy is written during a drag (S15); what is written when a save is refused (S8: only the flag `copied` moves, not what is copied); anything that decides between two documents (`look`, `meet`, `resume`); `dirty` and what replaces it; the piece's own state (L0h-4).

If L0h-2 is built first, A still applies: the overlap is one function.

---

## 9. Files shared with the designs being written now

| | "Messages 3" | "A blocked release says why with a code" |
|---|---|---|
| **A** | `persistence.ts`, `lettering.ts`: other functions | none |
| **B** | `store.ts`: other lines; `persistence.ts`: other functions | none: `Release.tsx` is wrapped from `App.tsx` |
| **C** | **the same lines**: the notice of reconnection, and the end of the search | none known; `api.ts` if it adds a type there |

- **A, "Messages 3" and the release can be built in parallel.** So can B, on top of A. **C cannot**: it waits for "Messages 3".
- The working copy of "Messages 3" already changes more than three marks: `store.ts`, `lettering.ts`, and `settle('lab')` in `persistence.ts`.
- **All of them regenerate the audit files.** Whoever merges second brings `main` in and generates them again; never merge those by hand.

---

## 10. Tasks by model

| Model | A | B | C |
|---|---|---|---|
| Opus | the order of the closer; review | the four states and "never a loop"; review; a look at the screenshots | the joined reconnection; review |
| Sonnet | the tests and the edits; scenes 1 to 3; the description | the component, its style, decisions; scenes 1 to 6, with the keyboard | the tests and the edits; scenes 5 and 6 |
| Haiku | standard checks | standard checks | standard checks |

---

## 11. What I am not sure of

1. **A saved document that breaks the page breaks it again after each reload.** The notice comes back, and does not loop. In a view, another view is a way out. For the whole page there is none but the address, as today. A button that opens the last good revision would be a feature; I left it out.
2. **`React.lazy` keeps a failed fetch**, so I expect «Reintentar» in the export view to fail again until a reload. That is why «Recargar» stands beside it. The builder should see it; if it is so, the view's import must be asked for again on a press.
3. **The earlier order of the subscriptions.** I found nothing that depends on it, and the suites I ran pass.
4. **Safari and Firefox** showing a kept page again. Not tried.
5. **Errors outside drawing** (a press, a timer) do not break the page and are not covered.

**Attack first**
1. A saved document written over because the broken page goes on: an agent saves while it is broken, with and without unsaved work here, and two tabs.
2. The four states: find one where the notice says the work is safe and it is not. `local`, read-only, a refused save, a band waiting for a choice, a typeface in the trash, a piece and a typeface at once.
3. An error thrown by an effect, or during a deferred change of view: does it reach the right guard, and only once?
4. The start before the first drawing: storage denied, a lab that answers at once, an address that names another typeface.
5. The piece's stop when its project's id is not its own (section 8, third row).

---

## 12. Run, and not run

**Run**, in two worktrees of my own at `f9d314f`: the prototype of A, B (page and canvas) and C; type check; `open.test.tsx` on both sides and with A alone; `safety` 129, `ghost` 162, `lettering` 82, `any-order` 28, `persistence` 15, `events` 3, `events.fixture` 4, `state.fixture` 9, `Foot` 54, `Banner` 2, `LetteringText` 154, 0 fail; the scenes of section 6; the overlap of reconnections and the slow lab on both sides; `extract --strict` for the list of new rows.
**Not run:** the tests marked *read*, and those of `Guard.test.tsx`; the development page with the prototype (the machine was busy for 20 minutes), so one `boot()` and the reload after an edit of a `lib` module are by reading; the "being saved" state and `uncopied`; the final wording; the whole suite; a real translator; Safari, Firefox, Windows; a merge with "Messages 3".

---

# After the attack

This part replaces sections 3, 4, 5 and 7 where they differ. The attack is in `break-page-breaks.md`. *Run* and *read* mean what they meant above. Patches, in `design-breaks/`: **`prototype-A.patch`** (all of A, with its tests) and `prototype-B.patch` (B, on #90 plus A).

**The order: #90, then A, then the `loadLettering` pull request. After those, B and L0h-2 in either order. C at any time after A and #90. L0h-3 after C.**

---

## A. Saving belongs to the tab: for the builder

**Goal.** What the designer did goes on being saved for as long as the tab is open, whatever happens to what is drawn. This holds for a typeface and for a piece.

### What changed since section 3
1. **A piece is sent when the lab can take it again** (finding 1).
2. **What saves has to start, or the page does not open** (finding 7).
3. A is on its own: no `Guard`, no `copied`, no change to the search. They are in B and C.

### 1. The piece, when the lab comes back
I agree with the breaker's place, one subscription in `startLetteringAutosave`, and changed its condition:

```ts
// what could not go while there was no lab to take it goes once there is, whether or not a view is there to ask for it. A piece of no typeface has nowhere to go
const takes = (s: { server: string; readOnly: boolean }) => s.server === 'online' && !s.readOnly
const back = useStore.subscribe((s, was) => { if (takes(s) && !takes(was) && L.getState().projectId !== 'local') resave() })
```
- **It watches whether the lab takes saves**, not only whether it is there: `saveLettering` stops for both reasons, so both have to wake it.
- **It asks about the piece's own typeface**, not whether that one is open. The save goes under the piece's `projectId` in any case.
- It needs no line of events, so it also covers a tunnel that carries none.
- A second caller at the same moment (the view, `catchUp`) does no harm: `saveLettering` sends one at a time. Leave both as they are.

### 2. A start that fails
**The rule: what saves must start, or the page does not open. What does not save is told in the console, and the page goes on without it.**
- Saving and the piece's autosave are not wrapped in `attempt`. If one throws, those already started are stopped and the error goes up. `main.tsx` never draws, and the window is blank, as on `main` today. Nobody can work in a page that saves nothing.
- The address, the preview and the judge are wrapped.
- **No existing sentence is honest here.** «Cambios sin guardar» promises that saving is trying. The one for a lab that is away says that changes are kept in this browser, and they would not be. So the sentence is B's: the same notice, in place of the page.

### 3. `loadLettering` (lines 175-185): not here
**What A leaves ready:** the piece's `projectId` is read at the moment of sending, so once `loadLettering` keeps it true, A's line is right with no change.

**What A must not touch:** `loadLettering`, its effect (`modes/Lettering.tsx:371`), its `resave()` (line 198), `saveLettering`, and when `projectId` changes.

**Why straight after:** A gives this fault one more way to act. `loadLettering` can leave a piece of `a` under `b` while the page is connecting. If it is then edited and its view closed, `main` leaves it unsent, and A sends it to `b` when the lab is back (*read*). With the view open, `main` already does.

### Files
| | |
|---|---|
| New | `open.tsx`, `open.test.tsx`, `lib/page.ts`, `lib/page.test.ts`, `lib/attempt.ts` |
| Changed | `main.tsx`; `App.tsx` (the effect of lines 111-116 and its imports go); `lib/persistence.ts` (the closer of `startPersistence`, one import); `lib/lettering.ts` (`startLetteringAutosave`, one import); `lib/safety.test.ts` (three tests at the end) |
| Audit | `scripts/copy-audit/lib/rules.ts`: `'[font-lab]'` in `lib/attempt.ts` is a log. Then the generated files, after `git add` of the new ones |

### The tests that fail first
The first commit adds `open.tsx` with today's behaviour (`stop: () => {}`, and `<StrictMode><App /></StrictMode>`), draws it from `main.tsx`, and adds the tests of `open.test.tsx` and `safety.test.ts`. All of this was *run*.

**`open.test.tsx`**: the real `App`, on a lab that goes and comes back, with the line and the search moved by hand.

| Test | Asserts | On `main` |
|---|---|---|
| a page that broke goes on saving: an edit that was waiting, and one that comes later | the lab has 12, then 14; nothing unsaved | fails: 12, unsaved |
| **the lab is away, an edit is made, the page breaks, the lab comes back: the edit is in the lab with no reload** | before: not in the lab, one copy pending. After one turn of the search: in the lab, nothing unsaved, no copy pending | fails: never sent, copy still pending |
| **a piece edited while the lab was away … the page broken, when the line opens before the search finds it** | online, the lab has the text, nothing unsaved, no copy pending | fails |
| the same, the search first | the same | fails |
| **the same, another view open, the line first** | the same | fails: online, and the piece unsent. This is `main`'s own fault, with no break |
| the same, another view open, the search first | the same | passes: a guard |
| a drag in hand as the page breaks is an edit when the pointer is let go | no gesture; the lab has 20 | fails: still in hand, never sent |

**`lib/safety.test.ts`**

| Test | Asserts | On `main` |
|---|---|---|
| a gesture in hand as the page goes is let go, copied and sent; the address that cannot be written comes last | no gesture, one save with it, no timer, the six listeners off, one error told | fails: it throws |
| a piece just edited is copied and sent as its autosave stops | the step ended, one copy, one save | fails: still in hand |
| a piece with nothing owed is neither copied nor sent as its autosave stops | none | passes: a guard |

**`lib/page.test.ts`**: comes with `lib/page.ts`, which `main` does not have. It holds the rule against later changes.

| Test | Asserts |
|---|---|
| a stop that throws is told, and keeps none of the others from running | the four stops, in order |
| the page does not open when what saves cannot start (two: saving, the piece's autosave) | it throws; what had started is stopped; no `boot()` |
| the page opens without what does not save, and that is told | the other three start, then `boot()` |

### The change
`prototype-A.patch` is the change, to be read and not only applied. What it differs in from `prototype.patch`:

| | Before | Now |
|---|---|---|
| `lib/page.ts` | everything in `attempt` | the rule of point 2; the piece's autosave starts second, before the preview |
| `startLetteringAutosave` | only its stop | also `back`, closed in the stop |
| `persistence.ts` | `copied`, `stopSearch`, a single `reconnect` | only the closer. `backed` stays |
| `open.tsx` | with `Guard` | without it |
| `open.test.tsx` | 4 tests | 7; the 2 about the notice are B's |

### Beside #90
*Run*: `prototype-A.patch` applies to `9322b6d` with no conflict, and types are clean. There `open` 7, `page` 4, `safety` 132, `LetteringText` 154, 0 fail.
- **Closest lines:** #90 adds an import at the top of `lib/lettering.ts` and one at the top of `lib/persistence.ts`, a line or two from A's.
- **Not touched by #90:** the closer of `startPersistence`, `startLetteringAutosave`, `App.tsx`, `main.tsx`.
- **`store.ts`:** A does not touch it.
- The generated audit files will conflict: bring `main` in and generate them again.

### Checked on A
*Run* on `f9d314f`: `open` 7, `page` 4, `safety` 132, `lettering` 82, `LetteringText` 154, `any-order` 28, `ghost` 162, `persistence` 15, `events` 3, `judge` 12, `Foot` 54, `Banner` 2. 0 fail, no expectation changed. `extract --strict` asks only for the log in `lib/attempt.ts` and for the two generated files. **Not run:** the whole suite; Chromium with A alone (the machine was busy). The scene of the owner's case did run there with A and B together, on #90. The builder runs it with A alone, and once with a piece.

### For the owner, in the description
A changes no text, but it changes what happens to edits, so **it waits for the owner's approval like a visible change**:

> **What changes for the designer.** If the page breaks while the lab is away, what you did goes to the lab by itself when it comes back, as long as you leave the tab open. Until now it waited in this browser for a reload and «Recuperar». A lettering piece edited while the lab was away is now also sent when it returns if you had gone to another view; before, it could stay unsaved until you opened it again. The page that breaks is still blank: the notice comes in the next change.

---

## B. The notice, redesigned

### One sentence, with one change
The proposed «Lo último que hiciste está en {…}» is not true at every moment. Steps: a save of «A» is refused; the designer goes to «B»; the message that says where «A» went is read and goes; then the page breaks. Nothing is unsaved and no message waits, so it would say "in the lab", and the last thing done is in a snapshot (*read*).

**So the sentence names what it speaks of: «Lo último de «{nombre}» está en {el laboratorio · este navegador · esta ventana}.»** It speaks only of what is open now, and that the stores always know. There is one line for the typeface, and one for the piece when it has something unsaved. Each has its own «Descargar copia», so two works give two downloads.

**The function:** `whereabouts(typefaceState, pieceState)`, in a new `lib/whereabouts.ts`. It keeps nothing of its own.

### Every state, and what is said
| | State | Said |
|---|---|---|
| 1 | nothing unsaved, no message waits | «A»: the lab |
| 2 | **nothing unsaved, a message waits** | no line; the messages |
| 3 | nothing unsaved, and only a notice of what is so now («reconectado») | «A»: the lab |
| 4 | nothing unsaved, opened from this browser's copy with no lab | «A»: this browser |
| 5 | the placeholder, untouched | no line |
| 6 | the placeholder, with work, copied or not | this window: a reload with a lab does not offer it |
| 7 | unsaved; no copy yet, none possible, or one of something before | this window |
| 8 | unsaved, with its copy: lab away, read-only, a choice waiting | this browser |
| 9 | refused by the lab | as 7 or 8, and the reason the store already has (`unsaved.why`) |
| 10 | a gesture in hand | this window |
| 11 | a piece with nothing unsaved | no line of its own |
| 12 | a piece unsaved or in hand; no copy, or with its copy | this window; this browser |
| 13 | both unsaved | two lines, each with its place |
| 14 | saving could not start | no line: the title and «Recargar» |

- **"This window" is the answer whenever nothing better is sure**, and it is always true: the page is still there. So "being saved" needs no text, nor does a browser that never answers.
- **A message waits** when `waits()` of `lib/messages.ts` says so: an error, one with a button, or one marked `keep`. Those are shown, with their buttons. A plain notice says only what is so now, so it is not shown and does not count (row 3).
- One test per row, in `lib/whereabouts.test.ts`. *Run*: 17 of 17 pass.

### The four ways it said "in the lab" of a snapshot
*Run*, with the breaker's own probes on the new notice:

| | Way | Now |
|---|---|---|
| 2b, the worst | work with no typeface, and the lab comes | row 2: «Lo que hiciste sin conexión no pertenece a ninguna tipografía… Descárgalo si quieres conservarlo», with «Descargar copia» |
| 2a, 2j | the typeface is deleted elsewhere | row 2: ««A» se eliminó desde otra ventana…» |
| 2f | a refused save, then another address | row 2: «Lo último de «A» no se pudo guardar… Está en sus instantáneas» |
| 1d | the lab has another document | row 2: «El laboratorio tiene ahora otra versión de «A». La que tenías aquí está entre las instantáneas…» |

**One of them still says too little.** The message for a deleted typeface does not say that unsaved work went to a snapshot. That is so on `main` too, with no break. B adds a sentence to it, only when there was unsaved work (text 6 below).

### The offer that a second break used up, and S15
- **The offer (2h):** closed. «Recuperar» is a message with a button, so it is shown, and it works there. The promise "you can recover it after you reload" is gone from the texts.
- **`copied` with no copy behind it (2g):** B includes the half that says what the flag means. It is set only when a copy was written that a reload offers, and it is forgotten when that copy goes. The second part closes one more case, found while doing it (*read*): save, edit again, undo at once, and the flag still points at a copy that was dropped.
- **S15 stays in L0h-2:** it decides *when* a copy is written after a drag. Without it B is still true: it says "this window" for longer, and the guard copies at once as it catches. **B does not wait for L0h-2, nor L0h-2 for B.** *Run*: with B's half, `any-order` passes 28 of 28 with its lists as they are.
- **Seen without a break:** for the moment after a drag that has no copy, closing the window now asks. Today it closes and the drag can be lost.

### The view: one rule
**The guard offers «Reintentar» only if the view is here to be drawn again. «Recargar» is always there.**
- **Its code did not come:** the import is wrapped once (`arrives(...)`), so its failure has a type of its own. Drawing again cannot help, because `React.lazy` keeps the failure. Asking again would not be enough either: after an update of the page, the old file no longer exists. Only «Recargar».
- **It came and failed to draw:** both buttons. Another view and back also draws it again.

### Texts for the owner
| | Where | Spanish | English |
|---|---|---|---|
| 1 | Page, title | La página falló y no se puede mostrar | The page failed and can’t be shown |
| 2 | Page, one line for each open work | Lo último de «{nombre}» está en {el laboratorio · este navegador · esta ventana}. | The latest changes to “{name}” are in {the lab · this browser · this window}. |
| 3 | Page, above the messages | Antes de recargar, lee esto: | Before you reload, read this: |
| 4 | Button | Recargar | Reload |
| 5 | View that failed | Esta vista no se puede mostrar. Lo demás sigue funcionando. | This view can’t be shown. The rest still works. |
| 5b | View that did not come | Esta vista no se pudo cargar. Lo demás sigue funcionando. | This view couldn’t be loaded. The rest still works. |
| 6 | Added to the message for a deleted typeface | Lo que no se había guardado está en sus instantáneas, en este navegador. | Changes that were not saved are in its snapshots, in this browser. |

Already in the page: «Descargar copia» / "Download a copy", «Reintentar» / "Try again".

"Something went wrong while drawing it" is gone: the title says it, and it would be untrue when saving could not start. In Spanish and English the three places go in as whole sentences for the translator, not as pieces.

### Files and tests
**Files:** as in section 4, plus `lib/whereabouts.ts` and its test, `lib/lettering.ts` (the download of a piece, which exists inside another function, gets a name) and `lib/page.ts` unchanged. Still not `Chrome.tsx`. **Depends on** A and #90 (`waits`, `offers`, `sameAs`).

| Test | File |
|---|---|
| one per row of the table | `lib/whereabouts.test.ts` |
| saving cannot start: the page does not open, and says so | `open.test.tsx` (*run*) |
| a copy counts as kept only while it is one that is offered again | `lib/safety.test.ts` (*run*) |
| the four ways above and 2h, as scenes: what the notice shows, and that its button works | `components/Guard.test.tsx`, from the breaker's probes |
| a view whose code did not come offers only «Recargar»; one that failed to draw offers both | `components/Guard.test.tsx` |
| those of section 4 that still hold: the rest of the page stays, one drawing per press, the error is told, a gesture is let go | `components/Guard.test.tsx` |

In tests, do not break the page with `toasts: null`: the notice reads the messages. `projects: null` breaks only the page.

**Run in Chromium**, on the built page of A and B on #90 (`scenes-B.cjs`):
- A translator that stays on, wrapping every text as it appears. The lab goes, an edit breaks the page, 12 s pass, the lab comes back. The notice goes from «este navegador» to «el laboratorio» by itself and does not break. The edit is in the lab, with no reload.
- The export view's file refused once. Only «Recargar» is offered, another view opens, coming back asks for nothing new, and the reload opens it.

**Not in the prototype:** text 6, `Guard.test.tsx`, the focus, and the style of the notice.

**Left for the breaker:** a message with a button pressed under the notice that opens something the page cannot show; the list of messages when it is long; a screen reader when a line changes.

---

## C. One reconnection at a time: after #90

As in section 7, on top of #90, with three changes:
1. **The notice carries `about: 'lab'`**, like the one it replaces. `settle('lab')` in `goOffline` stays. There is one conflict, in the search.
2. **The slow read-only lab is closed by one line, so it is in C.** The limit of `/health` becomes 10 s for everyone, in `lib/api.ts:139`, and not a parameter that only the search uses. `boot` and `resume` then wait for the same answer the search did. The cost: a lab that lists its typefaces but does not answer `/health` opens after up to 10 s, not 2.5. No answer in 10 s is still taken for "not read-only", as today; then the first save is refused, and the page learns it. Test: a read-only lab that takes 4 s to answer is read-only as soon as it is back, and no save is sent (`lib/safety.test.ts`). *Read*, not run.
3. **A broken page has no «Reintentar» for the lab.** If leaving the piece is refused (a full browser), the search ends and nothing begins it again. The notice says "this window" and offers the download, which is true. It stays as it is.
