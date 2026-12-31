/// <reference types="bun" />
import { keepsItsSaves } from './saves.fixture'
import { afterAll, afterEach, beforeEach, expect, setSystemTime, spyOn, test } from 'bun:test'
import { newProject, type Project } from '@lab/engine'
import { api, ApiError, SILENCE } from './api'
import { disk, dropPiece, heldPieces, windowId } from './copies'
import { markOf, marked } from './mark'
import { newComposition, type Composition } from '@lab/lettering'
import { ACCEPT_HOLD, SAVE_RETRY, backUpPiece, choosePiece, createComposition, discardLeft, leavePiece, loadLettering, onLetteringEvent, openComposition, recoverLeft, resolveLetteringConflict, saveLettering, startLetteringAutosave, switchProject, useLettering } from './lettering'
import { backToSaved, backUp, boot, catchUp, followUrl, goOffline, openAnother, openProject, reconnect, recover, recoverSnapshot, saveNow, startPersistence, syncProjects } from './persistence'
import { listenWith } from './events.fixture'
import { begin, flat, noRefusal, reset, seed } from './state.fixture'
import { useStore, withGlyphEdit } from './store'
import { act, createElement } from 'react'
import { type Fake, fieldOf, onScreen } from './dom.fixture'
import { Lettering } from '../modes/Lettering'

const S = useStore, st = () => flat(S.getState())
const real = { ...api }, realDisk = { ...disk }, hadLocation = 'location' in globalThis
Object.assign(globalThis, { history: globalThis.history ?? { replaceState: () => {} } })
let hangUp = () => {}, forgetSaves = () => {}
let held = new Map<string, unknown>()
const lab = (over: Partial<Record<string, Project>> = {}) => {
  const all: Record<string, Project | undefined> = { a: { ...newProject('a', 'Alfa'), rev: 1 }, b: { ...newProject('b', 'Beta'), rev: 1 }, ...over }
  api.getProject = async (id) => { if (!all[id]) throw new ApiError(404, null, 'gone'); return structuredClone(all[id]) }
  api.listProjects = async () => Object.values(all).flatMap((p) => (p ? [{ id: p.id, family: p.meta.family }] : []))
  api.health = (async () => ({ readOnly: false })) as never
  api.putProject = (async (p: Project) => { all[p.id] = { ...p, rev: p.rev + 1 }; return { rev: p.rev + 1 } }) as never
  return all
}
const full = () => { disk.put = async () => { throw new Error('QuotaExceededError') } }
const refuse = () => { api.putProject = (async () => { throw new ApiError(400, null, 'invalid project: glyph n: whatever') }) as never }
const said = () => st().toasts.map((t) => `${t.text} [${t.action?.label ?? ''}]`).join(' | ')
/** An edit that slips through every check. */
const slip = (name: string, lsb: number) => seed(S, { project: withGlyphEdit(st().project, name, { lsb }), dirty: true, lastLabel: name })

/** As if the last answer were long ago. */
const rested = () => void (ACCEPT_HOLD.at = 0)

beforeEach(async () => {
  hangUp = listenWith(class { close() {} addEventListener() {} })
  rested()
  held = new Map()
  Object.assign(disk, {
    put: async (k: string, v: unknown) => void held.set(k, structuredClone(v)),
    get: async (k: string) => held.get(k),
    all: async (from: string) => [...held].filter(([k]) => k.startsWith(from)),
    drop: async (k: string) => void held.delete(k),
    write: async (all: Record<string, unknown>) => { for (const [k, v] of Object.entries(all)) await (v === undefined ? disk.drop(k) : disk.put(k, v)) }, read: async (keys: string[]) => Promise.all(keys.map((k) => disk.get(k))),
    alive: async () => new Set([windowId]),
    move: async (from: string, to: string) => { const v = held.get(from); if (v === undefined) return [v, true]; try { await disk.put(to, v) } catch { return [v, false] } if (held.get(from) === v) held.delete(from); return [v, true] },
  })
  if (!hadLocation) Object.assign(globalThis, { location: { hash: '' } })
  lab()
  forgetSaves()
  forgetSaves = keepsItsSaves()
  api.proposals = async () => []
  seed(S, (s) => ({ project: s.saved, server: 'online', readOnly: false, conflict: null, dirty: false, saving: false, booted: true, toasts: [], snapshots: [], unsaved: null, gestureStart: null }))
  seed(useLettering, { comp: null, saved: null, serverRev: 0, serverMark: null, gestureStart: null, dirty: false, saving: false, error: null, conflict: null })
  await openProject('a')
})
// no retry may fire during the next file: a save clears the pending one (the autosave's own timers go with its stop)
afterAll(() => (forgetSaves(), saveLettering()))
afterEach(() => {
  Object.assign(api, real)
  Object.assign(disk, realDisk)
  if (!hadLocation) delete (globalThis as { location?: unknown }).location
  // last: it may refuse
  hangUp()
})

test('a refused save names the letter and why, and going back frees the rest', async () => {
  slip('o', 12)
  slip('n', 9000)
  refuse()
  await saveNow()
  expect(st().unsaved?.letters).toEqual(['n'])
  expect(st().unsaved?.why).toMatch(/«n».*9000.*5000/)
  lab()
  backToSaved(['n'])
  expect([!!st().project.glyphEdits.n, st().project.glyphEdits.o?.lsb]).toEqual([false, 12])
  await saveNow()
  expect([st().dirty, st().unsaved]).toEqual([false, null])
})
test('a refusal nobody here can explain still names what changed', async () => {
  slip('g', 7)
  refuse()
  await saveNow()
  expect([st().unsaved?.letters, st().unsaved?.why.includes('«g»')]).toEqual([['g'], true])
  backToSaved()
  expect([!!st().project.glyphEdits.g, st().dirty, st().unsaved]).toEqual([false, false, null])
  st().undo()
  expect(st().project.glyphEdits.g?.lsb).toBe(7)
})
test('leaving work the server refuses: kept here, and said', async () => {
  slip('n', 9000)
  refuse()
  expect(await switchProject('b')).toBe(true)
  expect([...held.keys()].some((k) => k.startsWith('snap/a/'))).toBe(true)
  expect([st().project.id, st().unsaved, said().includes('Alfa'), st().toasts.length, [...held.keys()].filter((k) => k.startsWith('snap/a/')).length]).toEqual(['b', null, true, 1, 1])
})
test('work neither saved nor kept is never left behind', async () => {
  slip('n', 9000)
  refuse()
  full()
  expect(await switchProject('b')).toBe(false)
  expect([st().project.id, st().project.glyphEdits.n?.lsb, st().dirty]).toEqual(['a', 9000, true])
  expect(said()).toContain('Descargar copia')
})
test('an edit made while the other project loads is not lost', async () => {
  const all = lab(), get = api.getProject
  api.getProject = async (id) => { const p = await get(id); if (id === 'b') slip('n', 33); return p }
  await switchProject('b')
  expect([st().project.id, all.a?.glyphEdits.n?.lsb]).toEqual(['b', 33])
})
test('deleted elsewhere with nowhere to keep the last edits: it stays open', async () => {
  slip('n', 5)
  full()
  lab({ a: undefined })
  await syncProjects()
  expect([st().project.id, st().dirty, st().unsaved?.gone]).toEqual(['a', true, true])
})
test('a snapshot that cannot be written says so', async () => {
  full()
  st().takeSnapshot('x')
  await Bun.sleep(5)
  expect(said()).toContain('Descargar copia')
})
test('a window that died with unsaved work gives it back', async () => {
  slip('n', 44)
  await backUp()
  const [key, copy] = [...held].find(([k]) => k.startsWith('open/a/'))!
  held.delete(key)
  held.set('open/a/muerta', copy)
  seed(S, (s) => ({ project: s.saved, dirty: false }))
  await openProject('a')
  await recover('a')
  expect([!!st().project.glyphEdits.n, held.has('open/a/muerta'), st().snapshots.length]).toEqual([false, false, 1])
  st().toasts.find((t) => t.action?.label === 'Recuperar')!.action!.run()
  expect([st().project.glyphEdits.n?.lsb, st().dirty]).toEqual([44, true])
})
test('the offer comes even when the list of snapshots loads first', async () => {
  held.set('open/a/otra-muerta', { at: Date.now(), project: withGlyphEdit(st().project, 'n', { lsb: 3 }) })
  const { put } = disk
  disk.put = async (k, v) => { await put(k, v); if (k.startsWith('snap/')) seed(S, { snapshots: [v as never] }) }
  await recover('a')
  expect([said().includes('Recuperar'), st().snapshots.length]).toEqual([true, 1])
})
test('the copy of a window still open is left alone; one the server already has goes away', async () => {
  held.set('open/a/viva', { at: 1, project: withGlyphEdit(st().project, 'n', { lsb: 3 }) })
  held.set('open/a/muerta', { at: 1, project: st().project })
  disk.alive = async () => new Set([windowId, 'viva'])
  await recover('a')
  expect([held.has('open/a/viva'), held.has('open/a/muerta'), st().snapshots.length]).toEqual([true, false, 0])
})
test('a save leaves no pending copy', async () => {
  slip('n', 4)
  await backUp()
  expect([...held.keys()].filter((k) => k.startsWith('open/')).length).toBe(1)
  await saveNow()
  expect([...held.keys()].filter((k) => k.startsWith('open/')).length).toBe(0)
})
test('back online, the open project is saved, not swapped', async () => {
  const all = lab()
  seed(S, { server: 'offline' })
  slip('n', 21)
  await reconnect()
  expect([st().project.id, st().project.glyphEdits.n?.lsb, all.a?.glyphEdits.n?.lsb, st().dirty, st().server]).toEqual(['a', 21, 21, false, 'online'])
})
test('back online after someone else saved: the designer chooses', async () => {
  seed(S, { server: 'offline' })
  slip('n', 21)
  lab({ a: { ...newProject('a', 'De otra mano'), rev: 7 } })
  await reconnect()
  expect([st().conflict?.remote.rev, st().project.glyphEdits.n?.lsb]).toEqual([7, 21])
  await switchProject('b')
  expect(st().conflict).toBeNull()
})
/** The health timer, fired by hand: `beat` lets one period pass, `ticking` says whether anything is still waiting for the next. */
const byHand = async (run: (beat: () => Promise<void>, ticking: () => boolean) => Promise<void>) => {
  // a page that listens: no other looks for its lab
  await boot()
  const { setInterval, clearInterval } = globalThis
  let due: (() => Promise<void>) | null = null
  globalThis.setInterval = ((f: () => Promise<void>) => ((due = f), f)) as never
  globalThis.clearInterval = ((f: unknown) => void (f === due && (due = null))) as never
  try {
    await run(async () => await due?.(), () => !!due)
  } finally {
    Object.assign(globalThis, { setInterval, clearInterval })
    setSystemTime()
  }
}
const reconnected = () => st().toasts.filter((t) => t.text === 'Servidor disponible: reconectado.').length
/** The list answers 503, and the time a restart is waited for goes by with it: nobody waits for real. */
const unlisted = () => (api.listProjects = async () => {
  setSystemTime(new Date(Date.now() + 60_000))
  throw new ApiError(503, null, 'The projects folder cannot be read')
})

test('a lab that answers but cannot list its typefaces is not a reconnection: nothing is said, it stays offline and is asked again', () =>
  byHand(async (beat, ticking) => {
    for (const dirty of [false, true]) {
      lab()
      seed(S, { dirty, toasts: [] })
      await goOffline()
      unlisted()
      for (let i = 0; i < 3; i++) {
        await beat()
        expect([reconnected(), st().server, ticking(), st().project.id, st().dirty]).toEqual([0, 'offline', true, 'a', dirty])
      }
    }
  }))
test('and when the list answers, it is said once and the lab is online', () =>
  byHand(async (beat, ticking) => {
    for (const dirty of [false, true]) {
      lab()
      seed(S, { dirty, toasts: [] })
      await goOffline()
      unlisted()
      await beat()
      lab()
      await beat()
      await beat()
      expect([reconnected(), st().server, ticking(), st().dirty]).toEqual([1, 'online', false, false])
    }
  }))
test('a lab that was stopped and comes back is said once', () =>
  byHand(async (beat, ticking) => {
    await goOffline()
    api.health = async () => { throw new ApiError(502, null, '502') }
    await beat()
    expect([reconnected(), st().server, ticking()]).toEqual([0, 'offline', true])
    lab()
    await beat()
    await beat()
    expect([reconnected(), st().server, ticking()]).toEqual([1, 'online', false])
  }))
