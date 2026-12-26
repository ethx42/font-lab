/// <reference types="bun" />
import { afterEach, beforeEach, expect, setSystemTime, spyOn, test } from 'bun:test'
import { compose, fontSource, formPiece, liquidSource, newComposition, parseComposition, shownChars, speciesOf, undrawn, type Composition } from '@lab/lettering'
import type { Project } from '@lab/engine'
import { api, ApiError, TimeoutError } from './api'
import { ACCEPT_HOLD, SAVE_RETRY, acceptLetteringProposal, acceptNoteId, catchUpLettering, leavePiece, loadLettering, onLetteringEvent, freeName, missingChars, missingMarks, openComposition, outdated, resolveLetteringConflict, saveLettering, startLetteringAutosave, useLettering } from './lettering'
import { useStore } from './store'

const real = { ...api.lettering, fetch: globalThis.fetch, timeout: AbortSignal.timeout, retry: { ...SAVE_RETRY } }
const piece = newComposition('naswa', 'araña', { seed: 7 })
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
// waits for the state itself: a fixed pause falls short on a loaded machine
const until = async (done: () => boolean) => {
  for (const end = Date.now() + 5000; !done() && Date.now() < end; ) await sleep(5)
}
// what fetch does with its signal: rejects with the abort reason, at once if it is already aborted
const aborted = (signal?: AbortSignal) => new Promise<never>((_, reject) => (signal?.aborted ? reject(signal.reason) : signal?.addEventListener('abort', () => reject(signal.reason))))

/** As if the last Accept were long ago. */
const rested = () => void (ACCEPT_HOLD.at = 0)

type Spy = { mock: { calls: unknown[][] }; mockClear: () => void; mockRestore: () => void }
let log: Record<'error' | 'warn' | 'debug', Spy>
const said = (level: keyof typeof log) => log[level].mock.calls.map((c) => String(c[0]))

beforeEach(() => {
  log = { error: spyOn(console, 'error').mockImplementation(() => {}), warn: spyOn(console, 'warn').mockImplementation(() => {}), debug: spyOn(console, 'debug').mockImplementation(() => {}) }
  useStore.setState({ server: 'online', readOnly: false })
  useLettering.setState({ projectId: 'espina', list: [], proposals: [], comp: piece, serverRev: 3, dirty: false, saving: false, error: null, conflict: null, gestureStart: null, lastLabel: '' })
  SAVE_RETRY.ms = 5
  rested()
})
afterEach(async () => {
  Object.assign(api.lettering, real)
  globalThis.fetch = real.fetch
  AbortSignal.timeout = real.timeout
  Object.assign(SAVE_RETRY, real.retry)
  await sleep(10)
  Object.values(log).forEach((spy) => spy.mockRestore())
})

test('a request the server never answers fails with a readable timeout, not a bare abort', async () => {
  AbortSignal.timeout = () => AbortSignal.abort(new DOMException('signal timed out', 'TimeoutError'))
  globalThis.fetch = (async (_: unknown, init?: RequestInit) => aborted(init?.signal ?? undefined)) as unknown as typeof fetch
  const e = await api.lettering.list('espina').catch((x: unknown) => x)
  expect(e).toBeInstanceOf(TimeoutError)
  expect((e as Error).message).toBe('El servidor no respondió en 15 s')
})

test('a request its caller cancels rejects as an abort, so callers can drop it silently', async () => {
  const ctrl = new AbortController()
  globalThis.fetch = (async (_: unknown, init?: RequestInit) => aborted(init?.signal ?? undefined)) as unknown as typeof fetch
  const pending = api.lettering.list('espina', ctrl.signal).catch((x: unknown) => x)
  ctrl.abort()
  const e = await pending
  expect((e as Error).name).toBe('AbortError')
  expect(e).not.toBeInstanceOf(TimeoutError)
})

test('a load superseded by a newer one leaves no error and none of its data', async () => {
  const mine: Composition = { ...piece, name: 'otra', rev: 1 }
  api.lettering.list = (id, signal) => (id === 'demo' ? aborted(signal) : Promise.resolve([{ name: 'otra', text: 'x', source: mine.source, finish: 'mono', rev: 1 }]))
  api.lettering.proposals = async () => []
  api.lettering.get = async () => mine
  const first = loadLettering('demo')
  await loadLettering('espina2')
  await first
  const s = useLettering.getState()
  expect(s.error).toBeNull()
  expect(s.projectId).toBe('espina2')
  expect(s.comp?.name).toBe('otra')
  expect(s.loading).toBe(false)
})

