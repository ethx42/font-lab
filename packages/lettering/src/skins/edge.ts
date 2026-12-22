/**
 * The edge of a letter whatever it is made of: overlapping strokes, holes or a free outline. A distance field to the merged outline
 * (negative inside), and its level lines back as few curves.
 */
import { type Contour, type Pt, type Seg, flatten } from '@lab/engine'
import { fitContour } from '../liquid/curves'
import { polyArea, simplify } from '../geom'
import { contours as levels } from '../rd'

type Edge = { a: Pt; b: Pt }
export type Field = { x0: number; y0: number; c: number; w: number; h: number; d: Float32Array; corners: Pt[] }

/** Winding of the outline around a point (nonzero = ink). */
const windingAt = (edges: Edge[], x: number, y: number) => {
  let n = 0
  for (const { a, b } of edges) if (a.y <= y !== b.y <= y && a.x + ((y - a.y) * (b.x - a.x)) / (b.y - a.y) > x) n += b.y > a.y ? 1 : -1
  return n
}

/** The pieces of outline that separate ink from paper: what runs inside another stroke is not an edge. */
const rim = (polys: Pt[][]): { edges: Edge[]; rim: Edge[]; corners: Pt[] } => {
  const edges = polys.flatMap((q) => q.map((a, i) => ({ a, b: q[(i + 1) % q.length] })).filter(({ a, b }) => Math.hypot(b.x - a.x, b.y - a.y) > 1e-6))
  const box = edges.map(({ a, b }) => [Math.min(a.x, b.x), Math.max(a.x, b.x), Math.min(a.y, b.y), Math.max(a.y, b.y)])
  const cuts: number[][] = edges.map(() => [])
  for (let i = 0; i < edges.length; i++) {
    const p = edges[i], [x0, x1, y0, y1] = box[i], rx = p.b.x - p.a.x, ry = p.b.y - p.a.y
    for (let j = i + 1; j < edges.length; j++) {
      const k = box[j]
      if (k[0] > x1 || k[1] < x0 || k[2] > y1 || k[3] < y0) continue
      const q = edges[j], sx = q.b.x - q.a.x, sy = q.b.y - q.a.y, den = rx * sy - ry * sx
      if (Math.abs(den) < 1e-9) continue
      const t = ((q.a.x - p.a.x) * sy - (q.a.y - p.a.y) * sx) / den, u = ((q.a.x - p.a.x) * ry - (q.a.y - p.a.y) * rx) / den
      if (t > 1e-6 && t < 1 - 1e-6 && u > -1e-6 && u < 1 + 1e-6) cuts[i].push(t)
      if (u > 1e-6 && u < 1 - 1e-6 && t > -1e-6 && t < 1 + 1e-6) cuts[j].push(u)
    }
  }
  const shown = edges.flatMap(({ a, b }, i) => {
    const at = (t: number) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }), ts = [0, ...cuts[i].sort((p, q) => p - q), 1], l = Math.hypot(b.x - a.x, b.y - a.y), n = { x: ((a.y - b.y) / l) * 0.4, y: ((b.x - a.x) / l) * 0.4 }
    return ts.slice(1).flatMap((t, k) => {
      const m = at((ts[k] + t) / 2)
      return !!windingAt(edges, m.x + n.x, m.y + n.y) !== !!windingAt(edges, m.x - n.x, m.y - n.y) ? [{ a: at(ts[k]), b: at(t) }] : []
    })
  })
  // where the outline breaks, the traced line needs the exact point: the grid would blunt it
  const corners = polys.flatMap((q) => q.filter((p, i) => {
    const a = q[(i + q.length - 1) % q.length], b = q[(i + 1) % q.length], u = Math.atan2(p.y - a.y, p.x - a.x), v = Math.atan2(b.y - p.y, b.x - p.x), turn = Math.abs(Math.atan2(Math.sin(v - u), Math.cos(v - u)))
    return turn > 0.6 && [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5], [0.4, 0.4], [-0.4, 0.4], [0.4, -0.4], [-0.4, -0.4]].some(([x, y]) => !windingAt(edges, p.x + x, p.y + y))
  }))
  return { edges, rim: shown, corners }
}