test('with no server at start, the last copy opens, unsaved work first', async () => {
  held.set('local/a', { ...st().project, rev: 1 })
  held.set('open/a/muerta', { at: 2, project: withGlyphEdit(st().project, 'n', { lsb: 8 }) })
  Object.assign(globalThis.location, { hash: '#/p=a' })
  seed(S, { booted: false })
  await goOffline()
  expect([st().project.id, st().project.glyphEdits.n?.lsb, st().dirty, st().booted]).toEqual(['a', 8, true, true])
  Object.assign(globalThis.location, { hash: '' })
  await reconnect()
  expect([st().dirty, st().server]).toEqual([false, 'online'])
})
test('work from an offline start that the server refuses is compared with what the server holds', async () => {
  held.set('open/a/muerta', { at: 2, project: withGlyphEdit(st().project, 'n', { lsb: 9000 }) })
  Object.assign(globalThis.location, { hash: '#/p=a' })
  seed(S, { booted: false })
  await goOffline()
  Object.assign(globalThis.location, { hash: '' })
  refuse()
  await reconnect()
  expect([st().unsaved?.letters, st().dirty]).toEqual([['n'], true])
  backToSaved()
  expect(!!st().project.glyphEdits.n).toBe(false)
})
test('a snapshot can be brought back, and undone', async () => {
  slip('n', 15)
  const snap = st().takeSnapshot('mía')
  backToSaved()
  recoverSnapshot(snap)
  expect([st().project.glyphEdits.n?.lsb, st().dirty]).toEqual([15, true])
  st().undo()
  expect(st().project.glyphEdits.n ?? null).toBeNull()
})
test('a snapshot keeps the skin it had, and only that', async () => {
  const skin = { id: 'eco', seed: 3, knobs: { anillos: 1 } }, wear = (over: Partial<Project>) => seed(S, { project: { ...st().project, ...over }, dirty: true })
  wear({ skin })
  const worn = st().takeSnapshot('vestida')
  wear({ skin: undefined })
  const plain = st().takeSnapshot('desnuda')
  recoverSnapshot(worn)
  expect(st().project.skin).toEqual(skin)
  recoverSnapshot(plain)
  expect(st().project.skin).toBeUndefined()
  st().undo()
  expect(st().project.skin).toEqual(skin)
})
test('booting again never drops work in hand', async () => {
  slip('n', 9000)
  refuse()
  full()
  await boot()
  expect([st().project.id, st().project.glyphEdits.n?.lsb]).toEqual(['a', 9000])
})

// ---------- the same for a piece ----------

const piece: Composition = { ...newComposition('logo', 'nasqa', { seed: 7 }), rev: 1 }, L = useLettering, lt = () => flat(L.getState())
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
  seed(L, { projectId: null, comp: null, saved: null, list: [], past: [], future: [], gestureStart: null, serverRev: 0, left: [] })
  const stops = [startPersistence(), startLetteringAutosave()]
  try {
    await loadLettering('a')
    await run(() => { const e = new Event('beforeunload', { cancelable: true }); window.dispatchEvent(e); return e.defaultPrevented })
  } finally {
    try {
      stops.forEach((stop) => stop())
      Object.assign(api.lettering, realLettering)
      heldPieces().forEach((c) => void dropPiece(c.project, c.comp.name, c.window))
      reset(L, { projectId: null, comp: null, saved: null, serverRev: 0, serverMark: null, list: [], past: [], future: [], gestureStart: null, dirty: false, saving: false, conflict: null, error: null })
      await Bun.sleep(5)
    } finally {
      for (const [k, v] of Object.entries(had)) v === undefined ? delete (globalThis as never)[k] : Object.assign(globalThis, { [k]: v })
    }
  }
}

test('the line to the lab that a reconnection opens is closed as the page goes, with its silence, and the next reconnection opens another', async () => {
  const had = { window: globalThis.window, document: globalThis.document, EventSource: globalThis.EventSource, setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout }, seen = { opened: 0, closed: 0 }, silences = new Set<unknown>()
  const at = () => [seen.opened, seen.closed, silences.size]
  Object.assign(globalThis, {
    window: new EventTarget(), document: Object.assign(new EventTarget(), { visibilityState: 'visible' }), EventSource: class { constructor() { seen.opened++ } close() { seen.closed++ } addEventListener() {} },
    // the silence is told by its length, and none is waited for
    setTimeout: (...args: Parameters<typeof setTimeout>) => { const t = had.setTimeout(...args); if (args[1] === SILENCE.ms) silences.add(t); return t },
    clearTimeout: (t: Parameters<typeof clearTimeout>[0]) => (silences.delete(t), had.clearTimeout(t)),
  })
  try {
    for (const n of [1, 2]) {
      const go = startPersistence()
      await reconnect()
      expect(at()).toEqual([n, n - 1, 1])
      go()
      expect(at()).toEqual([n, n, 0])
    }
  } finally {
    for (const k of ['window', 'document', 'EventSource', 'setTimeout', 'clearTimeout'] as const) had[k] === undefined ? Reflect.deleteProperty(globalThis, k) : Object.assign(globalThis, { [k]: had[k] })
  }
})

test('a page that goes while it looks for its lab looks no more', async () => {
  const had = { window: globalThis.window, document: globalThis.document, setInterval: globalThis.setInterval, clearInterval: globalThis.clearInterval }, looks = new Set<number>()
  let n = 0
  Object.assign(globalThis, { window: new EventTarget(), document: Object.assign(new EventTarget(), { visibilityState: 'visible' }), setInterval: () => (looks.add(++n), n), clearInterval: (id: number) => void looks.delete(id) })
  try {
    const go = startPersistence()
    await goOffline()
    expect(looks.size).toBe(1)
    go()
    expect(looks.size).toBe(0)
  } finally {
    for (const k of ['window', 'document', 'setInterval', 'clearInterval'] as const) had[k] === undefined ? Reflect.deleteProperty(globalThis, k) : Object.assign(globalThis, { [k]: had[k] })
  }
})

/** A page with its lab, a stand-in for the line that counts, and the searches held by hand: `look` is one turn of a search. */
const inPage = async (run: (page: { lines: () => number; opened: () => number; searches: () => number; look: () => void }) => Promise<void>) => {
  const had = { window: globalThis.window, document: globalThis.document, EventSource: globalThis.EventSource, setInterval: globalThis.setInterval, clearInterval: globalThis.clearInterval }
  const lines = new Set<object>(), searches = new Map<number, () => void>()
  let opened = 0, n = 0
  Object.assign(globalThis, {
    window: new EventTarget(), document: Object.assign(new EventTarget(), { visibilityState: 'visible' }),
    EventSource: class { constructor() { opened++; lines.add(this) } close() { lines.delete(this) } addEventListener() {} },
    setInterval: (f: () => void) => (searches.set(++n, f), n), clearInterval: (id: number) => void searches.delete(id),
  })
  try { await run({ lines: () => lines.size, opened: () => opened, searches: () => searches.size, look: () => searches.forEach((f) => f()) }) } finally {
    for (const k of ['window', 'document', 'EventSource', 'setInterval', 'clearInterval'] as const) had[k] === undefined ? Reflect.deleteProperty(globalThis, k) : Object.assign(globalThis, { [k]: had[k] })
  }
}
/** Holds the next answer of the lab until it is let go. */
const hold = (name: 'health' | 'listProjects') => {
  const answer = api[name] as () => Promise<unknown>, gate = Promise.withResolvers<void>()
  Object.assign(api, { [name]: async () => (await gate.promise, answer()) })
  return async () => { gate.resolve(); await Bun.sleep(20) }
}

test('a lab that answers a search after the page went is asked for nothing, and no line opens', () => inPage(async ({ lines, searches, look }) => {
  const go = startPersistence()
  await goOffline()
  const answer = hold('health'), list = spyOn(api, 'listProjects')
  look()
  go()
  await answer()
  expect([list.mock.calls.length, lines(), searches()]).toEqual([0, 0, 0])
}))

test('a page that goes as a reconnection sets out, before it asks the lab, opens no line', () => inPage(async ({ lines }) => {
  const go = startPersistence(), done = reconnect()
  go()
  await done
  expect([st().server, lines()]).toEqual(['online', 0])
}))

test('a lab that answers after its search was begun again is back at once', () => inPage(async ({ lines, searches, look }) => {
  const go = startPersistence()
  await goOffline()
  const answer = hold('health')
  look()
  await goOffline()
  await answer()
  expect([st().server, lines(), searches()]).toEqual(['online', 1, 0])
  go()
}))

test('two answers to one search reconnect once', () => inPage(async ({ look }) => {
  const go = startPersistence()
  await goOffline()
  const answer = hold('health')
  look(), look()
  await answer()
  expect(said()).toBe('Servidor disponible: reconectado. []')
  go()
}))

for (const [work, set, begin] of [['boot', {}, () => boot()], ['reconnection', {}, () => reconnect()], ['reconnection with unsaved work', { dirty: true }, () => reconnect()]] as const) {
  test(`a ${work} under way as the page goes opens no line`, () => inPage(async ({ lines, searches }) => {
    const go = startPersistence()
    seed(S, set)
    const answer = hold('listProjects'), done = begin()
    await Bun.sleep(5)
    go()
    await answer()
    await done
    expect([st().server, lines(), searches()]).toEqual(['online', 0, 0])
  }))

  test(`a ${work} under way as the page goes, and refused, looks for no lab`, () => inPage(async ({ lines, searches }) => {
    const go = startPersistence()
    seed(S, set)
    api.listProjects = async () => { throw new ApiError(403, null, 'no') }
    const answer = hold('listProjects'), done = begin()
    await Bun.sleep(5)
    go()
    await answer()
    await done
    expect([st().server, lines(), searches()]).toEqual(['offline', 0, 0])
  }))
}

for (const comes of [true, false]) test(`a page that goes and starts again during its first boot, as in development, ${comes ? 'has one line' : 'looks for its lab once'}`, () => inPage(async ({ lines, opened, searches }) => {
  if (!comes) api.listProjects = async () => { throw new ApiError(403, null, 'no') }
  const answer = hold('listProjects'), first = startPersistence()
  void boot()
  first()
  const second = startPersistence(), done = boot()
  await answer()
  await done
  expect([lines(), opened(), searches()]).toEqual(comes ? [1, 1, 0] : [0, 0, 1])
  second()
  expect([lines(), searches()]).toEqual([0, 0])
}))

test('a reconnection asked for after the page went opens its line, and the next stop closes it', () => inPage(async ({ lines }) => {
  const go = startPersistence()
  go()
  await reconnect()
  expect(lines()).toBe(1)
  go()
  expect(lines()).toBe(0)
}))

test('a stopped page that loses its typeface, and fails to open the next, boots again and opens no line', () => inPage(async ({ lines, searches }) => {
  const get = api.getProject, list = spyOn(api, 'listProjects')
  startPersistence()()
  api.getProject = (async () => { api.getProject = get; throw new ApiError(404, null, 'gone') }) as typeof get
  await openAnother('a')
  await Bun.sleep(5)
  expect([list.mock.calls.length, st().server, lines(), searches()]).toEqual([1, 'online', 0, 0])
}))

/** A page whose timers are held by hand: `due` are the waits of the page's own still to come, its address, its copy and its save; `written`, the times the address was. */
const onHold = async (run: (page: { due: () => number[]; written: () => number }) => Promise<void>) => {
  const had = { setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout, history: globalThis.history }
  const timers = new Map<unknown, number | undefined>()
  let n = 0, written = 0
  await inPage(async () => {
    Object.assign(globalThis, { setTimeout: (_: unknown, ms?: number) => (timers.set(++n, ms), n), clearTimeout: (id: number) => void timers.delete(id), history: { replaceState: () => void written++ } })
    try { await run({ due: () => [...timers.values()].filter((ms) => ms === 250 || ms === 400 || ms === 900).sort((a, b) => a! - b!) as number[], written: () => written }) } finally { Object.assign(globalThis, had) }
  })
}

for (const server of ['online', 'offline'] as const) test(`a page that goes, ${server}, does at once what it left for a moment, and leaves no timer to fire`, () => onHold(async ({ due, written }) => {
  const put = spyOn(api, 'putProject'), go = startPersistence()
  held.clear()
  slip('o', 12)
  seed(S, { glyph: st().glyph === 'o' ? 'n' : 'o' })
  expect([due(), held.size]).toEqual([[250, 400, 900], 0])
  seed(S, { server })
  go()
  await Bun.sleep(5)
  const lsb = (key: string) => (held.get(key) as Project | undefined)?.glyphEdits.o?.lsb, kept = held.get(`open/a/${windowId}`) as { project: Project } | undefined
  // what the lab has is no longer pending in this browser
  expect([due(), lsb('local/a'), kept?.project.glyphEdits.o?.lsb, put.mock.calls.map(([p]) => p.glyphEdits.o?.lsb), st().dirty, written()]).toEqual(server === 'online' ? [[], 12, undefined, [12], false, 1] : [[], 12, 12, [], true, 1])
}))

test('a page that goes with no copy owed writes none', () => onHold(async ({ due }) => {
  const go = startPersistence()
  held.clear()
  go()
  await Bun.sleep(5)
  expect([due(), held.size]).toEqual([[], 0])
}))

test('a page that goes after its copy was written does not write it again', () => inPage(async () => {
  const had = { setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout }, timers: [() => void, number | undefined][] = []
  Object.assign(globalThis, { setTimeout: (f: () => void, ms?: number) => timers.push([f, ms]), clearTimeout: () => {} })
  try {
    const go = startPersistence()
    // with no lab, no save writes a copy of its own
    seed(S, { server: 'offline' })
    slip('o', 12)
    timers.find(([, ms]) => ms === 400)![0]()
    await Bun.sleep(5)
    expect(held.has('local/a')).toBe(true)
    held.clear()
    go()
    await Bun.sleep(5)
    expect(held.size).toBe(0)
  } finally { Object.assign(globalThis, had) }
}))