test('a load the server never answers shows the timeout, and the next successful load clears it', async () => {
  let calls = 0
  api.lettering.list = async () => (++calls === 1 ? Promise.reject(new TimeoutError('El servidor no respondió en 15 s')) : [])
  api.lettering.proposals = async () => []
  await loadLettering('espina')
  expect(useLettering.getState()).toMatchObject({ error: 'No se pudo cargar el lettering: el servidor tardó demasiado.', loading: false })
  await loadLettering('espina')
  expect(useLettering.getState().error).toBeNull()
})

test('an unanswered save shows the timeout, stays unsaved, and goes through on its own once the server answers', async () => {
  let calls = 0
  api.lettering.put = async (_, comp) => (++calls === 1 ? Promise.reject(new TimeoutError('El servidor no respondió en 15 s')) : { ...comp, rev: 4 })
  useLettering.setState({ comp: { ...piece, seed: 8 }, dirty: true })
  await saveLettering()
  expect(useLettering.getState()).toMatchObject({ error: 'No se pudo guardar: el servidor tardó demasiado. Reintentando…', dirty: true, saving: false })
  await until(() => !useLettering.getState().dirty)
  expect(calls).toBe(2)
  expect(said('warn')).toEqual([expect.stringMatching(/^\[font-lab\] save retry scheduled: PUT \/api\/projects\/espina\/lettering\/naswa status=timeout ms=\d+ attempt=1 id=espina\/naswa$/)])
  expect(useLettering.getState()).toMatchObject({ error: null, dirty: false, serverRev: 4 })
})

test('a save the server refuses still shows, keeps the edits unsaved and is not retried', async () => {
  let calls = 0
  api.lettering.put = async () => (calls++, Promise.reject(new ApiError(422, { error: 'invalid composition: text' }, 'invalid composition: text')))
  useLettering.setState({ dirty: true })
  await saveLettering()
  await sleep(30)
  expect(calls).toBe(1)
  expect(useLettering.getState()).toMatchObject({ error: 'No se pudo guardar: el servidor lo rechazó (422): invalid composition: text. Los cambios siguen sin guardar; pulsa Guardar para reintentar.', dirty: true })
})

test('a save that gives up after its retries says so and keeps the banner and the unsaved edits', async () => {
  let calls = 0
  SAVE_RETRY.max = 2
  api.lettering.put = async () => (calls++, Promise.reject(new TimeoutError('El servidor no respondió en 15 s')))
  const edited = { ...piece, seed: 21 }
  useLettering.setState({ comp: edited, dirty: true })
  await saveLettering()
  await until(() => said('error').length > 0)
  expect(calls).toBe(3)
  expect(useLettering.getState()).toMatchObject({ comp: edited, dirty: true, saving: false, error: 'No se pudo guardar tras 3 intentos: el servidor tardó demasiado. Los cambios siguen sin guardar; pulsa Guardar para reintentar.' })
  expect(said('error')).toEqual([expect.stringMatching(/^\[font-lab\] save gave up: PUT \S+ status=timeout ms=\d+ attempt=3 id=espina\/naswa$/)])
  await sleep(30)
  expect(calls).toBe(3)
})

test('the request log: a failure is one error line with its fields, a superseded request nothing at error level', async () => {
  globalThis.fetch = (async () => new Response(JSON.stringify({ error: 'Internal server error' }), { status: 500 })) as unknown as typeof fetch
  await api.lettering.put('espina', piece, 'Editar', 2).catch(() => {})
  expect(said('error')).toEqual([expect.stringMatching(/^\[font-lab\] request failed: PUT \/api\/projects\/espina\/lettering\/naswa status=500 ms=\d+ attempt=2 id=espina\/naswa$/)])

  log.error.mockClear()
  await api.lettering.put('espina', { ...piece, name: 'na\nswa\u001b[31m' }, 'Editar').catch(() => {})
  expect(said('error')).toHaveLength(1)
  expect(said('error')[0]).not.toMatch(/[\x00-\x1f\x7f-\x9f\u2028\u2029]/)
  expect(said('error')[0]).toContain('id=espina/na%0Aswa%1B[31m')

  log.error.mockClear()
  const ctrl = new AbortController()
  globalThis.fetch = (async (_: unknown, init?: RequestInit) => aborted(init?.signal ?? undefined)) as unknown as typeof fetch
  const pending = api.lettering.list('espina', ctrl.signal).catch(() => {})
  ctrl.abort()
  await pending
  expect(said('error')).toEqual([])
  expect(said('debug')).toEqual([expect.stringMatching(/^\[font-lab\] superseded: GET \/api\/projects\/espina\/lettering status=aborted/)])
})

