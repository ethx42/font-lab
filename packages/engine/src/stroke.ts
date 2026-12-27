import {
  type Contour, type Pt, type Seg,
  add, sub, mul, norm, leftNormal, intersect, len, lerp, lerpPt, cross, contourArea, reverseContour, near, rad, dot,
} from './geometry'
import { type End, edgesOf, gentle } from './edges'

/** Cap at an open stroke end. `angle` = absolute cut-line angle in degrees (0 = horizontal cut, 90 = vertical); omitted = perpendicular. */
export type Cap = { kind: 'flat'; angle?: number } | { kind: 'round' }

export type SkNode = {
  p: Pt
  /** explicit stroke thickness at this node */
  w?: number
  /** multiplier on the pen-derived thickness */
  ws?: number
  /** tangent discontinuity: offset with a miter instead of a shared normal */
  corner?: boolean
  /** smooth strokes: where the left and right edges pass, from p (else half the thickness to each side) */
  edge?: [l: Pt, r: Pt]
}

export type SkSeg = { kind: 'L' } | {
  kind: 'C'; c1: Pt; c2: Pt
  /** smooth strokes: the handles of the left and right edges, from their own ends (else worked out from the skeleton) */
  rim?: [l: [Pt, Pt], r: [Pt, Pt]]
}

export type Stroke = {
  nodes: SkNode[]
  segs: SkSeg[]
  closed?: boolean
  start?: Cap
  end?: Cap
  /** how `corner` nodes are joined: miter (default) or an arc on the outer side */
  join?: 'miter' | 'round'
  /** thickness changes without a jump of slope at the nodes, so both edges stay smooth there */
  smooth?: boolean
  /** a drawn stroke: the way it turns (1 = counterclockwise), told by its path and not by its area, which changes sign with the weight when it crosses itself */
  turn?: 1 | -1
}

/** Broad-nib-like thickness model: thick when travelling perpendicular to the stress axis. */
export type Pen = { V: number; H: number; stress: number; /** how the edges are worked out: `exact`, from the pen itself (edges.ts); absent, by the older approximation, which saved fonts keep */ edge?: 'exact' }

export const penThickness = (pen: Pen, dir: Pt) => {
  const phi = Math.atan2(dir.y, dir.x) + rad(pen.stress)
  const s = Math.sin(phi)
  return pen.H + (pen.V - pen.H) * s * s
}

const segFrom = (s: Stroke, i: number) => s.nodes[i].p
const segTo = (s: Stroke, i: number) => s.nodes[(i + 1) % s.nodes.length].p

const startTangent = (s: Stroke, i: number): Pt => {
  const g = s.segs[i], a = segFrom(s, i), b = segTo(s, i)
  if (g.kind === 'L') return norm(sub(b, a))
  const t = sub(g.c1, a)
  return norm(len(t) > 1e-6 ? t : sub(len(sub(g.c2, a)) > 1e-6 ? g.c2 : b, a))
}

const endTangent = (s: Stroke, i: number): Pt => {
  const g = s.segs[i], a = segFrom(s, i), b = segTo(s, i)
  if (g.kind === 'L') return norm(sub(b, a))
  const t = sub(b, g.c2)
  return norm(len(t) > 1e-6 ? t : sub(b, len(sub(b, g.c1)) > 1e-6 ? g.c1 : a))
}

type NodeFrame = { inT: Pt; outT: Pt; t: Pt; w: number }

const frames = (s: Stroke, pen: Pen): NodeFrame[] => {
  const n = s.nodes.length, segCount = s.segs.length
  return s.nodes.map((node, i) => {
    const hasIn = s.closed || i > 0
    const hasOut = s.closed || i < segCount
    const inT = hasIn ? endTangent(s, (i - 1 + segCount) % segCount) : startTangent(s, i)
    const outT = hasOut ? startTangent(s, i % segCount) : inT
    const t = norm(add(inT, outT))
    const base = node.w ?? penThickness(pen, len(t) > 1e-6 ? t : outT)
    return { inT, outT: hasOut ? outT : inT, t: len(t) > 1e-6 ? t : outT, w: base * (node.ws ?? 1) }
  }).slice(0, n)
}

