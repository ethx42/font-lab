/// <reference types="bun" />
import { afterEach, expect, test } from 'bun:test'
import { newProject } from '@lab/engine'
import { newComposition } from '@lab/lettering'
import { act, createElement, useState } from 'react'
import { api, ApiError } from '../lib/api'
import { checkAgent } from '../lib/actions'
import { brokenType, readBroken, useBroken } from '../lib/damaged'
import { repair, startBroken } from '../lib/repair'
import { letteringKind } from '../lib/criadero-lettering'
import { fieldOf, onScreen, type Fake } from '../lib/dom.fixture'
import { catchUpLettering, loadLettering, onLetteringEvent, rejectLetteringProposal, saveLettering, useLettering, whose } from '../lib/lettering'
import { rejectProposal } from '../lib/actions'
import { markOf } from '../lib/mark'
import { catchUp, openProject, syncProjects } from '../lib/persistence'
import { useStore } from '../lib/store'
import Release from '../modes/Release'
import { AgentPanel } from './AgentPanel'
import { Encargos } from './Encargos'
import { inTrash, loadTrash, restore, Trash, useTrash } from './Trash'

const real = { ...api, lettering: { ...api.lettering } }, was = useStore.getState(), piece = useLettering.getState()
afterEach(() => { Object.assign(api, real, { lettering: { ...real.lettering } }); useStore.setState(was, true); useLettering.setState(piece, true); useBroken.setState({ types: [] }); useTrash.setState({ entries: [] }) })

/** A call of the lab answered by hand, in any order. */
const byHand = <T,>() => {
  const calls: { args: unknown[]; answer: (v: T) => Promise<void>; fail: () => Promise<void> }[] = []
  const call = (...args: unknown[]) => new Promise<T>((done, no) => calls.push({ args, answer: (v) => act(async () => done(v)), fail: () => act(async () => no(new ApiError(400, null, 'no'))) }))
  return { calls, call }
}
const button = (screen: Fake, name: string) => screen.all('BUTTON').find((b) => b.textContent === name)!
const press = (screen: Fake, name: string) => fieldOf(() => button(screen, name)).click()

const row = (char: string, status = 'pedido') => ({ char, status, pieces: ['rotulo'], at: '' })
const letters = () => {
  const lists = byHand<unknown>(), marks = byHand<unknown>()
  Object.assign(api, { lettering: { ...api.lettering, encargos: lists.call, markEncargo: marks.call } })
  return { lists: lists.calls, marks: marks.calls }
}
const owed = (kind: 'liquid' | 'organic' = 'liquid') => createElement(Encargos, { comp: newComposition('rotulo', 'x', { source: { kind } }), missing: [] })
const told = (screen: Fake) => screen.all('BUTTON').map((b) => `${b.textContent} ${b.attributes['data-status']}`)

test('two letters dropped in a row stay dropped, whichever answer comes last', async () => {
  const { lists, marks } = letters()
  await onScreen(owed(), async (screen) => {
    await lists[0].answer([row('a'), row('b')])
    await press(screen, 'a')
    await press(screen, 'b')
    await marks[1].answer([row('a', 'descartado'), row('b', 'descartado')])
    await marks[0].answer([row('a', 'descartado'), row('b')])
    expect(told(screen)).toEqual(['a descartado', 'b descartado'])
  })
})

test('a list asked for before a letter was dropped does not bring it back', async () => {
  const { lists, marks } = letters()
  await onScreen(owed(), async (screen) => {
    await lists[0].answer([row('a')])
    await act(async () => useLettering.setState((s) => ({ serverRev: s.serverRev + 1 })))
    await press(screen, 'a')
    await marks[0].answer([row('a', 'descartado')])
    await lists[1].answer([row('a')])
    expect(told(screen)).toEqual(['a descartado'])
  })
})

test('a letter dropped while a newer list was read, which may be from before, stays dropped', async () => {
  const { lists, marks } = letters()
  await onScreen(owed(), async (screen) => {
    await lists[0].answer([row('a')])
    await press(screen, 'a')
    await act(async () => useLettering.setState((s) => ({ serverRev: s.serverRev + 1 })))
    await lists[1].answer([row('a')])
    await marks[0].answer([row('a', 'descartado')])
    await lists[2]?.answer([row('a', 'descartado')])
    expect(told(screen)).toEqual(['a descartado'])
  })
})

