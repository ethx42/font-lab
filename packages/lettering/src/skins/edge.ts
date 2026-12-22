/**
 * The edge of a letter whatever it is made of: overlapping strokes, holes or a free outline. A distance field to the merged outline
 * (negative inside), and its level lines back as few curves.
 */
import { type Contour, type Pt, type Seg, TooComplex, flatten } from '@lab/engine'
import { fitContour } from '../liquid/curves'
import { MAX_CELLS, stepFor } from '../liquid/field'
import { polyArea, simplify } from '../geom'
import { contours as levels } from '../rd'

type Edge = { a: Pt; b: Pt }
/** What a letter may cost. An ordinary one takes 160,000 cells, 600 edges and 6,000 traced points at most. */
export const LIMITS = { cells: MAX_CELLS, edges: 16_000, crossings: 12_000, traced: 30_000, corners: 400 }
export type Field = { x0: number; y0: number; c: number; w: number; h: number; d: Float32Array; corners: Pt[] }

/** The edges that may cross a height, by bands: a point asks those instead of all. */
const banded = (edges: Edge[]) => {
  let y0 = Infinity, y1 = -Infinity, tall = 0
  for (const { a, b } of edges) (y0 = Math.min(y0, a.y, b.y)), (y1 = Math.max(y1, a.y, b.y)), (tall += Math.abs(a.y - b.y))
  // long edges sit in many bands: fewer of them, then
  const n = Math.max(1, Math.floor(Math.min(2048, edges.length / 2, (1e6 * (y1 - y0)) / (tall || 1)))), k = n / (y1 - y0 || 1), band = (y: number) => Math.min(n - 1, Math.max(0, Math.floor((y - y0) * k))), bands: Edge[][] = Array.from({ length: n }, () => [])
  for (const e of edges) for (let i = band(Math.min(e.a.y, e.b.y)), to = band(Math.max(e.a.y, e.b.y)); i <= to; i++) bands[i].push(e)
  return (y: number) => bands[band(y)]
}
/** Winding of the outline around a point (nonzero = ink). */
const winding = (edges: Edge[]) => {
  const at = banded(edges)
  return (x: number, y: number) => {
    let sum = 0
    for (const { a, b } of at(y)) if (a.y <= y !== b.y <= y && a.x + ((y - a.y) * (b.x - a.x)) / (b.y - a.y) > x) sum += b.y > a.y ? 1 : -1
    return sum
  }
}

/** Whether a point is inside an odd number of these polygons. */
export const inkOf = (polys: Pt[][]) => {
  const at = banded(polys.flatMap((q) => q.map((a, i) => ({ a, b: q[(i + q.length - 1) % q.length] }))))
  return (p: Pt) => {
    let odd = false
    for (const { a, b } of at(p.y)) if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) odd = !odd
    return odd
  }
}