/** Offset point at a node on side `side` (+1 left, -1 right). */
const nodeOffset = (s: Stroke, f: NodeFrame[], i: number, side: number): Pt => {
  const node = s.nodes[i], fr = f[i], d = (fr.w / 2) * side
  if (!node.corner) return add(node.p, mul(leftNormal(fr.t), d))
  const a = add(node.p, mul(leftNormal(fr.inT), d))
  const b = add(node.p, mul(leftNormal(fr.outT), d))
  const m = intersect(a, fr.inT, b, fr.outT)
  return m && len(sub(m, node.p)) < Math.abs(d) * 4 ? m : add(node.p, mul(leftNormal(fr.t), d))
}

/** Tiller–Hanson offset of one skeleton segment with linearly varying distance. */
const offsetSeg = (s: Stroke, f: NodeFrame[], i: number, side: number, q0: Pt, q3: Pt): Seg => {
  const g = s.segs[i]
  if (g.kind === 'L') return { kind: 'L', p0: q0, p1: q3 }
  const j = (i + 1) % s.nodes.length
  const p0 = segFrom(s, i), p3 = segTo(s, i)
  const d0 = (f[i].w / 2) * side, d3 = (f[j].w / 2) * side
  const d1 = lerp(d0, d3, 1 / 3), d2 = lerp(d0, d3, 2 / 3)
  const { c1, c2 } = g
  const e0 = norm(sub(c1, p0)), e1 = norm(sub(c2, c1)), e2 = norm(sub(p3, c2))
  const safe = (e: Pt, fb: Pt) => (len(e) > 1e-6 ? e : fb)
  const t0 = f[i].outT, t3 = f[j].inT
  const E0 = safe(e0, t0), E2 = safe(e2, t3), E1 = safe(e1, norm(add(E0, E2)))
  const n1 = leftNormal(E1)
  // offset control-polygon lines
  const l0a = q0, l0d = sub(add(c1, mul(leftNormal(E0), d1)), add(p0, mul(leftNormal(E0), d0)))
  const l1a = add(c1, mul(n1, d1)), l1d = sub(add(c2, mul(n1, d2)), add(c1, mul(n1, d1)))
  const l2a = q3, l2d = sub(add(p3, mul(leftNormal(E2), d3)), add(c2, mul(leftNormal(E2), d2)))
  const fbDir0 = len(l0d) > 1e-6 ? l0d : t0
  const fbDir2 = len(l2d) > 1e-6 ? l2d : t3
  const limit = Math.abs(d0) + Math.abs(d3) + len(sub(p3, p0))
  const pick = (m: Pt | null, fb: Pt) => (m && len(sub(m, fb)) < limit ? m : fb)
  const fb1 = add(c1, mul(leftNormal(E0), d1))
  const fb2 = add(c2, mul(leftNormal(E2), d2))
  // zero-length handles stay zero-length
  const q1 = near(c1, p0) ? q0 : pick(len(l1d) > 1e-6 ? intersect(l0a, fbDir0, l1a, l1d) : null, fb1)
  const q2 = near(c2, p3) ? q3 : pick(len(l1d) > 1e-6 ? intersect(l2a, fbDir2, l1a, l1d) : null, fb2)
  // keep handles on the forward side of their anchors (avoid loops on tight inner curves)
  const fwd1 = dot(sub(q1, q0), t0) >= 0 ? q1 : q0
  const fwd2 = dot(sub(q3, q2), t3) >= 0 ? q2 : q3
  return { kind: 'C', p0: q0, c1: fwd1, c2: fwd2, p1: q3 }
}

