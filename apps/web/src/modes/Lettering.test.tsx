/// <reference types="bun" />
import { afterAll, afterEach, beforeAll, expect, test } from 'bun:test'
import { newProject } from '@lab/engine'
import { newComposition, type Composition } from '@lab/lettering'
import { act, createElement, type ReactElement } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'
import { Toasts } from '../components/Chrome'
import { LetterRail } from '../components/LetterRail'
import { api } from '../lib/api'
import { useCriadero } from '../lib/criadero'
import { letteringKind } from '../lib/criadero-lettering'
import { forgetFont, loadLettering, useLettering, type StageRender } from '../lib/lettering'
import { useStore } from '../lib/store'
import { onLetteringEvent } from '../lib/lettering'
import { keepsItsSaves } from '../lib/saves.fixture'
import { catchUp } from '../lib/persistence'
import { Lettering, LetteringView } from './Lettering'

const stores = [useStore, useLettering, useCriadero] as unknown as { getState: () => object; getInitialState: () => object; setState: (s: object, replace: true) => void }[]
const untouched = stores.map((s) => ({ state: s.getState(), initial: { ...s.getInitialState() } }))
const { getProject } = api
let forgetSaves = () => {}
// no typeface is ever read here: the reads this file starts are dropped with it
beforeAll(() => { api.getProject = () => new Promise(() => {}); forgetSaves = keepsItsSaves() })
afterEach(() => stores.forEach((s, i) => (Object.assign(s.getInitialState(), untouched[i].initial), s.setState(untouched[i].state, true))))
afterAll(() => (Object.assign(api, { getProject }), forgetSaves(), ['demo', 'espina'].forEach(forgetFont)))

