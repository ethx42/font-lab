import { type Contour, type Pt, type Seg, add, clamp, lerp, mul, norm, pt, rad, segAt, sub } from '../geometry'
import type { Drawn } from '../glyphs/types'
import type { Ctx } from '../params'
import { type Stroke, expandStroke, penThickness, trimStroke } from '../stroke'
import { type Cut, box, crossings, placeOf, slice } from './cut'
import type { Letter } from './measure'
import { type Ink, type Span, column, inkOf, median, row, steps, wide } from './scan'

/** A drawn stem standing on y = 0, with everything that happens along it: threads, bites, spurs, both ends. */
export type Post = { cs: Contour[]; xl: number; xr: number; top: number; /** how far each end reaches into the stem */ foot: number; head: number; plain: { foot: boolean; head: boolean } }
/** A drawn bowl: outer and inner ellipse its ink lies between, and its threads across, from the inner edge (-0.5) to the outer one (0.5). */
export type Hoop = { cs: Contour[]; cx: number; cy: number; out: Pt; in: Pt; side: Span[]; crown: Span[]; left: number }
/** What a drawn hand does with a stroke, read whole: the outline of the pieces and not a knob. */
export type Hand = { left: Post; right: Post; low?: Post; bar: Span[]; barT: number; threads: number; hoop?: Hoop; lowHoop?: Hoop }

/** Points through `f`; each handle turns and stretches as the map does at its point. */
const carry = (cs: Contour[], f: (p: Pt) => Pt): Contour[] => {
  const pull = (p: Pt, h: Pt) => { const u = sub(h, p), at = (dx: number, dy: number) => sub(f(pt(p.x + dx, p.y + dy)), f(pt(p.x - dx, p.y - dy))); return add(f(p), add(mul(at(0.5, 0), u.x), mul(at(0, 0.5), u.y))) }
  return cs.map((c) => c.map((s): Seg => (s.kind === 'L' ? { kind: 'L', p0: f(s.p0), p1: f(s.p1) } : { kind: 'C', p0: f(s.p0), c1: pull(s.p0, s.c1), c2: pull(s.p1, s.c2), p1: f(s.p1) })))
}
const wrap = (a: number) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI))
const inkHas = (k: Ink, p: Pt) => row(k, p.y).some(([a, b]) => p.x > a && p.x < b)
/**
 * Keeps the ink where `inside` is positive. `at` says on which edge of the region a crossing falls and how far along it: the ink that was cut
 * closes straight along that edge. `hole`: the region is all but a patch, and `along` goes round it counterclockwise.
 */
