/// <reference types="bun" />
import { afterEach, beforeEach, expect, test } from 'bun:test'
import { join } from 'node:path'
import { newProject } from '@lab/engine'
import { api, ApiError } from './api'
import { disk } from './copies'
import { catchUp, forget, openAnother, openProject, saveNow, settle, startEvents, syncProjects } from './persistence'
import { noRefusal, reset, seed } from './state.fixture'
import { useStore } from './store'

const real = { getProject: api.getProject, proposals: api.proposals, putProject: api.putProject, listProjects: api.listProjects, revision: api.revision }
const hadLocation = 'location' in globalThis, realDisk = { ...disk }
beforeEach(() => void Object.assign(disk, { put: async () => {}, get: async () => undefined, all: async () => [], drop: async () => {}, write: async () => {}, read: async (keys: string[]) => keys.map(() => undefined) }))
afterEach(() => {
  Object.assign(api, real)
  Object.assign(disk, realDisk)
  if (!hadLocation) delete (globalThis as { location?: unknown }).location
})

test('opening another project drops the proposal preview of the previous one', async () => {
  if (!hadLocation) Object.assign(globalThis, { location: { hash: '' } })
  api.getProject = async (id) => newProject(id, 'Otra')
  api.proposals = async () => []
  seed(useStore, { previewProposal: 'p-anterior' })
  await openProject('otra')
  expect(useStore.getState().project.id).toBe('otra')
  expect(useStore.getState().previewProposal).toBeNull()
})

const later = <T>(ms: number, v: T) => new Promise<T>((done) => setTimeout(() => done(v), ms))
const at = (id: string, rev: number, designer = '') => ((p) => ({ ...p, rev, meta: { ...p.meta, designer } }))(newProject(id, 'X'))
const open = async (id: string) => {
  if (!hadLocation) Object.assign(globalThis, { location: { hash: '' } })
  api.getProject = async () => at(id, 1)
  api.proposals = async () => []
  await openProject(id)
  seed(useStore, { server: 'online', readOnly: false, conflict: null, dirty: false, saving: false })
}

test('catching up brings what was missed', async () => {
  await open('a')
  api.getProject = async () => at('a', 2, 'agente')
  await catchUp()
  const s = useStore.getState()
  expect([s.serverRev, s.project.meta.designer, s.conflict]).toEqual([2, 'agente', null])
})

/** Opened with nothing left to save by what came before. */
const fresh = (id: string) => (reset(useStore, { dirty: false, gestureStart: null }), open(id))
/** An agent's save of the open typeface, and the message it leaves. */
const agentSaves = async (rev: number) => {
  const here = useStore.getState().project
  api.revision = async () => here
  api.getProject = async () => at('a', rev, `agente ${rev}`)
  await catchUp()
  return useStore.getState().toasts.at(-1)!.action!
}
const designer = () => useStore.getState().project.meta.designer
const rename = (family: string) => useStore.getState().edit('Nombre', (p) => ({ ...p, meta: { ...p.meta, family } }))

test('«Deshacer» in the message of an agent’s save takes back that save, and is saved', async () => {
  await fresh('a')
  const back = await agentSaves(2)
  back.run()
  const s = useStore.getState()
  expect([designer(), s.past.length, s.future.length, s.dirty]).toEqual(['', 0, 1, true])
  reset(useStore, { dirty: false })
})

test('… and nothing else: not an edit made after, nor one in hand, nor a step of another typeface', async () => {
  await fresh('a')
  const back = await agentSaves(2)
  rename('Mía')
  back.run()
  expect([useStore.getState().project.meta.family, designer(), useStore.getState().past.length]).toEqual(['Mía', 'agente 2', 2])
  // once the edit is taken back, it is the last one again
  useStore.getState().undo()
  back.run()
  expect(designer()).toBe('')
  await fresh('a')
  const again = await agentSaves(2)
  useStore.getState().edit('Nombre', (p) => ({ ...p, meta: { ...p.meta, family: 'A medias' } }), { transient: true })
  again.run()
  expect([useStore.getState().project.meta.family, designer()]).toEqual(['A medias', 'agente 2'])
  await fresh('b')
  rename('De b')
  again.run()
  expect(useStore.getState().project.meta.family).toBe('De b')
  reset(useStore, { dirty: false })
})

test('of two saves by agents, each message answers for its own', async () => {
  await fresh('a')
  const first = await agentSaves(2), second = await agentSaves(3)
  first.run()
  expect(designer()).toBe('agente 3')
  second.run()
  expect(designer()).toBe('agente 2')
  reset(useStore, { dirty: false })
})