for (const again of [false, true]) test(`a save under way as the page goes${again ? ' and starts again' : ''} is followed by what it did not carry, ${again ? 'in a moment' : 'at once'}`, () => onHold(async ({ due }) => {
  const gate = Promise.withResolvers<void>(), put = api.putProject, sent: unknown[] = []
  api.putProject = (async (...args: Parameters<typeof put>) => (sent.push(args[0].glyphEdits.n?.lsb), await gate.promise, put(...args))) as typeof put
  const go = startPersistence()
  slip('o', 12)
  const first = saveNow()
  slip('n', 14)
  go()
  const second = again && startPersistence()
  gate.resolve()
  await first
  expect([sent, st().dirty, due().includes(900)]).toEqual(again ? [[undefined], true, true] : [[undefined, 14], false, false])
  if (second) second()
  await Bun.sleep(5)
}))

test('an address followed as the page goes is written with no timer', () => onHold(async ({ due, written }) => {
  const gate = Promise.withResolvers<void>(), get = api.getProject
  api.getProject = (async (...args: Parameters<typeof get>) => (await gate.promise, get(...args))) as typeof get
  Object.assign(globalThis, { location: { hash: '#/?p=b' } })
  const go = startPersistence(), followed = followUrl()
  go()
  gate.resolve()
  await followed
  expect([st().project.id, due(), written() > 0]).toEqual(['b', [], true])
}))

const type = (text: string) => lt().edit('Texto', (c) => ({ ...c, text }))
const copies = () => [...held.keys()].filter((k) => k.startsWith('pieza/'))

test('a body that fails with a save out is what is told, and the page is put back', async () => {
  const { window, document } = globalThis as { window?: unknown; document?: unknown }
  let answer = () => {}
  const failed = withPiece(async () => {
    type('mía')
    void saveLettering()
    expect(lt().saving).toBe(true)
    throw new Error('the body failed')
  }, { put: (_, c) => new Promise((go) => { answer = () => go({ ...c, rev: 2 }) }) })
  try {
    await expect(failed).rejects.toThrow('the body failed')
    expect((globalThis as { window?: unknown }).window).toBe(window)
    expect((globalThis as { document?: unknown }).document).toBe(document)
  } finally {
    answer()
    await Bun.sleep(5)
  }
})
/** The window dies: its copy is now of a window that is gone, and the page starts again. */
const die = () => {
  rested()
  for (const k of copies()) { held.set(k.replace(/[^/]+$/, 'muerta'), held.get(k)); held.delete(k) }
  seed(L, { projectId: null, comp: null, saved: null, list: [], past: [], future: [], gestureStart: null, dirty: false, error: null, conflict: null })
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

test('«Recuperar» lets go of every older copy of that piece, «Descartar» only of the one offered; neither of any other', () => withPiece(async () => {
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
    expect([lt().comp?.text, offers(), copies().sort()]).toEqual(answer === recoverLeft ? ['última', ['a/otra: nasqa'], ['pieza/a/otra/m1']] : ['nasqa', ['a/logo: vieja', 'a/otra: nasqa'], ['pieza/a/logo/m2', 'pieza/a/otra/m1']])
  }
}, { get: async () => ({ ...piece, rev: 9 }), put: async (_, c) => ({ ...c, rev: 10 }) as never }))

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
  seed(S, { readOnly: true })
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
    seed(S, { readOnly: true })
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
  seed(L, { conflict: { ...piece, text: 'suya', rev: 5 } })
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
  seed(L, { conflict: { ...piece, text: 'suya', rev: 5 } })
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
  seed(L, { projectId: null, comp: null, dirty: false, uncopied: false })
  held.clear()
  seed(S, { server: 'offline' })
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
  seed(S, { server: 'offline' })
  await loadLettering('a')
  expect([lt().comp?.text, lt().dirty, lt().serverRev]).toEqual(['sin conexión', true, 1])
  seed(S, { server: 'online' })
  await loadLettering('a')
  await Bun.sleep(5)
  expect([lt().comp?.text, lt().dirty, lt().serverRev, copies()]).toEqual(['sin conexión', false, 2, []])
}))

test('a piece made with no typeface at all is offered in the one that opens, and never over a piece of the same name', () => withPiece(async () => {
  die()
  // made in this window, and not copied yet when the typeface opens
  seed(L, { projectId: 'local', comp: { ...piece, text: 'suelta', rev: 0 }, saved: null, serverRev: 0, serverMark: null, dirty: true })
  await loadLettering('a')
  expect([lt().comp?.text, offers()]).toEqual(['nasqa', ['local/logo: suelta']])
  await recoverLeft(lt().left[0])
  await Bun.sleep(5)
  expect([lt().comp?.name, lt().comp?.text, lt().dirty, copies(), lt().list.map((x) => x.name)]).toEqual(['logo-2', 'suelta', false, [], ['logo', 'logo-2']])
}))

test('another typeface opened while the lab is away: no edit or undo of the piece that was open goes to it, and that work is kept for its own', () => withPiece(async () => {
  const sent: string[] = [], { list, get, put } = api.lettering
  Object.assign(api.lettering, {
    list: async (id: string) => (id === 'a' ? list(id) : [{ name: 'logo', rev: 1 }]),
    get: async (id: string, name: string) => (id === 'a' ? get(id, name) : { ...piece, text: 'de b' }),
    put: async (id: string, c: Composition, ...rest: [string]) => (sent.push(`${id}: ${c.text}`), id === 'a' ? put(id, c, ...rest) : { ...c, rev: 2 }),
  })
  for (const away of ['connecting', 'offline'] as const) {
    held.clear()
    await loadLettering('a')
    seed(S, { server: away })
    type(`mía ${away}`)
    await loadLettering('b')
    await Bun.sleep(5)
    expect([lt().projectId, lt().comp, lt().past.length, lt().dirty, texts().map((t) => t.replace(/[^/]+:\d+:/, 'n:'))]).toEqual(['b', null, 0, false, [`logo/n: mía ${away}`]])
    type('en b')
    lt().undo()
    seed(S, { server: 'online' })
    await loadLettering('b')
    await Bun.sleep(5)
    expect([lt().comp?.text, sent]).toEqual(['de b', []])
    type('otra')
    lt().undo()
    await saveLettering()
    expect(sent.filter((x) => !x.startsWith('b: '))).toEqual([])
    sent.length = 0
    // back in its own, it is offered, and is saved there
    await loadLettering('a')
    expect(offers()).toEqual([`a/logo: mía ${away}`])
    rested()
    await recoverLeft(lt().left[0]!)
    await Bun.sleep(5)
    expect(lt().comp?.text).toBe(`mía ${away}`)
    await saveLettering()
    expect([sent.every((x) => x === `a: mía ${away}`), sent.length > 0, lt().dirty]).toEqual([true, true, false])
    sent.length = 0
  }
}))

test('a piece made before any typeface was open stays when one opens with no lab', () => withPiece(async () => {
  seed(S, { server: 'offline' })
  reset(L, { projectId: null, comp: null, saved: null, serverRev: 0, serverMark: null, past: [], future: [], dirty: false })
  await createComposition('logo', 'antes')
  await loadLettering('local')
  expect([lt().projectId, lt().comp?.text, lt().dirty]).toEqual(['local', 'antes', true])
}))

/** Ways from `a` to `b` that `leavePiece` does not stop: it is asked before the wait, or not at all. `last` is the last thing done to the piece. */
const elsewhere: Record<string, (last: () => void) => Promise<unknown>> = {
  'an edit made while another typeface is read': async (last) => {
    const read = api.getProject
    api.getProject = async (id) => { if (id === 'b') last(); return read(id) }
    expect(await switchProject('b')).toBe(true)
  },
  'the same by the address': async (last) => {
    const read = api.getProject, had = location.hash
    api.getProject = async (id) => { if (id === 'b') last(); return read(id) }
    location.hash = '#/p=b'
    await followUrl()
    location.hash = had
  },
  'the typeface deleted elsewhere': async (last) => {
    last()
    lab({ a: undefined })
    await syncProjects()
  },
  'a reconnection that finds the typeface gone': async (last) => {
    last()
    lab({ a: undefined })
    const { put } = api.lettering
    api.lettering.put = async () => { throw new ApiError(404, null, 'gone') }
    await reconnect()
    api.lettering.put = put
  },
}
for (const [way, go] of Object.entries(elsewhere)) for (const theirs of ['the same', 'a later'] as const)
  test(`work this browser cannot copy is not lost when its typeface goes: ${way}, with ${theirs} version in the lab`, () => withPiece(async (leave) => {
    const { put } = disk, sent: string[] = [], { list, get, put: send } = api.lettering
    let now: Composition | null = null
    Object.assign(api.lettering, {
      list: async (id: string) => (id === 'a' ? [{ name: 'antes', rev: 1 }, ...(await list(id))] : []),
      get: async (id: string, name: string) => now ?? get(id, name),
      put: async (id: string, c: Composition, ...rest: [string]) => (sent.push(`${id}: ${c.text}`), send(id, c, ...rest)),
    })
    full()
    seed(S, { server: 'offline' })
    await go(() => type('solo aquí'))
    expect(st().project.id).toBe('b')
    await loadLettering('b')
    await Bun.sleep(5)
    expect([lt().comp, leave()]).toEqual([null, true])
    seed(S, { server: 'online' })
    await loadLettering('b')
    await Bun.sleep(5)
    expect([lt().comp, leave(), sent]).toEqual([null, true, []])
    // its own again
    lab()
    if (theirs === 'a later') now = { ...piece, text: 'de otra', rev: 5 }
    await openProject('a')
    await loadLettering('a')
    await Bun.sleep(5)
    // offered as any copy is, and nothing of it is on the table or sent before the answer
    expect([offers(), lt().comp?.text, lt().dirty, sent, leave()]).toEqual([['a/logo: solo aquí'], theirs === 'a later' ? 'de otra' : undefined, false, [], true])
    rested()
    await recoverLeft(lt().left[0]!)
    await Bun.sleep(5)
    if (theirs === 'a later') {
      expect([lt().comp?.text, lt().conflict?.text, sent, leave()]).toEqual(['solo aquí', 'de otra', [], true])
      resolveLetteringConflict('theirs')
    } else expect([lt().comp?.text, lt().dirty, sent, offers()]).toEqual(['solo aquí', false, ['a: solo aquí'], []])
    expect(leave()).toBe(false)
    disk.put = put
  }))

test('one never saved, whose name another took meanwhile, comes back under a name of its own', () => withPiece(async (leave) => {
  const { put } = disk
  full()
  seed(S, { server: 'offline' })
  seed(L, { comp: { ...piece, text: 'nueva', rev: 0 }, saved: null, serverRev: 0, serverMark: null, dirty: true })
  await loadLettering('b')
  seed(S, { server: 'online' })
  await loadLettering('b')
  await loadLettering('a')
  expect([lt().comp?.text, offers()]).toEqual(['nasqa', ['a/logo: nueva']])
  rested()
  await recoverLeft(lt().left[0]!)
  await Bun.sleep(5)
  expect([lt().comp?.name, lt().comp?.text, lt().dirty, leave(), (await api.lettering.get('a', 'logo')).text]).toEqual(['logo-2', 'nueva', false, false, 'nasqa'])
  disk.put = put
}))

test('a copy that this browser takes at last is all that is needed: the page goes with no warning, and it is offered as any other', () => withPiece(async (leave) => {
  const { put } = disk
  full()
  type('solo aquí')
  seed(S, { server: 'offline' })
  await loadLettering('b')
  await Bun.sleep(5)
  disk.put = put
  expect(leave()).toBe(true)
  await Bun.sleep(5)
  expect([leave(), texts().map((t) => t.replace(/:\d+:/, ':n:'))]).toEqual([false, [`logo/${windowId}:n: solo aquí`]])
  seed(S, { server: 'online' })
  await loadLettering('a')
  expect(offers()).toEqual(['a/logo: solo aquí'])
  rested()
  await discardLeft(lt().left[0]!)
  expect([offers(), copies()]).toEqual([[], []])
}))

for (const [browser, refuses] of [['refuses copies', true], ['takes copies', false]] as const) {
  test(`two pieces of one name, made while the lab was not there to tell: both are kept, and neither goes over the other, in a browser that ${browser}`, () => withPiece(async (leave) => {
    const { put } = disk, { list } = api.lettering
    if (refuses) full()
    seed(S, { server: 'offline' })
    await loadLettering('b')
    await loadLettering('a')
    await choosePiece(null)
    await createComposition('otra', 'primera')
    await loadLettering('b')
    await Bun.sleep(5)
    api.lettering.list = async () => { throw new ApiError(400, null, 'no') }
    seed(S, { server: 'online' })
    await loadLettering('b')
    await loadLettering('a')
    expect(lt().comp).toBe(null)
    seed(S, { readOnly: false })
    const { put: send } = api.lettering
    api.lettering.put = async () => { throw new ApiError(400, null, 'no') }
    await createComposition('otra', 'segunda')
    await loadLettering('b')
    await Bun.sleep(5)
    expect(leave()).toBe(refuses)
    // the second one is taken out first, and saved
    Object.assign(api.lettering, { list, put: send })
    await loadLettering('a')
    expect([lt().comp?.text, offers()]).toEqual(['nasqa', ['a/otra: segunda']])
    rested()
    await recoverLeft(lt().left[0]!)
    await Bun.sleep(5)
    expect([(await api.lettering.get('a', 'otra')).text, offers()]).toEqual(['segunda', ['a/otra: primera']])
    await openComposition('otra')
    expect([lt().comp?.text, lt().dirty, lt().conflict]).toEqual(['segunda', false, null])
    rested()
    await recoverLeft(lt().left[0]!)
    await Bun.sleep(5)
    expect([(await api.lettering.get('a', 'otra')).text, lt().comp?.name, lt().comp?.text, lt().dirty, offers(), leave()]).toEqual(['segunda', 'otra-2', 'primera', false, [], false])
    disk.put = put
  }))
}