const shiftStart = (g: Seg, to: Pt): Seg => {
  if (g.kind === 'L') return { ...g, p0: to }
  const dlt = sub(to, g.p0)
  return { ...g, p0: to, c1: add(g.c1, dlt) }
}
const shiftEnd = (g: Seg, to: Pt): Seg => {
  if (g.kind === 'L') return { ...g, p1: to }
  const dlt = sub(to, g.p1)
  return { ...g, p1: to, c2: add(g.c2, dlt) }
}

/** Move an offset endpoint along the stroke tangent so it lands on the cut line through the skeleton end. */
const cutPoint = (p: Pt, off: Pt, tangent: Pt, angle: number): Pt => {
  const dir = { x: Math.cos(rad(angle)), y: Math.sin(rad(angle)) }
  if (Math.abs(cross(dir, tangent)) < 0.15) return off // cut nearly parallel to stroke: ignore
  return intersect(off, tangent, p, dir) ?? off
}

const KAPPA = 0.5523

const roundCap = (center: Pt, from: Pt, to: Pt, dir: Pt): Seg[] => {
  // semicircle from `from` to `to` bulging along `dir`
  const r = len(sub(from, center))
  const tip = add(center, mul(dir, r))
  const a = norm(sub(from, center)), b = norm(sub(to, center))
  return [
    { kind: 'C', p0: from, c1: add(from, mul(dir, r * KAPPA)), c2: add(tip, mul(a, r * KAPPA)), p1: tip },
    { kind: 'C', p0: tip, c1: add(tip, mul(b, r * KAPPA)), c2: add(to, mul(dir, r * KAPPA)), p1: to },
  ]
}

/** One cubic arc around c from a to b (the short way; spans here stay under ~120°). */
const joinArc = (c: Pt, a: Pt, b: Pt): Seg => {
  const u = sub(a, c), v = sub(b, c), k = (4 / 3) * Math.tan(Math.atan2(cross(u, v), dot(u, v)) / 4)
  return { kind: 'C', p0: a, c1: add(a, mul(leftNormal(u), k)), c2: sub(b, mul(leftNormal(v), k)), p1: b }
}

const capSegs = (cap: Cap | undefined, center: Pt, from: Pt, to: Pt, outward: Pt): Seg[] =>
  cap?.kind === 'round' ? roundCap(center, from, to, outward) : [{ kind: 'L', p0: from, p1: to }]

const orient = (c: Contour, outer: boolean): Contour => {
  const a = contourArea(c)
  // TrueType convention: outer contours clockwise (negative area, y-up)
  return (outer ? a > 0 : a < 0) ? reverseContour(c) : c
}