test('a 409 for a save that landed after the client gave up adopts the server rev instead of a conflict', async () => {
  const sent = { ...piece, seed: 9 }
  api.lettering.put = async () => Promise.reject(new ApiError(409, { rev: 5 }, 'rev conflict'))
  api.lettering.get = async () => ({ ...sent, rev: 5, updatedAt: '2026-12-22T01:19:00.579Z' })
  useLettering.setState({ comp: sent, dirty: true, error: 'El servidor no respondió en 15 s' })
  await saveLettering()
  expect(useLettering.getState()).toMatchObject({ conflict: null, error: null, dirty: false, serverRev: 5 })
})

test('a 409 with someone else\'s changes is still a conflict', async () => {
  api.lettering.put = async () => Promise.reject(new ApiError(409, { rev: 5 }, 'rev conflict'))
  api.lettering.get = async () => ({ ...piece, seed: 10, rev: 5 })
  useLettering.setState({ comp: { ...piece, seed: 9 }, dirty: true })
  await saveLettering()
  expect(useLettering.getState().conflict?.rev).toBe(5)
})

test('opening a piece reports a real failure and ignores a superseded open', async () => {
  api.lettering.get = async (_, name, signal) => (name === 'lenta' ? aborted(signal) : Promise.reject(new ApiError(404, null, 'composition not found')))
  const slow = openComposition('lenta')
  await openComposition('falta')
  await slow
  expect(useLettering.getState().error).toBe('No se pudo abrir «falta»: el servidor lo rechazó (404): composition not found.')
})

test('edits made while a save is in flight go out right after it, but never mid-gesture', async () => {
  const sent: Composition[] = []
  let release = () => {}
  api.lettering.put = async (_, comp) => {
    sent.push(comp)
    if (sent.length === 1) await new Promise<void>((r) => (release = r))
    return { ...comp, rev: (comp.rev ?? 0) + 1 }
  }
  useLettering.setState({ comp: { ...piece, seed: 11 }, dirty: true })
  const first = saveLettering()
  useLettering.setState({ comp: { ...piece, seed: 12 } })
  release()
  await first
  await sleep(5)
  expect(sent.map((c) => c.seed)).toEqual([11, 12])
  expect(useLettering.getState()).toMatchObject({ dirty: false, serverRev: 5 })

  const gesture = { ...piece, seed: 13 }
  api.lettering.put = async (_, comp) => (sent.push(comp), sent.length === 3 ? Promise.reject(new TimeoutError('El servidor no respondió en 15 s')) : { ...comp, rev: 9 })
  useLettering.setState({ comp: gesture, dirty: true })
  await saveLettering()
  useLettering.setState({ gestureStart: gesture, comp: { ...piece, seed: 14 } })
  await sleep(30)
  expect(sent).toHaveLength(3)
  useLettering.setState({ gestureStart: null })
})

test('a render names every character it left out, once, spaces aside', () => {
  const comp = newComposition('p', 'araЖ ΩЯΩ', { source: { kind: 'liquid' } })
  const { letters } = compose(comp, liquidSource(), { fast: true })
  expect(missingChars({ chars: shownChars(comp), letters })).toEqual(['Ж', 'Ω', 'Я'])
  expect(missingChars({ chars: ['a', ' '], letters: letters.slice(0, 1) })).toEqual([])
})