const keep = (cs: Contour[], inside: (p: Pt) => number, at: (p: Pt) => [edge: number, along: number], only: (p: Pt) => boolean = () => true, hole = false): Contour[] => {
  type End = { p: Pt; edge: number; along: number; run: number; to?: End }
  const ink = inkOf(cs), whole: Contour[] = [], runs: { segs: Seg[]; a: End; b: End }[] = [], ends: End[] = []
  for (const c of cs) {
    const cuts = crossings(c, inside, 32).filter((k) => only(placeOf(c, k)))
    if (cuts.length < 2) { const b = inkOf([c]).box; if (inside(cuts.length || !c.length ? pt((b.xMin + b.xMax) / 2, (b.yMin + b.yMax) / 2) : segAt(c[0], 0.5)) > 0) whole.push(c); continue }
    cuts.forEach((k, i) => {
      const next = cuts[(i + 1) % cuts.length], segs = slice(c, k, next), mid = segs[segs.length >> 1]
      const inner = segAt(segs[0], 0.02)
      if (inside(inner) + inside(segAt(mid, 0.5)) <= 0) return
      const end = (q: Cut): End => { const p = placeOf(c, q), [edge, along] = at(p); return { p, edge, along, run: runs.length } }
      const a = end(k), b = end(next)
      runs.push({ segs, a, b })
      ends.push(a, b)
    })
  }
  for (const edge of new Set(ends.map((e) => e.edge))) {
    const on = ends.filter((e) => e.edge === edge).sort((u, v) => u.along - v.along)
    if (hole) {
      // ink lies on the right of its outline: from where it enters the patch it goes on round it to the next place where it leaves
      const outs = new Set(runs.map((q) => q.a))
      on.forEach((e, i) => { if (!outs.has(e)) e.to = [...on.slice(i + 1), ...on.slice(0, i)].find((q) => outs.has(q)) })
      continue
    }
    // the stretch between two cuts that lies in the ink is the one to close
    const inked = (i: number) => { const u = on[i % on.length].p, v = on[(i + 1) % on.length].p; return inkHas(ink, pt((u.x + v.x) / 2, (u.y + v.y) / 2)) }, odd = on.length > 2 && !inked(0) && inked(1) ? 1 : 0
    if (odd) on.push(on.shift()!)
    for (let i = 0; i + 1 < on.length; i += 2) { on[i].to = on[i + 1]; on[i + 1].to = on[i] }
  }
  const done = new Set<number>(), out = [...whole]
  runs.forEach((_, first) => {
    const loop: Seg[] = []
    for (let i = first; !done.has(i); ) {
      done.add(i)
      loop.push(...runs[i].segs)
      const to = runs[i].b.to ?? runs[first].a, on = to === runs[to.run].a ? to : runs[first].a
      loop.push({ kind: 'L', p0: runs[i].b.p, p1: on.p })
      i = on.run
    }
    if (loop.length > 1) out.push(loop.map((s, i): Seg => ({ ...s, p1: loop[(i + 1) % loop.length].p0 })))
  })
  return out
}
/** What lies on one side of a line; `s` = 1 keeps its left as it is travelled. */
const beside = (cs: Contour[], a: Pt, d: Pt, s: 1 | -1) => keep(cs, (p) => s * (d.x * (p.y - a.y) - d.y * (p.x - a.x)), (p) => [0, d.x * p.x + d.y * p.y])

/** What a straight stroke from `a`, `L` long and `w` thick, leaves uncovered. */
const uncovered = (cs: Contour[], a: Pt, d: Pt, L: number, w: number) => {
  const h = w / 2, at = (p: Pt) => { const u = sub(p, a); return pt(u.x * d.x + u.y * d.y, u.x * d.y - u.y * d.x) }
  return keep(cs, (p) => { const q = at(p); return Math.max(Math.abs(q.y) - h, -q.x, q.x - L) }, (p) => {
    const { x, y } = at(p), far = [Math.abs(y - h), Math.abs(x - L), Math.abs(y + h), Math.abs(x)], side = far.indexOf(Math.min(...far))
    return [0, [x, L + h - y, 2 * L + 2 * h - x, 2 * L + 3 * h + y][side]]
  }, undefined, true)
}

// ---- reading ----

