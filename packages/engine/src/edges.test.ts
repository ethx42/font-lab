import { expect, test } from 'bun:test'
import { checkCompatibility } from './checks'
import { type Drawing, frameOf } from './drawing'
import { make } from './judge-cases'
import { unfairness } from './fairness'
import { type Contour, type Pt, add, bounds, contourArea, cubicAt, dot, len, mul, sub } from './geometry'
import { PARAM_SPECS, type Params, resolve } from './params'
import { masterParams } from './project'
import { buildMaster, newProject, type Project } from './project'
import { type Stroke, exactEdges, expandStroke, penThickness } from './stroke'
import { GLYPHS } from './glyphs'
import { bowl } from './glyphs/shapes'
import { sk } from './skeleton'

const E = 0.5523
const oval = (rx: number, ry: number): Contour => ([[1, 0, 0, 1], [0, 1, -1, 0], [-1, 0, 0, -1], [0, -1, 1, 0]] as const).map(([a, b, c, d]) => ({ kind: 'C', p0: { x: a * rx, y: b * ry }, c1: { x: (a + c * E) * rx, y: (b + d * E) * ry }, c2: { x: (c + a * E) * rx, y: (d + b * E) * ry }, p1: { x: c * rx, y: d * ry } }))
const slanted = (edge: 'exact' | 'classic', patch = {}): Project => { const p = newProject('x'); return { ...p, masters: p.masters.map((m) => ({ ...m, params: { ...m.params, contrast: 0.5, stress: -22, squareness: 0, ...patch, edge } })) } }
const worst = (p: Project, names: string[]) => p.masters.flatMap((m) => buildMaster(p, m, new Set(names)).flatMap((g) => unfairness(g.contours).filter((u) => u.size > 5).map((u) => `${m.id} ${g.name} ${u.id}`)))

test('the measure lets a clean oval through and sees a dent, whatever the kind of join', () => {
  expect(unfairness([oval(200, 250)])).toEqual([])
  // a hollow between two joins that stay in line: no kink, and yet a dent
  const c = oval(200, 250)
  const [p, q] = [{ x: 40, y: 262 }, { x: -40, y: 262 }], notched: Contour = [{ kind: 'C', p0: { x: 200, y: 0 }, c1: { x: 200, y: 180 }, c2: { x: 120, y: 270 }, p1: p }, { kind: 'C', p0: p, c1: { x: 20, y: 260 }, c2: { x: -20, y: 260 }, p1: q }, { kind: 'C', p0: q, c1: { x: -120, y: 270 }, c2: { x: -200, y: 180 }, p1: { x: -200, y: 0 } }, c[2], c[3]]
  expect(unfairness([notched]).map((u) => u.id)).toEqual(['dent'])
})
test('rounds of a slanted pen come out clean in every weight; the older strokes do not', () => {
  const rounds = ['o', 'O', 'c', 'C', 'e', 'n', 'S', 's', 'B', 'eight']
  expect(worst(slanted('exact'), rounds)).toEqual([])
  expect(worst(slanted('classic'), rounds).length).toBeGreaterThan(20)
})
test('squareness is one curve and not a polygon', () => {
  const p = slanted('exact', { stress: 0, contrast: 0.2, squareness: 0.6 })
  expect(worst(p, ['o', 'O', 'D', 'three'])).toEqual([])
  // the counters of a bold B are smaller than its pen
  expect(worst({ ...p, masters: p.masters.slice(0, 2) }, ['B'])).toEqual([])
})
test('an edge stays within a unit of the pen and keeps the size of the letter', () => {
  for (const m of slanted('exact').masters) {
    const c = resolve(m.params), s = bowl(c, 300, 250, 170, 210), { sides, off } = exactEdges(s, c.pen), out = bounds(sides)!
    expect(off).toBeLessThan(1)
    expect(out.xMax).toBeCloseTo(470 + (penThickness(c.pen, { x: 0, y: 1 }) * c.p.roundComp) / 2, 0)
    // a node at an extreme of the skeleton is at an extreme of both edges
    for (const e of sides) { const g = e[0]; if (g.kind === 'C') expect(Math.abs(cubicAt(g.p0, g.c1, g.c2, g.p1, 0.001).x - g.p0.x)).toBeLessThan(0.01) }
  }
})
test('every weight has the same points, also where the pen is wider than the curve', () => {
  const p = slanted('exact', { width: 0.74, squareness: 0.6 })
  expect(checkCompatibility(p.masters.map((master) => ({ master, glyphs: buildMaster(p, master), kern: [] })))).toEqual([])
})
test('a thickness of 1 given by the designer counts as much as any other', () => {
  const p = slanted('exact'), regular = p.masters[1]
  const area = (w: number) => {
    const drawing: Drawing = { kind: 'strokes', strokes: [{ d: 'M50 0C50 200 150 290 250 300C350 310 450 200 450 0', ws: [0.4, w, 0.4] }], ref: frameOf(masterParams(regular)), lsb: 50, rsb: 50 }
    return Math.abs(buildMaster({ ...p, glyphEdits: { o: { drawing } } }, regular, new Set(['o']))[0].contours.reduce((sum, c) => sum + contourArea(c), 0))
  }
  expect(Math.abs(area(1) / area(1.001) - 1)).toBeLessThan(0.01)
})
/** From a point to an outline. */
const dist = (p: Pt, l: Pt[]) => Math.min(...l.map((a, i) => { const d = sub(l[(i + 1) % l.length], a), t = Math.max(0, Math.min(1, dot(sub(p, a), d) / (dot(d, d) || 1))); return len(sub(p, add(a, mul(d, t)))) }))
const apartFrom = (a: Pt[], b: Pt[]) => Math.max(...a.map((p) => dist(p, b)), ...b.map((p) => dist(p, a)))

