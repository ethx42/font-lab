import { type Box, type Contour, type Pt, pt, lerp, lerpPt, cubicAt, bounds, mapContour, reverseContour, len, sub, mul, norm, deg, smooth } from '../geometry'
import type { Ctx } from '../params'
import { type Cap, type SkNode, type Stroke, expandStroke, penThickness } from '../stroke'
import type { Drawn } from './types'
import { sk, onEllipse, fitted, thinned } from '../skeleton'

export type Cub = [Pt, Pt, Pt, Pt]
type NodeOpts = Omit<SkNode, 'p'>

/** Quadrant q of a (super)ellipse: 0 right→top, 1 top→left, 2 left→bottom, 3 bottom→right. */
export const quarter = (cx: number, cy: number, rx: number, ry: number, q: number, k: number): Cub => {
  const P = [pt(cx + rx, cy), pt(cx, cy + ry), pt(cx - rx, cy), pt(cx, cy - ry)]
  const a = P[q % 4], b = P[(q + 1) % 4]
  const startsVertical = q % 2 === 0
  const dx = b.x - a.x, dy = b.y - a.y
  return startsVertical
    ? [a, pt(a.x, a.y + dy * k), pt(b.x - dx * k, b.y), b]
    : [a, pt(a.x + dx * k, a.y), pt(b.x, b.y - dy * k), b]
}

export const splitCub = (c: Cub, t: number): [Cub, Cub] => {
  const [p0, p1, p2, p3] = c
  const a = lerpPt(p0, p1, t), b = lerpPt(p1, p2, t), d = lerpPt(p2, p3, t)
  const e = lerpPt(a, b, t), f = lerpPt(b, d, t)
  const m = lerpPt(e, f, t)
  return [[p0, a, e, m], [m, f, d, p3]]
}

export const subCub = (c: Cub, t0: number, t1: number): Cub => {
  if (t0 <= 0 && t1 >= 1) return c
  const right = t0 > 0 ? splitCub(c, t0)[1] : c
  return t1 >= 1 ? right : splitCub(right, (t1 - t0) / (1 - t0))[0]
}

/** Bisection: parameter where `f(point)` reaches `target` (f monotonic along t). */
export const solveT = (c: Cub, f: (p: Pt) => number, target: number) => {
  let lo = 0, hi = 1
  const inc = f(cubicAt(...c, 1)) > f(cubicAt(...c, 0))
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2
    const v = f(cubicAt(...c, mid))
    if (v < target === inc) lo = mid
    else hi = mid
  }
  return (lo + hi) / 2
}

/** Halve each cubic so thickness can modulate at mid-arc. */
export const halves = (cs: Cub[]): Cub[] => cs.flatMap((c) => splitCub(c, 0.5))

export const strokeFromCubics = (
  cs: Cub[],
  opts: { closed?: boolean; start?: Cap; end?: Cap; node?: (i: number, p: Pt) => NodeOpts } = {},
): Stroke => {
  const nodeAt = (i: number, p: Pt): SkNode => ({ p, ...(opts.node?.(i, p) ?? {}) })
  const nodes: SkNode[] = [nodeAt(0, cs[0][0])]
  cs.forEach((c, i) => {
    if (!(opts.closed && i === cs.length - 1)) nodes.push(nodeAt(i + 1, c[3]))
  })
  return { nodes, segs: cs.map((c) => ({ kind: 'C', c1: c[1], c2: c[2] })), closed: opts.closed, start: opts.start, end: opts.end }
}

export const line = (x0: number, y0: number, x1: number, y1: number, start?: Cap, end?: Cap, w?: number): Stroke => ({
  nodes: [{ p: pt(x0, y0), w }, { p: pt(x1, y1), w }],
  segs: [{ kind: 'L' }],
  start,
  end,
})

/** Straight cubic (keeps a uniform segment type inside curved strokes). */
export const lineCub = (a: Pt, b: Pt): Cub => [a, lerpPt(a, b, 1 / 3), lerpPt(a, b, 2 / 3), b]

/** What is left of the pen where it crosses the narrow end of an arc it does not fit in (1 when it fits). */
export const giving = (c: Ctx, ...arcs: [number, number][]) => { const r = c.kScale; return typeof r === 'number' ? 1 : Math.min(...arcs.map(([rx, ry]) => thinned(r, rx, ry))) }

