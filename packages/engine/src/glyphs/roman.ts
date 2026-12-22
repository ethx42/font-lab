import { type Contour, type Pt, add, clamp, intersect, lerp, lerpPt, mapContour, mul, norm, pt, rad, sub } from '../geometry'
import type { Ctx } from '../params'
import { onEllipse, sk } from '../skeleton'
import type { SkNode, Stroke } from '../stroke'
import type { Drawn } from './types'
import { arm, beakOn, cw, endSerif, limb, midArm, oval, path, peak, post, serifOf, type Wear } from './serif'
import { dotSize, inkBox, line, rot180 } from './shapes'

/**
 * The book roman (`serif: 'bracket'`): its own drawing of every letter. Stems and their serifs are one contour (serif.ts),
 * curves are pen strokes. Nothing here depends on a numeric knob to decide how many points there are.
 */

// ---- pen ----------------------------------------------------------------------------------

/** Thickness by direction, with curves as heavy as the stems whatever the stress. */
const nib = (c: Ctx, f = 1) => {
  const st = rad(c.p.stress), H = c.H * lerp(1, f, 0.5), top = (c.V * c.p.roundComp * f - H) / Math.cos(st) ** 2
  return (d: Pt) => H + top * Math.sin(Math.atan2(d.y, d.x) + st) ** 2
}
/** Writes the pen's thickness on every node that has none of its own. */
const inked = (c: Ctx, s: Stroke, f = 1): Stroke => {
  const t = nib(c, f), n = s.segs.length
  const dir = (i: number): Pt => {
    const out = i < n ? s.segs[i] : undefined, g = out ?? s.segs[i - 1], p = s.nodes[i].p, a = s.nodes[(i + 1) % s.nodes.length].p, b = s.nodes[(i - 1 + s.nodes.length) % s.nodes.length].p
    return out ? sub(g.kind === 'C' ? g.c1 : a, p) : sub(p, g.kind === 'C' ? g.c2 : b)
  }
  return { ...s, nodes: s.nodes.map((nd, i): SkNode => (nd.w !== undefined ? nd : { ...nd, w: t(dir(i)) })) }
}

type Oval = { cx: number; cy: number; rx: number; ry: number }
/** The oval that fills the box: the outer edge of a round letter. */
const box = (x0: number, x1: number, yb: number, yt: number): Oval => ({ cx: (x0 + x1) / 2, cy: (yb + yt) / 2, rx: (x1 - x0) / 2, ry: (yt - yb) / 2 })
const deg = (a: number) => (a * 180) / Math.PI
const ease = (x: number) => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t) }
type Pen2 = { V?: number; H?: number; lean?: number; w0?: number; w1?: number }
/**
 * Round stroke between two ovals: the outer one fills the box, the inner one leaves V at the sides and H at top and bottom, tilted by the stress.
 * `w0`, `w1`: thickness it tapers to at its ends.
 */
const arcs = (c: Ctx, o: Oval, stops: number[], { V = side(c), H = c.H, lean = 1, w0, w1 }: Pen2 = {}, closed = false): Stroke => {
  const fat = (c.k - 0.5523) * 0.53, a = Math.max(o.rx - V, o.rx * 0.14), b = Math.max(o.ry - H, o.ry * 0.14), tilt = clamp((c.p.stress / 30) * 1.2 * lean * ((V - H) / a), -0.33, 0.33), first = stops[0], last = stops[stops.length - 1]
  const outer = (t: number) => { const r = rad(t), f = 1 + fat * Math.sin(2 * r) ** 2; return pt(o.cx + o.rx * f * Math.cos(r), o.cy + o.ry * f * Math.sin(r)) }
  const hole = (t: number) => { const r = rad(t), f = 1 + fat * Math.sin(2 * r) ** 2; return pt(o.cx + a * f * Math.cos(r - tilt), o.cy + b * f * Math.sin(r)) }
  const across2 = (t: number, q: Pt) => { const u = norm(sub(outer(t + 0.5), outer(t - 0.5))), e = sub(outer(t), q); return Math.max(1, Math.abs(u.x * e.y - u.y * e.x)) }, wide = (t: number) => across2(t, hole(t)), k0 = w0 === undefined ? 1 : w0 / wide(first), k1 = w1 === undefined ? 1 : w1 / wide(last)
  const inner2 = (t: number) => lerpPt(outer(t), hole(t), 1 + (k0 - 1) * ease(1 - Math.abs(t - first) / 65) + (k1 - 1) * ease(1 - Math.abs(t - last) / 65))
  const mid = (t: number) => lerpPt(outer(t), inner2(t), 0.5), vel = (f: (t: number) => Pt, t: number) => sub(f(t + 0.5), f(t - 0.5)), onLeft = stops[1] < stops[0]
  const edges = onLeft ? [outer, inner2] : [inner2, outer]
  return {
    nodes: (closed ? stops.slice(0, -1) : stops).map((t) => ({ p: mid(t), w: across2(t, inner2(t)), edge: [sub(edges[0](t), mid(t)), sub(edges[1](t), mid(t))] })),
    segs: stops.slice(1).map((t1, i) => {
      const t0 = stops[i], k = ((t1 - t0) / 3) * 1.013, hs = (f: (t: number) => Pt): [Pt, Pt] => [mul(vel(f, t0), k), mul(vel(f, t1), -k)], [h0, h1] = hs(mid)
      return { kind: 'C', c1: add(mid(t0), h0), c2: add(mid(t1), h1), rim: [hs(edges[0]), hs(edges[1])] }
    }),
    closed, start: c.flat(), end: c.flat(),
  }
}
const side = (c: Ctx, f = 1) => c.V * c.p.roundComp * f
const ring = (c: Ctx, o: Oval, pen: Pen2 = {}): Stroke => arcs(c, o, [0, 45, 90, 135, 180, 225, 270, 315, 360], pen, true)
/** Hook that leaves a stem of thickness V (at angle `from`) and ends as thick as `t`: f j J. */
const crook = (c: Ctx, o: Oval, from: number, end: number, V: number, H: number, t: number): Stroke => {
  const sg = Math.sign(end - from)
  return arcs(c, o, [from, from + sg * 45, from + sg * 90, end], { V, H, lean: 0, w1: t })
}
/** A straight stem before a round: the stem runs to the first node of the round. */
const from = (x: number, y: number, w: number, s: Stroke, cap: Stroke['start']): Stroke => ({ ...s, nodes: [{ p: pt(x, y), w }, ...s.nodes], segs: [{ kind: 'L' }, ...s.segs], start: cap })
const apt = (c: Ctx, shut: number, open: number) => lerp(shut, open, c.p.aperture)

// ---- terminals ----------------------------------------------------------------------------

/** Thickness of a stroke where its drop hangs: a pen cut keeps it broad, a ball hangs from a hairline. */
const neck = (c: Ctx) => lerp(c.V * 0.66, c.H, Math.min(1, c.p.ball * 1.3))
/** Drop at one end of a stroke, tangent to its outer edge and hanging towards `to`. */
const drop = (c: Ctx, s: Stroke, which: 'start' | 'end', to: Pt, f = 1): Contour => {
  const n = s.segs.length, g = which === 'start' ? s.segs[0] : s.segs[n - 1], nd = which === 'start' ? s.nodes[0] : s.nodes[n], t = nd.w!
  const u = norm(g.kind === 'C' ? sub(nd.p, which === 'start' ? g.c1 : g.c2) : to), k = Math.sign(-u.y * to.x + u.x * to.y) || 1, D = lerp(t, Math.max(c.V * 1.18, c.H * 1.5, t) * f, c.p.ball), d = ((D - t) / 2) * k
  return oval(nd.p.x - u.y * d, nd.p.y + u.x * d, D / 2, D / 2)
}