test('catching up during our own save is not a conflict', async () => {
  await open('a')
  seed(useStore, { dirty: true })
  api.putProject = (async () => later(40, { rev: 2 })) as never
  const saving = saveNow()
  // the server already holds the save; its answer has not arrived
  api.getProject = async () => at('a', 2)
  await catchUp()
  await saving
  const s = useStore.getState()
  expect([s.serverRev, s.conflict, s.dirty]).toEqual([2, null, false])
})

test('a late answer never lands on the project opened meanwhile', async () => {
  await open('a')
  api.getProject = async () => later(40, at('a', 9))
  const late = catchUp()
  await open('b')
  await late
  expect([useStore.getState().project.id, useStore.getState().serverRev]).toEqual(['b', 1])
})

const row = (id: string) => ({ id, family: id })
const missing = async () => { throw new ApiError(404, null, 'project not found') }

test('a deleted project is never saved again, until it is opened anew', async () => {
  await open('a')
  let puts = 0
  api.putProject = (async () => (puts++, { rev: 2 })) as never
  seed(useStore, { dirty: true })
  forget('a')
  await saveNow()
  expect(puts).toBe(0)
  await open('a')
  seed(useStore, { dirty: true })
  await saveNow()
  expect(puts).toBe(1)
})

test('deleting opens the neighbour in the list', async () => {
  await open('b')
  seed(useStore, { projects: [row('a'), row('b'), row('c')] })
  forget('b')
  api.getProject = async (id) => at(id, 1)
  await openAnother('b')
  expect([useStore.getState().project.id, useStore.getState().projects.map((p) => p.id)]).toEqual(['c', ['a', 'c']])
})

test('a project deleted in another window gives way, and what was not saved stays in a snapshot', async () => {
  await open('a')
  seed(useStore, { dirty: true, snapshots: [], toasts: [] })
  api.listProjects = async () => [row('b')]
  api.getProject = async (id) => (id === 'a' ? missing() : at(id, 1))
  let kept = 0
  const off = useStore.subscribe((s) => { kept = Math.max(kept, s.snapshots.length) })
  await syncProjects()
  off()
  const s = useStore.getState()
  expect([s.project.id, s.dirty, kept, s.toasts.length]).toEqual(['b', false, 1, 1])
})

test('an old list does not take away a project that exists', async () => {
  await open('nueva')
  api.listProjects = async () => [row('a')]
  await syncProjects()
  expect(useStore.getState().project.id).toBe('nueva')
})

test('what is not saved goes to the server before leaving', async () => {
  await open('a')
  let sent = 0
  api.putProject = (async () => (sent++, { rev: 2 })) as never
  seed(useStore, { dirty: true, snapshots: [] })
  await settle()
  expect([sent, useStore.getState().dirty, useStore.getState().snapshots.length]).toEqual([1, false, 0])
})

test('with no typeface left the gallery opens; the first to appear is opened', async () => {
  await open('a')
  seed(useStore, { projects: [row('a')], startsOpen: false })
  forget('a')
  await openAnother('a')
  expect([useStore.getState().projects.length, useStore.getState().startsOpen]).toEqual([0, true])
  api.listProjects = async () => [row('una-2')]
  api.getProject = async (id) => at(id, 1)
  await syncProjects()
  expect(useStore.getState().project.id).toBe('una-2')
  seed(useStore, { startsOpen: false })
})

test('a skin saved on the other half reaches the list without a reload', async () => {
  const real = globalThis.EventSource, heard = new Map<string, (m: { data: string }) => void>()
  globalThis.EventSource = class { addEventListener(name: string, f: never) { heard.set(name, f) } close() {} } as never
  await open('a')
  seed(useStore, { projects: [{ id: 'a', family: 'X' }, { id: 'b', family: 'X' }] })
  const stop = startEvents()
  try {
    await later(5, null)
    const said = (fixed: boolean) => { heard.get('project:updated')!({ data: JSON.stringify({ id: 'b', rev: 2, fixed }) }); return useStore.getState().projects[1].fixed }
    expect([said(true), said(false)]).toEqual([true, false])
  } finally { stop(); globalThis.EventSource = real }
})

test('no effect hands React what a scroll returns: in recent browsers it is a promise, called as a cleanup', async () => {
  const wrong: string[] = []
  for (const f of new Bun.Glob('**/*.tsx').scanSync(join(import.meta.dir, '..'))) if (/use(Layout)?Effect\(\(\) => (?!\{|void )[^\n]*\.scroll\w*\(/.test(await Bun.file(join(import.meta.dir, '..', f)).text())) wrong.push(f)
  expect(wrong).toEqual([])
})

afterEach(noRefusal)
