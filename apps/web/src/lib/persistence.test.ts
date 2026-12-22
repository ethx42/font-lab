/// <reference types="bun" />
import { afterEach, expect, test } from 'bun:test'
import { newProject } from '@lab/engine'
import { api } from './api'
import { catchUp, openProject, saveNow } from './persistence'
import { useStore } from './store'

const real = { getProject: api.getProject, proposals: api.proposals, putProject: api.putProject }
const hadLocation = 'location' in globalThis
afterEach(() => {
  Object.assign(api, real)
  if (!hadLocation) delete (globalThis as { location?: unknown }).location
})

test('opening another project drops the proposal preview of the previous one', async () => {
  if (!hadLocation) Object.assign(globalThis, { location: { hash: '' } })
  api.getProject = async (id) => newProject(id, 'Otra')
  api.proposals = async () => []
  useStore.setState({ previewProposal: 'p-anterior' })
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
  useStore.setState({ server: 'online', readOnly: false, conflict: null, dirty: false, saving: false })
}

test('catching up brings what was missed', async () => {
  await open('a')
  api.getProject = async () => at('a', 2, 'agente')
  await catchUp()
  const s = useStore.getState()
  expect([s.serverRev, s.project.meta.designer, s.conflict]).toEqual([2, 'agente', null])
})

test('catching up during our own save is not a conflict', async () => {
  await open('a')
  useStore.setState({ dirty: true })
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
