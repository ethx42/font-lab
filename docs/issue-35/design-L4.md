# L4: a field may hold what the document cannot

Base: `main` at `577360d`, merged into both branches. Three pull requests built, L4a, L4u and L4b; one ready in patches, L4m; four designed, L4c1 to L4c4. Paths are relative to the repository root. "Today" and the line numbers of the tables are those of `ec07bf2`, where the defect was studied.

**Decided.** The owner approved the six decisions as recommended; see "Decisions". The owner also approved the rule for Ctrl+Z and the undo message with its two texts. The branches are built with the fourth revision; the patches to add are in "Fifth revision". For Ctrl+Z in the Criadero the owner chose (a), one order for everything: it is L4c, below.

## L4c, second revision: one undo order, the Criadero included

After the attack on the first revision, which is kept in `design-L4.before-L4c-r2.md`. Every must and every should is in. The structure is the same; its edges changed. Nothing of L4c is built.

The owner chose (a): Ctrl+Z takes back the last thing done, everywhere, the Criadero included.

### The pull requests, in order

| | What | Kind | Base |
|---|---|---|---|
| **L4m** | «Deshacer» in the message of an agent's save undoes that save and nothing else | Visible: mends a fault, no text changes | `main`, once #40 is in |
| L4a, L4u, L4b | As built. L4b is `644c62c` and what is being merged on top | Visible, approved | as they are |
| **L4c1** | The structure. First its 12 tests, which pass on today's code | Internal | L4b |
| **L4c2** | The Criadero joins, and the values of the view stay in the order | Visible: waits for the owner | L4c1 |
| **L4c3** | The pen joins | Visible: waits for one text | L4c1; best after L4c2 |
| **L4c4** | One «Deshacer» for the other messages | Visible: two texts go | L4c2 and L4m |

| Reverting | Returns | Goes first |
|---|---|---|
| L4m | The fault | L4c4 |
| L4c4 | The two messages, and the button that may do nothing | nothing |
| L4c3 | The button undoes the last edit with the pen down | nothing |
| L4c2 | Ctrl+Z goes back a generation in the Criadero; the button does something else | L4c4 |
| L4c1 | L4b as it was | the three above |

Nothing is written to disk by any of them.

### What changed from the first revision

| Finding | Now |
|---|---|
| Must 1 | "In view" is asked of the stores only, with its table. What is mounted does not count |
| Must 2 | `step` ends the gesture first and then chooses by the clock. No `Infinity` |
| Must 3 | L4c1 starts with 12 tests of what nothing holds today |
| Should 1 | A session is kept by its document, not by a count of eight |
| Should 2 | A new litter ends the redo of the document it was made from |
| Should 3 | A track cannot exist without its name in the registry, nor a step be written by hand. Compiled |
| Should 4 | The pen has a redo, and answers alone while a path is in hand |
| Should 5 | A run of ⌫ is one step |
| Should 6 | The values of the view stay in the order from L4c2 on, not L4c1 |
| Should 7 | Names by the audit; the Criadero's steps are told |
| Should 8 | L4m, with its patches |
| Note | The guard compares the document object itself. L4c2 is three pull requests |

**Mistakes of the first revision:** eight sessions were called enough; the existing tests were called proof; and it said that the Criadero's steps were told in one place and not in another.

### What exists today

On `main` with L4b. "Told" is the message «Se deshizo: …».

| Stack | Where | What a step holds | Who adds | Limit | Ends when |
|---|---|---|---|---|---|
| Typeface | `lib/store.ts`, `past`, `future` | The whole typeface from before, by reference | `edit`, `endGesture`, `replaceProject` (accept, someone else's save, the server's version), `recoverSnapshot`, `backToSaved` | 300 | Another typeface is opened |
| Piece | `lib/lettering.ts`, the same names | The whole piece from before | `edit`, `endGesture`, `replacePiece` | 200 | Another piece or typeface is opened |
| View | `lib/view.ts`, `views` | Tester values, weight and axes: before and after | `setTester`, `setLocation` | 100 | Any change of the typeface, another mode, section, master or typeface |
| Generations | `lib/criadero.ts`, `gens`, `at` | Not steps: a row of generations and where one is | `breed`; `go` moves | none | A new litter from an earlier generation drops the later ones, for good |
| Child applied | `lib/criadero.ts`, `applied` | The last one | `applyCriadero` | 1 | Used, or another is applied |
| Pen | `lib/drawing.ts`, `draft` | The path not finished yet | Each click | none | The path is finished |
| Text being typed | The browser | Its own | Each key | the browser's | The field is left: then one step |

`reroll`, `setLevel` and `toggleLock` write over the generation. After «Nueva tirada» the litter from before cannot be reached again.

| Control | In general | In the Criadero | With the pen down |
|---|---|---|---|
| Ctrl+Z | `step('undo')`. Told if it is the document | A child just applied, else one generation back, in silence | Takes the last point off |
| Ctrl+Shift+Z | `step('redo')` | One generation forward, or nothing | Redoes the typeface, under the path |
| Ctrl+Y | `step('redo')` | `step('redo')`: not the same as Ctrl+Shift+Z | the same |
| Buttons and palette | `step`, named by `nextStep` | The same: not the same as the keys | The same: they undo the last edit, not the point |
| ⌫ | The mode's own | One generation back | Takes the last point off |
| «Deshacer» in a message | Five copies of one idea. The one of an agent's save undoes whatever is last | | |
| Ctrl+Z in the enlarged view | | Swallowed; the button works | |

The Criadero is one case of a general fault: each part answers the key by itself, and the button asks somebody else.

### The structure

**Each part of the dashboard keeps its own track of steps, and one clock puts them in order.** Undo takes the most recent step among the tracks in view; redo, the one undone most recently.

```ts
// lib/steps.ts: imports nothing. The only place that makes, takes back, brings again and limits a step.
export type PartName = 'typeface' | 'piece' | 'view' | 'breeding' | 'pen'
declare const made: unique symbol
export type Stamp = { readonly label: string; readonly n: number; readonly [made]: true }   // only this file can make one
export type Steps<S> = { past: readonly (S & Stamp)[]; future: readonly (S & Stamp)[] }
export const track = <S>(part: PartName, limit: number) => ({ did, undone, redone })        // the clock is inside

// lib/history.ts: what the keys, the buttons, the palette and the messages ask.
type Part = {
  inView: () => boolean                       // of the stores, never of the screen
  next: (way: Way) => Stamp | undefined
  move: (way: Way) => void
  told: boolean
  subscribe: (heard: () => void) => () => void
}
const PARTS: Record<PartName, Part>
```

**`step(way)`**, whoever asks:

1. The pen, if a path is in hand. No other part answers then, either way.
2. The gesture of the document in view is ended. If it left a step, that is the newest. **If it was refused, the press ends there**, with the message of today. If it changed nothing, it goes on.
3. If the Criadero is in view and has not caught up with its document, the press does nothing.
4. Of the parts in view, the one whose `next(way)` has the highest `n` moves. Then it is told, if `told`.

**`nextStep(way)`** makes the same choice without moving anything. With a gesture that did change something, it gives that gesture's name. The keys, the buttons, the palette and the tooltips use only these two.

- **A step is data, not a pair of functions.** It holds the part as it was. To undo is to change places with what is on screen, so undo and redo are one operation and nothing old is captured in a closure.
- **Each document keeps its steps in its own store**, written in the same `setState` as the document. No screen shows one without the other.
- **A new step ends the redo of its own track, and of what it was made from.** A value of the view is made from nothing: undo a stem, look at another weight, redo, and the stem comes back, as today. A new litter is made from the document on the table, so it ends the document's redo. Going between generations makes nothing, so it does not. There is no case for "an applied child": in `turn`, what decides is whether the generations changed or only the place among them.
- **To add a kind of step:** a name, an entry in `PARTS`, a `track(name)` in its store. No key, button, palette or help sheet is touched.

**What the compiler asks for.** Compiled with the types above:

| Case | Compiles |
|---|---|
| A name without its entry in `PARTS` | No |
| A store that makes a track with a name nobody registered | No |
| A step written by hand with `n: 0` | No |
| An entry whose `next` never answers | Yes: held by a test that makes one step in each part and asks for it |

`past: []` still compiles, so the existing tests can go on emptying a history.

### In view

One function of the stores' state for each part. The screen of a mode stays up to 206 ms after leaving it (the attack), so being mounted says nothing.

| Mode | Typeface | View | Piece | Breeding | Pen |
|---|---|---|---|---|---|
| Glifo | yes | yes | no | no | if a path is in hand |
| Variaciones, Criadero closed | yes | yes | no | no | no |
| Variaciones, Criadero of the typeface open | yes | yes | no | yes | no |
| Tester (any section) and the other modes of the typeface | yes | yes | no | no | no |
| Composición, Criadero closed | no | no | yes | no | no |
| Composición, Criadero of the piece open | no | no | yes | yes | no |
| Composición, with «Componer con…» open or no piece | no | no | no | no | no |