/** Closed elliptical bowl with skeleton radii, sides compensated for roundness. */
export const bowl = (c: Ctx, cx: number, cy: number, rx: number, ry: number): Stroke => {
  const fit = typeof c.kScale === 'number' ? undefined : c.kScale
  // a pen too wide for its counter gives way inside, at the narrow ends of the oval; the outside stays where it is
  const less = fit ? 1 - thinned(fit, rx, ry) : 0, tall = smooth(0.5 + ry / rx - 1), ends = 1 - less * tall, sides = 1 - less * (1 - tall)
  const a = rx + ((1 - sides) * c.Vr) / 2, b = ry + ((1 - ends) * c.Ht) / 2, k = fit ? fitted(fit, a, b) : c.k
  return strokeFromCubics(halves([0, 1, 2, 3].map((q) => quarter(cx, cy, a, b, q, k))), {
    closed: true,
    node: (i) => (i % 4 === 0 ? { ws: c.p.roundComp * sides } : less && i % 4 === 2 ? { ws: ends } : {}),
  })
}

/** Skeleton radii for a bowl whose ink spans width W and vertical [yb, yt]. */
export const bowlFit = (c: Ctx, x0: number, W: number, yb: number, yt: number) => ({
  cx: x0 + W / 2,
  cy: (yb + yt) / 2,
  rx: W / 2 - c.Vr / 2,
  ry: (yt - yb) / 2 - c.Ht / 2,
})

export const nWidth = (c: Ctx) => c.w(c.xh * 0.6 + c.V * 1.45)
export const oWidth = (c: Ctx) => c.w(c.xh * 0.7 + c.V * 1.25)
export const HWidth = (c: Ctx) => c.w(c.ch * 0.6 + c.V * 1.4)
export const OWidth = (c: Ctx) => c.w(c.ch * 0.82 + c.V * 1.25)

// ---- transforms ----

const mapCap = (cap: Cap | undefined, f: (a: number) => number): Cap | undefined =>
  cap?.kind === 'flat' && cap.angle !== undefined ? { kind: 'flat', angle: f(cap.angle) } : cap

export const mapStroke = (s: Stroke, f: (p: Pt) => Pt): Stroke => {
  // the edges a stroke carries are vectors: they turn with it, and swap sides when it is mirrored
  const o = f(pt(0, 0)), v = (q: Pt) => sub(f(q), o), x = v(pt(1, 0)), y = v(pt(0, 1)), flip = x.x * y.y - x.y * y.x < 0, two = <T,>([l, r]: [T, T]): [T, T] => (flip ? [r, l] : [l, r])
  return {
    ...s,
    nodes: s.nodes.map((n) => ({ ...n, p: f(n.p), ...(n.edge && { edge: two([v(n.edge[0]), v(n.edge[1])]) }) })),
    segs: s.segs.map((g) => (g.kind === 'L' ? g : { kind: 'C', c1: f(g.c1), c2: f(g.c2), ...(g.rim && { rim: two([[v(g.rim[0][0]), v(g.rim[0][1])], [v(g.rim[1][0]), v(g.rim[1][1])]]) }) })),
  }
}
export const move = (s: Stroke, dx: number, dy: number) => mapStroke(s, (p) => pt(p.x + dx, p.y + dy))
/** Mirror around the vertical line x = ax (flat cut angles are mirrored too). */
export const mirror = (s: Stroke, ax: number): Stroke => ({
  ...mapStroke(s, (p) => pt(2 * ax - p.x, p.y)),
  start: mapCap(s.start, (a) => -a),
  end: mapCap(s.end, (a) => -a),
})
export const rot180 = (s: Stroke, cx: number, cy: number) => mapStroke(s, (p) => pt(2 * cx - p.x, 2 * cy - p.y))
export const moveContour = (ct: Contour, dx: number, dy: number) => mapContour(ct, (p) => pt(p.x + dx, p.y + dy))
export const rotContour = (ct: Contour, cx: number, cy: number) => mapContour(ct, (p) => pt(2 * cx - p.x, 2 * cy - p.y))

/** Translate a whole drawing. */
export const moveDrawn = (d: Drawn, dx: number, dy: number): Drawn => ({
  ...d,
  strokes: d.strokes.map((s) => move(s, dx, dy)),
  contours: d.contours?.map((ct) => moveContour(ct, dx, dy)),
  anchorX: d.anchorX === undefined ? undefined : d.anchorX + dx,
})

// ---- directions & caps ----