/** Both edges of a smooth stroke: the ones it carries, and where it has none the offset of the skeleton, with its true tangents and a middle that fits. */
const smoothSides = (s: Stroke, f: NodeFrame[]) => {
  const m = s.segs.length, N = s.nodes.length, bez = s.segs.map((g, i): Bez => { const a = segFrom(s, i), b = segTo(s, i); return g.kind === 'C' ? [a, g.c1, g.c2, b] : [a, lerpPt(a, b, 1 / 3), lerpPt(a, b, 2 / 3), b] })
  const w = (i: number) => f[i % N].w, size = bez.map((q) => Math.max(1e-6, arcParam(q, 0).total)), rate = s.segs.map((_, i) => (w(i + 1) - w(i)) / size[i])
  const bend = ([p0, c1, c2]: Bez) => { const d = sub(c1, p0), l = len(d); return l > 1e-6 ? ((2 / 3) * cross(d, sub(sub(c2, c1), d))) / l ** 3 : 0 }
  const node = s.nodes.map((_, i) => {
    const a = s.closed || i > 0 ? (i - 1 + m) % m : -1, b = s.closed || i < m ? i % m : -1
    if (a < 0) return { r: rate[b], k: bend(bez[b]), a, b }
    const [p, q, u, v] = bez[a], ka = -bend([v, u, q, p])
    if (b < 0) return { r: rate[a], k: ka, a, b }
    const straight = s.segs[a].kind === 'L' ? a : s.segs[b].kind === 'L' ? b : -1, prod = rate[a] * rate[b]
    return { r: straight >= 0 ? rate[straight] : prod > 0 ? (2 * prod) / (rate[a] + rate[b]) : 0, k: straight >= 0 ? 0 : (ka + bend(bez[b])) / 2, a, b }
  })
  const side = (sd: 0 | 1) => {
    const sg = sd ? -1 : 1, rimOf = (i: number) => { const g = s.segs[i]; return g?.kind === 'C' ? g.rim?.[sd] : undefined }
    const at = s.nodes.map((nd, i) => add(nd.p, nd.edge ? mul(nd.edge[sd], nd.ws ?? 1) : mul(leftNormal(f[i].t), (f[i].w / 2) * sg)))
    const dir = node.map(({ r, k, a, b }, i) => {
      const out = rimOf(b)?.[0], into = rimOf(a)?.[1]
      return norm(out ?? (into ? mul(into, -1) : add(mul(f[i].t, Math.max(0.05, 1 - (k * sg * f[i].w) / 2)), mul(leftNormal(f[i].t), (sg * r) / 2))))
    })
    return s.segs.map((g, i): Seg => {
      const j = (i + 1) % N, a = at[i], b = at[j], rim = rimOf(i)
      if (g.kind === 'L') return { kind: 'L', p0: a, p1: b }
      if (rim) return { kind: 'C', p0: a, c1: add(a, rim[0]), c2: add(b, rim[1]), p1: b }
      const [q0, q1] = split(bez[i], 0.5), wm = (f[i].w + f[j].w) / 2 + ((node[i].r - node[j].r) * size[i]) / 8, mid = add(q0[3], mul(leftNormal(norm(sub(q1[1], q0[2]))), (wm / 2) * sg))
      const c = len(sub(b, a)), t0 = dir[i], t1 = dir[j], h = mul(sub(mid, lerpPt(a, b, 0.5)), 8 / 3), det = -cross(t0, t1), ok = Math.abs(det) > 0.12, held = (x: number) => Math.min(c * 0.8, Math.max(c * 0.16, x))
      const u = held(ok ? -cross(h, t1) / det : c / 3), v = held(ok ? cross(t0, h) / det : c / 3)
      return { kind: 'C', p0: a, c1: add(a, mul(t0, u)), c2: sub(b, mul(t1, v)), p1: b }
    })
  }
  return [side(0), side(1)]
}

/** What multiplies the pen at a node. Halfway round a curve, a node that says nothing goes between its two neighbours: a reinforcement is spread, not a lump. */
const timesAt = (s: Stroke, i: number): number => {
  const nd = s.nodes[i], n = s.nodes.length
  if (nd.ws !== undefined || nd.w !== undefined || nd.corner || (!s.closed && (i === 0 || i === n - 1))) return nd.ws ?? 1
  const a = s.segs[(i - 1 + s.segs.length) % s.segs.length], b = s.segs[i % s.segs.length], t = startTangent(s, i % s.segs.length)
  if (a.kind !== 'C' || b.kind !== 'C' || Math.min(Math.abs(t.x), Math.abs(t.y)) < 0.05) return 1
  const [p, q] = [s.nodes[(i - 1 + n) % n], s.nodes[(i + 1) % n]]
  return p.w !== undefined || q.w !== undefined ? 1 : ((p.ws ?? 1) + (q.ws ?? 1)) / 2
}
/** The multiplier the engine draws node i with, for whoever writes a skeleton down as numbers. */
export const timesOf = (s: Stroke, i: number, pen: Pen): number => (isExact(s, pen) ? timesAt(s, i) : s.nodes[i].ws ?? 1)
/** The edges of a stroke as the pen gives them, and how far the curves that draw them stray. */
export const exactEdges = (s: Stroke, pen: Pen) =>
  edgesOf(s.nodes.map(({ p, w, corner }, i) => ({ p, w, m: timesAt(s, i), corner })), s.segs.map((g, i) => (g.kind === 'C' ? [segFrom(s, i), g.c1, g.c2, segTo(s, i)] : null)), !!s.closed, pen, [s.start, s.end].map((c) => ({ angle: c?.kind === 'flat' ? c.angle : undefined, round: c?.kind === 'round' })) as [End, End])
