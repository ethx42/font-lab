import { type Pt, type Seg, add, cross, cubicAt, dot, intersect, len, mul, norm, rad, sub } from './geometry'

/**
 * The two edges of a pen stroke, worked out and not guessed. The pen is a shape that keeps its angle while it travels: its thickness w follows
 * the direction φ, and the point of it that draws the edge slides along as φ turns. With h = w/2, an edge is p ± (h·n − h'·T), and its derivative
 * is (1 ∓ κ(h + h''))·T: it always runs parallel to the skeleton. So an edge bends back only where the skeleton does, and its extremes sit on the
 * skeleton's. (Moving out by h·n alone, however exactly, narrows the counters wherever the thickness changes.)
 * Each piece is the cubic closest to that edge, with its true direction at both ends; consecutive pieces share it, so a join is smooth by construction.
 * Where the pen is wider than the curve is tight the inner edge runs back and crosses itself, and it is left so: the loop is inside the ink, which a
 * nonzero fill covers and the release merges. A handle runs back with its edge, through zero. Finding and trimming those loops here would be an event,
 * and every event is a jump between two weights.
 * How many pieces there are depends on the skeleton alone, never on a weight: the masters stay compatible.
 */
type Cubic = [Pt, Pt, Pt, Pt]
export type EdgeNode = { p: Pt; /** what multiplies the pen here */ m: number; /** thickness given, whatever the pen says */ w?: number; corner?: boolean }
export type EdgePen = { V: number; H: number; stress: number }

const SAMPLES = 24
const ROUNDS = 3
const EASE = 1e-3
/** Below this pace beside its skeleton an edge is about to fold, and turns little by little to the direction of the skeleton, the one it has once folded. */
const PACE = 0.25
const d1 = ([a, b, c, d]: Cubic, t: number): Pt => { const u = 1 - t; return add(add(mul(sub(b, a), 3 * u * u), mul(sub(c, b), 6 * u * t)), mul(sub(d, c), 3 * t * t)) }
const d2 = ([a, b, c, d]: Cubic, t: number): Pt => add(mul(add(sub(c, mul(b, 2)), a), 6 * (1 - t)), mul(add(sub(d, mul(c, 2)), b), 6 * t))
const lerpPt = (a: Pt, b: Pt, t: number): Pt => add(a, mul(sub(b, a), t))
const left = (d: Pt): Pt => ({ x: -d.y, y: d.x })
const inside = (t: number) => Math.min(1 - 1e-4, Math.max(1e-4, t))

/** Thickness of the pen, and how fast it changes, for a stroke that travels along `dir`. */
const penAt = ({ V, H, stress }: EdgePen, dir: Pt) => {
  const phi = Math.atan2(dir.y, dir.x) + rad(stress)
  return { w: H + (V - H) * Math.sin(phi) ** 2, dw: (V - H) * Math.sin(2 * phi), ddw: 2 * (V - H) * Math.cos(2 * phi) }
}

/** How far an edge leans from its skeleton as the pen grows: as it is while small, and never past 45°, however short the piece it grows in. */
export const gentle = (lean: number) => lean / (1 + lean ** 4) ** 0.25