const dirOf = (a: Pt, b: Pt, fb: Pt) => (len(sub(b, a)) > 1e-6 ? sub(b, a) : sub(fb, a))
/** Direction travelled when leaving the stroke at its start (pointing outward). */
export const startOut = (s: Stroke): Pt => {
  const g = s.segs[0], a = s.nodes[0].p, b = s.nodes[1 % s.nodes.length].p
  return mul(g.kind === 'C' ? dirOf(a, g.c1, len(sub(g.c2, a)) > 1e-6 ? g.c2 : b) : sub(b, a), -1)
}
export const endOut = (s: Stroke): Pt => {
  const n = s.segs.length, g = s.segs[n - 1], b = s.nodes[n].p, a = s.nodes[n - 1].p
  return mul(g.kind === 'C' ? dirOf(b, g.c2, len(sub(g.c1, b)) > 1e-6 ? g.c1 : a) : sub(a, b), -1)
}

/** Terminal cut: interpolates from perpendicular to the nearest axis (horizontal for vertical travel, vertical for horizontal). */
export const tc = (c: Ctx, d: Pt): Cap => {
  if (c.p.terminal === 'round') return { kind: 'round' }
  let a = deg(Math.atan2(d.y, d.x)) + 90
  while (a > 90) a -= 180
  while (a <= -90) a += 180
  const steep = Math.abs(d.y) / Math.max(1e-9, Math.abs(d.x)), side = a >= 0 ? 90 : -90
  // level or upright, whichever is closer to square; an exact edge goes from one to the other little by little, so that no knob makes the end flip
  const target = c.pen.edge === 'exact' ? side * (1 - smooth((steep - 0.25) / 0.3)) : steep >= 0.4 ? 0 : side
  const k = lerp(a, target, c.p.terminalCut)
  // keep the cut at least 50° off the travel direction (no long slivers)
  const t = deg(Math.atan2(d.y, d.x))
  let rel = k - t
  while (rel > 90) rel -= 180
  while (rel <= -90) rel += 180
  return { kind: 'flat', angle: Math.abs(rel) >= 50 ? k : t + (rel >= 0 ? 50 : -50) }
}
/** Apply terminal caps to the open ends of a stroke. */
export const terms = (c: Ctx, s: Stroke, which: 'start' | 'end' | 'both' = 'both'): Stroke => ({
  ...s,
  start: which === 'end' ? s.start : tc(c, startOut(s)),
  end: which === 'start' ? s.end : tc(c, endOut(s)),
})
/** Cap for a stroke end that should stay flat in flat styles but round in round styles (punctuation, marks). */
export const soft = (c: Ctx, angle?: number): Cap => (c.p.terminal === 'round' ? { kind: 'round' } : { kind: 'flat', angle })

// ---- primitives ----

export const stem = (c: Ctx, x: number, y0: number, y1: number, ws = 1) => line(x, y0, x, y1, c.flat(0), c.flat(0), c.V * ws)
/** Horizontal bar with its top edge (or bottom edge when `fromBottom`) at y. */
export const hbar = (c: Ctx, x0: number, x1: number, y: number, t: number, start: Cap = c.flat(), end: Cap = c.flat()) =>
  line(x0, y, x1, y, start, end, t)

/** Thickness of a straight diagonal: pen-based, optically lightened; '/' strokes take the contrast. */
export const diagW = (c: Ctx, dx: number, dy: number, ws = 1) => {
  const base = penThickness(c.pen, norm(pt(dx, dy))) * 0.93
  // the rising diagonal is the thin one; through the vertical one turns into the other little by little
  const rising = c.pen.edge === 'exact' ? smooth(0.5 + (dx * Math.sign(dy)) / Math.max(1e-6, Math.abs(dy)) / 0.2) : dx * dy > 0 ? 1 : 0
  return lerp(base, c.H, 0.45 * rising) * ws
}
/** Heavy diagonal (z, Z, 7, N): stays near stem weight regardless of direction. */
export const heavyW = (c: Ctx, dx: number, dy: number, ws = 1) =>
  Math.max(penThickness(c.pen, norm(pt(dx, dy))), lerp(c.H, c.V, 0.8)) * 0.93 * ws

export const diag = (c: Ctx, x0: number, y0: number, x1: number, y1: number, ws = 1, start: Cap = c.flat(0), end: Cap = c.flat(0)) =>
  line(x0, y0, x1, y1, start, end, diagW(c, x1 - x0, y1 - y0, ws))

/** Half the horizontal extent of a diagonal of thickness w spanning (dx, dy). */
export const halfRun = (w: number, dx: number, dy: number) => (w / 2) * Math.hypot(dx, dy) / Math.max(1e-6, Math.abs(dy))