/** Edges drawn by hand, a rounded elbow and the book roman have their own way. */
const isExact = (s: Stroke, pen: Pen) => pen.edge === 'exact' && !s.smooth && s.join !== 'round' && s.nodes.every((n) => !n.edge)

/** A stroke is measured to place its accent or its sides, and then built: its edges are the same both times. Strokes are never changed once drawn. */
const drawn = new WeakMap<Stroke, { pen: Pen; sides: ReturnType<typeof exactEdges>['sides'] }>()
const edgesOnce = (s: Stroke, pen: Pen) => {
  const seen = drawn.get(s), sides = seen?.pen === pen ? seen.sides : exactEdges(s, pen).sides
  if (seen?.pen !== pen) drawn.set(s, { pen, sides })
  return sides.map((side) => [...side]) as typeof sides
}

export const expandStroke = (s: Stroke, pen: Pen): Contour[] => {
  const f = frames(s, pen)
  const n = s.nodes.length
  const segIdx = s.segs.map((_, i) => i)
  // outer side of a round-joined corner: the incoming and outgoing offsets stay apart, linked by an arc around the node
  const rj = (i: number, sd: number) => s.join === 'round' && !!s.nodes[i].corner && (s.closed || (i > 0 && i < s.segs.length)) && sd * cross(f[i].inT, f[i].outT) < 0
  const at = (i: number, sd: number, t: Pt) => add(s.nodes[i].p, mul(leftNormal(t), (f[i].w / 2) * sd))
  const side = (sd: number) => {
    const offs = s.nodes.map((_, i) => nodeOffset(s, f, i, sd))
    return segIdx.flatMap((i) => {
      const j = (i + 1) % n
      const g = offsetSeg(s, f, i, sd, rj(i, sd) ? at(i, sd, f[i].outT) : offs[i], rj(j, sd) ? at(j, sd, f[j].inT) : offs[j])
      return rj(j, sd) ? [g, joinArc(s.nodes[j].p, g.p1, at(j, sd, f[j].outT))] : [g]
    })
  }
  const exact = isExact(s, pen)
  let [left, right] = exact ? edgesOnce(s, pen) : s.smooth ? smoothSides(s, f) : [side(1), side(-1)]

  if (s.closed && s.turn) return s.turn > 0 ? [reverseContour(right), left] : [left, reverseContour(right)]
  if (s.closed) {
    const contours = [left, right].map((c) => ({ c, a: Math.abs(contourArea(c)) }))
    const [outer, inner] = contours[0].a >= contours[1].a ? [contours[0].c, contours[1].c] : [contours[1].c, contours[0].c]
    return [orient(outer, true), orient(inner, false)]
  }

  const lastL = left.length - 1, lastR = right.length - 1
  const pStart = s.nodes[0].p, pEnd = s.nodes[s.segs.length].p
  const tStart = f[0].outT, tEnd = f[s.segs.length].inT
  // apply angled cuts
  if (!exact && s.start?.kind === 'flat' && s.start.angle !== undefined) {
    const a = s.start.angle
    left[0] = shiftStart(left[0], cutPoint(pStart, left[0].p0, tStart, a))
    right[0] = shiftStart(right[0], cutPoint(pStart, right[0].p0, tStart, a))
  }
  if (!exact && s.end?.kind === 'flat' && s.end.angle !== undefined) {
    const a = s.end.angle
    left[lastL] = shiftEnd(left[lastL], cutPoint(pEnd, left[lastL].p1, tEnd, a))
    right[lastR] = shiftEnd(right[lastR], cutPoint(pEnd, right[lastR].p1, tEnd, a))
  }
  const rightRev = reverseContour(right)
  const endCap = capSegs(s.end, pEnd, left[lastL].p1, right[lastR].p1, tEnd)
  const startCap = capSegs(s.start, pStart, right[0].p0, left[0].p0, mul(tStart, -1))
  // on a straight that tapers the cap leaves each edge the way it goes; a curved edge already ends the way the stroke does
  if (exact) for (const [cap, a, b, T] of [[endCap, left[lastL], right[lastR], tEnd], [startCap, reverseContour([right[0]])[0], reverseContour([left[0]])[0], mul(tStart, -1)]] as const) {
    const [first] = cap, last = cap[cap.length - 1]
    if (first.kind !== 'C' || last.kind !== 'C' || a.kind !== 'L' || b.kind !== 'L') continue
    // how much an edge leans from the stroke, so that one of almost no length never turns the cap round
    const n = leftNormal(T), go = (g: Seg) => { const v = sub(g.p1, g.p0); return norm(add(T, mul(n, gentle(dot(v, n) / Math.max(dot(v, T), len(sub(first.p0, last.p1)) / 8))))) }
    first.c1 = add(first.p0, mul(go(a), len(sub(first.c1, first.p0))))
    last.c2 = add(last.p1, mul(go(b), len(sub(last.c2, last.p1))))
  }
  const outline = [...left, ...endCap, ...rightRev, ...startCap]
  return [s.turn ? outline : orient(outline, true)]
}