/** Distance from every cell to the edge: each cell passes its nearest piece on to its neighbours, there and back. */
export const fieldOf = (cs: Contour[], pad: number, c = 4): Field => {
  const polys = cs.map((k) => flatten(k, 9)), { edges, rim: near, corners } = rim(polys), xs = near.flatMap((e) => [e.a.x, e.b.x]), ys = near.flatMap((e) => [e.a.y, e.b.y])
  const x0 = Math.min(...xs) - pad - 2 * c, y0 = Math.min(...ys) - pad - 2 * c, w = Math.ceil((Math.max(...xs) + pad + 2 * c - x0) / c), h = Math.ceil((Math.max(...ys) + pad + 2 * c - y0) / c)
  const d = new Float32Array(w * h).fill(1e12), who = new Int32Array(w * h).fill(-1), E = new Float64Array(near.length * 5)
  near.forEach(({ a, b }, i) => E.set([a.x - x0 - c / 2, a.y - y0 - c / 2, b.x - a.x, b.y - a.y, 1 / Math.max(1e-9, (b.x - a.x) ** 2 + (b.y - a.y) ** 2)], i * 5))
  const reach = (q: number, i: number, j: number, k: number) => {
    const o = k * 5, px = i * c - E[o], py = j * c - E[o + 1], ex = E[o + 2], ey = E[o + 3]
    let t = (px * ex + py * ey) * E[o + 4]
    t = t < 0 ? 0 : t > 1 ? 1 : t
    const dx = px - ex * t, dy = py - ey * t, v = dx * dx + dy * dy
    if (v < d[q]) (d[q] = v), (who[q] = k)
  }
  for (let k = 0; k < near.length; k++) {
    const o = k * 5, ax = E[o], ay = E[o + 1], bx = ax + E[o + 2], by = ay + E[o + 3]
    const i0 = Math.max(0, Math.floor(Math.min(ax, bx) / c) - 1), i1 = Math.min(w - 1, Math.ceil(Math.max(ax, bx) / c) + 1), j0 = Math.max(0, Math.floor(Math.min(ay, by) / c) - 1), j1 = Math.min(h - 1, Math.ceil(Math.max(ay, by) / c) + 1)
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) reach(j * w + i, i, j, k)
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
  const rows: { x: number; d: number }[][] = Array.from({ length: h }, () => [])
  for (const { a, b } of edges) {
    const lo = Math.min(a.y, b.y), hi = Math.max(a.y, b.y)
    for (let j = Math.max(0, Math.ceil((lo - y0) / c - 0.5)); j < h && y0 + (j + 0.5) * c < hi; j++) rows[j].push({ x: a.x + ((y0 + (j + 0.5) * c - a.y) * (b.x - a.x)) / (b.y - a.y), d: b.y > a.y ? 1 : -1 })
  }
  rows.forEach((row, j) => {
    row.sort((p, q) => p.x - q.x)
    let k = 0, wind = 0
    for (let i = 0; i < w; i++) {
      while (k < row.length && row[k].x <= x0 + (i + 0.5) * c) wind += row[k++].d
      const q = j * w + i
      d[q] = Math.sqrt(d[q]) * (wind ? -1 : 1)
    }
  })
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
  const outer = Math.sign(loops.reduce((m, l) => (Math.abs(polyArea(l)) > Math.abs(m) ? polyArea(l) : m), 0))
  return loops.map((l) => {
    let pts: Pt[] = simplify(l, 0.12).map((p) => ({ x: p.x + f.x0, y: p.y + f.y0 }))
    if (outer > 0) pts.reverse()
    if (snap) for (const k of f.corners) {
      const near = pts.flatMap((p, i) => (Math.hypot(p.x - k.x, p.y - k.y) < f.c * 0.95 ? [i] : []))
      if (near.length) pts = pts.flatMap((p, i) => (i === near[0] ? [k] : near.includes(i) ? [] : [p]))
    }
    return joined(fitContour(even(pts), tol).map(flatLine))
  }).filter((c) => c.length > 1)
}