test('a form is data: picking one changes the drawing, and a letter with a single form offers no choice', () => {
  const forms = (ch: string, source: Composition['source'], fonts: Project[] = []) => {
    const c = newComposition('p', `n${ch}`, { source, seed: 7 }), species = speciesOf(c), src = species.source(c, fonts.map((f) => fontSource(f)))
    const all = species.forms(c, ch, 1, fonts)
    const drawn = all.map((f) => ((s) => JSON.stringify([s.ribbons, s.blobs, s.fills]))(compose(parseComposition(formPiece(c, 1, f.patch, species.fused)), src, { fast: true })))
    return { ids: all.map((f) => f.id), on: all.filter((f) => f.on).map((f) => f.id), different: new Set(drawn).size }
  }
  expect(forms('a', { kind: 'organic' })).toMatchObject({ on: ['0.0'], different: 12 })
  expect(forms('c', { kind: 'organic' })).toMatchObject({ on: ['0.0'], different: 6 })
  const a = forms('a', { kind: 'liquid' })
  expect(a).toMatchObject({ on: [], different: a.ids.length })
  const demo = useStore.getState().project
  expect(forms('ñ', { kind: 'font', project: demo.id }, [demo]).ids[0]).toBe('base')
  const espina = { ...demo, library: 'organic' as const }, A = forms('A', { kind: 'font', project: demo.id }, [espina])
  expect(A.ids).toContain('ss01')
  expect(A).toMatchObject({ on: ['base'], different: A.ids.length })
})

test('a form the font lacks draws the plain letter', () => {
  const demo = useStore.getState().project, c = newComposition('p', 'n', { source: { kind: 'font', project: demo.id } }), src = fontSource(demo)
  const ink = (form?: string) => JSON.stringify(compose({ ...c, letters: [{ form }] }, src).fills)
  expect(ink('nope')).toBe(ink())
})

test('the strip of a letter rolled by hand starts with the one it has', () => {
  const c = newComposition('p', 'n', { source: { kind: 'organic' }, seed: 7, letters: [{ seed: 99 }] })
  const all = speciesOf(c).forms(c, 'n', 0, [])
  expect(all.filter((f) => f.on)).toEqual([{ id: 'own', label: 'La de ahora', patch: { variant: undefined, seed: 99 }, on: true }])
  expect(all.length).toBe(7)
})

test('the species knows what it cannot draw without rendering, the same as the render says', () => {
  for (const source of [{ kind: 'liquid' }, { kind: 'organic' }] as const) {
    const c = newComposition('p', 'abЖ:Ω1', { source }), { letters } = compose(c, speciesOf(c).source(c, []), { fast: true })
    expect(undrawn(c, []).sort()).toEqual(missingChars({ chars: shownChars(c), letters }).sort())
  }
})

test('undrawn characters are marked between their neighbours, inside the canvas', () => {
  const c = newComposition('p', 'ΩaЖЖbΩ', { source: { kind: 'liquid' } }), { letters } = compose(c, liquidSource(), { fast: true })
  const marks = missingMarks({ chars: shownChars(c), letters }, c.canvas.width)
  expect(marks.map((m) => m.index).sort()).toEqual([0, 2, 3, 5])
  for (const m of marks) expect(m.x >= 0 && m.y >= 0 && m.x + m.size <= c.canvas.width + 1e-6).toBe(true)
  const x = (i: number) => marks.find((m) => m.index === i)!.x
  expect(x(0) < x(2) && x(2) < x(3) && x(3) < x(5)).toBe(true)
  expect(missingMarks({ chars: ['Ж'], letters: [] }, 100)).toEqual([])
})

test('a piece started from a family takes a valid name nobody uses', () => {
  expect(freeName('Lab Sans', [])).toBe('lab-sans')
  expect(freeName('Ñandú Ácida', ['nandu-acida', 'nandu-acida-2'])).toBe('nandu-acida-3')
  expect(freeName('字', [])).toBe('pieza')
  expect(freeName('Render', [])).toBe('render-2')
  expect(freeName('A', ['a', ...Array.from({ length: 1200 }, (_, i) => `a-${i + 2}`)])).toBe('a-1202')
})