test('a hair more of weight never redraws a letter, also where the pen is wider than the curve or a stroke ends inside a fold', () => {
  const c = resolve(make('condensada').masters[2].params)
  // the skeleton stays and only the pen grows: the engine rounds the width of a letter, and that is a step of its own
  const lines = (s: Stroke, k: number) => expandStroke({ ...s, nodes: s.nodes.map((n) => ({ ...n, ...(n.w && { w: n.w * k }) })) }, { ...c.pen, V: c.pen.V * k, H: c.pen.H * k }).map((q) => q.flatMap((g) => Array.from({ length: 8 }, (_, j) => (g.kind === 'C' ? cubicAt(g.p0, g.c1, g.c2, g.p1, j / 8) : add(g.p0, mul(sub(g.p1, g.p0), j / 8))))))
  const apart = (a: Pt[][], b: Pt[][]) => Math.max(...a.flatMap((l, i) => [...l.map((p) => dist(p, b[i])), ...b[i].map((p) => dist(p, l))]))
  // the shape and not its area: a jump that takes ink away while the letter grows would hide in the sum
  for (const name of ['six', 'five', 'ae', 'germandbls', 'at']) for (const [n, s] of GLYPHS.find((g) => g.name === name)!.draw(c).strokes.entries()) {
    for (let j = 0; j < 26; j++) {
      let lo = 0.6 + j / 50, hi = lo + 1 / 50, a = lines(s, lo), b = lines(s, hi)
      if (apart(a, b) < 2.5) continue
      for (let r = 0; r < 9; r++) { const mid = (lo + hi) / 2, m = lines(s, mid); if (apart(a, m) > apart(m, b)) (hi = mid), (b = m); else (lo = mid), (a = m) }
      expect([name, n, lo, apart(a, b) < 1.5]).toEqual([name, n, lo, true])
    }
  }
}, 60_000)

