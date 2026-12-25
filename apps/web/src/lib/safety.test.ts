/// <reference types="bun" />
import { afterEach, beforeEach, expect, setSystemTime, test } from 'bun:test'
import { newProject, type Project } from '@lab/engine'
import { api, ApiError } from './api'
import { disk, windowId } from './copies'
import { switchProject, useLettering } from './lettering'
import { backToSaved, backUp, boot, goOffline, openProject, reconnect, recover, recoverSnapshot, saveNow, syncProjects } from './persistence'
import { useStore, withGlyphEdit } from './store'

const S = useStore, st = () => S.getState()
const real = { ...api }, realDisk = { ...disk }, hadLocation = 'location' in globalThis
Object.assign(globalThis, { EventSource: globalThis.EventSource ?? class { close() {} addEventListener() {} } })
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
/** The health timer, fired by hand: `beat` lets one period pass, `ticking` says whether anything is still waiting for the next. */
const byHand = async (run: (beat: () => Promise<void>, ticking: () => boolean) => Promise<void>) => {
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
      S.setState({ dirty, toasts: [] })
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
      S.setState({ dirty, toasts: [] })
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