const halves = (k: Ink, y: number): [Span[], Span[]] | null => {
  const r = row(k, y)
  if (r.length < 2) return null
  const at = r.slice(1).reduce((b, s, i) => (s[0] - r[i][1] > r[b][0] - r[b - 1][1] ? i + 1 : b), 1)
  return at * 2 === r.length ? [r.slice(0, at), r.slice(at)] : null
}
const band = (s: Span[]): Span => [s[0][0], s[s.length - 1][1]]
const postOf = (cs: Contour[], xl: number, xr: number, top: number): Post => {
  const k = inkOf(cs), V = xr - xl, reach = Math.min(top * 0.3, V * 1.1), off = (y: number) => { const r = row(k, y); if (!r.length) return V; const [a, b] = band(r); return Math.abs(a - xl) + Math.abs(b - xr) }
  const even = (from: number, dir: 1 | -1) => steps(0.02, 0.9, 12).every((t) => off(from + dir * t * reach) < V * 0.05)
  return { cs, xl, xr, top, foot: reach, head: reach, plain: { foot: k.box.yMin > -3 && even(0, 1), head: k.box.yMax < top + 3 && even(top, -1) } }
}
const hoopOf = (l: Letter | undefined): Hoop | undefined => {
  if (!l) return
  const k = inkOf(l.contours), { xMin, xMax, yMin, yMax } = k.box, cx = (xMin + xMax) / 2, cy = (yMin + yMax) / 2
  const r = row(k, cy).filter(([a]) => a > cx), c = column(k, cx).filter(([a]) => a > cy), left = row(k, cy).filter(([, b]) => b < cx)
  // a cut bowl has nothing on its axis: it is read beside it
  const u = c.length ? c : column(k, cx + (xMax - cx) * 0.3).filter(([a]) => a > cy), v = r.length ? r : row(k, cy + (yMax - cy) * 0.3).filter(([a]) => a > cx)
  if (!u.length || !v.length || !left.length) return
  const out = pt(xMax - cx, yMax - cy), inn = pt(Math.max(1, (v[0][0] - left[left.length - 1][1]) / 2), Math.max(1, u[0][0] - cy)), part = (s: Span[]): Span[] => { const [a, b] = band(s); return s.map(([p, q]) => [(p - a) / (b - a) - 0.5, (q - a) / (b - a) - 0.5]) }
  return { cs: l.contours, cx, cy, out, in: inn, side: part(v), crown: part(u), left: xMin }
}
/** The hand of the H (and of the n, when its stem could be told apart), or null when the H is not two stems and a bar. */
export const readHand = (seen: Record<string, Letter>, low?: { stem: Contour[]; xl: number; xr: number; top: number }): Hand | null => {
  const H = seen.H
  if (!H) return null
  const k = inkOf(H.contours), top = median(steps(0.1, 0.9, 9).map((t) => { const [a] = halves(k, k.box.yMax * 0.3) ?? [[]]; const b = a.length ? band(a) : [0, 0]; const c = column(k, lerp(b[0], b[1], t)); return c.length ? c[c.length - 1][1] : k.box.yMax }))
  const rows = [...steps(0.16, 0.34, 7), ...steps(0.68, 0.84, 7)].flatMap((t) => { const h = halves(k, top * t); return h ? [h] : [] })
  if (rows.length < 8) return null
  const edge = (s: 0 | 1, e: 0 | 1) => median(rows.map((r) => band(r[s])[e])), xl = edge(0, 0), xr = edge(0, 1), gl = edge(1, 0), gr = edge(1, 1), threads = median(rows.map((r) => r[0].length))
  const bar = column(k, (xr + gl) / 2).filter(([a, b]) => a > top * 0.15 && b < top * 0.85)
  if (!bar.length || threads % 1) return null
  const [y0, y1] = band(bar), pad = Math.max(3, top * 0.012), under = halves(k, y0 - pad), over = halves(k, y1 + pad)
  if (!under || !over) return null
  // the edge of the stem goes on under the bar as it comes and leaves
  const line = (u: number, v: number) => (p: Pt) => p.x - lerp(u, v, (p.y - y0 + pad) / (y1 - y0 + 2 * pad)), la = line(band(under[0])[1] + 0.5, band(over[0])[1] + 0.5), lb = line(band(under[1])[0] - 0.5, band(over[1])[0] - 0.5), within = (p: Pt) => p.y > y0 - pad * 0.98 && p.y < y1 + pad * 0.98
  const left = keep(H.contours, (p) => -la(p), (p) => [0, p.y], within), right = keep(H.contours, lb, (p) => [0, p.y], within)
  const mid = (cs: Contour[], x0: number, x1: number) => cs.filter((c) => { const q = inkOf([c]).box, m = (q.xMin + q.xMax) / 2; return m > x0 && m < x1 }), half = (xr + gl) / 2
  const lone = [mid(left, -1e4, half), mid(right, half, 1e4)]
  if (lone.some((cs) => !cs.length || row(inkOf(cs), (y0 + y1) / 2).length < 1 || inkOf(cs).box.xMax - inkOf(cs).box.xMin > (xr - xl) * 3.6)) return null
  return { left: postOf(lone[0], xl, xr, top), right: postOf(lone[1], gl, gr, top), low: low && postOf(low.stem, low.xl, low.xr, low.top), bar: bar.map(([p, q]) => [(p - y0) / (y1 - y0) - 0.5, (q - y0) / (y1 - y0) - 0.5]), barT: y1 - y0, threads, hoop: hoopOf(seen.O), lowHoop: hoopOf(seen.o) }
}
/** Whether the drawn stem does something no knob says: a waist, bites, or ends the library has no name for. */
export const isRough = (h: Hand, serifs: boolean): boolean => {
  const uneven = (p: Post) => { const k = inkOf(p.cs), V = p.xr - p.xl; return steps(0.32, 0.68, 19).filter((t) => { const r = row(k, p.top * t); if (!r.length) return true; const [a, b] = band(r); return Math.abs(a - p.xl) + Math.abs(b - p.xr) > V * 0.08 }).length > 2 }
  return uneven(h.left) || uneven(h.right) || (!serifs && !(h.left.plain.foot && h.left.plain.head))
}

