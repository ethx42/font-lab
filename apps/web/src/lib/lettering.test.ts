/// <reference types="bun" />
import { markOf, marked } from './mark'
import { afterEach, beforeEach, expect, setSystemTime, spyOn, test } from 'bun:test'
import { compose, fontSource, formPiece, liquidSource, newComposition, parseComposition, shownChars, speciesOf, undrawn, type Composition } from '@lab/lettering'
import { newProject, type Project } from '@lab/engine'
import { keepsItsSaves } from './saves.fixture'
import { api, ApiError, TimeoutError } from './api'
import * as lettering from './lettering'
import { ACCEPT_HOLD, SAVE_RETRY, acceptLetteringProposal, acceptNoteId, catchUpLettering, forgetFont, fontsFor, leavePiece, loadLettering, onLetteringEvent, freeName, missingChars, missingMarks, openComposition, outdated, resolveLetteringConflict, saveLettering, startLetteringAutosave, useFullRender, useLettering, useStageRender } from './lettering'
import { boot, catchUp, reconnect, startEvents, syncProjects } from './persistence'
import { letteringKind } from './criadero-lettering'
import { useForms } from './forms'
import { createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { listenWith } from './events.fixture'
import { begin, noRefusal, reset, seed, unsayable } from './state.fixture'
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

let forgetSaves = () => {}
beforeEach(() => {
  log = { error: spyOn(console, 'error').mockImplementation(() => {}), warn: spyOn(console, 'warn').mockImplementation(() => {}), debug: spyOn(console, 'debug').mockImplementation(() => {}) }
  seed(useStore, { server: 'online', readOnly: false })
  seed(useLettering, { projectId: 'espina', list: [], proposals: [], comp: piece, saved: piece, serverRev: 3, dirty: false, saving: false, error: null, conflict: null, gestureStart: null, lastLabel: '' })
  forgetSaves = keepsItsSaves()
  SAVE_RETRY.ms = 5
  rested()
})
afterEach(async () => {
  forgetSaves()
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
  seed(useLettering, { comp: { ...piece, seed: 8 }, dirty: true })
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
  seed(useLettering, { dirty: true })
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
  seed(useLettering, { comp: edited, dirty: true })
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
  seed(useLettering, { comp: sent, dirty: true, error: 'El servidor no respondió en 15 s' })
  await saveLettering()
  expect(useLettering.getState()).toMatchObject({ conflict: null, error: null, dirty: false, serverRev: 5 })
})

test('a 409 with someone else\'s changes is still a conflict', async () => {
  api.lettering.put = async () => Promise.reject(new ApiError(409, { rev: 5 }, 'rev conflict'))
  api.lettering.get = async () => ({ ...piece, seed: 10, rev: 5 })
  seed(useLettering, { comp: { ...piece, seed: 9 }, dirty: true })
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
  seed(useLettering, { comp: { ...piece, seed: 11 }, dirty: true })
  const first = saveLettering()
  seed(useLettering, { comp: { ...piece, seed: 12 } })
  release()
  await first
  await sleep(5)
  expect(sent.map((c) => c.seed)).toEqual([11, 12])
  expect(useLettering.getState()).toMatchObject({ dirty: false, serverRev: 5 })

  const gesture = { ...piece, seed: 13 }
  api.lettering.put = async (_, comp) => (sent.push(comp), sent.length === 3 ? Promise.reject(new TimeoutError('El servidor no respondió en 15 s')) : { ...comp, rev: 9 })
  seed(useLettering, { comp: gesture, dirty: true })
  await saveLettering()
  seed(useLettering, { gestureStart: gesture, comp: { ...piece, seed: 14 } })
  await sleep(30)
  expect(sent).toHaveLength(3)
  seed(useLettering, { gestureStart: null })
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
  seed(useLettering, { comp: edited, dirty: true })
  api.lettering.put = (async () => Promise.reject(new ApiError(400, null, 'no'))) as never
  expect(await leavePiece()).toBe(false)
  expect([useLettering.getState().comp, useLettering.getState().dirty]).toEqual([edited, true])
  // a save on its way without the last edit: both must land
  let puts = 0
  api.lettering.put = (async (_: string, c: Composition) => (await sleep(15), puts++, { ...c, rev: 3 + puts })) as never
  void saveLettering()
  seed(useLettering, { comp: { ...edited, text: 'última' }, dirty: true })
  expect(await leavePiece()).toBe(true)
  expect([useLettering.getState().dirty, useLettering.getState().saving, puts]).toEqual([false, false, 2])
})

test('taking the server\'s piece after a conflict is one undo step', () => {
  const s = () => useLettering.getState(), before = { comp: { ...piece, text: 'antes' }, label: 'Texto' }, mine = { ...piece, text: 'mía' }
  seed(useLettering, { comp: mine, dirty: true, past: [before], conflict: { ...piece, text: 'suya', rev: 5 } })
  resolveLetteringConflict('theirs')
  expect([s().comp?.text, s().serverRev, s().dirty, s().conflict, s().past.length]).toEqual(['suya', 5, false, null, 2])
  s().undo()
  expect([s().comp?.text, s().dirty, s().past]).toEqual(['mía', true, [before]])
  seed(useLettering, (s) => ({ saved: s.comp, dirty: false, past: [], future: [] }))
})

/** A lab that holds one piece and one proposal for it; `calls` is what reached it, in order. */
const proposing = (accept: (rev?: number) => Promise<unknown>) => {
  const calls: string[] = [], proposed = { ...piece, text: 'propuesta' }
  api.lettering.list = (async () => [{ name: piece.name, rev: useLettering.getState().serverRev }]) as never
  api.lettering.proposals = async () => []
  api.lettering.get = (async () => (calls.push('get'), { ...proposed, rev: 5 })) as never
  api.lettering.put = (async (_: string, c: Composition) => (calls.push(`put ${c.text}`), { ...c, rev: 4 })) as never
  api.lettering.accept = (async (_: string, rev?: number) => (calls.push(`accept over ${rev}`), accept(rev))) as never
  seed(useLettering, { list: [{ name: piece.name, rev: 3 }] as never, proposals: [{ id: 'espina~L1', name: piece.name, title: 'Más aire', baseRev: 3, composition: proposed }] as never, past: [], future: [] })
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
  seed(useLettering, (s) => ({ saved: s.comp, dirty: false, past: [], future: [] }))
})

test('a proposal is not accepted over edits that could not be saved', async () => {
  const { calls } = proposing(async () => ({}))
  api.lettering.put = (async () => Promise.reject(new ApiError(400, null, 'no'))) as never
  seed(useStore, { toasts: [] })
  useLettering.getState().edit('Texto', (c) => ({ ...c, text: 'sin guardar' }))
  await acceptLetteringProposal('espina~L1')
  expect([calls, useLettering.getState().comp?.text, useLettering.getState().dirty]).toEqual([[], 'sin guardar', true])
  expect(useStore.getState().toasts.map((t) => [t.text, t.tone])).toEqual([
    ['«naswa» tiene cambios sin guardar: sigue abierta para no perderlos.', 'error'],
    ['La propuesta no se aceptó porque la pieza no se pudo guardar. Guárdala y acéptala otra vez.', 'error'],
  ])
  seed(useLettering, (s) => ({ saved: s.comp, dirty: false, past: [], future: [] }))
})

test('refused because someone saved meanwhile: the newer piece is shown and nothing is replaced', async () => {
  const refused = 'La pieza cambió mientras tanto.'
  proposing(async () => Promise.reject(new ApiError(409, { error: refused, rev: 9 }, refused)))
  api.lettering.list = (async () => [{ name: piece.name, rev: 9 }]) as never
  api.lettering.get = (async () => ({ ...piece, text: 'de otra ventana', rev: 9 })) as never
  seed(useStore, { toasts: [] })
  await acceptLetteringProposal('espina~L1')
  expect([useLettering.getState().comp?.text, useLettering.getState().serverRev, useStore.getState().toasts.map((t) => t.text)]).toEqual(['de otra ventana', 9, [`No se pudo aceptar «Más aire»: ${refused}`, 'Un agente actualizó la pieza (rev 9).']])
  seed(useLettering, { past: [], future: [] })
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
    reset(useLettering, (s) => ({ saved: s.comp, dirty: false, past: [], future: [] }))
  }
})

