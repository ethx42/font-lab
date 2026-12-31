# Breaking "the page that breaks keeps saving"

Tried on `f9d314f` with `design-breaks/prototype.patch`, and on the head of #90 (`4080994`) with the same patch. *Run* means I ran it; *read* means I only read the code. My probes are in `break-probes/probe.test.tsx` (copy it to `apps/web/src/`, next to `open.test.tsx`; it prints what it finds and asserts nothing). The number in brackets is the name of the probe. The Chromium scripts are beside it.

## Verdict

| | Verdict | What must change first |
|---|---|---|
| **A** | **Build after these changes** | A piece must be sent when the lab comes back, also with no view to ask for it (finding 1). A start that fails must not be silent (finding 7) |
| **B** | **Build after these changes; the way it says where the work is needs a redesign** | "Saved in the lab" is said when it is not (2 to 4). The notice must show the messages nobody could see. `copied` must mean a copy that is offered again (5). «Reintentar» must work for the export view (6) |
| **C** | **Build after #90, with small changes** | The key `lab` on its notice; the read-only question (8) |

**No saved document was written over in any run.** The rule of #56 holds under a broken page.

---

## Breaks or loses work

### 1. A piece edited while the lab is away may never be sent (A) [3a, 3c]
**Real, run in bun.** The goal of the design, "what they did goes on being saved", does not hold for pieces.

A piece is sent again after an outage by two things only:
- the effect in `modes/Lettering.tsx:371`, which goes with the page;
- `catchUp()`, when the line of events opens **and** the page already knows that the lab is back (`lib/persistence.ts`, the last lines of `startEvents`).

Steps: the lab goes; a piece is edited; the page breaks; the lab comes back, and the line opens before the search finds the lab. The line tries every 3 s and the search every 2.5 s, so either can be first. Result: the page is online, the piece is still unsaved 8 s later, and no save went out. In the other order it is sent [3b].

With no line of events at all (a quick tunnel does not carry it), nothing ever sends it (*read*).

**It is on `main` too, with no break** [3c]: edit a piece, go to another view, and the same order leaves it unsent. So the cause is not the break: sending a piece depends on a view being open.

**Cure, general.** The autosave of the piece belongs to the tab, so it listens for the lab's return itself. In `startLetteringAutosave`, and closed in its stop:
```ts
const back = useStore.subscribe((s, was) => {
  if (s.server === 'online' && was.server !== 'online' && s.project.id !== 'local' && L.getState().projectId === s.project.id) resave()
})
```
*Run*: 3a and 3b pass; `safety` 129, `lettering` 82, `LetteringText` 154, 0 fail. Without the `'local'` condition one test of `safety` fails, rightly: the piece with no typeface would be sent.

**Order.** The `loadLettering` fault is real [8a]: with the page not online, a piece of `a` with unsaved work was saved in `b`. I set the stores by hand, so I have no steps for a person. The condition above does not stop it, because `loadLettering` has already changed the piece's project. Its pull request should come straight after A.

No other loss came from the broken page going on by itself.

---

## Says something untrue

### 2. «Tu trabajo está guardado en el laboratorio» when it is only in a snapshot (B)
**Real, run.** `workIs` looks at what is open *now*. With saving alive, the page can put the work in a snapshot and open something else. `dirty` is then false, and the notice says that the work is in the lab. The message that tells the truth waits in the store, unseen, and a reload throws it away.

| Steps, all with the page broken | What the notice says after | What is so |
|---|---|---|
| Opened with no lab, edited, broke; the lab comes back [2b] | in the lab | The lab never had it. A snapshot of `local`, which no list shows once another typeface is open. The unseen message: «…Descárgalo si quieres conservarlo» |
| The lab is away with unsaved work; another window deletes the typeface; the lab comes back [2j]. Also with a refused save [2a] | in the lab | A snapshot of a typeface that is in the bin |
| A refused save, then the address is changed, which is the only way out [2f] | in the lab | A snapshot in this browser |
| Nothing unsaved; the lab now has another document, from another folder or branch [1d] | in the lab | The version that was on screen is only a snapshot |

