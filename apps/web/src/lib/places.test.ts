/// <reference types="bun" />
import { afterEach, expect, test } from 'bun:test'
import { newProject, type Project } from '@lab/engine'
import { api, ApiError } from './api'
import { disk } from './copies'
import { markOf, marked } from './mark'
import { openProject, sanitize } from './persistence'
import { noRefusal, reset } from './state.fixture'
import { useStore } from './store'

const real = { getProject: api.getProject, proposals: api.proposals, revision: api.revision }
const hadLocation = 'location' in globalThis, realDisk = { ...disk }, was = useStore.getState()
afterEach(() => {
  Object.assign(api, real)
  Object.assign(disk, realDisk)
  if (!hadLocation) delete (globalThis as { location?: unknown }).location
  reset(useStore, was)
  noRefusal()
})

const size = { tag: 'opsz', name: 'Size', min: 12, default: 12, max: 72 }
/** A master at each corner of weight and size, and every instance at the small size. */
const corners = (id: string): Project => {
  const q = newProject(id, 'X')
  return { ...q, axes: [...q.axes, size], masters: q.masters.flatMap((m) => [12, 72].map((opsz) => ({ ...m, id: `${m.id}${opsz}`, location: { ...m.location, opsz } }))), instances: q.instances.map((i) => ({ ...i, location: { ...i.location, opsz: 12 } })) }
}
/** `q` with the master `id`, or the instance of that name, at `location`. */
const moved = (q: Project, id: string, location: Record<string, number>): Project => ({ ...q, masters: q.masters.map((m) => (m.id === id ? { ...m, location } : m)), instances: q.instances.map((i) => (i.name === id ? { ...i, location } : i)) })
const at = (q: Project, id: string) => q.masters.find((m) => m.id === id)?.location ?? q.instances.find((i) => i.name === id)?.location
const short = (q: Project) => moved(moved(q, 'regular12', { wght: 400 }), 'Bold', { wght: 700 })

test('the page takes a typeface in with the places of its masters and instances whole, and keeps its mark', () => {
  const taken = sanitize(marked(short(corners('a')), 'm1'))
  expect([at(taken, 'regular12'), at(taken, 'Bold'), markOf(taken)]).toEqual([{ wght: 400, opsz: 12 }, { wght: 700, opsz: 12 }, 'm1'])
})

test('the page leaves short a master it cannot place: under a mistyped tag, or at a default where another stands', () => {
  const taken = sanitize(moved(moved(corners('a'), 'regular12', { wght: 400, opzs: 12 }), 'bold72', { wght: 800 }))
  expect([at(taken, 'regular12'), at(taken, 'bold72')]).toEqual([{ wght: 400, opzs: 12 }, { wght: 800 }])
})

test('a copy this browser kept short is the same work as the lab’s whole one: no notice of another version', async () => {
  if (!hadLocation) Object.assign(globalThis, { location: { hash: '' } })
  const lab = { ...corners('kept'), rev: 3 }, old = { ...short(lab), rev: 2 }
  Object.assign(disk, { put: async () => {}, get: async () => undefined, all: async () => [], drop: async () => {}, write: async () => {}, read: async (keys: string[]) => keys.map((k) => (k === 'local/kept' ? structuredClone(old) : undefined)) })
  api.getProject = async () => marked(structuredClone(lab), 'm2')
  api.proposals = async () => []
  api.revision = async () => { throw new ApiError(404, {}, 'no such revision') }
  reset(useStore, { dirty: false, gestureStart: null, toasts: [], snapshots: [] })
  await openProject('kept')
  const s = useStore.getState()
  expect([s.project.id, s.toasts.map((t) => t.text)]).toEqual(['kept', []])
})