/** The markup of the piece on screen, in a lab that lists `listed` (none: the list is not read yet) with «espina» open. */
const show = (comp: Composition, listed: string[], element: ReactElement = createElement(LetteringView, { comp })) => {
  useStore.setState({ server: 'online', project: newProject('espina', 'Espina'), projects: listed.map((id) => ({ id, family: `Familia ${id}` })) })
  useLettering.setState({ comp, stage: null, previewProposal: null, list: [] })
  // a render without a document reads what a store started with: it starts with this
  for (const s of stores) Object.assign(s.getInitialState(), s.getState())
  const had = Object.getOwnPropertyDescriptor(globalThis, 'window')
  Object.assign(globalThis, { window: {} })
  try {
    return renderToStaticMarkup(element)
  } finally {
    had ? Object.defineProperty(globalThis, 'window', had) : Reflect.deleteProperty(globalThis, 'window')
  }
}
const buttons = (html: string) => [...html.matchAll(/<button([^>]*)>(.*?)<\/button>/gs)].map(([, attrs, inside]) => ({ label: inside.replace(/<[^>]*>/g, '').trim(), off: attrs.includes(' disabled=""'), title: attrs.match(/ title="([^"]*)"/)?.[1] }))
const chosen = (html: string) => [...html.matchAll(/<option value="([^"]*)" selected="">([^<]*)<\/option>/g)].map(([, value, label]) => [value, label])
const NEEDING = ['Ver tipografía', 'Criadero', 'SVG', 'PNG', 'PDF']

const SOURCE = 'Esta pieza toma sus letras de “demo”, que no está en el laboratorio. Si la eliminaste, recupérala desde la Papelera.'
const CAPTION = 'El pie de esta pieza usa “demo”, que no está en el laboratorio. Si la eliminaste, recupérala desde la Papelera.'
const lettered = newComposition('rotulo', 'Hamburgo', { source: { kind: 'font', project: 'demo' } })
const captioned = newComposition('naswa', 'nano', { source: { kind: 'liquid' }, liquid: { caption: { font: 'demo' } } })

test('the stage says which typeface is missing, in place of the picture and of any skeleton', () => {
  for (const [comp, says] of [[lettered, SOURCE], [captioned, CAPTION]] as const) {
    const html = show(comp, ['espina'])
    expect(html).toMatch(new RegExp(`<div[^>]*role="status"[^>]*><p>${says}</p></div>`))
    expect([html.includes('lt-canvas'), html.includes('class="skel"')]).toEqual([false, false])
    expect(show(comp, ['espina'], createElement(LetterRail))).not.toContain('class="skel"')
  }
})

test('every control that needs the letters is disabled and says why; text and seed stay', () => {
  for (const [comp, says, needing] of [[lettered, SOURCE, NEEDING], [captioned, CAPTION, [...NEEDING.slice(1), 'Convertir en tipografía…']]] as const) {
    const all = buttons(show(comp, ['espina']))
    expect(all.filter((b) => needing.includes(b.label)).map((b) => [b.label, b.off, b.title]).sort()).toEqual(needing.map((label) => [label, true, says]).sort())
    expect(all.find((b) => b.label === String(comp.seed))?.off).toBe(false)
    expect(show(comp, ['espina'])).not.toMatch(/<input[^>]*disabled/)
    // nor do R and C open a litter: the Criadero answers with the sentence
    expect(letteringKind(comp)).toBe(says)
  }
})

test('the typeface select keeps the id the piece has, and says it is not there', () => {
  expect(chosen(show(lettered, ['espina'])).slice(1, 2)).toEqual([['demo', 'demo (no está en el laboratorio)']])
  // before the list is read the id is all that is known
  expect(chosen(show(lettered, [])).slice(1, 2)).toEqual([['demo', 'demo']])
  expect(chosen(show(lettered, ['demo', 'espina'])).slice(1, 2)).toEqual([['demo', 'Familia demo']])
})

test('nothing is called missing while the list is unread, nor of the open typeface', () => {
  const open = [
    newComposition('propia', 'nano', { source: { kind: 'font', project: 'espina' } }),
    newComposition('pie-propio', 'nano', { source: { kind: 'liquid' }, liquid: { caption: { font: 'espina' } } }),
  ]
  // the open one may be newer than the list: it is missing from it here
  for (const [comp, listed] of [[lettered, []], [captioned, []], [open[0], ['otra']], [open[1], ['otra']]] as const) {
    const html = show(comp, [...listed])
    expect(html).toContain('lt-canvas')
    expect(html).not.toContain('no está en el laboratorio')
    expect(buttons(html).filter((b) => /^(SVG|PNG|PDF|Ver tipografía)$/.test(b.label) && b.off)).toEqual([])
    expect(String(letteringKind(comp))).not.toContain('no está en el laboratorio')
  }
})

/** What holds the focus in it: none, as on the body. */
let focused: Fake | null = null
/** Just enough of a document for React to keep a tree in: the markup above is drawn once, this one stays and changes. */
class Fake {
  childNodes: Fake[] = []
  parentNode: Fake | null = null
  attributes: Record<string, string> = {}
  style = { setProperty() {} }
  nodeValue = ''
  ownerDocument = { nodeType: 9, createElement: (tag: string) => new Fake(tag), createElementNS: (_: string, tag: string) => new Fake(tag), createTextNode: (text: string) => Object.assign(new Fake('#text', 3), { nodeValue: text }), addEventListener() {}, get activeElement() { return focused }, defaultView: { HTMLIFrameElement: class {}, document: { activeElement: null } } }
  namespaceURI = 'http://www.w3.org/1999/xhtml'
  nodeName: string
  tagName: string
  constructor(tag: string, readonly nodeType = 1) { this.nodeName = this.tagName = tag.toUpperCase() }
  get firstChild() { return this.childNodes[0] ?? null }
  get textContent(): string { return this.nodeType === 3 ? this.nodeValue : this.childNodes.length ? this.childNodes.map((c) => c.textContent).join('') : this.nodeValue }
  set textContent(text: string) { this.childNodes = []; this.nodeValue = text }
  get options() { return this.all('OPTION') }
  all(tag: string): Fake[] { return this.childNodes.flatMap((c) => [...(c.nodeName === tag ? [c] : []), ...c.all(tag)]) }
  appendChild(child: Fake) { return this.insertBefore(child, null) }
  insertBefore(child: Fake, before: Fake | null) {
    child.parentNode?.removeChild(child)
    this.childNodes.splice(before ? this.childNodes.indexOf(before) : this.childNodes.length, 0, child)
    child.parentNode = this
    return child
  }
  // as in a page: the focus of what is taken out falls away
  removeChild(child: Fake) {
    if (focused && (focused === child || child.holds(focused))) focused = null
    this.childNodes.splice(this.childNodes.indexOf(child), 1)
    child.parentNode = null
    return child
  }
  holds(node: Fake): boolean { return this.childNodes.some((c) => c === node || c.holds(node)) }
  focus() { focused = this }
  setAttribute(name: string, value: unknown) { this.attributes[name] = String(value) }
  removeAttribute(name: string) { delete this.attributes[name] }
  addEventListener() {}
  removeEventListener() {}
  // where the drawing is on the page: canvas pixels and the page's are the same
  getScreenCTM() { return { inverse: () => ({}) } }
}
/** The handlers React holds for an element: what a pointer on it would run. */
const on = (node: Fake) => (node as unknown as Record<string, Record<string, (e: object) => void>>)[Object.keys(node).find((k) => k.startsWith('__reactProps$'))!]
const pointer = (x: number, buttons: number) => ({ clientX: x, clientY: 0, buttons, pointerId: 1, stopPropagation() {} })
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))
/** Once React has done what it was asked. Its scheduler takes its turns with `setImmediate`, in the order they were asked for. A wait
 * by the clock is no wait for React: on a busy machine the timer comes due first, and the screen is read undrawn, or `window` goes
 * from under a turn still to run. */
