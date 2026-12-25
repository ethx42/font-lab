/// <reference types="bun" />
import { afterEach, beforeEach, expect, spyOn, test } from 'bun:test'
import { newProject, type Project } from '@lab/engine'
import { api, ApiError } from './api'
import { disk, windowId } from './copies'
import { newComposition, type Composition } from '@lab/lettering'
import { backUpPiece, discardLeft, leavePiece, loadLettering, openComposition, recoverLeft, resolveLetteringConflict, saveLettering, startLetteringAutosave, switchProject, useLettering } from './lettering'
import { backToSaved, backUp, boot, goOffline, openProject, reconnect, recover, recoverSnapshot, saveNow, startPersistence, syncProjects } from './persistence'
import { useStore, withGlyphEdit } from './store'

const S = useStore, st = () => S.getState()
const real = { ...api }, realDisk = { ...disk }, hadLocation = 'location' in globalThis
Object.assign(globalThis, { EventSource: globalThis.EventSource ?? class { close() {} addEventListener() {} }, history: globalThis.history ?? { replaceState: () => {} } })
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
const slip = (name: string, lsb: number) => S.setState({ project: withGlyphEdit(st().project, name, { lsb }), dirty: true, lastLabel: name })

beforeEach(async () => {
  held = new Map()
  Object.assign(disk, {
    put: async (k: string, v: unknown) => void held.set(k, structuredClone(v)),
    get: async (k: string) => held.get(k),
    all: async (from: string) => [...held].filter(([k]) => k.startsWith(from)),
    drop: async (k: string) => void held.delete(k),
    alive: async () => new Set([windowId]),
  })
  if (!hadLocation) Object.assign(globalThis, { location: { hash: '' } })
  lab()
  api.proposals = async () => []
  S.setState({ server: 'online', readOnly: false, conflict: null, dirty: false, saving: false, booted: true, toasts: [], snapshots: [], unsaved: null, gestureStart: null })
  useLettering.setState({ comp: null, dirty: false, saving: false, error: null, conflict: null })
  await openProject('a')
})
afterEach(() => {
  Object.assign(api, real)
  Object.assign(disk, realDisk)
  if (!hadLocation) delete (globalThis as { location?: unknown }).location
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
  S.setState({ dirty: false })
  await openProject('a')
  await recover('a')
  expect([!!st().project.glyphEdits.n, held.has('open/a/muerta'), st().snapshots.length]).toEqual([false, false, 1])
  st().toasts.find((t) => t.action?.label === 'Recuperar')!.action!.run()
  expect([st().project.glyphEdits.n?.lsb, st().dirty]).toEqual([44, true])
})
test('the offer comes even when the list of snapshots loads first', async () => {
  held.set('open/a/otra-muerta', { at: Date.now(), project: withGlyphEdit(st().project, 'n', { lsb: 3 }) })
  const { put } = disk
  disk.put = async (k, v) => { await put(k, v); if (k.startsWith('snap/')) S.setState({ snapshots: [v as never] }) }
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
  S.setState({ server: 'offline' })
  slip('n', 21)
  await reconnect()
  expect([st().project.id, st().project.glyphEdits.n?.lsb, all.a?.glyphEdits.n?.lsb, st().dirty, st().server]).toEqual(['a', 21, 21, false, 'online'])
})
test('back online after someone else saved: the designer chooses', async () => {
  S.setState({ server: 'offline' })
  slip('n', 21)
  lab({ a: { ...newProject('a', 'De otra mano'), rev: 7 } })
  await reconnect()
  expect([st().conflict?.remote.rev, st().project.glyphEdits.n?.lsb]).toEqual([7, 21])
  await switchProject('b')
  expect(st().conflict).toBeNull()
})
test('with no server at start, the last copy opens, unsaved work first', async () => {
  held.set('local/a', { ...st().project, rev: 1 })
  held.set('open/a/muerta', { at: 2, project: withGlyphEdit(st().project, 'n', { lsb: 8 }) })
  Object.assign(globalThis.location, { hash: '#/p=a' })
  S.setState({ booted: false })
  await goOffline()
  expect([st().project.id, st().project.glyphEdits.n?.lsb, st().dirty, st().booted]).toEqual(['a', 8, true, true])
  Object.assign(globalThis.location, { hash: '' })
  await reconnect()
  expect([st().dirty, st().server]).toEqual([false, 'online'])
})
test('work from an offline start that the server refuses is compared with what the server holds', async () => {
  held.set('open/a/muerta', { at: 2, project: withGlyphEdit(st().project, 'n', { lsb: 9000 }) })
  Object.assign(globalThis.location, { hash: '#/p=a' })
  S.setState({ booted: false })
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
  const skin = { id: 'eco', seed: 3, knobs: { anillos: 1 } }, wear = (over: Partial<Project>) => S.setState({ project: { ...st().project, ...over }, dirty: true })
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