test('the last of what was done is what comes back with the lab gone during the load, though the browser has a copy of before', () => withPiece(async (leave) => {
  const { put } = disk, { list } = api.lettering, { promise, resolve } = Promise.withResolvers<void>()
  seed(S, { server: 'offline' })
  type('uno')
  await backUpPiece()
  full()
  type('dos')
  await loadLettering('b')
  seed(S, { server: 'online' })
  api.lettering.list = async (id: string) => { await promise; return list(id) }
  const loading = loadLettering('a')
  seed(S, { server: 'offline' })
  await loadLettering('a')
  resolve()
  await loading
  expect(lt().comp?.text).toBe('dos')
  await loadLettering('b')
  await Bun.sleep(5)
  expect([heldPieces().map((c) => c.comp.text), leave()]).toEqual([['dos'], true])
  disk.put = put
}))

test('work of a typeface that is another by now is offered there, not put on the table nor sent', () => withPiece(async () => {
  const { put } = disk, sent: string[] = [], { put: send } = api.lettering
  api.lettering.put = async (id, c, ...rest) => (sent.push(c.text), send(id, c, ...rest))
  full()
  seed(S, { server: 'offline' })
  type('de la de antes')
  await loadLettering('b')
  seed(S, { server: 'online' })
  Object.assign(api.lettering, { list: async () => [], get: async () => { throw new ApiError(404, null, 'gone') } })
  await loadLettering('a')
  await Bun.sleep(5)
  expect([lt().comp, offers(), sent]).toEqual([null, ['a/logo: de la de antes'], []])
  disk.put = put
}))

test('a save on its way when its typeface was left makes that work safe', () => withPiece(async (leave) => {
  const { put } = disk, { put: send } = api.lettering, { promise, resolve } = Promise.withResolvers<void>()
  full()
  Object.assign(api.lettering, { put: async (id: string, c: Composition, ...rest: [string]) => { await promise; return send(id, c, ...rest) } })
  type('en camino')
  const saving = saveLettering()
  await loadLettering('b')
  await Bun.sleep(5)
  expect(leave()).toBe(true)
  resolve()
  await saving
  expect(leave()).toBe(false)
  disk.put = put
}))

test('a piece of no typeface that cannot be copied stays, also when one appears in the lab', () => withPiece(async () => {
  const { put } = disk
  full()
  seed(S, { ...begin(newProject('local', 'Lab Sans')), dirty: false })
  seed(L, { projectId: 'local', comp: { ...piece, text: 'suelta', rev: 0 }, saved: null, serverRev: 0, serverMark: null, dirty: true })
  await syncProjects()
  expect([st().project.id, lt().comp?.text, said()]).toEqual(['local', 'suelta', 'No se cambió de tipografía: la pieza «logo» solo está en esta ventana. [Descargar copia]'])
  disk.put = put
  await syncProjects()
  expect(st().project.id).toBe('a')
}))

test('back in the typeface with the lab still away, its piece is there as it was, with its steps', () => withPiece(async () => {
  seed(S, { server: 'offline' })
  type('uno')
  type('dos')
  await loadLettering('b')
  await loadLettering('a')
  expect([lt().comp?.text, lt().past.length, lt().dirty, offers()]).toEqual(['dos', 2, true, []])
  lt().undo()
  expect(lt().comp?.text).toBe('uno')
  seed(S, { server: 'online' })
  await loadLettering('a')
  await Bun.sleep(5)
  expect([lt().comp?.text, lt().dirty, copies()]).toEqual(['uno', false, []])
}))

// ---------- what the offer and the copy of a piece never do ----------

/** A copy in this browser, of `key` = `<project>/<piece>/<window>`. */
const copyOf = (key: string, over: Partial<Composition> = {}, at = 1) => held.set(`pieza/${key}`, { at, comp: { ...piece, name: key.split('/')[1]!, ...over } })
const texts = () => copies().sort().map((k) => `${k.split('/').slice(2).join('/')}: ${(held.get(k) as { comp: Composition }).comp.text}`)
/** Every later request for a piece takes `ms`, and can be given up meanwhile. */
const slowPieces = (ms: number) => {
  const get = api.lettering.get
  api.lettering.get = async (p, name, signal) => {
    await Bun.sleep(ms)
    if (signal?.aborted) throw new DOMException('given up', 'AbortError')
    return get(p, name)
  }
}
/** The server takes a save only on the revision it holds. */
const onlyOnRev = (have: number) => {
  api.lettering.put = async (_, c) => {
    if ((c.rev ?? 0) !== have) throw new ApiError(409, null, 'rev')
    return { ...c, rev: ++have }
  }
}
const refused = { put: async () => { throw new ApiError(400, null, 'no') } }

test('«Recuperar» of a piece that does not get onto the table keeps the copy and the offer', () => withPiece(async () => {
  await api.lettering.put('a', { ...piece, name: 'otra', text: 'otra', rev: 0 }, '')
  die()
  copyOf('a/logo/muerta', { text: 'perdida' })
  await loadLettering('a')
  const get = api.lettering.get
  // another piece is chosen while this one is on its way
  slowPieces(30)
  const recovering = recoverLeft(lt().left[0])
  await Bun.sleep(5)
  if (await leavePiece()) await openComposition('otra')
  await recovering
  await Bun.sleep(5)
  expect([lt().comp?.name, offers(), copies(), lt().past.length]).toEqual(['otra', ['a/logo: perdida'], ['pieza/a/logo/muerta'], 0])
  // it cannot be read from the server
  rested()
  api.lettering.get = async (p, name) => { if (name === 'logo') throw new ApiError(500, null, 'boom'); return get(p, name) }
  await recoverLeft(lt().left[0])
  await Bun.sleep(5)
  expect([lt().comp?.name, !!lt().error, offers(), copies()]).toEqual(['otra', true, ['a/logo: perdida'], ['pieza/a/logo/muerta']])
}))

test('read-only: a new piece never takes the name of one this browser holds a copy of', () => withPiece(async () => {
  seed(S, { readOnly: true })
  // the piece just left, under the name the form suggests
  type('trabajo')
  expect(await leavePiece()).toBe(true)
  seed(L, { comp: null })
  await createComposition('logo', 'nueva')
  await Bun.sleep(450)
  expect([lt().comp?.name, texts()]).toEqual(['logo-2', [`logo-2/${windowId}: nueva`, `logo/${windowId}: trabajo`]])
  // one that exists in this browser only
  expect(await leavePiece()).toBe(true)
  await createComposition('solo', 'uno')
  expect(await leavePiece()).toBe(true)
  await openComposition('logo')
  expect(await leavePiece()).toBe(true)
  await createComposition('solo', 'dos')
  await Bun.sleep(450)
  expect([lt().comp?.name, texts().filter((t) => t.startsWith('solo'))]).toEqual(['solo-2', [`solo-2/${windowId}: dos`, `solo/${windowId}: uno`]])
}))

test('read-only: a piece created and left is offered without entering Composición again', () => withPiece(async () => {
  seed(S, { readOnly: true })
  await createComposition('nueva', 'uno')
  type('trabajo')
  expect(await leavePiece()).toBe(true)
  await openComposition('logo')
  await Bun.sleep(5)
  expect(offers()).toEqual(['a/nueva: trabajo'])
}))

test('read-only: the piece left to recover another one is offered too, and the answered one is not', () => withPiece(async () => {
  seed(S, { readOnly: true })
  copyOf('a/suelta/muerta', { text: 'suelta', rev: 0 })
  await loadLettering('a')
  type('mía')
  await recoverLeft(lt().left[0])
  await Bun.sleep(20)
  expect([lt().comp?.name, offers()]).toEqual(['suelta', ['a/logo: mía']])
}))

test('with no server at start, the copy that opens goes and the older ones of the piece stay', () => withPiece(async () => {
  die()
  copyOf('a/logo/m1', { text: 'mucho trabajo' }, 1)
  copyOf('a/logo/m2', { text: 'nueva' }, 2)
  seed(S, { server: 'offline' })
  await loadLettering('a')
  await Bun.sleep(5)
  expect([lt().comp?.text, texts().sort()]).toEqual(['nueva', ['logo/m1: mucho trabajo', `logo/${windowId}: nueva`].sort()])
}))

test('recovered with no server, a piece keeps its revision: no conflict when the lab is back', () => withPiece(async () => {
  die()
  copyOf('a/logo/muerta', { text: 'perdida' })
  await loadLettering('a')
  seed(S, { server: 'offline' })
  await loadLettering('a')
  await recoverLeft(lt().left[0])
  await Bun.sleep(5)
  expect([lt().comp?.text, lt().serverRev, (held.get(`pieza/a/logo/${windowId}`) as { comp: Composition }).comp.rev]).toEqual(['perdida', 1, 1])
  onlyOnRev(1)
  seed(S, { server: 'online' })
  await loadLettering('a')
  await Bun.sleep(5)
  expect([lt().conflict, lt().dirty, lt().serverRev]).toEqual([null, false, 2])
}))

test('with no server, a piece made with no typeface waits: it could take the name of a saved one', () => withPiece(async () => {
  die()
  copyOf('local/logo/muerta', { text: 'suelta', rev: 0 })
  await loadLettering('a')
  const offer = lt().left[0]!
  seed(S, { server: 'offline' })
  await loadLettering('a')
  expect(offers()).toEqual([])
  await recoverLeft(offer)
  await Bun.sleep(5)
  expect([lt().comp?.text, copies()]).toEqual(['nasqa', ['pieza/local/logo/muerta']])
  seed(S, { server: 'online' })
  await loadLettering('a')
  expect(offers()).toEqual(['local/logo: suelta'])
  // the lab goes away while the copies are being looked at
  slowPieces(30)
  copyOf('a/logo/m', { text: 'otra cosa' })
  const looking = loadLettering('a')
  await Bun.sleep(10)
  seed(S, { server: 'offline' })
  await loadLettering('a')
  await looking
  expect(offers().filter((o) => o.startsWith('local/'))).toEqual([])
}))

test('back at the saved piece by undo or redo, what someone else saved meanwhile shows', () => withPiece(async () => {
  const { list, get } = api.lettering
  for (const back of ['undo', 'redo'] as const) {
    Object.assign(api.lettering, { list, get })
    const rev = lt().serverRev + 1, theirs = { ...piece, text: `suya ${rev}`, rev }
    if (back === 'redo') {
      type('ida')
      await saveLettering()
      lt().undo()
      await saveLettering()
      lt().redo()
      await saveLettering()
      lt().undo()
    } else type('mía')
    api.lettering.list = async () => [{ name: 'logo', rev: lt().serverRev + 1 }] as never
    api.lettering.get = async () => ({ ...theirs, rev: lt().serverRev + 1 })
    // ignored while there is something to save
    onLetteringEvent('lettering:updated', { projectId: 'a', name: 'logo', rev: lt().serverRev + 1, author: 'x' })
    await Bun.sleep(5)
    expect(lt().comp?.text).not.toBe(theirs.text)
    lt()[back]()
    await Bun.sleep(5)
    expect([lt().comp?.text, lt().dirty, lt().conflict]).toEqual([theirs.text, false, null])
    // the step there was to redo is one more to undo now
    if (back === 'undo') expect([lt().past.map((e) => e.comp.text), lt().future]).toEqual([['nasqa', 'mía', 'nasqa'], []])
  }
}))

test('«Mantener la mía»: the saved piece is theirs, so undoing to the old one is unsaved work', () => withPiece(async () => {
  type('mía')
  seed(L, { conflict: { ...piece, text: 'suya', rev: 5 } })
  seed(S, { server: 'offline' })
  resolveLetteringConflict('mine')
  lt().undo()
  expect([lt().comp?.text, lt().serverRev, lt().dirty]).toEqual(['nasqa', 5, true])
}))

test('an offer answered while the copies are being looked at does not come back', () => withPiece(async () => {
  die()
  copyOf('a/logo/muerta', { text: 'perdida' })
  await loadLettering('a')
  slowPieces(40)
  const looking = loadLettering('a')
  await Bun.sleep(20)
  await discardLeft(lt().left[0])
  await looking
  expect([offers(), copies()]).toEqual([[], []])
}))

test('edits made while saving are copied again, on the revision the save gave', () => withPiece(async () => {
  const put = api.lettering.put
  api.lettering.put = async (p, c) => { await Bun.sleep(20); return put(p, c, '') }
  type('uno')
  const saving = saveLettering()
  type('dos')
  await backUpPiece()
  api.lettering.put = refused.put
  await saving
  await Bun.sleep(5)
  const copy = held.get(`pieza/a/logo/${windowId}`) as { comp: Composition }
  expect([copy.comp.text, copy.comp.rev, lt().copied === lt().comp]).toEqual(['dos', 2, true])
}))