test('what the server\'s piece replaced is still there when the other side saves again', async () => {
  const s = () => useLettering.getState()
  seed(useStore, { toasts: [] })
  seed(useLettering, { comp: { ...piece, text: 'mía' }, dirty: true, past: [], future: [], conflict: { ...piece, text: 'suya', rev: 5 } })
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
  seed(useLettering, (s) => ({ saved: s.comp, dirty: false, past: [], future: [] }))
})

test('an accept whose answer is lost still leaves the old piece one undo away', async () => {
  proposing(async () => Promise.reject(new TimeoutError('t')))
  api.lettering.list = (async () => [{ name: piece.name, rev: 5 }]) as never
  await acceptLetteringProposal('espina~L1')
  expect([useLettering.getState().comp?.text, useLettering.getState().serverRev]).toEqual(['propuesta', 5])
  useLettering.getState().undo()
  expect(useLettering.getState().comp?.text).toBe(piece.text)
  seed(useLettering, (s) => ({ saved: s.comp, dirty: false, past: [], future: [] }))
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
  seed(useLettering, { list: [{ name: piece.name, rev: 3 }, { name: 'otra', rev: 3 }] as never, proposals: [{ id: 'espina~L2', name: 'otra', title: 'T', baseRev: 3, composition: { ...other, text: 'propuesta' } }] as never })
  seed(useStore, { toasts: [] })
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
  seed(useLettering, { comp: piece, saved: piece, serverRev: 3, dirty: false, past: [], proposals: [{ id: 'espina~L3', name: 'otra', title: 'T', baseRev: 9, composition: other }] as never })
  await acceptLetteringProposal('espina~L3')
  expect([calls.at(-1), s().comp?.name, s().past.length]).toEqual(['accept over 9', 'otra', 1])
  seed(useLettering, (s) => ({ saved: s.comp, dirty: false, past: [], future: [] }))
})

/** A save by an agent arrives for the open piece; returns what «Deshacer» in its toast does. */
const announced = async () => {
  seed(useStore, { toasts: [] })
  api.lettering.get = (async () => ({ ...piece, text: 'del agente', rev: 4 })) as never
  api.lettering.list = async () => []
  onLetteringEvent('lettering:updated', { projectId: 'espina', name: piece.name, rev: 4, author: 'agent:x' })
  await sleep(5)
  return useStore.getState().toasts.at(-1)!.action!.run
}

test('«Deshacer» of a remote change does not undo an edit in a piece of the same name in another typeface', async () => {
  const s = () => useLettering.getState(), undo = await announced()
  const inB = { ...piece, text: 'de b' }
  seed(useLettering, { projectId: 'b', comp: inB, saved: inB, serverRev: 3, past: [], future: [], dirty: false })
  s().edit('Texto', (c) => ({ ...c, text: 'trabajo en b' }))
  undo()
  expect([s().comp?.text, s().past.length, s().future.length]).toEqual(['trabajo en b', 1, 0])
  seed(useLettering, (s) => ({ projectId: 'espina', saved: s.comp, dirty: false, past: [], future: [] }))
})

test('«Deshacer» of a remote change does nothing after a later edit of the same piece', async () => {
  const s = () => useLettering.getState(), undo = await announced()
  s().edit('Texto', (c) => ({ ...c, text: 'después' }))
  undo()
  expect([s().comp?.text, s().past.map((e) => e.label), s().future.length]).toEqual(['después', ['Cambio remoto (agent:x)', 'Texto'], 0])
  seed(useLettering, (s) => ({ saved: s.comp, dirty: false, past: [], future: [] }))
})

test('a proposal for a new piece leaves the open one alone if it is edited meanwhile, and else opens with an empty undo stack', async () => {
  const s = () => useLettering.getState(), made = { ...piece, name: 'nueva', text: 'recién hecha', rev: 1 }
  const before = { comp: { ...piece, text: 'antes' }, label: 'Texto' }
  let meanwhile = () => {}
  const { calls } = proposing(async () => (meanwhile(), { composition: made }))
  const offer = () => seed(useLettering, { comp: piece, saved: piece, serverRev: 3, dirty: false, past: [before], future: [], proposals: [{ id: 'espina~N1', name: 'nueva', title: 'Nueva', baseRev: 0, composition: made }] as never })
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
  seed(useLettering, (s) => ({ saved: s.comp, dirty: false, past: [], future: [] }))
})

test('a proposal for a piece that fails to open is not sent', async () => {
  const s = () => useLettering.getState()
  const { calls } = proposing(async () => ({ composition: piece }))
  api.lettering.get = (async () => Promise.reject(new ApiError(500, null, 'boom'))) as never
  seed(useLettering, { list: [{ name: piece.name, rev: 3 }, { name: 'otra', rev: 1 }] as never, proposals: [{ id: 'espina~L4', name: 'otra', title: 'T', baseRev: 1, composition: { ...piece, name: 'otra' } }] as never })
  await acceptLetteringProposal('espina~L4')
  expect([calls, s().comp, s().past]).toEqual([[], piece, []])
  expect(s().error).toStartWith('No se pudo abrir «otra»')
})

test('a gesture in course when the accept is answered stays in the hand, and the designer chooses: the accepted one goes over it as a step of its own', async () => {
  const s = () => useLettering.getState()
  const { proposed } = proposing(async () => {
    s().edit('Tracking', (c) => ({ ...c, text: 'arrastrando' }), { transient: true })
    return { composition: { ...proposed, rev: 4 } }
  })
  await acceptLetteringProposal('espina~L1')
  expect([s().comp?.text, s().gestureStart?.text, s().conflict?.text]).toEqual(['arrastrando', 'araña', 'propuesta'])
  resolveLetteringConflict('theirs')
  expect([s().comp?.text, s().gestureStart, s().conflict, s().past.map((e) => [e.label, e.comp.text])]).toEqual(['propuesta', null, null, [['Tracking', 'araña'], ['Usar versión del servidor (rev 4)', 'arrastrando']]])
  seed(useLettering, (s) => ({ saved: s.comp, dirty: false, past: [], future: [] }))
})

test('a drag that changed nothing, still held when the accept is answered, is no work: nothing is asked', async () => {
  const s = () => useLettering.getState()
  const { proposed } = proposing(async () => {
    s().edit('Tracking', (c) => ({ ...c }), { transient: true })
    return { composition: { ...proposed, rev: 4 } }
  })
  await acceptLetteringProposal('espina~L1')
  expect([s().comp?.text, s().conflict, s().dirty]).toEqual(['propuesta', null, false])
  seed(useLettering, (s) => ({ saved: s.comp, dirty: false, past: [], future: [] }))
})

for (const keep of ['mine', 'theirs'] as const)
  test(`an edit made while the accept is answered stays on the table, unsent, until the designer chooses: ${keep}`, async () => {
    const s = () => useLettering.getState(), sent: [string, number?][] = []
    const { proposed } = proposing(async () => {
      s().edit('Texto', (c) => ({ ...c, text: 'mía' }))
      return { composition: { ...proposed, rev: 4 } }
    })
    api.lettering.put = (async (_: string, c: Composition) => (sent.push([c.text, c.rev]), { ...c, rev: c.rev! + 1 })) as never
    await acceptLetteringProposal('espina~L1')
    await sleep(5)
    expect([s().comp?.text, s().dirty, s().conflict?.text, s().proposals, sent]).toEqual(['mía', true, 'propuesta', [], []])
    resolveLetteringConflict(keep)
    await sleep(5)
    expect([s().comp?.text, s().dirty, s().conflict, sent]).toEqual(keep === 'mine' ? ['mía', false, null, [['mía', 4]]] : ['propuesta', false, null, []])
    if (keep === 'theirs') s().undo(), expect(s().comp?.text).toBe('mía')
    seed(useLettering, (s) => ({ saved: s.comp, dirty: false, past: [], future: [] }))
  })

