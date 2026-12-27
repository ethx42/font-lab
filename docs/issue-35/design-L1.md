# L1. A lettering piece is as safe as a typeface

Two stacked pull requests: **L1a** (undo after a conflict, an accepted proposal or a save by someone else: B008, B009 and the part of B025 that would undo them) and **L1b** (copy in the browser and warning on leaving: B007), which starts from L1a's branch. Both change what the designer sees, so both wait for approval.

This is the design after its review. Everything here was built in a throwaway worktree of `main` at `8f507c2`, and the diffs below are the ones that passed. **Build from this document**, not from earlier prototypes.

## What the typeface does today, and what the piece shares

| | Typeface today | Piece today | After L1 |
| --- | --- | --- | --- |
| Copy in the browser | `backUp`, `persistence.ts:409`, 400 ms after a change, in IndexedDB `fontlab-copias`: `local/<id>` always, `open/<id>/<window>` while unsaved | none | **Shared:** database, `disk`, `did`, window id, window locks and the rule for "a window that is gone" (`unsavedUnder`, taken out of `orphans`). **New:** the key `pieza/…` and `backUpPiece` |
| Work a dead window left | `recover` (`persistence.ts:76`) makes a snapshot in the Tester and says so in a toast | nothing | a piece has no list of snapshots, so the offer is a strip that stays until answered: «Recuperar» or «Descartar» |
| Leave warning | `leaving` (`persistence.ts:422`) | none | **Shared:** the same `beforeunload` and `visibilitychange` listeners ask both stores. **New:** `guardPiece` |
| Start with no server | `goOffline` opens the unsaved copy | empty form | `openLeft` does the same |
| Conflict, «Usar la del servidor» | `replaceProject`: one undo step (`persistence.ts:328`) | empties undo (`lettering.ts:280`) | `replacePiece`, its counterpart: one function for the conflict, the accept and the remote change |
| Someone else saves | `applyRemote` (`persistence.ts:353`): one undo step, toast with «Deshacer» | empties undo without a word (`lettering.ts:199`) | the same as the typeface |
| Accept a proposal | `acceptProposal` (`lib/actions.ts:95`): save, accept, one undo step; the echo is ignored | accept, reload, undo emptied | the same order, with its own flag `accepting` (`expect.accepting` would make the typeface skip real changes) |

The two stores stay two: they hold different documents and different undo stacks.

## Where each finding of the review lands

| Finding | In | How |
| --- | --- | --- |
| 1, 17 | L1a | `adoptSaved` goes through `replacePiece`, with the typeface's label and a toast with «Deshacer». If the reply to an accept is lost, the piece that comes back is adopted the same way, so **undo then holds the old piece** |
| 3 | L1a | a piece that was not open and moved on is opened with the proposal in preview; the next click accepts |
| 4 | L1a | the answer replaces the piece only if it is still the one on the table; otherwise toast and refresh |
| 8 | L1a | `catchUpLettering` sends what is unsaved |
| 9 | L1a: the error. L1b: `guardPiece` uses `resave` | an unreadable conflict sets «Conflicto de revisión», as for a typeface; a conflict already on screen is never cleared by a failed read |
| 10 | both | no text says how long undo lasts |
| 11 | both | see "Mutations tried" in each |
| 2 | L1b | `forgetCopy` is the only thing that drops this window's copy, and it forgets `copied` too |
| 5 | L1b | `openComposition` opens this window's own copy over the saved piece |
| 6 | L1b | `putBack` leaves an older copy in the conflict strip, unsaved, until the designer chooses |
| 7 | L1b | the strip, and `answered`, which drops that copy and the older ones of the piece |
| 12, 13 | L1b | asks in read-only too; the browser's own dialog lets the designer leave; undoing back to the saved piece leaves nothing unsaved |
| 14 | L1b | `syncProjects` copies the piece before `forget` |
| 15, 16 | L1b | `copied` and `uncopied` decide the texts; an unreadable copy goes to the console |

---

# L1a. What replaced a piece can be undone