/** Diagonal from (xa, ya) to (xb, yb); ea/eb say what each x is: -1 the left edge, 0 the skeleton, 1 the right edge (solved for its own thickness). */
export const diagFit = (c: Ctx, xa: number, ya: number, xb: number, yb: number, ea: number, eb: number, heavy = false, ws = 1) => {
  const wf = heavy ? heavyW : diagW
  let hw = c.V / 2
  const next = (h: number) => halfRun(wf(c, xb - eb * h - (xa - ea * h), yb - ya, ws), xb - eb * h - (xa - ea * h), yb - ya)
  if (c.pen.edge === 'exact') {
    // in a narrow letter each guess overshoots the last one: going half the way it settles
    for (let i = 0; i < 24; i++) hw = (hw + next(hw)) / 2
  } else for (let i = 0; i < 5; i++) hw = next(hw)
  const x0 = xa - ea * hw, x1 = xb - eb * hw
  const w = wf(c, x1 - x0, yb - ya, ws)
  return { stroke: line(x0, ya, x1, yb, c.flat(0), c.flat(0), w), x0, x1, w, hw }
}
/** Diagonal whose top/bottom outer corners land on given x. side 1: top x is the right edge (stroke goes down-left); -1: the left edge. */
export const diagSpan = (c: Ctx, xTopEdge: number, yTop: number, xBotEdge: number, yBot: number, side: 1 | -1, heavy = false, ws = 1) =>
  diagFit(c, xTopEdge, yTop, xBotEdge, yBot, side, -side, heavy, ws)

/** D-shaped lobe from the stem (x0) along yt, around the right extreme xr, back along yb (mirror for left lobes). */
export const dLobe = (c: Ctx, x0: number, xr: number, yb: number, yt: number, o: { rx?: number; tt?: number; tb?: number } = {}): Stroke => {
  const cy = (yt + yb) / 2, ry = (yt - yb) / 2
  const rx = Math.max(Math.min(o.rx ?? ry, xr - x0 - c.V * 0.35), c.V * 0.3)
  const xa = xr - rx, kS = c.kScale
  return sk(x0, yt, { w: o.tt })
    .line(xa, yt, { w: o.tt })
    .arc(xa, cy, rx, ry, 90, 45, kS)
    .arc(xa, cy, rx, ry, 45, 0, kS, { ws: c.p.roundComp })
    .arc(xa, cy, rx, ry, 0, -45, kS)
    .arc(xa, cy, rx, ry, -45, -90, kS, { w: o.tb })
    .line(x0, yb, { w: o.tb })
    .done(c.flat(), c.flat())
}

/** Filled dot (superellipse; round style = circle), clockwise. */
export const dotSize = (c: Ctx) => c.V * 1.08 + c.xh * 0.016
export const dot = (c: Ctx, cx: number, cy: number, d = dotSize(c)): Contour => {
  const k = c.p.terminal === 'round' ? 0.5523 : lerp(0.6, 0.86, c.p.squareness)
  const cs = [0, 1, 2, 3].map((q) => quarter(cx, cy, d / 2, d / 2, q, k))
  return reverseContour(cs.map(([p0, c1, c2, p1]) => ({ kind: 'C' as const, p0, c1, c2, p1 })))
}

/** Closed ring with explicit thickness (marks, degree, percent). */
export const ring = (c: Ctx, cx: number, cy: number, rx: number, ry: number, t0: number, tH0 = t0) => {
  const t = Math.min(t0, rx * 0.62), tH = Math.min(tH0, ry * 0.62)
  return strokeFromCubics(halves([0, 1, 2, 3].map((q) => quarter(cx, cy, rx - t / 2, ry - tH / 2, q, c.k))), {
    closed: true,
    node: (i) => ({ w: i % 2 === 0 ? (i % 4 === 0 ? t : tH) : lerp(t, tH, 0.5) }),
  })
}

// ---- slab serifs ----