test('a proposal is not sent once another typeface has taken the place of its own', async () => {
  const { calls } = proposing(async () => ({ composition: piece }))
  api.lettering.put = (async (_: string, c: Composition) => (seed(useLettering, { projectId: 'b', serverRev: 3 }), { ...c, rev: 4 })) as never
  useLettering.getState().edit('Texto', (c) => ({ ...c, text: 'sin guardar' }))
  await acceptLetteringProposal('espina~L1')
  expect(calls.filter((c) => c.startsWith('accept'))).toEqual([])
  seed(useLettering, (s) => ({ projectId: 'espina', saved: s.comp, dirty: false, past: [], future: [] }))
})

test('a double click whose second half lands on the next proposal accepts only the first', async () => {
  const { calls, proposed } = proposing(async (rev) => ({ composition: { ...proposed, rev: (rev ?? 0) + 1 } }))
  const b = { id: 'espina~B', name: piece.name, title: 'B', baseRev: 3, composition: proposed }, a = { ...b, id: 'espina~A', title: 'A' }
  // the first one's row is gone once it is accepted
  api.lettering.proposals = async () => [a] as never
  seed(useLettering, { proposals: [b, a] as never })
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
  seed(useLettering, (s) => ({ saved: s.comp, dirty: false, past: [], future: [] }))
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
  seed(useLettering, { list: [{ name: piece.name, rev: 3 }, { name: 'otra', rev: 9 }] as never, proposals: open as never })
  const first = acceptLetteringProposal('espina~A')
  await sleep(5)
  await acceptLetteringProposal('espina~B')
  answer()
  await first
  expect(calls).toEqual(['accept espina~A over 9'])
  expect([s().proposals.map((p) => p.id), s().comp?.name, s().past.map((e) => e.label)]).toEqual([['espina~B'], 'otra', ['Aceptar: A']])
  seed(useLettering, (s) => ({ saved: s.comp, dirty: false, past: [], future: [] }))
})

test('Accept while an accept is unanswered says nothing of a save that was not tried', async () => {
  const s = () => useLettering.getState()
  let answer = () => {}
  const { calls, proposed } = proposing(() => new Promise((ok) => { answer = () => ok({ composition: { ...proposed, rev: 4 } }) }))
  seed(useStore, { toasts: [] })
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
  seed(useLettering, (s) => ({ saved: s.comp, dirty: false, past: [], future: [] }))
})

test('the note beside Accept is shown once, and only where a piece is replaced', () => {
  const p = { id: 'espina~L1', name: 'naswa' }, fresh = { id: 'espina~N1', name: 'nueva' }
  const at = (over: object) => ({ comp: piece, list: [{ name: 'naswa' }], previewProposal: null, composeWith: null, ...over }) as never
  const note = (x: object, over: object = {}) => acceptNoteId(x as never, at(over))
  expect([note(p), note(fresh), note(p, { list: [] }), note(p, { comp: null })]).toEqual(['accept-note-espina~L1', undefined, 'accept-note-espina~L1', 'accept-note-espina~L1'])
  // in preview the strip over the canvas has it
  expect([note(p, { previewProposal: p.id }), note(fresh, { previewProposal: fresh.id })]).toEqual(['accept-note', undefined])
  // with something to choose, accepting replaces nothing
  expect([note(p, { conflict: piece }), note(p, { conflict: piece, previewProposal: p.id })]).toEqual([undefined, undefined])
  // behind the «Componer con…» form there is no strip
  expect(note(p, { previewProposal: p.id, composeWith: 'demo' })).toBe('accept-note-espina~L1')
})

test('after taking the server\'s piece, a revision saved while the strip was open is fetched', async () => {
  const s = () => useLettering.getState()
  api.lettering.list = (async () => [{ name: piece.name, rev: 6 }]) as never
  api.lettering.proposals = async () => []
  api.lettering.get = (async () => ({ ...piece, text: 'la más nueva', rev: 6 })) as never
  seed(useLettering, { comp: { ...piece, text: 'mía' }, dirty: true, past: [], future: [], conflict: { ...piece, text: 'suya', rev: 5 } })
  resolveLetteringConflict('theirs')
  await sleep(10)
  expect([s().comp?.text, s().serverRev, s().past.map((e) => e.comp.text)]).toEqual(['la más nueva', 6, ['mía', 'suya']])
  seed(useLettering, (s) => ({ saved: s.comp, dirty: false, past: [], future: [] }))
})

test('another piece or typeface opened while the accept is on its way is not touched', async () => {
  const s = () => useLettering.getState(), other = { ...piece, name: 'otra', text: 'B', rev: 1 }
  const { proposed } = proposing(async () => (await sleep(30), { composition: { ...proposed, rev: 4 } }))
  api.lettering.get = (async () => other) as never
  seed(useStore, { toasts: [] })
  const going = acceptLetteringProposal('espina~L1')
  await sleep(5)
  expect(await leavePiece()).toBe(true)
  await openComposition('otra')
  s().edit('Texto', (c) => ({ ...c, text: 'B editada' }))
  await going
  expect([s().comp?.name, s().comp?.text, s().past.map((e) => e.comp.name), useStore.getState().toasts[0].text]).toEqual(['otra', 'B editada', ['otra'], 'Propuesta de lettering aceptada.'])
  seed(useLettering, (s) => ({ saved: s.comp, dirty: false, past: [], future: [] }))

  // the same name in another typeface
  rested()
  const inB = { ...piece, text: 'de b' }
  proposing(async () => (seed(useLettering, { projectId: 'b', comp: inB, saved: inB, serverRev: 3, past: [] }), { composition: { ...piece, text: 'de a', rev: 4 } }))
  seed(useLettering, { comp: piece, saved: piece, serverRev: 3 })
  await acceptLetteringProposal('espina~L1')
  expect([s().comp?.text, s().past.length]).toEqual(['de b', 0])
  seed(useLettering, (s) => ({ projectId: 'espina', saved: s.comp, dirty: false, past: [], future: [] }))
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
  seed(useLettering, (s) => ({ saved: s.comp, dirty: false, past: [], future: [] }))
})

test('a conflict whose other side cannot be read says so, and one already on screen stays', async () => {
  const s = () => useLettering.getState()
  api.lettering.put = (async () => Promise.reject(new ApiError(409, null, 'rev'))) as never
  api.lettering.get = (async () => Promise.reject(new ApiError(500, null, 'boom'))) as never
  s().edit('Texto', (c) => ({ ...c, text: 'mía' }))
  await saveLettering()
  expect([s().conflict, s().error, s().dirty]).toEqual([null, 'Conflicto de revisión', true])
  const theirs = { ...piece, text: 'suya', rev: 5 }
  seed(useLettering, { conflict: theirs, error: null })
  await saveLettering()
  expect([s().conflict, s().error]).toEqual([theirs, null])
  seed(useLettering, (s) => ({ saved: s.comp, conflict: null, dirty: false, past: [], future: [] }))
})

test('edits that ran out of retries are sent when the lab is back', async () => {
  let puts = 0
  api.lettering.put = (async (_: string, c: Composition) => (puts++, { ...c, rev: 4 })) as never
  api.lettering.list = (async () => [{ name: piece.name, rev: 4 }]) as never
  api.lettering.proposals = async () => []
  seed(useLettering, { comp: { ...piece, text: 'pendiente' }, dirty: true, error: 'No se pudo guardar' })
  await catchUpLettering()
  await sleep(5)
  expect([puts, useLettering.getState().dirty, useLettering.getState().error]).toEqual([1, false, null])
})