/** Slope every node gives a quantity known at the nodes, so that it never overshoots them: the harmonic mean, and flat where it turns around. */
const slopes = (v: number[], size: number[], closed: boolean, straight: boolean[], unit: number) => {
  const n = size.length, rate = size.map((l, i) => gentle(((v[(i + 1) % v.length] - v[i]) * unit) / l) / unit)
  return v.map((_, i) => {
    const a = closed || i > 0 ? (i - 1 + n) % n : -1, b = closed || i < n ? i % n : -1
    // an open end meets its cap square
    if (a < 0 || b < 0) return straight[a < 0 ? b : a] ? rate[a < 0 ? b : a] : 0
    if (straight[a] && straight[b]) return rate[a]
    // beside a straight a curve takes up its taper as far as it can without swelling past its own ends
    if (straight[a] || straight[b]) { const [s, c] = straight[a] ? [rate[a], rate[b]] : [rate[b], rate[a]]; return s * c > 0 ? Math.sign(s) * Math.min(Math.abs(s), 3 * Math.abs(c)) : 0 }
    return rate[a] * rate[b] > 0 ? (2 * rate[a] * rate[b]) / (rate[a] + rate[b]) : 0
  })
}
/** the most a cubic that sets off with a lean strays, per unit of lean and length */
const BULGE = 4 / 27, SWELL = 0.04
const hermite = (a: number, b: number, sa: number, sb: number, t: number) => ({
  v: a * (1 + 2 * t) * (1 - t) ** 2 + b * t * t * (3 - 2 * t) + sa * t * (1 - t) ** 2 - sb * t * t * (1 - t),
  d: 6 * (b - a) * t * (1 - t) + sa * (1 - t) * (1 - 3 * t) + sb * t * (3 * t - 2),
})
const lengthOf = (q: Cubic) => { let l = 0, a = q[0]; for (let i = 1; i <= 16; i++) { const b = cubicAt(...q, i / 16); l += len(sub(b, a)); a = b } return Math.max(1e-6, l) }

/** Cubic through `pts` from the first to the last, leaving along t0 and arriving along t1: least squares, each point matched with the nearest of the curve. */
const fit = (pts: Pt[], t0: Pt, t1: Pt, g0: number, g1: number): { q: Cubic; off: number } => {
  const a = pts[0], b = pts[pts.length - 1], us = pts.map((_, i) => i / (pts.length - 1)), high = pts.slice(1).reduce((sum, p, i) => sum + len(sub(p, pts[i])), 1e-9)
  let q: Cubic = [a, a, b, b]
  const n = pts.length, tt = -dot(t0, t1)
  for (let round = 0; round < ROUNDS; round++) {
    let c00 = 0, c01 = 0, c11 = 0, x0 = 0, x1 = 0
    for (let i = 0; i < n; i++) {
      const t = us[i], s = 1 - t, b1 = 3 * s * s * t, b2 = 3 * s * t * t, ka = s * s * s + b1, kb = b2 + t * t * t, rx = pts[i].x - a.x * ka - b.x * kb, ry = pts[i].y - a.y * ka - b.y * kb
      c00 += b1 * b1; c01 += tt * b1 * b2; c11 += b2 * b2; x0 += b1 * (t0.x * rx + t0.y * ry); x1 -= b2 * (t1.x * rx + t1.y * ry)
    }
    // a trace of the handles the edge has by itself, so that there is always one answer and it moves with the edge
    const ease = EASE * n
    c00 += ease; c11 += ease; x0 += ease * g0; x1 += ease * g1
    const det = c00 * c11 - c01 * c01, within = (h: number) => Math.min(high, Math.max(-high, h))
    q = [a, add(a, mul(t0, within((x0 * c11 - x1 * c01) / det))), sub(b, mul(t1, within((x1 * c00 - x0 * c01) / det))), b]
    if (round === ROUNDS - 1) break
    // each point is matched again with the nearest one of the new curve: a step on (q(t) − p)·q'(t)
    const [, c, d] = q, ax = b.x - 3 * d.x + 3 * c.x - a.x, ay = b.y - 3 * d.y + 3 * c.y - a.y, bx = 3 * (d.x - 2 * c.x + a.x), by = 3 * (d.y - 2 * c.y + a.y), cx = 3 * (c.x - a.x), cy = 3 * (c.y - a.y)
    for (let i = 1; i < n - 1; i++) {
      const t = us[i], ex = ((ax * t + bx) * t + cx) * t + a.x - pts[i].x, ey = ((ay * t + by) * t + cy) * t + a.y - pts[i].y, vx = (3 * ax * t + 2 * bx) * t + cx, vy = (3 * ay * t + 2 * by) * t + cy
      // Gauss-Newton: what divides never crosses zero, so a hair more of weight never lands on another curve
      us[i] = Math.min(1, Math.max(0, t - (ex * vx + ey * vy) / (vx * vx + vy * vy + 1e-9)))
    }
  }
  return { q, off: Math.max(...pts.map((p, i) => len(sub(cubicAt(...q, us[i]), p)))) }
}

