/// <reference types="bun" />
import { describe, expect, test } from 'bun:test'
import { newProject, paramsAt, pathContours, type GlyphEdit, type Project } from '@lab/engine'
import { corners, ellipse, everyNode, flip, insertNode, isSmoothAt, keyOf, move, nearestOn, pathToSvg, penNodes, penPath, pull, read, rectangle, removeNode, removeSelected, reversed, segsIn, setSeg, smooth, snap, stopsOf, type Path } from './draw'
import { adoptWarm, dragState, editKey, fontAt, isWarm, makeFont, paramsKey, shapeKey, warmData } from './engine'
import { toOutline } from './letter'
import { diffProjects } from './proposals'
import { withGlyphEdit } from './store'
import { readSvg, writeSvg } from './svg'

const path = (d: string): Path => ({ segs: pathContours(d)[0], closed: true })
const open = (d: string): Path => { const segs = pathContours(d)[0]; return { segs: segs.slice(0, -1), closed: false } }
const round = (p: Path) => read(p).pts.map((v) => [Math.round(v.x), Math.round(v.y)])
const O = ellipse({ x: 0, y: 0 }, { x: 200, y: 400 })

describe('points', () => {
  test('a node takes its handles; a smooth handle turns the other one, unless broken', () => {
    const top = read(O).nodes[1], m = move([O], new Set([keyOf(0, top.i)]), { x: 5, y: 7 })[0], a = read(O).pts, b = read(m).pts
    for (const i of [top.i, top.in!, top.out!]) expect([b[i].x - a[i].x, b[i].y - a[i].y]).toEqual([5, 7])
    const sel = new Set([keyOf(0, top.out!)]), turned = move([O], sel, { x: 0, y: -20 })[0], broken = move([O], sel, { x: 0, y: -20 }, { alt: true })[0]
    expect([isSmoothAt(turned, 1), read(turned).pts[top.in!].y > a[top.in!].y]).toEqual([true, true])
    expect([isSmoothAt(broken, 1), read(broken).pts[top.in!]]).toEqual([false, a[top.in!]])
    expect(isSmoothAt(move([O], sel, { x: 0, y: -20 }, { loose: new Set([keyOf(0, top.i)]) })[0], 1)).toBe(false)
  })
  test('a round join that turns a little keeps its turn: nothing jumps on the first touch', () => {
    const p = path('M0 0C0 50 40 100 100 100C150 105 200 60 200 0Z'), n = read(p).nodes[1], at = (d: { x: number; y: number }) => read(move([p], new Set([keyOf(0, n.out!)]), d)[0]).pts[n.in!], was = read(p).pts[n.in!]
    expect([isSmoothAt(p, 1), isSmoothAt(p, 1, 0.5)]).toEqual([true, false])
    expect(Math.hypot(at({ x: 0, y: 0.1 }).x - was.x, at({ x: 0, y: 0.1 }).y - was.y)).toBeLessThan(0.2)
    expect(at({ x: 0, y: 20 }).y).toBeLessThan(was.y - 15)
  })
  test('next to a straight side the handle keeps its direction', () => {
    const arch = path('M0 0L0 300C0 450 200 450 200 300L200 0Z'), n = read(arch).nodes[1]
    expect(round(move([arch], new Set([keyOf(0, n.out!)]), { x: 40, y: 30 })[0])[n.out!]).toEqual([0, 480])
    // and turns with the side when its far end moves
    expect(isSmoothAt(move([arch], new Set([keyOf(0, 0)]), { x: 60, y: 0 })[0], 1)).toBe(true)
  })
  test('pulling a segment: a line moves whole, a curve follows the pointer and stays smooth', () => {
    expect(round(pull([rectangle({ x: 0, y: 0 }, { x: 100, y: 100 })], 0, 0, 0.5, { x: -10, y: 0 })[0])).toEqual([[-10, 0], [-10, 100], [100, 100], [100, 0]])
    const q = pull([O], 0, 0, 0.5, { x: -20, y: 20 })[0]
    expect([0, 1, 2, 3].every((n) => isSmoothAt(q, n))).toBe(true)
    expect(nearestOn([q], { x: 0, y: 400 }).dist).toBeLessThan(nearestOn([O], { x: 0, y: 400 }).dist)
  })
})

