/// <reference types="bun" />
import { afterEach, expect, test } from 'bun:test'
import { newProject } from '@lab/engine'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { useJobs } from '../lib/actions'
import { useStore } from '../lib/store'
import Release from './Release'

const stores = [useStore, useJobs] as unknown as { getState: () => object; getInitialState: () => object; setState: (s: object, replace: true) => void }[]
const untouched = stores.map((s) => ({ state: s.getState(), initial: { ...s.getInitialState() } }))
afterEach(() => stores.forEach((s, i) => (Object.assign(s.getInitialState(), untouched[i].initial), s.setState(untouched[i].state, true))))

const [A, B] = ['a'.repeat(32), 'b'.repeat(32)]
/** How many of the two cards, QA and release, say that they are out of date: both were made of `made`, and the lab has revision 3 with `now`. */
const outOfDate = (made: string | undefined, now: string | null | undefined, dirty = false) => {
  const done = { status: 'done', rev: 3, at: Date.now(), ms: 1000 }
  useStore.setState({ server: 'online', project: newProject('demo', 'Demo'), projects: [{ id: 'demo', family: 'Demo' }], serverRev: 3, serverMark: now, dirty })
  useJobs.setState({ qa: { demo: { ...done, result: { rev: 3, mark: made, ots: [], fontbakery: [] } } }, release: { demo: { ...done, result: { rev: 3, mark: made, files: [], css: '' } } } } as never)
  return html().split('Desactualizado').length - 1
}
const html = () => {
  // a render without a document reads what a store started with: it starts with this
  for (const s of stores) Object.assign(s.getInitialState(), s.getState())
  const had = Object.getOwnPropertyDescriptor(globalThis, 'window')
  Object.assign(globalThis, { window: {} })
  try {
    return renderToStaticMarkup(createElement(Release))
  } finally {
    had ? Object.defineProperty(globalThis, 'window', had) : Reflect.deleteProperty(globalThis, 'window')
  }
}

test('a release and a QA are of the document they were made from, not of its number', () => {
  expect([outOfDate(A, A), outOfDate(A, A, true), outOfDate(A, B)]).toEqual([0, 2, 2])
})

test('one that says no mark is never taken for the current one, whatever the page knows of its own', () => {
  expect([undefined, null, A].map((now) => outOfDate(undefined, now))).toEqual([2, 2, 2])
})

/** The page with this QA, or this release, of the project on screen; another project has one that runs. */
const page = (jobs: object) => {
  useStore.setState({ server: 'online', project: newProject('demo', 'Demo'), projects: [{ id: 'demo', family: 'Demo' }], serverRev: 3, serverMark: A, dirty: false })
  useJobs.setState({ qa: { other: { status: 'running', key: 'k' } }, release: { other: { status: 'running', key: 'k' } }, ...Object.fromEntries(Object.entries(jobs).map(([k, job]) => [k, { demo: job }])) } as never)
  return html()
}
const PASS = /class="sev pass">Pasa</, passed = { rev: 3, mark: A, ots: [{ file: 'a.ttf', pass: true }], fontbakery: [] }

test('only what runs in this project has a button to stop it', () => {
  expect(page({})).not.toContain('Detener')
  const running = page({ qa: { status: 'running', key: 'k' } })
  expect([running.includes('Detener el QA'), running.includes('Detener el release')]).toEqual([true, false])
  // the one that asks for it stays where the keyboard is
  expect(running).toMatch(/<button class="btn primary" aria-disabled="true">.{0,400}Ejecutar QA/)
  expect(page({ release: { status: 'running', key: 'k', stopping: true } })).toMatch(/aria-disabled="true">.*Deteniendo…/)
})

test('after a QA that failed or was stopped, the earlier result is told as earlier and folded, or that there is none', () => {
  expect(page({ qa: { status: 'done', rev: 3, result: passed } })).toMatch(PASS)
  for (const status of ['error', 'stopped']) {
    const said = page({ qa: { status, says: 'Lo que pasó.', rev: 3, at: 1, result: passed } })
    expect([said.includes('Lo que pasó.'), PASS.test(said.replace(/<details>.*?<\/details>/g, ''))]).toEqual([true, false])
    expect(said).toMatch(/<details><summary>Resultado del QA anterior: rev 3, /)
    expect(page({ qa: { status, says: 'x' } })).toContain('Esta página no tiene ningún resultado anterior.')
  }
  // the lab has a later one, which another tab asked for
  for (const status of ['error', 'stopped']) {
    const other = page({ qa: { status, says: 'x', rev: 3, result: passed, kept: { rev: 4, mark: B } } })
    expect([other.includes('El último QA que terminó es el de la rev 4'), PASS.test(other)]).toEqual([true, false])
  }
})

test('a check that could not be made is listed, and is neither a pass nor a fault of the font', () => {
  const group = (counts: object, issues: object[] = []) => ({ group: 'static', counts, issues }), broken = { id: 'kern_table', status: 'ERROR', title: 'Kern', messages: [] }
  const read = (result: object) => page({ qa: { status: 'done', rev: 3, result: { ...passed, ...result } } })
  const ots = read({ ots: [{ file: 'a.ttf', pass: false, unable: true }], unable: ['OTS: a.ttf'] })
  expect([ots.includes('class="sev error">Sin comprobar'), ots.includes('1 Falla'), ots.includes('sin fallos'), ots.includes('No está listo para publicar.'), ots.includes('OTS: a.ttf')]).toEqual([true, false, false, true, true])
  const fb = read({ fontbakery: [group({ PASS: 9, ERROR: 1, FAIL: 1 }, [broken, { ...broken, id: 'license', status: 'FAIL' }])], unable: ['Font Bakery: kern_table'] })
  const two = read({ ots: [{ file: 'a.ttf', pass: false }, { file: 'b.ttf', pass: false }], fontbakery: [group({ FAIL: 2 })] })
  expect([two.includes('2 Fallan'), two.includes('2 archivos · 2 fallos de Font Bakery')]).toEqual([true, true])
  // what a group left before it broke is not the font's
  const half = read({ ots: [{ file: 'a.ttf', pass: false }], fontbakery: [{ ...group({ FAIL: 2 }, [{ ...broken, status: 'FAIL' }]), error: 'exit 1' }], unable: ['Font Bakery: static'] })
  expect([half.includes('1 Falla'), half.includes('de Font Bakery'), half.includes('Kern'), half.includes('exit 1')]).toEqual([true, false, false, true])
  expect([fb.includes('1 archivo · 1 fallo de Font Bakery ·'), fb.includes('1 sin comprobar'), fb.includes('Font Bakery: kern_table'), fb.includes('no dice nada de la fuente')]).toEqual([true, true, true, true])
})

test('the files of the release before one that did not finish are told as that', () => {
  const files = { rev: 2, files: [{ name: 'a.ttf', kind: 'ttf', bytes: 1, url: '/a' }], css: '' }
  expect(page({ release: { status: 'done', rev: 2, result: files } })).not.toContain('release anterior')
  expect(page({ release: { status: 'stopped', says: 'x', rev: 2, result: files } })).toContain('Archivos del release anterior (rev 2):')
})