/** `pace`: how fast the edge goes beside its skeleton, less than 0 where it runs back. */
type Spot = { p: Pt; d: Pt; pace: number }
/** How an open end is cut: along a line at `angle`, or square to the stroke; a round one takes its edges in the direction of the stroke. */
export type End = { angle?: number; round?: boolean }
export type Edges = { sides: [Seg[], Seg[]]; /** farthest an edge lies from the pen's true one */ off: number }

/** A cut this close to the direction of the stroke (its cosine) is as good as none: it goes back to square little by little. */
const ALONG = 0.15
/** An edge that almost stops still counts as going this much, so that a cut is always reached. */
const LEAST = 0.25
/** `curves[i]` is null for a straight piece. */
export const edgesOf = (nodes: EdgeNode[], curves: (Cubic | null)[], closed: boolean, pen: EdgePen, ends: [End, End] = [{}, {}]): Edges => {
  const N = nodes.length, count = curves.length, end = (i: number) => (i + 1) % N, size = curves.map((q, i) => (q ? lengthOf(q) : Math.max(1e-6, len(sub(nodes[end(i)].p, nodes[i].p)))))
  const straight = curves.map((q) => !q), given = curves.map((_, i) => nodes[i].w !== undefined && nodes[end(i)].w !== undefined)
  const dirAt = (i: number, t: number) => { const q = curves[i]; return q ? norm(d1(q, inside(t))) : norm(sub(nodes[end(i)].p, nodes[i].p)) }
  // a node with its own thickness counts, beside one without, as so many times the pen
  const times = nodes.map((nd, i) => { if (nd.w === undefined) return nd.m; const b = closed || i < count ? i % count : -1; return (nd.w * nd.m) / Math.max(1e-6, penAt(pen, b >= 0 ? dirAt(b, 0) : dirAt(count - 1, 1)).w) })
  const wide = nodes.map((nd) => (nd.w ?? 0) * nd.m), st = slopes(times, size, closed, straight, pen.V / 2), sw = slopes(wide, size, closed, straight, 0.5)
  /** the skeleton and the pen on it, the same for both edges: p ± o is where they pass, and they go at (l ∓ k)·T ± g·n */
  const base = (i: number, t: number) => {
    const q = curves[i]!, j = end(i), v = d1(q, inside(t)), l = Math.max(1e-9, len(v)), T = mul(v, 1 / l), n = left(T), bend = cross(v, d2(q, inside(t))) / (l * l), p = cubicAt(...q, t)
    if (given[i]) {
      const { v: w, d: dw } = hermite(wide[i], wide[j], sw[i] * size[i], sw[j] * size[i], t)
      return { p, T, n, l, o: mul(n, w / 2), k: (w * bend) / 2, g: dw / 2 }
    }
    const { v: m, d: dm } = hermite(times[i], times[j], st[i] * size[i], st[j] * size[i], t), { w, dw, ddw } = penAt(pen, T)
    return { p, T, n, l, o: add(mul(n, (m * w) / 2), mul(T, (-m * dw) / 2)), k: (m * bend * (w + ddw) + dm * dw) / 2, g: (dm * w) / 2 }
  }
  const spotOf = ({ p, T, n, l, o, k, g }: ReturnType<typeof base>, sg: number): Spot => {
    const slow = 1 - (sg * k) / l
    return { p: add(p, mul(o, sg)), d: slow > 0 ? add(mul(T, l * slow), mul(n, sg * g * Math.min(1, slow / PACE) ** 2)) : T, pace: l * slow }
  }
  const point = (i: number, t: number, sg: number) => spotOf(base(i, t), sg)
  const grid = curves.map((q, i) => (q ? Array.from({ length: SAMPLES + 1 }, (_, k) => base(i, k / SAMPLES)) : []))
  const widthAt = (i: number, atEnd: boolean) => { const k = atEnd ? end(i) : i; return given[i] ? wide[k] : penAt(pen, dirAt(i, atEnd ? 1 : 0)).w * times[k] }
  /** The way a curve sets off beside a straight edge: along it, unless that would swell the curve by more than SWELL of the pen; a taper steeper than that keeps its corner. */
  const taken = (own: Pt, edge: Pt, l: number) => {
    const lean = cross(own, edge) / Math.max(0.1, dot(own, edge)), x = Math.abs(lean * l * BULGE) / (SWELL * pen.V)
    return x < 1e-9 ? edge : norm(add(own, mul(left(own), lean / (1 + x ** 8) ** (1 / 8))))
  }
  let off = 0
  const side = (sg: number): Seg[] => {
    type Tip = { p: Pt; d: Pt; h: number }
    const tip = (i: number, atEnd: boolean): Tip => {
      const T = dirAt(i, atEnd ? 1 : 0)
      if (!curves[i]) return { p: add(nodes[atEnd ? end(i) : i].p, mul(left(T), (sg * widthAt(i, atEnd)) / 2)), d: T, h: 0 }
      const { p, d, pace } = point(i, atEnd ? 1 : 0, sg)
      return { p, d: norm(d), h: pace / 3 }
    }
    const from = curves.map((_, i) => tip(i, false)), to = curves.map((_, i) => tip(i, true))
    // a straight edge goes from one end to the other
    curves.forEach((q, i) => { if (!q) { const T = dirAt(i, 0), n = left(T), go = sub(to[i].p, from[i].p); from[i].d = to[i].d = norm(add(T, mul(n, gentle(dot(go, n) / size[i])))) } })
    nodes.forEach((nd, k) => {
      if (!closed && (k === 0 || k === N - 1)) return
      const a = (k - 1 + count) % count, b = k % count, u = to[a], v = from[b]
      if (nd.corner) {
        const m = intersect(u.p, u.d, v.p, v.d), p = m && len(sub(m, nd.p)) < 2 * Math.max(widthAt(a, true), widthAt(b, false)) ? m : mul(add(u.p, v.p), 0.5)
        u.p = v.p = p
      } else {
        u.p = v.p = !curves[a] ? v.p : !curves[b] ? u.p : mul(add(u.p, v.p), 0.5)
        if (curves[a] && curves[b]) u.d = v.d = norm(add(u.d, v.d))
        else if (curves[a]) u.d = taken(u.d, v.d, size[a])
        else if (curves[b]) v.d = taken(v.d, u.d, size[b])
      }
    })
    const lo = curves.map(() => 0), hi = curves.map(() => 1), gone: (Pt | undefined)[] = curves.map(() => undefined), reach: [Pt?, Pt?] = []
    /**
     * An open end stops on its cut. Where is worked out by walking the edge back as far as it sticks out, and what is left slides to the line in the
     * direction of the stroke. (Looking for where edge and line cross is an event: crossings are born and die, and the letter jumps between two weights.)
     * Pieces the cut passes close up on it, so every weight keeps the same points.
     */
    const trim = (atEnd: boolean) => {
      const last = atEnd ? count - 1 : 0, way = atEnd ? 1 : -1, node = nodes[atEnd ? N - 1 : 0].p, T = mul(dirAt(last, atEnd ? 1 : 0), way), n = left(T), { angle, round } = ends[atEnd ? 1 : 0]
      const dir = angle === undefined ? n : { x: Math.cos(rad(angle)), y: Math.sin(rad(angle)) }, c = dot(dir, n), slant = (dot(dir, T) * c ** 3) / (c ** 4 + ALONG ** 4)
      /** how far short of the cut a point is */
      const short = (p: Pt) => { const v = sub(p, node); return dot(v, n) * slant - dot(v, T) }
      const tips = atEnd ? to : from, first = short(tips[last].p), order = curves.map((_, k) => (atEnd ? count - 1 - k : k))
      if (first >= 0) {
        const { p, d } = tips[last], lean = curves[last] ? T : mul(d, way), y = first / Math.max(0.3, dot(lean, T) - dot(lean, n) * slant)
        reach[atEnd ? 1 : 0] = add(p, mul(lean, y))
      } else {
        // how far the edge has gone at each sample, from the end back
        const runs = order.map((k) => {
          if (!curves[k]) return [0, len(sub(to[k].p, from[k].p))]
          const v = grid[k].map((s) => (s.l * Math.max(LEAST, Math.abs(1 - (sg * s.k) / s.l))) / SAMPLES), w = atEnd ? v.reverse() : v
          return w.reduce<number[]>((out, x, m) => (m ? [...out, out[m - 1] + (x + w[m - 1]) / 2] : [0]), [])
        })
        const most = runs.reduce((s, x) => s + x[x.length - 1], 0) / 2
        const find = (run: number) => {
          let left = run, k = 0
          while (k < order.length - 1 && left > runs[k][runs[k].length - 1]) left -= runs[k++][runs[k - 1].length - 1]
          const x = runs[k], m = Math.max(1, x.findIndex((v, h) => h > 0 && v >= left)), u = Math.min(1, (m - 1 + (left - x[m - 1]) / Math.max(1e-9, x[m] - x[m - 1])) / (x.length - 1)), i = order[k], at = atEnd ? 1 - u : u
          return { k, i, at, p: curves[i] ? point(i, at, sg).p : lerpPt(from[i].p, to[i].p, at) }
        }
        const run = Math.min(most, -first), hit = find(Math.min(most, Math.max(0, run - short(find(run).p))))
        const { k, i, at } = hit, p = add(hit.p, mul(T, short(hit.p)))
        order.slice(0, k).forEach((h) => (gone[h] = p))
        if (curves[i]) { const s = point(i, at, sg); tips[i] = { p, d: norm(s.d), h: s.pace / 3 } } else tips[i] = { ...tips[i], p }
        ;(atEnd ? hi : lo)[i] = at
        // as a piece runs out its far end takes the slide, and the direction of a round end, so that nothing moves when the cut goes on to the next one
        const next = order[k + 1], out = (1 - (atEnd ? at : 1 - at)) ** 2
        if (next !== undefined) {
          const far = atEnd ? from : to, move = mul(sub(p, hit.p), out), turned = (d: Pt) => (round ? norm(lerpPt(d, mul(T, way), out)) : d)
          far[i] = { ...far[i], p: add(far[i].p, move), d: turned(far[i].d) }
          tips[next] = { ...tips[next], p: add(tips[next].p, move), d: turned(tips[next].d) }
        }
      }
      if (round) { const i = order.find((k) => !gone[k])!; tips[i] = { ...tips[i], d: mul(T, way) } }
    }
    if (!closed) (trim(false), trim(true))
    const segs = curves.map((q, i): Seg => {
      const a = from[i], b = to[i], x = gone[i]
      if (x) return q ? { kind: 'C', p0: x, c1: x, c2: x, p1: x } : { kind: 'L', p0: x, p1: x }
      if (!q) return { kind: 'L', p0: a.p, p1: b.p }
      const span = hi[i] - lo[i], raw = (span === 1 ? grid[i] : Array.from({ length: SAMPLES + 1 }, (_, k) => base(i, lo[i] + (span * k) / SAMPLES))).map((s) => add(s.p, mul(s.o, sg))), da = sub(a.p, raw[0]), db = sub(b.p, raw[SAMPLES])
      const { q: c, off: o } = fit(raw.map((p, k) => { const t = k / SAMPLES; return add(p, add(mul(da, (1 - t) ** 2), mul(db, t * t))) }), a.d, b.d, a.h * span, b.h * span)
      off = Math.max(off, o)
      return { kind: 'C', p0: c[0], c1: c[1], c2: c[2], p1: c[3] }
    })
    // an end that falls short of its cut goes on straight to it
    if (reach[0]) segs[0] = { ...segs[0], p0: reach[0] }
    if (reach[1]) segs[count - 1] = { ...segs[count - 1], p1: reach[1] }
    return segs
  }
  return { sides: [side(1), side(-1)], off }
}