describe('structure', () => {
  test('inserting a point changes nothing and removing it gives the curve back, first node included', () => {
    for (const t of [0.3, 0.5, 0.71]) expect(round(removeNode(insertNode(O, 2, t), 3)!)).toEqual(round(O))
    const s = insertNode({ ...open('M0 0C0 100 100 200 200 200L300 200'), ws: [1, 2, 1] }, 0, 0.5)
    expect([s.ws, removeNode(s, 1)!.ws, removeNode(s, 0)!.segs.length, removeNode(s, 3)!.segs.length]).toEqual([[1, 1.5, 2, 1], [1, 2, 1], 2, 2])
    expect(removeNode(O, 0)!.segs.length).toBe(3)
  })
  test('removing leaves no scraps', () => {
    const r = rectangle({ x: 0, y: 0 }, { x: 10, y: 10 })
    expect([removeSelected([r, O], new Set(everyNode([r]))).length, removeSelected([r], new Set([keyOf(0, 0), keyOf(0, 1), keyOf(0, 2)])).length]).toEqual([1, 0])
  })
  test('smoothing a corner makes curves of its lines', () => {
    const q = smooth(rectangle({ x: 0, y: 0 }, { x: 100, y: 100 }), 1)
    expect([isSmoothAt(q, 1), q.segs.map((s) => s.kind).join('')]).toEqual([true, 'CCLL'])
    expect(setSeg(setSeg(q, 0, 'L'), 1, 'L').segs.map((s) => s.kind).join('')).toBe('LLLL')
  })
  test('mirroring keeps ink as ink and reversing twice is nothing', () => {
    const r = path('M0 0L0 100L50 100L80 0Z'), area = (p: Path) => p.segs.reduce((s, g) => s + g.p0.x * g.p1.y - g.p1.x * g.p0.y, 0), m = flip([r], new Set([0]), 'h', true)[0]
    expect([area(m), pathToSvg(reversed(reversed(r)))]).toEqual([area(r), pathToSvg(r)])
    expect(reversed({ ...open('M0 0L10 0L20 0'), ws: [1, 2, 3], ends: ['round', 'flat'] })).toMatchObject({ ws: [3, 2, 1], ends: ['flat', 'round'] })
  })
  test('segments with both ends selected', () => expect(segsIn([O], new Set([keyOf(0, 0), keyOf(0, 3)]))).toEqual([[0, 0]]))
})

test('snapping takes the nearest stop and says where it comes from', () => {
  const s = stopsOf([rectangle({ x: 0, y: 0 }, { x: 100, y: 498 })], new Set([keyOf(0, 0)]), [0], [0, 500])
  expect(snap({ x: 103, y: 499.4 }, s, 5)).toMatchObject({ p: { x: 100, y: 500 }, guides: [{ axis: 'x', v: 100, from: { x: 100 } }, { axis: 'y', v: 500 }] })
  expect(snap({ x: 50, y: 250 }, s, 5).guides).toEqual([])
})
test('pen: clicks are corners, drags are curves, and a path can be taken up again', () => {
  const q = penPath([{ p: { x: 0, y: 0 } }, { p: { x: 0, y: 100 } }, { p: { x: 100, y: 200 }, in: { x: 50, y: 200 }, out: { x: 150, y: 200 } }], true)!
  expect(q.segs.map((s) => s.kind).join('')).toBe('LCC')
  expect(penPath(penNodes(q), true)).toEqual(q)
  expect(penPath([{ p: { x: 0, y: 0 } }], false)).toBeNull()
  expect(corners({ x: 10, y: 10 }, { x: 30, y: 15 }, true, true)).toEqual([{ x: -10, y: -10 }, { x: 30, y: 30 }])
})

describe('clipboard', () => {
  test('a screen drawing lands on the baseline at cap height; font units stay', () => {
    const figma = '<svg width="24" height="24" viewBox="0 0 24 24"><defs><clipPath id="a"><rect width="24" height="24"/></clipPath></defs><g transform="translate(2 2)"><path d="M0 0H10V20H0Z"/></g></svg>'
    const { paths, fitted } = readSvg(figma, 700, 60)!
    expect([fitted, paths.length, round(paths[0])]).toEqual([true, 1, [[60, 700], [410, 700], [410, 0], [60, 0]]])
    expect(readSvg('M50 0L50 700L300 700Z', 700, 60)).toMatchObject({ fitted: false })
    expect([readSvg('hola', 700, 0), readSvg('Mañana', 700, 0)]).toEqual([null, null])
  })
  test('circles and glued arc flags', () => {
    const c = readSvg('<svg><circle cx="5" cy="5" r="5"/></svg>', 700, 0)!.paths[0]
    expect([c.segs.length, round(c).flat().every((v) => v >= -1 && v <= 701)]).toEqual([4, true])
    expect(readSvg('<svg><path d="M0 0a5 5 0 01.5 10z"/></svg>', 100, 0)!.paths[0].segs[0].kind).toBe('C')
  })
  test('what the lab copies comes back the same', () => {
    const back = readSvg(writeSvg([O]), 700, 0)!
    expect([back.fitted, round(back.paths[0])]).toEqual([false, round(O)])
  })
})

