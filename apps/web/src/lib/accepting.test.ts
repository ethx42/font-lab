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
import { boot, resolveConflict, saveNow } from './persistence'
import { useStore, withGlyphEdit } from './store'

/** The page and a real lab: what the designer does while a proposal is being accepted. */
const S = useStore, st = () => S.getState(), realFetch = globalThis.fetch, realDisk = { ...disk }, realAccept = api.accept, fakes = ['EventSource', 'history', 'location'].filter((k) => !(k in globalThis))
let root: string, lab: ReturnType<typeof createLab>, app: ReturnType<typeof createApp>
const call = async (method: string, path: string, body?: object) => (await app.request(path, { method, headers: { 'Content-Type': 'application/json' }, ...(body && { body: JSON.stringify(body) }) })).json() as Promise<any>
const held = (): Promise<Project> => call('GET', '/api/projects/sx'), edit = (lsb: number) => S.setState({ project: withGlyphEdit(st().project, 'o', { lsb }), dirty: true })

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'fontlab-accepting-'))
  lab = createLab({ root })
  app = createApp(lab)
  Object.assign(globalThis, { EventSource: globalThis.EventSource ?? class { close() {} addEventListener() {} }, history: globalThis.history ?? { replaceState: () => {} }, location: { hash: '#p=sx' } })
  globalThis.fetch = ((url: string, init: RequestInit) => app.request(url.replace(/^https?:\/\/[^/]+/, ''), init)) as never
  Object.assign(disk, { put: async () => {}, get: async () => undefined, all: async () => [], drop: async () => {}, alive: async () => new Set([windowId]) })
  await call('POST', '/api/projects', { family: 'X', id: 'sx' })
  await call('PUT', '/api/projects/sx', { project: { ...(await held()), features: { extra: 'feature ss02 { sub a by b; } ss02;' } } })
  await call('POST', '/api/projects/sx/proposals', { title: 'k', patch: { kerning: { manual: { 'n o': -5 } } } })
  S.setState({ dirty: false, conflict: null, toasts: [], saving: false, gestureStart: null, saveError: null, unsaved: null })
  await boot()
})
afterEach(async () => {
  globalThis.fetch = realFetch
  api.accept = realAccept
  Object.assign(disk, realDisk)
  for (const k of fakes) delete (globalThis as Record<string, unknown>)[k]
  S.setState({ dirty: false, conflict: null, proposals: [] })
  lab.stop()
  await rm(root, { recursive: true, force: true })
})

/** Accepts, with something done once the lab has the request, or once it has answered. */
const accepting = async (during: () => unknown, when: 'before' | 'after') => {
  api.accept = async (id) => { if (when === 'before') await during(); const res = await realAccept(id); if (when === 'after') await during(); return res }
  await acceptProposal(st().proposals.find((p) => p.status === 'pending')!.id)
}

test('an edit saved while the lab accepts is in what comes back', async () => {
  await accepting(() => (edit(77), saveNow()), 'before')
  expect([st().project.glyphEdits.o?.lsb, st().project.kerning.manual['n o'], st().conflict, st().dirty]).toEqual([77, -5, null, false])
  expect((await held()).glyphEdits.o?.lsb).toBe(77)
})

test('one not saved yet stays on screen, and the designer chooses; either way it can be had back', async () => {
  for (const choice of ['mine', 'theirs'] as const) {
    if (choice === 'theirs') await call('POST', '/api/projects/sx/proposals', { title: 'k', patch: { kerning: { manual: { 'n o': -9 } } } }).then(() => boot())
    const lsb = choice === 'mine' ? 77 : 88
    await accepting(() => edit(lsb), 'after')
    expect([st().project.glyphEdits.o?.lsb, st().dirty, !!st().conflict]).toEqual([lsb, true, true])
    await resolveConflict(choice)
    if (choice === 'theirs') st().undo()
    await saveNow()
    expect([st().conflict, (await held()).glyphEdits.o?.lsb]).toEqual([null, lsb])
  }
})

test('one whose save crosses the accept is not lost either', async () => {
  let saving: Promise<void> | undefined
  await accepting(() => { edit(66); saving = saveNow() }, 'after')
  await saving
  expect([st().project.glyphEdits.o?.lsb, !!st().conflict]).toEqual([66, true])
})

test('another typeface opened meanwhile stays on screen', async () => {
  await call('POST', '/api/projects', { family: 'Y', id: 'sy' })
  await accepting(async () => { const { openProject } = await import('./persistence'); await openProject('sy') }, 'after')
  expect(st().project.id).toBe('sy')
})