test('a letter dropped just before the source of the letters changes leaves the new list as it is', async () => {
  const { lists, marks } = letters()
  let show!: (kind: 'liquid' | 'organic') => void
  const Host = () => { const [kind, set] = useState<'liquid' | 'organic'>('liquid'); show = set; return owed(kind) }
  await onScreen(createElement(Host), async (screen) => {
    await lists[0].answer([row('a')])
    await press(screen, 'a')
    await act(async () => show('organic'))
    await lists[1].answer([row('z')])
    await marks[0].answer([row('a', 'descartado')])
    expect(told(screen)).toEqual(['z pedido'])
    expect(lists.map((l) => l.args)).toEqual([['liquid'], ['organic']])
  })
})

const shut = (id: string) => ({ id, family: id, trouble: { kind: 'unreadable', why: 'x' } })
const broken = () => useBroken.getState().types.map((t) => t.id)
test('a broken typeface is known though a newer question got no answer, and an older answer never replaces a newer one', async () => {
  const { calls, call } = byHand<unknown>()
  Object.assign(api, { brokenProjects: call })
  const ask = () => readBroken().catch(() => null)
  const [a, b] = [ask(), ask()]
  await calls[1].fail()
  await calls[0].answer([shut('una')])
  expect([broken(), await b]).toEqual([['una'], null])
  expect((await a)?.map((t) => t.id)).toEqual(['una'])
  const [older, newer] = [ask(), ask()]
  await calls[3].answer([])
  await calls[2].answer([shut('una')])
  // whoever asked is told what is known by then
  expect([broken(), await older, await newer]).toEqual([[], [], []])
})

test('the panel and the page keep what the lab said last of its agents', async () => {
  const { calls, call } = byHand<unknown>(), status = (auto: boolean) => ({ available: true, auto, roles: [] })
  Object.assign(api, { agentStatus: call })
  useStore.setState({ server: 'online', readOnly: false, agentOpen: true })
  await onScreen(createElement(AgentPanel), async (screen) => {
    const says = () => button(screen, 'Autónomo').attributes.title
    await press(screen, 'Autónomo')
    await press(screen, 'Proponer')
    await calls[2].answer(status(true))
    await calls[1].answer(status(false))
    expect(says()).toStartWith('Aplica los cambios directamente, ')
    await calls[0].fail()
    expect([says().slice(0, 32), useStore.getState().agentAvailable]).toEqual(['Aplica los cambios directamente,', true])
  })
})

test('an older answer about the agents serves when the newer question got none', async () => {
  const { calls, call } = byHand<unknown>()
  Object.assign(api, { agentStatus: call })
  const both = [checkAgent(), checkAgent()]
  await calls[1].fail()
  expect(useStore.getState().agentAvailable).toBe(false)
  await calls[0].answer({ available: true, roles: [] })
  await Promise.all(both)
  expect(useStore.getState().agentAvailable).toBe(true)
})

// React asks for `window` as a state is set, and these are answered with none: one set after its component is gone fails here
test('what is answered after its component is gone sets nothing in it', async () => {
  const { calls, call } = byHand<unknown>(), { lists, marks } = letters()
  Object.assign(api, { agentStatus: call, trash: async () => [], work: async () => null })
  useStore.setState({ server: 'online', readOnly: false, agentOpen: true })
  await onScreen(createElement(AgentPanel), async () => {})
  await onScreen(createElement(Release), async () => {})
  await onScreen(owed(), async (screen) => { await lists[0].answer([row('a')]); await press(screen, 'a') })
  const errors: unknown[] = [], note = (e: unknown) => void errors.push(e)
  process.on('unhandledRejection', note)
  try {
    for (const c of calls) await c.answer({ available: true, roles: [{ id: 'qa', label: 'QA' }] })
    await marks[0].answer([row('a', 'descartado')])
    await Bun.sleep(5)
  } finally { process.off('unhandledRejection', note) }
  expect([calls.length, errors, useStore.getState().toasts]).toEqual([2, [], []])
})