test('keys do not undo a piece hidden behind the form', () => {
  seed(useLettering, { composeWith: 'demo', past: [{ comp: { ...piece, text: 'antes' }, label: 'x' }] as never })
  useLettering.getState().undo()
  expect(useLettering.getState().comp).toEqual(piece)
  seed(useLettering, { composeWith: null, past: [] })
})

test('catching up adopts a newer save, but never over what is being typed or was just edited', async () => {
  const newer = { ...piece, text: 'agente', rev: 9 }, s = () => useLettering.getState()
  api.lettering.list = (async () => [{ name: piece.name, rev: 9 }]) as never
  api.lettering.proposals = async () => []
  api.lettering.get = (async () => (await sleep(20), newer)) as never
  s().edit('Texto', (c) => ({ ...c, text: 'tecleo' }), { transient: true })
  await catchUpLettering()
  expect(s().comp?.text).toBe('tecleo')
  seed(useLettering, { comp: piece, gestureStart: null, past: [], dirty: false, serverRev: 3 })
  const late = catchUpLettering()
  await sleep(8)
  s().edit('Texto', (c) => ({ ...c, text: 'editado' }))
  await late
  expect([s().comp?.text, s().dirty, s().serverRev]).toEqual(['editado', true, 3])
  seed(useLettering, { comp: piece, past: [], dirty: false, serverRev: 3 })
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
  const p = { name: 'p', text: 'a' } as never
  seed(useLettering, { comp: p, saved: p, serverRev: 0, gestureStart: null, dirty: false, past: [] })
  seed(useStore, { mode: 'lettering' })
  useLettering.getState().edit('Texto', (c) => ({ ...c, text: 'ab' }), { transient: true })
  useStore.getState().setMode('glyphs')
  const s = useLettering.getState()
  expect([s.gestureStart, s.dirty, s.past.length]).toEqual([null, true, 1])
  seed(useLettering, { comp: null, dirty: false, past: [] })
})

const born = '2026-01-01T00:00:00.000Z', cartel = newComposition('cartel', 'nano', { source: { kind: 'font', project: 'marea' } }), marea = { ...newProject('marea', 'Marea'), updatedAt: born }
/** A lab with «Espina» open and «Marea», whose letters the piece uses. */
const withMarea = async (run: (lab: Map<string, Project>, letters: () => Promise<{ key: string; project: Project } | null>) => Promise<void>) => {
  const { getProject, listProjects } = api, { project, saved, serverRev, serverMark, projects } = useStore.getState(), lab = new Map<string, Project>([['espina', newProject('espina', 'Espina')], ['marea', marea]])
  Object.assign(api, {
    listProjects: async () => [...lab].map(([id, p]) => ({ id, family: p.meta.family, rev: p.rev, updatedAt: p.updatedAt })),
    getProject: async (id: string) => { if (!lab.has(id)) throw new ApiError(404, null, '404'); return lab.get(id)! },
  })
  try {
    seed(useStore, begin(lab.get('espina')!))
    // nothing left of an earlier test
    lab.delete('marea')
    await syncProjects()
    lab.set('marea', marea)
    await syncProjects()
    await run(lab, async () => { fontsFor(cartel); await sleep(1); return fontsFor(cartel)?.[0] ?? null })
  } finally {
    Object.assign(api, { getProject, listProjects })
    reset(useStore, { project, saved, serverRev, serverMark, projects })
  }
}

test('a piece loses the letters of a typeface in the trash, and has them again when it comes back', () => withMarea(async (lab, letters) => {
  const first = await letters(), { getProject } = api
  expect(first?.project.meta.family).toBe('Marea')
  lab.delete('marea')
  await syncProjects()
  let reads = 0
  api.getProject = (id) => (reads++, getProject(id))
  for (let i = 0; i < 3; i++) expect(await letters()).toBeNull()
  // it is not in the list: the lab is not asked for it at every stroke
  expect(reads).toBe(0)
  lab.set('marea', marea)
  await syncProjects()
  expect(await letters()).toEqual(first)
}))

test('nor does it draw with an erased typeface when another takes its id, at the same revision', () => withMarea(async (lab, letters) => {
  const first = await letters()
  lab.delete('marea')
  await syncProjects()
  lab.set('marea', { ...newProject('marea', 'Otra'), updatedAt: '2026-02-02T00:00:00.000Z' })
  await syncProjects()
  const other = await letters()
  expect([other?.project.meta.family, other?.key === first?.key]).toEqual(['Otra', false])
}))

test('a typeface that could not be read once is read again', () => withMarea(async (_, letters) => {
  const { getProject } = api
  api.getProject = async () => { throw new ApiError(500, null, '500') }
  expect(await letters()).toBeNull()
  api.getProject = getProject
  await syncProjects()
  expect((await letters())?.project.meta.family).toBe('Marea')
}))

/** A liquid piece whose caption is set in «Marea». */
const captioned = parseComposition({ ...newComposition('pie', 'nano', { source: { kind: 'liquid' } }), liquid: { caption: { text: 'hola', font: 'marea' } } })
/** Twenty changes of the piece: what the stage and the bar over it ask for at each one. */
const strokes = async (answer: 'object' | 'string' = 'object') => {
  for (let seed = 0; seed < 20; seed++) {
    const comp = { ...captioned, seed }
    expect(typeof letteringKind(comp)).toBe(answer)
    fontsFor(comp)
    await sleep(1)
  }
}
const later = '2026-02-02T00:00:00.000Z'
/** The events of the lab, told by hand. */
const hearing = () => {
  let source!: { onmessage: (m: { data: string }) => void }
  const hangUp = listenWith(class { constructor() { source = this as never } addEventListener() {} close() {} })
  const stop = startEvents()
  return { tell: async (type: string, data: object) => (source.onmessage({ data: JSON.stringify({ type, ...data }) }), await sleep(1)), stop: () => (stop(), hangUp()) }
}
/** Runs a hook as a component does, over just enough of a document for React: it renders nothing. */
const mount = <T,>(hook: () => T) => {
  const had = Object.getOwnPropertyDescriptor(globalThis, 'window')
  Object.assign(globalThis, { window: {} })
  const ownerDocument = { nodeType: 9, addEventListener() {}, defaultView: { HTMLIFrameElement: class {}, document: { activeElement: null } } }
  const root = createRoot({ nodeType: 1, tagName: 'DIV', namespaceURI: 'http://www.w3.org/1999/xhtml', ownerDocument, addEventListener() {}, textContent: '' } as never)
  const got = { last: undefined as T }
  root.render(createElement(() => ((got.last = hook()), null)))
  const unmount = async () => {
    root.unmount()
    await sleep(5)
    had ? Object.defineProperty(globalThis, 'window', had) : Reflect.deleteProperty(globalThis, 'window')
  }
  return { got, unmount }
}

test('a caption set in a typeface that is not in the list is never asked for, whoever asks', () => withMarea(async (lab) => {
  lab.delete('marea')
  await syncProjects()
  const { getProject } = api
  let reads = 0
  api.getProject = (id) => (reads++, getProject(id))
  // the Criadero answers with why it cannot; the question it asked for the typeface before is put as it put it
  await strokes('string')
  expect(await lettering.projectFor('marea')).toBeNull()
  expect(reads).toBe(0)
}))