test('«Componer con…» with no server and a piece open: it says «not saved» when this browser keeps nothing', () => withPiece(async () => {
  full()
  seed(S, { server: 'offline' })
  await loadLettering('a')
  expect([lt().comp?.text, lt().uncopied]).toEqual(['nasqa', true])
}))

test('undo back to the saved piece is unsaved while a save is on its way, after one that failed, and with a conflict on screen', () => withPiece(async () => {
  const put = api.lettering.put
  let land = () => {}
  api.lettering.put = async (p, c) => { await new Promise<void>((done) => { land = done }); return put(p, c, '') }
  type('enviada')
  const saving = saveLettering()
  lt().undo()
  expect([lt().comp?.text, lt().dirty]).toEqual(['nasqa', true])
  land()
  await saving
  land()
  await Bun.sleep(5)
  expect([lt().comp?.text, lt().dirty]).toEqual(['nasqa', false])
  // it failed, and the server may hold it
  api.lettering.put = refused.put
  type('fallida')
  await saveLettering()
  lt().undo()
  expect([lt().comp?.text, lt().dirty]).toEqual(['nasqa', true])
  lt().redo()
  seed(L, { error: null, conflict: { ...piece, text: 'suya', rev: 9 } })
  lt().undo()
  expect([lt().comp?.text, lt().dirty]).toEqual(['nasqa', true])
}))

test('answering an offer leaves the copies made after it, and the one of the piece on screen', () => withPiece(async () => {
  die()
  copyOf('a/logo/m1', { text: 'ofrecida' }, Date.now() + 60_000)
  await loadLettering('a')
  copyOf('a/logo/m2', { text: 'posterior' }, Date.now() + 120_000)
  type('en pantalla')
  await backUpPiece()
  await discardLeft(lt().left[0])
  expect(texts().sort()).toEqual(['logo/m2: posterior', `logo/${windowId}: en pantalla`].sort())
}, refused))

test('recovered where nothing more can be kept, the offer goes from view and the copy stays', () => withPiece(async () => {
  die()
  copyOf('a/logo/muerta', { text: 'perdida' })
  await loadLettering('a')
  full()
  await recoverLeft(lt().left[0])
  await Bun.sleep(5)
  expect([lt().comp?.text, offers(), copies()]).toEqual(['perdida', [], ['pieza/a/logo/muerta']])
}, refused))

test('recovering over the open piece keeps its undo steps', () => withPiece(async () => {
  die()
  copyOf('a/logo/muerta', { text: 'perdida' })
  await loadLettering('a')
  type('antes')
  await recoverLeft(lt().left[0])
  expect([lt().comp?.text, lt().past.map((e) => e.comp.text)]).toEqual(['perdida', ['nasqa', 'antes']])
}))

test('undoing a recovery over the open, unchanged piece leaves nothing to save', () => withPiece(async () => {
  seed(S, { readOnly: true })
  die()
  copyOf('a/logo/muerta', { text: 'perdida' })
  await loadLettering('a')
  await recoverLeft(lt().left[0])
  lt().undo()
  expect([lt().comp?.text, lt().dirty]).toEqual(['nasqa', false])
}))

test('opening a piece lets go of this window’s copy when the server already has it', () => withPiece(async () => {
  copyOf(`a/logo/${windowId}`)
  await openComposition('logo')
  await Bun.sleep(5)
  expect([lt().dirty, copies()]).toEqual([false, []])
}))

test('a copy that finishes after its piece was saved is dropped', () => withPiece(async () => {
  const put = disk.put
  disk.put = async (k, v) => { await Bun.sleep(20); await put(k, v) }
  type('mía')
  const writing = backUpPiece()
  await saveLettering()
  await writing
  await Bun.sleep(5)
  expect([lt().dirty, copies()]).toEqual([false, []])
}))

test('the piece on screen is not offered its own copy', () => withPiece(async () => {
  type('mía')
  await backUpPiece()
  await loadLettering('a')
  expect([copies().length, offers()]).toEqual([1, []])
}, refused))

test('a slow look for copies does not replace what a later one found', () => withPiece(async () => {
  die()
  copyOf('a/logo/muerta', { text: 'perdida' })
  await loadLettering('a')
  const get = api.lettering.get
  api.lettering.get = async (p, name) => { api.lettering.get = get; await Bun.sleep(40); return get(p, name) }
  const slow = loadLettering('a')
  await Bun.sleep(10)
  copyOf('a/otra/muerta', { text: 'después', rev: 0 })
  await loadLettering('a')
  await slow
  expect(offers().sort()).toEqual(['a/logo: perdida', 'a/otra: después'])
}))

test('with no server, a piece made while the copies are read stays on the table', () => withPiece(async () => {
  die()
  // newer than any copy of the piece about to be made
  copyOf('a/logo/muerta', { text: 'perdida' }, Date.now() + 60_000)
  const all = disk.all
  disk.all = async (from) => { await Bun.sleep(20); return all(from) }
  seed(S, { server: 'offline' })
  const loading = loadLettering('a')
  await createComposition('nueva', 'uno')
  await loading
  expect([lt().comp?.name, lt().comp?.text]).toEqual(['nueva', 'uno'])
}))

/** The window is put away. */
const hide = () => {
  Object.assign(document, { visibilityState: 'hidden' })
  document.dispatchEvent(new Event('visibilitychange'))
}

test('a window that is hidden sends the piece at once, and copies it', () => withPiece(async () => {
  const put = api.lettering.put
  let puts = 0
  api.lettering.put = async (p, c) => (puts++, put(p, c, ''))
  type('enviada')
  hide()
  // at once: the autosave of an earlier change cannot have sent it
  expect(lt().saving).toBe(true)
  await Bun.sleep(5)
  expect([puts, lt().dirty]).toEqual([1, false])
  api.lettering.put = refused.put
  type('copiada')
  hide()
  await Bun.sleep(5)
  expect(texts()).toEqual([`logo/${windowId}: copiada`])
}))

test('a window that is hidden ends the gesture on the typeface, copies it and saves it', () => withPiece(async () => {
  let puts = 0
  api.putProject = (async () => (puts++, { rev: 2 })) as never
  st().edit('lsb', (p) => withGlyphEdit(p, 'n', { lsb: 5 }), { transient: true })
  hide()
  const gesture = st().gestureStart
  await Bun.sleep(5)
  expect([gesture, puts, (held.get('local/a') as Project | undefined)?.glyphEdits.n?.lsb]).toEqual([null, 1, 5])
}))

test('a window is not offered the copy it has of its own typeface', async () => {
  held.set(`open/a/${windowId}`, { at: 1, project: withGlyphEdit(st().project, 'n', { lsb: 3 }) })
  await recover('a')
  expect([held.has(`open/a/${windowId}`), st().snapshots.length, st().toasts.length]).toEqual([true, 0, 0])
})

// ---------- what a second review found ----------

/** Lets what the fakes have started finish: all of them answer at once. */
const tick = () => new Promise<void>((done) => setTimeout(done))
/** And the saves it started. */
const settled = async () => {
  do await tick()
  while (lt().saving)
}
/** A request that waits to be let through; `asked` resolves when it arrives. */
const gate = () => {
  let open = () => {}, arrived = () => {}
  const shut = new Promise<void>((done) => { open = done }), asked = new Promise<void>((done) => { arrived = done })
  return { asked, open: () => open(), pass: () => (arrived(), shut) }
}
/** A server that holds these pieces and takes a save only on the revision it holds. */
const serverWith = (...pieces: Composition[]) => {
  const at = new Map(pieces.map((c) => [c.name, c]))
  Object.assign(api.lettering, {
    list: async () => [...at.values()].map((c) => ({ name: c.name, text: c.text, source: c.source, finish: 'mono', rev: c.rev ?? 0 })),
    get: async (_: string, name: string) => { if (!at.has(name)) throw new ApiError(404, null, 'gone'); return structuredClone(at.get(name)!) },
    put: async (_: string, c: Composition) => {
      const have = at.get(c.name)?.rev ?? 0
      if ((c.rev ?? 0) !== have) throw new ApiError(409, null, 'rev')
      at.set(c.name, { ...c, rev: have + 1 })
      return at.get(c.name)!
    },
  })
  return at
}
/** Another piece saved on the server, besides the open one. */
const alsoSaved = (name: string) => api.lettering.put('a', { ...piece, name, text: name, rev: 0 }, '')
const nothingOpen = () => seed(L, { projectId: null, comp: null, saved: null, list: [], past: [], future: [], gestureStart: null, serverRev: 0, dirty: false, conflict: null, error: null })
const toasted = (part: string) => st().toasts.filter((t) => t.text.includes(part)).map((t) => t.text)
const renamed = 'Ya había otra pieza llamada «logo»: la tuya ahora se llama «logo-2».'

test('with no server, the only copy, this window’s own, stays after it opens', () => withPiece(async () => {
  nothingOpen()
  copyOf(`a/logo/${windowId}`, { text: 'mía' })
  seed(S, { server: 'offline' })
  await loadLettering('a')
  expect([lt().comp?.text, texts()]).toEqual(['mía', [`logo/${windowId}: mía`]])
}))

test('with no server, the copy that opens stays when it cannot be kept anew', () => withPiece(async () => {
  die()
  copyOf('a/logo/muerta', { text: 'perdida' })
  full()
  seed(S, { server: 'offline' })
  await loadLettering('a')
  expect([lt().comp?.text, texts()]).toEqual(['perdida', ['logo/muerta: perdida']])
}))

test('read-only: asked for a new piece twice at once, one is made', () => withPiece(async () => {
  seed(S, { readOnly: true })
  await Promise.all([createComposition('nueva', 'uno'), createComposition('nueva', 'dos')])
  expect([lt().comp?.name, lt().comp?.text]).toEqual(['nueva', 'uno'])
}))

test('«Recuperar» overtaken after the piece was read keeps the copy and the offer', () => withPiece(async () => {
  await alsoSaved('otra')
  die()
  copyOf('a/logo/muerta', { text: 'perdida' })
  await loadLettering('a')
  const get = api.lettering.get, held = gate()
  // answered whatever its signal says: the reply was already on its way
  api.lettering.get = async (p, name) => { api.lettering.get = get; await held.pass(); return get(p, name) }
  const recovering = recoverLeft(lt().left[0]!)
  await held.asked
  await openComposition('otra')
  held.open()
  await recovering
  await tick()
  expect([lt().comp?.name, offers(), texts()]).toEqual(['otra', ['a/logo: perdida'], ['logo/muerta: perdida']])
}))

test('read-only: another typeface is not searched for copies before its list is in', () => withPiece(async () => {
  seed(S, { readOnly: true })
  copyOf('b/logo/muerta', { text: 'perdida' })
  const list = api.lettering.list, held = gate()
  api.lettering.list = async (p) => { await held.pass(); return list(p) }
  const loading = loadLettering('b')
  await held.asked
  await tick()
  expect(offers()).toEqual([])
  held.open()
  await loading
  expect(offers()).toEqual(['b/logo: perdida'])
}))

test('where pieces are saved, opening another one does not look for copies again', () => withPiece(async () => {
  await alsoSaved('otra')
  copyOf('a/suelta/muerta', { text: 'suelta', rev: 0 })
  await openComposition('otra')
  await tick()
  expect(offers()).toEqual([])
}))

test('with no server, an unsaved piece that could not be copied stays said, though something small can be kept', () => withPiece(async () => {
  const { put } = disk
  disk.put = async (k, v) => { if (k.startsWith('pieza/')) throw new Error('QuotaExceededError'); await put(k, v) }
  type('mía')
  await backUpPiece()
  seed(S, { server: 'offline' })
  await loadLettering('a')
  expect(lt().uncopied).toBe(true)
}, refused))

test('a copy of a piece the server no longer lists is saved as new', () => withPiece(async () => {
  const at = serverWith(piece)
  die()
  copyOf('a/borrada/muerta', { text: 'de antes', rev: 3 })
  await loadLettering('a')
  await recoverLeft(lt().left[0]!)
  await settled()
  expect([lt().conflict, lt().dirty, lt().serverRev, at.get('borrada')?.text]).toEqual([null, false, 1, 'de antes'])
}))

test('undo back to the saved piece and someone else saved meanwhile: theirs shows, and the steps to redo are there to be undone', () => withPiece(async () => {
  type('mía')
  type('mía 2')
  serverWith({ ...piece, text: 'suya', rev: 2 })
  lt().undo()
  lt().undo()
  await settled()
  expect([lt().comp?.text, lt().conflict, lt().dirty, lt().future]).toEqual(['suya', null, false, []])
  expect([lt().past.map((e) => e.comp.text), toasted('actualizó la pieza').length]).toEqual([['nasqa', 'mía', 'mía 2', 'nasqa'], 1])
  lt().undo()
  expect(lt().comp?.text).toBe('nasqa')
  lt().undo()
  expect(lt().comp?.text).toBe('mía 2')
  lt().undo()
  expect(lt().comp?.text).toBe('mía')
}))