describe('the font behind the editor', () => {
  const p = newProject('x', 'X'), put = (q: Project, name: string, e: GlyphEdit) => withGlyphEdit(q, name, e), n = toOutline(p, 'n')
  test('weights of an outline never collide, and the first outline does not rebuild the rest', () => {
    const q = put(p, 'n', n), at = (wght: number) => fontAt('f', q, { wght })
    expect(new Set([450, 500, 600].map((w) => at(w).glyph('n')!.d)).size).toBe(3)
    expect(at(500).glyph('o')).toBe(fontAt('f', p, { wght: 500 }).glyph('o'))
    expect(paramsKey(paramsAt(q, { wght: 500 }))).not.toBe(paramsKey(paramsAt(p, { wght: 500 })))
  })
  test('accents and the i without its dot follow the base', () => {
    const e = toOutline(p, 'l'), i = put(p, 'i', e), f = fontAt('f', i, { wght: 400 }), g = fontAt('f', p, { wght: 400 })
    for (const name of ['dotlessi', 'iacute', 'i']) expect([name, f.glyph(name)!.d === g.glyph(name)!.d]).toEqual([name, false])
    // an accent with an edit of its own still changes when its base does
    const own = put(p, 'aacute', { lsb: 5 }), then = put(own, 'a', toOutline(p, 'o'))
    expect(fontAt('f', then, { wght: 400 }).glyph('aacute')!.d).not.toBe(fontAt('f', own, { wght: 400 }).glyph('aacute')!.d)
  })
  test('an empty canvas: only what is drawn or kept, with the knobs as guide', () => {
    const f = fontAt('f', { ...put(p, 'n', n), blank: { kept: ['o'] } }, { wght: 400 })
    expect([f.has('n'), f.has('ntilde'), f.has('o'), f.has('a'), f.glyph('a'), f.cmap.has('a'), !!f.guide('a')!.d, f.names.includes('a')]).toEqual([true, true, true, false, null, false, true, true])
  })
  test('glyphs of the designer have a name to type', () => {
    const f = fontAt('f', put({ ...p, extra: [{ name: 'n.ss01', category: 'lower' }] }, 'n.ss01', n), { wght: 400 })
    expect([f.glyph('n.ss01')!.advance, f.has('n.ss01')]).toEqual([f.glyph('n')!.advance, true])
  })
  test('a worker and the page agree on the keys of a drawing', () => {
    const q = put({ ...p, id: 'w' }, 'n', { ...n, lsb: 3 }), params = paramsAt(q, { wght: 520 }), f = makeFont('w', q, params)
    expect(isWarm(f, 'nn')).toBe(false)
    adoptWarm(q, params, structuredClone(warmData(structuredClone(q), structuredClone(params), 'nn')))
    expect(isWarm(makeFont('w', q, params), 'nn')).toBe(true)
  })
  test('while dragging, kerning waits; afterwards it is the real one', () => {
    const params = paramsAt(p, { wght: 400 }), kern = (q: Project) => makeFont('k', q, params).kern('T', 'o'), before = kern(p), q = put(p, 'T', toOutline(p, 'l'))
    dragState.active = true
    const during = kern(q)
    dragState.active = false
    expect([during === before, kern(q) === before]).toEqual([true, false])
  })
  test('edits are kept, summed up in words, and notes do not count as drawing', () => {
    const r: GlyphEdit = { retouch: { sig: 'L', moves: [[0, 0, 1, 0], [0, 1, 0, 0]] } }, q = put(put(p, 'n', { ...n, note: 'x' }), 'o', r)
    expect([q.glyphEdits.n.drawing, q.glyphEdits.o.retouch!.moves.length, put(p, 'o', { retouch: { sig: 'L', moves: [] } }).glyphEdits.o]).toEqual([n.drawing, 1, undefined])
    expect(diffProjects(p, { ...q, blank: { kept: ['a'] } }).map((c) => (c.kind === 'glyph' ? `${c.glyph}: ${c.summary}` : c.kind === 'meta' ? `${c.key}: ${c.to}` : ''))).toEqual(['n: contorno propio · nota', 'o: retoque de 1 punto', 'lienzo: 1 letra conservada'])
    expect([editKey({ lsb: 1, note: 'a' }) === editKey({ lsb: 1 }), shapeKey(q) === shapeKey(p)]).toEqual([true, false])
  })
})