// ---- dressing ----

/** Stands a stem between two points, `w` thick: its ends keep their size, the middle takes up the length. An end that is not free is left out. */
const stand = (p: Post, a: Pt, b: Pt, w: number, free: [foot: boolean, head: boolean]): Contour[] => {
  const V = p.xr - p.xl, c = (p.xl + p.xr) / 2, L = Math.hypot(b.x - a.x, b.y - a.y), d = norm(sub(b, a)), k = clamp((w / V) * 1.15, 0.35, 1), room = Math.min(k, (L * 0.46) / Math.max(p.foot, p.head))
  const one = free[0] !== free[1], lo = free[0] ? p.foot : p.top * (one ? 0.42 : 0.14), hi = free[1] ? p.top - p.head : p.top * (one ? 0.58 : 0.86), zf = free[0] ? lo * room : 0, zh = free[1] ? p.head * room : 0
  let cs = p.cs
  if (!free[0]) cs = beside(cs, pt(0, lo), pt(1, 0), 1)
  if (!free[1]) cs = beside(cs, pt(0, hi), pt(1, 0), -1)
  const along = (y: number) => (free[0] && y < lo ? y * room : free[1] && y > hi ? L - (p.top - y) * room : zf + ((y - lo) / (hi - lo)) * (L - zf - zh))
  // the ends stay parallel to the line, as those of a drawn stem, however much the stroke leans
  const across = pt(1, 0), W = w / Math.max(0.3, Math.abs(d.y))
  return carry(cs, (q) => { const u = q.x - c, e = Math.abs(u) - V / 2, s = Math.sign(u) * (Math.min(Math.abs(u), V / 2) * (W / V) + Math.max(0, e) * k); return add(add(a, mul(d, along(q.y))), mul(across, s)) })
}
/** Only the foot of a stem, `z` long, with its end at `tip` and pointing along `out`; `w` = how thick it is where it goes on into the stroke. */
const tipped = (p: Post, tip: Pt, out: Pt, z: number, w: number): Contour[] => {
  const [x0, x1] = band(row(inkOf(p.cs), p.foot - 1)), V = Math.max(1, x1 - x0), c = (x0 + x1) / 2, k = clamp(w / V, 0.35, 1)
  return carry(beside(p.cs, pt(0, p.foot), pt(1, 0), -1), (q) => { const u = q.x - c, s = Math.sign(u) * (Math.min(Math.abs(u), V / 2) * (w / V) + Math.max(0, Math.abs(u) - V / 2) * k); return add(add(tip, mul(out, -q.y * (z / p.foot))), mul(pt(-out.y, out.x), s)) })
}
/** Ink of a piece across `d` at `p`, as distances from it: the stretch `p` lies in, or the nearest. */
const breadth = (cs: Contour[], p: Pt, d: Pt): Span | null => { const r = row(inkOf(cs.map((c) => c.map((s): Seg => { const f = (q: Pt) => { const u = sub(q, p); return pt(u.y * d.x - u.x * d.y, u.x * d.x + u.y * d.y) }; return s.kind === 'L' ? { kind: 'L', p0: f(s.p0), p1: f(s.p1) } : { kind: 'C', p0: f(s.p0), c1: f(s.c1), c2: f(s.c2), p1: f(s.p1) } }))), 0); const far = ([a, b]: Span) => (a > 0 ? a : b < 0 ? -b : 0); return r.length ? r.reduce((u, v) => (far(v) < far(u) ? v : u)) : null }
const strip = (a: Pt, b: Pt, w: number, threads: Span[]): Contour[] => {
  const d = norm(sub(b, a)), n = pt(-d.y, d.x), L = Math.hypot(b.x - a.x, b.y - a.y)
  return threads.map(([p, q]) => box(0, p * w, L, q * w).map((s): Seg => { const f = (v: Pt) => add(add(a, mul(d, v.x)), mul(n, v.y)); return { kind: 'L', p0: f(s.p0), p1: f(s.p1) } }))
}

