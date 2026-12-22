/**
 * Osario: a letter as a column of bone. The engine's skeleton gives the centerlines; each one becomes a pierced beam (cells
 * between septa), the septa throw curved horns outwards, and the free ends run out into long straight needles.
 */
import { type Contour, type Ctx, type Drawn, type Pt, TooComplex, bounds, flatten } from '@lab/engine'
import { type Grid, type Layer, type Spine, carve, join, patchFor, stamp, stampPoly, stepFor, trace } from '../liquid/field'
import { fitContour } from '../liquid/curves'
import { polyArea } from '../geom'
import { hash, mulberry32 } from '../rng'

const CELL = 3.5
const HAIR = 3.4
/** What a letter may cost: units of centre line, curves in it, cells visited while stamping, points traced. Ordinary ones stay ten times below. */
const LIMITS = { length: 60_000, curves: 3000, stamped: 4e8, traced: 40_000 }
/** What is always left between a cell and the edge of the beam, so no letter comes apart. */
const WALL = 11

type Line = { pts: Pt[]; at: number[]; len: number; half: number; closed: boolean }
type Spot = { p: Pt; t: Pt }

const add = (a: Pt, b: Pt, k = 1): Pt => ({ x: a.x + b.x * k, y: a.y + b.y * k })
const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y)
const unit = (a: Pt): Pt => ((l) => ({ x: a.x / l, y: a.y / l }))(Math.hypot(a.x, a.y) || 1)
const left = (t: Pt): Pt => ({ x: -t.y, y: t.x })
const turn = (v: Pt, a: number): Pt => ({ x: v.x * Math.cos(a) - v.y * Math.sin(a), y: v.x * Math.sin(a) + v.y * Math.cos(a) })

/** A skeleton stroke as an even polyline (y up, font units). */
const lineOf = (s: Drawn['strokes'][number], V: number): Line => {
  const segs: Contour = s.segs.map((g, i) => {
    const p0 = s.nodes[i].p, p1 = s.nodes[(i + 1) % s.nodes.length].p
    return g.kind === 'L' ? { kind: 'L', p0, p1 } : { kind: 'C', p0, c1: g.c1, c2: g.c2, p1 }
  })
  const dense = segs.flatMap((g) => flatten([g], 24)), last = segs.at(-1)!.p1
  const raw = [...dense, last].filter((p, i, a) => !i || dist(p, a[i - 1]) > 0.01)
  const pts: Pt[] = [raw[0]]
  for (let i = 1; i < raw.length; i++) {
    const n = Math.max(1, Math.round(dist(raw[i], raw[i - 1]) / 8))
    for (let k = 1; k <= n; k++) pts.push({ x: raw[i - 1].x + ((raw[i].x - raw[i - 1].x) * k) / n, y: raw[i - 1].y + ((raw[i].y - raw[i - 1].y) * k) / n })
  }
  const at = pts.reduce<number[]>((a, p, i) => (a.push(i ? a[i - 1] + dist(p, pts[i - 1]) : 0), a), [])
  const ws = s.nodes.flatMap((n) => (n.w ? [n.w] : []))
  const len = at.at(-1)!
  // letters are one beam throughout; only the short strokes of accents and signs keep their own thickness
  return { pts, at, len, half: (len > V * 2.6 ? Math.max(V * 0.92, ...ws) : ws.length ? Math.max(...ws) : V) / 2, closed: !!s.closed }
}
const spot = (l: Line, d: number): Spot => {
  const x = l.closed ? ((d % l.len) + l.len) % l.len : Math.max(0, Math.min(l.len, d))
  let i = l.at.findIndex((v) => v >= x)
  i = Math.max(1, i < 0 ? l.pts.length - 1 : i)
  const a = l.pts[i - 1], b = l.pts[i], k = (x - l.at[i - 1]) / (l.at[i] - l.at[i - 1] || 1)
  const q = l.pts[Math.max(0, i - 3)], r = l.pts[Math.min(l.pts.length - 1, i + 2)]
  return { p: add(a, { x: b.x - a.x, y: b.y - a.y }, k), t: unit({ x: r.x - q.x, y: r.y - q.y }) }
}
const near = (p: Pt, l: Line) => l.pts.reduce((m, q) => Math.min(m, dist(p, q)), Infinity)

