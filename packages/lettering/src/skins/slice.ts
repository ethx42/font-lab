/** Exact cuts of an outline by straight lines: the curves are split where they cross, never redrawn. */
import { type Contour, type Pt, type Seg, segAt } from '@lab/engine'

const mid = (a: Pt, b: Pt, t: number): Pt => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })
const splitSeg = (s: Seg, t: number): [Seg, Seg] => {
  if (s.kind === 'L') { const m = mid(s.p0, s.p1, t); return [{ kind: 'L', p0: s.p0, p1: m }, { kind: 'L', p0: m, p1: s.p1 }] }
  const a = mid(s.p0, s.c1, t), b = mid(s.c1, s.c2, t), c = mid(s.c2, s.p1, t), d = mid(a, b, t), e = mid(b, c, t), m = mid(d, e, t)
  return [{ kind: 'C', p0: s.p0, c1: a, c2: d, p1: m }, { kind: 'C', p0: m, c1: e, c2: c, p1: s.p1 }]
}
/** Parameters where the segment crosses the line, in order: one root per stretch where the distance to it only grows or only falls. */
const roots = (s: Seg, dist: (p: Pt) => number): number[] => {
  const f = (t: number) => dist(segAt(s, t))
  if (s.kind === 'L') { const a = f(0), b = f(1); return a > 0 !== b > 0 ? [a / (a - b)] : [] }
  const [a, b, c, d] = [s.p0, s.c1, s.c2, s.p1].map(dist), A = d - 3 * c + 3 * b - a, B = 2 * (c - 2 * b + a), C = b - a, disc = B * B - 4 * A * C
  const turns = Math.abs(A) < 1e-9 ? (Math.abs(B) < 1e-9 ? [] : [-C / B]) : disc < 0 ? [] : [(-B - Math.sqrt(disc)) / (2 * A), (-B + Math.sqrt(disc)) / (2 * A)]
  const stops = [0, ...turns.filter((t) => t > 1e-6 && t < 1 - 1e-6).sort((x, y) => x - y), 1]
  return stops.slice(1).flatMap((hi, i) => {
    let lo = stops[i], up = hi
    const from = f(lo) > 0
    if (from === f(up) > 0) return []
    for (let k = 0; k < 40; k++) { const m = (lo + up) / 2; f(m) > 0 === from ? (lo = m) : (up = m) }
    return [(lo + up) / 2]
  })
}

type Arc = { segs: Seg[]; over: boolean; from: number; to: number }
/**
 * Both sides of the line `n · p = at` (n unit): [under it, over it]. What the cut opens is closed along the line, end to end of the ink,
 * so a counter crossed by the cut opens and overlapping strokes stay overlapped.
 */
export const split = (cs: Contour[], n: Pt, at: number): [Contour[], Contour[]] => {
  // a point standing on the line would have no side
  for (let k = 0; k < 40 && cs.some((c) => c.some((s) => Math.abs(n.x * s.p0.x + n.y * s.p0.y - at) < 0.01)); k++) at += 0.037
  const dist = (p: Pt) => n.x * p.x + n.y * p.y - at, along = (p: Pt) => n.y * p.x - n.x * p.y
  const out: [Contour[], Contour[]] = [[], []], arcs: Arc[] = []
  for (const c of cs) {
    const bits = c.flatMap((s) => {
      let rest = s, done = 0
      const parts: { s: Seg; cut: boolean }[] = []
      for (const t of roots(s, dist)) { const [a, b] = splitSeg(rest, (t - done) / (1 - done)); parts.push({ s: a, cut: true }), (rest = b), (done = t) }
      return [...parts, { s: rest, cut: false }]
    })
    const last = bits.map((b) => b.cut).lastIndexOf(true)
    if (last < 0) {
      out[+(dist(c[0].p0) > 0)].push(c)
      continue
    }
    let run: Seg[] = []
    for (const { s, cut } of [...bits.slice(last + 1), ...bits.slice(0, last + 1)]) {
      run.push(s)
      if (!cut) continue
      const probe = run.flatMap((g) => [0.25, 0.5, 0.75].map((t) => dist(segAt(g, t)))).reduce((a, b) => (Math.abs(b) > Math.abs(a) ? b : a))
      arcs.push({ segs: run, over: probe > 0, from: along(run[0].p0), to: along(s.p1) })
      run = []
    }
  }
  for (const side of [0, 1] as const) {
    const mine = arcs.filter((a) => +a.over === side), next = new Map<Arc, Arc>(), open: { arc: Arc; end: boolean }[] = []
    const stops = mine.flatMap((arc) => [{ arc, end: false, u: arc.from }, { arc, end: true, u: arc.to }]).sort((a, b) => a.u - b.u)
    for (const s of stops) {
      const top = open.at(-1)
      if (!top || top.end === s.end) open.push(s)
      else open.pop(), s.end ? next.set(s.arc, top.arc) : next.set(top.arc, s.arc)
    }
    const left = new Set(mine)
    for (const first of mine) {
      if (!left.has(first)) continue
      const loop: Seg[] = []
      let a = first
      while (left.delete(a)) {
        const to = next.get(a) ?? first
        loop.push(...a.segs, { kind: 'L', p0: a.segs.at(-1)!.p1, p1: to.segs[0].p0 })
        a = to
      }
      out[side].push(loop)
    }
  }
  return out
}
