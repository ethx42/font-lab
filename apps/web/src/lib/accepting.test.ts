/// <reference types="bun" />
import { afterEach, beforeEach, expect, test } from 'bun:test'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Project } from '@lab/engine'
import { createApp } from '../../../server/src/app'
import { createLab } from '../../../server/src/lab'
import { acceptProposal } from './actions'
import { api } from './api'
import { disk, windowId } from './copies'
import { listenWith } from './events.fixture'
import { boot, saveNow } from './persistence'
import { reset } from './state.fixture'
import { useStore, withGlyphEdit } from './store'

/** The page and a real lab: what the designer does while a proposal is being accepted. */
const S = useStore, st = () => S.getState(), realFetch = globalThis.fetch, realDisk = { ...disk }, realAccept = api.accept, fakes = ['history', 'location'].filter((k) => !(k in globalThis))
let root: string, lab: ReturnType<typeof createLab>, app: ReturnType<typeof createApp>, hangUp = () => {}
const call = async (method: string, path: string, body?: object) => (await app.request(path, { method, headers: { 'Content-Type': 'application/json' }, ...(body && { body: JSON.stringify(body) }) })).json() as Promise<any>
const held = (): Promise<Project> => call('GET', '/api/projects/sx'), edit = (lsb: number) => S.setState({ project: withGlyphEdit(st().project, 'o', { lsb }), dirty: true })

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'fontlab-accepting-'))
  lab = createLab({ root })
  app = createApp(lab)
  hangUp = listenWith(class { close() {} addEventListener() {} })
  Object.assign(globalThis, { history: globalThis.history ?? { replaceState: () => {} }, location: { hash: '#p=sx' } })
  globalThis.fetch = ((url: string, init: RequestInit) => app.request(url.replace(/^https?:\/\/[^/]+/, ''), init)) as never
  Object.assign(disk, { put: async () => {}, get: async () => undefined, all: async () => [], drop: async () => {}, write: async () => {}, read: async (keys: string[]) => keys.map(() => undefined), alive: async () => new Set([windowId]) })
  await call('POST', '/api/projects', { family: 'X', id: 'sx' })
  await call('POST', '/api/projects/sx/proposals', { title: 'k', patch: { kerning: { manual: { 'n o': -5 } } } })
  reset(S, { dirty: false, conflict: null, toasts: [], saving: false, gestureStart: null, saveError: null, unsaved: null, readOnly: false })
  await boot()
})
afterEach(async () => {
  globalThis.fetch = realFetch
  api.accept = realAccept
  Object.assign(disk, realDisk)
  reset(S, { dirty: false, conflict: null, proposals: [], toasts: [] })
  for (const k of fakes) delete (globalThis as Record<string, unknown>)[k]
  hangUp()
  await lab.stop()
  await rm(root, { recursive: true, force: true })
})

test('an edit saved while the lab accepts is in what comes back', async () => {
  let asked = 0
  api.accept = async (...to) => {
    if (!asked++) (edit(77), await saveNow())
    return realAccept(...to)
  }
  await acceptProposal(st().proposals.find((p) => p.status === 'pending')!.id)
  expect([asked, st().project.glyphEdits.o?.lsb, st().project.kerning.manual['n o'], st().conflict, st().dirty]).toEqual([2, 77, -5, null, false])
  expect((await held()).glyphEdits.o?.lsb).toBe(77)
})