test('a listed typeface that answers 500 is asked for once, until the list is read or an event tells of it', () => withMarea(async (_, letters) => {
  const { getProject } = api, events = hearing()
  try {
    let reads = 0
    api.getProject = async () => { reads++; throw new ApiError(500, null, '500') }
    await strokes()
    expect(reads).toBe(1)
    await syncProjects()
    await strokes()
    expect(reads).toBe(2)
    // a save of it by another: the one event about a listed typeface after which the list is not read
    await events.tell('project:updated', { id: 'marea', rev: 2 })
    await strokes()
    expect(reads).toBe(3)
    api.getProject = (id) => (reads++, getProject(id))
    await events.tell('project:updated', { id: 'marea', rev: 3 })
    expect((await letters())?.project.meta.family).toBe('Marea')
    // a good copy stays through the same event
    await events.tell('project:updated', { id: 'marea', rev: 4 })
    expect((await letters())?.project.meta.family).toBe('Marea')
    expect(reads).toBe(4)
  } finally {
    events.stop()
  }
}))

test('events missed: the list has another typeface under the id, and the piece draws with that one', () => withMarea(async (lab, letters) => {
  expect((await letters())?.project.meta.family).toBe('Marea')
  lab.set('marea', { ...newProject('marea', 'Otra'), updatedAt: later })
  await syncProjects()
  expect((await letters())?.project.meta.family).toBe('Otra')
}))

test('events missed: the list has a newer revision, and the cached one is read again', () => withMarea(async (lab, letters) => {
  await letters()
  const { getProject } = api
  let reads = 0
  api.getProject = (id) => (reads++, getProject(id))
  // a list that says the same asks for nothing
  await syncProjects()
  await letters()
  expect(reads).toBe(0)
  lab.set('marea', { ...marea, rev: 9, updatedAt: later })
  await syncProjects()
  expect([(await letters())?.project.rev, reads]).toEqual([9, 1])
}))

test('the full render is keyed by the typefaces of the piece: gone, back and replaced', () => withMarea(async (lab, letters) => {
  const key = () => lettering.renderKey(cartel, fontsFor(cartel))
  await letters()
  const first = key()
  lab.delete('marea')
  await syncProjects()
  const gone = key()
  lab.set('marea', marea)
  await syncProjects()
  await letters()
  // back, with no edit of the piece: not the key it had while the typeface was away
  expect([gone === first, key()]).toEqual([false, first])
  lab.delete('marea')
  await syncProjects()
  lab.set('marea', { ...newProject('marea', 'Otra'), updatedAt: later })
  await syncProjects()
  await letters()
  expect(key()).not.toBe(first)
}))

test('the stage draws with a restored typeface without an edit', () => withMarea(async (lab) => {
  lab.delete('marea')
  await syncProjects()
  const real = globalThis.Worker, jobs: lettering.StageJob[] = []
  globalThis.Worker = class {
    onmessage?: (m: { data: lettering.StageRender }) => void
    postMessage(job: lettering.StageJob) {
      jobs.push(job)
      queueMicrotask(() => this.onmessage?.({ data: { svg: '<svg/>', letters: [], chars: [], unit: 1, ms: 0 } }))
    }
  } as never
  const comp = { ...cartel, name: 'escenario' }, stage = mount(() => useStageRender(comp, null))
  try {
    await sleep(20)
    expect(jobs.length).toBe(0)
    lab.set('marea', marea)
    await syncProjects()
    await until(() => jobs.length > 0)
    expect(jobs.map((j) => j.fonts.map((f) => f.project.meta.family))).toEqual([['Marea']])
  } finally {
    await stage.unmount()
    globalThis.Worker = real
  }
}))

test('the strip of forms comes back with a restored typeface without an edit', () => withMarea(async (lab) => {
  lab.delete('marea')
  await syncProjects()
  const strip = mount(() => useForms(cartel, 0, null))
  try {
    await sleep(20)
    expect(strip.got.last.length).toBe(0)
    lab.set('marea', marea)
    await syncProjects()
    await until(() => strip.got.last.length > 0)
    expect(strip.got.last.length).toBeGreaterThan(0)
  } finally {
    await strip.unmount()
  }
}))

test('an event about a typeface drops the copy read for pieces, even if the list says nothing new', () => withMarea(async (lab, letters) => {
  const events = hearing()
  try {
    await letters()
    lab.set('marea', { ...marea, meta: { ...marea.meta, family: 'Otra' } })
    await events.tell('project:restored', { id: 'marea' })
    expect((await letters())?.project.meta.family).toBe('Otra')
  } finally {
    events.stop()
  }
}))

/** Reads of the lab that are answered by hand. */
const held = () => {
  const reads: { give: (p: Project) => void; fail: () => void }[] = []
  api.getProject = () => new Promise<Project>((give, reject) => reads.push({ give, fail: () => reject(new ApiError(500, null, '500')) }))
  return reads
}

test('a read forgotten on its way is not kept', () => withMarea(async () => {
  const reads = held()
  fontsFor(cartel)
  forgetFont('marea')
  reads[0].give(marea)
  await sleep(1)
  expect(fontsFor(cartel)).toBeNull()
  expect(reads.length).toBe(2)
}))

test('a failure forgotten on its way does not take the place of the read after it', () => withMarea(async () => {
  const reads = held()
  fontsFor(cartel)
  forgetFont('marea')
  fontsFor(cartel)
  reads[0].fail()
  await sleep(1)
  reads[1].give(marea)
  await sleep(1)
  expect(fontsFor(cartel)?.[0].project.meta.family).toBe('Marea')
  expect(reads.length).toBe(2)
}))

test('a caption in the open typeface is another tile after that typeface is replaced', () => withMarea(async () => {
  const skin = (updatedAt: string) => {
    seed(useStore, begin({ ...marea, updatedAt }))
    return (letteringKind(captioned) as { skin: string }).skin
  }
  expect(skin(later)).not.toBe(skin(born))
}))

test('nor does a cached tile keep the caption of a replaced typeface that is not open', () => withMarea(async (lab) => {
  const skin = () => (letteringKind(captioned) as { skin: string }).skin, first = skin()
  lab.set('marea', { ...newProject('marea', 'Otra'), updatedAt: later })
  await syncProjects()
  expect(skin()).not.toBe(first)
}))

/** A read of «Marea» fails, and the window then reads the lab again by another road than `syncProjects`. */
const failedThenReadBy = async (letters: () => Promise<{ project: Project } | null>, again: () => Promise<void>) => {
  const { getProject, health, proposals } = api, { booted, toasts } = useStore.getState(), had = 'location' in globalThis
  api.getProject = async () => { throw new ApiError(500, null, '500') }
  expect(await letters()).toBeNull()
  // read-only: no event stream, so nothing else reads the list
  Object.assign(api, { getProject, health: async () => ({ readOnly: true }), proposals: async () => [] })
  if (!had) Object.assign(globalThis, { location: { hash: '' } })
  try {
    await again()
    expect(useStore.getState().server).toBe('online')
    expect((await letters())?.project.meta.family).toBe('Marea')
  } finally {
    Object.assign(api, { health, proposals })
    reset(useStore, { booted, toasts, dirty: false, conflict: null })
    if (!had) delete (globalThis as { location?: unknown }).location
  }
}

test('a boot reads the list, and a typeface that could not be read is read again', () => withMarea((_, letters) =>
  failedThenReadBy(letters, async () => {
    seed(useStore, { dirty: false })
    await boot()
  })))

test('so does a reconnect with work the server never saw', () => withMarea((_, letters) =>
  failedThenReadBy(letters, async () => {
    seed(useStore, { server: 'offline', dirty: true })
    await reconnect()
  })))

test('a list that arrives while a typeface is on its way does not ask for it again', () => withMarea(async () => {
  const reads = held()
  fontsFor(cartel)
  await syncProjects()
  fontsFor(cartel)
  expect(reads.length).toBe(1)
  reads[0].give(marea)
  await sleep(1)
  expect(fontsFor(cartel)?.[0].project.meta.family).toBe('Marea')
}))