// ---- space --------------------------------------------------------------------------------

/** White beside a stem, measured from the stem and not from its serifs. */
const S = (c: Ctx) => (c.xh * 0.135 + c.V * 0.14) * c.p.spacing
const SC = (c: Ctx) => (c.ch * 0.115 + c.V * 0.16) * c.p.spacing
type Edge = [x: number, white: number]
/** Sidebearings from the optical edges of the letter. */
const set = (c: Ctx, d: { s?: Stroke[]; k?: Contour[] }, l: Edge, r: Edge, anchorX?: number): Drawn => {
  const out: Drawn = { strokes: (d.s ?? []).map((s) => ({ ...s, smooth: true })), contours: d.k ?? [], left: 'stem', right: 'stem', anchorX }, b = inkBox(c, out)
  return { ...out, lsb: Math.round(l[1] - (l[0] - b.xMin)), rsb: Math.round(r[1] - (b.xMax - r[0])) }
}
const round = 0.5, open = 0.42

// ---- parts --------------------------------------------------------------------------------

/** How much of a serif fits inside a counter of width `gap`. */
const inner = (c: Ctx, gap: number) => Math.min(1, (gap * 0.37) / serifOf(c).e)
const tall = (c: Ctx, x: number, y0: number, top: number, foot?: Wear, w = c.V) => post(c, x, y0, peak(c, top, w), w, foot, { flag: 0.92 })
const nGap = (c: Ctx) => c.w(c.xh * 0.545 + c.V * 0.48)

/** Shoulder: a hairline out of the stem at x0 that swells into the right stem. */
const shoulder = (c: Ctx, x0: number, x1: number, bottom = 0, top = c.xh + c.os, V = c.V): Stroke => {
  const xs = lerp(x0 + V * 0.5, x1, 0.46), jy = top - c.xh * 0.33, ry = c.xh * 0.44, rx = x1 + V / 2 - xs, arch = arcs(c, { cx: xs, cy: top - ry, rx, ry }, [90, 45, 0], { V, lean: 0 }), a = arch.nodes[0].p, r = x0 + V * 0.18
  return {
    ...arch, end: c.flat(0), start: c.flat(),
    nodes: [{ p: pt(r, jy), w: c.H * c.p.joinThin }, ...arch.nodes, { p: pt(x1, bottom), w: V }],
    segs: [{ kind: 'C', c1: pt(r + V * 0.27, jy + (a.y - jy) * 0.52), c2: pt(a.x - (a.x - r) * 0.42, a.y) }, ...arch.segs, { kind: 'L' }],
  }
}
/** Bowl of b d p q against the stem at x0, reaching the ink edge x1. */
const belly = (c: Ctx, x0: number, x1: number): Stroke => {
  const sg = Math.sign(x1 - x0), o = box(Math.min(x1, x0 - sg * c.V * 0.12), Math.max(x1, x0 - sg * c.V * 0.12), -c.os, c.xh + c.os), a = deg(Math.acos(clamp((Math.abs(x0 - o.cx) / o.rx), 0, 0.97))), w = c.H * c.p.joinThin
  return arcs(c, o, sg > 0 ? [180 - a, 90, 45, 0, -45, -90, a - 180] : [a, 90, 135, 180, 225, 270, 360 - a], { w0: w, w1: w })
}
/** Where the outer edge of that bowl crosses x, on its upper half. */
const bellyAt = (c: Ctx, x0: number, x1: number, x: number) => {
  const e = x0 - Math.sign(x1 - x0) * c.V * 0.12, r = Math.abs(x1 - e) / 2
  return c.xh / 2 + (c.xh / 2 + c.os) * Math.sqrt(Math.max(0, 1 - ((x - (x1 + e) / 2) / r) ** 2))
}
const bellyW = (c: Ctx) => c.w(c.xh * 0.84 + c.V * 0.42)

type Line = { a: Pt; b: Pt }
const xOn = (l: Line, y: number) => l.a.x + ((l.b.x - l.a.x) * (y - l.a.y)) / (l.b.y - l.a.y)
const shift = (l: Line, dx: number): Line => ({ a: pt(l.a.x + dx, l.a.y), b: pt(l.b.x + dx, l.b.y) })
const cross = (l: Line, m: Line) => intersect(l.a, sub(l.b, l.a), m.a, sub(m.b, m.a)) ?? l.a
/** Horizontal width of a limb of thickness t along the line. */
const across = (l: Line, t: number) => (t * Math.hypot(l.b.x - l.a.x, l.b.y - l.a.y)) / Math.abs(l.b.y - l.a.y)

/** Thick and thin diagonals meeting in a point at (xv, yb): V, v, and A upside down. */
const vee = (c: Ctx, xl: number, xr: number, xv: number, yb: number, yt: number, thick: number, thin: number, wl: Wear, wr: Wear) => {
  const tip = c.H * 0.3, L: Line = { a: pt(xv - tip, yb), b: pt(xl, yt) }, R: Line = { a: pt(xv + tip, yb), b: pt(xr, yt) }
  const hl = across(L, thick), hr = across(R, thin), li = shift(L, hl), ri = shift(R, -hr), X = cross(li, R)
  return {
    k: [
      limb(c, { l0: L.a, r0: X, l1: L.b, r1: li.b }, {}, wl, { under: [R.a] }),
      limb(c, { l0: pt(xOn(ri, X.y), X.y), r0: X, l1: ri.b, r1: R.b }, {}, wr),
    ],
    L, R, hl, hr, X,
  }
}
/** Two of them side by side, joined in a point at the top (W, w). */
const double = (c: Ctx, W: number, yb: number, yt: number, thick: number, thin: number, wl: Wear, wr: Wear): Contour[] => {
  const tip = c.H * 0.3, xl = 0, v1 = W * 0.285, m = W * 0.505, v2 = W * 0.725
  // an edge known at the foot and the opposite edge known at the head
  const between = (foot: number, head: number, t: number, sg: 1 | -1) => {
    let h = t
    for (let i = 0; i < 6; i++) h = across({ a: pt(foot, yb), b: pt(head + sg * h, yt) }, t)
    return { l: { a: pt(foot, yb), b: pt(head + sg * h, yt) } as Line, h }
  }
  const L1: Line = { a: pt(v1 - tip, yb), b: pt(xl, yt) }, h1 = across(L1, thick)
  const n1 = between(v1 + tip, m - tip, thin, 1), n1l = shift(n1.l, -n1.h)
  const k2 = between(v2 - tip, m + tip, thick, -1), k2r = shift(k2.l, k2.h)
  const R2: Line = { a: pt(v2 + tip, yb), b: pt(W, yt) }, h2 = across(R2, thin), R2i = shift(R2, -h2)
  const X1 = cross(shift(L1, h1), n1.l), T = cross(k2.l, n1l), X2 = cross(k2r, R2)
  return [
    limb(c, { l0: L1.a, r0: X1, l1: L1.b, r1: shift(L1, h1).b }, {}, wl, { under: [n1.l.a] }),
    limb(c, { l0: pt(xOn(n1l, X1.y), X1.y), r0: X1, l1: T, r1: pt(xOn(n1.l, T.y), T.y) }),
    limb(c, { l0: k2.l.a, r0: X2, l1: T, r1: k2r.b }, {}, {}, { under: [R2.a], over: [n1l.b] }),
    limb(c, { l0: pt(xOn(R2i, X2.y), X2.y), r0: X2, l1: R2i.b, r1: R2.b }, {}, wr),
  ]
}
/** Straight diagonal by its outer corners: foot corner xb (side sb), head corner xt (side st); -1 left edge, 1 right edge, 0 middle. */
const slash = (c: Ctx, xb: number, sb: number, yb: number, xt: number, st: number, yt: number, t: number, foot: Wear = {}, head: Wear = {}) => {
  let h = t
  for (let i = 0; i < 6; i++) h = across({ a: pt(xb - (sb * h) / 2, yb), b: pt(xt - (st * h) / 2, yt) }, t)
  const mb = xb - (sb * h) / 2, mt = xt - (st * h) / 2
  return { k: limb(c, { l0: pt(mb - h / 2, yb), r0: pt(mb + h / 2, yb), l1: pt(mt - h / 2, yt), r1: pt(mt + h / 2, yt) }, foot, head), mb, mt, h, at: (y: number) => lerp(mb, mt, (y - yb) / (yt - yb)) }
}
/** Leg of k and K: from its foot corner at xr up to the middle of the arm it leans on, at height y. */
const prop = (c: Ctx, xr: number, up: { at: (y: number) => number }, y: number, t: number, foot: Wear) => {
  let h = t
  for (let i = 0; i < 6; i++) h = across({ a: pt(xr - h / 2, 0), b: pt(up.at(y), y) }, t)
  const arm: Line = { a: pt(up.at(0), 0), b: pt(up.at(1), 1) }, mid: Line = { a: pt(xr - h / 2, 0), b: pt(up.at(y), y) }, l = shift(mid, -h / 2), r2 = shift(mid, h / 2)
  return { k: limb(c, { l0: l.a, r0: r2.a, l1: cross(l, arm), r1: cross(r2, arm) }, foot) }
}
const bar = (c: Ctx, x0: number, x1: number, y: number, t = c.H) => line(x0, y, x1, y, c.flat(), c.flat(), t)
const thickD = (c: Ctx, V = c.V) => V * 0.97
const thinD = (c: Ctx, H = c.H) => H * 1.06