/** A tapered spine that bends steadily: `bend` radians over its whole length. */
const horn = (p: Pt, dir: Pt, length: number, r: number, bend: number, n = 12): Spine => {
  const pts = [p], rs = [r]
  let d = dir
  for (let i = 1; i <= n; i++) {
    d = turn(d, bend / n)
    pts.push(add(pts[i - 1], d, length / n))
    rs.push(Math.max(HAIR, r * (1 - i / n) ** 1.25))
  }
  return { pts, r: rs }
}
/** Small barbs along a spine, thinner than it, leaning towards its tip. */
const barbs = (s: Spine, rng: () => number, amount: number): Spine[] =>
  s.pts.slice(1, -2).flatMap((p, i) => {
    if (rng() > amount * 0.6) return []
    const t = unit(add(s.pts[i + 2], p, -1)), side = rng() < 0.5 ? 1 : -1
    return [horn(p, unit(add(add({ x: 0, y: 0 }, left(t), side), t, 0.7)), s.r[i + 1] + 7 + 12 * rng() * amount, Math.min(5, s.r[i + 1]), 0, 3)]
  })

export type Bone = { contours: Contour[]; /** the letter without its horns and needles: what the spacing reads */ body: { xMin: number; xMax: number } }

const flip = (s: Spine): Spine => ({ ...s, pts: s.pts.map((p) => ({ x: p.x, y: -p.y })) })