test('all saved and one step undone, a save by someone else asks nothing and the piece can be left', () => withPiece(async () => {
  const at = serverWith(piece)
  type('mía')
  await saveLettering()
  lt().undo()
  await saveLettering()
  at.set('logo', { ...piece, text: 'suya', rev: 4 })
  onLetteringEvent('lettering:updated', { projectId: 'a', name: 'logo', rev: 4, author: 'x' })
  await settled()
  expect([lt().comp?.text, lt().conflict, lt().dirty, await leavePiece(), toasted('sin guardar')]).toEqual(['suya', null, false, true, []])
}))

test('«Descartar» with no server offers the next copy of the piece, and none made with no typeface', () => withPiece(async () => {
  die()
  copyOf('a/logo/m1', { text: 'mucho trabajo' }, 1)
  copyOf('a/logo/m2', { text: 'poco' }, 2)
  copyOf('local/logo/m', { text: 'suelta', rev: 0 }, 3)
  await loadLettering('a')
  seed(S, { server: 'offline' })
  await loadLettering('a')
  expect(offers()).toEqual(['a/logo: poco'])
  await discardLeft(lt().left[0]!)
  expect([offers(), texts().sort()]).toEqual([['a/logo: mucho trabajo'], ['logo/m1: mucho trabajo', 'logo/m: suelta']])
}))

test('a new piece refused because the server has another of that name takes a free one, and says so once', () => withPiece(async () => {
  const at = serverWith({ ...piece, text: 'la de antes', rev: 51 })
  nothingOpen()
  // «+ Nueva…» with the server away: the list is unknown
  seed(S, { server: 'offline' })
  await loadLettering('a')
  await createComposition('logo', 'nueva')
  type('nueva, con más')
  await backUpPiece()
  seed(S, { server: 'online' })
  await loadLettering('a')
  await settled()
  expect([lt().comp?.name, lt().comp?.text, lt().conflict, lt().dirty, lt().serverRev]).toEqual(['logo-2', 'nueva, con más', null, false, 1])
  expect([at.get('logo')?.rev, at.get('logo')?.text, at.get('logo-2')?.text]).toEqual([51, 'la de antes', 'nueva, con más'])
  expect([toasted('logo-2'), copies()]).toEqual([[renamed], []])
  // the steps to undo are of the same piece, under its new name
  lt().undo()
  expect([lt().comp?.name, lt().comp?.text]).toEqual(['logo-2', 'nueva'])
  await saveLettering()
  expect([at.get('logo')?.rev, at.get('logo-2')?.text]).toEqual([51, 'nueva'])
}))

/** The field of the open piece, typed in as a person does. */
const inBar = (run: (field: ReturnType<typeof fieldOf>, box: () => Fake) => Promise<void>) => (seed(S, { mode: 'lettering' }), onScreen(createElement(Lettering), async (screen) => {
  const box = () => screen.all('INPUT').find((n) => n.attributes['aria-label'] === 'Texto')!
  await run(fieldOf(box), box)
}))

test('a visit to the text that changes nothing leaves no trace: no step, no save, and no copy to bring it back', () => withPiece(async () => {
  const puts: string[] = [], put = api.lettering.put
  api.lettering.put = (async (id: string, c: Composition, ...rest: [string]) => (puts.push(c.text), put(id, c, ...rest))) as typeof put
  await inBar(async (field) => {
    await field.backspace(4)
    // long enough for the copy that is made while a word is typed
    await act(() => Bun.sleep(500))
    expect([lt().comp?.text, copies().length]).toEqual(['n', 1])
    await field.backspace()
    await field.blur()
    await act(() => Bun.sleep(5))
    expect([field.shown, copies()]).toEqual(['nasqa', []])
    await field.type('x')
    await act(() => Bun.sleep(500))
    await field.key('Escape')
    await field.blur()
    await act(() => Bun.sleep(500))
    expect([field.shown, lt().past, lt().dirty, lt().copied, copies(), puts]).toEqual(['nasqa', [], false, null, [], []])
  })
  // opened again, it is the saved one, and nothing is on offer
  await openComposition('logo')
  expect([lt().comp?.text, lt().past, lt().left]).toEqual(['nasqa', [], []])
  // with other work not saved yet, the copy of that work stays
  api.lettering.put = fails.put as never
  type('trabajo')
  await backUpPiece()
  await inBar(async (field) => {
    await field.backspace(3)
    await act(() => Bun.sleep(500))
    await field.key('Escape')
    await field.blur()
    await act(() => Bun.sleep(5))
    expect(copies().length).toBe(1)
    await act(() => Bun.sleep(500))
  })
  expect([lt().comp?.text, [...held.values()].map((c) => (c as { comp?: Composition }).comp?.text).filter(Boolean)]).toEqual(['trabajo', ['trabajo']])
}))

test('a piece that takes another name while its text is typed keeps the field, and what is typed in it', () => withPiece(async () => {
  const at = serverWith({ ...piece, text: 'la de antes', rev: 51 })
  const putNow = api.lettering.put
  let go = () => {}
  api.lettering.put = (async (...a: Parameters<typeof putNow>) => (await new Promise<void>((r) => (go = r)), putNow(...a))) as typeof putNow
  await createComposition('logo', 'nueva')
  await inBar(async (field, box) => {
    const first = box()
    await field.type('s')
    api.lettering.put = putNow
    await act(async () => (go(), await settled()))
    expect([lt().comp?.name, box() === first, field.shown]).toEqual(['logo-2', true, 'nuevas'])
    await field.type('!')
    await field.blur()
    await act(settled)
    expect([lt().comp?.text, at.get('logo')?.text]).toEqual(['nuevas!', 'la de antes'])
    // the one that has the old name is another piece
    await act(async () => { await saveLettering(); await openComposition('logo') })
    expect([box() === first, field.shown]).toEqual([false, 'la de antes'])
  })
}))

test('«+ Nueva…» with a name already in use makes a second piece, not a question about the first', () => withPiece(async () => {
  const at = serverWith(piece)
  await createComposition('logo', 'otra cosa')
  await settled()
  expect([lt().comp?.name, lt().conflict, lt().dirty, at.get('logo')?.text, at.get('logo-2')?.text, toasted('logo-2')]).toEqual(['logo-2', null, false, 'nasqa', 'otra cosa', [renamed]])
}))

for (const later of ['edited', 'as it was', 'edited, and another took the name'] as const)
  test(`a piece whose first save went in and was never answered, ${later}: ${later.endsWith('name') ? 'it takes a name of its own' : 'its next save goes on from that one'}`, () => withPiece(async () => {
    const at = serverWith({ ...piece }), { put } = api.lettering
    await loadLettering('a')
    // the lab writes it, and goes before it answers
    api.lettering.put = async (...all) => { if (!later.endsWith('name')) await put(...all); throw new TypeError('Failed to fetch') }
    await createComposition('nueva', 'uno')
    await settled()
    expect([lt().comp?.name, lt().serverRev, lt().dirty]).toEqual(['nueva', 0, true])
    if (later !== 'as it was') type('dos')
    if (later.endsWith('name')) at.set('nueva', { ...piece, name: 'nueva', text: 'de otra', rev: 1 })
    api.lettering.put = put
    await saveLettering()
    await settled()
    const pieces = [...at.values()].map((c) => `${c.name}: ${c.text}, rev ${c.rev}`)
    expect([lt().comp?.name, lt().dirty, lt().conflict, pieces.slice(1), toasted('Ya había otra')]).toEqual(
      later === 'edited' ? ['nueva', false, null, ['nueva: dos, rev 2'], []]
        : later === 'as it was' ? ['nueva', false, null, ['nueva: uno, rev 1'], []]
          : ['nueva-2', false, null, ['nueva: de otra, rev 1', 'nueva-2: dos, rev 1'], ['Ya había otra pieza llamada «nueva»: la tuya ahora se llama «nueva-2».']])
  }))

test('a later save that went in and was never answered is not somebody else’s: the next one goes on from it, and what another saved since is asked about', () => withPiece(async () => {
  const at = serverWith({ ...piece }), { put } = api.lettering
  await loadLettering('a')
  api.lettering.put = async (...all) => { await put(...all); throw new TypeError('Failed to fetch') }
  type('uno')
  await saveLettering()
  type('dos')
  api.lettering.put = put
  await saveLettering()
  await settled()
  expect([at.get('logo')?.text, at.get('logo')?.rev, lt().dirty, lt().conflict]).toEqual(['dos', 3, false, null])
  api.lettering.put = async (...all) => { await put(...all); throw new TypeError('Failed to fetch') }
  type('tres')
  await saveLettering()
  at.set('logo', { ...piece, text: 'de otra', rev: 5 })
  type('cuatro')
  api.lettering.put = put
  await saveLettering()
  await settled()
  expect([at.get('logo')?.text, lt().comp?.text, lt().conflict?.text]).toEqual(['de otra', 'cuatro', 'de otra'])
}))

test('work that was never answered for and is undone here is not taken for ours when another saves the same', () => withPiece(async () => {
  const at = serverWith({ ...piece }), { put } = api.lettering
  await loadLettering('a')
  api.lettering.put = async () => { throw new TypeError('Failed to fetch') }
  type('igual')
  await saveLettering()
  lt().undo()
  api.lettering.put = put
  at.set('logo', { ...piece, text: 'igual', rev: lt().serverRev + 1 })
  type('dos')
  await saveLettering()
  await settled()
  expect([at.get('logo')?.text, lt().comp?.text, lt().conflict?.text]).toEqual(['igual', 'dos', 'igual'])
}))

test('what is remembered of saves never answered has a limit', () => withPiece(async () => {
  serverWith({ ...piece })
  await loadLettering('a')
  api.lettering.put = async () => { throw new TypeError('Failed to fetch') }
  for (let i = 0; i < 300; i++) { type(`t${i}`); await saveLettering() }
  expect(lt().unanswered.length).toBeLessThanOrEqual(201)
  expect(lt().unanswered.at(-1)?.text).toBe('t299')
}))

test('a new piece is not renamed on an old list: with none to be had it stays unsaved, and nothing is asked', () => withPiece(async () => {
  const at = serverWith(piece), { max } = SAVE_RETRY
  SAVE_RETRY.max = 0
  api.lettering.list = async () => { throw new ApiError(500, null, 'boom') }
  try {
    await createComposition('logo', 'otra cosa')
    await settled()
  } finally {
    SAVE_RETRY.max = max
  }
  expect([lt().comp?.name, lt().conflict, lt().dirty, lt().error?.includes('el servidor falló (500)'), at.get('logo')?.text]).toEqual(['logo', null, true, true, 'nasqa'])
}))

test('a copy of a piece never saved does not go over a saved one of its name, nor take that one’s copies', () => withPiece(async () => {
  const at = serverWith(piece)
  die()
  copyOf('a/logo/vieja', { text: 'trabajo en la guardada' }, 1)
  copyOf('a/logo/muerta', { text: 'suelta', rev: 0 }, 2)
  await loadLettering('a')
  await recoverLeft(lt().left[0]!)
  await settled()
  expect([lt().comp?.name, lt().comp?.text, lt().conflict, lt().dirty, at.get('logo')?.text, at.get('logo-2')?.text]).toEqual(['logo-2', 'suelta', null, false, 'nasqa', 'suelta'])
  expect([toasted('logo-2'), offers(), texts()]).toEqual([[renamed], ['a/logo: trabajo en la guardada'], ['logo/vieja: trabajo en la guardada']])
}))

test('reconnecting with no typeface and a piece this browser cannot keep: it stays, and says so', () => withPiece(async () => {
  const { put } = disk
  full()
  nothingOpen()
  seed(S, { server: 'offline', ...begin(newProject('local', 'Lab Sans')), dirty: false })
  await loadLettering('local')
  await createComposition('logo', 'pieza nueva')
  seed(S, { toasts: [] })
  await reconnect()
  expect([st().project.id, lt().comp?.text, lt().dirty, said()]).toEqual(['local', 'pieza nueva', true, 'No se cambió de tipografía: la pieza «logo» solo está en esta ventana. [Descargar copia]'])
  // room again: «Reintentar» goes on, with the piece copied
  disk.put = put
  await reconnect()
  expect([st().project.id, texts()]).toEqual(['a', [`logo/${windowId}: pieza nueva`]])
}))

test('«Recuperar» while the list loads after an outage keeps the revision: no conflict', () => withPiece(async () => {
  const at = serverWith(piece)
  die()
  copyOf('a/logo/muerta', { text: 'perdida' })
  await loadLettering('a')
  seed(S, { server: 'offline' })
  await loadLettering('a')
  const list = api.lettering.list, held = gate()
  api.lettering.list = async (p) => { await held.pass(); return list(p) }
  seed(S, { server: 'online' })
  const loading = loadLettering('a')
  await held.asked
  await recoverLeft(lt().left[0]!)
  held.open()
  await loading
  await settled()
  expect([lt().comp?.name, lt().conflict, lt().dirty, lt().serverRev, at.get('logo')?.text]).toEqual(['logo', null, false, 2, 'perdida'])
}))

test('with no server, a piece that opens from its copy is no longer offered', () => withPiece(async () => {
  die()
  copyOf('a/logo/muerta', { text: 'perdida' })
  await loadLettering('a')
  seed(L, { comp: null })
  seed(S, { server: 'offline' })
  await loadLettering('a')
  expect([lt().comp?.text, offers()]).toEqual(['perdida', []])
}))

