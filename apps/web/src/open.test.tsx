/// <reference types="bun" />
import { newProject, type Project } from '@lab/engine'
import { newComposition, type Composition } from '@lab/lettering'
import { expect, test } from 'bun:test'
import { act } from 'react'
import { api } from './lib/api'
import { disk } from './lib/copies'
import { type Fake, onScreen } from './lib/dom.fixture'
import { listenWith } from './lib/events.fixture'
import { useLettering } from './lib/lettering'
import { marked } from './lib/mark'
import { goOffline } from './lib/persistence'
import { reset } from './lib/state.fixture'
import { useStore } from './lib/store'
import { openPage } from './open'

const S = useStore, st = S.getState, L = useLettering
const at = (lsb: number) => (p: Project): Project => ({ ...p, glyphEdits: { ...p.glyphEdits, o: { ...p.glyphEdits.o, lsb } } })
const edit = (lsb: number) => S.setState((s) => ({ project: at(lsb)(s.project), dirty: true, lastLabel: 'o' }))
const piece: Composition = { ...newComposition('uno', 'hola'), rev: 1 }

type Page = {
  screen: Fake; window: EventTarget; kept: Map<string, unknown>
  lab: { doc: Project; piece: Composition }
  /** The lab goes, and the page knows. */
  away: () => Promise<void>
  /** The lab is there again, and nothing has asked for it yet. */
  back: () => void
  /** The line to the lab opens. */
  line: () => Promise<void>
  /** One turn of the search. */
  look: () => Promise<void>
  /** Something fails as the page is drawn. */
  broke: () => Promise<void>
  wait: (ms?: number) => Promise<void>
}
/** The page as `main.tsx` opens it, whole, with a lab that can go away, and its searches held by hand. */
const withPage = async (run: (page: Page) => Promise<void>) => {
  const g = globalThis as unknown as Record<string, unknown>, names = ['window', 'document', 'location', 'history', 'localStorage', 'setInterval', 'clearInterval', 'reportError']
  const had = names.map((k) => [k, Object.getOwnPropertyDescriptor(g, k)] as const), was = { ...api }, wasLettering = { ...api.lettering }, wasDisk = { ...disk }, { error, warn, info, debug } = console
  const searches = new Map<number, () => void>(), kept = new Map<string, unknown>(), window = new EventTarget()
  let n = 0, up = true, now: { onopen?: (() => void) | null; onerror?: (() => void) | null } = {}
  const lab = { doc: marked({ ...newProject('a', 'Alfa'), rev: 1 }, 'm1') as Project, piece }
  const there = () => { if (!up) throw new TypeError('away') }
  Object.assign(g, {
    window, document: Object.assign(new EventTarget(), { documentElement: { dataset: {}, style: { setProperty() {} } }, fonts: { add() {}, delete() {} }, activeElement: null, visibilityState: 'visible', getElementById: () => null, querySelectorAll: () => [] }),
    location: { hash: '#/?p=a&m=glyphs', pathname: '/', search: '', href: 'http://lab/' }, history: { replaceState() {} },
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} }, reportError() {},
    setInterval: (f: () => void) => (searches.set(++n, f), n), clearInterval: (id: number) => void searches.delete(id),
  })
  Object.assign(console, { error() {}, warn() {}, info() {}, debug() {} })
  Object.assign(api, {
    health: async () => (there(), { ok: true }), listProjects: async () => (there(), [{ id: 'a', family: 'Alfa', rev: lab.doc.rev }]), getProject: async () => (there(), lab.doc),
    putProject: async (p: Project) => { there(); const rev = lab.doc.rev + 1; lab.doc = marked({ ...p, rev }, `m${rev}`); return { rev, mark: `m${rev}` } },
    proposals: async () => [], preview: async () => { throw new Error('none') }, agentStatus: async () => ({ available: false, roles: [] }), trash: async () => [],
  })
  Object.assign(api.lettering, {
    list: async () => (there(), [{ name: 'uno', text: lab.piece.text, source: lab.piece.source, finish: 'mono', rev: lab.piece.rev ?? 0 }]), proposals: async () => [], get: async () => (there(), structuredClone(lab.piece)),
    put: async (_: string, c: Composition) => (there(), (lab.piece = { ...c, rev: (lab.piece.rev ?? 0) + 1 })),
  })
  Object.assign(disk, { get: async (k: string) => kept.get(k), put: async (k: string, v: unknown) => void kept.set(k, v), drop: async (k: string) => void kept.delete(k), all: async (p: string) => [...kept].filter(([k]) => k.startsWith(p)), alive: async () => null })
  const deaf = listenWith(class { constructor() { now = this as never } addEventListener() {} close() {} })
  const wait = (ms = 30) => act(async () => void (await Bun.sleep(ms)))
  S.setState({ booted: false, dirty: false, toasts: [], conflict: null, gestureStart: null, project: newProject('local', 'x') })
  L.setState({ projectId: 'a', comp: piece, saved: piece, serverRev: 1, serverMark: null, dirty: false, copied: null, gestureStart: null, conflict: null, failure: null, error: null })
  let stop = () => {}
  try {
    const opened = openPage()
    stop = opened.stop
    await onScreen(opened.page, async (screen) => {
      await wait()
      await run({
        screen, window, kept, lab, wait,
        away: () => act(async () => { up = false; now.onerror?.(); await goOffline() }), back: () => { up = true },
        line: () => act(async () => { now.onopen?.(); await Bun.sleep(30) }), look: () => act(async () => { for (const f of [...searches.values()]) f(); await Bun.sleep(30) }),
        broke: async () => {
          try { await act(async () => S.setState({ toasts: null as never })) } catch { /* told by whoever drew */ }
          S.setState({ toasts: [] })
          await wait()
          expect(screen.all('FOOTER')).toEqual([])
        },
      })
    })
  } finally {
    stop()
    await Bun.sleep(20)
    deaf()
    Object.assign(api, was); Object.assign(api.lettering, wasLettering); Object.assign(disk, wasDisk); Object.assign(console, { error, warn, info, debug })
    for (const [k, d] of had) d ? Object.defineProperty(g, k, d) : Reflect.deleteProperty(g, k)
    reset(S, { toasts: [], dirty: false, gestureStart: null, conflict: null, booted: false })
    reset(L, { projectId: null, comp: null, saved: null, serverRev: 0, serverMark: null, list: [], past: [], future: [], gestureStart: null, dirty: false, saving: false, conflict: null, error: null, failure: null })
  }
}
const inLab = (lab: Page['lab']) => lab.doc.glyphEdits.o?.lsb
const pending = (kept: Page['kept']) => [...kept.keys()].filter((k) => /^(open|pieza)\//.test(k)).length

test('a page that broke goes on saving: an edit that was waiting, and one that comes later', () => withPage(async ({ lab, broke, wait }) => {
  edit(12)
  await broke()
  await wait(1000)
  expect(inLab(lab)).toBe(12)
  edit(14)
  await wait(1000)
  expect([inLab(lab), st().dirty]).toEqual([14, false])
}))

test('the lab is away, an edit is made, the page breaks, the lab comes back: the edit is in the lab with no reload', () => withPage(async ({ lab, kept, away, back, look, broke, wait }) => {
  await away()
  edit(12)
  await broke()
  await wait(500)
  expect([inLab(lab), pending(kept)]).toEqual([undefined, 1])
  back()
  await look()
  expect([inLab(lab), st().dirty, pending(kept)]).toEqual([12, false, 0])
}))

for (const breaks of [true, false]) for (const first of ['line', 'look'] as const) test(`a piece edited while the lab was away is in the lab once it is back, ${breaks ? 'the page broken' : 'another view open'}, when the ${first === 'line' ? 'line opens before the search finds it' : 'search finds it before the line opens'}`, () => withPage(async ({ lab, kept, away, back, line, look, broke, wait }) => {
  await away()
  await act(async () => L.getState().edit('Texto', (c) => ({ ...c, text: 'adiós' })))
  if (breaks) await broke()
  // the line tries again by itself
  await wait(3200)
  back()
  for (const next of first === 'line' ? [line, look] : [look, line]) await next()
  await wait(100)
  expect([st().server, lab.piece.text, L.getState().dirty, pending(kept)]).toEqual(['online', 'adiós', false, 0])
}))

test('a drag in hand as the page breaks is an edit when the pointer is let go', () => withPage(async ({ lab, window, broke, wait }) => {
  S.setState((s) => ({ gestureStart: s.project, project: at(20)(s.project), lastLabel: 'o' }))
  await broke()
  window.dispatchEvent(new Event('pointerup'))
  await wait(1000)
  expect([!!st().gestureStart, inLab(lab)]).toEqual([false, 20])
}))