The first is the worst. The design's notice goes from "only in this window, download a copy" to "saved in the lab" by itself, and takes the download button away.

**Cure, general, one for all four.** The notice shows the messages that wait: `toasts.filter(waits)` with their buttons, as plain text, outside the row of #88. It never says "in the lab" while there is one. Then every message about where work went, today's and future ones, is seen with no new case.

### 3. The offer to recover is used up by a page that breaks twice (B) [2h]
**Real, run.** Unsaved work, reload, and the page breaks again before the offer is read: a document that breaks the page, or a translator that is still on. `recover()` has already turned the pending copy into a snapshot. The notice says "in the lab". After the next reload nothing is offered. So «al recargar podrás recuperarla» was untrue. `main` uses the offer up in the same way (*read*), but promises nothing.

**Cure.** Showing the waiting messages (finding 2) covers it, since «Recuperar» is one of them. Also drop the promise from the text.

### 4. "Only in this window" with no work at all (B) [2c]
**Real, run.** With an empty lab the open typeface is the placeholder. If the page breaks there, the design's table says "only in this window, download a copy", for a typeface nobody touched. The prototype says "there is a copy". The same can show for a moment if the first drawing breaks (*read*).

**Cure.** The placeholder counts only when it is unsaved or in hand, like any other. Do not use its name as a sign of work.

### 5. `copied` is set with no copy that a reload would offer (B) [2g]
**Real, run.** Steps: the lab is away; a drag is held for 400 ms or more, then ends; later the page breaks. The timer of the copy ran in mid-drag, when nothing was yet unsaved. `backUp()` then counts the pending copy as written without writing it. The notice says that there is a copy to recover; there is none under `open/`, and `beforeunload` does not ask. With the lab back, a reload offers nothing (*read*).

The design's text cures the break itself (copy at once as it catches). The prototype does not do it. It is S15 of L0h-2, seen from another side.

**Cure.** Set `copied` only when the pending copy was written, or there is nothing unsaved and nothing in hand. Test: this list, without a break, and `beforeunload` must ask.

### Smaller ones
- **Two works, one download** (*read*): with a typeface and a piece both only in this window, «Descargar copia» gives the typeface alone. The piece is lost on reload. The button must give both.
- **"Aún no" where it never will be**: read-only [2k], a refused save [2d], a band waiting for a choice [1b, 1c]. The copy is there and is offered, so nothing is lost, but nothing says that the lab refused it, or why. The first two have a cause in the store (`unsaved.why`).
- **"Guardando lo último…" can stay for ever** if the browser never answers the write (*read*). Give it a limit, after which it is "only in this window".

---

## Wrong on a reachable path

### 6. «Reintentar» on the export view does nothing, and neither does going away and back (B)
**Real, run in Chromium.** The file is refused once. The network returns. «Reintentar»: broken, and no new request. Another view and back: still broken, no new request. Only a reload works. Section 4 says "Going to another view and back draws it again", which is not so in the one case that was proven. The author suspected the button; it is the button's main use.

**Cure.** Do not keep a failed import: the view asks for its file again each time it is mounted after a failure. Test in `Guard.test.tsx`: an import that fails once, then works.

### 7. If saving cannot start, the page works and saves nothing (A) [5a]
**Only a misuse today**: I made `startPersistence` throw by hand and found no way for a person to do it. But the change is for the worse. On `main` the page goes blank. With `attempt` it draws, takes edits, keeps no copy and sends nothing, and only the console knows.

**Cure.** `attempt` is right for the stops, and for the preview and the judge. If saving or the piece's autosave fails to start, show the notice of B; until B is there, let it throw.

