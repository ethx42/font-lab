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
  /** The line to the lab opens: its next try first, where one is waiting. */
  line: () => Promise<void>
  /** One turn of the search. */
  look: () => Promise<void>
  /** Something fails as the page is drawn. */
  broke: () => Promise<void>
  /** The moment passes: what the page left for a copy, a save or the next try of its line is done. */
  elapse: () => Promise<void>
  until: (what: string, done: () => boolean) => Promise<void>
}
/** The page's own waits, in milliseconds: its copies (400), its saves (900) and the next try of its line (3000). Held by hand, as its searches are. */
const HELD = [400, 900, 3000]
/** The page as `main.tsx` opens it, whole, with a lab that can go away, and its waits and searches held by hand. */
const withPage = async (run: (page: Page) => Promise<void>) => {
  const g = globalThis as unknown as Record<string, unknown>, names = ['window', 'document', 'location', 'history', 'localStorage', 'setInterval', 'clearInterval', 'setTimeout', 'clearTimeout', 'reportError']
  const had = names.map((k) => [k, Object.getOwnPropertyDescriptor(g, k)] as const), was = { ...api }, wasLettering = { ...api.lettering }, wasDisk = { ...disk }, { error, warn, info, debug } = console
  const { setTimeout: later, clearTimeout: never } = globalThis, held = new Map<unknown, () => void>()
  const searches = new Map<number, () => void>(), kept = new Map<string, unknown>(), window = new EventTarget()
  let n = 0, up = true, now: { onopen?: (() => void) | null; onerror?: (() => void) | null } = {}
  const lab = { doc: marked({ ...newProject('a', 'Alfa'), rev: 1 }, 'm1') as Project, piece }
  const there = () => { if (!up) throw new TypeError('away') }
  Object.assign(g, {
    window, document: Object.assign(new EventTarget(), { documentElement: { dataset: {}, style: { setProperty() {} } }, fonts: { add() {}, delete() {} }, activeElement: null, visibilityState: 'visible', getElementById: () => null, querySelectorAll: () => [] }),
    location: { hash: '#/?p=a&m=glyphs', pathname: '/', search: '', href: 'http://lab/' }, history: { replaceState() {} },
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} }, reportError() {},
    setInterval: (f: () => void) => (searches.set(++n, f), n), clearInterval: (id: number) => void searches.delete(id),
    setTimeout: (f: () => void, ms?: number, ...args: []) => {
      if (!HELD.includes(ms!)) return later(f, ms, ...args)
      const id = { held: ++n }
      return held.set(id, f), id
    },
    clearTimeout: (id: Parameters<typeof never>[0]) => void (held.delete(id) || never(id)),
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
  const turn = (run: () => void = () => {}) => act(async () => { run(); await Bun.sleep(1) })
  const elapse = () => turn(() => { for (const [id, f] of [...held]) if (held.delete(id)) f() })
  // it asks until it is so: a fixed pause falls short on a loaded machine. Past the limit it says what it waited for
  const until = async (what: string, done: () => boolean) => {
    for (const end = Date.now() + 4000; !done(); await turn()) if (Date.now() > end) throw new Error(`still not so: ${what}`)
  }
  S.setState({ booted: false, dirty: false, toasts: [], conflict: null, gestureStart: null, project: newProject('local', 'x') })
  L.setState({ projectId: 'a', comp: piece, saved: piece, serverRev: 1, serverMark: null, dirty: false, copied: null, gestureStart: null, conflict: null, failure: null, error: null })
  let stop = () => {}
  try {
    const opened = openPage()
    stop = opened.stop
    await onScreen(opened.page, async (screen) => {
      await until('the page is open, and its line to the lab', () => st().server === 'online' && st().booted && st().project.id === 'a' && !!now.onopen)
      await run({
        screen, window, kept, lab, elapse, until,
        away: () => act(async () => { up = false; now.onerror?.(); await goOffline() }), back: () => { up = true },
        line: async () => {
          await turn(() => { for (const [id, f] of [...held]) if (held.delete(id)) f() })
          await turn(() => now.onopen?.())
        },
        look: () => turn(() => { for (const f of [...searches.values()]) f() }),
        broke: async () => {
          try { await act(async () => S.setState({ toasts: null as never })) } catch { /* told by whoever drew */ }
          S.setState({ toasts: [] })
          // `act` has drawn all it had to by now: nothing to wait for. A count, since a failure that prints an element prints the whole tree
          expect(screen.all('FOOTER').length).toBe(0)
        },
      })
    })
  } finally {
    stop()
    // what the stop sent ends before the globals are taken back. Nothing is asserted on it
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

test('a page that broke goes on saving: an edit that was waiting, and one that comes later', () => withPage(async ({ lab, broke, elapse, until }) => {
  edit(12)
  await broke()
  await elapse()
  await until('the edit that was waiting is in the lab', () => inLab(lab) === 12 && !st().dirty)
  edit(14)
  await elapse()
  await until('the later edit is in the lab', () => inLab(lab) === 14)
  expect([inLab(lab), st().dirty]).toEqual([14, false])
}))

test('the lab is away, an edit is made, the page breaks, the lab comes back: the edit is in the lab with no reload', () => withPage(async ({ lab, kept, away, back, look, broke, elapse, until }) => {
  await away()
  edit(12)
  await broke()
  await elapse()
  await until('a copy of the edit is pending in this browser', () => pending(kept) === 1)
  expect(inLab(lab)).toBeUndefined()
  back()
  await look()
  await until('the edit is in the lab and no copy of it pending', () => inLab(lab) === 12 && !st().dirty && !pending(kept))
  expect([inLab(lab), st().dirty, pending(kept)]).toEqual([12, false, 0])
}))

for (const breaks of [true, false]) for (const first of ['line', 'look'] as const) test(`a piece edited while the lab was away is in the lab once it is back, ${breaks ? 'the page broken' : 'another view open'}, when the ${first === 'line' ? 'line opens before the search finds it' : 'search finds it before the line opens'}`, () => withPage(async ({ lab, kept, away, back, line, look, broke, elapse, until }) => {
  await away()
  await act(async () => L.getState().edit('Texto', (c) => ({ ...c, text: 'adiós' })))
  if (breaks) await broke()
  // its save has had its moment, with no lab to take it: only the lab's return sends it now
  await elapse()
  back()
  for (const next of first === 'line' ? [line, look] : [look, line]) await next()
  await until('the piece is in the lab and nothing of it pending', () => st().server === 'online' && lab.piece.text === 'adiós' && !L.getState().dirty && !pending(kept))
  expect([st().server, lab.piece.text, L.getState().dirty, pending(kept)]).toEqual(['online', 'adiós', false, 0])
}))

test('a drag in hand as the page breaks is an edit when the pointer is let go', () => withPage(async ({ lab, window, broke, elapse, until }) => {
  S.setState((s) => ({ gestureStart: s.project, project: at(20)(s.project), lastLabel: 'o' }))
  await broke()
  window.dispatchEvent(new Event('pointerup'))
  await elapse()
  await until('the drag is let go and in the lab', () => !st().gestureStart && inLab(lab) === 20)
  expect([!!st().gestureStart, inLab(lab)]).toEqual([false, 20])
}))