const drained = async () => {
  for (let i = 0; i < 10; i++) await new Promise((r) => setImmediate(r))
}
/** `element` on screen, in the lab of `show`, for as long as `run` takes; `lists` is the lab telling of a new list. */
const mounted = async (element: ReactElement, comp: Composition, listed: string[], run: (screen: Fake, lists: (ids: string[]) => Promise<void>) => Promise<void>) => {
  show(comp, listed, createElement('p'))
  const had = ['window', 'ResizeObserver'].map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)] as const)
  Object.assign(globalThis, { window: { addEventListener() {}, removeEventListener() {} }, ResizeObserver: class { observe() {} disconnect() {} } })
  const screen = new Fake('div'), root = createRoot(screen as never)
  try {
    root.render(element)
    await drained()
    await run(screen, async (ids) => (useStore.setState({ projects: ids.map((id) => ({ id, family: id })) }), await drained()))
  } finally {
    root.unmount()
    await drained()
    for (const [name, was] of had) was ? Object.defineProperty(globalThis, name, was) : Reflect.deleteProperty(globalThis, name)
  }
}
const DRAWN_ALREADY = 'Esta pieza toma sus letras de una fuente ya dibujada, y el Criadero cría letras que se dibujan aquí: Orgánico (pincel) o Líquida.'
const mono: Composition = { ...lettered, finish: { ...lettered.finish, kind: 'mono' } }

test('the Criadero button says why, and says the other thing when the list changes under it', () =>
  mounted(createElement(LetteringView, { comp: mono }), mono, ['demo', 'espina'], async (screen, lists) => {
    const says = () => screen.all('BUTTON').find((b) => b.textContent.trim() === 'Criadero')?.attributes.title
    expect(says()).toBe(DRAWN_ALREADY)
    await lists(['espina'])
    expect(says()).toBe(SOURCE)
    await lists(['demo', 'espina'])
    expect(says()).toBe(DRAWN_ALREADY)
  }))

test('so does an open Criadero', () => {
  useCriadero.setState({ open: 'lettering' })
  return mounted(createElement(Lettering), mono, ['demo', 'espina'], async (screen, lists) => {
    const says = () => screen.all('P').map((p) => p.textContent)
    expect(says()).toEqual([DRAWN_ALREADY])
    await lists(['espina'])
    expect(says()).toEqual([SOURCE])
    await lists(['demo', 'espina'])
    expect(says()).toEqual([DRAWN_ALREADY])
  })
})