export const serifT = (c: Ctx) => Math.max(c.H * c.p.serifWeight, c.V * 0.28)
export const serifE = (c: Ctx) => (c.V * 0.42 + c.xh * 0.06) * lerp(0.3, 1.6, c.p.serifLength)
/** Slab serif at a stem end (x = stem center). `at` b = foot (y = baseline side), t = top. */
export const slab = (c: Ctx, x: number, y: number, at: 'b' | 't', side: 'both' | 'l' | 'r' = 'both', sw = c.V, ext = 1): Stroke[] => {
  if (c.p.serif !== 'slab') return []
  const t = serifT(c), e = serifE(c) * ext, yc = at === 'b' ? y + t / 2 : y - t / 2
  return [line(side === 'r' ? x : x - sw / 2 - e, yc, side === 'l' ? x : x + sw / 2 + e, yc, c.flat(), c.flat(), t)]
}
/** Vertical serif (beak) at the end of a horizontal arm; x = outer end, y = arm's outer edge, dir = +1 hangs down, -1 rises. */
export const beak = (c: Ctx, x: number, y: number, dir: 1 | -1, armT: number): Stroke[] => {
  if (c.p.serif !== 'slab') return []
  const t = serifT(c), h = armT + serifE(c) * 0.9
  return [line(x - t / 2, y, x - t / 2, y - dir * h, c.flat(0), c.flat(0), t)]
}

export const inkBox = (c: Ctx, d: Drawn): Box =>
  bounds([...d.strokes.flatMap((s) => expandStroke(s, c.pen)), ...(d.contours ?? [])]) ?? { xMin: 0, xMax: 0, yMin: 0, yMax: 0 }

// ---- curved archetypes ----

/** Bowl attached to a stem at x0 (center), reaching x1 (skeleton extreme), with thin joins at jt/jb. Works mirrored (x1 < x0). */
export const lobe = (c: Ctx, x0: number, x1: number, yb: number, yt: number, jt: number, jb: number): Stroke => {
  const top = yt - c.Ht / 2, bot = yb + c.Ht / 2, cy = (top + bot) / 2
  const xs = lerp(x0, x1, 0.52), k = c.k
  const cubs: Cub[] = [
    [pt(x0, jt), pt(x0 + (xs - x0) * 0.1, jt + (top - jt) * 0.62), pt(xs - (xs - x0) * k * 0.95, top), pt(xs, top)],
    ...halves([
      [pt(xs, top), pt(xs + (x1 - xs) * k, top), pt(x1, cy + (top - cy) * k), pt(x1, cy)],
      [pt(x1, cy), pt(x1, cy - (cy - bot) * k), pt(xs + (x1 - xs) * k, bot), pt(xs, bot)],
    ]),
    [pt(xs, bot), pt(xs - (xs - x0) * k * 0.95, bot), pt(x0 + (xs - x0) * 0.1, jb - (jb - bot) * 0.62), pt(x0, jb)],
  ]
  const thin = { w: c.H * c.p.joinThin }
  return strokeFromCubics(cubs, { start: c.flat(), end: c.flat(), node: (i) => (i === 0 || i === 6 ? thin : i === 3 ? { ws: c.p.roundComp } : {}) })
}

/** Open round (c, C, e-less bowl): from the upper terminal (param tTop on the right→top quadrant) around to tBot on bottom→right. */
export const openBowl = (c: Ctx, x0: number, W: number, yb: number, yt: number, tTop: number, tBot: number): Stroke => {
  const b = bowlFit(c, x0, W, yb, yt)
  const q = (i: number) => quarter(b.cx, b.cy, b.rx, b.ry, i, c.k)
  const cubs = [...halves([subCub(q(0), tTop, 1)]), ...halves([q(1), q(2)]), ...halves([subCub(q(3), 0, tBot)])]
  return terms(c, strokeFromCubics(cubs, { node: (i) => (i === 4 ? { ws: c.p.roundComp } : {}) }))
}