const gone = (id: string) => ({ entry: `${id}--1`, id, family: id, deletedAt: '2026-01-01T00:00:00.000Z' })
const bin = () => useTrash.getState().entries.map((e) => e.id)
test('an older list of the trash brings back nothing', async () => {
  const { calls, call } = byHand<unknown>()
  Object.assign(api, { trash: call })
  const both = [loadTrash(), loadTrash()]
  await calls[1].answer([gone('una')])
  await calls[0].answer([gone('una'), gone('otra')])
  expect([bin(), await Promise.all(both)]).toEqual([['una'], [true, true]])
  // one erased here while the list was on its way, and the list read after it did not come
  const late = [loadTrash(), (inTrash(() => []), loadTrash())]
  await calls[3].fail()
  await calls[2].answer([gone('una')])
  expect([bin(), await Promise.all(late)]).toEqual([[], [true, false]])
  // and one that got no answer does not hold back the one before it
  const again = [loadTrash(), loadTrash()]
  await calls[5].fail()
  await calls[4].answer([gone('otra')])
  expect([bin(), await Promise.all(again)]).toEqual([['otra'], [true, false]])
})

/** Deletes «rota», which is not the open typeface, from its dialog. The lists of the trash and of what is broken are answered by hand. */
const deleting = async (run: (lists: Record<'trash' | 'broken', ReturnType<typeof byHand<unknown>>['calls']>) => Promise<void>) => {
  const trash = byHand<unknown>(), shuts = byHand<unknown>(), projects = [{ id: was.project.id, family: 'x' }]
  Object.assign(api, { trash: trash.call, brokenProjects: shuts.call, listProjects: async () => projects, projectUses: async () => [], deleteProject: async () => gone('rota') })
  useStore.setState({ projects })
  void loadTrash()
  void readBroken().catch(() => null)
  useTrash.setState({ asking: { id: 'rota', family: 'rota' } })
  try {
    await onScreen(createElement(Trash), async (screen) => { await press(screen, 'Eliminar «rota»'); await run({ trash: trash.calls, broken: shuts.calls }) })
  } finally { useTrash.setState({ asking: null }) }
}

test('a typeface deleted here is not listed as broken by a list from before', () => deleting(async ({ trash, broken: shuts }) => {
  await trash[1].answer([gone('rota')])
  await shuts[1].fail()
  await shuts[0].answer([shut('rota'), shut('otra')])
  expect(broken()).toEqual(['otra'])
}))

test('a full list of the trash from before a delete is kept, with what was deleted', () => deleting(async ({ trash, broken: shuts }) => {
  await shuts[1].answer([])
  await trash[1].fail()
  await trash[0].answer([gone('una'), gone('otra')])
  expect(bin()).toEqual(['rota', 'una', 'otra'])
}))

test('one brought back from the trash is not put there again by a list from before', async () => {
  const { calls, call } = byHand<unknown>()
  Object.assign(api, { trash: call, untrash: async () => newProject('una', 'una'), listProjects: async () => [{ id: was.project.id, family: 'x' }] })
  useTrash.setState({ entries: [gone('una'), gone('otra')] })
  const older = loadTrash(), back = restore(gone('una'), false)
  await act(async () => {})
  await calls[1].fail()
  await calls[0].answer([gone('una'), gone('otra')])
  await Promise.all([older, back])
  expect(bin()).toEqual(['otra'])
})

test('a letter dropped stays dropped when the list read meanwhile is from before, and no other can be read', async () => {
  const { lists, marks } = letters()
  await onScreen(owed(), async (screen) => {
    await lists[0].answer([row('a'), row('b')])
    await press(screen, 'a')
    await act(async () => useLettering.setState((s) => ({ serverRev: s.serverRev + 1 })))
    await lists[1].answer([row('a'), row('b')])
    await marks[0].answer([row('a', 'descartado'), row('b')])
    await lists[2]?.fail()
    expect(told(screen)).toEqual(['a descartado', 'b pedido'])
  })
})