test('a piece is left only once its edits are on the server', async () => {
  const edited = { ...piece, text: 'otra' }
  useLettering.setState({ comp: edited, dirty: true })
  api.lettering.put = (async () => Promise.reject(new ApiError(400, null, 'no'))) as never
  expect(await leavePiece()).toBe(false)
  expect([useLettering.getState().comp, useLettering.getState().dirty]).toEqual([edited, true])
  // a save on its way without the last edit: both must land
  let puts = 0
  api.lettering.put = (async (_: string, c: Composition) => (await sleep(15), puts++, { ...c, rev: 3 + puts })) as never
  void saveLettering()
  useLettering.setState({ comp: { ...edited, text: 'última' }, dirty: true })
  expect(await leavePiece()).toBe(true)
  expect([useLettering.getState().dirty, useLettering.getState().saving, puts]).toEqual([false, false, 2])
})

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
  useStore.setState({ toasts: [] })
  useLettering.getState().edit('Texto', (c) => ({ ...c, text: 'sin guardar' }))
  await acceptLetteringProposal('espina~L1')
  expect([calls, useLettering.getState().comp?.text, useLettering.getState().dirty]).toEqual([[], 'sin guardar', true])
  expect(useStore.getState().toasts.map((t) => [t.text, t.tone])).toEqual([
    ['«naswa» tiene cambios sin guardar: sigue abierta para no perderlos.', 'error'],
    ['La propuesta no se aceptó porque la pieza no se pudo guardar. Guárdala y acéptala otra vez.', 'error'],
  ])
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

test('a proposal for a piece that is not open: one that moved on is opened as saved, one that did not is accepted', async () => {
  const s = () => useLettering.getState(), other = { ...piece, name: 'otra', text: 'nueve', rev: 9 }
  const { calls } = proposing(async (rev) => ({ composition: { ...other, text: 'propuesta', rev: (rev ?? 0) + 1 } }))
  api.lettering.get = (async () => other) as never
  api.lettering.list = (async () => [{ name: piece.name, rev: 3 }, { name: 'otra', rev: s().serverRev }]) as never
  // the list is old too
  useLettering.setState({ list: [{ name: piece.name, rev: 3 }, { name: 'otra', rev: 3 }] as never, proposals: [{ id: 'espina~L2', name: 'otra', title: 'T', baseRev: 3, composition: { ...other, text: 'propuesta' } }] as never })
  useStore.setState({ toasts: [] })
  const t0 = Date.now()
  try {
    setSystemTime(new Date(t0))
    await acceptLetteringProposal('espina~L2')
    expect([calls, s().comp?.name, s().comp?.text, s().previewProposal]).toEqual([[], 'otra', 'nueve', null])
    expect(useStore.getState().toasts.map((t) => [t.text, t.tone])).toEqual([['La pieza cambió desde la última vez que la viste, así que la propuesta no se aceptó. Mira cómo está ahora y acéptala otra vez si todavía te sirve.', 'error']])
    // the second half of a double click
    setSystemTime(new Date(t0 + 999))
    await acceptLetteringProposal('espina~L2')
    expect([calls, s().comp?.text, s().past]).toEqual([[], 'nueve', []])
    setSystemTime(new Date(t0 + 1001))
    await acceptLetteringProposal('espina~L2')
    expect([calls, s().comp?.text, s().previewProposal, s().past.map((e) => e.comp.text)]).toEqual([['accept over 9'], 'propuesta', null, ['nueve']])
  } finally {
    setSystemTime()
  }
  // not changed since the proposal: one click
  rested()
  useLettering.setState({ comp: piece, serverRev: 3, dirty: false, past: [], proposals: [{ id: 'espina~L3', name: 'otra', title: 'T', baseRev: 9, composition: other }] as never })
  await acceptLetteringProposal('espina~L3')
  expect([calls.at(-1), s().comp?.name, s().past.length]).toEqual(['accept over 9', 'otra', 1])
  useLettering.setState({ dirty: false, past: [], future: [] })
})

/** A save by an agent arrives for the open piece; returns what «Deshacer» in its toast does. */
const announced = async () => {
  useStore.setState({ toasts: [] })
  api.lettering.get = (async () => ({ ...piece, text: 'del agente', rev: 4 })) as never
  api.lettering.list = async () => []
  onLetteringEvent('lettering:updated', { projectId: 'espina', name: piece.name, rev: 4, author: 'agent:x' })
  await sleep(5)
  return useStore.getState().toasts.at(-1)!.action!.run
}

