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
import { createComposition, loadLettering, saveLettering, useLettering } from './lettering'
import { boot, openProject, resolveConflict, saveNow } from './persistence'
import { reset } from './state.fixture'
import { useStore, withGlyphEdit } from './store'

/** The page and a real lab: what the designer does while a proposal is being accepted. */
const S = useStore, st = () => S.getState(), realFetch = globalThis.fetch, realDisk = { ...disk }, realAccept = api.accept, fakes = ['history', 'location'].filter((k) => !(k in globalThis))
let root: string, lab: ReturnType<typeof createLab>, app: ReturnType<typeof createApp>, hangUp = () => {}
const call = async (method: string, path: string, body?: object) => (await app.request(path, { method, headers: { 'Content-Type': 'application/json' }, ...(body && { body: JSON.stringify(body) }) })).json() as Promise<any>
const held = (): Promise<Project> => call('GET', '/api/projects/sx'), edit = (lsb: number) => S.setState({ project: withGlyphEdit(st().project, 'o', { lsb }), dirty: true })
const until = async (so: () => boolean) => { for (let i = 0; !so() && i < 500; i++) await Bun.sleep(2) }

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'fontlab-accepting-'))
  lab = createLab({ root })
  app = createApp(lab)
  hangUp = listenWith(class { close() {} addEventListener() {} })
  Object.assign(globalThis, { history: globalThis.history ?? { replaceState: () => {} }, location: { hash: '#p=sx' } })
  globalThis.fetch = ((url: string, init: RequestInit) => app.request(url.replace(/^https?:\/\/[^/]+/, ''), init)) as never
  Object.assign(disk, { put: async () => {}, get: async () => undefined, all: async () => [], drop: async () => {}, write: async () => {}, read: async (keys: string[]) => keys.map(() => undefined), alive: async () => new Set([windowId]), move: async () => [undefined, true] })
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

/** Accepts, with something done once the lab has answered and before the page hears it. */
const accepting = async (during: () => unknown) => {
  api.accept = async (...to) => { const res = await realAccept(...to); await during(); return res }
  await acceptProposal(st().proposals.find((p) => p.status === 'pending')!.id)
}

for (const choice of ['mine', 'theirs'] as const)
  test(`one not saved yet stays on screen, and the designer chooses: ${choice}, and either way it can be had back`, async () => {
    await accepting(() => edit(77))
    expect([st().project.glyphEdits.o?.lsb, st().dirty, st().conflict?.remote.kerning.manual['n o'], (await held()).glyphEdits.o]).toEqual([77, true, -5, undefined])
    expect(st().proposals.some((p) => p.status === 'pending')).toBe(false)
    await resolveConflict(choice)
    if (choice === 'theirs') {
      expect([st().project.glyphEdits.o?.lsb, st().project.kerning.manual['n o'], st().dirty]).toEqual([undefined, -5, false])
      st().undo()
    }
    await saveNow()
    expect([st().conflict, (await held()).glyphEdits.o?.lsb]).toEqual([null, 77])
  })

test('one whose save crosses the accept is not lost either', async () => {
  let saving: Promise<void> | undefined
  await accepting(() => { edit(66); saving = saveNow() })
  await saving
  expect([st().project.glyphEdits.o?.lsb, st().dirty, !!st().conflict]).toEqual([66, true, true])
})

test('a drag in hand stays in the hand', async () => {
  await accepting(() => st().setGlyphEdit('o', (e) => ({ ...e, lsb: 55 }), 'o', true))
  expect([st().project.glyphEdits.o?.lsb, !!st().gestureStart, !!st().conflict]).toEqual([55, true, true])
  st().endGesture('o')
  expect([st().project.glyphEdits.o?.lsb, st().dirty]).toEqual([55, true])
})

test('a drag begun before accepting stays in the hand too', async () => {
  st().setGlyphEdit('o', (e) => ({ ...e, lsb: 55 }), 'o', true)
  await accepting(() => {})
  expect([st().project.glyphEdits.o?.lsb, !!st().gestureStart, !!st().conflict]).toEqual([55, true, true])
})

test('an edit the lab has in its answer already is not asked about', async () => {
  await accepting(() => S.setState({ project: { ...st().project, kerning: { ...st().project.kerning, manual: { 'n o': -5 } } }, dirty: true }))
  expect([st().project.kerning.manual['n o'], st().dirty, st().conflict, st().serverRev]).toEqual([-5, false, null, (await held()).rev])
})

test('nothing done meanwhile: the answer is on screen, as one step', async () => {
  await accepting(() => {})
  expect([st().project.kerning.manual['n o'], st().dirty, st().conflict, st().past.at(-1)?.label]).toEqual([-5, false, null, 'Aceptar: k'])
})

for (const more of [false, true])
  test(`the band answered with «Mantener la mía» before the accept is: its answer is of before, and does not cover what was saved${more ? ', nor an edit after it' : ''}`, async () => {
    await accepting(async () => {
      edit(77)
      await saveNow()
      expect(!!st().conflict).toBe(true)
      await resolveConflict('mine')
      await saveNow()
      if (more) edit(78)
    })
    await saveNow()
    const there = await held(), lsb = more ? 78 : 77
    expect([there.glyphEdits.o?.lsb, st().project.glyphEdits.o?.lsb, st().serverRev, st().dirty, st().conflict]).toEqual([lsb, lsb, there.rev, false, null])
  })

const nothing = {
  'an edit undone': () => { st().edit('Editar', (p) => withGlyphEdit(p, 'o', { lsb: 77 })); st().undo() },
  'an edit undone, and its save refused with a band': async () => { st().edit('Editar', (p) => withGlyphEdit(p, 'o', { lsb: 77 })); st().undo(); await saveNow() },
  'an edit undone, and its save on its way': () => { st().edit('Editar', (p) => withGlyphEdit(p, 'o', { lsb: 77 })); st().undo(); void saveNow() },
  'a drag that changed nothing, still held': () => st().edit('Arrastrar', (p) => ({ ...p }), { transient: true }),
}
for (const [what, during] of Object.entries(nothing))
  test(`${what} while the lab answers is no work: the accepted one is on screen, and nothing is asked`, async () => {
    await accepting(during)
    await saveNow()
    expect([st().project.kerning.manual['n o'], st().conflict, st().dirty, st().gestureStart, st().serverRev]).toEqual([-5, null, false, null, (await held()).rev])
  })

test('another typeface opened meanwhile stays on screen', async () => {
  await call('POST', '/api/projects', { family: 'Y', id: 'sy' })
  await accepting(() => openProject('sy'))
  expect(st().project.id).toBe('sy')
})

test('a new piece the lab wrote and never answered for, edited, and the lab started again: it goes on as the same piece', async () => {
  const put = api.lettering.put, names = async () => (await call('GET', '/api/projects/sx/lettering')).map((x: { name: string; text: string }) => [x.name, x.text])
  await loadLettering('sx')
  try {
    api.lettering.put = async (...all) => { await put(...all); throw new TypeError('Failed to fetch') }
    await createComposition('nasqa', 'uno')
    await until(() => !!useLettering.getState().failure)
    useLettering.getState().edit('Texto', (c) => ({ ...c, text: 'dos' }))
    await lab.stop()
    app = createApp((lab = createLab({ root })))
  } finally { api.lettering.put = put }
  await saveLettering()
  await until(() => !useLettering.getState().dirty && !useLettering.getState().saving)
  expect([await names(), useLettering.getState().comp?.name, useLettering.getState().conflict]).toEqual([[['nasqa', 'dos']], 'nasqa', null])
  reset(useLettering, {})
})
