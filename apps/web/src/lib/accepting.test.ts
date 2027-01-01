/// <reference types="bun" />
import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Project } from '@lab/engine'
import { createApp } from '../../../server/src/app'
import { createLab } from '../../../server/src/lab'
import { PAUSE } from './accepts'
import { acceptProposal } from './actions'
import { ApiError, TimeoutError, api } from './api'
import { disk, windowId } from './copies'
import { listenWith } from './events.fixture'
import { ACCEPT_HOLD, acceptLetteringProposal, catchUpLettering, createComposition, loadLettering, refreshProposals, saveLettering, useLettering } from './lettering'
import { boot, catchUp, loadProposals, openProject, resolveConflict, saveNow } from './persistence'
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

describe('an accept that is not answered in time', () => {
  const pause = PAUSE.ms
  const late = () => new TimeoutError('El servidor no respondió en 15 s'), pid = () => st().proposals.find((p) => p.status === 'pending')!.id
  const said = () => st().toasts.map((t) => t.text), SLOW = 'El laboratorio tarda en aceptar la propuesta. Se le vuelve a preguntar cómo quedó.'
  const LOST = 'No se sabe si la propuesta se aceptó: el laboratorio no contestó a tiempo. Cuando conteste, la lista de propuestas dirá cómo quedó.'
  const kern = () => st().project.kerning.manual['n o']
  beforeEach(() => { PAUSE.ms = 0; S.setState({ toasts: [] }) })
  afterEach(() => { PAUSE.ms = pause })

  test('is asked again by its name: the lab does it once, and its first answer is what is shown', async () => {
    const keys: string[] = [], id = pid()
    let seen: string[] = []
    api.accept = async (...to) => { keys.push(to[2]); const res = await realAccept(...to); if (keys.length < 3) throw late(); seen = said(); return res }
    await acceptProposal(id)
    expect([keys.length, new Set(keys).size, kern(), st().dirty, st().conflict, st().serverRev, (await held()).rev]).toEqual([3, 1, -5, false, null, 1, 1])
    expect([seen, said(), st().proposals.find((p) => p.id === id)?.status]).toEqual([[SLOW], [], 'accepted'])
  })

  test('of a lab that started again meanwhile, is what became of the proposal', async () => {
    const id = pid()
    let n = 0
    api.accept = async (...to) => {
      if (n++) return realAccept(...to)
      await realAccept(...to)
      await lab.stop()
      app = createApp((lab = createLab({ root })))
      throw late()
    }
    await acceptProposal(id)
    expect([n, kern(), st().dirty, st().conflict, said(), st().proposals.find((p) => p.id === id)?.status, (await held()).rev]).toEqual([2, -5, false, null, [], 'accepted', 1])
  })

  test('nor when it is asked again: nothing is claimed, and the list tells later', async () => {
    const id = pid(), list = api.proposals
    api.accept = async () => { throw late() }
    api.proposals = async () => { throw late() }
    try { await acceptProposal(id) } finally { api.proposals = list }
    expect([said(), kern(), st().proposals.find((p) => p.id === id)?.status]).toEqual([[LOST], undefined, 'pending'])
    // it was applied after all
    await call('POST', `/api/proposals/${id}/accept`, {})
    await catchUp()
    await until(() => st().proposals.find((p) => p.id === id)?.status === 'accepted' && kern() === -5)
    expect([kern(), said().filter((t) => t === LOST)]).toEqual([-5, []])
  })

  test('is refused when asked again: the reason is said', async () => {
    let n = 0
    api.accept = async () => { throw n++ ? new ApiError(409, { error: 'No encaja.' }, 'No encaja.') : late() }
    await acceptProposal(pid())
    expect(said()).toEqual(['No se pudo aceptar «k»: No encaja.'])
  })

  test('is not sent twice by a second press', async () => {
    let n = 0
    api.accept = async (...to) => { n++; await Bun.sleep(20); return realAccept(...to) }
    await Promise.all([acceptProposal(pid()), acceptProposal(pid())])
    expect([n, said()]).toEqual([1, []])
  })

  // what the page hears when there is no lab behind the proxy, or nothing at all
  const silent = { 'the network failed': () => new TypeError('Failed to fetch'), ...Object.fromEntries([502, 503, 504].map((status) => [`the proxy said ${status}`, () => new ApiError(status, 'Bad Gateway', `${status} Bad Gateway`)])), 'the proxy said 502 in its own JSON': () => new ApiError(502, { error: 'upstream' }, 'upstream') }
  for (const [what, gone] of Object.entries(silent))
    test(`nor answered by the lab, ${what}: the same`, async () => {
      const id = pid(), keys: string[] = []
      api.accept = async (...to) => { keys.push(to[2]); const res = await realAccept(...to); if (keys.length < 2) throw gone(); return res }
      await acceptProposal(id)
      expect([keys.length, new Set(keys).size, kern(), st().serverRev, said()]).toEqual([2, 1, -5, 1, []])
    })

  test('a refusal of the lab is one at once, also a failure of its own with its code', async () => {
    for (const [status, body] of [[409, { error: 'No.' }], [503, { error: 'No.', code: 'busy', again: true }], [500, { error: 'No.' }], [500, null]] as const) {
      let n = 0
      api.accept = async () => { n++; throw new ApiError(status, body, 'No.') }
      await acceptProposal(pid())
      expect([n, said()]).toEqual([1, ['No se pudo aceptar «k»: No.']])
    }
  })

  test('nothing is known of it, and it was applied: what the lab has is on screen with no other event', async () => {
    const id = pid(), list = api.proposals
    api.accept = async (...to) => { await realAccept(...to).catch(() => {}); throw late() }
    api.proposals = async () => { throw late() }
    try { await acceptProposal(id) } finally { api.proposals = list }
    expect([kern(), st().serverRev, said()[0]]).toEqual([-5, 1, LOST])
  })

  test('of a piece that was not there yet: with its answer lost it is opened, and both askings carry the same key', async () => {
    const L = useLettering, fetched = globalThis.fetch, keys: (string | null)[] = []
    await loadLettering('sx')
    await call('POST', '/api/tools/compose_lettering', { projectId: 'sx', mode: 'propose', author: 'agent:t', input: { name: 'nueva', patch: { text: 'uno' }, title: 'Nueva', rationale: 'x' } })
    await refreshProposals('sx')
    ACCEPT_HOLD.at = 0
    globalThis.fetch = (async (url: string, init: RequestInit) => {
      const r = await fetched(url, init)
      if (!/accept$/.test(url)) return r
      keys.push(new Headers(init.headers).get('idempotency-key'))
      return new Response('Bad Gateway', { status: 502 })
    }) as never
    try { await acceptLetteringProposal(L.getState().proposals[0]!.id) } finally { globalThis.fetch = fetched }
    expect([keys.length, new Set(keys).size, typeof keys[0], L.getState().comp?.text, said()]).toEqual([4, 1, 'string', 'uno', ['Propuesta de lettering aceptada.']])
    reset(L, {})
  })

  test('of a piece, refused: the message names the proposal, as for a typeface', async () => {
    const accept = api.lettering.accept, L = useLettering
    await loadLettering('sx')
    await call('POST', '/api/tools/compose_lettering', { projectId: 'sx', mode: 'propose', author: 'agent:t', input: { name: 'nueva', patch: { text: 'uno' }, title: 'Nueva', rationale: 'x' } })
    await refreshProposals('sx')
    ACCEPT_HOLD.at = 0
    api.lettering.accept = async () => { throw new ApiError(409, { error: 'No encaja.' }, 'No encaja.') }
    try { await acceptLetteringProposal(L.getState().proposals[0]!.id) } finally { api.lettering.accept = accept }
    expect(said()).toEqual(['No se pudo aceptar «Nueva»: No encaja.'])
    reset(L, {})
  })

  test('of a piece, the same: once, and on the table', async () => {
    const accept = api.lettering.accept, keys: string[] = [], L = useLettering
    await loadLettering('sx')
    await createComposition('nasqa', 'uno')
    await until(() => !L.getState().dirty && !L.getState().saving)
    const propose = async (text: string) => {
      await call('POST', '/api/tools/compose_lettering', { projectId: 'sx', mode: 'propose', author: 'agent:t', input: { name: 'nasqa', patch: { text }, title: 't', rationale: 'x' } })
      await refreshProposals('sx')
      ACCEPT_HOLD.at = 0
      return L.getState().proposals[0]!.id
    }
    try {
      api.lettering.accept = async (...to) => { keys.push(to[3]); const res = await accept(...to); if (keys.length < 2) throw late(); return res }
      await acceptLetteringProposal(await propose('dos'))
      expect([keys.length, new Set(keys).size, L.getState().comp?.text, L.getState().conflict, L.getState().proposals, said().at(-1)]).toEqual([2, 1, 'dos', null, [], 'Propuesta de lettering aceptada.'])
      // applied, and every answer lost
      api.lettering.accept = async (...to) => { await accept(...to).catch(() => {}); throw late() }
      await acceptLetteringProposal(await propose('tres'))
      await until(() => L.getState().comp?.text === 'tres')
      expect([L.getState().comp?.text, L.getState().conflict, L.getState().dirty, said().at(-1)]).toEqual(['tres', null, false, 'Propuesta de lettering aceptada.'])
      // nothing known
      const stands = api.lettering.stands, id = await propose('cuatro')
      api.lettering.accept = async () => { throw late() }
      api.lettering.stands = async () => { throw late() }
      try { await acceptLetteringProposal(id) } finally { api.lettering.stands = stands }
      expect([said().at(-1), L.getState().comp?.text]).toEqual([LOST, 'tres'])
      await call('POST', `/api/lettering-proposals/${id}/accept`, { rev: L.getState().serverRev })
      await catchUpLettering()
      await until(() => L.getState().comp?.text === 'cuatro')
      expect([L.getState().comp?.text, said().includes(LOST)]).toEqual(['cuatro', false])
    } finally { api.lettering.accept = accept; reset(L, {}) }
  }, 60_000)
})

test('what was said of a proposal goes when it is accepted, wherever that was done, and what is said of another names it', async () => {
  const other = (await call('POST', '/api/projects/sx/proposals', { title: 'otra', patch: { kerning: { manual: { 'n o': -9 } } } })).id
  await loadProposals('sx')
  S.setState({ toasts: [] })
  const id = st().proposals.find((p) => p.title === 'k')!.id
  api.accept = async () => { throw new ApiError(409, { error: 'No encaja.' }, 'No encaja.') }
  await acceptProposal(id)
  await acceptProposal(other)
  expect(st().toasts.map((t) => t.text)).toEqual(['No se pudo aceptar «k»: No encaja.', 'No se pudo aceptar «otra»: No encaja.'])
  await call('POST', `/api/proposals/${id}/accept`, {})
  await loadProposals('sx')
  expect(st().toasts.map((t) => t.text)).toEqual(['No se pudo aceptar «otra»: No encaja.'])
  api.accept = realAccept
  await acceptProposal(other)
  expect(st().toasts.filter((t) => t.tone === 'error')).toEqual([])
})