test('an open Criadero breeds with the caption typeface as the list last told of it, and is not made again for anything else', () => {
  useCriadero.setState({ open: 'lettering' })
  // no litter is drawn here: the frame it waits for never comes
  const had = Object.getOwnPropertyDescriptor(globalThis, 'requestAnimationFrame')
  Object.assign(globalThis, { requestAnimationFrame: () => 0, cancelAnimationFrame: () => {} })
  return mounted(createElement(Lettering), captioned, ['demo', 'espina'], async () => {
    const dated = async (demo: string, otra: string) => {
      useStore.setState({ projects: [{ id: 'demo', family: 'demo', updatedAt: demo }, { id: 'espina', family: 'espina' }, { id: 'otra', family: 'otra', updatedAt: otra }] })
      await drained()
      return useCriadero.getState().kind!
    }
    const before = await dated('2026-01-01', '2026-01-01')
    expect((await dated('2026-01-01', '2026-02-02')).skin).toBe(before.skin)
    const after = await dated('2026-02-02', '2026-02-02')
    expect(after.skin).not.toBe(before.skin)
    useStore.setState({ server: 'offline', saveError: 'x' })
    await drained()
    expect(useCriadero.getState().kind).toBe(after)
  }).finally(() => (had ? Object.defineProperty(globalThis, 'requestAnimationFrame', had) : Reflect.deleteProperty(globalThis, 'requestAnimationFrame')))
})

test('an open Criadero follows the open typeface and the piece', () => {
  useCriadero.setState({ open: 'lettering' })
  const had = Object.getOwnPropertyDescriptor(globalThis, 'requestAnimationFrame')
  Object.assign(globalThis, { requestAnimationFrame: () => 0, cancelAnimationFrame: () => {} })
  const own: Composition = { ...captioned, liquid: { ...captioned.liquid!, caption: { ...captioned.liquid!.caption!, font: 'espina' } } }
  return mounted(createElement(Lettering), own, ['demo', 'espina'], async () => {
    const kind = () => useCriadero.getState().kind!
    const before = kind().skin, { project } = useStore.getState()
    // as an agent's change to it arrives
    useStore.setState({ project: { ...project, rev: (project.rev ?? 0) + 1 } })
    await drained()
    expect(kind().skin).not.toBe(before)
    useLettering.setState({ comp: { ...own, finish: { ...own.finish, background: '#123456' } } })
    await drained()
    expect(kind().background).toBe('#123456')
  }).finally(() => (had ? Object.defineProperty(globalThis, 'requestAnimationFrame', had) : Reflect.deleteProperty(globalThis, 'requestAnimationFrame')))
})

test('the column of letters stops waiting when the typeface leaves the list, and waits again when it is back', () =>
  mounted(createElement(LetterRail), mono, ['demo', 'espina'], async (screen, lists) => {
    const waiting = () => screen.all('SPAN').filter((s) => s.attributes.class === 'skel').length
    expect(waiting()).toBe(1)
    await lists(['espina'])
    expect(waiting()).toBe(0)
    await lists(['demo', 'espina'])
    expect(waiting()).toBe(1)
  }))