**Goal.** Whatever replaces the piece on the table (the server's version, a proposal, a save by someone else), one undo brings back what was there; and accepting never replaces a save the designer has not seen.

**The defects.**

- **B008, confirmed.** `resolveLetteringConflict`, `apps/web/src/lib/lettering.ts:280`, sets `past: []` when keeping `theirs`. The unsaved edits exist nowhere else.
- **B009, confirmed.** `acceptLetteringProposal` (`lettering.ts:299`) accepts without saving first, then `loadLettering` and `openComposition` (187) empty undo. In the server, `resolve` (`apps/server/src/lettering/store.ts:157`) passes `() => prop.composition` to `update`, which ignores the piece as it is. Every proposal stores a `baseRev` (lines 22 and 140, since the first version of the file, and in the samples), and nothing reads it.
- **Part of B025, needed here.** `adoptSaved` (194 to 199) empties undo when someone else saves. After «Usar la del servidor» that is likely within seconds, and it would take away the step just added.
- **On the same path.** A 409 whose other version cannot be read ends with no conflict and no error (`saveLettering`, 238). Edits that ran out of retries are not sent when the lab comes back. The autosave timer saves again what an explicit save already sent.

**Decision for a piece that moved on since the proposal: show it, warn, let the designer decide; refuse only what they have not seen.** Refusing whenever `baseRev` is old was discarded: the autosave makes a revision for every edit, so nearly every proposal would be lost. Merging was discarded: a proposal holds the whole piece, and a merge of seeds, letters and finishes could give a piece nobody has looked at.

| The piece is | What the dashboard sends | Server | Designer sees |
| --- | --- | --- | --- |
| open, whatever its revision | `{ rev }`, the one on screen | 200 | the proposal; Undo gives the piece back |
| open, but someone saved and it is not on screen yet | an older `rev` | 409 `{ error, rev }`; nothing written, proposal still open | the refusal, then the newer piece (with its own undo step) |
| not open, unchanged since the proposal | it is opened, then `{ rev }` | 200 | as today, in one click |
| not open, changed since | nothing | | the piece opens with the proposal over it; the next click accepts |
| with edits that cannot be saved | nothing | | today's «“x” tiene cambios sin guardar: sigue abierta para no perderlos.» |
| any, from a tab opened before the update | `{}` | only if still at `baseRev`, else 409 | the refusal |

Proposals already saved need no migration: they hold `baseRev`, and what counts is the revision on screen.

**Scope.** The three replacements above, the unreadable conflict, and sending pending edits when the lab is back. **Not in scope:** rejecting has no undo (B014); undo ends on reload or on opening another piece (rest of B025); error codes (PR 9).

**Files.** `apps/server/src/lettering/store.ts`, `apps/server/src/lettering/routes.ts`, `apps/server/src/lettering/lettering.test.ts`, `apps/web/src/lib/lettering.ts`, `apps/web/src/lib/lettering.test.ts`, `apps/web/src/lib/api.ts`, `apps/web/src/modes/Lettering.tsx`, `apps/web/src/components/LetteringInspector.tsx`, `scripts/copy-audit/lib/rules.ts`, `docs/copy-audit/decisions/web.json`, `server.json` and `settled.md` in the same folder, and the generated `inventory.json` and `extraction-summary.json`.

**Depends on.** Nothing. See "Conflicts".

**Write this test first.**

1. `apps/server/src/lettering/lettering.test.ts`, inside `describe('lettering tools')`, before `compose_lettering proposes; accept saves as the agent`:

```ts
  test('a proposal never replaces a save its reader has not seen; one from before the change can still be accepted', async () => {
    const put = async (c: object) => (await req('/api/projects/demo/lettering/movida', { method: 'PUT', json: { composition: c } })).json()
    const get = async (): Promise<Composition> => (await req('/api/projects/demo/lettering/movida')).json()
    const propose = async (seed: number) => (await (await tool('compose_lettering', { name: 'movida', patch: { seed }, rationale: 'x' })).json()).data.proposalId as string
    const accept = async (pid: string, json: object = {}) => { const r = await req(`/api/lettering-proposals/${pid}/accept`, { json }); return { status: r.status, body: await r.json() } }
    const one = await put(comp({ name: 'movida' })), pid = await propose(77)
    const two = await put({ ...one, text: 'nueva' })
    // nobody said what they were looking at: only the revision it was proposed on will do
    const blind = await accept(pid)
    expect([blind.status, blind.body.rev, (await get()).text]).toEqual([409, two.rev, 'nueva'])
    // looking at an older one than the saved
    expect((await accept(pid, { rev: one.rev })).status).toBe(409)
    const open = await (await req('/api/projects/demo/lettering/proposals?status=open')).json()
    expect(open.map((p: { id: string }) => p.id)).toContain(pid)
    // looking at the saved one: the designer decides
    const seen = await accept(pid, { rev: two.rev })
    expect([seen.status, seen.body.composition.seed, seen.body.composition.rev, seen.body.proposal.status]).toEqual([200, 77, 3, 'accepted'])
    // what it replaced stays in the history
    expect((await (await req('/api/projects/demo/lettering/movida/history/2')).json()).composition.text).toBe('nueva')
    expect((await accept(await propose(78), { rev: 'x' })).status).toBe(400)
  })
```

`bun test apps/server/src/lettering/lettering.test.ts -t "never replaces a save" --timeout 60000`, on `main`:

```
-   409,
-   2,
-   "nueva",
+   200,
+   undefined,
+   "nasqa",
(fail) lettering tools > a proposal never replaces a save its reader has not seen; one from before the change can still be accepted
```

2. `apps/web/src/lib/lettering.test.ts`, before `keys do not undo a piece hidden behind the form`. The first line replaces the import from `./lettering`:

```ts
import { SAVE_RETRY, acceptLetteringProposal, catchUpLettering, leavePiece, loadLettering, onLetteringEvent, freeName, missingChars, missingMarks, openComposition, outdated, resolveLetteringConflict, saveLettering, startLetteringAutosave, useLettering } from './lettering'
test('taking the server\'s piece after a conflict is one undo step', () => {
  const s = () => useLettering.getState(), before = { comp: { ...piece, text: 'antes' }, label: 'Texto' }, mine = { ...piece, text: 'mía' }
  useLettering.setState({ comp: mine, dirty: true, past: [before], conflict: { ...piece, text: 'suya', rev: 5 } })
  resolveLetteringConflict('theirs')
  expect([s().comp?.text, s().serverRev, s().dirty, s().conflict, s().past.length]).toEqual(['suya', 5, false, null, 2])
  s().undo()
  expect([s().comp?.text, s().dirty, s().past]).toEqual(['mía', true, [before]])
  useLettering.setState({ dirty: false, past: [], future: [] })
})

/** A lab that holds one piece and one proposal for it; `calls` is what reached it, in order. */
const proposing = (accept: (rev?: number) => Promise<unknown>) => {
  const calls: string[] = [], proposed = { ...piece, text: 'propuesta' }
  api.lettering.list = (async () => [{ name: piece.name, rev: useLettering.getState().serverRev }]) as never
  api.lettering.proposals = async () => []
  api.lettering.get = (async () => (calls.push('get'), { ...proposed, rev: 5 })) as never
  api.lettering.put = (async (_: string, c: Composition) => (calls.push(`put ${c.text}`), { ...c, rev: 4 })) as never
  api.lettering.accept = (async (_: string, rev?: number) => (calls.push(`accept over ${rev}`), accept(rev))) as never
  useLettering.setState({ list: [{ name: piece.name, rev: 3 }] as never, proposals: [{ id: 'espina~L1', name: piece.name, title: 'Más aire', baseRev: 3, composition: proposed }] as never, past: [], future: [] })
  return { calls, proposed }
}

test('accepting a proposal saves first and is one undo step, also when its echo arrives before its answer', async () => {
  const s = () => useLettering.getState()
  const { calls, proposed } = proposing(async () => {
    onLetteringEvent('lettering:updated', { projectId: 'espina', name: piece.name, rev: 5, author: 'agent:x' })
    await sleep(20)
    return { composition: { ...proposed, rev: 5 } }
  })
  s().edit('Texto', (c) => ({ ...c, text: 'sin guardar' }))
  await acceptLetteringProposal('espina~L1')
  expect(calls.filter((c) => c !== 'get')).toEqual(['put sin guardar', 'accept over 4'])
  expect([s().comp?.text, s().serverRev, s().dirty, s().past.at(-1)?.label]).toEqual(['propuesta', 5, false, 'Aceptar: Más aire'])
  s().undo()
  expect([s().comp?.text, s().dirty]).toEqual(['sin guardar', true])
  s().undo()
  expect(s().comp?.text).toBe(piece.text)
  useLettering.setState({ dirty: false, past: [], future: [] })
})

test('a proposal is not accepted over edits that could not be saved', async () => {
  const { calls } = proposing(async () => ({}))
  api.lettering.put = (async () => Promise.reject(new ApiError(400, null, 'no'))) as never
  useLettering.getState().edit('Texto', (c) => ({ ...c, text: 'sin guardar' }))
  await acceptLetteringProposal('espina~L1')
  expect([calls, useLettering.getState().comp?.text, useLettering.getState().dirty]).toEqual([[], 'sin guardar', true])
  useLettering.setState({ dirty: false, past: [], future: [] })
})

test('refused because someone saved meanwhile: the newer piece is shown and nothing is replaced', async () => {
  const refused = 'La pieza cambió mientras tanto.'
  proposing(async () => Promise.reject(new ApiError(409, { error: refused, rev: 9 }, refused)))
  api.lettering.list = (async () => [{ name: piece.name, rev: 9 }]) as never
  api.lettering.get = (async () => ({ ...piece, text: 'de otra ventana', rev: 9 })) as never
  useStore.setState({ toasts: [] })
  await acceptLetteringProposal('espina~L1')
  expect([useLettering.getState().comp?.text, useLettering.getState().serverRev, useStore.getState().toasts.map((t) => t.text)]).toEqual(['de otra ventana', 9, [refused, 'Un agente actualizó la pieza (rev 9).']])
  useLettering.setState({ past: [], future: [] })
})

test('the autosave sends nothing when the edit was already saved', async () => {
  const had = globalThis.window
  Object.assign(globalThis, { window: new EventTarget() })
  const stop = startLetteringAutosave()
  let puts = 0
  api.lettering.put = (async (_: string, c: Composition) => (puts++, { ...c, rev: 3 + puts })) as never
  try {
    useLettering.getState().edit('Texto', (c) => ({ ...c, text: 'una vez' }))
    await saveLettering()
    await sleep(1000)
    expect(puts).toBe(1)
  } finally {
    stop()
    had ? Object.assign(globalThis, { window: had }) : delete (globalThis as { window?: unknown }).window
    useLettering.setState({ dirty: false, past: [], future: [] })
  }
})

test('what the server\'s piece replaced is still there when the other side saves again', async () => {
  const s = () => useLettering.getState()
  useStore.setState({ toasts: [] })
  useLettering.setState({ comp: { ...piece, text: 'mía' }, dirty: true, past: [], future: [], conflict: { ...piece, text: 'suya', rev: 5 } })
  resolveLetteringConflict('theirs')
  api.lettering.list = async () => []
  api.lettering.get = (async () => ({ ...piece, text: 'suya otra vez', rev: 6 })) as never
  onLetteringEvent('lettering:updated', { projectId: 'espina', name: piece.name, rev: 6, author: 'agent:x' })
  await sleep(5)
  expect([s().comp?.text, s().serverRev, s().past.map((e) => e.label)]).toEqual(['suya otra vez', 6, ['Usar versión del servidor (rev 5)', 'Cambio remoto (agent:x)']])
  const said = useStore.getState().toasts.at(-1)!
  expect([said.text, said.action?.label]).toEqual(['agent:x actualizó la pieza (rev 6).', 'Deshacer'])
  said.action!.run()
  s().undo()
  expect([s().comp?.text, s().dirty]).toEqual(['mía', true])
  useLettering.setState({ dirty: false, past: [], future: [] })
})

test('an accept whose answer is lost still leaves the old piece one undo away', async () => {
  proposing(async () => Promise.reject(new TimeoutError('t')))
  api.lettering.list = (async () => [{ name: piece.name, rev: 5 }]) as never
  await acceptLetteringProposal('espina~L1')
  expect([useLettering.getState().comp?.text, useLettering.getState().serverRev]).toEqual(['propuesta', 5])
  useLettering.getState().undo()
  expect(useLettering.getState().comp?.text).toBe(piece.text)
  useLettering.setState({ dirty: false, past: [], future: [] })
})

test('a proposal knows when the piece on the table is not the one it was made on', () => {
  const p = { baseRev: 3 } as never
  expect([outdated(p, { serverRev: 3, dirty: false }), outdated(p, { serverRev: 4, dirty: false }), outdated(p, { serverRev: 3, dirty: true })]).toEqual([false, true, true])
})

test('a proposal for a piece that is not open: one that moved on is shown first, one that did not is accepted', async () => {
  const s = () => useLettering.getState(), other = { ...piece, name: 'otra', text: 'nueve', rev: 9 }
  const { calls } = proposing(async (rev) => ({ composition: { ...other, text: 'propuesta', rev: (rev ?? 0) + 1 } }))
  api.lettering.get = (async () => other) as never
  api.lettering.list = (async () => [{ name: piece.name, rev: 3 }, { name: 'otra', rev: s().serverRev }]) as never
  // the list is old too
  useLettering.setState({ list: [{ name: piece.name, rev: 3 }, { name: 'otra', rev: 3 }] as never, proposals: [{ id: 'espina~L2', name: 'otra', title: 'T', baseRev: 3, composition: { ...other, text: 'propuesta' } }] as never })
  await acceptLetteringProposal('espina~L2')
  expect([calls, s().comp?.name, s().comp?.text, s().previewProposal]).toEqual([[], 'otra', 'nueve', 'espina~L2'])
  await acceptLetteringProposal('espina~L2')
  expect([calls, s().comp?.text, s().previewProposal, s().past.map((e) => e.comp.text)]).toEqual([['accept over 9'], 'propuesta', null, ['nueve']])
  // not changed since the proposal: one click
  useLettering.setState({ comp: piece, serverRev: 3, dirty: false, past: [], proposals: [{ id: 'espina~L3', name: 'otra', title: 'T', baseRev: 9, composition: other }] as never })
  await acceptLetteringProposal('espina~L3')
  expect([calls.at(-1), s().comp?.name, s().past.length]).toEqual(['accept over 9', 'otra', 1])
  useLettering.setState({ dirty: false, past: [], future: [] })
})

test('another piece or typeface opened while the accept is on its way is not touched', async () => {
  const s = () => useLettering.getState(), other = { ...piece, name: 'otra', text: 'B', rev: 1 }
  const { proposed } = proposing(async () => (await sleep(30), { composition: { ...proposed, rev: 4 } }))
  api.lettering.get = (async () => other) as never
  useStore.setState({ toasts: [] })
  const going = acceptLetteringProposal('espina~L1')
  await sleep(5)
  expect(await leavePiece()).toBe(true)
  await openComposition('otra')
  s().edit('Texto', (c) => ({ ...c, text: 'B editada' }))
  await going
  expect([s().comp?.name, s().comp?.text, s().past.map((e) => e.comp.name), useStore.getState().toasts[0].text]).toEqual(['otra', 'B editada', ['otra'], 'Propuesta de lettering aceptada.'])
  useLettering.setState({ dirty: false, past: [], future: [] })

  // the same name in another typeface
  proposing(async () => (useLettering.setState({ projectId: 'b', comp: { ...piece, text: 'de b' }, serverRev: 3, past: [] }), { composition: { ...piece, text: 'de a', rev: 4 } }))
  useLettering.setState({ comp: piece, serverRev: 3 })
  await acceptLetteringProposal('espina~L1')
  expect([s().comp?.text, s().past.length]).toEqual(['de b', 0])
  useLettering.setState({ projectId: 'espina', dirty: false, past: [], future: [] })
})

test('while an accept is on its way a second click does nothing, and an edit waits: refused, it is saved', async () => {
  const s = () => useLettering.getState()
  let refuse = () => {}
  const { calls } = proposing(() => new Promise((_, no) => { refuse = () => no(new ApiError(500, null, 'boom')) }))
  const going = acceptLetteringProposal('espina~L1')
  await sleep(5)
  void acceptLetteringProposal('espina~L1')
  s().edit('Texto', (c) => ({ ...c, text: 'mientras' }))
  await saveLettering()
  expect(calls).toEqual(['accept over 3'])
  refuse()
  await going
  await sleep(5)
  expect([calls.filter((c) => c !== 'get'), s().comp?.text, s().dirty]).toEqual([['accept over 3', 'put mientras'], 'mientras', false])
  useLettering.setState({ dirty: false, past: [], future: [] })
})

test('a conflict whose other side cannot be read says so, and one already on screen stays', async () => {
  const s = () => useLettering.getState()
  api.lettering.put = (async () => Promise.reject(new ApiError(409, null, 'rev'))) as never
  api.lettering.get = (async () => Promise.reject(new ApiError(500, null, 'boom'))) as never
  s().edit('Texto', (c) => ({ ...c, text: 'mía' }))
  await saveLettering()
  expect([s().conflict, s().error, s().dirty]).toEqual([null, 'Conflicto de revisión', true])
  const theirs = { ...piece, text: 'suya', rev: 5 }
  useLettering.setState({ conflict: theirs, error: null })
  await saveLettering()
  expect([s().conflict, s().error]).toEqual([theirs, null])
  useLettering.setState({ conflict: null, dirty: false, past: [], future: [] })
})

test('edits that ran out of retries are sent when the lab is back', async () => {
  let puts = 0
  api.lettering.put = (async (_: string, c: Composition) => (puts++, { ...c, rev: 4 })) as never
  api.lettering.list = (async () => [{ name: piece.name, rev: 4 }]) as never
  api.lettering.proposals = async () => []
  useLettering.setState({ comp: { ...piece, text: 'pendiente' }, dirty: true, error: 'No se pudo guardar' })
  await catchUpLettering()
  await sleep(5)
  expect([puts, useLettering.getState().dirty, useLettering.getState().error]).toEqual([1, false, null])
})
```

`bun test apps/web/src/lib/lettering.test.ts --timeout 60000`. `outdated` is a new function, so until it exists leave it out of the import and leave out its test (`a proposal knows when…`): otherwise the file does not load. That one test cannot fail on `main`. The other **12 fail on `main`** (24 pass):

```
-   2,                                      undo steps after «Usar la del servidor»
+   0,
(fail) taking the server's piece after a conflict is one undo step
-   "put sin guardar",   -   "accept over 4",
+   "accept over undefined",
(fail) accepting a proposal saves first and is one undo step, also when its echo arrives before its answer
-   [],
+   [ "accept over undefined" ],
(fail) a proposal is not accepted over edits that could not be saved
-   "de otra ventana",  9,
+   "araña",  3,
(fail) refused because someone saved meanwhile: the newer piece is shown and nothing is replaced
Expected: 1   Received: 2
(fail) the autosave sends nothing when the edit was already saved
-   [ "Usar versión del servidor (rev 5)", "Cambio remoto (agent:x)" ],
+   [],
(fail) what the server's piece replaced is still there when the other side saves again
-   "propuesta",  5,
+   "araña",  3,
(fail) an accept whose answer is lost still leaves the old piece one undo away
-   [],                 -   "espina~L2",
+   [ "accept over undefined" ],   +   null,
(fail) a proposal for a piece that is not open: one that moved on is shown first, one that did not is accepted
-   "B editada",  [ "otra" ],
+   "B",  [],
(fail) another piece or typeface opened while the accept is on its way is not touched
-   "accept over 3",
+   "accept over undefined",  "accept over undefined",  "put mientras",
(fail) while an accept is on its way a second click does nothing, and an edit waits: refused, it is saved
-   "Conflicto de revisión",
+   null,
(fail) a conflict whose other side cannot be read says so, and one already on screen stays
-   1,  false,  null,
+   0,  true,  "No se pudo guardar",
(fail) edits that ran out of retries are sent when the lab is back
```

Six of these (what the server's piece replaced, the lost answer, the piece not open, another piece opened, the unreadable conflict, the retries) also failed on the first prototype, for the reviewer's reasons. One test asserts an extra toast that prototype did not have.

**The change.** Server first. The check runs inside `update`, under the piece's lock, so a throw writes nothing:

```diff
--- a/apps/server/src/lettering/routes.ts
+++ b/apps/server/src/lettering/routes.ts
@@ -18,6 +18,8 @@ const RenderBody = z.object({
 })
 const MarkBody = z.object({ char: z.string().min(1).max(8), status: z.enum(['pedido', 'descartado']) })
 const SaveBody = z.object({ composition: z.unknown(), author: z.string().max(80).default('designer'), message: z.string().max(200).default('Edit') })
+/** `rev`: the piece as the designer has it in view. */
+const AcceptBody = z.object({ rev: z.int().min(0).optional() })
 const ExportBody = z.object({ formats: z.array(z.enum(['svg', 'png', 'pdf'])).min(1).max(3).default(['svg', 'png', 'pdf']), width: z.int().min(16).max(4000).optional() })
 
 const parse = async <S extends z.ZodType>(c: Context, schema: S): Promise<z.output<S>> => {
@@ -94,6 +96,6 @@ export const mountLettering = (app: Hono, lab: Lab) => {
     return c.json(r.data)
   })
 
-  app.post('/api/lettering-proposals/:pid/accept', async (c) => c.json(await L.resolve(c.req.param('pid')!, 'accepted')))
+  app.post('/api/lettering-proposals/:pid/accept', async (c) => c.json(await L.resolve(c.req.param('pid')!, 'accepted', (await parse(c, AcceptBody)).rev)))
   app.post('/api/lettering-proposals/:pid/reject', async (c) => c.json(await L.resolve(c.req.param('pid')!, 'rejected')))
 }
```

```diff
--- a/apps/server/src/lettering/store.ts
+++ b/apps/server/src/lettering/store.ts
@@ -150,11 +150,16 @@ export const createLetteringStore = (store: Store, bus?: { emit: (event: string,
     return found
   }
 
-  const resolve = async (pid: string, status: 'accepted' | 'rejected') =>
+  /** Accepting replaces the whole piece, so `seen` is the revision the designer has in view; without it, only the one it was proposed on will do. */
+  const resolve = async (pid: string, status: 'accepted' | 'rejected', seen?: number) =>
     (await proposalById(pid)) && store.using(pid.split('~')[0], () => withLock(`${pid.split('~')[0]}:lettering-resolve`, async () => {
       const prop = await proposalById(pid)
       if (prop.status !== 'open') throw new HttpError(409, `proposal already ${prop.status}`)
-      const saved = status === 'accepted' ? await update(prop.projectId, prop.name, () => prop.composition, { author: prop.author, message: prop.title }) : undefined
+      const saved = status === 'accepted' ? await update(prop.projectId, prop.name, (cur) => {
+        const have = cur?.rev ?? 0
+        if (have !== (seen ?? prop.baseRev)) throw new HttpError(409, 'La pieza cambió desde la última vez que la viste, así que la propuesta no se aceptó. Mira cómo está ahora y acéptala otra vez si todavía te sirve.', { rev: have })
+        return prop.composition
+      }, { author: prop.author, message: prop.title }) : undefined
       const resolved = await mutate(prop.projectId, (all) => {
         const x = all.find((y) => y.id === pid)!
         Object.assign(x, { status, resolvedAt: new Date().toISOString(), appliedRev: saved?.rev })
```

```diff
--- a/apps/web/src/lib/api.ts
+++ b/apps/web/src/lib/api.ts
@@ -203,7 +203,8 @@ export const api = {
       })
     },
     proposals: (id: string, signal?: AbortSignal) => req<LetteringProposal[]>(`/api/projects/${encodeURIComponent(id)}/lettering/proposals?status=open`, { signal }),
-    accept: (pid: string) => req<{ composition?: Composition }>(`/api/lettering-proposals/${encodeURIComponent(pid)}/accept`, { method: 'POST', json: {} }),
+    /** `rev`: the piece as it is on screen (0 when there is none); 409 → ApiError when the saved one is another */
+    accept: (pid: string, rev: number) => req<{ composition: Composition }>(`/api/lettering-proposals/${encodeURIComponent(pid)}/accept`, { method: 'POST', json: { rev } }),
     reject: (pid: string) => req<unknown>(`/api/lettering-proposals/${encodeURIComponent(pid)}/reject`, { method: 'POST', json: {} }),
     /** compose_lettering through the shared tool contract, always as a proposal; its preview render can take seconds (rd) */
     propose: (id: string, input: { name: string; patch: Record<string, unknown>; title: string; rationale: string }) =>
@@ -214,7 +215,7 @@ export const api = {
 export const letteringPath = (id: string, name: string) => `/api/projects/${encodeURIComponent(id)}/lettering/${encodeURIComponent(name)}`
 
 export type LetteringSummary = { name: string; text: string; source: Composition['source']; finish: string; rev: number; updatedAt?: string }
-export type LetteringProposal = { id: string; name: string; author: string; title: string; rationale: string; composition: Composition; status: string; createdAt: string }
+export type LetteringProposal = { id: string; name: string; author: string; title: string; rationale: string; composition: Composition; baseRev: number; status: string; createdAt: string }
 
 export type ServerEvent = { type: string; data: Record<string, unknown> }
```

Then the dashboard. The order in `acceptLetteringProposal`:

1. `leavePiece`: end the gesture and save. If that fails, stop.
2. If the proposal is for another piece of the list, open it. If it is not as when it was proposed (`outdated`), put the proposal in preview and stop.
3. `accepting = true`: no save goes out and no echo is adopted. A second click returns here.
4. Accept with the revision on screen.
5. If the piece on the table is still that one, at that revision, in that typeface: `replacePiece`. If not, nothing on the table is touched.
6. In `finally`: clear the flag and `catchUpLettering`, which sends an edit made meanwhile and brings the newer piece after a refusal or a lost reply.

```diff
--- a/apps/web/src/lib/lettering.ts
+++ b/apps/web/src/lib/lettering.ts
@@ -190,13 +190,26 @@ export const openComposition = async (name: string) => {
   }
 }
 
+/** While a proposal is being accepted: its answer brings the piece, so the echo of that save is not adopted and no edit goes out over it. */
+let accepting = false
+
+/** Another piece in the place of the open one, as one undo step: undoing it makes the old one the piece again, and saves it. */
+const replacePiece = (next: Composition, label: string) => {
+  L.getState().endGesture()
+  const { comp, past } = L.getState()
+  L.setState({ comp: next, serverRev: next.rev ?? 0, past: comp ? [...past, { comp, label }].slice(-200) : [], future: [], dirty: false, conflict: null, error: null, selected: null, previewProposal: null })
+}
+
 /** The open piece as someone else saved it. Only while the designer is not on it, checked again when the answer arrives: an edit made meanwhile stays, and its save reports the conflict. */
-const adoptSaved = async (name: string, rev: number) => {
+const adoptSaved = async (name: string, rev: number, author = '') => {
   const { projectId, comp } = L.getState()
-  const idle = () => ((s) => s.projectId === projectId && s.comp === comp && rev > s.serverRev && !s.dirty && !s.saving && !s.gestureStart)(L.getState())
+  const idle = () => !accepting && ((s) => s.projectId === projectId && s.comp === comp && rev > s.serverRev && !s.dirty && !s.saving && !s.gestureStart)(L.getState())
   if (!projectId || comp?.name !== name || !idle()) return
   const saved = await api.lettering.get(projectId, name).catch(() => null)
-  if (saved && idle()) L.setState({ comp: saved, serverRev: saved.rev ?? rev, past: [], future: [], selected: null, conflict: null, error: null, previewProposal: null })
+  if (!saved || !idle()) return
+  replacePiece({ ...saved, rev: saved.rev ?? rev }, `Cambio remoto (${author || 'agente'})`)
+  const undo = () => { if (L.getState().comp?.name === name) L.getState().undo() }
+  useStore.getState().toast({ text: `${author || 'Un agente'} actualizó la pieza (rev ${saved.rev ?? rev}).`, tone: 'agent', action: { label: 'Deshacer', run: undo } })
 }
 
 /** The last request wins: a slow old answer never replaces a newer one, nor lands on another project. */
@@ -238,7 +251,7 @@ const sameContent = (a: Composition, b: Composition) => {
 export const saveLettering = async (attempt = 1) => {
   clearTimeout(retry)
   const s = L.getState()
-  if (!s.comp || !s.projectId || s.saving || !online() || useStore.getState().readOnly || isGone(s.projectId)) return
+  if (!s.comp || !s.projectId || s.saving || accepting || !online() || useStore.getState().readOnly || isGone(s.projectId)) return
   const sent = s.comp
   L.setState({ saving: true })
   const done = (rev: number) => {
@@ -260,7 +273,8 @@ export const saveLettering = async (attempt = 1) => {
       // a save that timed out here can still have landed: the server already holds exactly these changes
       if (remote && sameContent(remote, sent)) return void (logApi('warn', 'save adopted: an earlier attempt had landed', line), done(remote.rev ?? s.serverRev + 1))
       logApi('error', 'save conflict', line)
-      return L.setState({ saving: false, conflict: remote })
+      const conflict = remote ?? L.getState().conflict
+      return L.setState({ saving: false, conflict, error: conflict ? null : 'Conflicto de revisión' })
     }
     const again = transient(e) && attempt <= SAVE_RETRY.max
     if (again) {
@@ -277,7 +291,7 @@ export const saveLettering = async (attempt = 1) => {
 export const resolveLetteringConflict = (keep: 'mine' | 'theirs') => {
   const { conflict, comp } = L.getState()
   if (!conflict || !comp) return
-  if (keep === 'theirs') return L.setState({ comp: conflict, serverRev: conflict.rev ?? 0, conflict: null, dirty: false, past: [], future: [] })
+  if (keep === 'theirs') return replacePiece(conflict, `Usar versión del servidor (rev ${conflict.rev})`)
   L.setState({ serverRev: conflict.rev ?? 0, conflict: null, dirty: true })
   void saveLettering()
 }
@@ -291,20 +305,41 @@ export const startLetteringAutosave = () => {
     const gestureEnded = !!prev.gestureStart && !s.gestureStart
     if ((s.comp === prev.comp && !gestureEnded) || !s.dirty || s.gestureStart || s.conflict) return
     clearTimeout(t)
-    t = setTimeout(() => void saveLettering(), 900)
+    t = setTimeout(() => resave(), 900)
   })
   return () => (stop(), ends.forEach((e) => window.removeEventListener(e, close)))
 }
 
+/** The piece on the table is not the one this proposal was made on: accepting replaces what changed since, too. */
+export const outdated = (p: LetteringProposal, s: Pick<LState, 'serverRev' | 'dirty'>) => s.dirty || s.serverRev !== p.baseRev
+
+/** Accepting is one undo step, over the piece as the designer has it: what is open is saved first, and the server refuses if that is no longer the saved one. */
 export const acceptLetteringProposal = async (pid: string) => {
+  const prop = L.getState().proposals.find((p) => p.id === pid)
+  if (!prop) return L.setState({ previewProposal: null })
+  if (!(await leavePiece())) return
+  if (L.getState().comp?.name !== prop.name && L.getState().list.some((x) => x.name === prop.name)) {
+    await openComposition(prop.name)
+    // nobody has looked at what was saved since: it is shown with the proposal over it, and the next click accepts
+    if (L.getState().comp?.name === prop.name && outdated(prop, L.getState())) return L.setState({ previewProposal: pid })
+  }
+  const { projectId, comp, serverRev, list } = L.getState(), open = comp?.name === prop.name
+  // it could not be opened, and the error is already in view; or this is the second click
+  if (accepting || (!open && list.some((x) => x.name === prop.name))) return
+  accepting = true
   try {
-    const r = await api.lettering.accept(pid)
+    const { composition } = await api.lettering.accept(pid, open ? serverRev : 0), now = L.getState()
     toast('Propuesta de lettering aceptada.')
-    const { projectId } = L.getState()
-    if (projectId) await loadLettering(projectId)
-    if (r.composition) await openComposition(r.composition.name)
+    // still on the table: another piece opened meanwhile, or this one opened again, is not replaced
+    const same = open ? now.comp?.name === prop.name && now.serverRev === serverRev : now.comp === comp && !now.dirty
+    if (now.projectId !== projectId || !same) return
+    if (!open) L.setState({ comp: null })
+    replacePiece(composition, `Aceptar: ${prop.title}`)
   } catch (e) {
     toast(errText(e), 'error')
+  } finally {
+    accepting = false
+    await catchUpLettering()
   }
 }
 
@@ -324,7 +359,7 @@ export const onLetteringEvent = (type: string, data: Record<string, unknown>) =>
   if (type.startsWith('lettering:proposal')) return void refreshProposals(s.projectId)
   if (type === 'lettering:updated') {
     void refreshList(s.projectId)
-    void adoptSaved(String(data.name), Number(data.rev))
+    void adoptSaved(String(data.name), Number(data.rev), String(data.author ?? ''))
   }
 }
 
@@ -332,6 +367,8 @@ export const onLetteringEvent = (type: string, data: Record<string, unknown>) =>
 export const catchUpLettering = async () => {
   const { projectId } = L.getState()
   if (!projectId) return
+  // edits that ran out of retries while the server was away
+  resave()
   void refreshProposals(projectId)
   const saved = (await refreshList(projectId))?.find((x) => x.name === L.getState().comp?.name)
   if (saved) await adoptSaved(saved.name, saved.rev)
```

```diff
--- a/apps/web/src/modes/Lettering.tsx
+++ b/apps/web/src/modes/Lettering.tsx
@@ -352,6 +352,9 @@ const useKeys = () =>
     return () => window.removeEventListener('keydown', onKey)
   }, [])
 
+/** Beside Accept, always in view: what accepting a proposal for a piece replaces. */
+export const AcceptNote = ({ id }: { id: string }) => <span id={id}>Al aceptar se reemplaza la pieza entera, también lo que cambiaste después de esta propuesta.</span>
+
 export const Lettering = () => {
   const projectId = useStore((s) => s.project.id)
   const server = useStore((s) => s.server)
@@ -378,10 +381,10 @@ export const Lettering = () => {
       )}
       {pid && (
         <div className="proposal-flag" role="status">
-          <span className="grow">Propuesta de lettering de {prop?.author ?? 'un agente'}: {prop?.title ?? 'sin título'}</span>
+          <span className="grow">Propuesta de lettering de {prop?.author ?? 'un agente'}: {prop?.title ?? 'sin título'}<br /><AcceptNote id="accept-note" /></span>
           <button className="btn sm" onClick={() => useLettering.setState({ previewProposal: null })}>Salir</button>
           <button className="btn sm" disabled={readOnly} onClick={() => void rejectLetteringProposal(pid)}>Rechazar</button>
-          <button className="btn sm ai" disabled={readOnly} onClick={() => void acceptLetteringProposal(pid)}>Aceptar</button>
+          <button className="btn sm ai" disabled={readOnly} aria-describedby="accept-note" onClick={() => void acceptLetteringProposal(pid)}>Aceptar</button>
         </div>
       )}
       {criadero && !pid && working ? <Brood comp={working} /> : <LetteringView comp={comp} />}
```

```diff
--- a/apps/web/src/components/LetteringInspector.tsx
+++ b/apps/web/src/components/LetteringInspector.tsx
@@ -1,7 +1,7 @@
 import { CanvasSchema, FINISH_RESET, FINISHES, FinishSchema, LayoutSchema, LIMITS, shownChars, speciesOf, type BaselinePath, type Composition, type LetterOverride, type LiquidCaption, type Section, type Slider } from '@lab/lettering'
 import { useStore } from '../lib/store'
 import { useLettering } from '../lib/lettering'
-import { setLetter, useViewComposition } from '../modes/Lettering'
+import { AcceptNote, setLetter, useViewComposition } from '../modes/Lettering'
 import { acceptLetteringProposal, rejectLetteringProposal } from '../lib/lettering'
 import { useCriadero } from '../lib/criadero'
 import { Group } from './Inspector'
@@ -58,9 +58,9 @@ const Proposals = () => {
           <span style={{ display: 'flex', gap: 4 }}>
             <button className="btn sm" aria-pressed={pid === p.id} onClick={() => useLettering.setState({ previewProposal: pid === p.id ? null : p.id })} title="Ver en el lienzo"><Ic.Eye /></button>
             <button className="btn sm ghost icon" disabled={readOnly} onClick={() => void rejectLetteringProposal(p.id)} aria-label="Rechazar"><Ic.X /></button>
-            <button className="btn sm ai icon" disabled={readOnly} onClick={() => void acceptLetteringProposal(p.id)} aria-label="Aceptar"><Ic.Check /></button>
+            <button className="btn sm ai icon" disabled={readOnly} aria-describedby={`accept-note-${p.id}`} onClick={() => void acceptLetteringProposal(p.id)} aria-label="Aceptar"><Ic.Check /></button>
           </span>
-          <div className="hint" style={{ display: 'block' }}>{p.author} · {p.name}</div>
+          <div className="hint" style={{ display: 'block' }}>{p.author} · {p.name}<br /><AcceptNote id={`accept-note-${p.id}`} /></div>
         </div>
       ))}
     </Group>
```

What must not change: «Mantener la mía»; the server's `save` and `update`; the `auto` mode of the tools; the stored proposal; that no agent can accept.

**Mutations tried.** Each of these edits makes at least one test fail: taking `accepting` out of `saveLettering` or out of `adoptSaved`; removing the second-click guard, the check on the typeface, the check on the piece, or `resave` from `catchUpLettering`; either half of `outdated`; emptying `past` in `replacePiece`.

**Tasks by model.** The standing tasks of the plan, plus:

| Task | Model | Input | Output |
| --- | --- | --- | --- |
| Add the tests, see them fail on `main` | Sonnet | "Write this test first" | failures pasted |
| Server check, then dashboard | Sonnet | the diffs | the diff |
| Rows, wordings, rule | Sonnet | "Rules and decisions" | `--strict` without problems |
| Standard checks | Haiku | the branch, in a worktree with `bun install` | output |
| Browser check | Sonnet, then Opus looks | the steps below | screenshots |
| Review: edits, saves and echoes during the request | Opus | diff, "Done means" | findings with file and line |

**Rules and decisions.** In `rules.ts`, add `replacePiece` beside `replaceProject` in two places, the `history-message` rule (`…|^call:(adopt|setK|replaceProject|asSnapshot)#1`) and `WINDOW_ONLY`. Without the first, the undo labels are taken for `status`, and `--strict` does not notice.

| Row | `id` | What to write |
| --- | --- | --- |
| `web:lib/lettering.ts:6153a527` | `history.labRevisionUsed` | copy of the entry of `web:lib/persistence.ts:6153a527` |
| `web:lib/lettering.ts:18a9c324` | `proposals.edit.accepted` | copy of the entry of `web:lib/actions.ts:18a9c324` |
| `web:lib/lettering.ts:0406fea9` and `:168fedf2` | `history.remoteChange` | copies of the same hashes of `web:lib/persistence.ts`: the label fits a piece as it is |
| `web:lib/lettering.ts:26060e2b` | `app.undo.action` | copy of `web:lib/persistence.ts:26060e2b` |
| `web:lib/lettering.ts:68a366eb` | `app.save.failed.newerRevision` | copy of `web:lib/persistence.ts:68a366eb` |
| `web:lib/lettering.ts:b11b6e31` and `:52a3d6a7` | new: `lettering.remoteChange.toast` | the typeface's `app.remoteChange.toast` says "the typeface", so a piece needs its own |
| `web:lib/lettering.ts:52a3d6a7~1` | `lettering.proposal.arrived.toast` | **the entry that `:52a3d6a7` has today moves here.** «Un agente» now appears twice in the file, and the first one is the new toast |
| `web:modes/Lettering.tsx:475b385f` | `lettering.proposal.accept.hint` | the message already in `settled.md`, without its last sentence. `keep`, `kind: hint`. Update its line in `settled.md`; do not remove it, since `plan.md` counts 14 |
| `server:lettering/store.ts:bce8493c` | new: `lettering.proposal.pieceChanged.error` | `keep`, `kind: error`, `audience: person` |

Final wordings that change: `lettering.conflict.message` (`web:modes/Lettering.tsx:7541f2c7`) and `lettering.proposal.accepted.toast` (`web:lib/lettering.ts:18f07d54`). Only notes change in `web:modes/Lettering.tsx:37d76c7f` and `:8f9f7399` and in `web:components/LetteringInspector.tsx:8f9f7399`. The wordings are in the table at the end. The extractor ends with `decisions: 3517, rows without one: 0, orphans: 0`.

**Acceptance check.** Standard checks. Then in a browser, in Composición, with the sample `demo`, which brings an open proposal:

1. Save the piece from a second window while the first has an unsaved edit. In the strip, Tab to «Usar la del servidor», Enter. Save again from the second window: the piece changes, with a toast and «Deshacer». ⌘Z (Ctrl+Z) twice: your text is back, and is saved. *(Tried with clicks; the second window was a save sent to the API.)*
2. The note is under every proposal and in the preview strip, also when nothing changed. «Aceptar», then ⌘Z: your piece is back. *(Tried with clicks.)*
3. With a second piece on the table, change the first from another window and press Accept on its proposal: it opens with the proposal over it; Accept again. *(In tests only.)*
4. With saves answering 500, change the piece and accept: nothing is accepted, and a toast says why. *(In tests only.)*
5. Stop the lab, edit, wait until the status says that it gave up, start it: the piece is saved by itself. *(Tried.)*
6. With a screen reader, Accept is described by the note. *(Not tried.)*

**Risk and way back.** A client that accepts without `rev` is refused where it was served before; only the dashboard calls this route. A save by an agent now shows a toast each time, as for a typeface; when the author is not known (after a cut in the events) it says «Un agente», as the typeface does. Nothing new is written to disk: reverting the commit is enough.

**Kind.** Changes what the designer sees: Undo works after three replacements, a toast when someone else saves the piece, a note always beside Accept, a proposal that is first shown when its piece changed, a new refusal, and an error where there was silence.

---

# L1b. A piece has a copy in this browser

**Goal.** Closing, reloading, a failed save, read-only mode or no server no longer lose edits to a piece.

**The defect (B007), confirmed.** `leaving`, `persistence.ts:422`, reads only the typeface store. `leavePiece`, `lettering.ts:147`, returns `true` in read-only mode with unsaved edits. `copies.ts` has no key for pieces, and `loadLettering` with no server (118) shows an empty form. Even so, the banner (`Chrome.tsx:52`) and the read-only toast (`persistence.ts:226`) say that changes stay in this browser.

**For the designer, how the warning differs from the typeface's:** a piece asks before leaving whenever its last edits are neither saved nor copied, also in read-only mode and while a text is being typed; a typeface never asks in read-only mode.

**The reviewer's tests and the ones that hold them now.** X1: `what the server's piece replaced…` (L1a). X2: `what a copy held is unsaved again…`. X3: `a proposal for a piece that is not open…` (L1a). X4: `another piece or typeface opened…` (L1a). X5: `read-only: a piece left with its copy…`. X6: `edits that ran out of retries…` (L1a). X7: `a conflict whose other side…` (L1a). X8: `a copy older than the saved piece…`. X9: `read-only with no room…`. X10: `leaving with a conflict…`. X11: `the typeface goes to the trash elsewhere…`.

**Scope.** Copy, warning, recovery, offline start, read-only. **Not in scope:** snapshots for pieces; undoing «Descartar»; undo after a reload; clearing the copies of a typeface that is erased (L3, below).

**Files.** `apps/web/src/lib/copies.ts`, `apps/web/src/lib/lettering.ts`, `apps/web/src/lib/persistence.ts`, `apps/web/src/lib/safety.test.ts`, `apps/web/src/components/Chrome.tsx`, `apps/web/src/modes/Lettering.tsx`, `docs/copy-audit/decisions/web.json` and the two generated files. `rules.ts` does not change.

**Depends on.** L1a: `replacePiece`, `resave` in `catchUpLettering`, and an autosave that looks at `dirty`.

**What is written to the browser.** IndexedDB, database `fontlab-copias`, version 1, store `copias`: the ones there now, so no upgrade.

- Key `pieza/<project>/<piece>/<window>`, value `{ at: number, comp: Composition }`, where `comp.rev` is the revision the edits were made on. A few KB, written 400 ms after a change (also during a drag or while typing), and at once when the window is hidden or left.
- It goes away when the save lands, when undo returns to the saved piece, when the designer takes the server's piece, when it is found equal to what the server has, or when its offer is answered.
- With no server and nothing open, a record under the bare window id is written and dropped at once, to learn whether this browser keeps anything.
- **Old data:** none for pieces. The keys of typefaces are read and written as before.
- **After a revert:** `pieza/…` records stay and nothing reads them. If L1b returns, they are offered again.

**Write this test first**, at the end of `apps/web/src/lib/safety.test.ts`, which already replaces `disk` with a map. The first lines replace the imports from `bun:test`, `./lettering` and `./persistence`, and the line that defines `EventSource`:

```ts
import { afterEach, beforeEach, expect, spyOn, test } from 'bun:test'
import { newComposition, type Composition } from '@lab/lettering'
import { backUpPiece, discardLeft, leavePiece, loadLettering, openComposition, recoverLeft, resolveLetteringConflict, saveLettering, startLetteringAutosave, switchProject, useLettering } from './lettering'
import { backToSaved, backUp, boot, goOffline, openProject, reconnect, recover, recoverSnapshot, saveNow, startPersistence, syncProjects } from './persistence'
Object.assign(globalThis, { EventSource: globalThis.EventSource ?? class { close() {} addEventListener() {} }, history: globalThis.history ?? { replaceState: () => {} } })

// ---------- the same for a piece ----------

const piece: Composition = { ...newComposition('logo', 'nasqa', { seed: 7 }), rev: 1 }, L = useLettering, lt = () => L.getState()
const realLettering = { ...api.lettering }
/** A piece of `a` open and followed as the dashboard does, in a page that can be left. */
const withPiece = async (run: (leave: () => boolean) => Promise<void>, over: Partial<typeof api.lettering> = {}) => {
  const had = Object.fromEntries(['window', 'document'].map((k) => [k, (globalThis as never)[k]])), window = new EventTarget()
  Object.assign(globalThis, { window, document: Object.assign(new EventTarget(), { visibilityState: 'visible' }) })
  const saved: Record<string, Composition> = { logo: piece }
  Object.assign(api.lettering, {
    list: async () => Object.values(saved).map((c) => ({ name: c.name, text: c.text, source: c.source, finish: 'mono', rev: c.rev ?? 0 })),
    get: async (_: string, name: string) => { if (!saved[name]) throw new ApiError(404, null, 'gone'); return structuredClone(saved[name]) },
    put: async (_: string, c: Composition) => (saved[c.name] = { ...c, rev: (c.rev ?? 0) + 1 }),
    proposals: async () => [], ...over,
  })
  L.setState({ projectId: null, comp: null, list: [], past: [], future: [], gestureStart: null, serverRev: 0, left: [] })
  const stops = [startPersistence(), startLetteringAutosave()]
  try {
    await loadLettering('a')
    await run(() => { const e = new Event('beforeunload', { cancelable: true }); window.dispatchEvent(e); return e.defaultPrevented })
  } finally {
    stops.forEach((stop) => stop())
    Object.assign(api.lettering, realLettering)
    L.setState({ projectId: null, comp: null, list: [], past: [], future: [], gestureStart: null, dirty: false, conflict: null, error: null })
    await Bun.sleep(5)
    for (const [k, v] of Object.entries(had)) v === undefined ? delete (globalThis as never)[k] : Object.assign(globalThis, { [k]: v })
  }
}
const type = (text: string) => lt().edit('Texto', (c) => ({ ...c, text }))
const copies = () => [...held.keys()].filter((k) => k.startsWith('pieza/'))
/** The window dies: its copy is now of a window that is gone, and the page starts again. */
const die = () => {
  for (const k of copies()) { held.set(k.replace(/[^/]+$/, 'muerta'), held.get(k)); held.delete(k) }
  L.setState({ projectId: null, comp: null, list: [], past: [], future: [], gestureStart: null, dirty: false, error: null, conflict: null })
}
const fails = { put: async () => { throw new ApiError(500, null, 'boom') } }

test('leaving a piece that is neither saved nor copied asks first, also while a text is being typed; once copied it does not', () => withPiece(async (leave) => {
  expect(leave()).toBe(false)
  lt().edit('Texto', (c) => ({ ...c, text: 'a medias' }), { transient: true })
  expect(leave()).toBe(true)
  await Bun.sleep(5)
  expect([leave(), copies().length]).toEqual([false, 1])
  full()
  type('no cabe')
  expect(leave()).toBe(true)
  await Bun.sleep(5)
  expect(leave()).toBe(true)
}, fails))

/** What is on offer, as text. */
const offers = () => lt().left.map((x) => `${x.project}/${x.comp.name}: ${x.comp.text}`)

test('a piece that a dead window left unsaved is offered until answered, comes back as one undo step, and is let go once saved', () => withPiece(async (leave) => {
  type('perdida')
  leave()
  await Bun.sleep(5)
  die()
  Object.assign(api.lettering, { put: async (_: string, c: Composition) => ({ ...c, rev: 2 }) })
  await loadLettering('a')
  expect([lt().comp?.text, copies(), offers()]).toEqual(['nasqa', ['pieza/a/logo/muerta'], ['a/logo: perdida']])
  await recoverLeft(lt().left[0])
  await Bun.sleep(5)
  expect([lt().comp?.text, lt().dirty, lt().past.length, copies(), offers()]).toEqual(['perdida', false, 1, [], []])
  lt().undo()
  expect(lt().comp?.text).toBe('nasqa')
}, fails))

test('either answer lets go of every older copy of that piece, and of no other', () => withPiece(async () => {
  for (const answer of [recoverLeft, discardLeft]) {
    die()
    held.clear()
    held.set('pieza/a/logo/m1', { at: 3, comp: { ...piece, text: 'última', rev: 9 } })
    held.set('pieza/a/logo/m2', { at: 2, comp: { ...piece, text: 'vieja', rev: 9 } })
    held.set('pieza/a/otra/m1', { at: 1, comp: { ...piece, name: 'otra', rev: 0 } })
    await loadLettering('a')
    expect(offers()).toEqual(['a/logo: última', 'a/otra: nasqa'])
    await answer(lt().left[0])
    await Bun.sleep(5)
    expect([lt().comp?.text, offers(), copies()]).toEqual([answer === recoverLeft ? 'última' : 'nasqa', ['a/otra: nasqa'], ['pieza/a/otra/m1']])
  }
}, { put: async (_, c) => ({ ...c, rev: 10 }) as never }))

test('a copy older than the saved piece waits for the designer to choose, also after a reload', () => withPiece(async () => {
  const now = { ...piece, text: 'mucho trabajo', rev: 40 }
  let puts = 0
  Object.assign(api.lettering, { get: async () => now, put: async (_: string, c: Composition) => (puts++, { ...c, rev: 41 }) })
  for (const round of [1, 2]) {
    die()
    if (round === 1) held.set('pieza/a/logo/muerta', { at: 1, comp: { ...piece, text: 'vieja', rev: 1 } })
    await loadLettering('a')
    await recoverLeft(lt().left[0])
    await Bun.sleep(1000)
    expect([lt().comp?.text, lt().conflict?.text, lt().dirty, puts, copies().length]).toEqual(['vieja', 'mucho trabajo', true, 0, 1])
  }
  resolveLetteringConflict('theirs')
  expect([lt().comp?.text, lt().serverRev, lt().dirty]).toEqual(['mucho trabajo', 40, false])
  await Bun.sleep(5)
  expect(copies()).toEqual([])
  lt().undo()
  resolveLetteringConflict('mine')
  await saveLettering()
  expect([lt().comp?.text, puts]).toEqual(['vieja', 1])
}))

test('a copy the server already has goes away without a word; one that cannot be read stays and is logged; a piece never saved comes back whole', () => withPiece(async () => {
  die()
  held.set('pieza/a/logo/muerta', { at: 1, comp: piece })
  held.set('pieza/a/nueva/muerta', { at: 2, comp: { ...piece, name: 'nueva', text: 'otra', rev: 0 } })
  held.set('pieza/a/logo/rota', { at: 3, comp: { name: 'logo' } })
  const warn = spyOn(console, 'warn').mockImplementation(() => {})
  await loadLettering('a')
  expect([copies().sort(), offers(), warn.mock.calls.map((c) => c[0])]).toEqual([['pieza/a/logo/rota', 'pieza/a/nueva/muerta'], ['a/nueva: otra'], ['[font-lab] unreadable copy of a piece: a/rota']])
  warn.mockRestore()
  await recoverLeft(lt().left[0])
  await Bun.sleep(5)
  expect([lt().comp?.name, lt().comp?.text, lt().serverRev, lt().dirty, copies()]).toEqual(['nueva', 'otra', 1, false, ['pieza/a/logo/rota']])
}))

test('read-only: a piece left with its copy opens as it was left, one undo step from the saved one', () => withPiece(async () => {
  S.setState({ readOnly: true })
  type('primera')
  expect(await leavePiece()).toBe(true)
  await openComposition('logo')
  expect([lt().comp?.text, lt().copied === lt().comp, lt().past.length]).toEqual(['primera', true, 1])
  type('segunda')
  await Bun.sleep(450)
  lt().undo()
  expect(lt().comp?.text).toBe('primera')
  lt().undo()
  expect([lt().comp?.text, lt().dirty]).toEqual(['nasqa', false])
  await Bun.sleep(5)
  expect(copies()).toEqual([])
}))

test('read-only with no room in the browser: leaving asks, and lets go; back at the saved piece there is nothing to ask', () => withPiece(async (leave) => {
  const had = globalThis.confirm, asked: string[] = []
  let answer = false
  Object.assign(globalThis, { confirm: (text: string) => (asked.push(text), answer) })
  try {
    S.setState({ readOnly: true })
    full()
    type('no cabe')
    expect([await leavePiece(), asked.length, lt().comp?.text, lt().uncopied]).toEqual([false, 1, 'no cabe', true])
    answer = true
    expect([await leavePiece(), asked.length]).toEqual([true, 2])
    expect(leave()).toBe(true)
    lt().undo()
    expect([lt().dirty, await leavePiece(), asked.length, leave()]).toEqual([false, true, 2, false])
  } finally {
    Object.assign(globalThis, { confirm: had })
  }
}))

test('what a copy held is unsaved again once the copy is gone: undoing back to it asks or copies', () => withPiece(async (leave) => {
  type('mía')
  await Bun.sleep(450)
  expect([copies().length, lt().copied === lt().comp]).toEqual([1, true])
  L.setState({ conflict: { ...piece, text: 'suya', rev: 5 } })
  resolveLetteringConflict('theirs')
  await Bun.sleep(5)
  expect(copies()).toEqual([])
  lt().undo()
  expect([lt().comp?.text, leave()]).toEqual(['mía', true])
  await Bun.sleep(5)
  expect(copies().length).toBe(1)
}, fails))

test('a copy dropped while it was being written does not count as kept', () => withPiece(async () => {
  const put = disk.put
  disk.put = async (k, v) => { await put(k, v); await Bun.sleep(20) }
  type('mía')
  const writing = backUpPiece()
  L.setState({ conflict: { ...piece, text: 'suya', rev: 5 } })
  resolveLetteringConflict('theirs')
  lt().undo()
  await writing
  expect([lt().comp?.text, lt().dirty, lt().copied, copies()]).toEqual(['mía', true, null, []])
}, fails))

test('the state of a piece says that this browser has it only when it does', () => withPiece(async () => {
  type('uno')
  expect([lt().copied, lt().uncopied]).toEqual([null, false])
  await backUpPiece()
  expect([lt().copied === lt().comp, lt().uncopied]).toEqual([true, false])
  full()
  type('dos')
  await backUpPiece()
  expect([lt().copied === lt().comp, lt().uncopied]).toEqual([false, true])
  // nothing open and no server: asked before anything is at stake
  L.setState({ projectId: null, comp: null, dirty: false, uncopied: false })
  held.clear()
  S.setState({ server: 'offline' })
  await loadLettering('a')
  expect(lt().uncopied).toBe(true)
}, fails))

test('leaving with a conflict on screen keeps it there', () => withPiece(async (leave) => {
  type('mía')
  await saveLettering()
  expect(lt().conflict).not.toBeNull()
  let puts = 0
  Object.assign(api.lettering, { put: async () => { puts++; throw new ApiError(409, null, 'rev') } })
  expect(leave()).toBe(true)
  await Bun.sleep(20)
  expect([!!lt().conflict, puts, copies().length]).toEqual([true, 0, 1])
}, { put: async () => { throw new ApiError(409, null, 'rev') } }))

test('the typeface goes to the trash elsewhere: the last edits of its open piece are copied first', () => withPiece(async () => {
  type('última')
  api.getProject = async (id) => { if (id === 'a') throw new ApiError(404, null, 'gone'); return { ...newProject('b', 'Beta'), rev: 1 } }
  api.listProjects = async () => [{ id: 'b', family: 'Beta' }] as never
  await syncProjects()
  await loadLettering('b')
  expect([st().project.id, copies()]).toEqual(['b', [`pieza/a/logo/${windowId}`]])
}, fails))

test('with no server at start the unsaved piece opens; back online it is saved, not swapped', () => withPiece(async () => {
  die()
  held.set('pieza/a/logo/muerta', { at: 2, comp: { ...piece, text: 'sin conexión' } })
  S.setState({ server: 'offline' })
  await loadLettering('a')
  expect([lt().comp?.text, lt().dirty, lt().serverRev]).toEqual(['sin conexión', true, 1])
  S.setState({ server: 'online' })
  await loadLettering('a')
  await Bun.sleep(5)
  expect([lt().comp?.text, lt().dirty, lt().serverRev, copies()]).toEqual(['sin conexión', false, 2, []])
}))

test('a piece made with no typeface at all is offered in the one that opens, and never over a piece of the same name', () => withPiece(async () => {
  die()
  // made in this window, and not copied yet when the typeface opens
  L.setState({ projectId: 'local', comp: { ...piece, text: 'suelta', rev: 0 }, dirty: true })
  await loadLettering('a')
  expect([lt().comp?.text, offers()]).toEqual(['nasqa', ['local/logo: suelta']])
  await recoverLeft(lt().left[0])
  await Bun.sleep(5)
  expect([lt().comp?.name, lt().comp?.text, lt().dirty, copies(), lt().list.map((x) => x.name)]).toEqual(['logo-2', 'suelta', false, [], ['logo', 'logo-2']])
}))
```

`bun test apps/web/src/lib/safety.test.ts --timeout 60000`. `backUpPiece`, `discardLeft` and `recoverLeft` do not exist yet, so to see each test fail, and not the file fail to load, add for that run only three empty functions with those names at the end of `lettering.ts`. Seen like that on `main` and on L1a: 18 pass, **these 14 fail**:

```
Expected: true   Received: false
(fail) leaving a piece that is neither saved nor copied asks first, also while a text is being typed; once copied it does not
-   [ "pieza/a/logo/muerta" ],  [ "a/logo: perdida" ],
+   [],  [],
(fail) a piece that a dead window left unsaved is offered until answered, comes back as one undo step, and is let go once saved
- [ "a/logo: última", "a/otra: nasqa" ]
+ []
(fail) either answer lets go of every older copy of that piece, and of no other
-   "vieja",  true,  0,
+   undefined,  false,  1,
(fail) a copy older than the saved piece waits for the designer to choose, also after a reload
+     "pieza/a/logo/muerta",                -   [ "a/nueva: otra" ],
(fail) a copy the server already has goes away without a word; one that cannot be read stays and is logged; a piece never saved comes back whole
-   "primera",  true,  1,
+   "nasqa",  false,  0,
(fail) read-only: a piece left with its copy opens as it was left, one undo step from the saved one
-   false,  1,  "no cabe",                  (it left without asking)
(fail) read-only with no room in the browser: leaving asks, and lets go; back at the saved piece there is nothing to ask
-   1,  true,
+   0,  false,
(fail) what a copy held is unsaved again once the copy is gone: undoing back to it asks or copies
-   "mía",  true,  null,
+   "suya",  false,  undefined,             (on main; on L1a the same line fails on `null`)
(fail) a copy dropped while it was being written does not count as kept
-   null,  false,
+   undefined,  undefined,
(fail) the state of a piece says that this browser has it only when it does
Expected: true   Received: false
(fail) leaving with a conflict on screen keeps it there
-   [ "pieza/a/logo/<window>" ],
+   [],
(fail) the typeface goes to the trash elsewhere: the last edits of its open piece are copied first
-   "sin conexión",  true,
+   undefined,  false,
(fail) with no server at start the unsaved piece opens; back online it is saved, not swapped
-   [ "local/logo: suelta" ],
+   [],
(fail) a piece made with no typeface at all is offered in the one that opens, and never over a piece of the same name
```

On the first prototype 12 of the 14 failed as well; some of them only because it offered through a toast. The reviewer's own tests are what shows the faults that prototype had.

**The change.**

- **State.** `saved` is the piece as the server is known to hold it, `copied` the piece as this browser holds it, `uncopied` that the last try failed, `left` the offers. Comparing objects is enough: every edit makes a new one.
- **`backUpPiece`** writes the copy and answers whether it could. If the copy was dropped while it was being written, it does not count as kept.
- **`forgetCopy`** drops this window's copy and clears `copied`. Nothing else drops it, except answering an offer.
- **`unsaved`** decides `dirty` on undo and redo: back at `saved` there is nothing to save, unless a save is on its way, one failed, or a conflict is open.
- **`guardPiece`** ends the gesture (typing in «Texto» is one until the field loses focus, and a reload does not blur it), copies, sends with `resave`, and returns true if the copy was not already there.
- **`leavePiece`** in read-only mode: true with the copy kept; if it cannot be kept, the browser's own dialog asks.
- **`openComposition`** reads the saved piece and this window's own copy, or the one being recovered, and puts it over the saved one with `putBack`: one undo step. If the copy is older than the saved piece, it opens the existing conflict strip and saves nothing. The copy keeps its old revision, so the choice is still pending after a reload.
- **`findLeft`** runs when the pieces of a typeface load: the newest copy of each piece, those of dead windows and those this window left. A piece made with no typeface open is offered too, and takes a free name.
- **The strip `LeftFlag`** shows one offer at a time, the open piece's first, also over the empty form. Either answer calls `answered`, which drops that copy and the older ones of the same piece, never the copy of what is on the table.

```diff
--- a/apps/web/src/lib/copies.ts
+++ b/apps/web/src/lib/copies.ts
@@ -1,7 +1,8 @@
 import type { Project } from '@lab/engine'
+import type { Composition } from '@lab/lettering'
 import { type Snapshot, ls } from './store'
 
-/** This browser's own copies of the work: `snap/<project>/<id>` a snapshot, `open/<project>/<window>` what a window has not saved yet, `local/<project>` the last state seen, `ref/<project>` the state its changes are compared with, `abierta/<project>/<time>` how it was when a window opened it. */
+/** This browser's own copies of the work: `snap/<project>/<id>` a snapshot, `open/<project>/<window>` what a window has not saved yet, `local/<project>` the last state seen, `ref/<project>` the state its changes are compared with, `abierta/<project>/<time>` how it was when a window opened it, `pieza/<project>/<piece>/<window>` a piece a window has not saved yet. */
 export type Pending = { at: number; project: Project }
 export const windowId = Math.random().toString(36).slice(2, 10)
 const LOCK = 'fontlab:ventana:', SNAPSHOTS = 20
@@ -65,12 +66,25 @@ export const dropReferences = (id: string) => quiet(Promise.all([disk.drop(`ref/
 
 export const keepPending = (project: Project) => did(disk.put(`open/${project.id}/${windowId}`, { at: Date.now(), project } satisfies Pending))
 export const dropPending = (id: string, of = windowId) => disk.drop(`open/${id}/${of}`).catch(() => {})
-/** What windows that are gone left unsaved, newest first. */
-export const orphans = async (id: string): Promise<(Pending & { window: string })[]> => {
-  const [all, alive] = await Promise.all([disk.all(`open/${id}/`).catch(() => []), disk.alive().catch(() => null)])
-  return all.map(([k, v]) => ({ ...(v as Pending), window: k.split('/').at(-1)! }))
-    .filter((c) => c.window !== windowId && (alive ? !alive.has(c.window) : Date.now() - c.at > 10_000)).sort((a, b) => b.at - a.at)
+/** Unsaved work under `from`, newest first, without what other windows still have open. */
+const unsavedUnder = async <T extends { at: number }>(from: string): Promise<(T & { window: string })[]> => {
+  const [all, alive] = await Promise.all([disk.all(from).catch(() => []), disk.alive().catch(() => null)])
+  return all.map(([k, v]) => ({ ...(v as T), window: k.split('/').at(-1)! }))
+    .filter((c) => c.window === windowId || (alive ? !alive.has(c.window) : Date.now() - c.at > 10_000)).sort((a, b) => b.at - a.at)
 }
+/** What windows that are gone left unsaved, newest first. */
+export const orphans = async (id: string) => (await unsavedUnder<Pending>(`open/${id}/`)).filter((c) => c.window !== windowId)
+
+export type PendingPiece = { at: number; comp: Composition }
+export type LeftPiece = PendingPiece & { project: string; window: string }
+export const keepPiece = (project: string, comp: Composition) => did(disk.put(`pieza/${project}/${comp.name}/${windowId}`, { at: Date.now(), comp } satisfies PendingPiece))
+export const dropPiece = (project: string, name: string, of = windowId) => disk.drop(`pieza/${project}/${name}/${of}`).catch(() => {})
+/** What this window left unsaved of a piece. */
+export const ownPiece = async (project: string, name: string) => ((await disk.get(`pieza/${project}/${name}/${windowId}`).catch(() => null)) ?? null) as PendingPiece | null
+/** Pieces of a project left unsaved, newest first, or the copies of one of them. This window's own too: read-only, a piece is left with its copy. */
+export const leftPieces = async (project: string, name?: string): Promise<LeftPiece[]> => (await unsavedUnder<PendingPiece>(`pieza/${project}/${name ? `${name}/` : ''}`)).map((c) => ({ ...c, project }))
+/** Whether this browser keeps anything at all, asked with nothing at stake. */
+export const canKeep = async () => { const ok = await did(disk.put(windowId, 1)); quiet(disk.drop(windowId)); return ok }
 
 export const download = (p: Project) => {
   const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([JSON.stringify(p, null, 1)], { type: 'application/json' })), download: `${p.meta.family} ${new Date().toLocaleString('sv').slice(0, 16).replace(':', '.')}.json` })
```

```diff
--- a/apps/web/src/lib/lettering.ts
+++ b/apps/web/src/lib/lettering.ts
@@ -3,6 +3,7 @@ import { create } from 'zustand'
 import type { Project } from '@lab/engine'
 import { compose, fontSource, newComposition, parseComposition, renderSvg, speciesOf, type Composition, type LetterSource, type PlacedLetter, type Scene } from '@lab/lettering'
 import { api, ApiError, isAbort, letteringPath, logApi, outcomeOf, type LetteringProposal, type LetteringSummary } from './api'
+import { canKeep, dropPiece, keepPiece, leftPieces, ownPiece, windowId, type LeftPiece } from './copies'
 import { isGone, openProject, settle } from './persistence'
 import { goToType, useStore } from './store'
 
@@ -20,6 +21,14 @@ type LState = {
   dirty: boolean
   saving: boolean
   error: string | null
+  /** the piece as the server is known to hold it: undoing back to it leaves nothing to save */
+  saved: Composition | null
+  /** the piece as this browser holds it in its copy */
+  copied: Composition | null
+  /** the last try to keep a copy failed */
+  uncopied: boolean
+  /** unsaved pieces found in this browser, waiting for an answer: the newest copy of each */
+  left: LeftPiece[]
   /** server copy after a 409 */
   conflict: Composition | null
   selected: number | null
@@ -49,6 +58,10 @@ export const useLettering = create<LState>()((set, get) => ({
   dirty: false,
   saving: false,
   error: null,
+  saved: null,
+  copied: null,
+  uncopied: false,
+  left: [],
   conflict: null,
   selected: null,
   proposals: [],
@@ -83,7 +96,8 @@ export const useLettering = create<LState>()((set, get) => ({
     const { past, comp, future } = get()
     const e = past.at(-1)
     if (!e || !comp) return
-    set({ comp: e.comp, past: past.slice(0, -1), future: [{ comp, label: e.label }, ...future], dirty: true, lastLabel: `Deshacer: ${e.label}` })
+    set({ comp: e.comp, past: past.slice(0, -1), future: [{ comp, label: e.label }, ...future], dirty: unsaved(e.comp), lastLabel: `Deshacer: ${e.label}` })
+    if (!get().dirty) forgetCopy()
   },
   redo: () => {
     if (get().composeWith) return
@@ -91,11 +105,14 @@ export const useLettering = create<LState>()((set, get) => ({
     const { past, comp, future } = get()
     const e = future[0]
     if (!e || !comp) return
-    set({ comp: e.comp, future: future.slice(1), past: [...past, { comp, label: e.label }], dirty: true, lastLabel: `Rehacer: ${e.label}` })
+    set({ comp: e.comp, future: future.slice(1), past: [...past, { comp, label: e.label }], dirty: unsaved(e.comp), lastLabel: `Rehacer: ${e.label}` })
+    if (!get().dirty) forgetCopy()
   },
 }))
 
 const L = useLettering
+/** Whether this state of the piece still has to be saved. A save on its way, or one that failed without an answer, may have left another on the server. */
+const unsaved = (comp: Composition) => ((s) => comp !== s.saved || s.saving || !!s.error || !!s.conflict)(L.getState())
 useStore.subscribe((s, was) => { if (s.mode !== was.mode) L.getState().endGesture() })
 const toast = (text: string, tone?: 'error' | 'agent') => useStore.getState().toast({ text, tone })
 const online = () => useStore.getState().server === 'online'
@@ -116,16 +133,25 @@ let openCtrl: AbortController | null = null
 const supersede = (prev: AbortController | null) => (prev?.abort(), new AbortController())
 
 export const loadLettering = async (projectId: string) => {
-  if (!online()) return L.setState({ projectId, list: [], proposals: [] })
+  if (!online()) {
+    L.setState({ projectId, list: [], proposals: [] })
+    if (useStore.getState().server === 'offline' && !L.getState().comp) await openLeft(projectId)
+    return
+  }
   const ctrl = (loadCtrl = supersede(loadCtrl))
   const switched = L.getState().projectId !== projectId
   if (switched) openCtrl?.abort()
-  L.setState({ projectId, loading: true, ...(switched ? { comp: null, gestureStart: null, past: [], future: [], selected: null, previewProposal: null, composeWith: L.getState().composeWith === projectId ? projectId : null, error: null } : {}) })
+  // made with no typeface open, and not copied yet
+  if (switched) void backUpPiece()
+  L.setState({ projectId, loading: true, ...(switched ? { comp: null, saved: null, copied: null, left: [], dirty: false, conflict: null, gestureStart: null, past: [], future: [], selected: null, previewProposal: null, composeWith: L.getState().composeWith === projectId ? projectId : null, error: null } : {}) })
   try {
     const [list, proposals] = await Promise.all([api.lettering.list(projectId, ctrl.signal), api.lettering.proposals(projectId, ctrl.signal).catch((e) => (isAbort(e) ? Promise.reject(e) : []))])
     // an error left by a failed save stays until the save goes through
     L.setState({ list, proposals, loading: false, ...(L.getState().dirty ? {} : { error: null }) })
     if (!L.getState().comp && list[0]) await openComposition(list[0].name)
+    // edits made while there was no server
+    resave()
+    await findLeft(projectId)
   } catch (e) {
     if (!isAbort(e)) L.setState({ loading: false, error: `No se pudo cargar el lettering: ${why(e)}.` })
   }
@@ -144,8 +170,8 @@ export const freeName = (family: string, taken: string[]) => {
 
 /** Before another piece or project takes the place of this one: false, and says why, while its edits are not safe on the server. */
 export const leavePiece = async () => {
-  if (useStore.getState().readOnly) return true
   L.getState().endGesture()
+  if (useStore.getState().readOnly) return (await backUpPiece()) || confirm(`«${L.getState().comp?.name}» tiene cambios sin guardar, y este navegador no pudo guardar una copia. ¿Salir y perderlos?`)
   for (let round = 0; round < 3 && L.getState().comp && (L.getState().dirty || L.getState().saving); round++) {
     if (L.getState().saving) await new Promise<void>((done) => {
       const off = L.subscribe((s) => s.saving || (off(), done()))
@@ -178,13 +204,21 @@ export const openTypeface = async (id: string) => {
   if (await switchProject(id)) goToType()
 }
 
-export const openComposition = async (name: string) => {
+/** The saved piece, with what this browser has of it and never got saved over it: `left`, or this window's own copy. */
+export const openComposition = async (name: string, left?: LeftPiece) => {
   const { projectId } = L.getState()
   if (!projectId) return
   const ctrl = (openCtrl = supersede(openCtrl))
   try {
-    const comp = await api.lettering.get(projectId, name, ctrl.signal)
-    L.setState({ comp, serverRev: comp.rev ?? 0, past: [], future: [], dirty: false, gestureStart: null, selected: null, conflict: null, error: null, previewProposal: null })
+    const [saved, own] = await Promise.all([api.lettering.get(projectId, name, ctrl.signal), left ? null : ownPiece(projectId, name)])
+    if (ctrl.signal.aborted) return
+    const kept = left?.comp ?? (own && validComposition(own.comp)), over = kept && !sameContent(kept, saved) ? kept : null, { comp } = L.getState()
+    // recovered over the piece that is open: its undo steps stay
+    const open = left && over && comp?.name === name
+    L.setState({ ...(open ? { saved: sameContent(comp, saved) ? comp : saved } : { comp: saved, saved, past: [], future: [] }), copied: null, serverRev: saved.rev ?? 0, dirty: false, gestureStart: null, selected: null, conflict: null, error: null, previewProposal: null })
+    if (over) putBack(over, saved)
+    if (own && over) L.setState({ copied: over })
+    else if (own && kept) forgetCopy()
   } catch (e) {
     if (!isAbort(e)) L.setState({ error: `No se pudo abrir «${name}»: ${why(e)}.` })
   }
@@ -197,7 +231,8 @@ let accepting = false
 const replacePiece = (next: Composition, label: string) => {
   L.getState().endGesture()
   const { comp, past } = L.getState()
-  L.setState({ comp: next, serverRev: next.rev ?? 0, past: comp ? [...past, { comp, label }].slice(-200) : [], future: [], dirty: false, conflict: null, error: null, selected: null, previewProposal: null })
+  L.setState({ comp: next, saved: next, serverRev: next.rev ?? 0, past: comp ? [...past, { comp, label }].slice(-200) : [], future: [], dirty: false, conflict: null, error: null, selected: null, previewProposal: null })
+  forgetCopy()
 }
 
 /** The open piece as someone else saved it. Only while the designer is not on it, checked again when the answer arrives: an edit made meanwhile stays, and its save reports the conflict. */
@@ -227,7 +262,7 @@ const refreshProposals = latest((id) => api.lettering.proposals(id), (proposals)
 
 export const createComposition = (name: string, text: string, source?: Composition['source']) => {
   const comp = newComposition(name, text, { ...(source && { source }), seed: Math.floor(Math.random() * 1e6), canvas: { width: 1600, height: 1000, padding: 0.08 } })
-  L.setState({ comp, serverRev: 0, past: [], future: [], dirty: true, selected: null, conflict: null, previewProposal: null, composeWith: null })
+  L.setState({ comp, saved: null, copied: null, serverRev: 0, past: [], future: [], dirty: true, selected: null, conflict: null, previewProposal: null, composeWith: null })
   void saveLettering()
 }
 
@@ -255,10 +290,11 @@ export const saveLettering = async (attempt = 1) => {
   const sent = s.comp
   L.setState({ saving: true })
   const done = (rev: number) => {
-    const now = L.getState()
+    const now = L.getState(), kept = { ...sent, rev }
     // edits made while saving stay dirty, and go out next
-    L.setState({ saving: false, serverRev: rev, dirty: now.comp !== sent, error: null, ...(now.comp === sent ? { comp: { ...sent, rev } } : {}) })
+    L.setState({ saving: false, serverRev: rev, dirty: now.comp !== sent, error: null, saved: kept, ...(now.comp === sent ? { comp: kept } : {}) })
     if (now.comp !== sent) resave()
+    else forgetCopy()
     return now
   }
   const t0 = performance.now()
@@ -296,12 +332,121 @@ export const resolveLetteringConflict = (keep: 'mine' | 'theirs') => {
   void saveLettering()
 }
 
+// ---- this browser's copy of what is not saved --------------------------------------------------
+
+/** Copies dropped so far: one that was being written meanwhile may be gone too. */
+let drops = 0
+/** This window's copy of the open piece goes, and is forgotten: going back to what it held is unsaved work again. */
+const forgetCopy = () => {
+  const { projectId, comp } = L.getState()
+  drops++
+  L.setState({ copied: null })
+  if (projectId && comp) void dropPiece(projectId, comp.name)
+}
+
+/** The open piece's unsaved edits into this browser, those of a gesture in course too. False when they could not be kept. */
+export const backUpPiece = async () => {
+  const { projectId, comp, serverRev, dirty, gestureStart } = L.getState(), before = drops
+  if (!projectId || !comp || !(dirty || gestureStart) || isGone(projectId)) return true
+  const kept = await keepPiece(projectId, { ...comp, rev: serverRev }), now = L.getState()
+  if (now.projectId !== projectId || now.comp?.name !== comp.name) return kept
+  L.setState({ uncopied: !kept, ...(kept && before === drops ? { copied: comp } : {}) })
+  // saved, or undone, while the copy was being written
+  if (!now.dirty && !now.gestureStart) forgetCopy()
+  return kept
+}
+
+/** The window may go: the piece is copied and sent. True while its edits are neither on the server nor in this browser. */
+export const guardPiece = () => {
+  L.getState().endGesture()
+  const { comp, copied, dirty } = L.getState()
+  if (!comp || !dirty) return false
+  const risk = copied !== comp
+  if (risk) void backUpPiece()
+  resave()
+  return risk
+}
+
+/** The copies that can still be read; the others stay where they are, and the console says so. */
+const readable = async (projectId: string) =>
+  (await leftPieces(projectId)).flatMap((c) => {
+    const comp = validComposition(c.comp)
+    if (!comp) console.warn(`[font-lab] unreadable copy of a piece: ${projectId}/${c.window}`)
+    return comp ? [{ ...c, comp }] : []
+  })
+
+/** A copy over the piece as saved, as one more edit. Made on an older revision, it waits for the designer to choose instead of being saved. */
+const putBack = (comp: Composition, saved: Composition) => {
+  if ((comp.rev ?? 0) < (saved.rev ?? 0)) L.setState({ serverRev: comp.rev ?? 0, conflict: saved })
+  L.getState().edit('Recuperar lo que no se guardó', () => comp)
+}
+
+/** An offer is answered: that copy and the older ones of the same piece go. */
+const answered = async (left: LeftPiece) => {
+  const { projectId, comp } = L.getState(), name = left.comp.name
+  L.setState((s) => ({ left: s.left.filter((x) => x !== left) }))
+  // the copy of what is on the table is not an old one
+  const inUse = (c: LeftPiece) => c.window === windowId && projectId === left.project && comp?.name === name && L.getState().dirty
+  await Promise.all((await leftPieces(left.project, name)).filter((c) => c.at <= left.at && !inUse(c)).map((c) => dropPiece(left.project, name, c.window)))
+}
+export const discardLeft = answered
+
+/** Puts a copy on the table: over the saved piece, or whole when the server does not have it. */
+export const recoverLeft = async (left: LeftPiece) => {
+  const { projectId } = L.getState()
+  if (!projectId || !(await leavePiece())) return
+  const { list } = L.getState(), names = list.map((x) => x.name), own = left.project === projectId
+  if (own && names.includes(left.comp.name)) {
+    await openComposition(left.comp.name, left)
+    // it could not be opened, and the error is in view: the offer stays
+    if (L.getState().comp?.name !== left.comp.name || L.getState().error) return
+    L.setState({ composeWith: null })
+  } else {
+    // made with no typeface open: it never takes the place of a piece of this one
+    const comp = own ? left.comp : { ...left.comp, name: freeName(left.comp.name, names) }
+    L.setState({ comp, saved: null, copied: null, serverRev: 0, past: [], future: [], gestureStart: null, dirty: true, conflict: null, error: null, selected: null, previewProposal: null, composeWith: null })
+  }
+  if (await backUpPiece()) await answered(left)
+  else L.setState((s) => ({ left: s.left.filter((x) => x !== left) }))
+  resave()
+}
+
+let search = 0
+/** Unsaved pieces of this project in this browser, or made with no typeface open. What the server already has is let go. */
+const findLeft = async (projectId: string) => {
+  const mine = ++search, found: LeftPiece[] = []
+  for (const c of [...(await readable(projectId)), ...(projectId === 'local' ? [] : await readable('local'))]) {
+    const s = L.getState(), name = c.comp.name, own = c.project === projectId
+    // what is on the table is already in view
+    if (c.window === windowId && own && s.comp?.name === name) continue
+    if (found.some((x) => x.project === c.project && x.comp.name === name)) continue
+    const saved = own && s.list.some((x) => x.name === name) ? await api.lettering.get(projectId, name).catch(() => null) : null
+    if (saved && sameContent(saved, c.comp)) await dropPiece(projectId, name, c.window)
+    else found.push(c)
+  }
+  if (mine === search && L.getState().projectId === projectId) L.setState({ left: found })
+}
+
+/** No server and nothing open: the last unsaved piece opens, and is saved when the server is back. */
+const openLeft = async (projectId: string) => {
+  const [left] = await readable(projectId)
+  if (L.getState().comp || L.getState().projectId !== projectId) return
+  if (!left) return L.setState({ uncopied: !(await canKeep()) })
+  L.setState({ comp: left.comp, saved: null, copied: null, serverRev: left.comp.rev ?? 0, past: [], future: [], gestureStart: null, dirty: true, conflict: null, error: null, selected: null })
+  if (await backUpPiece()) await answered(left)
+}
+
 /** Debounced autosave after the last committed edit (never mid-gesture). */
 export const startLetteringAutosave = () => {
   let t: ReturnType<typeof setTimeout> | undefined
   const close = () => L.getState().endGesture(), ends = ['blur', 'pagehide', 'pointercancel'] as const
   ends.forEach((e) => window.addEventListener(e, close))
+  let copy: ReturnType<typeof setTimeout> | undefined
   const stop = L.subscribe((s, prev) => {
+    if (s.comp !== prev.comp && (s.dirty || s.gestureStart)) {
+      clearTimeout(copy)
+      copy = setTimeout(() => void backUpPiece(), 400)
+    }
     const gestureEnded = !!prev.gestureStart && !s.gestureStart
     if ((s.comp === prev.comp && !gestureEnded) || !s.dirty || s.gestureStart || s.conflict) return
     clearTimeout(t)
```

```diff
--- a/apps/web/src/lib/persistence.ts
+++ b/apps/web/src/lib/persistence.ts
@@ -2,7 +2,7 @@ import { newProject, defaultMaster, type Project } from '@lab/engine'
 import { api, ApiError, connectEvents } from './api'
 import { download, dropLocal, dropPending, dropReferences, keepLocal, keepPending, keepSnapshot, localOf, orphans, signIn, snapshotsOf } from './copies'
 import { letterReason, refusal, wrongLetters } from './limits'
-import { catchUpLettering, onLetteringEvent } from './lettering'
+import { backUpPiece, catchUpLettering, guardPiece, onLetteringEvent } from './lettering'
 import { useStore, closeGesture, letGo, ls, type Snapshot, type TesterState, type Mode } from './store'
 import { normalizeProposal } from './proposals'
 
@@ -61,7 +61,7 @@ const adopt = (p: Project) => {
 
 /** The work itself, without what every save changes. */
 const work = ({ rev: _, updatedAt: __, ...p }: Project) => JSON.stringify(p)
-const hour = (at: number) => new Date(at).toLocaleString('es', { hour: '2-digit', minute: '2-digit', ...(Date.now() - at > 43_200_000 && { day: 'numeric', month: 'short' }) })
+export const hour = (at: number) => new Date(at).toLocaleString('es', { hour: '2-digit', minute: '2-digit', ...(Date.now() - at > 43_200_000 && { day: 'numeric', month: 'short' }) })
 const asSnapshot = (project: Project, label: string, at = Date.now()): Snapshot => ({ id: `s${at.toString(36)}${Math.random().toString(36).slice(2, 6)}`, label, project, at })
 
 /** Puts a kept copy back as one more edit: undoing it returns to what there was. */
@@ -315,6 +315,8 @@ export const syncProjects = async () => {
     S.setState({ unsaved: { why: `«${meta.family}» se eliminó desde otra ventana, y lo último que hiciste solo está aquí.`, letters: [], kept: false, gone: true } })
     return
   }
+  // a typeface in the trash keeps nothing more: its open piece first
+  await backUpPiece()
   forget(id)
   dropReferences(id)
   await openAnother(id)
@@ -418,8 +420,8 @@ export const backUp = async () => {
 export const startPersistence = () => {
   let backup: ReturnType<typeof setTimeout> | undefined
   signIn()
-  const hidden = () => { if (document.visibilityState === 'hidden') void (letGo(), backUp(), saveNow()) }
-  const leaving = (e: BeforeUnloadEvent) => { const s = S.getState(); if (s.dirty && !s.readOnly && backed !== s.project) { void backUp(); void saveNow(); e.preventDefault() } }
+  const hidden = () => { if (document.visibilityState === 'hidden') void (letGo(), backUp(), saveNow(), guardPiece()) }
+  const leaving = (e: BeforeUnloadEvent) => { if (guardPiece()) e.preventDefault(); const s = S.getState(); if (s.dirty && !s.readOnly && backed !== s.project) { void backUp(); void saveNow(); e.preventDefault() } }
   document.addEventListener('visibilitychange', hidden)
   window.addEventListener('beforeunload', leaving)
   // the end of a gesture can go unheard: the window left behind mid-drag, a slider that went away under the pointer
```

```diff
--- a/apps/web/src/components/Chrome.tsx
+++ b/apps/web/src/components/Chrome.tsx
@@ -67,7 +67,7 @@ export const StatusBar = () => {
   const readOnly = useStore((s) => s.readOnly)
   const rev = useStore((s) => s.serverRev)
   const dragging = useStore((s) => !!s.gestureStart)
-  const lt = useLettering(useShallow((s) => ({ dirty: s.dirty, saving: s.saving, error: s.error, rev: s.serverRev, name: s.comp?.name, preview: !!s.previewProposal })))
+  const lt = useLettering(useShallow((s) => ({ dirty: s.dirty, saving: s.saving, error: s.error, rev: s.serverRev, uncopied: s.uncopied, copied: !!s.comp && s.copied === s.comp, name: s.comp?.name, preview: !!s.previewProposal })))
   const open = useCriadero((s) => s.open)
   const criadero = (open === 'lettering' && mode === 'lettering' && !lt.preview) || (open === 'fuente' && mode === 'variations')
   const hints: Record<string, string> = {
@@ -82,7 +82,7 @@ export const StatusBar = () => {
   }
   const lettering = mode === 'lettering' && !!lt.name
   const save =
-    lettering ? (server !== 'online' ? 'Sin servidor: no se guarda' : readOnly ? 'Solo lectura' : lt.error ? lt.error : lt.saving ? 'Guardando…' : lt.dirty ? 'Cambios sin guardar' : `${lt.name} · rev ${lt.rev}`)
+    lettering ? (server !== 'online' ? (lt.copied ? 'Guardado en este navegador' : !lt.dirty ? `${lt.name} · rev ${lt.rev}` : lt.uncopied ? 'Sin servidor: no se guarda' : 'Cambios sin guardar') : readOnly ? (lt.dirty && lt.copied ? 'Solo lectura · cambios sólo en este navegador' : 'Solo lectura') : lt.error ? lt.error : lt.saving ? 'Guardando…' : lt.dirty ? 'Cambios sin guardar' : `${lt.name} · rev ${lt.rev}`)
     : server === 'offline' ? 'Guardado en este navegador'
     : readOnly ? (dirty ? 'Solo lectura · cambios sólo en este navegador' : `Solo lectura · rev ${rev}`)
     : saveError ? `Error al guardar: ${saveError}`
```

```diff
--- a/apps/web/src/modes/Lettering.tsx
+++ b/apps/web/src/modes/Lettering.tsx
@@ -4,9 +4,10 @@ import { DRAWN_SPECIES, enterFinish, FINISHES, LIMITS, mergeComposition, shownCh
 import { useStore } from '../lib/store'
 import { api } from '../lib/api'
 import { inField } from '../lib/nav'
+import { hour } from '../lib/persistence'
 import { useBlobUrl } from '../lib/hooks'
 import {
-  acceptLetteringProposal, createComposition, download, loadLettering, openComposition, rejectLetteringProposal, missingChars, missingMarks, freeName, RESERVED, leavePiece, openTypeface, renderLocal, resolveLetteringConflict, sourceFor, useLettering, useStageRender,
+  acceptLetteringProposal, createComposition, discardLeft, recoverLeft, download, loadLettering, openComposition, rejectLetteringProposal, missingChars, missingMarks, freeName, RESERVED, leavePiece, openTypeface, renderLocal, resolveLetteringConflict, sourceFor, useLettering, useStageRender,
 } from '../lib/lettering'
 import * as Ic from '../components/Icons'
 import { Criadero } from './Criadero'
@@ -50,7 +51,7 @@ const Empty = () => {
   const [typed, setName] = useState<string | null>(null), [creating, setCreating] = useState(false)
   const name = typed ?? (font ? freeName(family, list.map((x) => x.name)) : 'nasqa')
   const [text, setText] = useState(font ? clean(family).slice(0, LIMITS.text) : 'nasqa')
-  const loading = useLettering((s) => s.loading)
+  const loading = useLettering((s) => s.loading), uncopied = useLettering((s) => s.uncopied)
   const server = useStore((s) => s.server)
   const readOnly = useStore((s) => s.readOnly)
   if (loading) return <div className="stage-pad"><div className="skel" style={{ height: 28, width: 320, marginBottom: 12 }} /><div className="skel" style={{ height: 240 }} /></div>
@@ -68,7 +69,7 @@ const Empty = () => {
     <div className="stage-pad lt-empty">
       <h3>{font ? `Componer con ${family}` : 'Nueva pieza'}</h3>
       <p className="muted">Composiciones únicas (logotipos, títulos): cada letra es irrepetible y las conexiones se resuelven a medida. Las letras salen de cualquier fuente del laboratorio o del pincel orgánico.</p>
-      {server !== 'online' && <p className="muted">Sin servidor: la composición se renderiza aquí pero no se guarda.</p>}
+      {server !== 'online' && <p className="muted">{uncopied ? 'Sin servidor: la composición se renderiza aquí pero no se guarda.' : 'Sin servidor: la composición se renderiza aquí y se guarda en este navegador.'}</p>}
       <div className="row">
         <input className="field" value={name} onChange={(e) => setName(e.target.value.toLowerCase())} aria-label="Nombre de la composición" placeholder="nombre" />
         <input className="field" value={text} maxLength={LIMITS.text} onChange={(e) => setText(clean(e.target.value))} aria-label="Texto" placeholder="texto" />
@@ -355,6 +356,19 @@ const useKeys = () =>
 /** Beside Accept, always in view: what accepting a proposal for a piece replaces. */
 export const AcceptNote = ({ id }: { id: string }) => <span id={id}>Al aceptar se reemplaza la pieza entera, también lo que cambiaste después de esta propuesta.</span>
 
+/** Work on a piece that a window left unsaved: it waits here for an answer. The open piece's first, one at a time. */
+const LeftFlag = () => {
+  const left = useLettering((s) => s.left.find((x) => x.project === s.projectId && x.comp.name === s.comp?.name) ?? s.left[0])
+  if (!left) return null
+  return (
+    <div className="proposal-flag" role="status">
+      <span className="grow">«{left.comp.name}» tiene cambios que no llegaron a guardarse ({hour(left.at)}). Hay una copia en este navegador.</span>
+      <button className="btn sm" onClick={() => void discardLeft(left)}>Descartar</button>
+      <button className="btn sm primary" onClick={() => void recoverLeft(left)}>Recuperar</button>
+    </div>
+  )
+}
+
 export const Lettering = () => {
   const projectId = useStore((s) => s.project.id)
   const server = useStore((s) => s.server)
@@ -369,9 +383,10 @@ export const Lettering = () => {
   useEffect(() => void (booted && loadLettering(projectId)), [projectId, server, booted])
   const composeWith = useLettering((s) => s.composeWith)
   useKeys()
-  if (!comp || composeWith) return <Empty key={composeWith} />
+  if (!comp || composeWith) return <><LeftFlag /><Empty key={composeWith} /></>
   return (
     <>
+      <LeftFlag />
       {conflict && (
         <div className="proposal-flag" role="alert">
           <span className="grow">El servidor tiene la rev {conflict.rev} de “{conflict.name}”, que no incluye tus últimos cambios.</span>
```

**Do the strip's texts fit an old copy?** Yes. On screen, «El servidor tiene la rev 20 de “nasqa”, que no incluye tus últimos cambios.» is exact. The final wording says «se cambió en otro sitio mientras la editabas», a little loose for a copy from another day, and not false: the revision it was edited on is no longer the last. No new text.

What must not change: `orphans` for typefaces; the 900 ms autosave and its retries; an online piece that cannot be saved stays open.

**Mutations tried.** Each of these edits makes at least one test fail: never setting `uncopied`; skipping the test of the browser with no server; not dropping the copy in `replacePiece`; not forgetting `copied`; ignoring a drop during a write; saving over a conflict in `guardPiece`; not opening the own copy; saving an older copy; leaving older copies after an answer; always `dirty` after undo; not copying before the trash; not copying when the typeface changes.

**Tasks by model.** The standing tasks, plus:

| Task | Model | Input | Output |
| --- | --- | --- | --- |
| Add the 14 tests, see them fail | Sonnet | "Write this test first" | failures pasted |
| `copies.ts`, `lettering.ts`, then listeners and texts | Sonnet | the diffs | the diff |
| Rows and wordings | Sonnet | "Rules and decisions" | `--strict` without problems |
| Standard checks; measure dragging a letter on `main` and on the branch | Haiku | the branch, in a worktree with `bun install` | output, both numbers |
| Browser check | Sonnet, then Opus looks | the steps below | screenshots |
| Review: two windows, a save landing during a copy, read-only | Opus | diff, "Done means" | findings with file and line |

**Rules and decisions.** No rule changes.

| Row | `id` | What to write |
| --- | --- | --- |
| `web:modes/Lettering.tsx:c74ae823` | new: `lettering.unsavedFound.message` | `change`; made of `tester.snapshot.unsavedFound.toast` and `app.unsaved.copyKept` |
| `web:modes/Lettering.tsx:fd8fe561` | `tester.snapshot.unsavedFound.action` | copy of `web:lib/persistence.ts:fd8fe561` |
| `web:modes/Lettering.tsx:63a77c77` | new: `lettering.unsavedFound.discard.action` | `change`; no entry has this act. After L413 («Descartarlo») and beside «Recuperarlos» |
| `web:lib/lettering.ts:b7e37fa9` | new: `lettering.unsavedRecovered.undoLabel` | `keep`, `kind: history-message`, `persisted: true` |
| `web:lib/lettering.ts:30f71955` | new: `lettering.leaveUnkept.confirm` | `keep`, `kind: warning`; made of `lettering.leaveBlocked.toast` and `app.unsaved.copyFailed` |
| `web:modes/Lettering.tsx:ef87a3cc` | new: `lettering.new.offline.kept.notice` | `change`. `:dad42b82` stays with its wording: it is shown only when the browser cannot keep anything |
| `web:components/Chrome.tsx:63b7cd05~1`, `:0a2890ec~1`, `:9b515510~1`, `:ebc06692~2` | those of the same hash | copies: the same texts, now also for a piece. Widen the notes of the first two |
| `web:lib/lettering.ts:6568f66d` | `app.log.save` | `remove`: console only |

Final wordings that change: `app.offline.message` (three rows), `app.readOnly.changes.toast`, `lettering.save.failed.error` (two rows), `lettering.save.retrying.error`. Only the note changes in `lettering.save.offline.status` and `lettering.new.offline.notice`. The extractor ends with `decisions: 3528, rows without one: 0, orphans: 0`.

**Acceptance check.** Standard checks. Then in a browser, in Composición, with `demo`:

1. Make saves answer 500. Click «Texto», type, and with the cursor still there press ⌘R: the browser asks. Leave. The strip offers the edit; wait a minute: it is still there. Tab to «Recuperar», Enter: the text is back, saved once; ⌘Z returns to the saved piece. IndexedDB has no `pieza/` key. *(Tried.)*
2. The same, but save the piece from elsewhere before recovering: the conflict strip appears and nothing is saved until you choose. *(Tried with clicks.)*
3. The same with «Descartar»: the piece does not change, and a reload offers nothing. *(Tried, except the last reload.)*
4. Stop the lab, edit, reload: the piece opens with the edit and the status says «Guardado en este navegador». Start the lab: it saves by itself. *(Tried.)*
5. With `FONTLAB_READONLY=1`: edit, choose another piece, come back: your edit is there, and ⌘Z returns to the saved piece. *(Tried.)*
6. The same with the browser's store made to fail: choosing another piece asks; Cancel stays, OK leaves. *(Tried by replacing `IDBObjectStore.prototype.put`.)*
7. Two windows on one piece: neither is offered the other's work while both are open. *(The reviewer tried it on the first prototype; repeat it.)*
8. The same path with a typeface, as before; console clean, apart from the failures caused on purpose. *(Not tried.)*

**Risk and way back.** «Descartar» cannot be undone, and does not ask. An unreadable copy stays for good, with a line in the console. When the newest copy is already on the server, older ones that differ are still offered: better asked than dropped in silence. Way back: revert; the records left are described above, and no project file changes format.

**Kind.** Changes what the designer sees: a question on leaving, a strip with «Recuperar» and «Descartar», two status texts, a sentence of the empty form, a dialog in read-only mode when nothing can be kept, and an unsaved piece that opens with no server.

---

# What this design does not cover, or was not tried

The pull requests should say this.

- **Not tried:** a disk that is really full and a private window (only a store that refuses to write); a browser without `navigator.locks`, where a copy older than 10 s counts as abandoned, as for typefaces; a screen reader; Firefox, Safari, Windows; how a long drag performs; the whole `bun run test`.
- **Undo** still ends on reload and on opening another piece. What a proposal or a remote save replaced is then only in the server's history, which the dashboard cannot show for a piece.
- **A crash** within 400 ms of an edit loses that edit.
- **A typeface trashed from another window** while the browser cannot keep copies: the unsaved edits of its open piece are lost without a word.
- **With no server and several unsaved pieces,** only the newest opens; the others are offered when the lab is back.
- **In read-only mode «Mantener la mía»** closes the strip but saves nothing: the piece stays in the browser.
- **The banner** says that changes are kept in this browser also when they cannot be; that is so today for a typeface. For a piece, the status bar tells the truth.

# Split

| | Findings | Kind | Lines of code, without tests and docs |
| --- | --- | --- | --- |
| 1. **L1a** | B008, B009, part of B025; review 1, 3, 4, 8, 9, 17 | visible, waits | +70, −22 |
| 2. **L1b** | B007; review 2, 5, 6, 7, 12 to 16 | visible, waits | +204, −28 |

The rulings do not call for another cut. L1a is useful alone; L1b needs it. Neither has an internal part worth its own pull request: the server's check alone would refuse, in today's dashboard, proposals it accepts today.

# Conflicts

**L2** (`release.ts`, `modes/Release.tsx`, `lib/api.ts`): only `lib/api.ts`, in other functions. **L3** (`trash.ts` and `store.ts` of the server, `Trash.tsx`, `lib/copies.ts`): `lib/copies.ts` with L1b, and maybe `lib/persistence.ts` and `safety.test.ts`.

**One thing to agree with L3:** when it clears what this browser keeps of an erased typeface (B011), it has to clear `pieza/<id>/` as well, or a new typeface with that id would be offered the old one's pieces. Whichever of the two merges second adds that prefix and its test.

**In parallel?** L1a with L2 and L3, yes. L1b with L2, yes; with L3, yes with the condition above. L1a and L1b go one after the other. All of them touch `decisions/*.json` and the generated files, and L1a touches `rules.ts`: after a rebase run the extractor, and do not merge generated files by hand.

**PR 1 to PR 12.** PR 8 touches `lettering/store.ts`, `lettering/routes.ts`, `lib/lettering.ts` and `lib/persistence.ts`: it has four more labels to turn into codes (server's version used, proposal accepted, remote change, unsaved work recovered). PR 9 gives a code to the new 409, which already carries `rev`. PR 1 to PR 5 share `rules.ts` and the generated files. PR 10 to PR 12: only the new rows. Later, PR 14 takes the wordings below, and PR 38 must keep the revision, the note and the order of `acceptLetteringProposal`.

# Open questions

1. **When a proposal is shown instead of accepted (the piece had changed), should a sentence say why?** The strip appears with the proposal and the note, but nothing says "this piece changed since the proposal". It would be a new text. Recommendation: leave it out, and add it if the first click puzzles in use.
2. **The wordings below.** Recommendation: approve them as they are.

# Texts for the designer to approve

"Final" is the wording the audit decided for the finished interface; it reaches the screen in later pull requests. "Forced" means that the fix makes the old text false, or that the fix needs a text there.

## L1a

| `id` | Where | On screen today | Final decided by the audit | After L1 | Forced? |
| --- | --- | --- | --- | --- | --- |
| `lettering.proposal.accept.hint` | under each proposal of a piece and in its preview strip, always | not there | ES «Al aceptar se reemplaza la pieza entera, también lo que cambiaste después de esta propuesta. No se puede deshacer.» EN "Accepting replaces the whole piece, with anything you changed after this proposal. You can’t undo it." | On screen and final: ES «Al aceptar se reemplaza la pieza entera, también lo que cambiaste después de esta propuesta.» EN "Accepting replaces the whole piece, with anything you changed after this proposal." | Yes: the last sentence becomes false. Showing it now is what the audit's note asks |
| `lettering.conflict.message` | conflict strip of a piece | «El servidor tiene la rev {rev} de “{name}”, que no incluye tus últimos cambios.» | ES «…Si usas esa, pierdes tus cambios sin guardar y no se puede deshacer.» EN "…If you use that one, you lose your unsaved changes and can’t undo it." | On screen: the same. Final: ES «…Si usas esa, pierdes tus cambios sin guardar, pero se puede deshacer.» EN "…If you use that one, you lose your unsaved changes, but you can undo it." | Yes |
| `lettering.proposal.accepted.toast` | toast after accepting | «Propuesta de lettering aceptada.» | ES «Propuesta aceptada. Reemplazó la pieza entera, también los cambios que no habías guardado. No se puede deshacer.» EN "Proposal accepted. It replaced the whole piece, with any change you had not saved. This can’t be undone." | On screen: the same. Final: ES «Propuesta aceptada.» EN "Proposal accepted." | Yes. Its note says that it ends after the first sentence once accepting saves first and can be undone; "It replaced the whole piece" would still be true |
| `lettering.remoteChange.toast` **new** | toast when someone else saves the open piece, with «Deshacer» | nothing | for a typeface: ES «{author} actualizó la tipografía (revisión {revision}).» EN "{author} updated the typeface (revision {revision})." | On screen: «{author} actualizó la pieza (rev {rev}).», or «Un agente …». Final: ES «{author} actualizó la pieza (revisión {revision}).» EN "{author} updated the piece (revision {revision})." | A text is needed; it is the typeface's with one word changed |
| `history.remoteChange` | undo step of that change | not for a piece | ES «Cambio de {author}» EN "Change by {author}" | On screen: «Cambio remoto ({author})», as for a typeface. Final: the same | Yes; text already in use |
| `history.labRevisionUsed` | undo step of «Usar la del servidor» | not for a piece | ES «Usar la revisión guardada en el laboratorio ({revision})» EN "Use the lab’s saved revision ({revision})" | On screen: «Usar versión del servidor (rev {rev})», as for a typeface. Final: the same | Yes; text already in use |
| `proposals.edit.accepted` | undo step of accepting | not for a piece | ES «Aceptar: {title}» EN "Accept: {title}" | On screen and final: the same | Yes; text already in use |
| `app.save.failed.newerRevision` | status of the piece, when the other version cannot be read | nothing | ES «El laboratorio tiene una revisión más nueva.» EN "The lab has a newer revision." | On screen: «Conflicto de revisión», as for a typeface. Final: the same | Yes; text already in use |
| `lettering.proposal.pieceChanged.error` **new** | toast when accepting is refused | nothing | none | On screen and final: ES «La pieza cambió desde la última vez que la viste, así que la propuesta no se aceptó. Mira cómo está ahora y acéptala otra vez si todavía te sirve.» EN "The piece has changed since you last saw it, so the proposal was not accepted. Look at it as it is now, and accept it again if you still want it." | A message is needed; the wording is free |

## L1b

| `id` | Where | On screen today | Final decided by the audit | After L1 | Forced? |
| --- | --- | --- | --- | --- | --- |
| `lettering.unsavedFound.message` **new** | strip over the piece, until answered | nothing | for a typeface: ES «Hay cambios que no llegaron a guardarse ({when}). …» EN "Some changes were never saved ({when}). …" | On screen and final: ES ««{piece}» tiene cambios que no llegaron a guardarse ({when}). Hay una copia en este navegador.» EN "“{piece}” has changes that were never saved ({when}). There is a copy in this browser." | A message is needed; made of two decided ones |
| `tester.snapshot.unsavedFound.action` | button of that strip | not for a piece | ES «Recuperarlos» EN "Recover them" | On screen: «Recuperar», as for a typeface. Final: the same | Yes; text already in use |
| `lettering.unsavedFound.discard.action` **new** | button of that strip | nothing | none | On screen: «Descartar». Final: ES «Descartarlos» EN "Discard them" | A button is needed; the wording is free |
| `lettering.unsavedRecovered.undoLabel` **new** | undo step, and the message of the save after recovering | nothing | none | On screen and final: ES «Recuperar lo que no se guardó» EN "Recover what was not saved" | A label is needed; the wording is free |
| `lettering.leaveUnkept.confirm` **new** | the browser's dialog, only in read-only mode when no copy can be kept | nothing: the edits were lost in silence | none | On screen and final: ES ««{piece}» tiene cambios sin guardar, y este navegador no pudo guardar una copia. ¿Salir y perderlos?» EN "“{piece}” has unsaved changes, and this browser couldn’t keep a copy. Leave and lose them?" | A question is needed; made of two decided texts |
| `lettering.new.offline.kept.notice` **new** | empty form with no server, when this browser can keep copies | «Sin servidor: la composición se renderiza aquí pero no se guarda.» | ES «El laboratorio no está conectado. Puedes trabajar en la pieza aquí, pero no se guarda, ni siquiera en este navegador: si cierras o recargas la página, la pierdes.» EN "The lab is not connected. You can work on the piece here, but it is not saved, not even in this browser: if you close or reload the page, you lose it." | On screen: «Sin servidor: la composición se renderiza aquí y se guarda en este navegador.» Final: ES «El laboratorio no está conectado. Puedes trabajar en la pieza aquí: se guarda en este navegador.» EN "The lab is not connected. You can work on the piece here: it is saved in this browser." When the browser cannot, today's text and its final wording stay | Yes |
| `app.save.savedInBrowser.status` | status of a changed piece with no server | «Sin servidor: no se guarda» | ES «Guardado en este navegador» (typeface) | On screen: «Guardado en este navegador» once copied. Until then «Cambios sin guardar»; if it cannot be copied, today's text; with nothing changed, the name and revision | Yes; texts already in use |
| `app.save.readOnlyChanged.status` | status of a changed piece in read-only mode | «Solo lectura» | ES «Solo lectura: tus cambios se quedan en este navegador» (typeface) | On screen: «Solo lectura · cambios sólo en este navegador» once copied. Final: the same | Yes; text already in use |
| `app.offline.message` | banner with no server | «…los cambios se guardan en este navegador…» | ES «…Los cambios de la tipografía se guardan en este navegador; los de una pieza, no: no la cierres. …» EN "…Changes to the typeface are kept in this browser; changes to a piece are not, so don’t close it. …" | On screen: the same, and now true. Final: ES «…Los cambios se guardan en este navegador. …» EN "…Changes are kept in this browser. …" | Yes; words are only taken out |
| `app.readOnly.changes.toast` | toast on the first refused save | «Solo lectura — demo pública: tus cambios se quedan en este navegador.» | ES «Solo lectura: los cambios de la tipografía se quedan en este navegador. Los de una pieza se pierden al salir de ella.» EN "Read-only: changes to the typeface stay in this browser. Changes to a piece are lost when you leave it." | On screen: the same. Final: ES «Solo lectura: los cambios se quedan en este navegador.» EN "Read-only: changes stay in this browser." | Yes; words are only taken out |
| `lettering.save.failed.error`, `lettering.save.retrying.error` | status when saving a piece fails | «No se pudo guardar… Los cambios siguen sin guardar; pulsa Guardar para reintentar.» and «No se pudo guardar… Reintentando…» | ES «…Tus cambios solo están en esta ventana: no la cierres ni la recargues.…» EN "…Your changes exist only in this window: don’t close or reload it.…" | On screen: the same. Final: that sentence only when there is no copy; when there is one, ES «Hay una copia en este navegador.» EN "There is a copy in this browser." (`app.unsaved.copyKept`) | Yes |
