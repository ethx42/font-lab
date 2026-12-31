import { afterEach, beforeEach, expect, test } from 'bun:test'
import { newProject } from '@lab/engine'
import { newComposition } from '@lab/lettering'
import { act, createElement } from 'react'
import { Encargos } from '../components/Encargos'
import { acceptProposal, copyText, rejectProposal } from './actions'
import { api, ApiError } from './api'
import { disk } from './copies'
import { Fake, onScreen } from './dom.fixture'
import { leavePiece, rejectLetteringProposal, switchProject, useLettering } from './lettering'
import type { About } from './messages'
import { goOffline, stopListening } from './persistence'
import { keepSketch, useSketch } from './sketch'
import { useStore, type Toast } from './store'

const S = useStore.getState, real = { ...api }, kept = { ...disk }, open = { ...newProject('a', 'Alfa'), rev: 1 }
const had = { location: 'location' in globalThis, history: 'history' in globalThis }
beforeEach(() => {
  Object.assign(globalThis, { location: { hash: '' }, history: { replaceState() {} } })
  Object.assign(disk, { get: async () => undefined, all: async () => [], put: async () => {}, drop: async () => {}, read: async (keys: string[]) => keys.map(() => undefined), write: async () => {} })
  useStore.setState({ project: open, saved: open, dirty: false, conflict: null, readOnly: false, server: 'online', booted: true, toasts: [], proposals: [{ id: 'p1', title: 'T', status: 'pending' }] as never })
})
afterEach(() => {
  Object.assign(api, real)
  Object.assign(disk, kept)
  stopListening()
  for (const k of ['location', 'history'] as const) if (!had[k]) delete (globalThis as Record<string, unknown>)[k]
})

/** What is said of a thing when it fails, and that nothing of it is left once it goes well without a word. */
const SILENT: { name: string; about: About; route: Partial<Record<keyof typeof api, unknown>>; ask: () => Promise<unknown> }[] = [
  { name: 'accepting a proposal of the typeface', about: 'proposal:p1', route: { accept: async () => ({ project: { ...open, rev: 2 } }) }, ask: () => acceptProposal('p1') },
  { name: 'rejecting one', about: 'proposal:p1', route: { reject: async () => ({}) }, ask: () => rejectProposal('p1') },
  { name: 'rejecting one of a piece', about: 'proposal:l1', route: { lettering: { ...api.lettering, reject: async () => ({}) } }, ask: () => rejectLetteringProposal('l1') },
  { name: 'opening a typeface', about: 'open:b', route: { getProject: async () => ({ ...newProject('b', 'Beta'), rev: 1 }), proposals: async () => [] }, ask: () => switchProject('b') },
]
for (const { name, about, route, ask } of SILENT)
  test(`${name}: once it goes well, what was said of the failure is gone`, async () => {
    const no = async () => { throw new ApiError(500, {}, 'cortado') }
    Object.assign(api, Object.fromEntries(Object.keys(route).map((k) => [k, k === 'lettering' ? { ...api.lettering, reject: no } : no])))
    await ask()
    expect(S().toasts.map((t) => [t.about, t.tone])).toEqual([[about, 'error']])
    Object.assign(api, route)
    await ask()
    expect(S().toasts).toEqual([])
  })

test('«reconectado» is no longer said once the lab is away again', async () => {
  S().toast({ about: 'lab', text: 'Servidor disponible: reconectado.' })
  await goOffline()
  expect(S().toasts).toEqual([])
})

const failures = () => S().toasts.map((t) => [t.about, t.tone])

test('a piece that could not be left is no longer said once it can', async () => {
  const comp = newComposition('rotulo', 'Hamburgo'), was = useLettering.getState()
  let fails = true
  Object.assign(api, { lettering: { ...api.lettering, put: async () => { if (fails) throw new ApiError(400, {}, 'no'); return { ...comp, rev: 2 } } } })
  useLettering.setState({ projectId: 'a', comp, saved: null, dirty: true, saving: false, conflict: null, serverRev: 1, past: [], future: [], gestureStart: null })
  try {
    expect(await leavePiece()).toBe(false)
    expect(failures()).toEqual([['leave:["a","rotulo"]', 'error']])
    fails = false
    expect(await leavePiece()).toBe(true)
    expect(S().toasts).toEqual([])
  } finally { useLettering.setState(was, true) }
})

test('leaving a piece does not take away what was said of one by the same name in another typeface', async () => {
  const comp = newComposition('rotulo', 'Hamburgo'), was = useLettering.getState()
  let fails = true
  Object.assign(api, { lettering: { ...api.lettering, put: async () => { if (fails) throw new ApiError(400, {}, 'no'); return { ...comp, rev: 2 } } } })
  const under = (projectId: string) => useLettering.setState({ projectId, comp, saved: null, dirty: true, saving: false, conflict: null, serverRev: 1, past: [], future: [], gestureStart: null })
  try {
    under('a')
    expect(await leavePiece()).toBe(false)
    fails = false
    under('b')
    expect(await leavePiece()).toBe(true)
    expect(S().toasts.map((t) => t.tone)).toEqual(['error'])
    under('a')
    expect(await leavePiece()).toBe(true)
    expect(S().toasts).toEqual([])
  } finally { useLettering.setState(was, true) }
})