/** The pieces of outline that separate ink from paper: what runs inside another stroke is not an edge. */
const rim = (polys: Pt[][]): { edges: Edge[]; rim: Edge[]; corners: Pt[] } => {
  const edges = polys.flatMap((q) => q.map((a, i) => ({ a, b: q[(i + 1) % q.length] })).filter(({ a, b }) => Math.hypot(b.x - a.x, b.y - a.y) > 1e-6))
  const box = edges.map(({ a, b }) => [Math.min(a.x, b.x), Math.max(a.x, b.x), Math.min(a.y, b.y), Math.max(a.y, b.y)])
  if (edges.length > LIMITS.edges) throw new TooComplex(`más de ${LIMITS.edges} tramos de contorno`)
  const cuts: number[][] = edges.map(() => []), windingAt = winding(edges), byLeft = [...edges.keys()].sort((i, j) => box[i][0] - box[j][0])
  let crossings = 0
  for (let m = 0; m < byLeft.length; m++) {
    const [, x1, y0, y1] = box[byLeft[m]]
    // left to right: past its right side nothing else can touch it
    for (let l = m + 1; l < byLeft.length; l++) {
      const k = box[byLeft[l]]
      if (k[0] > x1) break
      if (k[2] > y1 || k[3] < y0) continue
      const i = Math.min(byLeft[m], byLeft[l]), j = Math.max(byLeft[m], byLeft[l]), p = edges[i], rx = p.b.x - p.a.x, ry = p.b.y - p.a.y
      const q = edges[j], sx = q.b.x - q.a.x, sy = q.b.y - q.a.y, den = rx * sy - ry * sx
      if (Math.abs(den) < 1e-9) continue
      const t = ((q.a.x - p.a.x) * sy - (q.a.y - p.a.y) * sx) / den, u = ((q.a.x - p.a.x) * ry - (q.a.y - p.a.y) * rx) / den
      if (t > 1e-6 && t < 1 - 1e-6 && u > -1e-6 && u < 1 + 1e-6) cuts[i].push(t)
      if (u > 1e-6 && u < 1 - 1e-6 && t > -1e-6 && t < 1 + 1e-6) cuts[j].push(u)
      if (t > 1e-6 && t < 1 - 1e-6 && u > 1e-6 && u < 1 - 1e-6 && ++crossings > LIMITS.crossings) throw new TooComplex(`más de ${LIMITS.crossings} cruces`)
    }
  }
  const shown = edges.flatMap(({ a, b }, i) => {
    const at = (t: number) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }), ts = [0, ...cuts[i].sort((p, q) => p - q), 1], l = Math.hypot(b.x - a.x, b.y - a.y), n = { x: ((a.y - b.y) / l) * 0.4, y: ((b.x - a.x) / l) * 0.4 }
    return ts.slice(1).flatMap((t, k) => {
      const m = at((ts[k] + t) / 2)
      return !!windingAt(m.x + n.x, m.y + n.y) !== !!windingAt(m.x - n.x, m.y - n.y) ? [{ a: at(ts[k]), b: at(t) }] : []
    })
  })
  // where the outline breaks, the traced line needs the exact point: the grid would blunt it
  const corners = polys.flatMap((q) => q.filter((p, i) => {
    const a = q[(i + q.length - 1) % q.length], b = q[(i + 1) % q.length], u = Math.atan2(p.y - a.y, p.x - a.x), v = Math.atan2(b.y - p.y, b.x - p.x), turn = Math.abs(Math.atan2(Math.sin(v - u), Math.cos(v - u)))
    return turn > 0.6 && [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5], [0.4, 0.4], [-0.4, 0.4], [0.4, -0.4], [-0.4, -0.4]].some(([x, y]) => !windingAt(p.x + x, p.y + y))
  }))
  return { edges, rim: shown, corners }
}