- **With a proposal in preview**, breeding is not in view. The typeface and the piece are, as today.
- The Criadero of one space never counts in the other: `open` has to be that of the mode.
- A section does not change who is in view: it ends the steps of the view, as approved.
- **The test that fails if somebody goes by what is mounted:** with the Criadero of Variaciones on screen and one litter made, set the mode to Composición in the store and, before React draws, ask `nextStep('undo')` and press Ctrl+Z. The answer is the piece's step, and the generations do not move.

### The Criadero's steps

**What changes the litter on screen is a step. Choosing a child is not**, as choosing points or a letter is not. A step holds `{ gens, at }` from before: references, no litters.

| What is done | Step | Undo | Ends the document's redo |
|---|---|---|---|
| A new litter | Yes | The parent litter, with the chosen ones still chosen. If it had replaced later generations, they come back | Yes |
| «Nueva tirada», the amount of change, what is held | Yes | The litter from before | Yes |
| Going between generations (⌫, «Atrás», the breadcrumb) | Yes. **A run of them is one step**, from where it began; none if it ends there | The generation where one was working | No |
| Choosing, enlarging, opening, closing, proposing | No | | |
| Applying a child | A step of the document, as today: «Criadero G0 #2» | The document goes back, and its session returns as it was | It is one |
| Weight or any value | A step of its own part | | No |

- **A run** goes on while the last thing done anywhere is a move between generations, which is to say while its `n` is that of the clock. After ⌫⌫⌫, one Ctrl+Z returns to where one was working.
- **Redo** brings back the same litter, drawn from the same parents and seed. The attack bred again in three typeface libraries and two kinds of piece and got the same children.
- **Told: yes, all of them.** L4u's rule is that every undo and redo says what it did. The exception for the view was approved because the value changes under one's eyes. Here one litter looks much like another, and "it went back" is not seen at a glance. The pen's point is not told: it is in hand, like a letter being typed.

**Sessions are kept by their document.** The first revision kept eight, as `left` does today. Now the session hangs from the document object it grew from, in a `WeakMap`, and a step holds that object.

- **What it guarantees:** while a step to undo or redo can still bring a document back, its session is there.
- **The bound that follows:** the sessions that can be kept this way are no more than the documents in the history: 300 steps and the one on the table for a typeface, 200 for a piece.
- **What frees one:** its document leaves the history. That is, at the limit, when its redo ends, or when another typeface or piece is opened. No code does it.
- The eight most recent by content stay as today, for the way back to another piece. Only those are counted.
- Every new object of the same document is hung from the same session when the Criadero sees it, for instance after a save.

A model was run with the document, its sessions and the view: undo to the beginning, comparing every screen, then redo to the end.

| Sessions kept | Walks | Actions in each | Walks that lost something |
|---|---|---|---|
| By their document | 20,000 | 14 | 0 |
| By their document | 2,000 | 60 | 0 |
| Eight | 2,000 | 60 | 1,421 |

In all of them the redo of a child is gone after a new litter, and is still there after a look at another weight and another generation.

| What crosses | The steps |
|---|---|
| A save of one's own | All stay |
| An agent's save | It is one step of the document, with its name. If it changes the letters, the Criadero starts over, as today; undoing it brings the session back |
| Another typeface or piece | The document's are emptied. Its last eight sessions stay |
| Closing the Criadero; another mode | They stay, and answer when it is in view again |
| A reload | None stay, as today |

### The guard

The Criadero follows its document in a React effect. The attack ran it in development: the session had caught up before the browser's next task four times out of four. The guard is for the case nobody has seen.

- `syncCriadero` keeps the document object it was made from. While that is not **the same object** as the one on the table, `step` does nothing and says nothing. Not a revision nor a flag: those can match by chance.
- **It cannot wait for ever.** Both kinds are rebuilt whenever that object changes, also after a save. One state had to be added: a piece that can no longer be bred, whose screen is a sentence. That screen syncs too, with no kind; then breeding is not in view and Ctrl+Z is the piece's.

### The pen

- A point taken off is kept in `off`, and redo puts it back. A new point empties `off`.
- While a path is in hand, no other part answers. With nothing in `off`, redo does nothing and its button is grey.
- Taking off the last point ends the path, as today, and the parts of the mode answer again. That path cannot be redone.
- ⌫ and Delete stay in `glyph/useKeys.ts`. Its Ctrl+Z line goes.

### The values of the view, from L4c2 on