/** The view of the piece as the store has it, which is what the app hands it. */
const OnScreen = () => createElement(LetteringView, { comp: useLettering((s) => s.comp)! })
/** A liquid piece on screen with its letters drawn: the worker answers at once, the letter of index 0 being 100 canvas pixels to the em. */
const dragged = async (run: (screen: Fake, lists: (ids: string[]) => Promise<void>) => Promise<void>) => {
  const comp = newComposition('arrastre', 'nn', { source: { kind: 'liquid' }, liquid: { caption: { font: 'demo' } }, finish: { kind: 'mono' } })
  const quad = [0, 1, 2, 3].map((i) => ({ x: i, y: 0 })), box = { x0: 0, y0: 0, x1: 1, y1: 1 }
  const drawn = { svg: '<svg/>', letters: [{ index: 0, char: 'n', quad, box }], chars: ['n', 'n'], unit: 0.1, ms: 1 } as unknown as StageRender
  const { Worker } = globalThis, read = api.getProject
  globalThis.Worker = class {
    onmessage?: (m: { data: StageRender }) => void
    postMessage() { queueMicrotask(() => this.onmessage?.({ data: drawn })) }
  } as never
  Object.assign(globalThis, { DOMPoint: class { constructor(public x: number, public y: number) {} matrixTransform() { return this } } })
  api.getProject = async (id) => newProject(id, 'Lab Sans')
  forgetFont('demo')
  try {
    await mounted(createElement(OnScreen), comp, ['demo', 'espina'], async (screen, lists) => (await drawnOn(screen), run(screen, lists)))
  } finally {
    Object.assign(globalThis, { Worker })
    Reflect.deleteProperty(globalThis, 'DOMPoint')
    api.getProject = read
  }
}
/** Until it is so, or for five seconds: what follows says which. A drawing takes as long as the machine takes. */
const until = async (done: () => boolean) => {
  for (const end = Date.now() + 5000; !done() && Date.now() < end; ) await sleep(5)
}
/** The letters are on the stage: there is something to take hold of. */
const drawnOn = (screen: Fake) => until(() => screen.all('POLYGON').length > 0)
const letter = () => useLettering.getState().comp!.letters[0]?.dx ?? 0
const gesture = () => useLettering.getState().gestureStart

test('a drag cut short by the typeface leaving the lab is over: one step to undo, and the pointer moves nothing after', () =>
  dragged(async (screen, lists) => {
    on(screen.all('POLYGON')[0]).onPointerDown(pointer(0, 1))
    on(screen.all('SVG').find((n) => n.attributes.class === 'lt-hit')!).onPointerMove(pointer(10, 1))
    expect([letter(), gesture() !== null]).toEqual([0.1, true])
    // the drawing leaves the page: no release is heard
    await lists(['espina'])
    await until(() => !screen.all('POLYGON').length)
    expect(screen.all('POLYGON')).toEqual([])
    expect([letter(), gesture(), useLettering.getState().past.length, useLettering.getState().dirty]).toEqual([0.1, null, 1, true])
    await lists(['demo', 'espina'])
    await drawnOn(screen)
    on(screen.all('SVG').find((n) => n.attributes.class === 'lt-hit')!).onPointerMove(pointer(50, 0))
    on(screen.all('SVG').find((n) => n.attributes.class === 'lt-hit')!).onPointerMove(pointer(60, 1))
    expect([letter(), gesture(), useLettering.getState().past.length]).toEqual([0.1, null, 1])
  }))

test('a move with no button held is a release that was not heard: nothing moves, and what was dragged is kept', () =>
  dragged(async (screen) => {
    const hit = () => on(screen.all('SVG').find((n) => n.attributes.class === 'lt-hit')!)
    on(screen.all('POLYGON')[0]).onPointerDown(pointer(0, 1))
    hit().onPointerMove(pointer(10, 1))
    hit().onPointerMove(pointer(50, 0))
    hit().onPointerMove(pointer(60, 1))
    expect([letter(), gesture(), useLettering.getState().past.length]).toEqual([0.1, null, 1])
  }))