// ---- lowercase ----------------------------------------------------------------------------

const n = (c: Ctx): Drawn => {
  const x0 = c.V / 2, x1 = x0 + nGap(c), i = inner(c, x1 - x0 - c.V)
  return set(c, { s: [shoulder(c, x0, x1)], k: [tall(c, x0, 0, c.xh, { l: 1, r: i }), endSerif(c, x1, 0, 'b', { l: i, r: 1 })] }, [0, S(c)], [x1 + c.V / 2, S(c) * 0.96], (x0 + x1) / 2)
}
const h = (c: Ctx): Drawn => {
  const x0 = c.V / 2, x1 = x0 + nGap(c), i = inner(c, x1 - x0 - c.V)
  return set(c, { s: [shoulder(c, x0, x1)], k: [tall(c, x0, 0, c.asc, { l: 1, r: i }), endSerif(c, x1, 0, 'b', { l: i, r: 1 })] }, [0, S(c)], [x1 + c.V / 2, S(c) * 0.96])
}
const m = (c: Ctx): Drawn => {
  const g = nGap(c) * 0.95, x0 = c.V / 2, x1 = x0 + g, x2 = x1 + g, i = inner(c, g - c.V)
  return set(c, { s: [shoulder(c, x0, x1), shoulder(c, x1, x2)], k: [tall(c, x0, 0, c.xh, { l: 1, r: i }), endSerif(c, x1, 0, 'b', { l: i, r: i }), endSerif(c, x2, 0, 'b', { l: i, r: 1 })] }, [0, S(c)], [x2 + c.V / 2, S(c) * 0.96])
}
const u = (c: Ctx): Drawn => {
  const x0 = c.V / 2, x1 = x0 + nGap(c) * 0.99, turn = rot180(shoulder(c, x0, x1, c.xh * 0.3), (x0 + x1) / 2, c.xh / 2)
  return set(c, { s: [turn], k: [tall(c, x0, c.xh * 0.5, c.xh), tall(c, x1, 0, c.xh, { r: 0.92 })] }, [0, S(c) * 0.96], [x1 + c.V / 2, S(c) * 0.94], (x0 + x1) / 2)
}
const dotlessi = (c: Ctx): Drawn => set(c, { k: [tall(c, c.V / 2, 0, c.xh, { l: 1, r: 1 })] }, [0, S(c)], [c.V, S(c)], c.V / 2)
const iDot = (c: Ctx, x: number): Contour => {
  const d = dotSize(c) * 1.02
  return oval(x, Math.max(lerp(c.xh, c.asc, 0.84), c.xh + d * 0.5 + c.V * 0.62), d / 2, d / 2)
}
const i = (c: Ctx): Drawn => { const d = dotlessi(c); return { ...d, contours: [...d.contours!, iDot(c, c.V * 0.46)] } }
const l = (c: Ctx): Drawn => set(c, { k: [tall(c, c.V / 2, 0, c.asc, { l: 1, r: 1 })] }, [0, S(c)], [c.V, S(c)], c.V / 2)

const dotlessj = (c: Ctx): Drawn => {
  const x = c.V / 2, bot = c.dsc - c.os * 0.4, rx = c.w(c.xh * 0.2) + c.V * 0.85, ry = -c.dsc * 0.72
  const s = from(x, c.xh * 0.5, c.V, crook(c, { cx: c.V - rx, cy: bot + ry, rx, ry }, 360, 270 - apt(c, 30, 50), c.V, c.H, neck(c)), c.flat(0))
  return set(c, { s: [s], k: [tall(c, x, c.xh * 0.3, c.xh), drop(c, s, 'end', pt(0.25, 1))] }, [0, S(c)], [c.V, S(c)], x)
}
const j = (c: Ctx): Drawn => { const d = dotlessj(c); return { ...d, contours: [...d.contours!, iDot(c, c.V * 0.46)] } }

const b = (c: Ctx): Drawn => {
  const W = bellyW(c), x0 = c.V / 2
  return set(c, { s: [belly(c, x0, W)], k: [limb(c, { l0: pt(0, 0), r0: pt(c.V, c.xh - bellyAt(c, x0, W, c.V) + c.H * 0.4), l1: pt(0, peak(c, c.asc)), r1: pt(c.V, peak(c, c.asc)) }, {}, { flag: 0.92 }, { under: [pt(c.H * 0.45, 0)] })] }, [0, S(c) * 0.96], [W, S(c) * round])
}
const d = (c: Ctx): Drawn => {
  const W = bellyW(c), x0 = W - c.V / 2
  return set(c, { s: [belly(c, x0, 0)], k: [tall(c, x0, 0, c.asc, { r: 0.92 })] }, [0, S(c) * round], [W, S(c) * 0.94], W)
}
const p = (c: Ctx): Drawn => {
  const W = bellyW(c), x0 = c.V / 2
  return set(c, { s: [belly(c, x0, W)], k: [tall(c, x0, c.dsc, c.xh, { l: 1, r: 1 })] }, [0, S(c)], [W, S(c) * round])
}
const q = (c: Ctx): Drawn => {
  const W = bellyW(c), x0 = W - c.V / 2, y = c.xh
  const k = limb(c, { l0: pt(W - c.V, c.dsc), r0: pt(W, c.dsc), l1: pt(W - c.V, bellyAt(c, x0, 0, W - c.V) - c.H * 0.4), r1: pt(W, y + c.os) }, { l: 1, r: 1 }, {}, { over: [pt(W - c.H * 0.35, y + c.os)] })
  return set(c, { s: [belly(c, x0, 0)], k: [k] }, [0, S(c) * round], [W, S(c) * 0.96])
}