test('a list asked for after a letter was dropped, and read before it was, does not bring it back', async () => {
  const { lists, marks } = letters()
  await onScreen(owed(), async (screen) => {
    await lists[0].answer([row('a'), row('b')])
    await press(screen, 'a')
    await act(async () => useLettering.setState((s) => ({ serverRev: s.serverRev + 1 })))
    await marks[0].answer([row('a', 'descartado'), row('b')])
    await lists[1].answer([row('a'), row('b')])
    expect(told(screen)).toEqual(['a descartado', 'b pedido'])
  })
})

test('two letters dropped in a row stay dropped though the lab did the second one first', async () => {
  for (const order of [[0, 1], [1, 0]]) {
    const { lists, marks } = letters(), answers = [[row('a', 'descartado'), row('b', 'descartado')], [row('a'), row('b', 'descartado')]]
    await onScreen(owed(), async (screen) => {
      await lists[0].answer([row('a'), row('b')])
      await press(screen, 'a')
      await press(screen, 'b')
      for (const i of order) await marks[i].answer(answers[i])
      expect(told(screen)).toEqual(['a descartado', 'b descartado'])
    })
  }
})

/** The piece `rotulo` is open as the lab has it at revision 1, and the lab goes on to 2. Lists are answered by hand. */
const onTable = () => {
  const lists = byHand<unknown>(), offers = byHand<unknown>()
  const [one, two] = [1, 2].map((rev) => ({ ...newComposition('rotulo', `x${rev}`), rev, updatedAt: `t${rev}` }))
  Object.assign(api, { lettering: { ...api.lettering, list: lists.call, proposals: offers.call, get: async () => two, history: async () => [{ rev: 1, updatedAt: 't1' }, { rev: 2, updatedAt: 't2' }], revision: async () => one } })
  useStore.setState({ server: 'online', readOnly: false })
  useLettering.setState({ projectId: 'p', list: [], proposals: [], comp: one, saved: one, serverRev: 1, serverMark: markOf(one), dirty: false, saving: false, conflict: null, gestureStart: null })
  return { lists: lists.calls, offers: offers.calls, one, two, row: (rev: number) => [{ name: 'rotulo', rev }] }
}
const L = useLettering.getState

test('the open piece meets the later one of the lab though another list was asked for meanwhile, in either order', async () => {
  for (const order of [[0, 1], [1, 0]]) {
    const { lists, row, two } = onTable(), met = catchUpLettering()
    onLetteringEvent('lettering:updated', { projectId: 'p', name: 'otra', rev: 5 })
    for (const i of order) await lists[i].answer(row(2))
    await met
    expect([L().serverRev, L().comp?.text, L().list.length]).toEqual([2, two.text, 1])
  }
})

test('work on screen is never replaced by it', async () => {
  const { lists, row, one } = onTable(), met = catchUpLettering()
  onLetteringEvent('lettering:updated', { projectId: 'p', name: 'otra', rev: 5 })
  const mine = { ...one, text: 'mío' }
  useLettering.setState({ comp: mine, dirty: true })
  for (const i of [1, 0]) await lists[i].answer(row(2))
  await met
  expect([L().comp, L().dirty, L().serverRev]).toEqual([mine, true, 1])
})

test('an older list of pieces, or of what is proposed for them, serves when the newer question got no answer', async () => {
  const { lists, offers, row } = onTable(), both = [catchUpLettering(), catchUpLettering()]
  await lists[1].fail()
  await offers[1].fail()
  await lists[0].answer(row(1))
  await offers[0].answer([{ id: 'q' }])
  await Promise.all(both)
  expect([L().list.length, L().proposals.map((p) => p.id)]).toEqual([1, ['q']])
})

test('a load of the pieces does not replace a list asked for after it, and one of another typeface lands nowhere', async () => {
  const { lists, offers } = onTable(), load = loadLettering('p'), met = catchUpLettering()
  await lists[1].answer([{ name: 'rotulo', rev: 1 }, { name: 'nueva', rev: 1 }])
  await offers[1].answer([{ id: 'q' }])
  await lists[0].answer([{ name: 'rotulo', rev: 1 }])
  await offers[0].answer([])
  await Promise.all([load, met])
  expect([L().list.map((x) => x.name), L().proposals.map((p) => p.id), L().loading]).toEqual([['rotulo', 'nueva'], ['q'], false])
  const late = catchUpLettering()
  useLettering.setState({ projectId: 'q', list: [], proposals: [] })
  await lists[2].answer([{ name: 'rotulo', rev: 1 }])
  await late
  expect(L().list).toEqual([])
})