test('«Deshacer» of a remote change does not undo an edit in a piece of the same name in another typeface', async () => {
  const s = () => useLettering.getState(), undo = await announced()
  useLettering.setState({ projectId: 'b', comp: { ...piece, text: 'de b' }, serverRev: 3, past: [], future: [], dirty: false })
  s().edit('Texto', (c) => ({ ...c, text: 'trabajo en b' }))
  undo()
  expect([s().comp?.text, s().past.length, s().future.length]).toEqual(['trabajo en b', 1, 0])
  useLettering.setState({ projectId: 'espina', dirty: false, past: [], future: [] })
})

test('«Deshacer» of a remote change does nothing after a later edit of the same piece', async () => {
  const s = () => useLettering.getState(), undo = await announced()
  s().edit('Texto', (c) => ({ ...c, text: 'después' }))
  undo()
  expect([s().comp?.text, s().past.map((e) => e.label), s().future.length]).toEqual(['después', ['Cambio remoto (agent:x)', 'Texto'], 0])
  useLettering.setState({ dirty: false, past: [], future: [] })
})

test('a proposal for a new piece leaves the open one alone if it is edited meanwhile, and else opens with an empty undo stack', async () => {
  const s = () => useLettering.getState(), made = { ...piece, name: 'nueva', text: 'recién hecha', rev: 1 }
  const before = { comp: { ...piece, text: 'antes' }, label: 'Texto' }
  let meanwhile = () => {}
  const { calls } = proposing(async () => (meanwhile(), { composition: made }))
  const offer = () => useLettering.setState({ comp: piece, serverRev: 3, dirty: false, past: [before], future: [], proposals: [{ id: 'espina~N1', name: 'nueva', title: 'Nueva', baseRev: 0, composition: made }] as never })
  offer()
  meanwhile = () => s().edit('Texto', (c) => ({ ...c, text: 'mientras' }))
  await acceptLetteringProposal('espina~N1')
  expect(calls[0]).toBe('accept over 0')
  expect([s().comp?.name, s().comp?.text, s().past.map((e) => e.comp.text)]).toEqual(['naswa', 'mientras', ['antes', 'araña']])
  await sleep(10)
  offer()
  rested()
  meanwhile = () => {}
  await acceptLetteringProposal('espina~N1')
  expect([s().comp?.name, s().comp?.text, s().serverRev, s().past, s().future]).toEqual(['nueva', 'recién hecha', 1, [], []])
  useLettering.setState({ dirty: false, past: [], future: [] })
})

test('a proposal for a piece that fails to open is not sent', async () => {
  const s = () => useLettering.getState()
  const { calls } = proposing(async () => ({ composition: piece }))
  api.lettering.get = (async () => Promise.reject(new ApiError(500, null, 'boom'))) as never
  useLettering.setState({ list: [{ name: piece.name, rev: 3 }, { name: 'otra', rev: 1 }] as never, proposals: [{ id: 'espina~L4', name: 'otra', title: 'T', baseRev: 1, composition: { ...piece, name: 'otra' } }] as never })
  await acceptLetteringProposal('espina~L4')
  expect([calls, s().comp, s().past]).toEqual([[], piece, []])
  expect(s().error).toStartWith('No se pudo abrir «otra»')
})

test('a gesture in course when the accept is answered is its own undo step, under the accept', async () => {
  const s = () => useLettering.getState()
  const { proposed } = proposing(async () => {
    s().edit('Tracking', (c) => ({ ...c, text: 'arrastrando' }), { transient: true })
    return { composition: { ...proposed, rev: 4 } }
  })
  await acceptLetteringProposal('espina~L1')
  expect([s().comp?.text, s().gestureStart, s().past.map((e) => [e.label, e.comp.text])]).toEqual(['propuesta', null, [['Tracking', 'araña'], ['Aceptar: Más aire', 'arrastrando']]])
  useLettering.setState({ dirty: false, past: [], future: [] })
})