const oWide = (c: Ctx) => c.w(c.xh * 0.9 + c.V * 0.45)
const o = (c: Ctx): Drawn => { const W = oWide(c); return set(c, { s: [ring(c, box(0, W, -c.os, c.xh + c.os))] }, [0, S(c) * round], [W, S(c) * round]) }

const e = (c: Ctx): Drawn => {
  const W = c.w(c.xh * 0.8 + c.V * 0.36), f = box(0, W, -c.os, c.xh + c.os), y = c.xh * 0.575, a0 = deg(Math.asin((y - c.H / 2 - f.cy) / f.ry))
  const s = arcs(c, f, [a0, 45, 90, 135, 180, 225, 270, 360 - apt(c, 14, 40)], { w0: c.V * 0.84, w1: c.H * 0.8 })
  return set(c, { s: [{ ...s, start: c.flat(0) }, bar(c, s.nodes[4].p.x, s.nodes[0].p.x + c.V * 0.36, s.nodes[0].p.y + c.H / 2)] }, [0, S(c) * round], [W, S(c) * round * 0.9])
}
const cc = (c: Ctx): Drawn => {
  const W = c.w(c.xh * 0.79 + c.V * 0.36), s = arcs(c, box(0, W, -c.os, c.xh + c.os), [apt(c, 30, 46), 90, 135, 180, 225, 270, 360 - apt(c, 14, 40)], { w0: neck(c), w1: c.H * 0.8 })
  return set(c, { s: [s], k: [drop(c, s, 'start', pt(-0.6, -1))] }, [0, S(c) * round], [W, S(c) * open])
}

const a = (c: Ctx): Drawn => {
  const W = c.w(c.xh * 0.68 + c.V * 0.62), x1 = W - c.V / 2, thin = nib(c)(pt(1, 0)), top = c.xh + c.os, xl = c.V * 0.2, ry = c.xh * 0.37
  const hook = crook(c, { cx: lerp(xl, W, 0.5), cy: top - ry, rx: (W - xl) / 2, ry }, 0, apt(c, 146, 134), c.V, thin, neck(c))
  const tail = sk(x1, top - ry, { w: c.V }).line(x1, c.xh * 0.2, { w: c.V }).curve(pt(x1, c.xh * 0.03), pt(x1 + c.V * 0.35, c.H * 0.32), x1 + c.V * 0.92, c.xh * 0.075, { w: c.H * 0.72 }).done(c.flat(0), c.flat())
  const yb = -c.os + c.H * 0.62, yt = c.xh * 0.585, side = c.V * c.p.roundComp, xb = side / 2, ym = c.xh * 0.225, sx = x1 - c.V * 0.3, xq = lerp(xb, x1, 0.42)
  const bowl = sk(sx, yt, { w: c.H * 0.95 })
    .curve(pt(sx - (sx - xb) * 0.5, yt - c.xh * 0.075), pt(xb, ym + c.xh * 0.2), xb, ym, { w: side })
    .curve(pt(xb, yb + (ym - yb) * 0.42), pt(xq - (xq - xb) * 0.52, yb), xq, yb, { w: c.H * 1.3 })
    .curve(pt(xq + (x1 - xq) * 0.4, yb), pt(x1 - c.V * 0.3, c.xh * 0.1), x1, c.xh * 0.21, { w: c.H * c.p.joinThin })
    .done(c.flat(), c.flat())
  return set(c, { s: [hook, tail, bowl], k: [drop(c, hook, 'end', pt(0.3, -1))] }, [0, S(c) * round], [W, S(c) * 0.8], W * 0.5)
}

const r = (c: Ctx): Drawn => {
  const x0 = c.V / 2, Ht = nib(c)(pt(1, 0)), top = c.xh + c.os - Ht * 0.5, jy = c.xh * 0.66, xe = x0 + c.w(c.xh * 0.44) + c.V * 0.42, xs = lerp(x0, xe, 0.72), t = neck(c), ye = top - c.xh * 0.05
  const s = sk(x0 + c.V * 0.18, jy, { w: c.H * c.p.joinThin }).curve(pt(x0 + c.V * 0.4, jy + (top - jy) * 0.6), pt(xs - (xs - x0) * 0.36, top), xs, top, { w: lerp(Ht, t, 0.5) }).curve(pt(xs + (xe - xs) * 0.5, top), pt(xe - (xe - xs) * 0.3, top), xe, ye, { w: t }).done(c.flat(), c.flat())
  return set(c, { s: [s], k: [tall(c, x0, 0, c.xh, { l: 1, r: 1.12 }), drop(c, s, 'end', pt(-0.1, -1))] }, [0, S(c)], [xe + c.V * 0.3, S(c) * 0.25], x0 + (xe - x0) * 0.42)
}

const spur = (c: Ctx, s: Stroke, which: 'start' | 'end', x: number, y: number, len: number) => beakOn(c, s, which, x, y, y - (which === 'start' ? len : -len))
const esses = (c: Ctx, W: number, yb: number, yt: number, V: number, thin: number, len: number): Drawn => {
  const hgt = yt - yb, xl = W * 0.03, xr = W, yu = yt - hgt * 0.24, yd = yb + hgt * 0.26, side = V * 0.6, L = xl + side / 2, R = xr - side / 2, mx = lerp(L, R, 0.5), my = lerp(yd, yu, 0.5)
  const up = apt(c, 48, 57), pen: Pen2 = { V: side, H: thin, lean: 0 }
  const top = arcs(c, box(xl, W * 0.93, yt - hgt * 0.48, yt), [up, 90, 135, 180], pen), bot = arcs(c, box(0, xr, yb, yb + hgt * 0.52), [0, -45, -90, -180 + up], pen)
  // the spine leans less the thicker it is, so its edges reach the counters with room to turn
  const dir = norm(pt(1, -lerp(0.47, 0.22, clamp((V / W - 0.1) / 0.24, 0, 1)))), n = mul(pt(-dir.y, dir.x), V * 0.52), mid = pt(mx, my)
  const nodes: SkNode[] = [...top.nodes, { p: mid, w: V * 1.04, edge: [n, mul(n, -1)] }, ...bot.nodes]
  // both edges leave each bowl upright and meet the spine along it: handles towards the corner of those two tangents
  const rims = (end: SkNode, sg: 1 | -1) => [0, 1].map((i): [Pt, Pt] => {
    const a = add(end.p, end.edge![i]), b = add(mid, i ? mul(n, -1) : n), k = pt(a.x, b.y + ((a.x - b.x) * dir.y) / dir.x), room = Math.max(0, sg * (a.y - k.y)), ha = pt(0, -sg * Math.max(room * 0.78, Math.abs(a.y - b.y) * 0.3)), hb = mul(sub(k, b), 0.6)
    return sg > 0 ? [ha, hb] : [hb, ha]
  }) as [[Pt, Pt], [Pt, Pt]]
  const e1 = top.nodes[top.nodes.length - 1], e2 = bot.nodes[0]
  const s: Stroke = { nodes, segs: [...top.segs, { kind: 'C', c1: pt(L, yu - (yu - my) * 0.7), c2: sub(mid, mul(dir, (mx - L) * 0.5)), rim: rims(e1, 1) }, { kind: 'C', c1: add(mid, mul(dir, (R - mx) * 0.5)), c2: pt(R, yd + (my - yd) * 0.7), rim: rims(e2, -1) }, ...bot.segs], start: c.flat(), end: c.flat() }
  return { strokes: [s], contours: [spur(c, s, 'start', W * 0.9, yt - c.os * 0.4, len), spur(c, s, 'end', W * 0.035, yb + c.os * 0.4, len * 1.06)], left: 'round', right: 'round' }
}
const s = (c: Ctx): Drawn => { const W = c.w(c.xh * 0.6 + c.V * 0.5), g = esses(c, W, -c.os, c.xh + c.os, c.V, c.H, c.xh * 0.29); return set(c, { s: g.strokes, k: g.contours }, [0, S(c) * 0.62], [W, S(c) * 0.56]) }