type Bez = [Pt, Pt, Pt, Pt]
const split = ([p0, c1, c2, p3]: Bez, t: number): [Bez, Bez] => {
  const a = lerpPt(p0, c1, t), b = lerpPt(c1, c2, t), c = lerpPt(c2, p3, t), d = lerpPt(a, b, t), e = lerpPt(b, c, t), m = lerpPt(d, e, t)
  return [[p0, a, d, m], [m, e, c, p3]]
}
/** Parameter at arc length s from the start, and the total length (polyline of 32 samples). */
const arcParam = (q: Bez, s: number) => {
  const pts = Array.from({ length: 33 }, (_, i) => split(q, i / 32)[0][3])
  const cum = pts.reduce<number[]>((acc, p, i) => [...acc, i ? acc[i - 1] + len(sub(p, pts[i - 1])) : 0], [])
  const i = Math.max(1, cum.findIndex((x) => x >= s))
  return { t: Math.min(1, (i - 1 + (s - cum[i - 1]) / Math.max(1e-9, cum[i] - cum[i - 1])) / 32), total: cum[32] }
}
const bezOf = (s: Stroke, i: number): Bez => {
  const g = s.segs[i], a = s.nodes[i].p, b = s.nodes[i + 1].p
  return g.kind === 'C' ? [a, g.c1, g.c2, b] : [a, lerpPt(a, b, 1 / 3), lerpPt(a, b, 2 / 3), b]
}

/** Shorten an open stroke by arc length a at its start and b at its end (each capped at 45% of its segment); topology is kept. */
export const trimStroke = (s: Stroke, a: number, b: number): Stroke => {
  const nodes = s.nodes.map((nd) => ({ ...nd })), segs = s.segs.map((g) => ({ ...g }))
  const out: Stroke = { ...s, nodes, segs }
  const cut = (i: number, d: number, fromEnd: boolean) => {
    if (d <= 0) return
    const q = bezOf(out, i), r: Bez = fromEnd ? [q[3], q[2], q[1], q[0]] : q
    const { t } = arcParam(r, Math.min(d, 0.45 * arcParam(r, 0).total))
    const [, keep] = split(r, t), k: Bez = fromEnd ? [keep[3], keep[2], keep[1], keep[0]] : keep
    nodes[i].p = k[0]
    nodes[i + 1].p = k[3]
    if (segs[i].kind === 'C') segs[i] = { kind: 'C', c1: k[1], c2: k[2] }
  }
  cut(0, a, false)
  cut(segs.length - 1, b, true)
  return out
}