/** S spine: upper terminal at angle th1 (deg, upper ellipse), lower terminal at th2 (deg, lower ellipse). */
export const sCurve = (c: Ctx, x0: number, W: number, yb: number, yt: number, th1: number, th2: number, o: { inset?: number; spine?: number } = {}): Stroke => {
  const tM0 = norm(pt(W, -(yt - yb) * 0.5))
  const spine0 = lerp(penThickness(c.pen, tM0), c.V, 0.7) * (o.spine ?? 0.97)
  // three stacked horizontals must leave room for two counters
  const f = Math.min(1, ((yt - yb) * 0.63) / (2 * c.Ht + spine0))
  const th = c.Ht * f, spine = spine0 * f
  const top = yt - th / 2, bot = yb + th / 2, h = top - bot
  const ym = bot + h * 0.515
  const xu0 = x0 + c.Vr / 2 + W * 0.03, xu1 = x0 + W - c.Vr / 2 - W * (o.inset ?? 0.06)
  const xl0 = x0 + c.Vr / 2, xl1 = x0 + W - c.Vr / 2
  const cxU = (xu0 + xu1) / 2, rxU = (xu1 - xu0) / 2, cyU = (top + ym) / 2, ryU = (top - ym) / 2
  const cxL = (xl0 + xl1) / 2, rxL = (xl1 - xl0) / 2, cyL = (ym + bot) / 2, ryL = (ym - bot) / 2
  const M = pt((xu0 + xl1) / 2, ym)
  const tM = norm(pt(xl1 - xu0, (cyL - cyU) * 0.92))
  const hM = (M.x - xu0) * 0.55
  const p1 = onEllipse(cxU, cyU, rxU, ryU, th1)
  const kS = c.kScale, rc = { ws: c.p.roundComp }
  if (c.pen.edge === 'exact') {
    // the spine runs straight through its middle: each half has its first handle on the line of the spine, so it bends nothing there,
    // (a long way out of the round, less when a thin pen would show the turn as a knuckle)
    // and its second one as long as it takes to bend, where it meets the round, as much as the round does
    const reach = c.k * lerp(0.82, 1.1, smooth((c.Ht / c.Vr - 0.2) / 0.3)), a = pt(xu0, cyU - ryU * reach), b = pt(xl1, cyL + ryL * reach), mid = lerpPt(a, b, 0.5)
    const hold = (rx: number) => 1 - ((1 - c.k) * reach * reach * rx) / (c.k * c.k * Math.abs(mid.x - xu0))
    return terms(
      c,
      sk(p1.x, p1.y, { ws: lerp(f, 1, 0.5) })
        .arc(cxU, cyU, rxU, ryU, th1, 90, kS, { w: th })
        .arc(cxU, cyU, rxU, ryU, 90, 180, kS, rc)
        .curve(a, lerpPt(mid, a, hold(rxU)), mid.x, mid.y, { w: spine })
        .curve(lerpPt(mid, b, hold(rxL)), b, xl1, cyL, rc)
        .arc(cxL, cyL, rxL, ryL, 0, -90, kS, { w: th })
        .arc(cxL, cyL, rxL, ryL, 270, th2, kS, { ws: lerp(f, 1, 0.5) })
        .done(),
    )
  }
  return terms(
    c,
    sk(p1.x, p1.y, { ws: lerp(f, 1, 0.5) })
      .arc(cxU, cyU, rxU, ryU, th1, 90, kS, { w: th })
      .arc(cxU, cyU, rxU, ryU, 90, 180, kS, rc)
      .curve(pt(xu0, cyU - ryU * c.k), pt(M.x - tM.x * hM, M.y - tM.y * hM), M.x, M.y, { w: spine })
      .curve(pt(M.x + tM.x * hM, M.y + tM.y * hM), pt(xl1, cyL + ryL * c.k), xl1, cyL, rc)
      .arc(cxL, cyL, rxL, ryL, 0, -90, kS, { w: th })
      .arc(cxL, cyL, rxL, ryL, 270, th2, kS, { ws: lerp(f, 1, 0.5) })
      .done(),
  )
}

/** Stem going from (x, y0) to a hook that turns toward `dir` (+1 right, -1 left) at the end (bottom when yEnd < y0, top otherwise). */
export const hookStem = (c: Ctx, x: number, y0: number, yEdge: number, dir: 1 | -1, rx: number, ry: number, phi: number, o: { tail?: number; tailY?: number } = {}): Stroke => {
  const up = yEdge > y0
  const rx2 = rx * (o.tail ?? 1.05), ry2 = ry * (o.tailY ?? 1)
  const ws = giving(c, [rx, ry], [rx2, ry2]), yy = up ? yEdge - (c.Ht * ws) / 2 : yEdge + (c.Ht * ws) / 2
  const cy = up ? yy - ry : yy + ry
  const kS = c.kScale
  const cy2 = up ? yy - ry2 : yy + ry2
  // angles: start side of the first ellipse, then the extreme (top/bottom), then partial toward the terminal
  const a0 = dir > 0 ? 180 : up ? 0 : 360
  const aE = up ? 90 : 270
  const sweep = (up ? 1 : -1) * (dir > 0 ? -1 : 1)
  const s1 = sk(x, y0).line(x, cy).arc(x + dir * rx, cy, rx, ry, a0, aE, kS, ws < 1 ? { ws } : {})
  const end = aE + sweep * phi
  return terms(c, s1.arc(x + dir * rx, cy2, rx2, ry2, aE, end, kS).done(c.flat(0)), 'end')
}