/** Lists of the lab, answered by hand, each as the lab was when it chose. */
const listsByHand = () => {
  const lists: ((ids: string[]) => Promise<void>)[] = []
  api.listProjects = () => new Promise((give) => lists.push(async (ids) => { give(ids.map((id) => ({ id, family: id }))); await sleep(5) }))
  return lists
}
const listed = () => useStore.getState().projects.map((p) => p.id)
const WITH = ['espina', 'marea'], WITHOUT = ['espina']

test('a list asked for before the one already applied is dropped: nothing forgotten, nothing published', () => withMarea(async (_, letters) => {
  await letters()
  const lists = listsByHand(), { getProject } = api
  let reads = 0
  api.getProject = (id) => (reads++, getProject(id))
  const older = syncProjects(), newer = syncProjects()
  await lists[1](WITH)
  await lists[0](WITHOUT)
  await Promise.all([older, newer])
  expect([listed(), lettering.lacking(cartel)]).toEqual([WITH, null])
  expect([(await letters())?.project.meta.family, reads]).toEqual(['Marea', 0])
  // answered in the order they were asked for, each takes its turn
  const first = syncProjects(), second = syncProjects()
  await lists[2](WITH)
  await lists[3](WITHOUT)
  await Promise.all([first, second])
  expect([listed(), lettering.lacking(cartel)?.id]).toEqual([WITHOUT, 'marea'])
  // one that never answers does not hold back the one before it
  api.listProjects = () => Promise.reject(new ApiError(500, null, '500'))
  const slow = listsByHand(), waiting = syncProjects()
  api.listProjects = unlisted(500)
  await syncProjects()
  setSystemTime()
  await slow[0](WITH)
  await waiting
  expect(listed()).toEqual(WITH)
}))

/** The list answers `status`, and `ms` of the time a restart is waited for goes by with it: nobody waits for real. */
const unlisted = (status: number, ms = 60_000) => async (): Promise<never> => {
  setSystemTime(new Date(Date.now() + ms))
  throw new ApiError(status, null, String(status))
}

/** A boot reads the address of the page and listens to the server: an empty one, where there is none, and a server that says nothing. */
const atAnAddress = () => {
  const had = 'location' in globalThis
  if (!had) Object.assign(globalThis, { location: { hash: '' } })
  const hangUp = listenWith(class { addEventListener() {} close() {} })
  return () => {
    if (!had) Reflect.deleteProperty(globalThis, 'location')
    hangUp()
  }
}

test('a boot whose list is overtaken goes on with the newer one', () => withMarea(async () => {
  const { health, proposals } = api, leave = atAnAddress()
  Object.assign(api, { health: async () => ({}), proposals: async () => [] })
  try {
    seed(useStore, { dirty: false, booted: false })
    const lists = listsByHand(), booting = boot(), newer = syncProjects()
    await lists[1](WITH)
    // as the lab was before there was any typeface in it
    await lists[0]([])
    await Promise.all([booting, newer])
    expect([listed(), lettering.lacking(cartel), useStore.getState().booted, useStore.getState().server, useStore.getState().project.id]).toEqual([WITH, null, true, 'online', 'espina'])
  } finally {
    Object.assign(api, { health, proposals })
    leave()
  }
}))

test('nor does a reconnect publish a list that was overtaken', () => withMarea(async () => {
  const { health, proposals, putProject } = api, leave = atAnAddress()
  Object.assign(api, { health: async () => ({}), proposals: async () => [], putProject: async () => ({ rev: 1 }) })
  try {
    seed(useStore, { server: 'offline', dirty: true })
    const lists = listsByHand(), back = reconnect()
    // a reconnect asks for the list once it has seen to the open piece
    await until(() => lists.length === 1)
    const newer = syncProjects()
    await lists[1](WITH)
    await lists[0](WITHOUT)
    await Promise.all([back, newer])
    expect([listed(), lettering.lacking(cartel), useStore.getState().server, useStore.getState().dirty]).toEqual([WITH, null, 'online', false])
  } finally {
    Object.assign(api, { health, proposals, putProject })
    leave()
  }
}))

test('a list with no dates drops no copy', () => withMarea(async (lab, letters) => {
  await letters()
  const { getProject } = api
  let reads = 0
  api.getProject = (id) => (reads++, getProject(id))
  api.listProjects = async () => [...lab].map(([id, p]) => ({ id, family: p.meta.family }))
  await syncProjects()
  expect([(await letters())?.project.meta.family, reads]).toEqual(['Marea', 0])
}))

const drawing: lettering.StageRender = { svg: '<svg/>', letters: [], chars: [], unit: 1, ms: 0 }
/** A stage worker that draws every job at once. */
const atOnce = () => {
  const real = globalThis.Worker
  globalThis.Worker = class {
    onmessage?: (m: { data: lettering.StageRender }) => void
    postMessage() { queueMicrotask(() => this.onmessage?.({ data: drawing })) }
  } as never
  return () => void (globalThis.Worker = real)
}

test('when the typeface is back, the piece stops missing it and the picture comes by itself', () => withMarea(async (lab) => {
  const stop = atOnce(), comp: Composition = { ...liquidFinish('vuelve'), seed: 41 }
  const says = 'Esta pieza toma sus letras de “marea”, que no está en el laboratorio. Si la eliminaste, recupérala desde la Papelera.'
  lab.delete('marea')
  await syncProjects()
  const stage = mount(() => useStageRender(comp, null)[0])
  try {
    await sleep(20)
    // the Criadero, its button and its keys answer with the same sentence
    expect([stage.got.last, letteringKind(comp)]).toEqual([null, says])
    lab.set('marea', marea)
    await syncProjects()
    await until(() => !!stage.got.last)
    expect(stage.got.last).not.toBeNull()
    expect(letteringKind(comp)).not.toBe(says)
  } finally {
    await stage.unmount()
    stop()
  }
}))

test('the stage keeps no drawing of a typeface that left the list: nothing, as for one never there', () => withMarea(async (lab) => {
  const stop = atOnce(), liquid = newComposition('pie', 'nano', { source: { kind: 'liquid' }, liquid: { caption: { font: 'marea' } } })
  try {
    for (const made of [{ ...cartel, name: 'quitada' }, liquid]) {
      let comp = made
      const stage = mount(() => useStageRender(comp, null)[0])
      try {
        await until(() => !!stage.got.last)
        expect(stage.got.last).toEqual(drawing)
        lab.delete('marea')
        await syncProjects()
        await until(() => !stage.got.last)
        expect(stage.got.last).toBeNull()
        // an edit while it is away brings nothing back either
        comp = { ...made, seed: made.seed + 1 }
        await syncProjects()
        await sleep(10)
        expect(stage.got.last).toBeNull()
        lab.set('marea', marea)
        await syncProjects()
        await until(() => !!stage.got.last)
        expect(stage.got.last).toEqual(drawing)
      } finally {
        await stage.unmount()
      }
    }
  } finally {
    stop()
  }
}))

/** The full renders asked of the lab, answered by `answer`. */
const asked = (answer: () => Promise<{ blob: Blob }> = async () => ({ blob: new Blob(['png']) })) => {
  const calls = { n: 0 }
  api.lettering.render = (() => (calls.n++, answer())) as never
  return calls
}
const liquidFinish = (name: string): Composition => ({ ...cartel, name, finish: { ...cartel.finish, kind: 'liquid' } })
/** Longer than the wait before a full render is sent. */
const DEBOUNCE = 600