test('the message of an agent’s save keeps its «Deshacer» while that save is the last step, and stays without it after', () =>
  mounted(createElement(Toasts), mono, ['espina'], async (screen) => {
    const has = () => [screen.textContent.includes('actualizó'), screen.all('BUTTON').some((b) => b.textContent === 'Deshacer')], { lettering } = api
    const typeface = useStore.getState().project, get = lettering.get, list = lettering.list, revision = api.revision
    try {
      useStore.setState({ toasts: [], past: [], serverRev: 1 })
      useLettering.setState({ projectId: 'espina', serverRev: 1, past: [], future: [], dirty: false })
      api.getProject = async () => ({ ...typeface, rev: 2, meta: { ...typeface.meta, designer: 'agente' } })
      api.revision = async () => typeface
      lettering.get = async () => ({ ...mono, rev: 2, text: 'agente' })
      lettering.list = async () => []
      const cases: [() => unknown, () => unknown][] = [
        [() => catchUp(), () => useStore.getState().edit('Nombre', (p) => ({ ...p, meta: { ...p.meta, family: 'Mía' } }))],
        [() => onLetteringEvent('lettering:updated', { projectId: 'espina', name: mono.name, rev: 2, author: 'agent:x' }), () => useLettering.getState().edit('Texto', (c) => ({ ...c, text: 'mía' }))],
      ]
      for (const [save, edit] of cases) {
        useStore.setState({ toasts: [] })
        await save()
        await drained()
        expect(has()).toEqual([true, true])
        edit()
        await drained()
        expect(has()).toEqual([true, false])
      }
      // one of another kind does not depend on the steps
      useStore.getState().toast({ text: 'Creada.', action: { label: 'Ver', can: () => true, run: () => {} } })
      await drained()
      expect(screen.all('BUTTON').some((b) => b.textContent === 'Ver')).toBe(true)
    } finally {
      Object.assign(lettering, { get, list })
      api.revision = revision
    }
  }))

test('an export that failed is no longer said once the file is there', () =>
  mounted(createElement(LetteringView, { comp: mono }), mono, ['espina'], async (screen) => {
    const had = Object.getOwnPropertyDescriptor(globalThis, 'document'), render = api.lettering.render
    const png = () => act(async () => on(screen.all('BUTTON').find((b) => b.textContent.trim() === 'PNG')!).onClick({}))
    try {
      useStore.setState({ toasts: [] })
      api.lettering.render = async () => { throw new Error('no') }
      await png()
      expect(useStore.getState().toasts.map((t) => [t.about, t.tone])).toEqual([[`export:["espina","${mono.name}"].png`, 'error']])
      api.lettering.render = (async () => ({ blob: new Blob(['x']) })) as never
      Object.defineProperty(globalThis, 'document', { configurable: true, value: { createElement: () => ({ click() {} }) } })
      await png()
      expect(useStore.getState().toasts).toEqual([])
    } finally {
      had ? Object.defineProperty(globalThis, 'document', had) : Reflect.deleteProperty(globalThis, 'document')
      api.lettering.render = render
    }
  }))

test('a good export of a piece does not take away the failure of one by the same name in another typeface', () =>
  mounted(createElement(LetteringView, { comp: mono }), mono, ['espina', 'otra'], async (screen) => {
    const had = Object.getOwnPropertyDescriptor(globalThis, 'document'), render = api.lettering.render, was = useStore.getState().project
    const png = () => act(async () => on(screen.all('BUTTON').find((b) => b.textContent.trim() === 'PNG')!).onClick({}))
    const under = async (project: typeof was) => {
      useStore.setState({ project })
      useLettering.setState({ projectId: project.id })
      await drained()
    }
    const said = () => useStore.getState().toasts.map((t) => t.tone)
    try {
      Object.defineProperty(globalThis, 'document', { configurable: true, value: { createElement: () => ({ click() {} }) } })
      useStore.setState({ toasts: [] })
      await under(was)
      api.lettering.render = async () => { throw new Error('no') }
      await png()
      expect(said()).toEqual(['error'])
      api.lettering.render = (async () => ({ blob: new Blob(['x']) })) as never
      await under(newProject('otra', 'Otra'))
      await png()
      expect(said()).toEqual(['error'])
      await under(was)
      await png()
      expect(said()).toEqual([])
    } finally {
      had ? Object.defineProperty(globalThis, 'document', had) : Reflect.deleteProperty(globalThis, 'document')
      api.lettering.render = render
    }
  }))