/** Steps a curved segment is read in. */
const BITS = 10
type Way = { p: Pt; d: Pt; w: number }
type Run = { kind: 'line' | 'curve'; way: Way[]; turn: number }
/** The stroke as straight stretches and curves that turn one way. */
const runsOf = (s: Stroke, thick: (i: number, d: Pt) => number): Run[] => {
  const out: Run[] = [], N = s.nodes.length
  s.segs.forEach((g, i) => {
    const a = s.nodes[i].p, b = s.nodes[(i + 1) % N].p, n = g.kind === 'L' ? 1 : BITS
    if (Math.hypot(b.x - a.x, b.y - a.y) < 1) return
    const seg: Seg = g.kind === 'L' ? { kind: 'L', p0: a, p1: b } : { kind: 'C', p0: a, c1: g.c1, c2: g.c2, p1: b }
    const way = Array.from({ length: n + 1 }, (_, j): Way => { const t = j / n, d = norm(sub(segAt(seg, Math.min(1, t + 0.01)), segAt(seg, Math.max(0, t - 0.01)))); return { p: segAt(seg, t), d, w: lerp(thick(i, d), thick((i + 1) % N, d), t) } })
    const bent = way.slice(1).reduce((v, q, j) => v + wrap(Math.atan2(q.d.y, q.d.x) - Math.atan2(way[j].d.y, way[j].d.x)), 0), kind = Math.abs(bent) < 0.06 ? 'line' : 'curve', last = out[out.length - 1]
    if (last && kind === 'curve' && last.kind === 'curve' && Math.sign(last.turn) === Math.sign(bent)) { last.way.push(...way.slice(1)); last.turn += bent } else out.push({ kind, way: kind === 'line' ? [way[0], way[n]] : way, turn: bent })
  })
  return out
}