test('a proposal for a piece that was rejected here is not offered again by a list from before', async () => {
  const { offers } = onTable()
  Object.assign(api.lettering, { reject: async () => ({}) })
  onLetteringEvent('lettering:proposal', { projectId: 'p', author: 'designer' })
  useLettering.setState({ proposals: [{ id: 'q' }, { id: 'r' }] as never })
  const done = rejectLetteringProposal('q')
  await act(async () => {})
  await offers[1].fail()
  await offers[0].answer([{ id: 'q' }, { id: 'r' }])
  await done
  expect(L().proposals.map((p) => p.id)).toEqual(['r'])
})

/** The open typeface, whose proposals are answered by hand. */
const proposed = () => {
  const { calls, call } = byHand<unknown>(), project = { ...newProject('demo', 'Demo'), rev: 1 }, offer = (id: string) => ({ id, status: 'pending', title: id, patch: {} })
  Object.assign(api, { proposals: call, reject: async () => ({}), getProject: async () => project, work: async () => null, listProjects: async () => [{ id: 'demo', family: 'Demo' }] })
  useStore.setState({ server: 'online', readOnly: false, project, saved: project, serverRev: 1, serverMark: markOf(project), dirty: false, projects: [{ id: 'demo', family: 'Demo' }], proposals: [] })
  return { calls, offer, shown: () => useStore.getState().proposals.map((p) => `${p.id} ${p.status}`) }
}

test('an older list of proposals takes none away, nor offers again one resolved here', async () => {
  const { calls, offer, shown } = proposed(), both = [catchUp(), catchUp()]
  await calls[1].answer([offer('one'), offer('two')])
  await calls[0].answer([offer('one')])
  await Promise.all(both)
  expect(shown()).toEqual(['two pending', 'one pending'])
  const late = catchUp()
  await rejectProposal('one')
  await calls[2].answer([offer('one'), offer('two')])
  await late
  expect(shown()).toEqual(['two pending', 'one rejected'])
})

test('a typeface deleted here is not listed again by a list from before', async () => {
  const lists = byHand<unknown>(), all = [{ id: was.project.id, family: 'x' }, { id: 'rota', family: 'rota' }]
  Object.assign(api, { listProjects: lists.call, trash: async () => [gone('rota')], brokenProjects: async () => [], projectUses: async () => [], deleteProject: async () => gone('rota') })
  useStore.setState({ projects: all })
  const older = syncProjects()
  useTrash.setState({ asking: { id: 'rota', family: 'rota' } })
  try {
    await onScreen(createElement(Trash), async (screen) => {
      await press(screen, 'Eliminar «rota»')
      await lists.calls[1].fail()
      await lists.calls[0].answer(all)
      await older
    })
  } finally { useTrash.setState({ asking: null }) }
  expect(useStore.getState().projects.map((p) => p.id)).toEqual([was.project.id])
})

test('one deleted and brought back here is listed, though a list from between the two comes after', async () => {
  const lists = byHand<unknown>(), home = { id: was.project.id, family: 'x' }
  Object.assign(api, { listProjects: lists.call, trash: async () => [], brokenProjects: async () => [], projectUses: async () => [], deleteProject: async () => gone('rota'), untrash: async () => newProject('rota', 'rota') })
  useStore.setState({ projects: [home, { id: 'rota', family: 'rota' }] })
  const older = syncProjects(), listed = () => useStore.getState().projects.map((p) => p.id)
  useTrash.setState({ asking: { id: 'rota', family: 'rota' } })
  try {
    await onScreen(createElement(Trash), async (screen) => {
      await press(screen, 'Eliminar «rota»')
      expect(listed()).toEqual([home.id])
      const back = restore(gone('rota'), false)
      await act(async () => {})
      await lists.calls[2].fail()
      await back
      await lists.calls[1].answer([home])
      await lists.calls[0].answer([home, { id: 'rota', family: 'rota' }])
      await older
    })
  } finally { useTrash.setState({ asking: null }) }
  expect(listed()).toEqual([home.id, 'rota'])
})

