/// <reference types="bun" />
import { afterAll, afterEach, beforeAll, expect, test } from 'bun:test'
import { newProject } from '@lab/engine'
import { newComposition, type Composition } from '@lab/lettering'
import { createElement, type ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { LetterRail } from '../components/LetterRail'
import { api } from '../lib/api'
import { letteringKind } from '../lib/criadero-lettering'
import { forgetFont, useLettering } from '../lib/lettering'
import { useStore } from '../lib/store'
import { LetteringView } from './Lettering'

const stores = [useStore, useLettering] as unknown as { getState: () => object; getInitialState: () => object; setState: (s: object, replace: true) => void }[]
const untouched = stores.map((s) => ({ state: s.getState(), initial: { ...s.getInitialState() } }))
const { getProject } = api
// no typeface is ever read here: the reads this file starts are dropped with it
beforeAll(() => void (api.getProject = () => new Promise(() => {})))
afterEach(() => stores.forEach((s, i) => (Object.assign(s.getInitialState(), untouched[i].initial), s.setState(untouched[i].state, true))))
afterAll(() => (Object.assign(api, { getProject }), ['demo', 'espina'].forEach(forgetFont)))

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