/** Bar of f and t across the stem at the x-height. */
const crossbar = (c: Ctx, x: number, l: number, r: number) => bar(c, x - c.V / 2 - l, x + c.V / 2 + r, c.xh - c.H * 0.5)
const f = (c: Ctx): Drawn => {
  const x = 0, top = c.asc + c.os, rx = c.w(c.xh * 0.23) + c.V * 0.86, ry = Math.min(rx * 1.12, (c.asc - c.xh) * 0.95)
  const st = from(x, 0, c.V, crook(c, { cx: rx - c.V / 2, cy: top - ry, rx, ry }, 180, 90 - apt(c, 28, 46), c.V, c.H, neck(c)), c.flat(0)), br = c.V / 2 + c.w(c.xh * 0.2)
  return set(c, { s: [st, crossbar(c, x, serifOf(c).e * 0.85, c.w(c.xh * 0.2))], k: [endSerif(c, x, 0, 'b', { l: 1, r: 1.15 }), drop(c, st, 'end', pt(-0.3, -1))] }, [-c.V / 2, S(c) * 0.92], [br, S(c) * 0.3], x)
}
const t = (c: Ctx): Drawn => {
  const x = 0, V = c.V * 0.98, l = c.w(c.xh * 0.1) + serifOf(c).e * 0.45, r = c.w(c.xh * 0.22), yT = c.xh + (c.asc - c.xh) * 0.5, bot = -c.os + c.H * 0.62, rx = c.w(c.xh * 0.17) + c.V * 0.42, ry = c.xh * 0.24, cy = bot + ry
  const st = sk(x, c.xh * 0.98, { w: V }).line(x, cy, { w: V }).arc(rx, cy, rx, ry, 180, 225, 1, { w: V * 0.9 }).arc(rx, cy, rx, ry, 225, 270, 1, { w: c.H * 1.3 }).arc(rx, cy, rx * 1.05, ry, 270, 270 + apt(c, 40, 54), 1, { w: c.H * 0.75 }).done(c.flat(0), c.flat())
  const H = c.H, y = c.xh, k = path(x - V / 2 - l, y - H).l(pt(x + V / 2 + r, y - H), pt(x + V / 2 + r, y), pt(x + V / 2, y), pt(x + V / 2, yT), pt(x + V / 2 - H * 0.4, yT)).bend(pt(x - V * 0.42, y + H * 0.35), pt(x - V / 2 - l, y - H * 0.45), 0.55).close()
  return set(c, { s: [st], k: [k] }, [-V / 2, S(c) * 0.72], [rx + rx * 0.8, S(c) * 0.32], x)
}

const v = (c: Ctx): Drawn => {
  const W = c.w(c.xh * 0.8 + c.V * 0.5), iw = inner(c, W * 0.62), g = vee(c, 0, W, W * 0.515, -c.os * 0.6, c.xh, thickD(c), thinD(c), { l: 0.85, r: iw * 0.85 }, { l: iw * 0.8, r: 0.8 })
  return set(c, { k: g.k }, [0, S(c) * 0.94], [W, S(c) * 0.9], W * 0.52)
}
const w = (c: Ctx): Drawn => {
  const W = c.w(c.xh * 1.28 + c.V * 0.85)
  return set(c, { k: double(c, W, -c.os * 0.6, c.xh, thickD(c), thinD(c), { l: 0.85, r: 0.62 }, { l: 0.62, r: 0.8 }) }, [0, S(c) * 0.94], [W, S(c) * 0.9])
}
const y = (c: Ctx): Drawn => {
  const W = c.w(c.xh * 0.8 + c.V * 0.5), iw = inner(c, W * 0.62), tn = thinD(c), xv = W * 0.525, g = vee(c, 0, W, xv, 0, c.xh, thickD(c), tn, { l: 0.85, r: iw * 0.85 }, { l: iw * 0.8, r: 0.8 })
  const mid = shift(g.R, -g.hr / 2), nk = neck(c), yq = c.dsc * 0.42, xq = xOn(mid, yq), dx = (xOn(mid, 0) - xOn(mid, -1)), bot = c.dsc - c.os * 0.4 + c.H * 0.6, xe = xq - c.w(c.xh * 0.24) - c.V * 0.3, ye = bot + c.xh * 0.035, h = yq - bot
  const tail = sk(xOn(mid, c.xh * 0.4), c.xh * 0.4, { w: tn }).line(xq, yq, { w: tn }).curve(pt(xq - dx * h * 0.62, yq - h * 0.62), pt(lerp(xq, xe, 0.45), bot), lerp(xq, xe, 0.74), bot, { w: lerp(tn, nk, 0.5) }).curve(pt(lerp(xq, xe, 0.86), bot), pt(lerp(xq, xe, 0.95), bot + (ye - bot) * 0.4), xe, ye, { w: nk }).done(c.flat(0), c.flat())
  return set(c, { s: [tail], k: [...g.k, drop(c, tail, 'end', pt(0.15, 1))] }, [0, S(c) * 0.94], [W, S(c) * 0.9], W * 0.52)
}
const x = (c: Ctx): Drawn => {
  const W = c.w(c.xh * 0.76 + c.V * 0.62), i2 = inner(c, W * 0.5), k1 = slash(c, W, 1, 0, 0, -1, c.xh, thickD(c), { l: i2 * 0.8, r: 0.8 }, { l: 0.8, r: i2 * 0.8 })
  const up = slash(c, W * 0.03, -1, 0, W * 0.95, 1, c.xh, thinD(c), { l: 0.8, r: i2 * 0.9 }, { l: i2 * 0.9, r: 0.8 })
  return set(c, { k: [k1.k, up.k] }, [0, S(c) * 0.9], [W, S(c) * 0.88], W * 0.5)
}
const k = (c: Ctx): Drawn => {
  const x0 = c.V / 2, W = c.w(c.xh * 0.8 + c.V * 0.62), yj = c.xh * 0.34, iw = inner(c, W * 0.42)
  const up = slash(c, c.V * 0.7, 0, yj, W * 0.86, 0, c.xh, thinD(c), {}, { l: iw * 0.95, r: 0.85 }), ys = c.xh * 0.52
  const leg = prop(c, W, up, ys, thickD(c), { l: iw * 1.05, r: 0.8 })
  return set(c, { k: [tall(c, x0, 0, c.asc, { l: 1, r: iw * 0.9 }), up.k, leg.k] }, [0, S(c)], [W, S(c) * 0.82], x0)
}
const z = (c: Ctx): Drawn => {
  const W = c.w(c.xh * 0.74 + c.V * 0.3), H = c.H, d2 = slash(c, 0, -1, H * 0.4, W * 0.955, 1, c.xh - H * 0.4, c.V * 0.92)
  return set(c, { k: [d2.k, arm(c, W * 0.93, W * 0.045, c.xh, H, 1, c.xh * 0.27, -c.H * 0.2), arm(c, W * 0.04, W, 0, H, -1, c.xh * 0.29, c.H * 0.4), cw(path(W * 0.5, c.xh - H).l(pt(W * 0.955, c.xh - H), pt(W * 0.955, c.xh), pt(W * 0.5, c.xh)).close()), cw(path(0, 0).l(pt(W * 0.4, 0), pt(W * 0.4, H), pt(0, H)).close())] }, [0, S(c) * 0.55], [W, S(c) * 0.55])
}

