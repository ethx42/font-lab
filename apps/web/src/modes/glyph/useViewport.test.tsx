import { afterEach, expect, test } from 'bun:test'
import { newProject } from '@lab/engine'
import { act, createElement } from 'react'
import { Fake, onScreen, withActive } from '../../lib/dom.fixture'
import { current, setGrade, useDraw, type Tool } from '../../lib/drawing'
import { useSketch } from '../../lib/sketch'
import { useStore } from '../../lib/store'
import { GlyphEditor } from '../GlyphEditor'

const was = useStore.getState(), rect = Fake.prototype.getBoundingClientRect
afterEach(() => { Fake.prototype.getBoundingClientRect = rect; useStore.setState(was, true); useDraw.setState({ tool: 'mover', draft: null, sel: new Set() }); useSketch.setState({ key: '', sketch: null }) })

/** What is up on the page, in px. The banner and the foot are passing rows; the flag of a proposal is not. */
type Up = { banner?: number; flag?: number; foot?: number; wide?: number; high?: number }
/** `page`: puts these rows up, and gives where the letter is drawn in the very frame of the change. */
type Page = { at: () => number[]; page: (up?: Up) => Promise<number[]>; press: (name: string) => Promise<void>; down: (x?: number, y?: number) => Promise<void>; move: (x: number, y: number) => Promise<void>; up: () => Promise<void>; watched: () => number }
const props = (node: Fake) => (node as unknown as Record<string, Record<string, (e: object) => void>>)[Object.keys(node).find((k) => k.startsWith('__reactProps$'))!]!
/** The glyph editor between two passing rows, in a page laid out as the real one. `at`: where the letter lies on the screen, and its scale. */
const editor = (run: (p: Page) => Promise<void>) =>
  withActive(async (is) => {
    is({ tagName: 'BODY' })
    let now: Required<Up> = { banner: 0, flag: 0, foot: 24, wide: 900, high: 824 }, screen: Fake | undefined
    const top = () => 100 + now.banner + now.flag
    const boxOf = (n: Fake) => ({ left: 0, width: now.wide, ...({ banner: { top: 100, height: now.banner }, foot: { top: now.high - now.foot, height: now.foot } }[n.attributes.id!] ?? { top: top(), height: now.high - now.foot - top() }) })
    Fake.prototype.getBoundingClientRect = function (this: Fake) { return boxOf(this) as never }
    const rows = (selector: string) => (screen?.all('DIV') ?? []).filter((n) => n.matches(selector)).map((n) => Object.assign(n, { dataset: { passing: n.attributes['data-passing'] } }))
    Object.assign(globalThis.document, { addEventListener() {}, removeEventListener() {}, querySelector: () => null, querySelectorAll: rows, getSelection: () => null })
    // as the browser does: it tells only of what has another size
    const seen: { tell: (e: object[]) => void; of: Map<Fake, string> }[] = [], sizeOf = (n: Fake) => { const { width, height } = boxOf(n); return `${width} ${height}` }
    const Screen = () => {
      globalThis.ResizeObserver = class {
        me = { tell: (_: object[]) => {}, of: new Map<Fake, string>() }
        constructor(tell: (e: object[]) => void) { this.me.tell = tell; seen.push(this.me) }
        observe(n: Fake) { this.me.of.set(n, '') }
        disconnect() { this.me.of.clear() }
      } as never
      return createElement('div', null, createElement('div', { id: 'banner', ref: (n: unknown) => { screen = (n as Fake | null)?.parentNode ?? screen }, 'data-passing': 0 }), createElement(GlyphEditor), createElement('div', { id: 'foot', 'data-passing': 24 }))
    }
    useStore.setState({ project: newProject('espina', 'Espina'), glyph: 'n', mode: 'glyph', server: 'offline', gestureStart: null })
    await onScreen(createElement(Screen), async (all) => {
      const box = () => all.all('DIV').find((n) => n.attributes.class === 'editor')!
      const send = (name: string, x: number, y: number) => act(async () => props(box())[name]!({ button: 0, clientX: x, clientY: y, pointerId: 1, target: { closest: () => null }, currentTarget: { focus() {}, setPointerCapture() {} } }))
      const at = () => { const [tx, ty, s] = box().all('G')[0]!.attributes.transform!.match(/-?[\d.]+/g)!.map(Number); return [tx!, ty! + top(), s!].map((v) => Math.round(v * 1000) / 1000) }
      const page = async (up: Up = {}) => {
        let drawn: number[] = []
        await act(async () => {
          now = { banner: 0, flag: 0, foot: 24, wide: 900, high: 824, ...up }
          for (const { tell, of } of seen) {
            const changed = [...of].filter(([n, was]) => sizeOf(n) !== was)
            for (const [n] of changed) of.set(n, sizeOf(n))
            if (changed.length) tell(changed.map(([n]) => ({ contentRect: boxOf(n) })))
          }
          drawn = at()
        })
        return drawn
      }
      await page()
      await run({ at, page, press: (name) => act(async () => props(all.all('BUTTON').find((n) => n.textContent === name)!).onClick!({})), down: (x = 30, y = 130) => send('onPointerDown', x, y), move: (x, y) => send('onPointerMove', x, y), up: () => send('onPointerUp', 0, 0), watched: () => seen.reduce((sum, { of }) => sum + of.size, 0) })
    })
  })

/** Rows one after another, as they come and go. In the last two the canvas changes place and keeps its size. */
const ROWS: Up[] = [{ foot: 49 }, { foot: 49, banner: 37 }, { banner: 37 }, {}, { banner: 37 }, { foot: 61 }]

