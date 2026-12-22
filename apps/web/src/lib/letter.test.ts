/// <reference types="bun" />
import { describe, expect, test } from 'bun:test'
import { drawingProblem, flatten, newProject, outlineOf, paramsAt, paramsOf, pathContours, signature, type GlyphEdit, type Pt, type Project } from '@lab/engine'
import { insertNode, keyOf, move, rectangle, removeSelected, type Path } from './draw'
import { fontAt } from './engine'
import { built, edited, gradeOf, isPaused, nearestMaster, pathsOf, toKnobs, toOutline, toStrokes, withMargin, withPaths, type Where } from './letter'

const p = newProject('x', 'X'), ids = p.masters.map((m) => m.id)
const put = (q: Project, name: string, e: GlyphEdit): Project => ({ ...q, glyphEdits: { ...q.glyphEdits, [name]: e } })
const knobs = (q: Project, patch: object): Project => ({ ...q, masters: q.masters.map((m) => ({ ...m, params: { ...m.params, ...patch } })) })
const at = (q: Project, id = 'regular'): Where => ({ master: id, params: paramsOf(q, q.masters.find((m) => m.id === id)!) })
const look = (q: Project, name: string, id = 'regular') => built(q, at(q, id).params, name)!
const pts = (q: Project, name: string, id = 'regular') => look(q, name, id).contours.flatMap((c) => c.map((s) => s.p0))
const far = (a: Pt[], b: Pt[]) => Math.max(...a.map((v, i) => Math.hypot(v.x - b[i].x, v.y - b[i].y)))
/** Largest distance from a point of one drawing to the other drawing. */
const off = (a: Project, b: Project, name: string, id = 'regular') => {
  const poly = (q: Project) => look(q, name, id).contours.map((c) => flatten(c, 40)), A = poly(a), B = poly(b)
  const gap = (v: Pt, ps: Pt[][]) => Math.min(...ps.flatMap((c) => c.map((s, i) => { const e = c[(i + 1) % c.length], l = (e.x - s.x) ** 2 + (e.y - s.y) ** 2, t = l ? Math.max(0, Math.min(1, ((v.x - s.x) * (e.x - s.x) + (v.y - s.y) * (e.y - s.y)) / l)) : 0; return Math.hypot(v.x - s.x - t * (e.x - s.x), v.y - s.y - t * (e.y - s.y)) })))
  return Math.max(...A.flat().map((v) => gap(v, B)), ...B.flat().map((v) => gap(v, A)))
}
const right = (d: Pt) => (ps: Path[]) => move(ps, new Set([keyOf(0, 0)]), d)
const italic = knobs(p, { slant: 12 })

