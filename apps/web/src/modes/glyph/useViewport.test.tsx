import { afterEach, expect, test } from 'bun:test'
import { newProject } from '@lab/engine'
import { act, createElement } from 'react'
import { Fake, onScreen, withActive } from '../../lib/dom.fixture'
import { current, setGrade, useDraw, type Tool } from '../../lib/drawing'
import { useSketch } from '../../lib/sketch'
import { useStore } from '../../lib/store'
import { GlyphEditor } from '../GlyphEditor'

const was = useStore.getState(), rect = Fake.prototype.getBoundingClientRect, listen = Fake.prototype.addEventListener
afterEach(() => { Fake.prototype.getBoundingClientRect = rect; Fake.prototype.addEventListener = listen; useStore.setState(was, true); useDraw.setState({ tool: 'mover', draft: null, sel: new Set() }); useSketch.setState({ key: '', sketch: null }) })

/** What is up on the page, in px. The two warnings are standing rows, the banner and the foot are passing ones, and the flag of a proposal is neither. */
type Up = { warning?: number; second?: number; banner?: number; flag?: number; foot?: number; wide?: number; high?: number }
/** `page`: puts these rows up, and gives where the letter is drawn in the very frame of the change. */
type Page = { at: () => number[]; page: (up?: Up) => Promise<number[]>; press: (name: string) => Promise<void>; down: (x?: number, y?: number) => Promise<void>; move: (x: number, y: number) => Promise<void>; up: () => Promise<void>; wheel: (deltaX: number, deltaY: number) => Promise<void>; watched: () => number }
const props = (node: Fake) => (node as unknown as Record<string, Record<string, (e: object) => void>>)[Object.keys(node).find((k) => k.startsWith('__reactProps$'))!]!
/** The glyph editor between two passing rows, in a page laid out as the real one. `at`: where the letter lies on the screen, and its scale. */
const editor = (run: (p: Page) => Promise<void>) =>
  withActive(async (is) => {
    is({ tagName: 'BODY' })
    let now: Required<Up> = { warning: 0, second: 0, banner: 0, flag: 0, foot: 24, wide: 900, high: 824 }, screen: Fake | undefined
    const top = () => 100 + now.warning + now.second + now.banner + now.flag
    const boxOf = (n: Fake) => ({ left: 0, width: now.wide, ...({ warning: { top: 100, height: now.warning }, second: { top: 100 + now.warning, height: now.second }, banner: { top: 100 + now.warning + now.second, height: now.banner }, foot: { top: now.high - now.foot, height: now.foot } }[n.attributes.id!] ?? { top: top(), height: now.high - now.foot - top() }) })
    Fake.prototype.getBoundingClientRect = function (this: Fake) { return boxOf(this) as never }
    const rows = (selector: string) => (screen?.all('DIV') ?? []).filter((n) => n.matches(selector)).map((n) => Object.assign(n, { dataset: { passing: n.attributes['data-passing'], standing: n.attributes['data-standing'] } }))
    const wheels = new Map<Fake, (e: object) => void>()
    Fake.prototype.addEventListener = function (this: Fake, type?: string, on?: (e: object) => void) { if (type === 'wheel') wheels.set(this, on!) }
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
      return createElement('div', null, createElement('div', { id: 'warning', 'data-standing': 0 }), createElement('div', { id: 'second', 'data-standing': 0 }), createElement('div', { id: 'banner', ref: (n: unknown) => { screen = (n as Fake | null)?.parentNode ?? screen }, 'data-passing': 0 }), createElement(GlyphEditor), createElement('div', { id: 'foot', 'data-passing': 24 }))
    }
    useStore.setState({ project: newProject('espina', 'Espina'), glyph: 'n', mode: 'glyph', server: 'offline', gestureStart: null })
    await onScreen(createElement(Screen), async (all) => {
      const box = () => all.all('DIV').find((n) => n.attributes.class === 'editor')!
      const send = (name: string, x: number, y: number) => act(async () => props(box())[name]!({ button: 0, clientX: x, clientY: y, pointerId: 1, target: { closest: () => null }, currentTarget: { focus() {}, setPointerCapture() {} } }))
      const at = () => { const [tx, ty, s] = box().all('G')[0]!.attributes.transform!.match(/-?[\d.]+/g)!.map(Number); return [tx!, ty! + top(), s!].map((v) => Math.round(v * 1000) / 1000) }
      const page = async (up: Up = {}) => {
        let drawn: number[] = []
        await act(async () => {
          now = { warning: 0, second: 0, banner: 0, flag: 0, foot: 24, wide: 900, high: 824, ...up }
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
      await run({ at, page, press: (name) => act(async () => props(all.all('BUTTON').find((n) => n.textContent === name)!).onClick!({})), down: (x = 30, y = 130) => send('onPointerDown', x, y), move: (x, y) => send('onPointerMove', x, y), up: () => send('onPointerUp', 0, 0), wheel: (deltaX, deltaY) => act(async () => wheels.get(box())!({ target: { closest: () => null }, preventDefault() {}, clientX: 0, clientY: 0, deltaX, deltaY })), watched: () => seen.reduce((sum, { of }) => sum + of.size, 0) })
    })
  })

/** Rows one after another, as they come and go. In the last two the canvas changes place and keeps its size. */
const ROWS: Up[] = [{ foot: 49 }, { foot: 49, banner: 37 }, { banner: 37 }, {}, { banner: 37 }, { foot: 61 }]

test('a message that comes or goes leaves a letter nobody touched where it is, in the frame of the change too', () =>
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

test('a warning is made room for while it stands, in the frame it comes, and the letter is back where it was when it ends', () =>
  editor(async ({ at, page, press }) => {
    const first = at(), up = await page({ warning: 37 })
    // 900 by 663, 37 px further down
    expect([up, at()]).toEqual([[289.758, 619.25, 0.558], up])
    await press('Encajar')
    expect(at()).toEqual(up)
    // a message over it covers, as ever
    expect(await page({ warning: 37, foot: 49 })).toEqual(up)
    expect(await page()).toEqual(first)
  }))

test('a view of one’s own stays where it is on the screen under a warning too', () =>
  editor(async ({ at, page, press, down, move, up }) => {
    const stays = async () => {
      const own = at()
      for (const row of [{ warning: 37 }, { warning: 54, foot: 49 }, {}]) expect([row, await page(row)]).toEqual([row, own])
    }
    await press('+')
    await stays()
    await press('Encajar')
    await act(async () => useDraw.setState({ tool: 'boceto' }))
    await down()
    await move(60, 150)
    await up()
    await stays()
  }))

test('a move by the wheel is a view of one’s own too', () =>
  editor(async ({ at, page, wheel }) => {
    const fitted = at()
    await wheel(0, 1)
    const own = at()
    expect(own).not.toEqual(fitted)
    for (const row of [{ warning: 37 }, {}]) expect([row, await page(row)]).toEqual([row, own])
  }))

test('a view of one’s own is still one after an edit: a warning does not take it', () =>
  editor(async ({ at, page, press, down, move, up }) => {
    await press('+')
    await act(async () => { setGrade('contorno') })
    const { x, y } = current()[0]!.segs[0]!.p0, [tx, ty, s] = at() as [number, number, number], px = tx + x * s, py = ty - y * s
    await down(px, py)
    await move(px + 4, py)
    await up()
    const own = at()
    expect(await page({ warning: 37 })).toEqual(own)
  }))

test('«Encajar» with an outline half drawn and a warning up brings the letter whole at once', () =>
  editor(async ({ at, page, press, down, up }) => {
    const fitted = await page({ warning: 37 })
    await page()
    await act(async () => useDraw.setState({ tool: 'pluma' }))
    await down()
    await up()
    const before = at()
    expect(await page({ warning: 37 })).toEqual(before)
    await press('Encajar')
    expect([useDraw.getState().draft?.nodes.length, at()]).toEqual([1, fitted])
  }))

test('a zoom by the button is about the middle of the canvas, and the next letter is fitted anew', () =>
  editor(async ({ at, press }) => {
    const open = (glyph: string) => act(async () => useStore.setState({ glyph })), first = at()
    await open('p')
    const p = at()
    await open('n')
    // what of the letter lies in the middle of a canvas of 900 by 700 that starts 100 down
    const middle = ([tx, ty, s]: number[]) => [(450 - tx!) / s!, (ty! - 450) / s!]
    await press('+')
    expect(at()[2]).toBeGreaterThan(first[2]!)
    middle(at()).forEach((v, i) => expect(v).toBeCloseTo(middle(first)[i]!, 0))
    await open('p')
    expect(at()).toEqual(p)
  }))

test('a warning that comes as another row goes is seen, though the canvas keeps its size and its place', () =>
  editor(async ({ at, page, press }) => {
    const fitted = await page({ warning: 37 })
    await page({ flag: 37 })
    await press('+')
    // what is there to fit to is another: a view of one's own ends, as when the flag goes alone
    expect(await page({ warning: 37 })).toEqual(fitted)
    await page({ banner: 37 })
    expect(await page({ warning: 37 })).toEqual(fitted)
  }))

test('a letter that was only edited is not a view of one’s own: a warning is made room for', () =>
  editor(async ({ at, page, down, move, up }) => {
    const fitted = await page({ warning: 37 })
    await page()
    await act(async () => { setGrade('contorno') })
    const { x, y } = current()[0]!.segs[0]!.p0, [tx, ty, s] = at() as [number, number, number], px = tx + x * s, py = ty - y * s
    await down(px, py)
    await move(px + 4, py)
    await up()
    expect((await page({ warning: 37 }))[2]).toBe(fitted[2]!)
  }))

test('a warning that comes with the canvas in hand, or an outline half drawn, waits for its end', () =>
  editor(async ({ at, page, down, move, up }) => {
    const first = at(), fitted = await page({ warning: 37 })
    await page()
    await down()
    await move(60, 150)
    expect(await page({ warning: 37 })).toEqual(first)
    // a window of another size does not wait
    expect((await page({ warning: 37, high: 484 }))[2]).toBeLessThan(fitted[2]!)
    await page({ warning: 37 })
    await up()
    expect(at()).toEqual(fitted)
    await page()
    await act(async () => useDraw.setState({ tool: 'pluma' }))
    await down()
    await up()
    const before = at()
    expect([useDraw.getState().draft?.nodes.length, await page({ warning: 37 })]).toEqual([1, before])
    await act(async () => useDraw.setState({ draft: null }))
    expect(at()).toEqual(fitted)
  }))

test('two warnings at once: the letter makes room for both, for the one that stays, and is back where it was; a view of one’s own stays', () =>
  editor(async ({ at, page, press }) => {
    const first = at(), one = await page({ warning: 37 }), both = await page({ warning: 67 })
    expect(await page({ warning: 37, second: 30 })).toEqual(both)
    expect(await page({ second: 37 })).toEqual(one)
    expect(await page()).toEqual(first)
    await press('+')
    const own = at()
    for (const up of [{ warning: 37, second: 30 }, { second: 30 }, {}]) expect([up, await page(up)]).toEqual([up, own])
  }))

test('a letter left with the canvas in hand holds back no warning of the next one', () =>
  editor(async ({ at, page, down, move }) => {
    const open = (glyph: string) => act(async () => useStore.setState({ glyph }))
    await open('p')
    const fitted = await page({ warning: 37 })
    await page()
    await open('n')
    await down()
    await move(60, 150)
    await open('p')
    expect(await page({ warning: 37 })).toEqual(fitted)
    expect(at()).toEqual(fitted)
  }))

test('an edit under a warning that already stands leaves the letter where it is', () =>
  editor(async ({ at, page, down, move, up }) => {
    await page({ warning: 37 })
    await act(async () => { setGrade('contorno') })
    const { x, y } = current()[0]!.segs[0]!.p0, before = at(), [tx, ty, s] = before as [number, number, number], px = tx + x * s, py = ty - y * s
    await down(px, py)
    await move(px + 4, py)
    await act(async () => useStore.getState().setParam('ascender', 1100))
    expect(at()).toEqual(before)
    await up()
    expect(at()).toEqual(before)
  }))

test('a view of one’s own ends when the canvas gets another width', () =>
  editor(async ({ at, page, press }) => {
    await press('+')
    const narrow = await page({ wide: 700 })
    await press('Encajar')
    expect(narrow).toEqual(at())
  }))

test('an editor that is left watches neither the canvas nor the rows any more', async () => {
  let watched = () => 0
  await editor(async (page) => {
    watched = page.watched
    expect(watched()).toBeGreaterThan(0)
  })
  expect(watched()).toBe(0)
})

test('the page marks the row of the banner as standing, and not the flag of a proposal', async () => {
  const page = await Bun.file(new URL('../../App.tsx', import.meta.url)).text(), row = (name: string) => page.match(new RegExp(`className="${name}"([^>]*)>`))![1]
  expect([row('banner-slot'), row('proposal-flag')]).toEqual([' {...standing()}', ' role="status"'])
})