/** Bends the part of a drawn bowl that faces the same way as the curve onto it. */
const round = (h: Hoop, r: Run, over: number): Contour[] => {
  const s = -Math.sign(r.turn), R = pt((h.out.x + h.in.x) / 2, (h.out.y + h.in.y) / 2)
  // outward normal of the curve, told as a place on the bowl
  let last = 0
  const spots = r.way.map((q, i) => { const n = pt(-q.d.y * s, q.d.x * s), raw = Math.atan2(R.y * n.y, R.x * n.x); last = i ? last + wrap(raw - last) : raw; return { ...q, n, t: last } })
  // a stretch that hardly turns still takes its share of the bowl
  for (let i = 0; i + BITS < spots.length; i += BITS) {
    const seg = spots.slice(i, i + BITS + 1), far = seg.map(((sum) => (q: Way, j: number) => (sum += j ? Math.hypot(q.p.x - seg[j - 1].p.x, q.p.y - seg[j - 1].p.y) : 0))(0)), a = seg[0].t, b = seg[BITS].t
    seg.forEach((q, j) => { if (j && j < BITS) q.t = lerp(clamp(q.t, Math.min(a, b), Math.max(a, b)), lerp(a, b, far[j] / far[BITS]), 0.5) })
  }
  const [t0, t1] = [spots[0].t, spots[spots.length - 1].t], mid = (t0 + t1) / 2, up = t1 > t0 ? 1 : -1, half = Math.min(Math.PI * 0.995, Math.abs(t1 - t0) / 2 + over)
  const depth = (p: Pt) => { const u = p.x - h.cx, v = p.y - h.cy; let lo = -4, hi = 4; const over = (k: number) => { const X = lerp(h.in.x, h.out.x, k + 0.5), Y = lerp(h.in.y, h.out.y, k + 0.5); return X <= 0 || Y <= 0 || (u / X) ** 2 + (v / Y) ** 2 > 1 }; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (over(m)) lo = m; else hi = m } return (lo + hi) / 2 }
  const turnAt = (p: Pt, k: number) => Math.atan2((p.y - h.cy) / Math.max(1, lerp(h.in.y, h.out.y, k + 0.5)), (p.x - h.cx) / Math.max(1, lerp(h.in.x, h.out.x, k + 0.5)))
  const off = (p: Pt) => wrap(Math.atan2((p.y - h.cy) / R.y, (p.x - h.cx) / R.x) - mid)
  const cs = keep(h.cs, (p) => half - Math.abs(off(p)), (p) => [off(p) < 0 ? 0 : 1, Math.hypot(p.x - h.cx, p.y - h.cy)])
  return carry(cs, (p) => {
    const k = depth(p), t = mid + wrap(turnAt(p, k) - mid), i = clamp(spots.findIndex((q, j) => j > 0 && up * (q.t - t) >= 0) - 1, -2, spots.length), a = i < 0 ? (up * (t - spots[0].t) < 0 ? 0 : spots.length - 2) : i, u = spots[a], v = spots[a + 1]
    const f = (t - u.t) / (Math.abs(v.t - u.t) < 1e-6 ? 1e-6 : v.t - u.t), at = pt(lerp(u.p.x, v.p.x, f), lerp(u.p.y, v.p.y, f)), n = norm(pt(lerp(u.n.x, v.n.x, f), lerp(u.n.y, v.n.y, f)))
    return add(at, mul(n, k * lerp(u.w, v.w, f)))
  })
}

/**
 * A letter of the library drawn with the strokes of a hand: each skeleton keeps its place and wears the stem, the bar or the bowl that faces its way.
 * Nothing is smoothed: what the drawn stroke does, this one does.
 */