test('a message or a warning that comes or goes leaves a letter nobody touched where it is, in the frame of the change too', () =>
  editor(async ({ at, page }) => {
    const first = at()
    // at rest the room is the canvas: 900 by 700
    expect(first).toEqual([279.926, 610, 0.593])
    for (const up of ROWS) expect([up, await page(up), at()]).toEqual([up, first, first])
  }))

test('the fit depends on what is there and not on what happened before: a letter opened, or «Encajar», with rows up', () =>
  editor(async ({ at, page, press }) => {
    const open = (glyph: string) => act(async () => useStore.setState({ glyph })), first = at()
    await open('p')
    const p = at()
    await open('n')
    await page({ foot: 49, banner: 37 })
    await press('Encajar')
    expect(at()).toEqual(first)
    await open('p')
    expect(at()).toEqual(p)
    // the window made smaller and back, meanwhile
    await page({ foot: 49, banner: 37, high: 500 })
    await page({ foot: 49, banner: 37 })
    expect(at()).toEqual(p)
    await page()
    expect(at()).toEqual(p)
  }))

test('a row that is not a passing one is made room for: the flag of a proposal', () =>
  editor(async ({ at, page }) => {
    const [, , was] = at()
    await page({ flag: 60 })
    expect(at()[2]).toBeLessThan(was!)
  }))

/** What fits the letter again, touched or not. */
const FITS: [string, (page: Page['page']) => Promise<unknown>][] = [
  ['the window is made shorter', (page) => page({ high: 484 })],
  ['the canvas is made narrower', (page) => page({ wide: 360 })],
  ['the letter grows', () => act(async () => useStore.getState().setParam('ascender', 1100))],
]
for (const [what, change] of FITS)
  test(`after a click on the canvas the letter is still fitted when ${what}`, () =>
    editor(async ({ at, page, down, up }) => {
      await down()
      await up()
      const [, , was] = at()
      await change(page)
      expect(at()[2]).toBeLessThan(was!)
    }))

test('a view of one’s own outlasts a row, also with the zoom of the browser, and not a window of another size', () =>
  editor(async ({ at, page, press, down, move, up }) => {
    await act(async () => useDraw.setState({ tool: 'boceto' }))
    const high = 824 / 1.5, fitted = await page({ high })
    await down()
    await move(90, 190)
    await up()
    const own = at()
    expect(own).not.toEqual(fitted)
    for (const row of [{ foot: 39 / 1.5 }, { banner: 37 / 1.5, foot: 49 / 1.5 }, { banner: 45 / 1.5, foot: 39 / 1.5 }]) expect(await page({ high, ...row })).toEqual(own)
    await press('Encajar')
    expect(at()).toEqual(fitted)
    await down()
    await move(90, 190)
    await up()
    const smaller = await page({ high: 700 })
    await press('Encajar')
    expect(smaller).toEqual(at())
  }))

for (const [name, tool] of [['a selection frame', 'mover'], ['a rectangle', 'rect'], ['an ellipse', 'elipse'], ['the pen', 'pluma'], ['the stroke', 'trazo'], ['the canvas itself', 'boceto'], ['a sketch', 'boceto']] as [string, Tool][])
  test(`with ${name} in hand the letter stays where it is on the screen, whatever row comes above or below`, () =>
    editor(async ({ at, page, down, move, up }) => {
      const sketch = name === 'a sketch' ? { blob: new Blob(), w: 100, h: 100, x: 0, y: 700, scale: 1, opacity: 0.4 } : null
      await act(async () => (useDraw.setState({ tool }), useSketch.setState({ sketch })))
      await down()
      await move(60, 150)
      await move(80, 170)
      const before = at()
      for (const row of ROWS) {
        expect(await page(row)).toEqual(before)
        // the hand goes on from there
        await move(80, 170)
        expect(at()).toEqual(before)
      }
      await up()
      expect(at()).toEqual(before)
    }))

test('a half-drawn outline stays under the pen between two clicks', () =>
  editor(async ({ at, page, down, up }) => {
    await act(async () => useDraw.setState({ tool: 'pluma' }))
    await down()
    await up()
    const before = at()
    await page({ banner: 37 })
    expect([useDraw.getState().draft?.nodes.length, at()]).toEqual([1, before])
  }))

test('a point keeps the value the hand gave it when a row comes above in the middle of the drag', () =>
  editor(async ({ at, page, down, move }) => {
    await act(async () => { setGrade('contorno') })
    const { segs } = current()[0]!, { x, y } = segs[0]!.p0, [tx, ty, s] = at() as [number, number, number], px = tx + x * s, py = ty - y * s
    await down(px, py)
    await move(px + 40, py + 20)
    const before = at(), moved = current()[0]!.segs[0]!.p0
    expect(moved).not.toEqual({ x, y })
    await page({ banner: 37 })
    await move(px + 40, py + 20)
    expect([at(), current()[0]!.segs[0]!.p0]).toEqual([before, moved])
  }))

test('an editor that is left watches neither the canvas nor the rows any more', async () => {
  let watched = () => 0
  await editor(async (page) => {
    watched = page.watched
    expect(watched()).toBeGreaterThan(0)
  })
  expect(watched()).toBe(0)
})

test('the page marks the row of the banner as passing, and not the flag of a proposal', async () => {
  const page = await Bun.file(new URL('../../App.tsx', import.meta.url)).text(), row = (name: string) => page.match(new RegExp(`className="${name}"([^>]*)>`))![1]
  expect([row('banner-slot'), row('proposal-flag')]).toEqual([' {...passing()}', ' role="status"'])
})