/** Dress the strokes and dots of a letter. `name` seeds what varies, so a glyph is always the same one. `cell`: grid step, coarser is faster; `avoid`: dots dressed apart, which horns and needles stop at. */
export const bone = (drawn: Pick<Drawn, 'strokes' | 'contours'>, { p, V }: Pick<Ctx, 'V'> & { p: Pick<Ctx['p'], 'chaos' | 'branch' | 'web' | 'hook' | 'engrave' | 'taper'> }, name: string, { cell = CELL, avoid = [] }: { cell?: number; avoid?: Contour[] } = {}): Bone => {
  const rng = mulberry32(hash(`${name}:${Math.round(p.chaos * 100)}`)), jit = (k: number) => 1 + (rng() - 0.5) * 2 * k * (0.35 + p.chaos)
  // measured on the handles, before anything is sampled
  const hull = drawn.strokes.reduce((n, s) => s.segs.reduce((m, g, i) => { const a = s.nodes[i].p, b = s.nodes[(i + 1) % s.nodes.length].p; return m + (g.kind === 'L' ? dist(a, b) : dist(a, g.c1) + dist(g.c1, g.c2) + dist(g.c2, b)) }, n), 0)
  if (!(V > 0 && V < 1e5) || !(hull <= LIMITS.length) || drawn.strokes.reduce((n, s) => n + s.segs.length, 0) > LIMITS.curves) throw new TooComplex('un esqueleto demasiado largo para el hueso')
  const lines = drawn.strokes.map((s) => lineOf(s, V)).filter((l) => l.len > 1)
  const dots = avoid.map((c): Line => { const b = bounds([c])!; return { pts: [{ x: (b.xMin + b.xMax) / 2, y: (b.yMin + b.yMax) / 2 }], at: [0], len: 0, half: (b.yMax - b.yMin) / 2, closed: false } })
  const body: Spine[] = [], cells: Spine[] = [], horns: Spine[] = [], needles: Spine[] = [], ties: Spine[] = [], polys: Pt[][] = []

  // a dot is a knuckle: one cell and a crown of short thorns
  for (const c of drawn.contours ?? []) {
    const b = bounds([c])!, w = b.xMax - b.xMin, h = b.yMax - b.yMin, m = { x: (b.xMin + b.xMax) / 2, y: (b.yMin + b.yMax) / 2 }
    if (Math.max(w, h) > 1.6 * Math.min(w, h)) {
      polys.push(flatten(c, 12))
      continue
    }
    const r = Math.min(w, h) * 0.46
    body.push({ pts: [m, add(m, { x: 0, y: 1 })], r: [r, r] })
    if (r > 24) cells.push({ pts: [m, add(m, { x: 0, y: r * 0.2 })], r: [r * 0.42, r * 0.3] })
    for (let k = 0; k < 4; k++) horns.push(horn(m, turn({ x: 0, y: 1 }, (k * Math.PI) / 2 + 0.5 * rng()), r * (1.7 + rng() * p.branch), r * 0.42, (rng() - 0.5) * p.hook, 8))
  }

  const ys = lines.flatMap((l) => l.pts.map((q) => q.y)), top = Math.max(...ys), foot = Math.min(...ys)

  lines.forEach((l, me) => {
    const others = [...lines.filter((_, i) => i !== me), ...dots], B = l.half * 1.18
    const free = (q: Pt) => !l.closed && others.every((o) => near(q, o) > o.half * 1.1)
    const ends = [{ ...spot(l, 0), out: -1 }, { ...spot(l, l.len), out: 1 }]
    // accents and other short strokes: a single blade
    if (l.len < B * 3.4 || B < 20) {
      const n = l.pts.length - 1
      body.push({ pts: l.pts, r: l.pts.map((_, i) => Math.max(HAIR, l.half * 0.95 * Math.sin(Math.PI * Math.min(0.94, 0.06 + i / n)) ** 0.8)) })
      for (const e of ends) if (free(e.p)) needles.push(horn(e.p, { x: e.t.x * e.out, y: e.t.y * e.out }, l.half * 1.4, l.half * 0.3, 0, 6))
      return
    }
    // septa split the beam into cells; it is widest at them and drawn in between
    const count = Math.max(2, Math.round(l.len / (B * 2.35))), step = l.len / count
    const septa = Array.from({ length: l.closed ? count : count + 1 }, (_, i) => (i === 0 && !l.closed ? 0 : i === count ? l.len : (i + (rng() - 0.5) * (0.25 + 0.75 * p.chaos)) * step))
    const loose = ends.map((e) => free(e.p)), girth = 0.88 + 0.2 * rng()
    // widest at each septum, drawn in between; a free end narrows into its needle
    body.push({ pts: l.pts, r: l.at.map((d) => {
      const gap = septa.reduce((m, s) => Math.min(m, Math.abs(d - s), l.closed ? l.len - Math.abs(d - s) : Infinity), Infinity)
      const end = Math.min(loose[0] ? d : Infinity, loose[1] ? l.len - d : Infinity)
      return B * (0.8 + 0.24 * Math.exp(-((gap / (B * 0.55)) ** 2)) * girth) * Math.min(1, 0.42 + (0.58 * end) / (B * 1.7))
    }) })
    for (let i = 0; i < count; i++) {
      const a = septa[i], b = i + 1 < septa.length ? septa[i + 1] : septa[0] + l.len, mid = (a + b) / 2, span = b - a
      const open = (0.36 + 0.34 * p.web) * jit(0.2), wall = B * (1 - open)
      if (span < B * 1.1) continue
      const twin = rng() < 0.34 && B > 44, reach = Math.max(1, span / 2 - B * open - wall * 0.55)
      for (const side of twin ? [-1, 1] : [0]) {
        const r = B * open * (twin ? 0.46 : 1) * jit(0.1), k = twin ? reach + B * open * 0.4 : reach
        const pts = [-1, 0, 1].map((u) => ((s) => add(s.p, left(s.t), side * B * 0.43))(spot(l, mid + u * k)))
        cells.push({ pts, r: [r * jit(0.18), r, r * jit(0.18)].map((v) => Math.max(4, v)) })
      }
    }
    // pores in the septa, too small to read as cells
    septa.forEach((d) => {
      for (const side of [-1, 1]) if (rng() < p.web * 0.75 && d > B * 0.8 && (l.closed || d < l.len - B * 0.8)) {
        const s = spot(l, d + (rng() - 0.5) * B * 0.3), q = add(s.p, left(s.t), side * B * (0.34 + 0.22 * rng())), r = B * (0.09 + 0.09 * rng())
        cells.push({ pts: [q, add(q, s.t, r * 1.4)], r: [r, r * 0.7] })
      }
    })
    // horns grow from the septa into open space; where another stroke is close they stay thorns
    septa.forEach((d) => {
      const s = spot(l, d)
      for (const side of [-1, 1]) {
        if (rng() > 0.2 + 0.55 * p.branch) continue
        const n = left(s.t), along = rng() < 0.72 ? (s.t.y >= 0 ? 1 : -1) : s.t.y >= 0 ? -1 : 1
        const dir = unit(add({ x: n.x * side, y: n.y * side }, s.t, along * (0.25 + 0.5 * rng())))
        const grand = rng() < 0.55 * p.branch
        let length = B * (grand ? 2.6 + 4 * p.branch * rng() : 0.8 + 1.1 * rng())
        // off an upright beam they point at the neighbour: short, or the two letters read as one
        if (Math.abs(s.t.y) > 0.9) length = Math.min(length, B * (0.75 + 0.7 * rng()))
        const root = add(s.p, { x: n.x * side, y: n.y * side }, B * 0.7)
        const clear = (len: number) => [0.5, 1, 1.35].every((u) => { const q = add(root, dir, len * u); return others.every((o) => near(q, o) > o.half * 1.2) && (len * u < B || near(q, l) > B * 0.9) })
        while (length > B * 0.35 && !clear(length)) length *= 0.7
        const inside = [2.2, 4, 6].some((u) => lines.some((o) => near(add(root, dir, B * u), o) < o.half * 1.3))
        if (inside) length = Math.min(length, B * 0.62)
        const h = horn(root, dir, length + B * 0.3, B * (length > B * 2 ? 0.44 : 0.34), side * along * p.hook * (0.7 + 1.4 * rng()) * Math.min(1, length / B / 1.8))
        horns.push(h)
        if (length > B * 2 && rng() < 0.6) horns.push(...barbs(h, rng, p.engrave * 0.5))
      }
    })
    // ligaments: hairlines that jump a septum and close an outer cell
    for (let i = 0; i + 2 < septa.length; i++) {
      if (rng() > 0.32 * p.web) continue
      const side = rng() < 0.5 ? 1 : -1, bow = B * (1.45 + 0.5 * rng())
      const pts = Array.from({ length: 15 }, (_, k) => ((s) => add(s.p, left(s.t), side * (B * 0.7 + (bow - B * 0.7) * Math.sin((Math.PI * k) / 14))))(spot(l, septa[i] + ((septa[i + 2] - septa[i]) * k) / 14)))
      if (pts.every((q) => others.every((o) => near(q, o) > o.half * 1.5))) ties.push({ pts, r: pts.map((_, k) => 3.2 + 6 * Math.abs(Math.cos((Math.PI * k) / 14)) ** 3) })
    }
    // free ends (and the poles of a ring) run out into needles
    const poles = l.closed ? [l.pts.reduce((a, b) => (b.y > a.y ? b : a)), l.pts.reduce((a, b) => (b.y < a.y ? b : a))].map((q, i) => ({ p: q, dir: { x: 0, y: i ? -1 : 1 } })) : ends.flatMap((e) => {
      const dir = { x: e.t.x * e.out, y: e.t.y * e.out }
      // a corner at the top or the foot of the letter also throws its needle, straight up or down
      const corner = Math.abs(dir.y) > 0.6 && (dir.y > 0 ? top - e.p.y : e.p.y - foot) < B
      return free(e.p) || corner ? [{ p: e.p, dir }] : []
    })
    for (const { p: q, dir } of poles) {
      // the two tips of a C must not close its aperture
      const mouth = l.closed ? Infinity : dist(ends[0].p, ends[1].p), aims = !l.closed && mouth < l.len * 0.45
      const wanted = B * (1.4 + 10 * p.taper * (0.4 + 0.8 * rng())) * (l.closed ? 0.6 : Math.abs(dir.y) > 0.7 ? 1 : 0.55)
      const reach = aims ? Math.min(wanted, mouth * 0.2) : wanted
      const clash = [0.4, 0.7, 1].some((u) => others.some((o) => near(add(q, dir, reach * u), o) < o.half * 1.4))
      const s = horn(add(q, dir, -B * 0.3), turn(dir, (rng() - 0.5) * 0.12), clash ? B * (dots.length ? 0.55 : 1) : reach, B * 0.6, (rng() - 0.5) * 0.12, 16)
      s.r = s.r.map((_, i) => Math.max(HAIR, B * (0.26 * (1 - i / 16) ** 4 + 0.26 * (1 - i / 16))))
      needles.push(s, ...(clash ? [] : barbs(s, rng, p.engrave)))
      // the shoulders of a needle: a pair of horns sweeping back
      if (!l.closed) for (const side of [-1, 1]) if (!aims && rng() < 0.4 + 0.5 * p.branch) {
        const h = horn(q, unit(add({ x: left(dir).x * side, y: left(dir).y * side }, dir, 0.35)), B * (1.4 + 2.4 * p.branch * rng()), B * 0.36, side * p.hook * (0.4 + 0.9 * rng()))
        if (others.every((o) => near(h.pts.at(-1)!, o) > o.half * 1.5)) horns.push(h)
      }
    }
  })

  const all = [...body, ...horns, ...needles, ...ties].map(flip), down = polys.map((c) => c.map((q) => ({ x: q.x, y: -q.y })))
  const xs = [...body.flatMap((s) => s.pts.flatMap((q, i) => [q.x - s.r[i], q.x + s.r[i]])), ...polys.flat().map((q) => q.x)]
  const box = { xMin: Math.min(...xs), xMax: Math.max(...xs) }
  if (!xs.length) return { contours: [], body: { xMin: 0, xMax: 0 } }
  const ext = [...all, ...down.map((pts) => ({ pts, r: pts.map(() => 0) }))], pad = 30
  const x0 = Math.min(...ext.flatMap((s) => s.pts.map((q, i) => q.x - s.r[i]))) - pad, y0 = Math.min(...ext.flatMap((s) => s.pts.map((q, i) => q.y - s.r[i]))) - pad
  const x1 = Math.max(...ext.flatMap((s) => s.pts.map((q, i) => q.x + s.r[i]))) + pad, y1 = Math.max(...ext.flatMap((s) => s.pts.map((q, i) => q.y + s.r[i]))) + pad
  const c = stepFor(x1 - x0, y1 - y0, cell), g: Grid = { x0, y0, c, w: Math.ceil((x1 - x0) / c), h: Math.ceil((y1 - y0) / c) }, area = g.w * g.h
  const visits = [...all, ...cells].reduce((n, s) => s.pts.reduce((m, q, i) => { const to = s.pts[i + 1] ?? q, e = 2 * (s.r[i] + 48); return m + Math.min(area, ((Math.abs(q.x - to.x) + e) / c) * ((Math.abs(q.y - to.y) + e) / c)) }, n), area * down.reduce((n, q) => n + q.length, 0))
  if (!(visits <= LIMITS.stamped)) throw new TooComplex('una letra demasiado grande para el hueso')
  const whole: Spine[] = [{ pts: [{ x: x0, y: y0 }, { x: x1, y: y1 }], r: [0, 0] }]
  const layer = (spines: Spine[], margin = 40): Layer => {
    const L = patchFor(g, whole, 0)!
    for (const s of spines) stamp(g, L, flip(s), margin)
    return L
  }
  const ink = layer(body)
  for (const c of down) stampPoly(g, ink, c, V / 2)
  const solid = ink.d.slice()
  // wide blends turn the angles between beam, horn and needle into webs
  join(ink, layer(horns), (a, b) => 1.5 * Math.min(a, b, 30))
  join(ink, layer(needles), (a, b) => 1.2 * Math.min(a, b, 30))
  if (cells.length) {
    const holes = layer(cells)
    for (let q = 0; q < solid.length; q++) if (holes.d[q] < 1e6) holes.d[q] = Math.max(holes.d[q], solid[q] + WALL)
    carve(ink, holes)
  }
  if (ties.length) join(ink, layer(ties), (a, b) => 1.6 * Math.min(a, b, 12))
  const loops = trace(g, ink, 0.4, 160)
  if (loops.reduce((n, l) => n + l.length, 0) > LIMITS.traced) throw new TooComplex('un contorno demasiado largo para trazarlo')
  const sign = Math.sign(loops.reduce((m, c) => (Math.abs(polyArea(c)) > Math.abs(m) ? polyArea(c) : m), 0))
  // a speck of ink on its own is a broken tip
  const contours = loops.filter((c) => polyArea(c) * sign < 0 || Math.abs(polyArea(c)) > 700).map((c) => fitContour(c.map((q) => ({ x: q.x, y: -q.y })))).filter((c) => c.length > 1)
  return { contours, body: box }
}