export const wear = (d: Drawn, c: Ctx, hand: Hand, lower: boolean): Contour[] => {
  const hoop = (lower ? hand.lowHoop : hand.hoop) ?? hand.hoop ?? hand.lowHoop, many = hand.threads > 1, first = (lower && hand.low) || hand.left, V = first.xr - first.xl
  const T = hoop ? pt(hoop.out.x - hoop.in.x, hoop.out.y - hoop.in.y) : pt(V, hand.barT)
  const solids = d.strokes.map((s) => inkOf(expandStroke(s, c.pen))), all = solids.map((k) => k.box), xMin = Math.min(...all.map((b) => b.xMin)), xMax = Math.max(...all.map((b) => b.xMax)), centre = (xMin + xMax) / 2
  const cover: { a: Pt; d: Pt; L: number; w: number; me: number }[] = [], parts: { me: number; bar?: Way[]; curve?: [Pt, Pt]; cs: Contour[]; own?: number }[] = []
  const thick = (s: Stroke) => (i: number, dir: Pt) => { const n = s.nodes[i], pen = penThickness(c.pen, dir); return ((n.w ?? pen) * (n.ws ?? 1)) / Math.max(1, pen) }
  const near = (p: Pt, me: number) => solids.some((k, j) => j !== me && [pt(0, 0), pt(0, 3), pt(0, -3), pt(3, 0), pt(-3, 0)].some((o) => inkHas(k, add(p, o))))
  d.strokes.forEach((given, me) => {
    const s = given, ends = [s.nodes[0].p, s.nodes[s.segs.length % s.nodes.length].p], free = s.closed ? [false, false] : ends.map((p) => !near(p, me))
    const size = s.nodes.slice(1).reduce((v, n, i) => v + (s.segs[i].kind === 'C' ? Math.hypot(n.p.x - s.nodes[i].p.x, n.p.y - s.nodes[i].p.y) : 0), 0), cutBack = [0, 1].map((e) => { const g = s.segs[e ? s.segs.length - 1 : 0]; return free[e] && g.kind === 'C' && !first.plain.foot && size > V * 1.6 ? Math.min(first.foot, V * 0.6, size * 0.28) : 0 })
    const runs = runsOf(cutBack.some(Boolean) ? trimStroke(s, cutBack[0], cutBack[1]) : s, thick(s)), curvy = runs.some((r) => r.kind === 'curve')
    runs.forEach((r, i) => {
      const a = r.way[0], b = r.way[r.way.length - 1], open = [free[0] && i === 0, free[1] && i === runs.length - 1], steep = Math.abs(a.d.y) > 0.42
      // how much lighter or heavier than usual the library wants it here; threads do not shrink
      const share = (q: Way) => (many ? 1 : q.w)
      if (r.kind === 'curve') {
        const full = r.way.map((q): Way => ({ ...q, w: share(q) * (T.x * q.d.y ** 2 + T.y * q.d.x ** 2) }))
        const bent = hoop ? round(hoop, { ...r, way: full }, many || runs.length < 2 ? 0.012 : 0.07) : []
        parts.push({ me, curve: [a.p, b.p], cs: bent })
        for (const e of [0, 1]) if (open[e] && cutBack[e]) {
          const q = full[e ? full.length - 1 : 0], z = cutBack[e], out = mul(q.d, e ? 1 : -1), seen = many ? null : breadth(bent, add(q.p, mul(out, -2)), out), at = seen ? add(q.p, mul(pt(-out.y, out.x), (seen[0] + seen[1]) / 2)) : q.p, tip = add(at, mul(out, z))
          parts.push({ me, cs: tipped(first, tip, out, z * 1.06, seen ? seen[1] - seen[0] : q.w) })
        }
        return
      }
      if (steep) {
        const [lo, hi, f] = a.p.y < b.p.y ? [a, b, open] : [b, a, [open[1], open[0]]], right = (lo.p.x + hi.p.x) / 2 > centre + V * 0.2, post = right && !(lower && hand.low && (lo.p.x + hi.p.x) / 2 < centre) ? hand.right : first, w = V * (share(a) + share(b)) / 2 * (many ? 1 : clamp(penThickness(c.pen, a.d) / c.V, 0.2, 1.05)), over = 1.5
        const p0 = f[0] ? lo.p : add(lo.p, mul(norm(sub(lo.p, hi.p)), over)), p1 = f[1] ? hi.p : add(hi.p, mul(norm(sub(hi.p, lo.p)), over))
        parts.push({ me, own: cover.length, cs: stand(post, p0, p1, w, [f[0], f[1]]) })
        cover.push({ a: lo.p, d: norm(sub(hi.p, lo.p)), L: Math.hypot(hi.p.x - lo.p.x, hi.p.y - lo.p.y), w, me })
        return
      }
      const w = curvy && hoop ? T.y * (many ? 1 : share(a)) : hand.barT * (many ? 1 : share(a) * clamp(penThickness(c.pen, a.d) / c.H, 0.5, 1.6)), threads = curvy && hoop ? hoop.crown.map(([p, q]): Span => (a.d.x * (a.p.y - (solids[me].box.yMin + solids[me].box.yMax) / 2) > 0 ? [p, q] : [-q, -p])) : hand.bar
      let p0 = a.p, p1 = b.p
      if (many && curvy) cover.push({ a: p0, d: norm(sub(p1, p0)), L: Math.hypot(p1.x - p0.x, p1.y - p0.y), w, me })
      // a bar ends at the inner edge of the bowl it hangs from, or its threads would show through
      if (many && !curvy) for (const [j, k] of solids.entries()) if (j !== me && d.strokes[j].segs.some((g) => g.kind === 'C')) for (const [x0, x1] of row(k, p0.y)) { if (p0.x > x0 && p0.x < x1) p0 = pt(x1, p0.y); if (p1.x > x0 && p1.x < x1) p1 = pt(x0, p1.y) }
      const rounded = !many && !first.plain.foot, z = Math.min(first.foot * 0.8, Math.hypot(p1.x - p0.x, p1.y - p0.y) * 0.4), dir = norm(sub(p1, p0)), q0 = rounded && open[0] ? add(p0, mul(dir, z * 0.9)) : p0, q1 = rounded && open[1] ? add(p1, mul(dir, -z * 0.9)) : p1
      parts.push({ me, bar: [a, b], cs: strip(q0, q1, w, many ? threads : [[-0.5, 0.5]]) })
      if (rounded && open[0]) parts.push({ me, cs: tipped(first, p0, mul(dir, -1), z, w) })
      if (rounded && open[1]) parts.push({ me, cs: tipped(first, p1, dir, z, w) })
    })
  })
  // a curve that leaves a stem starts at its middle: past it, it would show on the other side of a waist
  if (!many) return parts.flatMap((q) => cover.reduce((cs, k) => {
    const from = q.curve && k.me !== q.me ? q.curve.map((p) => { const u = sub(p, k.a); return pt(u.x * k.d.x + u.y * k.d.y, u.x * k.d.y - u.y * k.d.x) }) : [], e = from.findIndex((u) => Math.abs(u.y) < k.w * 0.5 && u.x > 0 && u.x < k.L)
    return e < 0 || Math.abs(from[1 - e].y) < k.w * 0.5 ? cs : beside(cs, k.a, k.d, from[1 - e].y > 0 ? -1 : 1)
  }, q.cs))
  // threads do not cross: a stem goes over whatever reaches it, and an earlier one over a later one; only a bar that runs along its end goes over it
  const tops = (k: (typeof cover)[number], bar: Way[]) => { const end = [k.a, add(k.a, mul(k.d, k.L))].some((e) => Math.abs(e.y - bar[0].p.y) < hand.barT * 0.75); return end && bar.some((q) => q.p.x < k.a.x - k.w * 0.6) && bar.some((q) => q.p.x > k.a.x + k.w * 0.6) }
  return parts.flatMap((q) => {
    const cut = cover.reduce((cs, k, i) => (cs.length && k.me !== q.me && !(q.own !== undefined && q.own <= i) && !(q.bar && tops(k, q.bar)) ? uncovered(cs, k.a, k.d, k.L, k.w) : cs), q.cs)
    return q.own === undefined ? cut : parts.reduce((cs, b) => (b.bar && cs.length && tops(cover[q.own!], b.bar) ? uncovered(cs, b.bar[0].p, b.bar[0].d, Math.abs(b.bar[1].p.x - b.bar[0].p.x), hand.barT) : cs), cut)
  })
}

/** Upright strokes a hand with thick and thin draws thin, by place in the library's letter. */
const UPRIGHT: Record<string, number[]> = { N: [0, 2], M: [0] }
/** The letters where a dry, high contrast hand (its bar a hair beside its stem) turns the rising strokes into that hair; null when there is none to turn. */
export const hairlines = (name: string, d: Drawn, c: Ctx, stem: number, bar: number): Drawn | null => {
  // z and 7 carry their weight on the diagonal
  if ('zZ7'.includes(name)) return null
  let any = false
  const strokes = d.strokes.map((s, i): Stroke => {
    const [a, b] = s.nodes, dx = b.p.x - a.p.x, dy = b.p.y - a.p.y, w = a.w ?? c.V, first = s.segs[0].kind === 'L' && Math.abs(dy) > stem
    const rising = first && Math.abs(dx) > stem * 0.2 && dx * dy > 0 && w < c.V * 0.92, thin = rising || (first && Math.abs(dx) < 1 && UPRIGHT[name]?.includes(i))
    if (!thin) return s
    any = true
    const k = (bar * 1.15) / w
    return { ...s, nodes: s.nodes.map((n) => ({ ...n, w: (n.w ?? w) * k })) }
  })
  return any ? { ...d, strokes } : null
}