test('a quarter gives way so that its counter does not end in a point, and stays as it was while the pen fits', () => {
  const pointed = ['neutra', 'humanista', 'egipcia'].flatMap((id) => make(id).masters.flatMap((m) => ['zero', 'six', 'o', 'O'].filter((name) => {
    const c = resolve(m.params)
    return unfairness(GLYPHS.find((g) => g.name === name)!.draw(c).strokes.flatMap((s) => expandStroke(s, c.pen))).some((u) => u.id === 'cusp' || u.id === 'point')
  }).map((name) => `${id} ${m.name} ${name}`)))
  expect(pointed).toEqual([])
  const heavy = make('condensada').masters[2].params, c = resolve(heavy), zero = GLYPHS.find((g) => g.name === 'zero')!.draw(c).strokes.flatMap((s) => expandStroke(s, c.pen)), box = bounds(zero)!
  expect(unfairness(zero).filter((u) => u.id !== 'dent')).toEqual([])
  // the pen gives way inside: the figure keeps its height
  expect(Math.abs(box.yMax - (c.ch + c.osC)) + Math.abs(box.yMin + c.osC)).toBeLessThan(1)
  const drawn = (V: number) => sk(100, 0).arc(0, 0, 100, 300, 0, 90, { k: 0.6, V, H: V, stress: 0 }).done().segs[0]
  expect(drawn(10)).toEqual(sk(100, 0).arc(0, 0, 100, 300, 0, 90, { k: 0.6, V: 1, H: 1, stress: 0 }).done().segs[0])
  expect(drawn(90)).not.toEqual(drawn(10))
})

test('no knob makes a letter jump: a cut, a level end or a squareness never flips from one answer to another', () => {
  const at = (p: Params, name: string) => { const c = resolve(p); return GLYPHS.find((g) => g.name === name)!.draw(c).strokes.flatMap((s) => expandStroke(s, c.pen)).map((q) => q.flatMap((g) => Array.from({ length: 8 }, (_, j) => (g.kind === 'C' ? cubicAt(g.p0, g.c1, g.c2, g.p1, j / 8) : add(g.p0, mul(sub(g.p1, g.p0), j / 8)))))) }
  const apart = (a: Pt[][], b: Pt[][]) => Math.max(...a.map((l, i) => apartFrom(l, b[i])))
  const cases = [['redonda', 'stress', 0.502, 'a'], ['neutra', 'squareness', 0.826, 'at'], ['neutra', 'terminalCut', 0.94, 'germandbls'], ['condensada', 'terminalCut', 0.989, 'six'], ['condensada', 'aperture', 0.046, 'six'], ['redonda', 'weight', 0.922, 'question'], ['neutra', 'aperture', 0.934, 'g'], ['humanista', 'weight', 0.818, 'question', 'round']] as const
  for (const [id, key, t, name, terminal] of cases) {
    const p = { ...make(id).masters[2].params, edge: 'exact', ...(terminal && { terminal }) } as Params, s = PARAM_SPECS.find((x) => x.key === key) as { min: number; max: number }, on = (u: number) => at({ ...p, [key]: s.min + u * (s.max - s.min) }, name)
    for (let u = t - 0.01; u < t + 0.01; u += 0.0005) expect([id, key, name, u, apart(on(u), on(u + 0.0005)) < 6]).toEqual([id, key, name, u, true])
  }
})

test('a piece of almost no length does not throw its edge away, and a round end leaves a tapering stroke with no corner', () => {
  const c = resolve({ ...make('neutra').masters[2].params, edge: 'exact' }), P = (x: number, y: number) => ({ x, y })
  for (const l of [2, 0.1, 1e-3, 1e-7]) {
    const b = bounds(expandStroke({ nodes: [{ p: P(100, 0) }, { p: P(300, 300) }, { p: P(300 + l, 300), ws: 0.6 }], segs: [{ kind: 'C', c1: P(100, 150), c2: P(200, 300) }, { kind: 'L' }] }, c.pen))
    expect([l, b!.yMax < 430, b!.xMax < 430]).toEqual([l, true, true])
  }
  expect(unfairness(expandStroke({ nodes: [{ p: P(0, 0), w: 120 }, { p: P(20, 200), w: 60 }], segs: [{ kind: 'L' }], start: { kind: 'round' }, end: { kind: 'round' } }, c.pen))).toEqual([])
})

