/** The centre lines of a free outline: a shape drawn with the pen has no skeleton, so it is thinned until one is left. */
import { type Contour, type Pt, type Stroke, TooComplex, contourArea, flatten } from '@lab/engine'
import { pointInPoly } from '../geom'
import { fieldOf } from './edge'

const ASKED = 9
/** Peeling visits every cell once per layer of ink, so this grid is far smaller than the ones that are traced. */
const CELLS = 60_000
const RING = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]]

/** `loose`: pieces that thin down to a point, with no line to follow. */
export const spinesOf = (cs: Contour[]): { strokes: Stroke[]; loose: Contour[] } => {
  const f = fieldOf(cs, ASKED, ASKED, CELLS), { w, h, c: STEP } = f, on = Uint8Array.from(f.d, (v) => +(v < 0))
  const whole = [...on.keys()].filter((q) => on[q])
  const at = (q: number) => RING.map(([x, y]) => on[q + y * w + x])
  // Zhang and Suen: peel the edge, two sides at a time, while nothing comes apart
  for (let changed = true; changed; ) {
    changed = false
    for (const second of [false, true]) {
      const off: number[] = []
      for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) {
        const q = j * w + i
        if (!on[q]) continue
        const n = at(q), sum = n.reduce((a, b) => a + b, 0), turns = n.filter((v, k) => !v && n[(k + 1) % 8]).length
        if (sum < 2 || sum > 6 || turns !== 1) continue
        if (second ? n[0] * n[2] * n[6] || n[0] * n[4] * n[6] : n[0] * n[2] * n[4] || n[2] * n[4] * n[6]) continue
        off.push(q)
      }
      for (const q of off) (on[q] = 0), (changed = true)
    }
  }
  // neighbours, without the diagonal a corner already covers
  const near = (q: number) => { const n = at(q); return RING.flatMap(([x, y], k) => (n[k] && (k % 2 === 0 || (!n[(k + 7) % 8] && !n[(k + 1) % 8])) ? [q + y * w + x] : [])) }
  const thick = (q: number) => Math.abs(f.d[q])
  const walk = () => {
    const cells = [...on.keys()].filter((q) => on[q]), knots = new Set(cells.filter((q) => near(q).length !== 2)), used = new Set<string>(), paths: number[][] = []
    const follow = (a: number, b: number) => {
      if (paths.length > 400) throw new TooComplex('demasiados trazos para sacarle un esqueleto')
      const path = [a, b]
      used.add(`${a}:${b}`)
      while (!knots.has(path.at(-1)!) && path.at(-1) !== a && path.length <= cells.length) {
        const next = near(path.at(-1)!).find((q) => q !== path.at(-2))
        if (next === undefined) break
        path.push(next)
      }
      used.add(`${path.at(-1)}:${path.at(-2)}`)
      return path
    }
    for (const a of knots) for (const b of near(a)) if (!used.has(`${a}:${b}`)) paths.push(follow(a, b))
    const seen = new Set(paths.flat())
    for (const a of cells) if (!seen.has(a) && near(a).length === 2) { const loop = follow(a, near(a)[0]); loop.forEach((q) => seen.add(q)); paths.push(loop) }
    return paths
  }
  // the thinning leaves whiskers towards every corner: a branch no longer than the ink is thick says nothing
  for (let pass = 0; pass < 3; pass++) {
    const whiskers = walk().filter((p) => { const ends = [p[0], p.at(-1)!].map((q) => near(q).length); return Math.min(...ends) === 1 && Math.max(...ends) > 2 && p.length * STEP < 1.35 * Math.max(thick(p[0]), thick(p.at(-1)!)) })
    if (!whiskers.length) break
    for (const p of whiskers) for (const q of near(p[0]).length === 1 ? p.slice(0, -1) : p.slice(1)) on[q] = 0
  }
  const paths = walk().filter((p) => p.length > 2), left = new Set(whole)
  const flood = (from: number[]) => { for (const todo = [...from]; todo.length; ) { const q = todo.pop()!; if (left.delete(q)) for (const [x, y] of RING) if (left.has(q + y * w + x)) todo.push(q + y * w + x) } }
  flood(paths.flat())
  const polys = left.size ? cs.map((c) => ({ c, poly: flatten(c, 6), size: Math.abs(contourArea(c)) })).sort((a, b) => a.size - b.size) : []
  const holder = (p: Pt) => polys.find(({ poly }) => pointInPoly(p, poly))?.c
  const loose = new Set([...left].map((q) => holder({ x: f.x0 + ((q % w) + 0.5) * STEP, y: f.y0 + (Math.floor(q / w) + 0.5) * STEP })).filter((c) => c !== undefined))
  const strokes = paths.map((path): Stroke => {
    const closed = path[0] === path.at(-1), cells = closed ? path.slice(0, -1) : path, n = cells.length
    const width = 2 * [...cells.map(thick)].sort((a, b) => a - b)[n >> 1]
    let pts: Pt[] = cells.map((q) => ({ x: f.x0 + ((q % w) + 0.5) * STEP, y: f.y0 + (Math.floor(q / w) + 0.5) * STEP }))
    const pick = (i: number) => pts[closed ? (i + n) % n : Math.min(n - 1, Math.max(0, i))]
    for (let k = 0; k < 6; k++) pts = pts.map((p, i) => (!closed && (i === 0 || i === n - 1) ? p : { x: (pick(i - 1).x + 2 * p.x + pick(i + 1).x) / 4, y: (pick(i - 1).y + 2 * p.y + pick(i + 1).y) / 4 }))
    // thinning stops short of a free end by about half the ink
    const reach = (i: 0 | -1) => {
      const q = i ? cells.at(-1)! : cells[0]
      if (closed || near(q).length !== 1) return []
      const a = pts.at(i)!, b = pts.at(i ? Math.max(-n, -5) : Math.min(n - 1, 4))!, l = Math.hypot(a.x - b.x, a.y - b.y) || 1, more = thick(q) * 0.8
      return [{ x: a.x + ((a.x - b.x) / l) * more, y: a.y + ((a.y - b.y) / l) * more }]
    }
    const all = [...reach(0), ...pts, ...reach(-1)], keep = all.filter((_, i) => i % 3 === 0 || i === all.length - 1)
    return { nodes: keep.map((p) => ({ p, w: width })), segs: (closed ? keep : keep.slice(1)).map(() => ({ kind: 'L' })), ...(closed && { closed: true }) }
  })
  return { strokes, loose: [...loose] }
}
