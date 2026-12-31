/// <reference types="bun" />
import { afterEach, expect, test } from 'bun:test'
import { newProject } from '@lab/engine'
import { act, createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { api } from '../lib/api'
import { onScreen, withActive } from '../lib/dom.fixture'
import { useWork } from '../lib/work'
import { useStore } from '../lib/store'
import Release from './Release'

const stores = [useStore, useWork] as unknown as { getState: () => object; getInitialState: () => object; setState: (s: object, replace: true) => void }[]
const untouched = stores.map((s) => ({ state: s.getState(), initial: { ...s.getInitialState() } }))
afterEach(() => stores.forEach((s, i) => (Object.assign(s.getInitialState(), untouched[i].initial), s.setState(untouched[i].state, true))))

const [A, B] = ['a'.repeat(32), 'b'.repeat(32)]
/** How many of the two cards, QA and release, say that they are out of date: both were made of `made`, and the lab has revision 3 with `now`. */
const outOfDate = (made: string | undefined, now: string | null | undefined, dirty = false) => {
  useStore.setState({ server: 'online', project: newProject('demo', 'Demo'), projects: [{ id: 'demo', family: 'Demo' }], serverRev: 3, serverMark: now, dirty })
  useWork.setState({ lab: { demo: { qa: { running: [], result: { rev: 3, mark: made, ots: [], fontbakery: [] } }, release: { running: [], result: { rev: 3, mark: made, files: [], css: '' } } } } } as never)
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

/** The page with what the lab says of this project's QA, or release; another project has one that runs. */
const page = (told: { qa?: object; release?: object }, own: object = {}) => {
  useStore.setState({ server: 'online', project: newProject('demo', 'Demo'), projects: [{ id: 'demo', family: 'Demo' }], serverRev: 3, serverMark: A, dirty: false })
  const runs = { running: [{ key: 'k', at: NOON }] }
  useWork.setState({ lab: { other: { qa: runs, release: runs }, demo: { qa: { running: [], ...told.qa }, release: { running: [], ...told.release } } }, page: { demo: own } } as never)
  return html()
}
const NOON = '2026-12-01T12:00:00.000Z', RUNS = [{ key: 'k', at: NOON }], ended = (how: string) => ({ last: { key: 'z', how, message: 'Lo que pasó.', at: NOON } })
const PASS = /class="sev pass">Pasa</, passed = { rev: 3, mark: A, at: NOON, ots: [{ file: 'a.ttf', pass: true }], fontbakery: [] }

test('only what runs in this project has a button to stop it', () => {
  expect(page({})).not.toContain('Detener')
  const running = page({ qa: { running: RUNS } })
  expect(running).toMatch(/En marcha desde el 1 dic, \d\d:\d\d\./)
  expect([running.includes('Detener el QA'), running.includes('Detener el release')]).toEqual([true, false])
  // the one that asks for it stays where the keyboard is
  expect(running).toMatch(/<button class="btn primary" aria-disabled="true">.{0,400}Ejecutar QA/)
  expect(page({ release: { running: RUNS } }, { release: { stop: { key: 'k' } } })).toMatch(/aria-disabled="true">.*Deteniendo…/)
})

test('after a QA that failed or was stopped, the earlier result is told as earlier and folded, or that there is none', () => {
  expect(page({ qa: { ...ended('done'), result: passed } })).toMatch(PASS)
  for (const how of ['failed', 'stopped']) {
    const said = page({ qa: { ...ended(how), result: passed } })
    expect([said.includes('Lo que pasó.'), PASS.test(said.replace(/<details>.*?<\/details>/g, ''))]).toEqual([true, false])
    expect(said).toMatch(/<details><summary>Resultado del QA anterior: rev 3, 1 dic, \d\d:\d\d</)
    // one saved before they said when
    expect(page({ qa: { ...ended(how), result: { ...passed, at: undefined } } })).toContain('Resultado del QA anterior: rev 3<')
    expect(page({ qa: ended(how) })).toContain('No hay ningún resultado de QA de estos archivos.')
    // these files did have one, and it is that
    expect(said).not.toContain('No hay ningún resultado de QA')
  }
})

test('a QA of files that a release has replaced is told as that and folded, however the last one ended, and never as their verdict', () => {
  const broken = { ...passed, ots: [{ file: 'a.ttf', pass: false, message: 'roto' }], earlier: true }
  for (const last of [ended('done'), ended('failed'), ended('stopped'), {}]) {
    // of the same document, and with a stop that came late for it
    const said = page({ qa: { ...last, result: broken } }, { qa: { stop: { key: 'z' } } }), open = said.replace(/<details.*?<\/details>/g, '')
    expect(said).toMatch(/No hay ningún resultado de QA de estos archivos\..*<summary>Resultado del QA anterior: rev 3, 1 dic, \d\d:\d\d<.*a\.ttf: roto/)
    expect(['1 Falla', 'No está listo', 'Desactualizado', 'Repetir QA', 'Este es su resultado'].filter((x) => open.includes(x))).toEqual([])
    expect(open).toContain('Ejecutar QA')
  }
})

test('the time since when one runs is read as it is said: with its day, and one in the singular', () => {
  const at = (h: number, days = 0) => { const d = new Date(); d.setDate(d.getDate() - days); d.setHours(h, 5, 0, 0); return d.toISOString() }
  for (const [time, said] of [[at(0), 'las 00:05'], [at(1), 'la 01:05'], [at(2), 'las 02:05'], [at(13), 'las 13:05']]) expect(page({ qa: { running: [{ key: 'k', at: time }] } })).toContain(`En marcha desde ${said}.`)
  expect(page({ qa: { running: [{ key: 'k', at: at(1, 1) }] } })).toMatch(/En marcha desde el \d+ \S+, 01:05\./)
})

test('a check that could not be made is listed, and is neither a pass nor a fault of the font', () => {
  const group = (counts: object, issues: object[] = []) => ({ group: 'static', counts, issues }), broken = { id: 'kern_table', status: 'ERROR', title: 'Kern', messages: [] }
  const read = (result: object) => page({ qa: { result: { ...passed, ...result } } })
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
  expect(page({ release: { result: files } })).not.toContain('release anterior')
  expect(page({ release: { ...ended('stopped'), result: files } })).toContain('Archivos del release anterior (rev 2):')
})

test('on opening, for another typeface, and when the lab comes back, it asks for the work there is, and shows it', async () => {
  const real = { ...api }, asked: string[] = []
  Object.assign(api, { agentStatus: async () => ({ available: false, roles: [] }), trash: async () => [], work: async (id: string) => (asked.push(id), { qa: { running: [{ key: 'k', at: NOON }] }, release: { running: [] } }) })
  try {
    useStore.setState({ server: 'offline', readOnly: false, project: newProject('demo', 'Demo'), projects: [{ id: 'demo', family: 'Demo' }] })
    await withActive((is) => (is({}), onScreen(createElement(Release), async (all) => {
      await act(async () => {})
      expect(asked).toEqual([])
      await act(async () => useStore.setState({ server: 'online' }))
      expect(asked).toEqual(['demo'])
      expect(all.all('BUTTON').some((b) => b.textContent.trim() === 'Detener el QA')).toBe(true)
      await act(async () => useStore.setState({ project: newProject('otra', 'Otra') }))
      expect(asked).toEqual(['demo', 'otra'])
    })))
  } finally { Object.assign(api, real) }
})