/** Two-storey g: bowl, link, and a loop lying down. */
const g = (c: Ctx): Drawn => {
  const H = c.H, V = c.V, W = c.w(c.xh * 0.82 + V * 0.46), bw = c.w(c.xh * 0.68 + V * 0.4), bx = W * 0.035, yb = c.xh * 0.33, bowl = box(bx, bx + bw, yb, c.xh + c.os)
  const rimAt = (a: number) => onEllipse(bowl.cx, bowl.cy, bowl.rx - H * 0.5, bowl.ry - H * 0.5, a), link = rimAt(236), yl = c.xh * 0.155, xl = bx + W * 0.045 + V * 0.1, yt = -c.xh * 0.015, bot = c.dsc - c.os * 0.3 + H * 0.55, xr = W - V * 0.42, x0 = V * 0.34
  const top = V * 0.94, xa = lerp(x0, xr, 0.3), xb = lerp(x0, xr, 0.66), yr = lerp(yt, bot, 0.44)
  const loop = sk(link.x, link.y, { w: H * 0.95 })
    .curve(pt(link.x - W * 0.09, link.y - c.xh * 0.05), pt(xl, yl + c.xh * 0.075), xl, yl, { w: V * 0.52 })
    .curve(pt(xl, yt + top * 0.35), pt(xl + W * 0.12, yt + c.xh * 0.012), xa + W * 0.05, yt, { w: top * 0.95 })
    .line(xb, yt - c.xh * 0.012, { w: top })
    .curve(pt(xb + (xr - xb) * 0.6, yt - c.xh * 0.018), pt(xr, yr + (yt - yr) * 0.7), xr, yr, { w: V * 0.74 })
    .curve(pt(xr, bot + (yr - bot) * 0.3), pt(lerp(xb, xr, 0.3), bot), lerp(x0, xr, 0.46), bot, { w: H * 1.05 })
    .curve(pt(lerp(x0, xr, 0.18), bot), pt(x0, bot + (yr - bot) * 0.3), x0, yr - c.xh * 0.03, { w: V * 0.66 })
    .curve(pt(x0, yr + c.xh * 0.1), pt(xl + W * 0.02, yt - top * 0.1), xl + W * 0.16, yt + top * 0.1, { w: H * 0.95 })
    .done(c.flat(), c.flat())
  const e0 = rimAt(48), xe = W - V * 0.06, ye = c.xh * 0.965
  const ear = sk(e0.x, e0.y, { w: H * 0.95 }).curve(pt(e0.x + W * 0.04, e0.y + c.xh * 0.06), pt(xe - W * 0.1, ye + H * 0.1), xe, ye, { w: neck(c) * 0.9 }).done(c.flat(), c.flat())
  return set(c, { s: [ring(c, bowl, { V: side(c, 0.88), H: H * 0.95, lean: 0.6 }), loop, ear], k: [drop(c, ear, 'end', pt(-0.1, -1), 0.85)] }, [0, S(c) * 0.42], [W, S(c) * 0.6], bx + bw / 2)
}

// ---- capitals -----------------------------------------------------------------------------

const CV = (c: Ctx) => c.V * 1.12
const CH = (c: Ctx) => c.H * 1.04
const capPen = (c: Ctx): Pen2 => ({ V: CV(c) * c.p.roundComp, H: CH(c) })
const both: Wear = { l: 1, r: 1 }
const cap = (c: Ctx, x: number, foot: Wear | undefined = both, head: Wear | undefined = both, w = CV(c), y0 = 0) => post(c, x, y0, c.ch, w, foot, head)

/** Lobe of B D P R: hairlines from the stem, weight on the right, the stress a little above the middle. */
const lobeC = (c: Ctx, x0: number, xr: number, yb: number, yt: number, rx: number): Stroke => {
  const H = CH(c), V = CV(c) * c.p.roundComp, o = { cx: Math.max(x0, xr - rx), cy: (yb + yt) / 2, rx: Math.min(rx, xr - x0), ry: (yt - yb + H) / 2 }
  const s = arcs(c, o, [90, 45, 0, -45, -90], { V, H, lean: 0 })
  return { ...s, nodes: [{ p: pt(x0, yt), w: H }, ...s.nodes, { p: pt(x0, yb), w: H }], segs: [{ kind: 'L' }, ...s.segs, { kind: 'L' }] }
}

