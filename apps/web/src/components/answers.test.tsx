/// <reference types="bun" />
import { afterEach, expect, test } from 'bun:test'
import { newComposition } from '@lab/lettering'
import { act, createElement, useState } from 'react'
import { api } from '../lib/api'
import { checkAgent } from '../lib/actions'
import { readBroken, useBroken } from '../lib/damaged'
import { fieldOf, onScreen, type Fake } from '../lib/dom.fixture'
import { useLettering } from '../lib/lettering'
import { useStore } from '../lib/store'
import Release from '../modes/Release'
import { AgentPanel } from './AgentPanel'
import { Encargos } from './Encargos'
import { loadTrash, useTrash } from './Trash'

const real = { ...api }, was = useStore.getState()
afterEach(() => { Object.assign(api, real); useStore.setState(was, true); useBroken.setState({ types: [] }); useTrash.setState({ entries: [] }) })

/** A call of the lab answered by hand, in any order. */
const byHand = <T,>() => {
  const calls: { args: unknown[]; answer: (v: T) => Promise<void>; fail: () => Promise<void> }[] = []
  const call = (...args: unknown[]) => new Promise<T>((done, no) => calls.push({ args, answer: (v) => act(async () => done(v)), fail: () => act(async () => no(new Error('no'))) }))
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

test('a letter dropped while a newer list was read, which may be from before, is asked about again', async () => {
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
    expect(lists.slice(2).map((l) => l.args)).toEqual([['organic']])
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
  const late = [loadTrash(), (useTrash.setState({ entries: [] }), loadTrash())]
  await calls[3].fail()
  await calls[2].answer([gone('una')])
  expect([bin(), await Promise.all(late)]).toEqual([[], [true, false]])
  // and one that got no answer does not hold back the one before it
  const again = [loadTrash(), loadTrash()]
  await calls[5].fail()
  await calls[4].answer([gone('otra')])
  expect([bin(), await Promise.all(again)]).toEqual([['otra'], [true, false]])
})