describe('contorno', () => {
  test('converting keeps the look, whatever the letter carried', () => {
    const base = built(italic, at(italic).params, 'a')!
    const e: GlyphEdit = { lsb: 7, rsb: -4, nudges: [{ stroke: 0, node: 1, dx: 12, dy: 5 }], paramDeltas: { weight: 6, slant: 3, spacing: 0.2 }, retouch: { sig: signature(base.contours), moves: [[0, 0, 9, 4]] } }
    const q = put(italic, 'a', e), r = put(q, 'a', toOutline(q, 'a'))
    expect([gradeOf(r.glyphEdits.a), r.glyphEdits.a.retouch, r.glyphEdits.a.lsb]).toEqual(['contorno', undefined, 7])
    for (const id of ids) expect([far(pts(q, 'a', id), pts(r, 'a', id)) < 0.05, Math.abs(look(q, 'a', id).advance - look(r, 'a', id).advance) <= 1]).toEqual([true, true])
    expect(far(pts(q, 'aacute'), pts(r, 'aacute'))).toBeLessThan(1)
  })
  test('Bold moves alone: Regular stays and Medium goes halfway', () => {
    const q = put(p, 'n', toOutline(p, 'n')), r = put(q, 'n', edited(q, 'n', at(q, 'bold'), right({ x: 40, y: 0 })))
    expect(pts(r, 'n')).toEqual(pts(q, 'n'))
    expect(pts(r, 'n', 'bold')[0].x - pts(q, 'n', 'bold')[0].x).toBeCloseTo(40, 1)
    const mid = (z: Project) => fontAt('m', z, { wght: 600 }).glyph('n')!.contours[0][0].p0.x
    expect(mid(r) - mid(q)).toBeCloseTo(20, 1)
    expect(paramsAt(r, { wght: 600 }).mix).toEqual({ regular: 0.5, bold: 0.5 })
  })
  test('«Todos» moves every master; structure always does', () => {
    const q = put(p, 'n', toOutline(p, 'n')), all = put(q, 'n', edited(q, 'n', { ...at(q), master: 'all' }, right({ x: 10, y: 0 })))
    for (const id of ids) expect(pts(all, 'n', id)[0].x - pts(q, 'n', id)[0].x).toBeCloseTo(10, 1)
    const e = edited(q, 'n', at(q, 'bold'), (ps) => ps.map((c, i) => (i ? c : insertNode(c, 0, 0.5))), true)
    expect(drawingProblem(e.drawing!, ids)).toBeNull()
    expect(look(put(q, 'n', e), 'n', 'light').contours[0].length).toBe(look(q, 'n', 'light').contours[0].length + 1)
  })
  test('a structural change on a knob letter makes the outline by itself', () => {
    const e = edited(p, 'n', at(p), (ps) => ps.map((c, i) => (i ? c : insertNode(c, 0, 0.5))), true)
    expect([gradeOf(e), drawingProblem(e.drawing!, ids)]).toEqual(['contorno', null])
    expect(off(p, put(p, 'n', e), 'n', 'bold')).toBeLessThan(0.05)
  })
  test('editing after the slant and spacing changed keeps the rest where it is seen', () => {
    const q = knobs(put(p, 'n', toOutline(p, 'n')), { slant: 10, spacing: 1.3 }), r = put(q, 'n', edited(q, 'n', at(q), right({ x: 0, y: 30 })))
    const a = pts(q, 'n'), b = pts(r, 'n')
    expect(far(a.slice(1), b.slice(1))).toBeLessThan(0.05)
    expect([b[0].x - a[0].x, b[0].y - a[0].y].map((v) => Math.round(v) + 0)).toEqual([0, 30])
    expect(look(r, 'n').advance).toBe(look(q, 'n').advance)
  })
  test('margins: the left one carries the ink, the right one only the width', () => {
    const q = put(p, 'n', toOutline(p, 'n')), l = put(q, 'n', withMargin(q, 'n', at(q), 'left', 15)), r = put(q, 'n', withMargin(q, 'n', at(q), 'right', -8))
    const of = (z: Project, id?: string) => [look(z, 'n', id).lsb, look(z, 'n', id).rsb], [a, b] = of(q)
    expect([of(l), of(r), of(l, 'bold')]).toEqual([[a + 15, b], [a, b - 8], of(q, 'bold')])
  })
  test('a hole pasted in a shape cuts it', () => {
    const blank = { ...p, blank: { kept: [] } }, one = put(blank, 'n', withPaths(blank, 'n', at(p), 'contorno', [rectangle({ x: 50, y: 0 }, { x: 450, y: 500 })]))
    const two = put(one, 'n', withPaths(one, 'n', at(p), 'contorno', [rectangle({ x: 150, y: 100 }, { x: 350, y: 400 })]))
    const area = look(two, 'n').contours.map((c) => Math.sign(flatten(c).reduce((s, v, i, l) => { const w = l[(i + 1) % l.length]; return s + v.x * w.y - w.x * v.y }, 0)))
    expect(area).toEqual([-1, 1])
    expect(look(one, 'n').advance).toBe(look(p, 'n').advance)
  })
  test('erasing the last contour of an empty canvas leaves the letter undrawn', () => {
    const blank = { ...p, blank: { kept: [] } }, one = put(blank, 'n', withPaths(blank, 'n', at(p), 'contorno', [rectangle({ x: 50, y: 0 }, { x: 450, y: 500 })]))
    expect(edited(one, 'n', at(p), () => [], true).drawing).toBeUndefined()
    expect(edited(put(p, 'n', toOutline(p, 'n')), 'n', at(p), () => [], true).drawing).toBeDefined()
  })
})

describe('retoque', () => {
  test('a point goes where it was dragged, slanted or not, on every weight, and adds up', () => {
    const d = { x: 14, y: 22 }, once = put(italic, 'o', edited(italic, 'o', at(italic), right(d))), twice = put(once, 'o', edited(once, 'o', at(once), right({ x: -14, y: 0 }))), tan = Math.tan((12 * Math.PI) / 180)
    expect(gradeOf(once.glyphEdits.o)).toBe('retoque')
    for (const id of ids) {
      const a = pts(italic, 'o', id), b = pts(once, 'o', id), shift = b[2].x - a[2].x
      expect([b[0].x - a[0].x - shift, b[0].y - a[0].y].map((v) => +v.toFixed(1))).toEqual([14, 22])
    }
    // stored upright: the slant is added when the letter is drawn
    expect(twice.glyphEdits.o.retouch!.moves.find((m) => m[1] === 0)!.slice(2)).toEqual([expect.closeTo(-22 * tan, 1), 22])
  })
  test('it survives a weight change and pauses with another structure', () => {
    const q = put(p, 'n', edited(p, 'n', at(p), right({ x: 20, y: 0 }))), heavy = knobs(q, { weight: 120 }), slab = knobs(q, { serif: 'slab' })
    expect([isPaused(q, at(q).params, 'n'), isPaused(heavy, at(heavy).params, 'n'), isPaused(slab, at(slab).params, 'n')]).toEqual([false, false, true])
    expect(far(pts(heavy, 'n'), pts(knobs(p, { weight: 120 }), 'n'))).toBeGreaterThan(5)
  })
})