test('one recovered here is not broken again by a list from before, and one that came out of the trash broken stays so', async () => {
  const { calls, call } = byHand<unknown>(), home = { id: was.project.id, family: 'x' }
  Object.assign(api, { brokenProjects: call, listProjects: async () => [home], trash: async () => [], repair: async () => ({ from: 1 }), untrash: async () => shut('otra') })
  useStore.setState({ projects: [home] })
  useBroken.setState({ types: [shut('rota')] as never })
  const older = readBroken(), done = repair(brokenType(shut('rota') as never), 1, () => false), back = restore(gone('otra'), false)
  await act(async () => {})
  for (const c of calls.slice(1)) await c.fail()
  await Promise.all([done, back])
  await calls[0].answer([shut('rota')])
  await older
  expect([calls.length, broken()]).toEqual([3, ['otra']])
})

test('one erased here stays erased, though a list that lacked it already was in and one from before comes last', async () => {
  const { calls, call } = byHand<unknown>(), erased = byHand<unknown>()
  Object.assign(api, { trash: call, trashUses: async () => [], erase: erased.call })
  useTrash.setState({ open: true, entries: [gone('una')] })
  void loadTrash()
  void loadTrash()
  try {
    await onScreen(createElement(Trash), async (screen) => {
      await press(screen, 'Eliminar para siempre…')
      await press(screen, 'Eliminar «una» para siempre')
      await calls[0].answer([])
      await erased.calls[0].answer({})
      await calls[2].fail()
      await calls[1].answer([gone('una'), gone('otra')])
      expect(bin()).toEqual(['otra'])
    })
  } finally { useTrash.setState({ open: false }) }
})

test('the list read after a save that failed, which tells what broke, is not undone by one from before', async () => {
  const { lists } = onTable(), trouble = { kind: 'unreadable', why: 'x' }, stop = startBroken()
  try {
    onLetteringEvent('lettering:updated', { projectId: 'p', name: 'otra', rev: 5 })
    useLettering.setState({ dirty: true, failure: { why: 'x', attempt: 1, of: whose(L()) } })
    await lists[1].answer([{ name: 'rotulo', trouble }])
    await lists[0].answer([{ name: 'rotulo', rev: 1 }])
    expect(L().list).toEqual([{ name: 'rotulo', trouble }] as never)
  } finally { stop() }
})

test('a piece saved under another name does not take from the list what a later one brought', async () => {
  const { lists, two } = onTable(), mine = newComposition('rotulo', 'mío'), sent: string[] = []
  Object.assign(api.lettering, { put: async (_: string, comp: { name: string }) => { sent.push(comp.name); if (comp.name === 'rotulo') throw new ApiError(409, null, 'rev'); return { ...comp, rev: 1 } }, get: async () => two })
  useLettering.setState({ comp: mine, saved: null, serverRev: 0, serverMark: null, dirty: true })
  const saving = saveLettering()
  await act(async () => {})
  onLetteringEvent('lettering:updated', { projectId: 'p', name: 'otra', rev: 5 })
  await lists[1].answer([{ name: 'rotulo', rev: 2 }, { name: 'nueva', rev: 1 }])
  await lists[0].answer([{ name: 'rotulo', rev: 2 }])
  await saving
  expect([sent, L().list.map((x) => x.name)]).toEqual([['rotulo', 'rotulo-2'], ['rotulo', 'nueva']])
})

test('what the Criadero proposes does not take from the list what was proposed after it', async () => {
  const { offers } = onTable(), comp = { ...newComposition('rotulo', 'nasqa', { source: { kind: 'liquid' } }), rev: 1 }, kind = letteringKind(comp)
  if (typeof kind === 'string') throw new Error(kind)
  Object.assign(api.lettering, { propose: async () => ({ text: '', data: { proposalId: 'q' } }) })
  useLettering.setState({ comp, saved: comp })
  const made = kind.propose(kind.root, [{ generation: 0, picks: [0], level: 'media' }])
  await act(async () => {})
  onLetteringEvent('lettering:proposal', { projectId: 'p', author: 'designer' })
  await offers[1].answer([{ id: 'q' }, { id: 'r' }])
  await offers[0].answer([{ id: 'q' }])
  expect([(await made).show?.can(), L().proposals.map((p) => p.id)]).toEqual([true, ['q', 'r']])
})