test('a proposal is not sent once another typeface has taken the place of its own', async () => {
  const { calls } = proposing(async () => ({ composition: piece }))
  api.lettering.put = (async (_: string, c: Composition) => (useLettering.setState({ projectId: 'b', serverRev: 3 }), { ...c, rev: 4 })) as never
  useLettering.getState().edit('Texto', (c) => ({ ...c, text: 'sin guardar' }))
  await acceptLetteringProposal('espina~L1')
  expect(calls.filter((c) => c.startsWith('accept'))).toEqual([])
  useLettering.setState({ projectId: 'espina', dirty: false, past: [], future: [] })
})

test('a double click whose second half lands on the next proposal accepts only the first', async () => {
  const { calls, proposed } = proposing(async (rev) => ({ composition: { ...proposed, rev: (rev ?? 0) + 1 } }))
  const b = { id: 'espina~B', name: piece.name, title: 'B', baseRev: 3, composition: proposed }, a = { ...b, id: 'espina~A', title: 'A' }
  // the first one's row is gone once it is accepted
  api.lettering.proposals = async () => [a] as never
  useLettering.setState({ proposals: [b, a] as never })
  const accepts = () => calls.filter((c) => c.startsWith('accept')), t0 = Date.now()
  try {
    setSystemTime(new Date(t0))
    await acceptLetteringProposal('espina~B')
    setSystemTime(new Date(t0 + 200))
    await acceptLetteringProposal('espina~A')
    expect(accepts()).toEqual(['accept over 3'])
    setSystemTime(new Date(t0 + 1001))
    await acceptLetteringProposal('espina~A')
    expect(accepts()).toEqual(['accept over 3', 'accept over 4'])
  } finally {
    setSystemTime()
  }
  useLettering.setState({ dirty: false, past: [], future: [] })
})

test('a second Accept does nothing while the first is still opening its piece', async () => {
  const s = () => useLettering.getState(), other = { ...piece, name: 'otra', text: 'nueve', rev: 9 }
  const { calls, proposed } = proposing(async () => ({}))
  const a = { id: 'espina~A', name: 'otra', title: 'A', baseRev: 9, composition: other }, b = { id: 'espina~B', name: piece.name, title: 'B', baseRev: 3, composition: proposed }
  let open: { id: string; composition: Composition }[] = [a, b], answer = () => {}
  api.lettering.accept = (async (pid: string, rev?: number) => {
    calls.push(`accept ${pid} over ${rev}`)
    const done = open.find((p) => p.id === pid)!
    open = open.filter((p) => p !== done)
    return { composition: { ...done.composition, rev: (rev ?? 0) + 1 } }
  }) as never
  api.lettering.proposals = (async () => open) as never
  api.lettering.get = (() => new Promise((ok) => { answer = () => ok(other) })) as never
  api.lettering.list = (async () => [{ name: piece.name, rev: 3 }, { name: 'otra', rev: 9 }]) as never
  useLettering.setState({ list: [{ name: piece.name, rev: 3 }, { name: 'otra', rev: 9 }] as never, proposals: open as never })
  const first = acceptLetteringProposal('espina~A')
  await sleep(5)
  await acceptLetteringProposal('espina~B')
  answer()
  await first
  expect(calls).toEqual(['accept espina~A over 9'])
  expect([s().proposals.map((p) => p.id), s().comp?.name, s().past.map((e) => e.label)]).toEqual([['espina~B'], 'otra', ['Aceptar: A']])
  useLettering.setState({ dirty: false, past: [], future: [] })
})

test('Accept while an accept is unanswered says nothing of a save that was not tried', async () => {
  const s = () => useLettering.getState()
  let answer = () => {}
  const { calls, proposed } = proposing(() => new Promise((ok) => { answer = () => ok({ composition: { ...proposed, rev: 4 } }) }))
  useStore.setState({ toasts: [] })
  const going = acceptLetteringProposal('espina~L1')
  await sleep(5)
  s().edit('Texto', (c) => ({ ...c, text: 'mientras' }))
  await acceptLetteringProposal('espina~L1')
  const seen = [[...calls], useStore.getState().toasts.map((t) => t.text)]
  // answered before the check: an accept left pending would hold the saves of the tests after this one
  answer()
  await going
  await sleep(5)
  expect(seen).toEqual([['accept over 3'], []])
  useLettering.setState({ dirty: false, past: [], future: [] })
})