/** Distance from every cell to the edge: each cell passes its nearest piece on to its neighbours, there and back. */
export const fieldOf = (cs: Contour[], pad: number, step = 4, cells = LIMITS.cells): Field => {
  // a drawing with thousands of curves is read with fewer points each
  const curves = cs.reduce((n, k) => n + k.length, 0), fine = curves * 9 <= LIMITS.edges ? 9 : Math.max(2, Math.floor(LIMITS.edges / curves))
  const polys = cs.map((k) => flatten(k, fine)), all = polys.flat()
  const least = (v: number[]) => v.reduce((a, b) => Math.min(a, b), Infinity), most = (v: number[]) => v.reduce((a, b) => Math.max(a, b), -Infinity), span = (v: number[]) => most(v) - least(v) + 2 * pad
  // an outline this long would only be traced to be thrown away: said before any work on it
  const long = polys.reduce((n, q) => q.reduce((m, a, i) => { const b = q[(i + 1) % q.length]; return m + Math.hypot(a.x - b.x, a.y - b.y) }, n), 0)
  if (all.length && long / stepFor(span(all.map((q) => q.x)), span(all.map((q) => q.y)), step, cells) > 2 * LIMITS.traced) throw new TooComplex('un contorno demasiado largo para trazarlo')
  const { edges, rim: near, corners } = rim(polys), xs = near.flatMap((e) => [e.a.x, e.b.x]), ys = near.flatMap((e) => [e.a.y, e.b.y])
  if (!near.length) throw new TooComplex('un dibujo sin borde')
  const [l, r, d0, u0] = [least(xs), most(xs), least(ys), most(ys)]
  const c = stepFor(r - l + 2 * pad, u0 - d0 + 2 * pad, step, cells), x0 = l - pad - 2 * c, y0 = d0 - pad - 2 * c, w = Math.ceil((r + pad + 2 * c - x0) / c), h = Math.ceil((u0 + pad + 2 * c - y0) / c)
  const d = new Float32Array(w * h).fill(1e12), who = new Int32Array(w * h).fill(-1), E = new Float64Array(near.length * 5)
  near.forEach(({ a, b }, i) => E.set([a.x - x0 - c / 2, a.y - y0 - c / 2, b.x - a.x, b.y - a.y, 1 / Math.max(1e-9, (b.x - a.x) ** 2 + (b.y - a.y) ** 2)], i * 5))
  const reach = (q: number, i: number, j: number, k: number) => {
    const o = k * 5, px = i * c - E[o], py = j * c - E[o + 1], ex = E[o + 2], ey = E[o + 3]
    let t = (px * ex + py * ey) * E[o + 4]
    t = t < 0 ? 0 : t > 1 ? 1 : t
    const dx = px - ex * t, dy = py - ey * t, v = dx * dx + dy * dy
    if (v < d[q]) (d[q] = v), (who[q] = k)
  }
  // long slanted edges would each visit their whole box: past the budget, only the cells beside them
  const boxes = near.reduce((n, { a, b }) => n + (Math.abs(a.x - b.x) / c + 3) * (Math.abs(a.y - b.y) / c + 3), 0), slim = boxes > 4 * LIMITS.cells
  for (let k = 0; k < near.length; k++) {
    const o = k * 5, ax = E[o], ay = E[o + 1], bx = ax + E[o + 2], by = ay + E[o + 3]
    const i0 = Math.max(0, Math.floor(Math.min(ax, bx) / c) - 1), i1 = Math.min(w - 1, Math.ceil(Math.max(ax, bx) / c) + 1), j0 = Math.max(0, Math.floor(Math.min(ay, by) / c) - 1), j1 = Math.min(h - 1, Math.ceil(Math.max(ay, by) / c) + 1)
    for (let j = j0; j <= j1; j++) {
      let from = i0, to = i1
      if (slim && ay !== by) {
        const at = (y: number) => (ax + (Math.min(1, Math.max(0, (y - ay) / (by - ay)))) * (bx - ax)) / c, p = at((j - 1) * c), q = at((j + 1) * c)
        from = Math.max(i0, Math.floor(Math.min(p, q)) - 1), to = Math.min(i1, Math.ceil(Math.max(p, q)) + 1)
      }
      for (let i = from; i <= to; i++) reach(j * w + i, i, j, k)
    }
  }
  const pass = (from: number, dir: 1 | -1) => {
    for (let n = 0, j = from; n < h; n++, j += dir) {
      const back = j - dir, some = back >= 0 && back < h
      for (let m = 0; m < w; m++) {
        const i = dir > 0 ? m : w - 1 - m, q = j * w + i, side = i - dir
        const ask = (r: number) => { const k = who[r]; if (k >= 0 && k !== who[q]) reach(q, i, j, k) }
        if (side >= 0 && side < w) ask(q - dir)
        if (some) { ask(back * w + i); if (i) ask(back * w + i - 1); if (i < w - 1) ask(back * w + i + 1) }
      }
      for (let m = 1; m < w; m++) { const i = dir > 0 ? w - 1 - m : m, q = j * w + i, k = who[q + dir]; if (k >= 0 && k !== who[q]) reach(q, i, j, k) }
    }
  }
  pass(0, 1), pass(h - 1, -1)
  // the sign, row by row: ink where the winding is not zero
  const turns = new Int32Array(w * h)
  for (const { a, b } of edges) {
    const lo = Math.min(a.y, b.y), hi = Math.max(a.y, b.y)
    for (let j = Math.max(0, Math.ceil((lo - y0) / c - 0.5)); j < h && y0 + (j + 0.5) * c < hi; j++) {
      const x = a.x + ((y0 + (j + 0.5) * c - a.y) * (b.x - a.x)) / (b.y - a.y)
      let i = Math.max(0, Math.floor((x - x0) / c - 0.5))
      while (i < w && x > x0 + (i + 0.5) * c) i++
      if (i < w) turns[j * w + i] += b.y > a.y ? 1 : -1
    }
  }
  for (let j = 0, q = 0; j < h; j++) for (let i = 0, wind = 0; i < w; i++, q++) {
    wind += turns[q]
    d[q] = Math.sqrt(d[q]) * (wind ? -1 : 1)
  }
  return { x0, y0, c, w, h, d, corners }
}