test('the open piece meets the later one of the lab with the next list there is, when the one that was to tell did not come', async () => {
  const { lists, row, two } = onTable(), met = catchUpLettering()
  onLetteringEvent('lettering:updated', { projectId: 'p', name: 'otra', rev: 5 })
  await lists[0].fail()
  await met
  expect(L().serverRev).toBe(1)
  await lists[1].answer(row(2))
  expect([L().serverRev, L().comp?.text]).toEqual([2, two.text])
})

const ids = () => [L().list.map((x) => x.name), L().proposals.map((p) => p.id)]

test('coming back to a typeface, its older list of pieces serves though that of another was read since, and none of another is in view meanwhile', async () => {
  const { lists, offers, row } = onTable(), out = catchUpLettering(), there = loadLettering('q')
  await lists[1].answer([{ name: 'ajena', rev: 1, trouble: 'x' }])
  await offers[1].answer([{ id: 'of-q' }])
  await there
  expect(ids()).toEqual([['ajena'], ['of-q']])
  const back = loadLettering('p')
  expect(ids()).toEqual([[], []])
  await lists[2].fail()
  await offers[2].fail()
  await back
  expect(ids()).toEqual([[], []])
  await lists[0].answer(row(1))
  await offers[0].answer([{ id: 'of-p' }])
  await out
  expect(ids()).toEqual([['rotulo'], ['of-p']])
})

test('a proposal rejected in one typeface is not taken from the list of another, and stays rejected in its own', async () => {
  const { offers, lists } = onTable(), { promise, resolve } = Promise.withResolvers<unknown>()
  Object.assign(api.lettering, { reject: () => promise })
  useLettering.setState({ proposals: [{ id: 'x' }, { id: 'y' }] as never })
  const out = catchUpLettering(), done = rejectLetteringProposal('x'), there = loadLettering('q')
  await act(async () => resolve({}))
  await lists[1].answer([])
  await offers[1].answer([{ id: 'x' }])
  await there
  expect(ids()[1]).toEqual(['x'])
  const back = loadLettering('p')
  for (const o of offers.slice(2)) await o.fail()
  for (const l of lists.slice(2)) await l.fail()
  await Promise.all([back, done])
  await offers[0].answer([{ id: 'x' }, { id: 'y' }])
  await lists[0].answer([])
  await out
  expect(ids()[1]).toEqual(['y'])
})

test('the same for what is proposed for a typeface', async () => {
  const { calls, offer, shown } = proposed(), { promise, resolve } = Promise.withResolvers<unknown>(), had = globalThis.location
  Object.assign(globalThis, { location: { hash: '' } })
  Object.assign(api, { reject: () => promise, getProject: async (id: string) => ({ ...newProject(id, id), rev: 1 }) })
  useStore.setState({ proposals: [{ ...offer('x') }] as never })
  const out = catchUp(), done = rejectProposal('x'), there = openProject('otra')
  await act(async () => {})
  expect(shown()).toEqual([])
  await act(async () => resolve({}))
  await done
  await calls[1].answer([offer('x')])
  await there
  expect(shown()).toEqual(['x pending'])
  const back = openProject('demo')
  await act(async () => {})
  expect(shown()).toEqual([])
  await calls[2].fail()
  await back
  await calls[0].answer([offer('x'), offer('y')])
  await out
  expect(shown()).toEqual(['y pending', 'x rejected'])
  Object.assign(globalThis, { location: had })
})

test('a load that is out when the lab goes lands nowhere once another typeface is open', async () => {
  const { lists, offers, row } = onTable(), out = loadLettering('p')
  useStore.setState({ server: 'connecting' })
  await loadLettering('q')
  expect([L().projectId, L().comp, L().loading, ...ids()]).toEqual(['q', null, false, [], []])
  await lists[0].answer(row(2))
  await offers[0].answer([{ id: 'of-p' }])
  await out
  expect([L().projectId, L().comp, L().loading, ...ids()]).toEqual(['q', null, false, [], []])
})