The fourth revision says: *"The last thing" ends with the next change of the typeface (an edit, an undo, a redo, an agent's save)*. In L4c2 they stay in the order (question 1). They still end with another mode, section, master or typeface, and when the lab moves the weight.

- `began`, the special case of the sixth revision, goes: the open visit is simply still in its track.
- A step of the view puts back only the axes that the typeface still has.
- **Three assertions of `history.test.ts` are written anew**, each saying more than before:

| Test | Today | With L4c2 |
|---|---|---|
| What ends the steps of the view, rows "typeface change" and "undo from a message" | the step is gone | It is still there, below: undo gives the edit and then the value |
| The same, for redo | not asked | After taking back a weight and editing the typeface, redo still offers the weight |
| A visit already over when the typeface changed | no step left | Undo to the end gives each value in turn: 70, the save, 60, the save, the first one |

### Which document, which revision

- **Which document:** the track lives with it. Opening another empties it in the same `setState`.
- **Which revision:** not kept, on purpose. A step is not a patch to put on whatever is there; it holds the whole document. Another version that arrives is itself a step, and to get to what was before one goes through it. The attack followed it in Chromium: each undo is saved on the revision the lab has now.
- **L0f's content mark is not used here.** It answers another question: whether the lab's file is the one this work was made on. The save, the accept and `meet` ask it. If L0f lands first, its new ways of replacing a document add their step with `did`.
- The price, as today: one cannot take back an older edit of one's own and keep an agent's newer one.

### Agents

Agents work through the HTTP API and the MCP tools and never see this history: it is one person's, at one window. Their change arrives as one step with its name; with something unsaved it is the conflict notice, as today.

**No tool and no event needs the description of a step, so none is added.** What agents do read is the history of revisions, where an undo is saved as «Deshacer: …»; two of the 12 tests hold that. For agents that work on the code, there is one place to add a kind of step and a compiler that asks for it.

### Why not the others

| | How it does | Verdict |
|---|---|---|
| (i) One list of typed steps (the command pattern) | The order is given, but a new step ends every redo: undo a stem, look at another weight, and the stem is lost. It works today. The list then needs rules for redo by part, limits by part, taking a step out of the middle, and closing a session | Right order, wrong shape |
| (ii) A stack of stacks, the one in focus answers | It is option (b) | Not what the owner chose |
| (iii) A stack for each mode, merged by the time of doing | The Criadero of Variaciones and the typeface share a mode. And by the time *done*, redo goes wrong: undo A, do B, undo B, redo must bring B | The base, with two corrections |
| **A track for each part, one clock, stamped each time a step moves** | The order of (i), and each part keeps its limit and its redo. `past`, `future` and `views` keep their names | **Yes** |

It holds because parts do not overlap: no step writes what another part holds. That is the condition for a new part, and has its test.

### Texts

The owner's page is `owner-L4c-texts.md`, with every text, its id and its English. The rules followed:

- **No «G2» in a step's name.** `breeding.edit.step` in `docs/copy-audit/decisions/web.json`: "G, # and × leave it". The short form is only for the breadcrumb (`breeding.generation.short.label`).
- **«Nodo», not «punto»** (`glossary.md`, "point"), as in the decided `app.shortcuts.deleteLastPoint.label`.
- **«Tirada» is out** (`names.md`, the row of Set; Generation; Variant; Parents).
- **A comma, not a second colon**, before the generation, since the name follows «Se deshizo:», and as `breeding.edit.step` writes it.
- **«Aplicar» takes the decided `breeding.apply.button.hint`**, which names no key: after a weight, Ctrl+Z gives back the weight first.
- **A step takes its words from the button that makes it**, by the same key, and a group from its own label (`parameters.group.stroke.label`: «Grosor y contraste»). Nothing is written twice, so step and button change on the same day. Until the catalog arrives, both read as the button does today.
- The decided `breeding.undo.blocked.toast` has no use any more and leaves the audit.

### Cost

| | Measured |
|---|---|
| A session of six generations | 0.9 to 1.6 kB. A step holds references |
| A litter | Not in the history. Read from the cache in under 0.1 ms; bred again, 1.5 to 2.3 s here on a loaded machine, in slices of 8 ms |
| A step of the typeface | As today: the letters not touched are shared |
| Choosing the step | 0.002 ms in the model |
| Renders | The bar and the palette draw again only when the name of the next step changes |

**Limits:** 300 typeface, 200 piece, 100 view, as today, and 100 for each breeding session. The oldest goes, without a word. One part never pushes out another.

### Files

| Part | File | Change |
|---|---|---|
| L4c1 | `apps/web/src/lib/steps.ts`, new | Types, clock, `track` |
| | `lib/store.ts`, `lib/lettering.ts`, `lib/persistence.ts` | The thirteen lines that write a step by hand go through it. `endGesture` answers whether it was refused |
| | `lib/view.ts` | Its steps are stamped; the rest as it is |
| | `lib/history.ts` | `PARTS` with typeface, piece and view; `step`, `nextStep`, `useNextStep` |
| | `components/TopBar.tsx`, `components/CommandPalette.tsx` | Both read `useNextStep`; the fork for lettering goes |
| L4c2 | `lib/criadero.ts`, `modes/Criadero.tsx`, `modes/Lettering.tsx` | The track, `turn`, sessions by document, the guard; Ctrl+Z out of `useCriaderoKeys`; the enlarged view lets it through and closes when the litter or the session changes |
| | `lib/criadero-fuente.ts`, `lib/criadero-lettering.ts` | The document each kind was made from |
| | `lib/view.ts`, `lib/history.ts`, `components/Chrome.tsx`, `docs/copy-audit/` | Values stay in the order; breeding in `PARTS`; the bar below; decisions |
| L4c3 | `lib/drawing.ts`, `modes/glyph/useKeys.ts`, `lib/history.ts` | `off`, and the pen in `PARTS` |
| L4c4 | `lib/way-back.ts`, `lib/drawing.ts`, `lib/criadero.ts` and its two kinds | They use L4m's `wayBack` |

**L4c4, one difference between messages.** «agente actualizó…» tells something that happened: it stays without its button. «…aplicada a la pieza» and «ahora tiene contorno propio» say how things are: once undone they are false, so the whole message goes, as those of the letter do today.

One step of behaviour changes in L4c1, and it is a fault of today: with a gesture that changed nothing, undo takes back what the button names (must 2). It has its own test, seen to fail, and its own commit.

### Write these tests first

**L4c1, commit 1: what nothing holds today.** All pass on today's code. Each is one of the hand-made faults that went unnoticed.

| # | Test | What it pins | File |
|---|---|---|---|
| 1 | an undo of the typeface is still to be saved | `dirty` is true after `undo` on a saved typeface, and the autosave sends it | `lib/safety.test.ts` |
| 2 | someone else's save of the typeface is a step, and undo takes it back | `replaceProject` adds one step with its name | `lib/persistence.test.ts` |
| 3 | someone else's save of the typeface ends what there was to redo | `future` is empty | the same |
| 4 | an edit of the typeface ends what there was to redo | `future` after `edit` | `lib/history.test.ts` |
| 5 | an edit of the piece ends what there was to redo | the same, in the piece | `lib/lettering.test.ts` |
| 6 | a recovered copy is a step, and ends what there was to redo | `recoverSnapshot` | `lib/safety.test.ts` |
| 7 | «Volver a lo guardado» is a step, and ends what there was to redo | `backToSaved`, whole and for some letters | `lib/safety.test.ts` |
| 8 | the typeface keeps its last 300 steps | 301 edits, 300 undos, the first one stays; 299 also fails | `lib/history.test.ts` |
| 9 | a revision made by an undo says «Deshacer: …» | the message sent to the lab, which agents read | `lib/safety.test.ts` |
| 10 | a revision made by a redo says «Rehacer: …» | the same | `lib/safety.test.ts` |
| 11 | «Deshacer» in the message of an agent's save takes back that save | the button does something. Comes already with L4m | `lib/persistence.test.ts` |
| 12 | in Composición the undo and redo buttons name the piece's step | the title, with a step of the typeface also there | `lib/history.test.ts` |

They are listed here, not written, except number 11. Then the 16 faults are put back one by one: all must be caught.

**L4c1, the new code**, `lib/steps.test.ts` and `lib/history.test.ts`:

| Test | Today |
|---|---|
| A gesture that changes nothing, after a value of the view: undo takes back what the button names | takes back the typeface's edit |
| A gesture refused at its end: the press ends there | goes on to the step before |
| Undo A, do B, undo B, redo: B | no such file |
| Undo an edit, look at another weight, redo: the edit is back | passes: a guard |
| Random walks over the parts: every screen comes back | — |
| Each part of `PARTS` answers for a step made in it, and none writes what another holds | — |

**L4c2**, through the real keys, button and palette:

| Test | Today |
|---|---|
| **Apply a child, weight 650, Ctrl+Z: the weight; again: the child, and its session as it was.** In both Criaderos | the child goes first |
| The mode changed in the store with the Criadero still mounted | — |
| Every row of the table "In view" | — |
| At each state of a long walk, what the button names is what the key does and what the message says | differ |
| Two litters, another at random, more change, a group held: undone and redone in order | only generations |
| Back, another litter, undo: the later generations are there | lost |
| ⌫⌫⌫ and one Ctrl+Z: where one was. ⌫ and forward again: no step | — |
| Ten children applied in a row and undone: every generation is there | lost from the ninth |
| A child taken back, then another litter: redo never applies it. Then only a look at a generation and a weight: it does | — |
| A child taken back, Ctrl+Shift+Z and Ctrl+Y: applied again | nothing; Ctrl+Y does it |
| An agent saves between two generations, changing the letters and not changing them | — |
| Closed: Ctrl+Z skips the generations. Open again: it takes them | — |
| The document is another object and the Criadero has not heard: nothing, in silence. A piece that can no longer be bred: the piece's step | — |
| The enlarged view open: Ctrl+Z works and closes it | swallowed |
| 101 changes: 100 steps, and those of the typeface untouched | — |

Two lines of `criadero.test.ts` call `undoApplied`, which goes: they press Ctrl+Z. The first asserts the same. The second, at generation 1, expected nothing to be left; it will expect the new litter to be taken back.

**L4c3:** the button, the palette and the key take off the same point; redo puts it back; with nothing to put back, the typeface does not move; after the last point, Ctrl+Z is the typeface's.

**L4c4:** a child applied, then an edit, by each kind: no button. The child taken back with Ctrl+Z: no message. A weight set after applying: the button stays, and takes back the child.

**Mutations to write:** the stamp not renewed on undo, or on redo; the lowest `n`; a new step that ends every redo, or not the document's; going to a generation that ends it; a run that never closes; each cell of "In view"; the guard left out, or by revision; `told` turned round; each limit by one; sessions by count.

### Tasks by model

1. Sonnet: L4m from its patches. Haiku: checks. Opus, not the author: review.
2. Sonnet: L4c1 in three commits: the 12 tests; the gesture, test and change; the structure.
3. Haiku, after each part: both `tsc`, the whole suite once, `extract.ts --strict`, `identity.ts` against `main`, the 16 faults.
4. Opus, not the author: review of L4c1. Is there any other difference on screen?
5. Sonnet: L4c2 in four commits: tests; the Criadero; the values of the view; audit. Then L4c3 and L4c4, two commits each.
6. Opus, not the author: review in the browser. Targets: Ctrl+Z held down across applied children in both Criaderos; leaving the mode while pressing it; an agent's save at every point of a session.

**Risk.** L4c1 is medium, since it is the way of every edit; its 12 tests are what was missing. L4c2 is medium, for the session that follows the document. L4c3 and L4c4 are low. An estimate, not a count, without tests: 150, 220, 30 and 40 lines.

### Questions for the owner

1. Do the values of the view stay in the order after the typeface changes? *Recommended: yes.* If not, that commit is left out and the rest stands.
2. Can going back a generation be undone, a run of ⌫ as one step? *Recommended: yes.*
3. After taking back a child and making another litter, may redo still apply that child? *Recommended: no.*
4. The texts.

### Not in it

- **One order for the typeface and the pieces together.** In Composición, Ctrl+Z must not change a typeface that is out of sight.
- **Text being typed:** the browser's, as approved.
- **A history that outlives a reload, or a list of steps to click on.** The data would allow it. Nobody asked for it.
- **Undo in the lab, or for agents.** They have revisions and proposals.
- **The litters of the grid in Variaciones.** They could join as one more part.
- **Undo under a proposal in preview** still changes the document behind it, as today.
- **The judge's reference and the Trash.** Their «Deshacer» calls the lab.
- **The message «…aplicada a la pieza» in Variaciones.** Already decided (`breeding.applied.toast`).

**Run:** the model, the types, the sizes and times, L4m; and by the attack, what is said of it. **Read only:** the rest.

## L4m. «Deshacer» in the message of an agent's save

**Goal.** The button undoes the save its message is about, and nothing else.

**The defect, in `main` today** (run by the attack). An agent saves the typeface and the message «agente actualizó el proyecto (rev 3).» offers «Deshacer». The designer changes the x-height, then presses it: their change goes and the agent's stays. In a piece the button checks, but then it does nothing and does not say so.

**What the button does when that save is no longer the last step: it goes.** The message stays its time, without it.

- Not disabled: a grey button needs a reason, and that would be a new text.
- It comes back if the later change is undone while the message is still there, since it can do it again.
- What is being dragged counts as done after: letting go makes it a step, so the button does nothing.
- To undo the save under later changes there is Ctrl+Z, which goes through them one by one and says each.

**The change.** `wayBack(store)` in `lib/way-back.ts` remembers the last step of a store and answers `can`: whether it is still the last. The message asks it when it draws and again when pressed. It is the rule L4c4 uses for the other messages, so nothing is done twice; the steps of L4c1 are compared in the same way.

| File | Change |
|---|---|
| `apps/web/src/lib/way-back.ts`, new | `wayBack` |
| `apps/web/src/lib/persistence.ts` | The typeface's message uses it |
| `apps/web/src/lib/lettering.ts` | The piece's too, instead of its own check |
| `apps/web/src/lib/store.ts` | `can` in the type of a message's action |
| `apps/web/src/components/Chrome.tsx` | The button is drawn only while `can`; actions without it are as before |

**Base.** `main` with #40 merged. Written and tested on `47f85f7`, the head of `l3a-trash-holds-ids`, which holds `main` at `5a5a86d`. It does not need L4a, L4u or L4b. L4u also adds a field to the type of a message, so one line may conflict there: keep both.

**The tests that fail first**, 3 of 27 in two files:

| Test | File | Today |
|---|---|---|
| … and nothing else: not an edit made after, nor one in hand, nor a step of another typeface | `lib/persistence.test.ts` | the edit is undone |
| of two saves by agents, each message answers for its own | the same | the first undoes the second |
| the message keeps its «Deshacer» while that save is the last step, and stays without it after | `modes/Lettering.test.tsx` | the button stays |

A fourth, «Deshacer» takes back that save, and is saved, passes today: it is number 11 of the twelve.

**Patches:** `L4m-tests`, `L4m-change`, `L4m-audit`, each with `git apply --index`, one commit each. With the change 27 pass in those two files. A first run of five files with the change gave 207. Seven mutations: six caught; the seventh got one more assertion, which catches it. `tsc` is clean. The audit moves the decision of «Deshacer» to its new place: the strict list has no row of `web` and `reconcile.ts --check` gives the same 4 rows. Run `extract.ts` and `reconcile.ts` after the patch. **Not run:** the browser, the whole suite.

**Texts.** None new and none changed. What is seen: the button goes when it can no longer do what it says.

**Tasks by model.** Sonnet: the three commits. Haiku: both `tsc`, the whole suite, the audit. Opus, not the author: review in the browser with a real agent's save, typeface and piece.

**Risk.** Low: five files, nothing on disk. If the check were wrong, the button would be missing, and Ctrl+Z still works. **Way back.** Revert it; L4c4 first, if it is in.

## Sixth revision

Base: `80c7c47`, L4b without the three Criadero commits. Patches `L4b-r6-tests` and `L4b-r6-change`. They were written against `bb9bb39` and apply unchanged to `80c7c47` and to `b6e0f9f`, the same with `main` merged. No text changes.

- **Someone else's save in the middle of a visit** no longer brings an undone text back. When the typeface changes under an open visit, the steps go, but where that visit began is kept until the field is left. It is not kept for another typeface, mode, section or master, nor when the lab moves the weight. The step is of the view and holds no document.
- **The browser's undo is heard in `beforeinput`**, which comes before the change whatever the order of listeners. This also mends a fault of the fifth revision: heard in `input`, before React, the lab drew again and put the figures back, so undo did nothing in the axis value of the top bar.
- **Tests** of `history.test.ts`: 7 of 56 fail alone and 56 pass with the change on `80c7c47`; 7 of 64 and 64 on `b6e0f9f`. 17 of 18 mutations caught, run on `bb9bb39`; the one left gives the same result. What stays: text typed and left, then a save, then the browser's undo back in the field, is a later change of the text, so it is a step.

## Fifth revision

After the review of the built heads. Base: `l4u-undo-says` at `9fcf86c` and `l4b-other-fields` at `14e960a`. L4a does not change.

| Finding | What changed | Part |
|---|---|---|
| Must 1. The button named one step and took another | The name is read as the step itself is: a visit that is back where it began does not count | L4b |
| Must 2. An undone text came back | The caret keys, a click and the end of a selection no longer end a visit in a field where something is typed | L4b |
| The same, by another way (found here): typed, left, back in the field, browser's undo, left, Ctrl+Z: the text came back | The browser's undo, past what was typed in this visit, goes back into the visit before it | L4b |
| The keys and the button disagree in the Criadero | The button no longer promises the shortcut there. The rest is for the owner, below | L4b, patches of their own |
| Taking back an applied child said nothing | It says «Se deshizo: Criadero G0 #2.», in the Criadero of a piece and of the typeface | L4u |
| Two mutations survived | "Completar" and the limit of 100 have their tests | L4b |

### The rule, in one sentence

**While something is typed in a field, undo is the browser's there, and the lab's step is the difference between what the field held on arriving and what it holds on leaving: none if they are equal.**

The reviewer's fix does this and was kept. It lacked the third row of the table: there the browser takes back letters of an earlier visit. The window now hears the browser's undo before the field does, and opens the earlier visit again. That is one line in `endVisits`, and no field knows about it.

| Kind of field | What was checked |
|---|---|
| Sample text | Left arrow, Home, End, a click, a selection let go outside the field: one visit, one step. Undone inside: no step, and the button names the change before it |
| Pasted text | The same as typed |
| Composition (IME) | An arrow between syllables does not cut the visit. The browser takes it back in two presses, and no step is left |
| Number (Tamaño, Peso, Tracking, Interlínea) | Typed, caret moved, typed again: one step. Typed, then an arrow: one step with that arrow, since the arrow sets the number. The next arrow is another step |
| Axis value in the top bar | The step is right. The browser's own undo did nothing there in this revision; mended in the sixth |
| Slider and list | As before: each arrow and each drag is a step |
| Put back by hand in another visit | A step, as any other value |

**What stays.** Text typed, then Tamaño changed, then the text undone by the browser: that is a later change of the text, so it is a step, and Ctrl+Z outside brings the text back.

### The Criadero: a choice for the owner

**Decided since: (a).** What follows is the record of the choice. The three patches of (b) are out of L4b.

In the Criadero, Ctrl+Z goes back a generation, or takes back a child just applied in the first one. It is so on `main`. The undo button of the top bar takes back the last change: a weight, or a change of the typeface or of the piece.

| | (a) One order for all | (b) The keys stay the Criadero's |
|---|---|---|
| Ctrl+Z | The last thing done, a weight or a generation | A generation back, as now |
| The button | The same as Ctrl+Z, so it would also name generations | What it names, without promising the shortcut |
| Gain | One rule in the whole lab | Nobody has to learn anything again; it is built |
| Cost | Choosing a child, another draw, the variation and the locks are also things done: either they become steps too, or Ctrl+Z skips them. The button would leave generations, which today only the Criadero does. An estimate: a hundred lines and their tests, in a part of its own | One exception to the rule. Its keys are written in the bar below: «⌫ o CtrlZ atrás» |

**Recommended: (b).** In the Criadero a person goes back and forth between generations; the weight is something to look with, and it has its button. If (a) is chosen, leave out the three `criadero` patches.

**Built now**, since the tooltip was false: in the Criadero it says «Deshacer: Weight», not «Deshacer: Weight (CtrlZ)». The same for redo, for the palette, and for the Criadero of a piece. The button still does what it names. Both forms are the approved text without the part in brackets:

| Spanish | English | Id | Row |
|---|---|---|---|
| «Deshacer: {action}» | Undo: {action} | `app.undo.hint.criadero` | `web:components/TopBar.tsx:22ab461c` |
| «Rehacer: {action}» | Redo: {action} | `app.redo.hint.criadero` | `web:components/TopBar.tsx:2943f8c1` |

### Undo without the message

Every caller of the two undos was read. These are all the ways back that give no message of L4u:

| Way back | Why |
|---|---|
| A value of the view | See the next section |
| «Deshacer» in another message: a drawing action or "Completar", an agent's or another window's save of the typeface or of the piece, an applied child, a changed reference for the notices, a deleted typeface | The message with the button has just named the action |
| The browser's undo in a field | Its letters are in sight |
| Ctrl+Z with a path half drawn in Glifo: its last point goes | In sight. It is not a step of the typeface yet |
| A generation back or forward in the Criadero | Nothing is undone: it is another page of the session, in sight |

If an applied child cannot be taken back, its own message says why, as before. Accepting a proposal and switching typeface undo nothing: they end the steps of the view.

### Why a value of the view goes back without a message

For the owner: the message is there because a change of the typeface may happen out of sight, in a letter or a knob that is not on screen. A size, a tracking or a weight is written in the bar and seen in the text itself, so the change is its own notice. Someone who looks for the right size presses Ctrl+Z several times in a row, and a message each time would be noise and would wear out the one that matters. The missing message also says something: the typeface was not touched. I agree with the reviewer: leave it so.

### Screen changes, added to the lists

The lists per pull request in "What changes on screen" are complete with these: L4a 14 (29 px, measured), L4u 1 and 3, L4b 10, 11 and 13.

Measured by the reviewer: the first undrawn letter takes about 0.83 s to show on the branch and on `main` alike, and the next ones 35 to 50 ms. The field moves down 29 px once and keeps the focus and the text; on `main` it does not move. «(CtrlZ)», without a plus, is as on `main`.

### Patches

| Order | Over | Patches |
|---|---|---|
| L4u | `9fcf86c` | `L4u-r5-tests`, `L4u-r5-change` |
| L4b | `14e960a` merged with the new L4u | `L4b-r5-tests`, `L4b-r5-change` |
| Withdrawn: L4b, the button in the Criadero | the above | `L4b-r5-criadero-tests`, `L4b-r5-criadero-change`, `L4b-r5-criadero-audit` |

That merge has two conflicts, `apps/web/src/lib/history.ts` and `history.test.ts`. The resolved files are in `L4b-r5-merged/`. L4u needs no audit rows: its texts and ids are the same. Run `extract.ts` and `reconcile.ts` after each part.

| `history.test.ts` | Tests alone | With the change |
|---|---|---|
| L4u | 1 of 6 fails | 6 pass |
| L4b merged, before the patches | | 25 pass |
| L4b | 12 of 46 fail | 46 pass |
| L4b, the button in the Criadero | 1 of 47 fails | 47 pass |

The tests for "Completar", the limit, the arrow after typing, and the value put back by hand pass without the change: they hold what was already right.

- **More tests:** 159 pass on L4u (3 files) and 363 on L4b (18 files).
- **Mutations:** 21 on the new lines. 19 caught at first; two more assertions catch the other two.
- **Audit:** strict lists the 27 rows of `main`, and `reconcile.ts --check` the same 4, on both. `tsc` is clean and `identity.ts` equals the baseline.
- **Chromium:** 17 sequences of keys and focus on the built head and with the change, both Criaderos, and the 23 cases of the fourth revision again.
- **Not run:** the whole suite; Firefox, Safari, macOS; a real IME (the composition was sent by script); a real mouse on an open list; a real agent's save in the middle of a visit; the light theme.

## Fourth revision

After the review of the branches on `main`. Base: `l4a-draft-fields` at `b2c6691` and `l4b-other-fields` at `26c37ba`. There are now three pull requests: **L4a, then L4u, then L4b**.

| Review finding | What changed | Part |
|---|---|---|
| 1. Ctrl+Z after a value of the view undid, and saved, another change in silence | The rule below, and a message for every undo and redo | L4b, L4u |
| 2. The note hid which letters have no drawing | That strip is now above the bar, the last of the strips | L4a |
| 3 and 7. Two shapes the guard missed | `type="number"` is refused, and so is a name that the file also gives to something else. Added to the written list: a prop called like a setter of the same file, and the three correct shapes it refuses | L4a |
| 5. Five mutations survived | Three have a test now: a redo that comes from another field, a field typed back to its own word, and a note that takes clicks. Two need none: `width: max-content` is only looks, and the scan of the files cannot fail on a clean tree; the function it uses has its own test | L4a |

### The rule: Ctrl+Z takes back the last thing the person did

1. A change of the typeface or of the piece is taken back by the lab's undo, as before.
2. **A value of the view**, which no document holds, leaves a step of its own. Ctrl+Z takes it back, and Ctrl+Shift+Z or Ctrl+Y brings it again. The typeface, its revision and its unsaved mark do not change.
3. While something is typed in a field and the field has not been left, Ctrl+Z is still the browser's.

**The values.** Tester: «Texto de prueba» (typed, or chosen in «Textos…»), Tamaño, Interlínea and Tracking. The weight and any other axis: «Peso» in the Tester, and in the top bar the number, the track and the list of instances. The same weight is also chosen on the strip of Glifo, in "Completar" and with «Ver instancia» in the palette. A slider counts as much as its number.

**One step** is one visit to a field, one press of an arrow however long, or one drag of a slider. A visit that ends where it began leaves none. The steps are a stack of up to 100, not a single one: with two values changed in a row, one step would lose the first, and the next Ctrl+Z would reach the typeface while the person still expects their own value.

**"The last thing" ends** with the next change of the typeface (an edit, an undo, a redo, an agent's save), and when what shows the values goes: another mode, section of the Tester, master or typeface. It also ends when the lab itself moves the weight. Saving does not end it. Then Ctrl+Z is the typeface's again, and says so.

**Nothing of it is saved.** The steps live in memory and a reload drops them. The address of the page keeps the present values, as on `main`.

**The buttons and the palette do the same as the keys**, and name the step: «Deshacer: Tamaño (CtrlZ)» (⌘Z on a Mac), written as on `main`. Otherwise the button would promise Ctrl+Z and do something else.

**Where it is.** `lib/view.ts` holds the rule. The store records in `setTester` and in the new `setLocation`; `step` in `lib/history.ts` is what the keys, the buttons and the palette call. No field knows about it.

**The other rule considered:** Enter applies the value but does not leave the field, so the browser's undo still answers. It is a few lines shorter, but it only holds for Enter. After Tab or a click the focus is elsewhere, and for arrows and sliders the browser has nothing to undo. It would also bring back what `main` does: undo goes back through half-typed numbers (400, 47000, 470000). It does not give the guarantee, so it was dropped.

### The message (L4u)

| Spanish | English | Id | Row |
|---|---|---|---|
| «Se deshizo: Altura de x → 560 (Regular).» | Undid: Altura de x → 560 (Regular). | `app.undo.done.toast` | `web:lib/history.ts:aee2d6e7` |
| «Se rehízo: Altura de x → 560 (Regular).» | Redid: Altura de x → 560 (Regular). | `app.redo.done.toast` | `web:lib/history.ts:d8e3f1dc` |

**Approved by the owner.** «Deshecho: …» was the first idea. The catalog already says «Se deshizo: {action}» in the history (`history.undone`), so the message uses the same words. What follows is the name of the step, as in the tooltip of the button. "→ 560" is what was undone, not the value now.

It shows with the lab's other messages, at the bottom centre, for 4.5 seconds. The next undo or redo takes its place; other messages stay. With nothing to undo there is no message. A step of the view has none either, since the value changes in sight. A message that already offers «Deshacer» adds no second one.

**Why its own pull request.** It changes every undo in the lab, in the typeface and in Composición, and needs nothing from L4b. On `main` no undo says anything: not from the keys, with the focus on a slider, nor from the buttons.

### Three prices

- When the first letter without a drawing is typed, the strip appears above the bar about half a second later, and the field moves down 29 px (more where the strip wraps). The focus and the text stay. On `main` only the drawing moves.
- «Animar eje» leaves no step, and drops those there were. Ctrl+Z after it is the typeface's, with its message.
- After taking back a value and then a change of the typeface, redo brings back only the change of the typeface.

### Left for tasks of their own

- Once a child has been taken back with Ctrl+Z, the «Deshacer» of its first message, if still on screen, says that the piece changed. Read in the code, and the same on `main`.
- The note of a glyph and the number of a parameter, typed but not applied, are lost in silence on reload. Also on `main`.
- `useBlobUrl` in `apps/web/src/lib/hooks.ts` frees the old image's address before the new one is on the page: harmless errors in the console. Also on `main`.

### Patches

| Order | Over | Patches |
|---|---|---|
| L4a | `b2c6691` | `L4a-r4-tests`, `L4a-r4-change` (no audit rows) |
| L4u | the new L4a | `L4u-r4-tests`, `L4u-r4-change`, `L4u-r4-audit` |
| L4b | `26c37ba` merged with the new L4u | `L4b-r4-tests`, `L4b-r4-change`, `L4b-r4-audit` |

That merge has one conflict, in the imports of `TopBar.tsx`: keep both lines. The audit patches hold only decisions and reasons; run `extract.ts` and `reconcile.ts` after each.

| Part | Tests alone | With the change |
|---|---|---|
| L4a | 2 of 127 fail | 127 pass in 3 files |
| L4u | 2 of 3 fail | 197 pass in 7 files |
| L4b | 17 of 22 fail | 233 pass in 10 files |

- **Mutations:** 49 of 50 caught. The one left: the weight chosen in "Completar" has no test of its own.
- **Audit:** strict lists exactly the 27 rows of `main`, for the three. `reconcile.ts --check` reports the same 4 rows without a reason as `main` at `577360d`, all of the owner's new typeface; none is ours.
- **`tsc`** is clean for the three, and `identity.ts` equals the baseline.
- **Chromium:** 23 cases (the six values with Enter, Tab, a click and arrows) give the value back with the typeface and its revision untouched. The strips were measured in 48 cases: 1000, 1280, 1440 and 1920 px, both themes, one to three strips, with the field emptied and too long. The note covers nothing. The recovery and conflict strips were put up by script this time; the real ones were measured in the third revision.

## Third revision

After the independent review of the built branches (`l4a-draft-fields` at `b75865b`, `l4b-other-fields` at `403d6d5`).

| Review finding | What changed | Test |
|---|---|---|
| 1. The note hid buttons that still act | It hangs from the bar, below its last row, and never wider than the bar | a note is never over the controls of the bar… |
| 2. An emptied new piece shows no note | The behaviour is right. Point 6 of "What changes on screen" and the reason of `d7f5c316` in `unseen.json` are corrected | none: only texts |
| 3. Undo after Tab left half a word in the captions | Every field with a draft, from one place (below) | Ctrl+Z after leaving a caption with Tab…; the browser's undo that goes on into a field already left…; Ctrl+Z after leaving with Tab undoes the whole note, name or number… |
| 4. The guard's list was incomplete | The list names the missing shapes. It now catches a handler of another file and a custom hook in both forms, and `onBeforeInput` | what the check takes for a rule |
| 5. The release of an arrow had no test | It has one | beside a slider each press of an arrow is one step… |
| 6. "Too big goes to the end of the range" | True for the axis and Peso only. Tamaño, Interlínea and Tracking have no top, as on `main`: 9000 in Tamaño draws 9000 px | none: only texts |

**Where the note goes.** The review tried it in line with the field. In a 1000 px window, with a word of 40 letters, that note ran into the panel on the right and covered the heading «Trazado». Its place depends on the width of the list before the field, so no fixed width is safe. It now starts at the left edge of the bar and ends where the bar does. With a short piece name it is still under the field. The conflict and recovery strips are above the bar, so they move the field and its note together: measured with both real strips on screen at 1000, 1280, 1440 and 1920 px, nothing is covered. The strip «Sin dibujo todavía…» was right below the bar and lost its text under the note; the fourth revision moves it. The test holds the structure and the rules of the stylesheet; positions are held by the browser walk, since the test page has no layout.

**Undo, from one place.** While something is typed in a field, undo and redo are the browser's. On a list, or in a field nobody has typed in, they are the lab's. The field says which through `data-idle`, and `undoesTyping` in `lib/nav.ts` reads it. If the browser's undo goes on past what was typed and reaches a field already left, nothing changes there; the next undo is the lab's.

## Second revision

A second reviewer attacked the first version. The primitive stayed; these changed. The rest of the document is already up to date.

| Finding | What changed | Test |
|---|---|---|
| 1. With `l1b-piece-copy`, a dropped word came back | `L4-with-L1b.patch`: a visit that changes nothing leaves no step, revision, unsaved mark or browser copy. The rule is in `endGesture`, so every way of closing obeys it | a visit to the text that changes nothing leaves no trace… |
| 2. Another window counted as leaving | The gesture closes, the draft stays | going to another window is not leaving… |
| 3. A new piece's text dropped letters | It is a `DraftField` now, and so is its name | the text of a new piece keeps every letter… |
| 4. The glyph note lost the focus | New `DraftArea`, with a key that does not hold the note. The family data had the same fault on `main`: fixed too | the note of a glyph and the data of the family… |
| 5. A half-typed number mixed with an outside one | One rule for every field, below | a number half typed when another arrives from outside is never mixed with it; a change from outside is not mixed with what is typed… |
| 6. A save landing mid-visit left an empty step | The save's answer renews the start of the gesture | a save that lands while the field is empty leaves no step and no other save |
| 7. Arrows did nothing in some numbers | They work in all, Shift for the larger step; numbers are live where they were | a weight is typed whole…; the numbers of the Tester follow what is typed… |
| 8. Nothing stopped the next field | `raw-fields.test.ts` reads every `<input>` and `<textarea>` | a field with a rule is a DraftField, a DraftArea or a NumberField |
| 9. The over-limit note was spoken at each key | The text has no running count | the note is told once, and Escape closes only the field |
| 10. 19 mutations survived | All 19 are caught. None turned out to change nothing | see `l4-mutations.txt`, lines with `R:` |
| 11. A rename dropped the focus on `l1b` | The field's key is a seat that survives the rename | a piece that takes another name while its text is typed keeps the field… |

**Found on the way, also on `main`.** Type a word, press Tab, press ⌘Z. The focus is on a list, which the lab took for a text field, so the browser's own undo changed the text behind it: the piece became "n", with a gesture left open that is never saved. Seen in Chromium on `main`. Now ⌘Z on a list undoes the piece, and a change that reaches a field nobody is in closes at once. Tests: "Ctrl+Z after leaving with Tab…", "the browser's undo reaches a field already left…".

**The first version said that no conflict with the other branches was about behaviour. That was false**: finding 1 is one. See "Base and order".

### The rule for a change from outside

It is the same for texts and numbers.

1. While a field has a draft, it shows the draft. Only keystrokes change it.
2. A change from outside goes to the document at once. The field shows it when it is left, or when the draft is dropped with Escape.
3. What the person typed is applied whole, never mixed. It is a step over the outside value, so undo brings that value back. If nothing was typed after the outside change and the draft had already been sent, the outside value stands.

Consequences:

- A piece's text opens a gesture, so what an agent saves waits until the visit ends, as today. Then the lab looks for it.
- A field that is visited and not typed in shows the new value. In a number it is selected again, so the next figure starts a number.
- Going to another window closes the gesture and keeps the draft. When the draft is what the document already shows, it is dropped.

### Numbers: live or on leaving

**Decision: live where they are live today** (the axis value and the four of the Tester), **on leaving, Enter or arrows where that is so today** (beside the sliders, X, Y, margins, Grosor).

What each keystroke would draw:

| Field | Typing | The document gets, key by key |
|---|---|---|
| Axis value | 550 | nothing, nothing, 550 |
| Tamaño | 200 | nothing, 20, 200 |
| Interlínea | 1.45 | 1, 1, 1.4, 1.45 |
| Tracking | -15 | nothing, -1, -15 |
| Slider from 0 to 1 | 0.35 | 0, 0, 0.3, 0.35 |
| X | 412 | 4, 41, 412 |
| Margin | 48 | 4, 48 |
| Grosor | 1.25 | 1, 1, 1.2, 1.25 |

Live is right for the first group. The values change how a text is looked at, and the figures on the way are few or harmless. In the second group the figures on the way are valid and unwanted: every decimal beside a slider would first collapse the letter to 0, and a point would jump to X 4 and come back. In X, Y and margins each figure would also be a step in the history. The reason is those values, not the cost.

**Out of range, in a live number.** One too small may be the first figures of another, so it waits and becomes the nearest valid one on leaving. In the axis and Peso, one too big can only grow, so the end of the range applies at once; the field keeps what was typed. Tamaño, Interlínea and Tracking have no top, as on `main`. Empty, or a lone sign, gives the number back.

**No note for numbers.** Here I depart from the ruling: two of the three keystrokes of 550 are out of range, so a note would flash each time a weight is typed. The owner agreed.

## Goal

A person can type anything in a field, pass through any half-written state, and never lose a letter, a word, a number or the page for it. The document only ever receives values it can hold.

## The defect

`apps/web/src/modes/Lettering.tsx:132`:

```tsx
onChange={(e) => clean(e.target.value).trim() && edit('Texto', …, { transient: true })}
```

The input shows `comp.text`, the document. A piece may not have an empty text (`packages/lettering/src/schema.ts`), so the handler ignores the keystroke that would empty it, and React puts the last letter back. It has been so since the field was written (`59a3c4f`, 2026-12-21). The rule about the document is right; it was applied to what is being typed.

Verified in Chromium on `main`: Backspace on `nasqa` gives `nasq nas na n n n n`. Select all and Delete is refused too. Leaving the field then makes "n" the piece, with an undo step, and saves it.

**The class.** A field with one place for two things: what is being typed and what the document holds. It shows up in four ways:

1. A half-written value is refused, refilled or rewritten under the caret.
2. A half-written value becomes the document.
3. A value the schema refuses reaches the document.
4. A draft that nobody typed in, or that the person dropped, overwrites a newer value.

### Every field of `apps/web`

"Browser": seen in Chromium. "Test": seen in a test that fails on `main`. "Read": from the code only.

| Field | Where | Today | How checked | Class | PR |
|---|---|---|---|---|---|
| Text of the piece | `modes/Lettering.tsx:126` | Last letter cannot be deleted. `maxLength` counts UTF-16 units and the schema counts characters: 30 emoji are cut to 20. A pasted zero-width character reaches the piece and every save fails with 400. A dead key `´` is drawn before its vowel. A word typed back as it was leaves an empty undo step | Browser | yes | L4a |
| Pie: Entrada, Línea 1, Línea 2 | `components/LetteringInspector.tsx:188` | It can be emptied. **Pasting a zero-width character throws while drawing: the whole dashboard goes blank and unsaved work is lost** | Browser | yes, the most serious | L4a |
| New piece: text | `modes/Lettering.tsx:74` | It can be emptied. Same wrong count of characters. Full, it refuses keys | Browser | yes | L4a |
| New piece: name | `modes/Lettering.tsx:73` | A capital is rewritten and the caret jumps to the end | Browser | yes | L4a |
| Axis value | `components/TopBar.tsx:149` | Typing 550 gives 300, 800, 800. It cannot be cleared | Browser | yes | L4b |
| Tester: Tamaño, Interlínea, Peso, Tracking | `modes/Tester.tsx:221` | Clearing gives 0. `1.45` gives 145, `-15` gives 15, `0.05` gives 5 | Browser | yes | L4b |
| Sample word of Variations and of its Criadero | `modes/Variations.tsx:111`, `:52` | Deleting the last letter refills the default word | Browser | yes | L4b |
| Number beside every slider | `components/ParamRow.tsx:55` | Visiting it without typing writes the old number over one an agent saved meanwhile. **Escape keeps what was typed** (-0.060 became 0.330) | Browser | yes | L4b |
| X, Y and margins | `components/LetterFields.tsx:18` | The same two | Margins: test. The rest: read | yes | L4b |
| Grosor of the pen | `modes/glyph/Tools.tsx:39` | The same pattern | Read | yes | L4b |
| Note of a glyph | `components/Inspector.tsx:204` | A note changed elsewhere is not shown, and is overwritten on leaving | Test | yes | L4b |
| Carácter of Añadir glifo | `components/AddGlyph.tsx:55` | `e` followed by a combining accent keeps only the accent | Test | minor | L4b |
| Command palette, glyph search | `components/CommandPalette.tsx:121`, `components/GlyphRail.tsx:113` | The Enter that ends a composition runs a command or opens a glyph | Test; palette also in the browser with a made-up event | minor | L4b |
| Family name and the rest of the file | `components/Inspector.tsx:281` | Commits on leaving. Typing on after a window switch loses the focus | Read on `main`; test | yes | L4b |
| Colours, sliders | several | The control only gives valid values | Read | no | none |
| Tester and Rhythm texts, Starts, family of a found piece, notes to agents | several | Free text; may be empty | Read | no | none |

## Scope

**L4a** closes ways 1 to 3 for the texts of a piece: the reported defect and the blank page. **L4b** moves every other field of the table onto the same rule, with no new text on screen. The work of living with `l1b` is part of L4a.

Not in scope: why «Crear» is disabled is not said on screen; "Crear" with a repeated name. Both deserve their own task.

## Files

**L4a**

| File | Change |
|---|---|
| `apps/web/src/components/DraftField.tsx` | New: the one way a field with rules is typed in |
| `apps/web/src/lib/lettering.ts` | `typing(label, put)`, `saveByHand()`; `endGesture` looks for others' saves when nothing changed; a save's answer renews the start of the gesture |
| `apps/web/src/modes/Lettering.tsx`, `apps/web/src/components/LetteringInspector.tsx` | The fields use it; `clean` goes |
| `apps/web/src/App.tsx` | ⌘S closes the word first; ⌘Z on a list undoes the piece |
| `apps/web/src/styles.css` | Invalid border and note |
| `packages/lettering/src/visible.ts` (new), `schema.ts`, `liquid/style.ts`, `index.ts` | One source for "no invisible characters", and `typedText` for the limit |
| `apps/web/src/lib/dom.fixture.ts`, `modes/LetteringText.test.tsx`, `components/raw-fields.test.ts` | New: 28 and 2 tests |
| `scripts/copy-audit/lib/rules.ts`, `docs/copy-audit/**` | Audit |

**L4b**: `DraftField.tsx` (adds `DraftArea` and `NumberField`), `ParamRow.tsx`, `LetterFields.tsx`, `TopBar.tsx`, `Inspector.tsx`, `AddGlyph.tsx`, `CommandPalette.tsx`, `GlyphRail.tsx`, `modes/Tester.tsx`, `modes/Variations.tsx`, `modes/glyph/Tools.tsx`, the inventory, `components/fields.test.tsx` (new: 13 tests), and the guard's list of pending files, which becomes empty.

## Depends on

Nothing. See "Base and order".

## Write this test first

Each part has its `-tests.patch`. The new tests, before the change:

| Part | Over | Result | File |
|---|---|---|---|
| L4a | `main` at `4733d37` | `raw-fields` 1 of 2 fails; `safety` 2 of 96 fail; `LetteringText` does not load, because it imports `useGlobalKeys` | `l4a-main-failing.txt` |
| L4b | L4a | 2 pass, 13 fail | `l4b-main-failing.txt` |

With `useGlobalKeys` exported by hand, `LetteringText` loads: 2 pass, 26 fail (same file, second part). The tests that pass guard things already true. The first to write:

> a word deleted letter by letter goes to its last letter, and the next word is typed in the empty field

It mounts the real `Bar` with a small fake document, deletes `nasqa` letter by letter, expects the field to be empty and the piece to be `nasqa`, types `sol`, leaves, and expects one undo step.

## The change

### The primitive

```ts
type Reading<T> = { value?: T; near?: T; note?: string }        // what the document can take; what it gets if left so; why not as typed
type Gesture<T> = { send(value: T): void; hold?(): void; done?(): void }
<DraftField value read gesture live? />   <DraftArea … />   <NumberField value min max step live? onSet onStep />
```

The field shows its draft while there is one, and the document otherwise. The draft is never rewritten under the caret.

| When | Document | Field |
|---|---|---|
| Typing something it can hold | Gets it, inside one gesture | What was typed |
| Typing something it cannot hold | **Goes back to what it was before the typing** (`hold`) | What was typed, invalid, with the note |
| Leaving (blur) | The gesture closes: one step if something changed, none if not | The document |
| Going to another window | The gesture closes the same way | The draft stays |
| Enter | As leaving. On an invalid draft it does nothing, so the person can go on typing | |
| Escape | Back to what it was before the typing, for a valid draft too | The document, and focus leaves |
| Composing (accents, dead keys, IME) | Nothing until it is done; the gesture is already open, so nothing from outside lands under it | What is composed; Enter and Escape belong to the composition |

**Why "before the typing" and not "the last valid value".** The last valid value of a word deleted letter by letter is "n". Nobody meant "n": it is the reported defect moved to the moment of leaving. With `hold`, an empty field also has nothing pending, so every way of closing the gesture (blur, another window, another mode, closing the page, undo) gives the same result without a special case for each.

**A change under the field** follows the rule in "Second revision".

| Case | Result |
|---|---|
| Undo or redo by button | The click leaves the field, so the gesture closes first; then the step is undone. Inside the field the keyboard still undoes typing, as today |
| Proposal accepted | The click leaves the field; the accepted text shows |
| An agent or another tab saves while typing | It waits until the typing ends, as today. New: if the typing changed nothing, the lab looks for it then. Before, nobody did |
| Another piece, or another typeface | The field belongs to one piece (`key`): the draft goes with it |
| The field leaves the page mid-word | The gesture closes, so the piece is saved |

**Undo.** One step per visit to the field. Passing through empty adds none and loses none. A word typed back as it was adds none.

**Saving.** Unchanged: 900 ms after the gesture ends, never in the middle. An empty field saves nothing. ⌘S in the middle of a word closes it and saves it, once. With nothing to save it sends nothing.

**Accessibility.** The name stays «Texto». `aria-invalid` and `aria-describedby` appear only with a note. The note is a `role="status"` element that is always present, so it is announced when its text arrives, and once: the text does not change with each key. Colour is not the only sign: there is text. Focus and caret stay. After Enter or Escape, focus leaves the field, as in the lab's other fields.

**Numbers (L4b).** A comma is a point. Escape goes back to the number from before. Typing the number already shown is no change. Arrows add a step, and Shift the larger one.

**The guard.** `raw-fields.test.ts` fails on a raw field that does more than keep what is typed. A name it calls must be state of the same file. It cannot see: a rule inside a setter of a store, a field made with `createElement` or by a library, a component of the project whose rule is given where it is used, a `<select>` (it only gives valid values), an `onKeyDown` that refuses keys, what is listened to through a `ref`, `contentEditable`, a `maxLength` that counts otherwise than the document, and a `read` that says less than the schema.

### Is the rule "a piece has text" right?

Yes; keep it. `compose` and `renderSvg` accept an empty text without throwing, so the renderer is not the reason. The reasons are what it protects: a saved piece with nothing to draw, a proposal an agent could make by mistake, an export with nothing in it. The server and the MCP tools refuse it with the same schema, and no saved piece needs migrating. "Empty" is a state of the field, not of the piece.

### What changes on screen

L4a:

1. The text can be emptied. The border turns red and a note shows below the bar. The drawing goes back to the word from before.
2. Escape gives the word back, in the text and in the captions. Today it does nothing. Enter leaves those fields; on an emptied text it does nothing.
3. A text over the limit stays in the field, with a note, while the drawing has the first 40 characters. Today the field cuts it in silence.
4. An accent being composed is not drawn until it is done.
5. Two new texts, the only ones:

| Spanish | English (audit only) | Row |
|---|---|---|
| «Escribe al menos una letra. Si sales, queda «nasqa».» | Type at least one letter. If you leave the field, “nasqa” stays. | `web:modes/Lettering.tsx:d7f5c316` |
| «Caben 40 caracteres: el resto queda fuera.» | 40 characters fit: the rest is left out. | `web:modes/Lettering.tsx:e0f88c51` |

6. New piece: a full text no longer refuses keys, and has the note of the limit. Emptied, it shows no note: nothing would stay, and «Crear» is disabled. A capital in the name shows as typed, and turns lowercase on leaving. Enter leaves both fields and Escape undoes what was typed.
7. **Undo and redo work in every mode with the focus on a list**, or in a field of this kind that nobody has typed in. Today they do nothing there, or change letters of the field before.
8. **⌘S with nothing to save adds no revision.** Today it adds one. In the middle of a word it saves the word once.
9. A word typed back as it was leaves no undo step.
10. After going to another window, the half-typed text is still there.
11. Pasting invisible characters in «Pie» no longer blanks the page.
12. Ctrl+Z after leaving a caption with Tab takes back the whole word, in one step. Today it takes letters and leaves an extra step.
13. When the browser's undo has no more typed letters, one press may only move the focus to the field typed in before, changing nothing. The next one is the lab's.
14. «Sin dibujo todavía…» shows above the bar, below the other strips. Today it is below the bar. The field moves down 29 px when it appears, or more where the strip wraps, and moves back when the last undrawn letter goes. It keeps the focus and the text.

L4u:

1. Every undo and redo of the typeface or of the piece by the keys, the buttons or the palette says what it did. Today none does. Not told: a value of the view, the «Deshacer» of another message, and a generation back in the Criadero.
2. Repeated, the message is replaced, not stacked.
3. Ctrl+Z in the Criadero, right after applying a child, says so too: «Se deshizo: Criadero G0 #2.».

L4b:

1. Escape in a number drops what was typed. Today it keeps it.
2. A live number waits while it is too small. Today 5, on the way to 550, jumps to the end of the axis.
3. Arrows, with Shift, in the axis, the Tester and Grosor. A Tester number below its minimum goes to the minimum, and Peso stays within its axis.
4. The sample word can be emptied; meanwhile the default word is drawn and shows as the placeholder.
5. The glyph note and the family data show outside changes and keep the focus after a window switch. Escape drops what was typed.
6. **Enter in the axis value and in the Tester numbers leaves the field.** Today it does nothing. On arriving, by click or Tab, their content is selected, so the first figure replaces the number. Today it is added at the cursor.
7. Those numbers can be emptied and take a comma, a point and a sign. Grosor stays between 0.1 and 4 when typed.
8. In Añadir glifo, a letter and its accent typed apart are one character.
9. The Enter that ends a composed letter no longer runs a command or opens a glyph.
10. **Ctrl+Z after changing the sample text, Tamaño, Interlínea, Tracking or the weight (or another axis) gives back that value**, and redo brings it again, whether it was typed, moved with arrows, slid or chosen from a list. Today, in the field, it goes back through half-typed numbers; after Tab, a click or a slider it undoes the typeface in silence. The weight includes the strip of Glifo, "Completar" and «Ver instancia». These steps end with a change of the typeface, someone else's save, or a change of section, mode, master or typeface, and with «Animar eje». Ctrl+Z is then the typeface's again.
11. The undo and redo buttons and the palette name and take that same step. Today they always act on the typeface. In the Criadero the keys stay its own until L4c2.
12. Ctrl+Z after leaving the glyph note, a name or a number of the family or a parameter takes back the whole of it, from whatever field has the focus.
13. What the browser's undo took back inside a field does not return with a later Ctrl+Z outside it.

### Copy audit

`extract.ts --strict` passes for each part. L4a adds the two rows above and one word to a rule (`typing` beside `edit`: its label is a history message). The history label «Texto» and the caption's «Pie» go from two literals to one each, so two rows go: `6eeba656~3` of `Lettering.tsx` and `9318d4f6~4` of `LetteringInspector.tsx`. The rows after them shift by one. L4b adds none.

## Tasks by model

| Task | Model |
|---|---|
| Review `useDraft`, `hold` against the start of the gesture, and `typing.done` with #37's `catchUpLettering` | Opus |
| L4a: apply the tests, see them fail, apply the change, resolve the imports | Sonnet |
| L4b: field by field, each with its test | Sonnet |
| Browser walk, screenshots, second look at both themes | Sonnet |
| `tsc`, suite, `identity.ts`, `extract.ts --strict`, mutations | Haiku |

## Kind of pull request

Both change what the designer sees, so both wait for the owner's approval.

## Split

Three: L4a, L4u and L4b. L4u is small and touches every undo; see "Fourth revision". L4a is the report and the blank page, and can be read in one sitting. L4b touches eleven more places: a doubt there must not hold back L4a. L4b stands on L4a.

## Base and order

The first build, already done, for the record. **Base: `origin/main` at `4733d37`.** L4a stands on it and L4b on L4a. For each, a new branch and three commits, in this order:

| Commit | L4a, from `origin/main` | L4b, from L4a's branch |
|---|---|---|
| 1. Tests, which fail | `L4a-main-tests.patch` | `L4b-main-tests.patch` |
| 2. The change, and they pass | `L4a-main-change.patch` | `L4b-main-change.patch` |
| 3. Copy audit | `L4a-main-audit.patch` | `L4b-main-audit.patch` |

Each goes in with `git apply --index`. After commit 1 of L4a, `tsc` fails too: the tests import what commit 2 adds. The strict audit is right only after commit 3. If `main` moves first, leave the audit patch out: add the decisions of the two rows and the reasons in `unseen.json`, then run `extract.ts` and `reconcile.ts`.

The branches `l4a-draft-fields` and `l4b-other-fields` stand on `ec07bf2` and are left aside. L4 on the new `main` must be built from these patches: without the part that lives with `l1b`, a word dropped would come back from the browser's copy.

#40 `l3a-trash-holds-ids` touches the imports of `Lettering.tsx`. The second revision was tested with it (125 pass); this one was not. The inventory and its summary conflict every time: take either side and run the extractor.

## Rules and decisions

- A field never refuses a keystroke. It says why the document does not take it.
- The document never holds a draft. The schema stays the only judge; `visible` and `typedText` are derived from it or used by it.
- `maxLength` stays only where the schema also counts UTF-16 units (Pie: 48).
- No change to ids, knob keys, saved fields, server or MCP.

## Acceptance check

1. In a piece, delete the word letter by letter: the field is empty, with the note. Type another: it is drawn. One undo gives the first back.
2. Empty it and click outside, press Escape, change mode: the first word is there, with nothing to undo or save.
3. Paste a word with a zero-width space in Texto and in Pie: it is drawn and saved.
4. Type `é` with a dead key; type 45 characters; paste 30 emoji.
5. L4b: type 550 in the weight, 1.45 in Interlínea, -15 in Tracking; Escape in a slider's number.
6. Empty the text, go to another window, come back and paste a word: only that word is there.
7. With `l1b`: delete to one letter, wait a second, delete it, press Tab, reload. The first word is there and nothing is offered.
8. `bun run check`, `identity.ts` and `extract.ts --strict`.

## Proof

- **Tests.** L4a: 363 pass in 21 files (`l4a-passing.txt`). L4b: 208 pass in 20 files of `apps/web` (`l4b-passing.txt`).
- **On `4733d37`.** L4a: 174 pass in 4 files (`l4a-main-passing.txt`). L4b: 190 pass in 7 files (`l4b-main-passing.txt`). The six patches, in order, give the trees that were tested.
- **Third revision.** 18 of 18 new mutations caught (`l4-r3-mutations.txt`). The figures below are of the second revision.
- **Mutations.** 90 of 90 caught: 85 in L4, the reviewer's 19 among them, and 5 in the merge with `l1b` (`l4-mutations.txt`).
- **Patches.** Applied in order on a clean `ec07bf2`, they give the tested tree. `tsc` is clean and `extract.ts --strict` exits 0 for L4a, for L4b and for the merge.
- **`identity.ts`** gives the same output as `main`.
- **Chromium**, with screenshots in `l4/r2/`: the original report and findings 1 to 5 and 11, plus the ⌘Z case on `main` and with the change. The window switch was sent by script.
- **Cost of changing the axis** in the heaviest typeface, on a busy machine: medians of 2.5 to 3.5 s on `main` and 2.5 to 3.1 s with the change. No difference that this can show. A light typeface takes about 0.12 s in both. Typing 550 changes it once.

**Not checked:** the whole suite; `bun run check`; Firefox, Safari, macOS; a real IME; a real window switch; a screen reader; the light theme; the merges other than `l1b` in a browser.

## Risk and way back

- **A gesture left open** stops autosave. Closed on leaving, on unmount and by the existing closers; each has a test.
- **React's development double mount** runs the cleanup once with no draft, which does nothing.
- **The note floats** below the bar and covers no control. In a 1000 px window the bar has four rows, so the note is about 100 px below its field; the red border is the link.
- Way back: revert either pull request. Nothing saved changes shape. Reverting L4a means reverting L4b first.

## Reviewer's notes that stay as they are

| Note | Why |
|---|---|
| 12. "Caracteres" counts code points: a flag is two | It is the schema's own rule. Changing it changes what may be saved |
| 13. Joiners are dropped: a family emoji becomes three people | The schema refuses them already |
| 16. After ⌘S mid-word, the note names the word just saved | True: that word stays |
| 18. Undo by button on an emptied field undoes the step before | Emptying adds no step, so that is the last one |
| 19. Enter in a Tester number leaves the field | As in every other number of the lab |
| 20. Typing the rounded number shown changes nothing | Otherwise a visit could round a value nobody meant to change |

Notes 14, 15, 17, 21, 22 and 23 are fixed.

## Decisions

Approved by the owner, as recommended:

| Question | Decision |
|---|---|
| The stage while the text is empty | It draws the word from before, and that word stays if the field is left empty |
| The two texts | As written in "What changes on screen" |
| A long paste | It stays visible, with its note |
| Escape in a number | Back to the number from before |
| Axis and Tester numbers | Live |
| A number out of range | No note |

Approved later: the rule for Ctrl+Z in the Tester, and the undo message with its two texts, both in "Fourth revision".

Chosen later: (a) for Ctrl+Z in the Criadero, one order for everything. The shorter tooltip of (b) is withdrawn.

Waiting for the owner: the questions of L4c.