### 8. A slow read-only lab is taken for one that can be written (C) [7a]
**Real, run.** The search now finds a lab whose `/health` takes 4 s, but the reconnection asks again with 2.5 s and takes no answer for "not read-only". An edit is sent and refused with 403; then the page learns it. Nothing is lost. Today such a lab is found only at the start, with the same mistake.

**Cure.** The search already has the answer: pass it on to the reconnection.

---

## Minor
- **C and a refusal to leave the piece.** C ends the search also after a refusal by hand, and a broken page has no «Reintentar». With a full browser and a piece of no typeface, the lab is then not looked for again. The notice says "only in this window", which is true.
- **C, late answers** (*read*). A `/health` answer up to 10 s old can start a reconnection after the lab went away again. It fails and searches again.

---

## The nine points

1. **An agent saves while the page is broken.** Safe. Nothing unsaved: its version comes in [1a]. Unsaved work: nothing is sent, before or after an outage [1b, 1c]; after the reload «Recuperar» raises the band and sends nothing [1e]. A band is owed that the page cannot show, and saving stops until the reload; the notice should say so.
2. **The four states.** Findings 2 to 5. A full browser is told rightly [2e, 2i].
3. **Starts before React, never stops.** Holds. Development, *run* in Chromium: one start, one line of events. A change in `persistence.ts`, `page.ts`, `open.tsx` or `App.tsx` reloads the page; one in `Guard.tsx` or a view does not. The tests do not share a saving that nobody stops: drawing `App` no longer starts one (only one test of `Foot` draws it, and it sets its own state), and `safety`, `any-order` and `LetteringText` start and stop their own (*read*). `pagehide` and two tabs: *read*, no change from `main`.
4. **A document that breaks the page.** I found none that the lab accepts: of 11 odd ones it refused 7 and the other 4 drew. If there is one, the way out is the address, and it works under the notice [2f], but a person must know the id. The bin and the list cannot be reached. Saving does not make it worse: since #87 `main` also sends that edit. Cheap way out: the notice lists the other typefaces, which the store already has. That is new, so it is for the owner.
5. **The stops.** The order is right. The piece's stop sends the piece that is open, under its own project; the one before was settled when it was left. Only tests stop a page.
6. **The guards.** Finding 6. An error in a press or a promise does not break the page. If the notice throws, the window is blank and saving goes on. No loop: only a press draws again (*read*).
7. **C on #90.** Holds. The patch meets one conflict, in the search. Resolved with `about: 'lab'` on the new notice: types clean, `safety` 129 and `open.test.tsx` 4, 0 fail. `settle('lab')` in `goOffline` stays as it is. Without the key, the notice would outlive the next outage.
8. **The cut and the order.** A before L0h-2 is right. A and B apply to #90 with no conflict, so A can be built beside it. **B should wait for S15, or bring it** (finding 5). `loadLettering` straight after A (finding 1). I did not look at the release design.
9. **The texts.** Next section.

## The texts: one sentence is enough

Untrue as they stand: "in the lab" (2, 3), "you can recover it after you reload" (3, 5, and for a typeface that was deleted), "only in this window" with no work (4).

One sentence, with a place:

> Algo falló al dibujarla. Lo último que hiciste está en {el laboratorio · este navegador · esta ventana}.

- «Descargar copia» and «Recargar» always there, so no sentence has to say when to use them.
- "Being saved" needs no text: until the copy is written, the work is in this window, and that is true.
- What needs more words is already written in the messages that wait, shown under it (finding 2).

Seven new texts become four: the title, this sentence, «Recargar», and the one for a view.

---

## Not checked
- The whole suite, Windows, Safari, Firefox, a real translator, the back and forward cache.
- Finding 1 in a browser: only in bun, with the order of the two answers set by hand.
- A page break in the middle of the pen's path; the focus and the screen reader.
- `ghost`, `any-order` and `persistence` tests: I did not run them again; the author did.
- The "being saved" state and `uncopied`, which the prototype does not have.
- The design of the blocked release.
