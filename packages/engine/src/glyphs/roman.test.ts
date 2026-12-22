import { expect, test } from 'bun:test'
import { buildWithParams, newProject, PARAM_SPECS, signature, type Params } from '../index'

const p = newProject('r'), book: Params = { ...p.masters[1].params, serif: 'bracket', contrast: 0.56, stress: -18, xHeight: 452, capHeight: 652, ascender: 706 }
const build = (over: Partial<Params>, names?: string[]) => buildWithParams(p, { ...book, ...over }, names && new Set(names))

test('no numeric knob changes the points of a book roman, so any two masters interpolate', () => {
  const ref = new Map(build({}).map((g) => [g.name, signature(g.contours)]))
  for (const k of ['weight', 'width', 'contrast', 'stress', 'aperture', 'squareness', 'slant', 'serifLength', 'serifWeight', 'serifBracket', 'serifTip', 'ball'] as const) {
    const s = PARAM_SPECS.find((x) => x.key === k)!
    for (const v of [s.min!, s.max!]) for (const g of build({ [k]: v })) {
      if (signature(g.contours) !== ref.get(g.name)) throw new Error(`${g.name} changes at ${k} ${v}`)
      expect(g.contours.every((c) => c.every((q) => Number.isFinite(q.p0.x + q.p0.y + (q.kind === 'C' ? q.c1.x + q.c2.y : 0))))).toBe(true)
    }
  }
})

test('stems meet their serifs, and heads lean only when the serif is bracketed', () => {
  const [n] = build({}, ['n']), [flat] = build({ serifBracket: 0 }, ['n']), [sans] = buildWithParams(p, { ...book, serif: 'none' }, new Set(['n']))
  const ends = (g: typeof n, y: number) => g.contours.flat().filter((q) => Math.abs(q.p0.y - y) < 0.01).map((q) => q.p0.x)
  // the foot is wider than the two stems of the sans, on both sides
  expect(Math.max(...ends(n, 0)) - Math.min(...ends(n, 0))).toBeGreaterThan(sans.xMax - sans.xMin)
  // a flat head puts four corners at the x-height; an oblique one passes it in a peak
  expect([ends(flat, 452).length > 1, ends(n, 452).length]).toEqual([true, 0])
})