test('the note beside Accept is shown once, and only where a piece is replaced', () => {
  const p = { id: 'espina~L1', name: 'naswa' }, fresh = { id: 'espina~N1', name: 'nueva' }
  const at = (over: object) => ({ comp: piece, list: [{ name: 'naswa' }], previewProposal: null, composeWith: null, ...over }) as never
  const note = (x: object, over: object = {}) => acceptNoteId(x as never, at(over))
  expect([note(p), note(fresh), note(p, { list: [] }), note(p, { comp: null })]).toEqual(['accept-note-espina~L1', undefined, 'accept-note-espina~L1', 'accept-note-espina~L1'])
  // in preview the strip over the canvas has it
  expect([note(p, { previewProposal: p.id }), note(fresh, { previewProposal: fresh.id })]).toEqual(['accept-note', undefined])
  // behind the «Componer con…» form there is no strip
  expect(note(p, { previewProposal: p.id, composeWith: 'demo' })).toBe('accept-note-espina~L1')
})

test('after taking the server\'s piece, a revision saved while the strip was open is fetched', async () => {
  const s = () => useLettering.getState()
  api.lettering.list = (async () => [{ name: piece.name, rev: 6 }]) as never
  api.lettering.proposals = async () => []
  api.lettering.get = (async () => ({ ...piece, text: 'la más nueva', rev: 6 })) as never
  useLettering.setState({ comp: { ...piece, text: 'mía' }, dirty: true, past: [], future: [], conflict: { ...piece, text: 'suya', rev: 5 } })
  resolveLetteringConflict('theirs')
  await sleep(10)
  expect([s().comp?.text, s().serverRev, s().past.map((e) => e.comp.text)]).toEqual(['la más nueva', 6, ['mía', 'suya']])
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
  rested()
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

test('keys do not undo a piece hidden behind the form', () => {
  useLettering.setState({ composeWith: 'demo', past: [{ comp: { ...piece, text: 'antes' }, label: 'x' }] as never })
  useLettering.getState().undo()
  expect(useLettering.getState().comp).toEqual(piece)
  useLettering.setState({ composeWith: null, past: [] })
})

test('catching up adopts a newer save, but never over what is being typed or was just edited', async () => {
  const newer = { ...piece, text: 'agente', rev: 9 }, s = () => useLettering.getState()
  api.lettering.list = (async () => [{ name: piece.name, rev: 9 }]) as never
  api.lettering.proposals = async () => []
  api.lettering.get = (async () => (await sleep(20), newer)) as never
  s().edit('Texto', (c) => ({ ...c, text: 'tecleo' }), { transient: true })
  await catchUpLettering()
  expect(s().comp?.text).toBe('tecleo')
  useLettering.setState({ comp: piece, gestureStart: null, past: [], dirty: false, serverRev: 3 })
  const late = catchUpLettering()
  await sleep(8)
  s().edit('Texto', (c) => ({ ...c, text: 'editado' }))
  await late
  expect([s().comp?.text, s().dirty, s().serverRev]).toEqual(['editado', true, 3])
  useLettering.setState({ comp: piece, past: [], dirty: false, serverRev: 3 })
  await catchUpLettering()
  expect([s().comp?.text, s().serverRev]).toEqual(['agente', 9])
})

test('an old slow list of proposals does not replace a newer one', async () => {
  const answers = [async () => (await sleep(30), []), async () => [{ id: 'nueva' }]]
  api.lettering.list = async () => []
  api.lettering.proposals = (async () => answers.shift()!()) as never
  void catchUpLettering()
  onLetteringEvent('lettering:proposal', { projectId: 'espina', author: 'designer' })
  await sleep(50)
  expect(useLettering.getState().proposals.map((p) => p.id)).toEqual(['nueva'])
})

test('a gesture on a piece cut short by a change of mode is kept', () => {
  useLettering.setState({ comp: { name: 'p', text: 'a' } as never, gestureStart: null, dirty: false, past: [] })
  useStore.setState({ mode: 'lettering' })
  useLettering.getState().edit('Texto', (c) => ({ ...c, text: 'ab' }), { transient: true })
  useStore.getState().setMode('glyphs')
  const s = useLettering.getState()
  expect([s.gestureStart, s.dirty, s.past.length]).toEqual([null, true, 1])
  useLettering.setState({ comp: null, dirty: false, past: [] })
})