describe('trazo', () => {
  test('the knobs skeleton becomes strokes that look the same', () => {
    for (const [name, tol] of [['n', 2], ['o', 1], ['a', 6], ['s', 4], ['A', 2], ['i', 3]] as const) {
      const q = put(p, name, toStrokes(p, at(p).params, name)!), d = off(p, q, name)
      expect([name, d < tol || d, drawingProblem(q.glyphEdits[name].drawing!, ids), Math.abs(look(q, name).advance - look(p, name).advance) <= 1]).toEqual([name, true, null, true])
    }
  })
  test('what is seen is what is edited, at another weight, height and slant', () => {
    const s = put(p, 'h', toStrokes(p, at(p).params, 'h')!)
    for (const q of [s, knobs(s, { slant: 9 }), knobs(s, { xHeight: 580, width: 1.15, slant: 9, spacing: 1.2 })]) for (const id of ids) {
      const w = at(q, id), before = pathsOf(q, w.params, 'h'), d = { x: -30, y: 12 }
      const r = put(q, 'h', edited(q, 'h', w, (ps) => move(ps, new Set([keyOf(0, 0)]), d))), after = pathsOf(r, w.params, 'h')
      const [a, b] = [before[0].segs[0].p0, after[0].segs[0].p0]
      expect([b.x - a.x, b.y - a.y].map((v) => Math.abs(v)).every((v, i) => Math.abs(v - Math.abs([d.x, d.y][i])) < 2)).toBe(true)
      expect(far(before[1].segs.map((g) => g.p1), after[1].segs.map((g) => g.p1))).toBeLessThan(3)
      expect(Math.abs(look(r, 'h', id).advance - look(q, 'h', id).advance)).toBeLessThanOrEqual(1)
    }
  })
  test('a stroke drawn on nothing stays where it was drawn; inked on an outline, every weight has its own', () => {
    const blank = { ...italic, blank: { kept: [] } }, line: Path = { closed: false, segs: [{ kind: 'L', p0: { x: 100, y: 0 }, p1: { x: 200, y: 500 } }] }
    const q = put(blank, 'l', withPaths(blank, 'l', at(blank), 'trazo', [line]))
    expect(pathsOf(q, at(q).params, 'l')[0].segs[0]).toEqual({ kind: 'L', p0: { x: expect.closeTo(100, 1), y: expect.closeTo(0, 1) }, p1: { x: expect.closeTo(200, 1), y: expect.closeTo(500, 1) } })
    const o = put(p, 'n', toOutline(p, 'n')), r = put(o, 'n', withPaths(o, 'n', at(o), 'trazo', [line])), thick = (id: string) => { const xs = look(r, 'n', id).contours.at(-1)!.map((g) => g.p0).filter((v) => v.y < 50).map((v) => v.x); return Math.max(...xs) - Math.min(...xs) }
    expect([gradeOf(r.glyphEdits.n), drawingProblem(r.glyphEdits.n.drawing!, ids)]).toEqual(['contorno', null])
    expect(thick('bold')).toBeGreaterThan(thick('light') * 2)
  })
  test('erasing the last stroke goes back to the knobs, never to a drawing with nothing in it', () => {
    const q = put(p, 'l', toStrokes(p, at(p).params, 'l')!)
    expect(edited(q, 'l', at(q), (ps) => removeSelected(ps, new Set(ps.flatMap((_, i) => [keyOf(i, 0), keyOf(i, 1)]))), true).drawing).toBeUndefined()
  })
})

test('grades: back to the knobs keeps the other adjustments', () => {
  expect(toKnobs({ lsb: 3, drawing: outlineOf(p, 'n'), retouch: { sig: 'L', moves: [] } })).toEqual({ lsb: 3 })
  expect(pathContours(outlineOf(p, 'n').masters.regular.d).length).toBe(pathsOf(p, at(p).params, 'n').length)
})
test('the nearest master to a weight in between', () => {
  expect([310, 390, 590, 610].map((wght) => nearestMaster(p, { wght }).id)).toEqual(['light', 'regular', 'regular', 'bold'])
})