test('no full render is asked of a typeface that left the list, and the one made before is not shown', () => withMarea(async (lab) => {
  const calls = asked()
  let comp = liquidFinish('completa')
  // the key of a render sent before the typeface had arrived names none, and so does the key once it is gone
  const full = mount(() => useFullRender(comp, lettering.renderKey(comp, null), 400))
  try {
    await until(() => !!full.got.last?.showHeavy)
    expect([full.got.last.heavyState, calls.n]).toEqual(['done', 1])
    lab.delete('marea')
    await syncProjects()
    await until(() => !full.got.last.showHeavy)
    expect([full.got.last.showHeavy, full.got.last.heavyState]).toEqual([false, 'idle'])
    comp = { ...comp, seed: comp.seed + 1 }
    await syncProjects()
    await sleep(DEBOUNCE)
    expect([full.got.last.showHeavy, full.got.last.heavyState, calls.n]).toEqual([false, 'idle', 1])
    lab.set('marea', marea)
    await syncProjects()
    await until(() => !!full.got.last?.showHeavy)
    expect([full.got.last.heavyState, calls.n]).toEqual(['done', 2])
  } finally {
    await full.unmount()
  }
}))

test('a full render that failed while the lab was away is asked again when it is back, and only then', () => withMarea(async () => {
  let down = true
  const calls = asked(async () => { if (down) throw new ApiError(502, null, '502'); return { blob: new Blob(['png']) } })
  const comp = liquidFinish('caida'), full = mount(() => useFullRender(comp, lettering.renderKey(comp, null), 400))
  try {
    seed(useStore, { events: false })
    await until(() => full.got.last?.heavyState === 'error')
    expect(calls.n).toBe(1)
    down = false
    seed(useStore, { events: true })
    await until(() => full.got.last?.heavyState === 'done')
    expect([full.got.last.heavyState, full.got.last.showHeavy, calls.n]).toEqual(['done', true, 2])
    // a render that is there is not asked again
    seed(useStore, { events: false })
    await sleep(10)
    seed(useStore, { events: true })
    await sleep(DEBOUNCE)
    expect(calls.n).toBe(2)
  } finally {
    await full.unmount()
    reset(useStore, { events: false })
  }
}))

/** A stage on screen, and how many times it has been drawn: once more each time it is told of a read. */
const onStage = (comp: () => Composition) => {
  let renders = 0
  const stage = mount(() => (renders++, useStageRender(comp(), null)[1]?.map((f) => f.project.meta.family)))
  return { ...stage, renders: () => renders }
}

test('a read someone asked for first without waiting to be told still tells the stage and the strip of forms', () => withMarea(async () => {
  const stop = atOnce(), reads = held()
  // the question the Criadero's button asks, before the stage is there
  const asking = lettering.projectFor('marea')
  const stage = onStage(() => ({ ...cartel, name: 'primero' })), other = onStage(() => ({ ...cartel, name: 'segundo' })), strip = mount(() => useForms(cartel, 0, null))
  try {
    await sleep(20)
    const before = [stage.renders(), other.renders()]
    expect([stage.got.last, other.got.last, strip.got.last.length]).toEqual([undefined, undefined, 0])
    reads[0].give(marea)
    await until(() => !!stage.got.last && !!other.got.last && strip.got.last.length > 0)
    expect([stage.got.last, other.got.last]).toEqual([['Marea'], ['Marea']])
    expect(strip.got.last.length).toBeGreaterThan(0)
    expect((await asking)?.meta.family).toBe('Marea')
    // told once each: drawn once for the typeface, and once more for the fast drawing
    await until(() => stage.renders() - before[0] >= 2 && other.renders() - before[1] >= 2)
    await sleep(20)
    expect([stage.renders() - before[0], other.renders() - before[1], reads.length]).toEqual([2, 2, 1])
  } finally {
    // the last on screen is the first to leave: each puts the document back as it found it
    await strip.unmount()
    await other.unmount()
    await stage.unmount()
    stop()
  }
}))

test('every caller waiting for a read that fails is told, once, and nothing is asked again', () => withMarea(async () => {
  const reads = held()
  void lettering.projectFor('marea')
  const stage = onStage(() => cartel), other = onStage(() => cartel)
  try {
    await sleep(20)
    const before = [stage.renders(), other.renders()]
    reads[0].fail()
    await sleep(20)
    expect([stage.renders() - before[0], other.renders() - before[1], reads.length]).toEqual([1, 1, 1])
    expect([stage.got.last, other.got.last]).toEqual([undefined, undefined])
  } finally {
    await other.unmount()
    await stage.unmount()
  }
}))

test('a caller that stopped waiting is not told: gone from the screen, on another piece, or its typeface out of the lab', () => withMarea(async (lab) => {
  const reads = held()
  let comp: Composition = cartel
  // the one that leaves is the last on screen: each puts the document back as it found it
  const changes = onStage(() => comp), stays = onStage(() => cartel), leaves = onStage(() => cartel)
  try {
    await sleep(20)
    await leaves.unmount()
    // another piece, of letters that need no typeface; the list is read again to draw it
    comp = newComposition('alga', 'alga', { source: { kind: 'organic' } })
    await syncProjects()
    await sleep(20)
    const left = leaves.renders(), changed = changes.renders()
    lab.delete('marea')
    await syncProjects()
    await sleep(20)
    const stayed = stays.renders(), moved = changes.renders()
    reads[0].give(marea)
    await sleep(20)
    expect([leaves.renders(), changes.renders(), stays.renders()]).toEqual([left, moved, stayed])
    expect([stays.got.last, moved - changed, reads.length]).toEqual([undefined, 1, 1])
  } finally {
    await stays.unmount()
    await changes.unmount()
  }
}))

/** The next read of the list fails, and the ones after it go to `then`. */
const failingOnce = (then: typeof api.listProjects) => {
  api.listProjects = () => ((api.listProjects = then), Promise.reject(new ApiError(500, null, '500')))
}

test('a typeface comes back though the first read of the list fails', () => withMarea(async (lab) => {
  const events = hearing(), { listProjects } = api
  try {
    lab.delete('marea')
    await syncProjects()
    expect(lettering.lacking(cartel)?.id).toBe('marea')
    lab.set('marea', marea)
    let asked = 0
    failingOnce(() => (asked++, listProjects()))
    await events.tell('project:restored', { id: 'marea' })
    await until(() => !lettering.lacking(cartel))
    expect([lettering.lacking(cartel), asked]).toEqual([null, 1])
  } finally {
    events.stop()
  }
}))

test('a list read again takes a new turn: it is published over one answered meanwhile, and never over one asked for after it', () => withMarea(async () => {
  const lists = listsByHand(), byHand = api.listProjects
  failingOnce(byHand)
  const first = syncProjects(), meanwhile = syncProjects()
  await lists[0](WITH)
  await until(() => lists.length === 2)
  await lists[1](WITHOUT)
  await Promise.all([first, meanwhile])
  expect(listed()).toEqual(WITHOUT)
  failingOnce(byHand)
  const again = syncProjects()
  await until(() => lists.length === 3)
  const newer = syncProjects()
  await lists[3](WITH)
  await lists[2](WITHOUT)
  await Promise.all([again, newer])
  expect(listed()).toEqual(WITH)
}))

test('a list that cannot be read is given up without a word, and nothing goes on asking', () => withMarea(async (lab) => {
  lab.delete('marea')
  await syncProjects()
  lab.set('marea', marea)
  let asked = 0
  // each try takes three seconds of the clock
  const fails = unlisted(503, 3000), { setTimeout: set } = globalThis
  api.listProjects = () => (asked++, fails())
  const { toasts, server } = useStore.getState()
  // and what is put off runs at once: every wait between tries, and any that would follow them
  globalThis.setTimeout = ((run: () => void) => set(run, 0)) as typeof set
  try {
    await syncProjects()
    const tries = asked
    await sleep(2500)
    expect([tries, asked]).toEqual([3, 3])
  } finally {
    globalThis.setTimeout = set
    setSystemTime()
  }
  // the person sees what they saw: the typeface still missing, and nothing new
  expect([lettering.lacking(cartel)?.id, useStore.getState().toasts, useStore.getState().server]).toEqual(['marea', toasts, server])
}))