/** An agent's save of the typeface or of the piece, its message on screen, and then a press on its «Deshacer» after `before`. */
const pressAfter = (kind: 'typeface' | 'piece', before: () => void, check: (stays: boolean) => void, keys?: (screen: Fake) => Promise<void>) =>
  mounted(createElement(Toasts), mono, ['espina'], async (screen) => {
    const { lettering } = api, typeface = useStore.getState().project, get = lettering.get, list = lettering.list, revision = api.revision
    try {
      useStore.setState({ toasts: [], past: [], serverRev: 1, dirty: false, gestureStart: null })
      useLettering.setState({ projectId: 'espina', serverRev: 1, past: [], future: [], dirty: false, gestureStart: null, composeWith: null })
      api.getProject = async () => ({ ...typeface, rev: 2, meta: { ...typeface.meta, designer: 'agente' } })
      api.revision = async () => typeface
      lettering.get = async () => ({ ...mono, rev: 2, text: 'agente' })
      lettering.list = async () => []
      await (kind === 'typeface' ? catchUp() : onLetteringEvent('lettering:updated', { projectId: 'espina', name: mono.name, rev: 2, author: 'agent:x' }))
      await drained()
      const button = screen.all('BUTTON').find((b) => b.textContent === 'Deshacer')!
      before()
      if (keys) return await keys(screen)
      // pressed as it was drawn
      on(button).onClick({})
      await drained()
      check(screen.textContent.includes('actualizó'))
    } finally {
      Object.assign(lettering, { get, list })
      api.revision = revision
      useLettering.setState({ composeWith: null })
    }
  })

test('«Deshacer» that takes the agent’s save back closes its message', () =>
  pressAfter('typeface', () => {}, (stays) => expect([stays, useStore.getState().project.meta.designer === 'agente']).toEqual([false, false])))

test('a press with a change of the typeface in hand takes nothing back, keeps the change and leaves the message', () =>
  pressAfter('typeface', () => useStore.getState().edit('Nombre', (p) => ({ ...p, meta: { ...p.meta, family: 'En la mano' } }), { transient: true }), (stays) => {
    const { family, designer } = useStore.getState().project.meta
    expect([stays, family, designer]).toEqual([true, 'En la mano', 'agente'])
  }))

test('a press with a change of the piece in hand takes nothing back, keeps the change and leaves the message', () =>
  pressAfter('piece', () => useLettering.getState().edit('Texto', (c) => ({ ...c, text: 'en la mano' }), { transient: true }), (stays) =>
    expect([stays, useLettering.getState().comp?.text]).toEqual([true, 'en la mano'])))

test('a press behind the «Componer con…» form takes nothing back and leaves the message', () =>
  pressAfter('piece', () => useLettering.setState({ composeWith: 'espina' }), (stays) =>
    expect([stays, useLettering.getState().comp?.text]).toEqual([true, 'agente'])))

test('the message’s «Deshacer» goes when the piece on screen is another typeface’s by name, and is back with its own', () =>
  mounted(createElement(Toasts), mono, ['espina'], async (screen) => {
    const { lettering } = api, get = lettering.get, list = lettering.list
    const has = () => screen.all('BUTTON').some((b) => b.textContent === 'Deshacer')
    try {
      useStore.setState({ toasts: [] })
      useLettering.setState({ projectId: 'espina', comp: mono, saved: mono, serverRev: mono.rev ?? 0, serverMark: null, past: [], future: [], dirty: false, gestureStart: null })
      lettering.get = async () => ({ ...mono, rev: 2, text: 'agente' })
      lettering.list = async () => []
      await onLetteringEvent('lettering:updated', { projectId: 'espina', name: mono.name, rev: 2, author: 'agent:x' })
      await drained()
      expect(has()).toBe(true)
      // another typeface while the lab is being reached: the history of the piece does not move
      useStore.setState({ server: 'connecting' })
      await loadLettering('otra')
      await drained()
      expect(has()).toBe(false)
      await loadLettering('espina')
      await drained()
      expect(has()).toBe(true)
    } finally {
      Object.assign(lettering, { get, list })
    }
  }))

