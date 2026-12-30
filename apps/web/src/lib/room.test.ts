import { expect, test } from 'bun:test'
import { passing, standing, watchPlace, type Place } from './room'

test('a row that comes and goes is marked with its height at rest, which is also its least height', () => {
  expect(passing(24)).toEqual({ 'data-passing': 24, style: { minHeight: 24 } })
  expect(standing(24)).toEqual({ 'data-standing': 24, style: { minHeight: 24 } })
  expect(passing()).toEqual({ 'data-passing': 0, style: { minHeight: 0 } })
})

type Kind = 'passing' | 'standing'
/** A marked row of the page: its kind, its height at rest and the height it has now. */
type Up = [Kind, number, number]

/** What `watchPlace` tells of a canvas of 900 by 700 at rest, laid out in a page with these rows above and below it. */
const placeIn = (above: Up[], below: Up[]) => {
  const page = globalThis as unknown as Record<string, unknown>, had = { document: page.document, ResizeObserver: page.ResizeObserver }
  let top = 100, told: Place | undefined, look = () => {}
  const element = (kind: Kind | 'canvas', rest: number, at: { width: number; height: number; top: number }) => ({ kind, dataset: { [kind]: String(rest) }, getBoundingClientRect: () => at })
  const row = ([kind, rest, height]: Up) => {
    const made = element(kind, rest, { width: 900, height, top })
    top += height
    return made
  }
  const first = above.map(row), height = 824 - [...above, ...below].reduce((sum, [, , h]) => sum + h, 0)
  const canvas = element('canvas', 0, { width: 900, height, top })
  top += height
  const rows = [...first, ...below.map(row)]
  page.document = { querySelectorAll: (selector: string) => rows.filter((r) => selector === `[data-${r.kind}]`) }
  page.ResizeObserver = class { constructor(f: () => void) { look = f } observe() {} disconnect() {} }
  try {
    watchPlace(canvas as unknown as HTMLElement, (place) => (told = place))
    look()
    return told!
  } finally {
    for (const [name, was] of Object.entries(had)) was === undefined ? Reflect.deleteProperty(page, name) : (page[name] = was)
  }
}

const orders = <T>(of: T[]): T[][] => (of.length < 2 ? [of] : of.flatMap((first, i) => orders(of.filter((_, j) => j !== i)).map((rest) => [first, ...rest])))

test('what there is to fit to, and the room, are the same in whatever order the rows lie above the canvas and below it', () => {
  // a standing row that is up, a passing one that is up, and a passing one at rest with a height of its own
  const rows: Up[] = [['standing', 0, 37], ['passing', 0, 41], ['passing', 24, 49]]
  // rows at rest, from the top of the window
  for (const order of orders(rows))
    for (let cut = 0; cut <= order.length; cut++) {
      const above = order.slice(0, cut), below = order.slice(cut), { free, room } = placeIn(above, below)
      const sum = (of: Up[], h: (up: Up) => number) => of.reduce((to, up) => to + h(up), 0)
      const atRest = (of: Up[]) => sum(of, ([, rest]) => rest), standingUp = (of: Up[]) => sum(of, ([kind, rest, h]) => (kind === 'standing' ? h : rest))
      expect([order, cut, free.top, free.h, room.top, room.h]).toEqual([order, cut, 100 + standingUp(above), 824 - standingUp(order), 100 + atRest(above), 824 - atRest(order)])
    }
})
