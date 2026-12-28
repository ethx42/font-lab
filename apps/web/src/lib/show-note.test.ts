import { expect, test } from 'bun:test'
import { showNote } from './show-note'

type Box = { top: number; bottom: number; overflowY: string; clientHeight: number; scrollHeight: number; clientTop: number; scrollTop: number; parentElement: Box | null; getBoundingClientRect: () => { top: number; bottom: number } }
/** A box of a page with no layout: where it is, and whether it scrolls. `tall` is how much of it shows, when it has more than that. */
const box = (top: number, bottom: number, overflowY = 'visible', more = 0): Box => {
  const it: Box = { top, bottom, overflowY, clientHeight: bottom - top, scrollHeight: bottom - top + more, clientTop: 0, scrollTop: 0, parentElement: null, getBoundingClientRect: () => ({ top: it.top, bottom: it.bottom }) }
  return it
}
/** A note at `note` under a field at `field`, inside `around`, the nearest first; the page's own two boxes outside them all. */
const shown = (field: [number, number], note: [number, number], ...around: Box[]) => {
  const body = box(0, 600, 'auto', 900), root = box(0, 600, 'auto', 900), said = box(...note), typed = box(...field)
  const all = [said, ...around, body, root]
  all.slice(1).forEach((outer, i) => (all[i].parentElement = outer))
  Object.assign(said, { ownerDocument: { body, documentElement: root, defaultView: { getComputedStyle: (of: Box) => of } } })
  showNote(said as unknown as Element, typed as unknown as Element)
  return [...around, body, root].map((b) => b.scrollTop)
}
const panel = (top = 100, bottom = 500, more = 900) => box(top, bottom, 'auto', more)

test('a note past the bottom of the panel is brought in by the least that shows it', () => {
  expect(shown([470, 494], [498, 522], panel())).toEqual([22, 0, 0])
})

test('a note already in view moves nothing', () => {
  expect(shown([440, 464], [468, 492], panel())).toEqual([0, 0, 0])
})

test('the field comes first: where both do not fit, the panel moves only until the field’s top is at its own', () => {
  expect(shown([105, 129], [133, 160], panel(100, 130))).toEqual([5, 0, 0])
})

test('a field above what shows is brought back with its note', () => {
  expect(shown([90, 114], [118, 142], panel())).toEqual([-10, 0, 0])
})

test('a box only a script can scroll is never moved, inside the panel or around it, and one with nothing to scroll is passed by', () => {
  const [inside, empty, scrolls, app] = [box(480, 500, 'hidden', 50), box(100, 500, 'auto'), panel(), box(0, 500, 'hidden', 300)]
  expect(shown([470, 494], [498, 522], inside, empty, scrolls, app)).toEqual([0, 0, 22, 0, 0, 0])
})

test('with no box the person can scroll, nothing moves: not the page either', () => {
  expect(shown([590, 614], [618, 642], box(0, 500, 'hidden', 300), box(100, 500, 'auto'))).toEqual([0, 0, 0, 0])
})

test('a panel already scrolled moves on from where it is, counted from inside its border', () => {
  const scrolled = Object.assign(panel(), { scrollTop: 40, clientTop: 3 })
  expect(shown([470, 494], [498, 522], scrolled)).toEqual([59, 0, 0])
})

test('only the nearest box the person can scroll moves: a row its note runs out of is passed by, and what is around the panel stays', () => {
  const [row, inner, outer] = [box(465, 499, 'visible', 23), box(100, 500, 'scroll', 900), box(0, 400, 'auto', 900)]
  expect(shown([470, 494], [498, 522], row, inner, outer)).toEqual([0, 22, 0, 0, 0])
})

test('the page is never moved, whatever it says of itself, with a note past its bottom', () => {
  expect(shown([590, 614], [618, 642])).toEqual([0, 0])
})