test('every corner of the sliders gives a letter: finite, in place, and no wider than its pen', () => {
  const inPlace = (p: Params, name: string) => { const c = resolve(p), g = GLYPHS.find((x) => x.name === name)!.draw(c); return g.strokes.flatMap((s) => expandStroke(s, c.pen)).flat().every((q) => [q.p0, q.p1].every((v) => Math.abs(v.x) + Math.abs(v.y) < 4000)) }
  for (const id of ['humanista', 'condensada', 'redonda']) for (const width of [0.7, 1.4]) for (const xHeight of [400, 580]) for (const weight of [30, 177.84, 190]) for (const terminal of ['flat', 'round'] as const) {
    const p = { ...make(id).masters[2].params, width, xHeight, weight, terminal }
    for (const name of ['germandbls', 'question', 'a', 'at', 'zero']) expect([id, width, xHeight, weight, terminal, name, inPlace(p, name)]).toEqual([id, width, xHeight, weight, terminal, name, true])
  }
  // a curve beside a straight that tapers does not go on growing
  const c = resolve(make('neutra').masters[2].params), P = (x: number, y: number) => ({ x, y }), edge = (ws: number) => bounds(expandStroke({ nodes: [{ p: P(100, 0), ws }, { p: P(100, 60) }, { p: P(320, 420) }], segs: [{ kind: 'L' }, { kind: 'C', c1: P(100, 300), c2: P(200, 420) }] }, c.pen))!
  expect(Math.abs(edge(0.5).yMax - edge(1).yMax)).toBeLessThan(2)
  expect(edge(1).xMin - edge(0.5).xMin).toBeLessThan(0.05 * c.V)
})

test('the open bowl of a heavy a keeps a round counter, as a closed one does', () => {
  for (const id of ['neutra', 'redonda', 'egipcia', 'humanista', 'condensada']) for (const m of make(id).masters) {
    const c = resolve(m.params), cs = GLYPHS.find((g) => g.name === 'a')!.draw(c).strokes.flatMap((s) => expandStroke(s, c.pen))
    expect([id, m.name, unfairness(cs).filter((u) => u.id === 'cusp' || u.id === 'point').length]).toEqual([id, m.name, 0])
  }
})

test('hooks and arms give way where the pen does not fit, and keep their height', () => {
  const c = resolve(make('humanista').masters[2].params)
  for (const name of ['J', 'six', 'nine']) {
    const cs = GLYPHS.find((g) => g.name === name)!.draw(c).strokes.flatMap((s) => expandStroke(s, c.pen)), box = bounds(cs)!
    expect([name, unfairness(cs).filter((u) => u.id === 'cusp' || u.id === 'point').length]).toEqual([name, 0])
    expect(Math.abs(box.yMin + c.osC)).toBeLessThan(1.5)
  }
})

test('the bowl of a heavy, low a stays on its line', () => {
  const c = resolve({ ...make('redonda').masters[2].params, weight: 190, xHeight: 400 })
  for (const name of ['a', 'ae']) expect(bounds(GLYPHS.find((g) => g.name === name)!.draw(c).strokes.flatMap((s) => expandStroke(s, c.pen)))!.yMin).toBeGreaterThan(-c.os - 3)
})

test('a turn is never shorter than the pen needs: J, y and the ampersand stay clean at Bold', () => {
  for (const id of ['condensada', 'redonda', 'neutra', 'humanista', 'egipcia']) {
    const c = resolve(make(id).masters[2].params)
    for (const name of ['J', 'y', 'ampersand', 'S']) expect([id, name, unfairness(GLYPHS.find((g) => g.name === name)!.draw(c).strokes.flatMap((s) => expandStroke(s, c.pen))).filter((u) => u.id === 'dent' || u.id === 'point').length]).toEqual([id, name, 0])
  }
})

test('the diagonals of a narrow w go through the vertical without a jump', () => {
  const at = (xHeight: number) => { const c = resolve({ ...make('redonda').masters[2].params, width: 0.7122, contrast: 0.721, joinThin: 0.3483, terminal: 'flat', xHeight }); return GLYPHS.find((g) => g.name === 'w')!.draw(c).strokes.flatMap((s) => expandStroke(s, c.pen)).flat().map((q) => q.p0) }
  let last = at(474), worst = 0
  for (let x = 474.05; x < 476.5; x += 0.05) { const now = at(x); worst = Math.max(worst, ...now.map((p, i) => Math.hypot(p.x - last[i].x, p.y - last[i].y))); last = now }
  expect(worst).toBeLessThan(1)
})