const flatLine = (s: Seg): Seg => {
  if (s.kind === 'L') return s
  const ex = s.p1.x - s.p0.x, ey = s.p1.y - s.p0.y, l = Math.hypot(ex, ey) || 1, off = (p: Pt) => Math.abs((p.x - s.p0.x) * ey - (p.y - s.p0.y) * ex) / l
  return off(s.c1) < 0.8 && off(s.c2) < 0.8 ? { kind: 'L', p0: s.p0, p1: s.p1 } : s
}
/** Straight runs in one piece. */
const joined = (c: Contour): Contour => c.reduce<Contour>((out, s) => {
  const a = out.at(-1)
  if (a?.kind === 'L' && s.kind === 'L') {
    const ux = a.p1.x - a.p0.x, uy = a.p1.y - a.p0.y, vx = s.p1.x - s.p0.x, vy = s.p1.y - s.p0.y
    if (Math.abs(ux * vy - uy * vx) < 0.02 * Math.hypot(ux, uy) * Math.hypot(vx, vy) && ux * vx + uy * vy > 0) return [...out.slice(0, -1), { kind: 'L', p0: a.p0, p1: s.p1 }]
  }
  return [...out, s]
}, [])

/** The curve fit only sees samples: long straight stretches need some of their own. */
const even = (pts: Pt[]) => pts.flatMap((p, i) => { const q = pts[(i + 1) % pts.length], n = Math.ceil(Math.hypot(q.x - p.x, q.y - p.y) / 9); return Array.from({ length: n }, (_, k) => ({ x: p.x + ((q.x - p.x) * k) / n, y: p.y + ((q.y - p.y) * k) / n })) })

/** The line at distance `level` from the edge (or where `v` says), ink clockwise and holes the other way. Loops smaller than `least` square units go. */
export const lineAt = (f: Field, level: number, { least = 160, tol = 0.9, snap = level === 0, v }: { least?: number; tol?: number; snap?: boolean; v?: Float32Array } = {}): Contour[] => {
  const src = v ?? f.d, grid = new Float32Array(src.length)
  for (let q = 0; q < grid.length; q++) grid[q] = level - src[q]
  const loops = levels(grid, f.w, f.h, f.c, 0).filter((l) => Math.abs(polyArea(l)) > least)
  if (!loops.length) return []
  if (loops.reduce((n, l) => n + l.length, 0) > LIMITS.traced) throw new TooComplex('un contorno demasiado largo para trazarlo')
  const outer = Math.sign(loops.reduce((m, l) => (Math.abs(polyArea(l)) > Math.abs(m) ? polyArea(l) : m), 0))
  return loops.map((l) => {
    let pts: Pt[] = simplify(l, 0.12).map((p) => ({ x: p.x + f.x0, y: p.y + f.y0 }))
    if (outer > 0) pts.reverse()
    if (snap && f.corners.length <= LIMITS.corners) for (const k of f.corners) {
      const near = pts.flatMap((p, i) => (Math.hypot(p.x - k.x, p.y - k.y) < f.c * 0.95 ? [i] : []))
      if (near.length) pts = pts.flatMap((p, i) => (i === near[0] ? [k] : near.includes(i) ? [] : [p]))
    }
    return joined(fitContour(even(pts), tol).map(flatLine))
  }).filter((c) => c.length > 1)
}