const A = (c: Ctx): Drawn => {
  const W = c.w(c.ch * 0.86 + c.V * 0.5), xv = W * 0.52, turn = (p: Pt) => pt(W - p.x, c.ch - p.y), i2 = inner(c, W * 0.55)
  const g2 = vee(c, 0, W, xv, -c.osC * 0.9, c.ch, CV(c) * 0.98, thinD(c, CH(c)), { l: 0.85, r: i2 * 0.9 }, { l: 0.95 * i2, r: 0.85 }), yb = c.ch * 0.335
  const xL = W - xOn(g2.R, c.ch - yb) + g2.hr * 0.5, xR = W - xOn(g2.L, c.ch - yb) - g2.hl * 0.5
  return set(c, { s: [bar(c, xL, xR, yb, CH(c))], k: g2.k.map((ct) => mapContour(ct, turn)) }, [0, SC(c) * 0.68], [W, SC(c) * 0.68], W - xv)
}
const B = (c: Ctx): Drawn => {
  const V = CV(c), H = CH(c), W = c.w(c.ch * 0.68 + c.V * 0.62), ym = c.ch * 0.525
  return set(c, { s: [lobeC(c, V / 2, W - c.w(c.ch * 0.055), ym, c.ch - H / 2, (c.ch - ym) * 0.62 + c.V * 0.3), lobeC(c, V / 2, W, H / 2, ym, ym * 0.62 + c.V * 0.3)], k: [cap(c, V / 2, { l: 1 }, { l: 1 })] }, [0, SC(c)], [W, SC(c) * round])
}
const C = (c: Ctx): Drawn => {
  const W = c.w(c.ch * 0.91 + c.V * 0.35), f2 = box(0, W, -c.osC, c.ch + c.osC), st = arcs(c, f2, [apt(c, 50, 58), 90, 135, 180, 225, 270, 360 - apt(c, 24, 40)], { ...capPen(c), w0: lerp(CH(c) * 1.3, CV(c), 0.14), w1: CH(c) * 0.95 })
  return set(c, { s: [st], k: [spur(c, st, 'start', W * 0.955, c.ch + c.osC * 0.8, c.ch * 0.33)] }, [0, SC(c) * round], [W, SC(c) * 0.4])
}
const D = (c: Ctx): Drawn => {
  const V = CV(c), H = CH(c), W = c.w(c.ch * 0.93 + c.V * 0.4)
  return set(c, { s: [lobeC(c, V / 2, W, H / 2, c.ch - H / 2, W * 0.62)], k: [cap(c, V / 2, { l: 1 }, { l: 1 })] }, [0, SC(c)], [W, SC(c) * round])
}
const E = (c: Ctx): Drawn => {
  const V = CV(c), H = CH(c), W = c.w(c.ch * 0.74 + c.V * 0.4)
  return set(c, { k: [cap(c, V / 2, { l: 1 }, { l: 1 }), arm(c, V / 2, W * 0.96, c.ch, H, 1, c.ch * 0.21, -H * 0.1), arm(c, V / 2, W, 0, H, -1, c.ch * 0.245, H * 0.7), midArm(c, V / 2, W * 0.7, c.ch * 0.52, H, c.ch * 0.105)] }, [0, SC(c)], [W, SC(c) * 0.62])
}
const F = (c: Ctx): Drawn => {
  const V = CV(c), H = CH(c), W = c.w(c.ch * 0.7 + c.V * 0.38)
  return set(c, { k: [cap(c, V / 2, { l: 1, r: 1.15 }, { l: 1 }), arm(c, V / 2, W, c.ch, H, 1, c.ch * 0.215, H * 0.2), midArm(c, V / 2, W * 0.73, c.ch * 0.49, H, c.ch * 0.105)] }, [0, SC(c)], [W, SC(c) * 0.3])
}
const G = (c: Ctx): Drawn => {
  const W = c.w(c.ch * 0.93 + c.V * 0.35), V = CV(c), f2 = box(0, W, -c.osC, c.ch + c.osC), xs = W + c.V * 0.12, xj = xs - 1, yj = c.ch * 0.095
  const round2 = arcs(c, f2, [apt(c, 52, 60), 90, 135, 180, 225, 270], { ...capPen(c), w0: lerp(CH(c) * 1.3, CV(c), 0.14), w1: CH(c) * 1.05 }), last = round2.nodes[5].w!, bot = round2.nodes[5].p.y, x5 = round2.nodes[5].p.x
  const st: Stroke = { ...round2, nodes: [...round2.nodes, { p: pt(xj, yj), w: last }], segs: [...round2.segs, { kind: 'C', c1: pt(lerp(x5, xj, 0.45), bot), c2: pt(lerp(x5, xj, 0.8), lerp(bot, yj, 0.6)) }], end: c.flat(90) }, tilt = Math.cos(Math.atan2((yj - bot) * 0.4, (xj - x5) * 0.2))
  const stem = limb(c, { l0: pt(xs - V, yj - c.ch * 0.045), r0: pt(xs, yj), l1: pt(xs - V, c.ch * 0.435), r1: pt(xs, c.ch * 0.435) }, {}, { l: 1.15, r: 0.85 }, { under: [pt(xj, yj - last * 0.5 / tilt)] })
  return set(c, { s: [st], k: [spur(c, st, 'start', W * 0.93, c.ch + c.osC * 0.8, c.ch * 0.31), stem] }, [0, SC(c) * round], [xs, SC(c) * 0.8])
}
const Hh = (c: Ctx): Drawn => {
  const V = CV(c), W = c.w(c.ch * 0.72 + c.V * 0.5) + V, y0 = c.ch * 0.515
  return set(c, { s: [bar(c, V / 2, W - V / 2, y0, CH(c))], k: [cap(c, V / 2), cap(c, W - V / 2)] }, [0, SC(c)], [W, SC(c)])
}
const I = (c: Ctx): Drawn => { const V = CV(c); return set(c, { k: [cap(c, V / 2)] }, [0, SC(c)], [V, SC(c)], V / 2) }
const J = (c: Ctx): Drawn => {
  const V = CV(c), rx = c.w(c.ch * 0.15) + V * 0.85, ry = c.ch * 0.26, st = from(0, c.ch * 0.6, V, crook(c, { cx: V / 2 - rx, cy: ry - c.osC, rx, ry }, 360, 270 - apt(c, 34, 52), V, CH(c), neck(c) * 1.05), c.flat(0))
  return set(c, { s: [st], k: [post(c, 0, c.ch * 0.5, c.ch, V, undefined, both), drop(c, st, 'end', pt(0.25, 1), 1.1)] }, [st.nodes[4].p.x - c.V * 0.5, SC(c) * 0.42], [V / 2, SC(c)], 0)
}
const K = (c: Ctx): Drawn => {
  const V = CV(c), W = c.w(c.ch * 0.86 + c.V * 0.6), yj = c.ch * 0.37, iw = inner(c, W * 0.4)
  const up = slash(c, V * 0.72, 0, yj, W * 0.84, 0, c.ch, thinD(c, CH(c)), {}, { l: iw, r: 0.85 }), ys = c.ch * 0.545, leg = prop(c, W, up, ys, V * 0.97, { l: iw * 1.05, r: 0.85 })
  return set(c, { k: [cap(c, V / 2, { l: 1, r: iw }, { l: 1, r: iw }), up.k, leg.k] }, [0, SC(c)], [W, SC(c) * 0.62])
}
const L = (c: Ctx): Drawn => {
  const V = CV(c), H = CH(c), W = c.w(c.ch * 0.73 + c.V * 0.38)
  return set(c, { k: [cap(c, V / 2, { l: 1 }, both), arm(c, V / 2, W, 0, H, -1, c.ch * 0.26, H * 0.7)] }, [0, SC(c)], [W, SC(c) * 0.36], V / 2)
}
const M = (c: Ctx): Drawn => {
  const V = CV(c), hs = CH(c) * 1.2, W = c.w(c.ch * 0.98 + c.V * 0.75), g2 = vee(c, -hs * 0.1, W + 0, (W - V * 0.35) / 2, -c.osC * 0.4, c.ch, V * 0.97, thinD(c, CH(c)), {}, {})
  return set(c, { k: [post(c, hs / 2, 0, c.ch * 0.97, hs, both), limb(c, { l0: pt(0, c.ch * 0.8), r0: pt(hs, c.ch * 0.8), l1: pt(0, c.ch), r1: pt(hs, c.ch) }, {}, { l: 1 }), cap(c, W - V / 2, both, { r: 1 }), ...g2.k] }, [0, SC(c)], [W, SC(c)])
}
const N = (c: Ctx): Drawn => {
  const hs = CH(c) * 1.22, V = CV(c), W = c.w(c.ch * 0.8 + c.V * 0.5), yb = -c.osC * 0.9, L0: Line = { a: pt(W - c.H * 0.45, yb), b: pt(-hs * 0.1, c.ch) }, hw = across(L0, V), ri = shift(L0, hw), X = cross(ri, { a: pt(W, 0), b: pt(W, c.ch) })
  const diagonal = limb(c, { l0: L0.a, r0: X, l1: L0.b, r1: ri.b }, {}, {}, { under: [pt(W, yb)] })
  return set(c, { k: [post(c, hs / 2, 0, c.ch * 0.97, hs, both), limb(c, { l0: pt(0, c.ch * 0.8), r0: pt(hs, c.ch * 0.8), l1: pt(0, c.ch), r1: pt(hs, c.ch) }, {}, { l: 1 }), post(c, W - hs / 2, c.ch * 0.08, c.ch, hs, undefined, both), diagonal] }, [0, SC(c)], [W, SC(c) * 0.94])
}
const OW = (c: Ctx) => c.w(c.ch * 0.99 + c.V * 0.3)
const O = (c: Ctx): Drawn => { const W = OW(c); return set(c, { s: [ring(c, box(0, W, -c.osC, c.ch + c.osC), capPen(c))] }, [0, SC(c) * round], [W, SC(c) * round]) }
const P = (c: Ctx): Drawn => {
  const V = CV(c), H = CH(c), W = c.w(c.ch * 0.65 + c.V * 0.58), yb = c.ch * 0.435
  return set(c, { s: [lobeC(c, V / 2, W, yb, c.ch - H / 2, (c.ch - yb) * 0.62 + c.V * 0.3)], k: [cap(c, V / 2, { l: 1, r: 1.15 }, { l: 1 })] }, [0, SC(c)], [W, SC(c) * 0.4])
}
const Q = (c: Ctx): Drawn => {
  const W = OW(c), f2 = box(0, W, -c.osC, c.ch + c.osC), V = CV(c), x0 = f2.cx - W * 0.06, y0 = -c.osC + CH(c) * 0.7
  const tail = sk(x0, y0, { w: CH(c) }).curve(pt(x0 + W * 0.1, y0 - c.ch * 0.03), pt(x0 + W * 0.22, c.dsc * 0.72), W * 0.86, c.dsc * 0.78, { w: V * 0.8 }).curve(pt(W * 0.93, c.dsc * 0.8), pt(W * 1.0, c.dsc * 0.74), W * 1.06, c.dsc * 0.56, { w: c.H * 0.7 }).done(c.flat(), c.flat())
  return set(c, { s: [ring(c, f2, capPen(c)), tail] }, [0, SC(c) * round], [W, SC(c) * round])
}
const R = (c: Ctx): Drawn => {
  const V = CV(c), H = CH(c), W = c.w(c.ch * 0.86 + c.V * 0.55), lw = c.w(c.ch * 0.65 + c.V * 0.55), yb = c.ch * 0.475, iw = inner(c, W * 0.42)
  const leg = slash(c, W, 1, 0, lw * 0.55, 0, yb + H * 0.3, V * 0.97, { l: iw * 1.05, r: 0.85 })
  return set(c, { s: [lobeC(c, V / 2, lw, yb, c.ch - H / 2, (c.ch - yb) * 0.62 + c.V * 0.3)], k: [cap(c, V / 2, { l: 1, r: iw }, { l: 1 }), leg.k] }, [0, SC(c)], [W, SC(c) * 0.62])
}
const Ss = (c: Ctx): Drawn => { const W = c.w(c.ch * 0.58 + c.V * 0.55), g2 = esses(c, W, -c.osC, c.ch + c.osC, CV(c), CH(c), c.ch * 0.29); return set(c, { s: g2.strokes, k: g2.contours }, [0, SC(c) * 0.6], [W, SC(c) * 0.55]) }
const T = (c: Ctx): Drawn => {
  const V = CV(c), H = CH(c), W = c.w(c.ch * 0.84 + c.V * 0.25), xm = W / 2, h2 = c.ch * 0.225
  return set(c, { k: [post(c, xm, 0, c.ch - H * 0.4, V, { l: 1.15, r: 1.15 }), arm(c, xm, W, c.ch, H, 1, h2, H * 0.35), arm(c, xm, 0, c.ch, H, 1, h2, H * 0.35)] }, [0, SC(c) * 0.38], [W, SC(c) * 0.38], xm)
}
const U = (c: Ctx): Drawn => {
  const V = CV(c), hs = CH(c) * 1.2, W = c.w(c.ch * 0.76 + c.V * 0.5), x0 = V / 2, x1 = W - hs / 2, bot = -c.osC + CH(c) * 0.7, rx = (x1 - x0) / 2, ry = c.ch * 0.33, cy = bot + ry, m2 = x0 + rx, K2 = c.kScale
  const st = sk(x0, c.ch * 0.9, { w: V }).line(x0, cy, { w: V }).arc(m2, cy, rx, ry, 180, 225, K2, { w: V * 0.88 }).arc(m2, cy, rx, ry, 225, 270, K2, { w: CH(c) * 1.4 }).arc(m2, cy, rx, ry, 270, 315, K2, { w: CH(c) * 1.1 }).arc(m2, cy, rx, ry, 315, 360, K2, { w: hs }).line(x1, c.ch * 0.9, { w: hs }).done(c.flat(0), c.flat(0))
  return set(c, { s: [st], k: [post(c, x0, c.ch * 0.6, c.ch, V, undefined, both), post(c, x1, c.ch * 0.6, c.ch, hs, undefined, { l: 1.05, r: 1.05 })] }, [0, SC(c) * 0.94], [W, SC(c) * 0.9], W / 2)
}
const Vv = (c: Ctx): Drawn => {
  const W = c.w(c.ch * 0.86 + c.V * 0.5), i2 = inner(c, W * 0.55), g2 = vee(c, 0, W, W * 0.52, -c.osC * 0.9, c.ch, CV(c) * 0.98, thinD(c, CH(c)), { l: 0.85, r: i2 * 0.9 }, { l: i2 * 0.95, r: 0.85 })
  return set(c, { k: g2.k }, [0, SC(c) * 0.68], [W, SC(c) * 0.64], W / 2)
}
const Ww = (c: Ctx): Drawn => {
  const W = c.w(c.ch * 1.26 + c.V * 0.7)
  return set(c, { k: double(c, W, -c.osC * 0.9, c.ch, CV(c) * 0.96, thinD(c, CH(c)), { l: 0.85, r: 0.85 }, { l: 0.85, r: 0.85 }) }, [0, SC(c) * 0.68], [W, SC(c) * 0.64])
}
const X = (c: Ctx): Drawn => {
  const W = c.w(c.ch * 0.83 + c.V * 0.6), i2 = inner(c, W * 0.5), k1 = slash(c, W, 1, 0, W * 0.02, -1, c.ch, CV(c) * 0.98, { l: i2 * 0.85, r: 0.8 }, { l: 0.8, r: i2 * 0.85 }), up = slash(c, 0, -1, 0, W * 0.96, 1, c.ch, thinD(c, CH(c)), { l: 0.85, r: i2 }, { l: i2, r: 0.85 })
  return set(c, { k: [k1.k, up.k] }, [0, SC(c) * 0.68], [W, SC(c) * 0.66], W / 2)
}
const Y = (c: Ctx): Drawn => {
  const V = CV(c), W = c.w(c.ch * 0.84 + c.V * 0.5), i2 = inner(c, W * 0.55), xm = W * 0.5, yj = c.ch * 0.4, g2 = vee(c, 0, W, xm + V * 0.12, yj, c.ch, V * 0.97, thinD(c, CH(c)), { l: 0.85, r: i2 * 0.9 }, { l: i2 * 0.95, r: 0.85 })
  return set(c, { k: [...g2.k, post(c, xm, 0, yj + V * 0.55, V, { l: 1.05, r: 1.05 })] }, [0, SC(c) * 0.62], [W, SC(c) * 0.6], xm)
}
const Z = (c: Ctx): Drawn => {
  const H = CH(c), W = c.w(c.ch * 0.8 + c.V * 0.3), box = (xa: number, xb: number, ya: number) => path(xa, ya).l(pt(xb, ya), pt(xb, ya + H), pt(xa, ya + H)).close()
  return set(c, { k: [slash(c, 0, -1, H * 0.4, W * 0.965, 1, c.ch - H * 0.4, CV(c) * 0.95).k, arm(c, W * 0.9, W * 0.05, c.ch, H, 1, c.ch * 0.22, -H * 0.1), arm(c, W * 0.1, W, 0, H, -1, c.ch * 0.245, H * 0.6), box(W * 0.6, W * 0.965, c.ch - H), box(0, W * 0.4, 0)] }, [0, SC(c) * 0.5], [W, SC(c) * 0.45])
}

export { type Oval, type Edge, S, SC, CH, CV, OW, across, apt, arcs, bar, belly, bellyW, both, box, crook, drop, esses, from, inner, neck, nGap, oWide, prop, ring, round, set, shift, side, slash, spur, tall, thickD, thinD }

export const ROMAN_LETTERS: Record<string, (c: Ctx) => Drawn> = {
  a, b, c: cc, d, e, f, g, h, i, j, k, l, m, n, o, p, q, r, s, t, u, v, w, x, y, z, dotlessi, dotlessj,
  A, B, C, D, E, F, G, H: Hh, I, J, K, L, M, N, O, P, Q, R, S: Ss, T, U, V: Vv, W: Ww, X, Y, Z,
}