/** A message whose action is offered only while its step is the last one, and a button elsewhere on the page. */
const oneMessage = (run: (screen: Fake, button: (label: string, nth?: number) => Fake, take: () => Promise<void>, give: () => Promise<void>) => Promise<void>) =>
  mounted(createElement('div', null, createElement('button', null, 'Ver'), createElement(Toasts)), mono, ['espina'], async (screen) => {
    let offered = true
    useStore.setState({ toasts: [] })
    useStore.getState().toast({ text: 'Otra.', tone: 'agent', action: { label: 'Deshacer', can: () => offered, run: () => false } })
    await drained()
    const button = (label: string, nth = 0) => screen.all('BUTTON').filter((b) => (b.attributes['aria-label'] ?? b.textContent) === label)[nth]!
    focused = null
    const offer = async (now: boolean) => {
      offered = now
      useStore.setState((s) => ({ past: [...s.past] }))
      await drained()
    }
    await run(screen, button, () => offer(false), () => offer(true))
  })

test('a focused action that goes while its message stays leaves the focus on that message’s «Cerrar»', () =>
  oneMessage(async (_, button, take) => {
    button('Deshacer').focus()
    await take()
    expect([!!button('Deshacer'), focused === button('Cerrar')]).toEqual([false, true])
  }))

test('focus elsewhere is left where it was when an action goes', () =>
  oneMessage(async (_, button, take) => {
    const elsewhere = button('Ver')
    elsewhere.focus()
    await take()
    expect(focused === elsewhere).toBe(true)
    // nor is it taken from nowhere
    focused = null
    await take()
    expect(focused === null).toBe(true)
  }))

test('a message that closes with its action focused moves no focus to what is going', () =>
  oneMessage(async (screen, button) => {
    const close = button('Cerrar')
    let taken = 0
    close.focus = () => { taken++ }
    button('Deshacer').focus()
    useStore.getState().dismissToast(useStore.getState().toasts[0]!.id)
    await drained()
    expect([screen.textContent.includes('Otra.'), taken]).toEqual([false, 0])
  }))

/**
 * A key on the button that holds the focus, as Chrome does it (tried in Chrome 159 with real key events): the `keydown` goes up from the button,
 * and unless a handler prevents it, Enter presses the button, on each repeat too. A space presses on release and only once, so it is not played here.
 * What this fake leaves out: React's own dispatch, and every default of a key but that press.
 */
const enter = (repeat: boolean) => {
  const button = focused!
  let prevented = false
  const event = { key: 'Enter', repeat, preventDefault: () => { prevented = true }, stopPropagation() {} }
  for (let node: Fake | null = button; node; node = node.parentNode) on(node)?.onKeyDown?.(event)
  if (!prevented) on(button).onClick(event)
}

test('a held Enter on «Deshacer» does not go on to press «Cerrar» when the focus moves there, and the message stays', () =>
  pressAfter('typeface', () => useStore.getState().edit('Nombre', (p) => ({ ...p, meta: { ...p.meta, family: 'En la mano' } }), { transient: true }), () => {}, async (screen) => {
    const button = (label: string) => screen.all('BUTTON').find((b) => (b.attributes['aria-label'] ?? b.textContent) === label)
    button('Deshacer')!.focus()
    enter(false)
    await drained()
    expect([!!button('Deshacer'), focused === button('Cerrar')]).toEqual([false, true])
    enter(true)
    await drained()
    expect(screen.textContent).toContain('actualizó')
    // pressed again, and not held, it closes
    enter(false)
    await drained()
    expect(screen.textContent).not.toContain('actualizó')
  }))

test('a button that comes back does not take the focus from where it is', () =>
  oneMessage(async (_, button, take, give) => {
    button('Deshacer').focus()
    await take()
    const elsewhere = button('Ver')
    elsewhere.focus()
    await give()
    expect([!!button('Deshacer'), focused === elsewhere]).toEqual([true, true])
  }))