for (const marks of [false, true]) test(`with a lab that sends ${marks ? 'marks' : 'no marks'}, seed accepts whatever the product does next after the same work is saved again`, async () => {
  const m = <T extends object>(d: T): T => (marks ? marked(d, new Bun.CryptoHasher('md5').update(JSON.stringify(d)).digest('hex')) : d)
  const s = () => useLettering.getState(), five = m(m({ ...piece, rev: 5 }))
  /** `saved` and the number, what is pending, and why `seed` would refuse to speak of it. */
  const rows: unknown[] = []
  const row = (move: string) => {
    const { saved, serverRev, dirty, gestureStart, saving, conflict } = s()
    rows.push([move, saved?.rev, serverRev, [dirty && 'dirty', gestureStart && 'gesture', saving && 'saving', conflict && 'band'].filter(Boolean).join(' '), unsayable(s())])
  }
  const announced = async (doc: Composition) => {
    api.lettering.get = async () => m(doc)
    onLetteringEvent('lettering:updated', { projectId: 'espina', name: piece.name, rev: doc.rev!, author: 'agent:x' })
    await until(() => s().serverRev === doc.rev)
  }
  /** Read at 5, then the same work saved again at 6: what every move starts from. */
  const again = async (past: { comp: Composition; label: string }[] = []) => {
    seed(useLettering, { projectId: 'espina', comp: five, saved: five, serverRev: 5, serverMark: markOf(five), past, future: [], gestureStart: null, dirty: false, saving: false, error: null, conflict: null })
    await announced(m({ ...piece, rev: 6 }))
  }
  const edit = (text: string, transient = false) => s().edit('Texto', (c) => ({ ...c, text }), { transient })
  const refusal = (status: number) => Promise.reject(new ApiError(status, null, 'no'))
  api.lettering.list = async () => []

  await again()
  row('the same work again')
  edit('mía')
  row('an edit')
  await again()
  edit('gesto', true)
  row('a gesture begun')
  s().endGesture()
  row('a gesture ended')

  await again()
  edit('mía')
  let answer = () => {}
  api.lettering.put = (_, c) => new Promise((done) => (answer = () => done(m({ ...c, rev: 7 }))))
  const out = saveLettering()
  row('a save out')
  answer()
  await out
  row('the save went in')

  await again()
  edit('mía')
  api.lettering.put = async () => refusal(400)
  await saveLettering()
  row('a save refused')

  await again()
  edit('mía')
  let puts = 0
  api.lettering.put = async (_, c) => (puts++ ? m({ ...c, rev: 9 }) : refusal(409))
  api.lettering.get = async () => (m({ ...piece, rev: 8 }))
  await saveLettering()
  row('a save refused by the same work again, sent once more')

  const raised = async () => {
    await again()
    edit('mía')
    api.lettering.put = async () => refusal(409)
    api.lettering.get = async () => (m({ ...piece, text: 'suya', rev: 7 }))
    await saveLettering()
  }
  await raised()
  row('a band over a later, different document')
  api.lettering.put = async (_, c) => (m({ ...c, rev: 8 }))
  resolveLetteringConflict('mine')
  await until(() => !s().saving && !s().dirty)
  row('the band answered with mine')
  await raised()
  resolveLetteringConflict('theirs')
  row('the band answered with theirs')

  await again()
  await announced(m({ ...piece, rev: 7 }))
  row('the same work a third time')
  edit('mía')
  row('and an edit')

  await again()
  edit('mía')
  s().undo()
  row('an edit undone')
  s().redo()
  row('and redone')
  await again([{ comp: { ...five, text: 'antes' }, label: 'Texto' }])
  s().undo()
  row('a step from before undone')
  s().redo()
  row('and redone')

  await again()
  await announced(m({ ...piece, text: 'suya', rev: 7 }))
  row('another document adopted')
  s().undo()
  row('and undone')

  await again()
  api.lettering.get = async (_, name) => (name === 'otra' ? m({ ...piece, name: 'otra', rev: 1 }) : m({ ...piece, rev: 6 }))
  expect(await leavePiece()).toBe(true)
  await openComposition('otra')
  await openComposition(piece.name)
  row('left and opened again')
  await again()
  edit('mía')
  api.lettering.put = async (_, c) => (m({ ...c, rev: 7 }))
  expect(await leavePiece()).toBe(true)
  row('left with an edit, which is saved first')

  await again()
  const { proposed } = proposing(async () => ({ composition: m({ ...piece, text: 'propuesta', rev: 7 }) }))
  api.lettering.get = async () => m({ ...piece, text: 'propuesta', rev: 7 })
  seed(useLettering, { proposals: [{ id: 'espina~L1', name: piece.name, title: 'Más aire', baseRev: 6, composition: proposed }] as never })
  await acceptLetteringProposal('espina~L1')
  row('a proposal accepted')

  const savedAt7 = async () => {
    await again()
    edit('mía')
    api.lettering.put = async (_, c) => m({ ...c, rev: 7 })
    await saveLettering()
  }
  await savedAt7()
  await announced({ ...s().comp!, rev: 8 })
  row('saved, and then the same work again')
  edit('más')
  row('and an edit')
  api.lettering.put = async () => refusal(409)
  api.lettering.get = async () => m({ ...piece, text: 'suya', rev: 9 })
  await saveLettering()
  row('and a band')
  // only a mark tells that a document under an earlier number is another
  if (marks) {
    await savedAt7()
    await announced({ ...s().comp!, rev: 3 })
    row('saved, and then the same work under an earlier number')
  }

  expect(rows).toEqual([
    ['the same work again', 5, 6, '', null],
    ['an edit', 5, 6, 'dirty', null],
    ['a gesture begun', 5, 6, 'gesture', null],
    ['a gesture ended', 5, 6, 'dirty', null],
    ['a save out', 5, 6, 'dirty saving', null],
    ['the save went in', 7, 7, '', null],
    ['a save refused', 5, 6, 'dirty', null],
    ['a save refused by the same work again, sent once more', 9, 9, '', null],
    ['a band over a later, different document', 5, 6, 'dirty band', null],
    ['the band answered with mine', 8, 8, '', null],
    ['the band answered with theirs', 7, 7, '', null],
    ['the same work a third time', 5, 7, '', null],
    ['and an edit', 5, 7, 'dirty', null],
    ['an edit undone', 5, 6, '', null],
    ['and redone', 5, 6, 'dirty', null],
    ['a step from before undone', 5, 6, 'dirty', null],
    ['and redone', 5, 6, '', null],
    ['another document adopted', 7, 7, '', null],
    ['and undone', 7, 7, 'dirty', null],
    ['left and opened again', 6, 6, '', null],
    ['left with an edit, which is saved first', 7, 7, '', null],
    ['a proposal accepted', 7, 7, '', null],
    ['saved, and then the same work again', 7, 8, '', null],
    ['and an edit', 7, 8, 'dirty', null],
    ['and a band', 7, 8, 'dirty band', null],
    ...(marks ? [['saved, and then the same work under an earlier number', 7, 3, '', null]] : []),
  ])

  // a typeface never gets there: the same event moves its `saved` with the number
  const lab = { ...newProject('espina', 'Espina'), rev: 5 }, getProject = api.getProject, was = useStore.getState()
  seed(useStore, { ...begin(lab), server: 'online', readOnly: false, dirty: false, conflict: null, gestureStart: null, saving: false })
  api.getProject = async () => ({ ...lab, rev: 6, updatedAt: 'later' })
  try {
    await catchUp()
    await until(() => useStore.getState().serverRev === 6)
    const { saved, serverRev } = useStore.getState(), opened = unsayable(useStore.getState())
    useStore.getState().edit('Nombre', (p) => ({ ...p, meta: { ...p.meta, designer: 'otra' } }))
    expect([saved.rev, serverRev, opened, useStore.getState().dirty, unsayable(useStore.getState())]).toEqual([6, 6, null, true, null])
  } finally {
    api.getProject = getProject
    reset(useStore, was)
  }
})

afterEach(noRefusal)