test('read-only with nothing to be kept: an answered offer does not come back', () => withPiece(async () => {
  seed(S, { readOnly: true })
  die()
  copyOf('a/suelta/muerta', { text: 'suelta', rev: 0 })
  await loadLettering('a')
  full()
  await recoverLeft(lt().left[0]!)
  await tick()
  expect([lt().comp?.name, offers()]).toEqual(['suelta', []])
}))

test('a look for copies that was replaced asks for nothing more', () => withPiece(async () => {
  const names = ['p0', 'p1', 'p2']
  for (const name of names) await alsoSaved(name)
  await loadLettering('a')
  for (const name of names) copyOf(`a/${name}/muerta`, { text: 'perdida' })
  const get = api.lettering.get, held = gate()
  let asked = 0
  api.lettering.get = async (p, name) => { asked++; await held.pass(); return get(p, name) }
  const first = loadLettering('a')
  await tick()
  const second = loadLettering('a')
  await tick()
  held.open()
  await Promise.all([first, second])
  // one request of the first, and the three of the second
  expect(asked).toBe(4)
}))

test('with no server, undoing back to the saved piece asks nothing of it', () => withPiece(async () => {
  type('mía')
  seed(S, { server: 'offline' })
  let asked = 0
  const count = async () => (asked++, [])
  Object.assign(api.lettering, { list: count, proposals: count, get: count })
  lt().undo()
  await tick()
  expect(asked).toBe(0)
}))

// ---------- what a third review found ----------

test('a second click does not answer the offer that takes the place of the one answered', () => withPiece(async () => {
  die()
  copyOf('a/logo/m1', { text: 'mucho trabajo' }, 1)
  copyOf('a/logo/m2', { text: 'poco' }, 2)
  await loadLettering('a')
  await discardLeft(lt().left[0]!)
  await discardLeft(lt().left[0]!)
  await recoverLeft(lt().left[0]!)
  expect([lt().comp?.text, offers(), texts()]).toEqual(['nasqa', ['a/logo: mucho trabajo'], ['logo/m1: mucho trabajo']])
  rested()
  await discardLeft(lt().left[0]!)
  expect([offers(), copies()]).toEqual([[], []])
}))

test('nor does one right after the next offer shows, however long the look for it took', () => withPiece(async () => {
  die()
  copyOf('a/logo/m1', { text: 'mucho trabajo' }, 1)
  copyOf('a/logo/m2', { text: 'poco' }, 2)
  await loadLettering('a')
  const get = api.lettering.get, held = gate()
  api.lettering.get = async (p, name) => { await held.pass(); return get(p, name) }
  const discarding = discardLeft(lt().left[0]!)
  await held.asked
  // more than a second goes by before the next one is on screen
  rested()
  held.open()
  await discarding
  await discardLeft(lt().left[0]!)
  expect([offers(), texts()]).toEqual([['a/logo: mucho trabajo'], ['logo/m1: mucho trabajo']])
}))

test('a second click after «Recuperar» answers nothing either, however long recovering took', () => withPiece(async () => {
  await alsoSaved('otra')
  api.lettering.put = refused.put
  die()
  copyOf('a/logo/muerta', { text: 'perdida' }, 2)
  copyOf('a/otra/muerta', { name: 'otra', text: 'de otra' }, 1)
  await loadLettering('a')
  const get = api.lettering.get, held = gate()
  api.lettering.get = async (p, name) => { api.lettering.get = get; await held.pass(); return get(p, name) }
  const recovering = recoverLeft(lt().left[0]!)
  await held.asked
  rested()
  held.open()
  await recovering
  await discardLeft(lt().left[0]!)
  expect([lt().comp?.text, offers(), texts()]).toEqual(['perdida', ['a/otra: de otra'], [`logo/${windowId}: perdida`, 'otra/muerta: de otra']])
}))

test('after an outage with a list that fails, a recovered piece is not taken for a new one', () => withPiece(async () => {
  const at = serverWith(piece)
  die()
  copyOf('a/logo/muerta', { text: 'perdida' })
  await loadLettering('a')
  seed(S, { server: 'offline' })
  await loadLettering('a')
  const { list } = api.lettering
  api.lettering.list = async () => { api.lettering.list = list; throw new ApiError(500, null, 'boom') }
  seed(S, { server: 'online' })
  await loadLettering('a')
  await recoverLeft(lt().left[0]!)
  await settled()
  expect([lt().comp?.name, lt().comp?.text, lt().conflict?.text, [...at.keys()], toasted('logo-2')]).toEqual(['logo', 'perdida', 'nasqa', ['logo'], []])
}))

test('renaming is not repeated for ever: after as many tries as a save gets, it is a failed save', () => withPiece(async () => {
  let puts = 0
  serverWith(piece)
  const { put } = api.lettering
  // whatever the name, the server says it has another piece under it (it gives in at last, so that this ends)
  api.lettering.put = async (p, c) => { if (++puts > 12) return put(p, c, ''); throw new ApiError(409, null, 'rev') }
  api.lettering.get = async (_, name) => ({ ...piece, name, text: 'de otro' })
  await createComposition('logo', 'nueva')
  await settled()
  expect([puts, lt().conflict, lt().dirty, lt().saving, lt().error?.includes('el servidor lo rechazó (409)')]).toEqual([SAVE_RETRY.max + 1, null, true, false, true])
}))

// ---------- what the rename and the answers never do ----------

test('the hold also follows a «Recuperar» that could not be kept', () => withPiece(async () => {
  await alsoSaved('otra')
  api.lettering.put = refused.put
  die()
  copyOf('a/logo/muerta', { text: 'perdida' }, 2)
  copyOf('a/otra/muerta', { name: 'otra', text: 'de otra' }, 1)
  await loadLettering('a')
  const get = api.lettering.get, held = gate()
  api.lettering.get = async (p, name) => { api.lettering.get = get; await held.pass(); return get(p, name) }
  full()
  const recovering = recoverLeft(lt().left[0]!)
  await held.asked
  // more than a second goes by before the offer leaves and the next one shows
  rested()
  held.open()
  await recovering
  await discardLeft(lt().left[0]!)
  expect([lt().comp?.text, offers(), texts()]).toEqual(['perdida', ['a/otra: de otra'], ['logo/muerta: perdida', 'otra/muerta: de otra']])
}))

/** The server answers the first save when told to. */
const slowSave = () => {
  const { put } = api.lettering, held = gate()
  api.lettering.put = async (p, c) => { api.lettering.put = put; await held.pass(); return put(p, c, '') }
  return held
}
/** The disk takes no more pieces. */
const noRoomForPieces = () => {
  const { put } = disk
  disk.put = async (k, v) => { if (k.startsWith('pieza/')) throw new Error('QuotaExceededError'); await put(k, v) }
}

test('the piece on the table changed while a free name was asked for: nothing is renamed or said', () => withPiece(async () => {
  const at = serverWith(piece, { ...piece, name: 'otra', text: 'otra' })
  const { list } = api.lettering, held = gate(), sent: string[] = []
  const { put } = api.lettering
  api.lettering.put = async (p, c) => (sent.push(c.name), put(p, c, ''))
  api.lettering.list = async (p) => { api.lettering.list = list; await held.pass(); return list(p) }
  await createComposition('logo', 'nueva')
  await held.asked
  await openComposition('otra')
  held.open()
  await settled()
  expect([lt().comp?.name, lt().saving, sent, toasted('logo-2'), at.has('logo-2')]).toEqual(['otra', false, ['logo'], [], false])
}))

test('a list that lacks the name refused does not give it back', () => withPiece(async () => {
  const at = serverWith(piece), { put } = api.lettering
  let puts = 0
  // (a save sent over and over to the same name is stopped, so that this ends)
  api.lettering.put = async (p, c) => { if (++puts > 8) throw new ApiError(400, null, 'no'); return put(p, c, '') }
  api.lettering.list = async () => []
  await createComposition('logo', 'nueva')
  await settled()
  expect([lt().comp?.name, at.get('logo')?.text, at.get('logo-2')?.text, toasted('logo-2')]).toEqual(['logo-2', 'nasqa', 'nueva', [renamed]])
}))

test('a rename reaches the steps to redo and a gesture in course', () => withPiece(async () => {
  serverWith(piece)
  const held = slowSave()
  await createComposition('logo', 'uno')
  await held.asked
  type('dos')
  lt().undo()
  lt().edit('Texto', (c) => ({ ...c, text: 'a medias' }), { transient: true })
  held.open()
  await settled()
  expect([lt().comp?.name, lt().gestureStart?.name, lt().future.map((e) => e.comp.name)]).toEqual(['logo-2', 'logo-2', ['logo-2']])
}))

test('renamed with no room for a new copy, the old one goes only once the piece is saved', () => withPiece(async () => {
  serverWith(piece)
  const held = slowSave()
  await createComposition('logo', 'nueva')
  await held.asked
  await backUpPiece()
  noRoomForPieces()
  held.open()
  await settled()
  expect([lt().comp?.name, lt().dirty, copies()]).toEqual(['logo-2', false, []])
}))

test('renamed with no room for a new copy and not saved, the old copy stays', () => withPiece(async () => {
  serverWith(piece)
  const held = slowSave()
  await createComposition('logo', 'nueva')
  await held.asked
  await backUpPiece()
  noRoomForPieces()
  const { put } = api.lettering
  api.lettering.put = async (p, c) => { if (c.name !== 'logo') throw new ApiError(400, null, 'no'); return put(p, c, '') }
  held.open()
  await settled()
  expect([lt().comp?.name, lt().dirty, texts()]).toEqual(['logo-2', true, [`logo/${windowId}: nueva`]])
}))

/** A piece saved on the server with no revision in it, as one written by hand. */
const unnumbered: Composition = { ...piece, rev: undefined }

test('a saved piece with no revision is not taken for a new one', () => withPiece(async () => {
  const at = serverWith(unnumbered)
  nothingOpen()
  await loadLettering('a')
  type('mía')
  at.set('logo', { ...piece, text: 'suya', rev: 1 })
  await saveLettering()
  expect([lt().comp?.name, lt().conflict?.text, [...at.keys()]]).toEqual(['logo', 'suya', ['logo']])
}))

test('a piece held on a revision of the server is not taken for a new one', () => withPiece(async () => {
  const at = serverWith({ ...piece, text: 'suya', rev: 5 })
  seed(L, { comp: unnumbered, saved: null, serverRev: 3, serverMark: undefined, dirty: true })
  await saveLettering()
  expect([lt().comp?.name, lt().conflict?.text, [...at.keys()]]).toEqual(['logo', 'suya', ['logo']])
}))

test('a copy of rev 0 goes over its saved piece when that one has no revision either', () => withPiece(async () => {
  serverWith(unnumbered)
  die()
  copyOf('a/logo/muerta', { text: 'perdida', rev: 0 })
  nothingOpen()
  await loadLettering('a')
  await recoverLeft(lt().left[0]!)
  await settled()
  expect([lt().comp?.name, lt().comp?.text, toasted('logo-2')]).toEqual(['logo', 'perdida', []])
}))

test('«Descartar» spares what the same window kept after the copy that was offered', () => withPiece(async () => {
  die()
  copyOf('a/logo/m1', { text: 'ofrecida' }, 1)
  await loadLettering('a')
  const offer = lt().left[0]!
  copyOf('a/logo/m1', { text: 'posterior' }, 2)
  await discardLeft(offer)
  expect([offers(), texts()]).toEqual([['a/logo: posterior'], ['logo/m1: posterior']])
}))

test('reconnecting goes on when the piece this browser cannot keep is of a typeface', () => withPiece(async () => {
  type('mía')
  noRoomForPieces()
  seed(S, { server: 'offline', toasts: [] })
  await reconnect()
  expect([st().server, toasted('No se cambió')]).toEqual(['online', []])
}, refused))

const urlAt = (hash: string) => void Object.assign(globalThis.location, { hash })
const withAddress = async (run: () => Promise<void>) => {
  const was = globalThis.history.replaceState
  globalThis.history.replaceState = ((_: unknown, __: string, url: string) => urlAt(String(url))) as never
  try { await run() } finally { await Bun.sleep(300); globalThis.history.replaceState = was; urlAt('') }
}
test('two addresses in a row: the last one asked for is the one that opens', () => withAddress(async () => {
  lab({ c: { ...newProject('c', 'Gama'), rev: 1 } })
  const get = api.getProject
  api.getProject = async (id) => { if (id === 'b') await Bun.sleep(40); return get(id) }
  urlAt('#/p=b')
  const first = followUrl()
  urlAt('#/p=c')
  await Promise.all([first, followUrl()])
  expect(st().project.id).toBe('c')
}))
test('a typeface opened by the address takes the button of an earlier agent’s save', () => withAddress(async () => {
  const all = lab()
  // the lab's history holds what is here: the agent's save was made on it
  const here = st().project
  api.revision = async () => here
  all.a = { ...here, rev: 2, meta: { ...here.meta, designer: 'agente' } }
  await catchUp()
  const back = st().toasts.find((t) => t.text.includes('actualizó'))!.action!
  expect(back.can!()).toBe(true)
  urlAt('#/p=b')
  await followUrl()
  expect([st().project.id, st().past.length, back.can!(), back.run(), st().project.id]).toEqual(['b', 0, false, false, 'b'])
}))
test('an address never takes a piece with unsaved changes away', () => withAddress(() => withPiece(async () => {
  type('sin guardar')
  urlAt('#/p=b&m=lettering')
  await followUrl()
  expect([st().project.id, lt().comp?.text, lt().dirty]).toEqual(['a', 'sin guardar', true])
}, refused)), 8000)

