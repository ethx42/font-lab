import { type Contour, type Pt, type Seg, add, contourArea, lerp, lerpPt, mul, norm, pt, rad, reverseContour, sub } from '../geometry'
import type { Ctx } from '../params'
import type { Stroke } from '../stroke'
import { quarter } from './shapes'

// ---- the serifs of a book roman: ready contours, the same points at every value of the knobs ----

export const cw = (ct: Contour) => (contourArea(ct) > 0 ? reverseContour(ct) : ct)

/** Closed path: `l` a line, `c` a curve, `bend` a curve towards the corner `k` that both its sides point at. */
export const path = (x: number, y: number) => {
  const segs: Seg[] = [], start = pt(x, y)
  let cur = start
  const api = {
    l: (...ps: Pt[]) => { for (const p of ps) segs.push({ kind: 'L', p0: cur, p1: p }), (cur = p); return api },
    c: (c1: Pt, c2: Pt, p: Pt) => { segs.push({ kind: 'C', p0: cur, c1, c2, p1: p }); cur = p; return api },
    bend: (k: Pt, p: Pt, f = 0.58) => api.c(lerpPt(cur, k, f), lerpPt(p, k, f), p),
    close: (): Contour => cw([...segs, { kind: 'L', p0: cur, p1: start }]),
    /** the last segment already came back to the start */
    done: (): Contour => cw([...segs.slice(0, -1), { ...segs[segs.length - 1], p1: start }]),
  }
  return api
}

export type SerifShape = { T: number; tip: number; e: number; B: number; slope: number }
/** T thickness at the stem, tip at the end, e length, B height of the joining curve, slope of the oblique heads. */
export const serifOf = (c: Ctx): SerifShape => {
  const { serifBracket: b, serifTip, serifLength, serifWeight, stress } = c.p, T = Math.max(6, c.H * serifWeight)
  return {
    T,
    tip: T * lerp(0.2, 1, serifTip),
    e: (c.V * 0.22 + c.xh * 0.09) * lerp(0.3, 1.6, serifLength),
    B: 2 + (c.xh * 0.14 + c.V * 0.34) * b,
    slope: Math.tan(rad(Math.min(1, b / 0.4) * (14 + Math.min(30, Math.abs(stress)) * 0.3))),
  }
}

/** What a limb wears at one end: serif lengths to each side (× e; undefined = none), or an oblique head to the left. */
export type Wear = { l?: number; r?: number; flag?: number }
type Quad = { l0: Pt; r0: Pt; l1: Pt; r1: Pt }

/** A straight limb between two edges, from its foot (l0, r0) to its head (l1, r1), with its serifs in one contour. `under`/`over`: extra corners from l0 to r0 and from r1 to l1. */
export const limb = (c: Ctx, q: Quad, foot: Wear = {}, head: Wear = {}, o: { under?: Pt[]; over?: Pt[]; s?: SerifShape } = {}): Contour => {
  const s = o.s ?? serifOf(c), { T, tip, e, B } = s
  const ur = norm(sub(q.r1, q.r0)), ul = norm(sub(q.l1, q.l0))
  const on = (p: Pt, u: Pt, dy: number) => add(p, mul(u, dy / u.y))
  // where a serif leans over its stem there is less room for the curve
  const room = (u: Pt, out: number) => B * Math.max(0.12, 1 - 1.5 * out * u.x)
  const p = path(q.l0.x - (foot.l ?? 0) * e, q.l0.y)
  if (o.under) p.l(...o.under)
  p.l(pt(q.r0.x + (foot.r ?? 0) * e, q.r0.y))
  if (foot.r !== undefined) { const k = on(q.r0, ur, T); p.l(pt(q.r0.x + foot.r * e, q.r0.y + tip)).bend(k, add(k, mul(ur, room(ur, 1)))) }
  if (head.r !== undefined) { const k = on(q.r1, ur, -T); p.l(add(k, mul(ur, -room(ur, -1)))).bend(k, pt(q.r1.x + head.r * e, q.r1.y - tip)).l(pt(q.r1.x + head.r * e, q.r1.y)) }
  else p.l(q.r1)
  if (o.over) p.l(...o.over)
  if (head.flag !== undefined) {
    const f = head.flag * e, w = q.r1.x - q.l1.x, y = q.r1.y, m = s.slope, k = on(pt(q.l1.x, y), ul, -(m * w + T))
    p.l(pt(q.l1.x - f, y - m * (w + f))).l(pt(q.l1.x - f + tip * 0.25 * m, y - m * (w + f) - tip)).bend(k, add(k, mul(ul, -B)))
  } else if (head.l !== undefined) { const k = on(q.l1, ul, -T); p.l(pt(q.l1.x - head.l * e, q.l1.y), pt(q.l1.x - head.l * e, q.l1.y - tip)).bend(k, add(k, mul(ul, -room(ul, 1)))) }
  else p.l(q.l1)
  if (foot.l !== undefined) { const k = on(q.l0, ul, T); p.l(add(k, mul(ul, room(ul, -1)))).bend(k, pt(q.l0.x - foot.l * e, q.l0.y + tip)) }
  return p.close()
}