test('a copy in one typeface does not take away the copy that failed in another', async () => {
  const had = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
  let fails = true
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async () => { if (fails) throw new Error('no') } } })
  const copy = (id: string) => (useStore.setState({ project: { ...open, id } }), copyText('x', 'CSS'))
  const tones = () => S().toasts.map((t) => t.tone)
  try {
    await copy('a')
    fails = false
    await copy('b')
    expect(tones()).toEqual(['error', undefined])
    await copy('a')
    expect(tones()).not.toContain('error')
  } finally { had ? Object.defineProperty(navigator, 'clipboard', had) : Reflect.deleteProperty(navigator, 'clipboard') }
})

/** A browser's storage of sketches that refuses while `fails` says so. */
const storage = (fails: () => boolean) => {
  const answered = () => {
    const q: { onsuccess?: () => void; onerror?: () => void; error: Error } = { error: new Error('lleno') }
    setTimeout(() => (fails() ? q.onerror! : q.onsuccess!)())
    return q
  }
  return { open: () => { const q: { onsuccess?: () => void; result: object } = { result: { transaction: () => ({ objectStore: () => ({ put: answered, delete: answered }) }) } }; setTimeout(() => q.onsuccess!()); return q } }
}
test('a sketch that could not be kept is no longer said once it is', async () => {
  const had = Object.getOwnPropertyDescriptor(globalThis, 'indexedDB'), tick = () => new Promise((done) => setTimeout(done, 10))
  let fails = true
  Object.defineProperty(globalThis, 'indexedDB', { configurable: true, value: storage(() => fails) })
  useSketch.setState({ key: 'a/n', sketch: null })
  try {
    keepSketch()
    await tick()
    expect(failures()).toEqual([['sketch:a/n', 'error']])
    fails = false
    keepSketch()
    await tick()
    expect(S().toasts).toEqual([])
  } finally {
    useSketch.setState({ key: '', sketch: null })
    had ? Object.defineProperty(globalThis, 'indexedDB', had) : Reflect.deleteProperty(globalThis, 'indexedDB')
  }
})

test('a letter that could not be asked for is no longer said once it is', async () => {
  const comp = newComposition('rotulo', 'Hamburgo', { source: { kind: 'liquid' } }), asked = { char: 'ñ', status: 'pedido', pieces: ['rotulo'] }
  let fails = true
  Object.assign(api, { lettering: { ...api.lettering, encargos: async () => [asked], markEncargo: async () => { if (fails) throw new Error('no'); return [asked] } } })
  await onScreen(createElement(Encargos, { comp, missing: [] }), async (screen: Fake) => {
    const flip = () => {
      const button = screen.all('BUTTON')[0]! as unknown as Record<string, { onClick: () => void }>
      return act(async () => button[Object.keys(button).find((k) => k.startsWith('__reactProps$'))!]!.onClick())
    }
    await flip()
    expect(failures()).toEqual([['order:liquid/ñ', 'error']])
    fails = false
    await flip()
    expect(S().toasts).toEqual([])
  })
})

/** The same numbers on every run. */
const numbers = (seed: number) => (n: number) => ((seed = (seed * 48271) % 2147483647), seed % n)

test('messages at random: never two about one thing but a failure after what is not one, and none goes unless one about the same thing came', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const pick = numbers(seed)
    useStore.setState({ toasts: [] })
    for (let step = 0; step < 30; step++) {
      const about = ([undefined, 'copy:a', 'copy:b', 'trash:c'] as const)[pick(4)], tone = ([undefined, 'agent', 'error'] as const)[pick(3)]
      const before = S().toasts
      S().toast({ text: `Aviso ${pick(3)}.`, ...(about && { about }), ...(tone && { tone }), ...(!pick(3) && { action: { label: 'Deshacer', can: () => true, run: () => {} } }), ...(!pick(5) && { keep: true as const }) })
      const after = S().toasts, mine = after.at(-1)!
      // said by nobody, a message is about its own words, and one with a button about itself
      const subject = (t: Toast) => t.about ?? (t.action ? t.id : `${t.tone ?? ''} ${t.text}`)
      const failed = (t: Toast) => t.tone === 'error'
      expect(before.filter((t) => !after.includes(t)).filter((t) => subject(t) !== subject(mine) || (failed(mine) && !failed(t)))).toEqual([])
      expect(after.filter((t) => t !== mine && subject(t) === subject(mine)).filter((t) => !failed(mine) || failed(t))).toEqual([])
    }
  }
})

test('an offer must say whether it can still do its work: leaving `can` out is an error of types', () => {
  // @ts-expect-error `always` is the word for one that nothing can end
  const without: Toast['action'] = { label: 'Deshacer', run: () => {} }
  expect(without).toBeDefined()
})