test('a refused save leaves the window on the number of what is saved', async () => {
  slip('n', 9000)
  refuse()
  await saveNow()
  expect([st().dirty, st().serverRev]).toEqual([true, st().saved.rev!])
})

test('the offer says where the work is: in this browser, or only in this window until the browser takes it', () => withPiece(async (leave) => {
  const { put } = disk
  const IN_BROWSER = 'Hay una copia en este navegador.', IN_MEMORY = 'Este navegador no pudo guardar una copia: si cierras o recargas la página, se pierden.'
  const flag = (screen: { all: (tag: string) => Fake[] }) => screen.all('DIV').filter((n) => n.attributes.class === 'proposal-flag' && n.textContent.includes('no llegaron a guardarse')).map((n) => n.textContent.replace(/\(.*?\)/, '()'))
  const offer = (where: string) => [`«logo» tiene cambios que no llegaron a guardarse (). ${where}DescartarRecuperar`]
  full()
  type('solo aquí')
  seed(S, { server: 'offline', mode: 'lettering' })
  await loadLettering('b')
  await Bun.sleep(5)
  seed(S, { server: 'online' })
  await loadLettering('a')
  await onScreen(createElement(Lettering), async (screen) => {
    expect([offers(), flag(screen)]).toEqual([['a/logo: solo aquí'], offer(IN_MEMORY)])
    disk.put = put
    // the same offer, not looked for again
    const { left } = lt()
    await act(async () => { leave(); await Bun.sleep(5) })
    expect([lt().left === left, copies().length, flag(screen)]).toEqual([true, 1, offer(IN_BROWSER)])
  })
}))

test('the offer of what a window that is gone left says that the browser has it', () => withPiece(async () => {
  die()
  held.set('pieza/a/logo/muerta', { at: 1, comp: { ...piece, text: 'perdida' } })
  await loadLettering('a')
  seed(S, { mode: 'lettering' })
  await onScreen(createElement(Lettering), async (screen) => {
    const said = screen.all('SPAN').map((n) => n.textContent).filter((t) => t.includes('no llegaron a guardarse'))
    expect([said.length, said[0]?.endsWith('). Hay una copia en este navegador.')]).toEqual([1, true])
  })
}))

/** `a` has the piece and `b` none, in a lab that sends marks. `late`: how long this browser takes with each thing asked of it, one after another. */
const twoTypefaces = (run: (now: () => Composition | null, leave: () => boolean, sent: string[]) => Promise<void>, late = 0) => {
  let now: Composition | null = null
  const sent: string[] = [], kept = (c: Composition) => (now = c, marked(structuredClone(c), `mark ${c.rev} ${c.text}`))
  return withPiece(async (leave) => {
    let last: Promise<unknown> = Promise.resolve()
    const { get, put, drop, all, move } = disk, inTurn = <A extends unknown[], R>(f: (...a: A) => Promise<R>) => (...a: A) => { const done = last.then(() => Bun.sleep(late)).then(() => f(...a)); last = done.catch(() => {}); return done }
    if (late) Object.assign(disk, { get: inTurn(get), put: inTurn(put), drop: inTurn(drop), all: inTurn(all), move: inTurn(move) })
    await run(() => now, leave, sent)
  }, {
    list: async (id) => (id === 'a' ? [{ name: 'logo', text: '', source: piece.source, finish: 'mono', rev: (now ?? piece).rev ?? 0 }] : []) as never,
    get: async (id) => { if (id !== 'a') throw new ApiError(404, null, 'gone'); return kept(now ?? piece) },
    put: async (_, c) => { if (c.rev !== (now ?? piece).rev) throw new ApiError(409, null, 'rev'); sent.push(c.text); return kept({ ...c, rev: c.rev! + 1 }) },
  })
}
for (const ms of [0, 200, 600]) for (const late of [0, 60])
  test(`an edit made ${ms} ms before another typeface opens is back on return, and saved, with nothing to answer, in a browser that is ${late ? 'slow' : 'quick'}`, () => twoTypefaces(async (now, leave, sent) => {
    type('última')
    await Bun.sleep(ms)
    await loadLettering('b')
    await loadLettering('a')
    expect([lt().comp?.text, offers(), lt().conflict]).toEqual(['última', [], null])
    await Bun.sleep(late * 8 + 5)
    expect([now()?.text, sent, lt().dirty, offers(), copies(), heldPieces().length, leave()]).toEqual(['última', ['última'], false, [], [], 0, false])
  }, late))

test('leaving again and again a piece the lab does not take keeps one copy of it, the last', () => twoTypefaces(async (_, leave) => {
  api.lettering.put = async () => { throw new ApiError(400, null, 'no') }
  for (let i = 1; i <= 12; i++) {
    type(`v${i}`)
    if (i % 3 === 0) await backUpPiece()
    if (i % 4 === 0) type(`v${i}`)
    await loadLettering('b')
    await Bun.sleep(1)
    expect([texts().length + heldPieces().length, leave()]).toEqual([1, false])
    await loadLettering('a')
    expect([lt().comp?.text, offers()]).toEqual([`v${i}`, []])
    await Bun.sleep(1)
    expect(texts().length + heldPieces().length).toBe(1)
  }
}))

test('what is typed over a save on its way comes back on what that save left', () => twoTypefaces(async (now) => {
  const { put } = api.lettering, { promise, resolve } = Promise.withResolvers<void>()
  api.lettering.put = async (...all) => { await promise; return put(...all) }
  type('uno')
  const saving = saveLettering()
  type('dos')
  await loadLettering('b')
  resolve()
  await saving
  await loadLettering('a')
  expect([lt().comp?.text, lt().conflict, offers()]).toEqual(['dos', null, []])
  await Bun.sleep(5)
  expect([now()?.text, copies(), offers()]).toEqual(['dos', [], []])
}))

test('a save on its way says nothing of what is left in another typeface, though both pieces have one name', () => twoTypefaces(async (now) => {
  const { get, put } = api.lettering, { promise, resolve } = Promise.withResolvers<void>()
  let other = { ...piece, text: 'de b', rev: 7 }
  const inB = () => marked(structuredClone(other), `b ${other.rev}`)
  api.lettering.get = async (id, ...rest) => (id === 'b' ? inB() : get(id, ...rest))
  api.lettering.put = async (id, c, ...rest) => { if (id === 'b') return other = { ...c, rev: c.rev! + 1 } as typeof other, inB(); await promise; return put(id, c, ...rest) }
  type('de a')
  const saving = saveLettering()
  await loadLettering('b')
  await openComposition('logo')
  type('mía en b')
  await loadLettering('c')
  resolve()
  await saving
  await loadLettering('b')
  await openComposition('logo')
  expect([lt().comp?.text, lt().conflict, offers()]).toEqual(['mía en b', null, []])
  await saveLettering()
  expect([lt().comp?.text, lt().conflict, offers(), other.text, other.rev, now()?.text]).toEqual(['mía en b', null, [], 'mía en b', 8, 'de a'])
}))

test('what this window left on another version than the lab has now is offered, and nothing of it is sent', () => twoTypefaces(async (now, _, sent) => {
  const { get } = api.lettering
  type('mía')
  await loadLettering('b')
  await Bun.sleep(5)
  api.lettering.get = async () => marked({ ...piece, text: 'suya', rev: 2 }, 'theirs')
  await loadLettering('a')
  await Bun.sleep(5)
  expect([lt().comp?.text, lt().dirty, offers(), sent]).toEqual(['suya', false, ['a/logo: mía'], []])
  // the same number in a typeface made again is another version too
  api.lettering.get = async () => marked({ ...piece, text: 'otra', rev: 1 }, 'remade')
  await loadLettering('b')
  await loadLettering('a')
  await Bun.sleep(5)
  expect([lt().comp?.text, lt().dirty, offers(), sent, now()]).toEqual(['otra', false, ['a/logo: mía'], [], piece])
  api.lettering.get = get
}))

for (const [browser, readOnly] of [['', false], [', read-only', true]] as const)
  test(`a piece is created though this browser never answers${browser}, and work it had of that name goes to a place of its own first`, () => twoTypefaces(async () => {
    held.set(`pieza/a/otra/${windowId}`, { at: 1, comp: { ...piece, name: 'otra', text: 'primera', rev: 0 } })
    const { move, put, all, get } = disk, { promise, resolve } = Promise.withResolvers<void>(), stuck = <A extends unknown[], R>(f: (...a: A) => Promise<R>) => (...a: A) => promise.then(() => f(...a))
    Object.assign(disk, { move: stuck(move), put: stuck(put), all: stuck(all), get: stuck(get) })
    api.lettering.put = async () => { throw new ApiError(400, null, 'no') }
    seed(S, { readOnly })
    void createComposition('otra', 'segunda')
    await Bun.sleep(readOnly ? 1100 : 5)
    expect([lt().comp?.name, lt().comp?.text]).toEqual(['otra', 'segunda'])
    void backUpPiece()
    resolve()
    await Bun.sleep(5)
    expect(texts().map((t) => t.split(': ')[1]).sort()).toEqual(['primera', 'segunda'])
    Object.assign(disk, { move, put, all, get })
  }))

/** A lab that sends marks: each document it gives says which one it is. */
const [A, B, C] = ['a', 'b', 'c'].map((x) => x.repeat(32))
test('after a save of a piece in a lab that sends marks, what it holds can be seeded, also under a band', () => withPiece(async () => {
  type('mía')
  await saveLettering()
  expect([lt().dirty, lt().serverRev, lt().saved?.rev, lt().serverMark, markOf(lt().saved)]).toEqual([false, 2, 2, B, null])
  expect(() => seed(L, { dirty: false })).not.toThrow()
  type('más')
  api.lettering.put = async () => { throw new ApiError(409, null, 'another') }
  api.lettering.get = async () => marked({ ...piece, text: 'suya', rev: 3 }, C)
  await saveLettering()
  expect([lt().conflict?.text, lt().serverRev, lt().saved?.text]).toEqual(['suya', 2, 'mía'])
  expect(() => seed(L, { dirty: true })).not.toThrow()
}, { put: async (_, c) => marked({ ...c, rev: c.rev! + 1 }, B) }))

test('a band that offers the document on the table, read again, can be seeded', () => withPiece(async () => {
  die()
  held.set('pieza/a/logo/muerta', { at: 1, comp: { ...piece, text: 'perdida' }, mark: C })
  await loadLettering('a')
  await recoverLeft(lt().left[0])
  const { saved, conflict } = lt()
  expect([saved === conflict, saved?.text, conflict?.text, saved?.rev, conflict?.rev]).toEqual([false, 'nasqa', 'nasqa', 1, 1])
  expect(() => seed(L, { dirty: true })).not.toThrow()
}, { get: async () => marked(structuredClone(piece), A) }))

afterEach(noRefusal)

test('a gesture in hand as the page goes is let go, copied and sent; the address that cannot be written comes last', () => onHold(async ({ due }) => {
  const put = spyOn(api, 'putProject'), told = spyOn(console, 'error').mockImplementation(() => {}), go = startPersistence(), off = spyOn(window, 'removeEventListener')
  try {
    globalThis.history.replaceState = () => { throw new Error('too many') }
    seed(S, { gestureStart: st().project, project: withGlyphEdit(st().project, 'o', { lsb: 20 }), lastLabel: 'o', tester: { ...st().tester, size: st().tester.size + 1 } })
    // the address has something to write, and by nothing that ends a gesture, as another glyph would
    expect(st().gestureStart !== null).toBe(true)
    // part of what is asserted: a stop that ends here does none of what comes after
    let threw = false
    try { go() } catch { threw = true }
    await Bun.sleep(5)
    expect([!!st().gestureStart, put.mock.calls.map(([p]) => p.glyphEdits.o?.lsb), due(), off.mock.calls.map(([type]) => type).sort(), told.mock.calls.length, threw]).toEqual([false, [20], [], ['beforeunload', 'blur', 'hashchange', 'pagehide', 'pointercancel', 'pointerup'], 1, false])
  } finally { told.mockRestore() }
}))

for (const owed of [true, false]) test(`a piece ${owed ? 'just edited is copied and sent' : 'with nothing owed is neither copied nor sent'} as its autosave stops`, async () => {
  const puts: string[] = []
  await withPiece(async () => {
    held.clear()
    const stop = startLetteringAutosave()
    if (owed) lt().edit('Texto', (c) => ({ ...c, text: 'adiós' }), { transient: true })
    stop()
    const copied = copies().length
    await Bun.sleep(5)
    expect([!!lt().gestureStart, copied, puts]).toEqual([false, owed ? 1 : 0, owed ? ['adiós'] : []])
  }, { put: async (_, c) => (puts.push(c.text), { ...c, rev: (c.rev ?? 0) + 1 }) })
})