/** Upright limb around x. */
export const post = (c: Ctx, x: number, y0: number, y1: number, w: number, foot?: Wear, head?: Wear, s?: SerifShape): Contour =>
  limb(c, { l0: pt(x - w / 2, y0), r0: pt(x + w / 2, y0), l1: pt(x - w / 2, y1), r1: pt(x + w / 2, y1) }, foot, head, { s })

/** Top of a stem with an oblique head: its peak passes the line a little, so the head looks as tall as a flat one. */
export const peak = (c: Ctx, y: number, w = c.V) => y + serifOf(c).slope * w * 0.3

/** Serif alone, for a stroke that ends at (x, y) as wide as `w`: a foot (`b`) or a head (`t`). `lean`: how much the stroke moves sideways per unit up. */
export const endSerif = (c: Ctx, x: number, y: number, at: 'b' | 't', wear: Wear = { l: 1, r: 1 }, w = c.V, lean = 0): Contour => {
  const s = serifOf(c), h = (s.T + s.B) * 1.5, d = at === 'b' ? h : -h
  const near = pt(x, y), far = pt(x + lean * d, y + d), [a, b] = at === 'b' ? [near, far] : [far, near], sx = (p: Pt, k: number) => pt(p.x + (k * w) / 2, p.y)
  return limb(c, { l0: sx(a, -1), r0: sx(a, 1), l1: sx(b, -1), r1: sx(b, 1) }, at === 'b' ? wear : {}, at === 't' ? wear : {}, { s })
}

/** Horizontal arm from x0 to its end at x1 with a beak: `y` its outer edge, `dir` 1 hangs from the top line, -1 stands on the base. */
export const arm = (c: Ctx, x0: number, x1: number, y: number, t: number, dir: 1 | -1, h: number, lean = 0): Contour => {
  const s = serifOf(c), sx = Math.sign(x1 - x0), at = (dx: number, dy: number) => pt(x1 + sx * dx, y - dir * dy)
  const root = Math.max(s.T, c.H * 0.9) * 1.15, k = at(-root, t), b = s.B * 0.9 + (h - t) * 0.35 * c.p.serifBracket
  return path(x0, y).l(at(0, 0), at(lean, h), at(lean - s.tip * 0.9, h)).bend(k, pt(k.x - sx * b, k.y)).l(at(sx * (x0 - x1), t)).close()
}
/** Middle arm of E and F: a small serif to both sides. */
export const midArm = (c: Ctx, x0: number, x1: number, y: number, t: number, h: number): Contour => {
  const s = serifOf(c), root = Math.max(s.T, c.H * 0.9), b = s.B * 0.6, kx = x1 - root, tip = s.tip * 0.9
  return path(x0, y + t / 2).l(pt(kx - b, y + t / 2)).bend(pt(kx, y + t / 2), pt(x1 - tip, y + h)).l(pt(x1, y + h), pt(x1, y - h), pt(x1 - tip, y - h)).bend(pt(kx, y - t / 2), pt(kx - b, y - t / 2)).l(pt(x0, y - t / 2)).close()
}

/** Beak that carries on from the open end of a round stroke (C G S s) to a thin blade at x, between yo (outer) and yi (inner). */
export const beakOn = (c: Ctx, s: Stroke, which: 'start' | 'end', x: number, yo: number, yi: number): Contour => {
  const n = s.segs.length, g = which === 'start' ? s.segs[0] : s.segs[n - 1], nd = which === 'start' ? s.nodes[0] : s.nodes[n], z = which === 'start' ? 0 : 1
  if (g.kind !== 'C' || !g.rim || !nd.edge) throw new Error('A beak needs a round stroke with edges')
  const edges = nd.edge.map((e, i) => { const u = mul(norm(g.rim![i][z]), -1); return { u, p: sub(add(nd.p, e), mul(u, 4)) } }), [o, i] = Math.sign(edges[0].p.y - edges[1].p.y) === Math.sign(yo - yi) ? edges : [edges[1], edges[0]]
  const sx = Math.sign(x - nd.p.x) || 1, { tip } = serifOf(c), run = (u: Pt) => Math.max(1, Math.abs(x - sx * tip - nd.p.x)) / Math.max(0.35, Math.abs(u.x)), qo = o.p, qi = i.p
  return path(x, yo).l(pt(x, yi), pt(x - sx * tip, yi)).c(pt(x - sx * tip * 1.3, lerp(yi, qi.y, 0.42)), add(qi, mul(i.u, run(i.u) * 0.75)), qi).l(qo).c(add(qo, mul(o.u, run(o.u) * 0.62)), pt(x - sx * (tip + run(o.u) * 0.28), lerp(yo, qo.y, 0.42)), pt(x - sx * tip * 0.75, yo)).close()
}

export const oval = (cx: number, cy: number, rx: number, ry: number, k = 0.5523): Contour =>
  cw([0, 1, 2, 3].map((i) => { const [p0, c1, c2, p1] = quarter(cx, cy, rx, ry, i, k); return { kind: 'C' as const, p0, c1, c2, p1 } }))
