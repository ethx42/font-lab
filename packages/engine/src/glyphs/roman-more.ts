import { type Contour, type Pt, add, lerp, mapContour, mul, norm, pt, sub } from '../geometry'
import { type Ctx, resolve } from '../params'
import { sk } from '../skeleton'
import { type Stroke, expandStroke } from '../stroke'
import type { Drawn } from './types'
import { figAdvance } from './figures'
import { CH, CV, OW, ROMAN_LETTERS, S, SC, across, apt, arcs, bar, belly, bellyW, both, box, crook, drop, esses, from, inner, neck, oWide, ring, round, set, side, slash, spur, tall, thinD } from './roman'
import { arm, cw, endSerif, limb, midArm, oval, path, peak, post, serifOf } from './serif'
import { dotSize, rot180, rotContour } from './shapes'

// ---- figures: lining, one advance for all -------------------------------------------------

const FV = (c: Ctx) => c.V * 1.02
const FH = (c: Ctx) => c.H * 1.02
const FW = (c: Ctx) => figAdvance(c) * 0.86
const fig = (c: Ctx, s: Stroke[], k: Contour[] = []): Drawn => ({ strokes: s.map((x) => ({ ...x, smooth: true })), contours: k, left: 'round', right: 'round', advance: figAdvance(c), center: true })
/** Joins a round to what follows it with one curve. */
const goes = (s: Stroke, to: Pt, w: number, k0: number, back: Pt): Stroke => {
  const n = s.segs.length, l = s.nodes[n].p, g = s.segs[n - 1], u = g.kind === 'C' ? norm(sub(l, g.c2)) : pt(0, 0)
  return { ...s, nodes: [...s.nodes, { p: to, w }], segs: [...s.segs, { kind: 'C', c1: add(l, mul(u, k0)), c2: add(to, back) }] }
}

const zero = (c: Ctx): Drawn => { const W = FW(c) * 0.94; return fig(c, [ring(c, box(0, W, -c.osC, c.ch + c.osC), { V: FV(c) * 1.06, H: FH(c), lean: 0.4 })]) }
const one = (c: Ctx): Drawn => { const V = FV(c), t = c.ch + c.osC * 0.4; return fig(c, [], [post(c, 0, 0, t, V, { l: 1.25, r: 1.25 }, { flag: 1.35 })]) }
const two = (c: Ctx): Drawn => {
  const W = FW(c), V = FV(c), H = FH(c), top = c.ch + c.osC, xr = W * 0.93, o = box(W * 0.05, xr, top - c.ch * 0.6, top), hb = H * 1.7
  const s = goes(arcs(c, o, [apt(c, 158, 148), 90, 45, -8], { V, H, lean: 0.4, w0: neck(c) }), pt(W * 0.085, hb * 0.62), H * 1.05, c.ch * 0.17, pt(W * 0.29, c.ch * 0.21))
  return fig(c, [s], [arm(c, W * 0.0, W, 0, hb, -1, c.ch * 0.2, H * 0.35), drop(c, s, 'start', pt(0.5, -1))])
}
const three = (c: Ctx): Drawn => {
  const W = FW(c), V = FV(c), H = FH(c), top = c.ch + c.osC
  const up = arcs(c, box(W * 0.07, W * 0.83, c.ch * 0.5, top), [apt(c, 158, 146), 90, 45, 0, -45, -100], { V: V * 0.92, H, lean: 0.3, w0: neck(c), w1: H * 0.9 })
  const lo = arcs(c, box(0, W * 0.93, -c.osC, c.ch * 0.555), [104, 45, 0, -45, -90, -apt(c, 158, 144)], { V: V * 1.06, H, lean: 0.3, w0: H * 0.9, w1: neck(c) })
  return fig(c, [up, lo], [drop(c, up, 'start', pt(0.5, -1)), drop(c, lo, 'end', pt(0.5, 1))])
}
const four = (c: Ctx): Drawn => {
  const W = FW(c) * 1.04, V = FV(c), H = FH(c), hb = H * 1.35, xs = W * 0.7, y = c.ch * 0.245, top = c.ch + c.osC * 0.5, l = { a: pt(0, y), b: pt(xs - V * 0.12, top) }, h = across(l, thinD(c, H))
  return fig(c, [], [
    limb(c, { l0: l.a, r0: pt(h, y), l1: l.b, r1: pt(l.b.x + h, top) }),
    limb(c, { l0: pt(0, y), r0: pt(W, y), l1: pt(0, y + hb), r1: pt(W, y + hb) }),
    limb(c, { l0: pt(xs - V / 2, 0), r0: pt(xs + V / 2, 0), l1: pt(xs - V / 2, top - V * 0.7), r1: pt(xs + V / 2, top) }, {}, {}, { over: [pt(xs, top)] }),
  ])
}
const five = (c: Ctx): Drawn => {
  const W = FW(c) * 0.96, V = FV(c), H = FH(c), o = box(-W * 0.02, W * 0.95, -c.osC, c.ch * 0.63), xs = W * 0.17, yj = c.ch * 0.5
  const bowl = arcs(c, o, [138, 90, 45, 0, -45, -90, -apt(c, 158, 144)], { V: V * 1.06, H, lean: 0.3, w0: H * 0.9, w1: neck(c) })
  const t = H * 0.95, hf = c.ch * 0.135, stem = limb(c, { l0: pt(xs - W * 0.07, yj), r0: pt(xs - W * 0.07 + t, yj), l1: pt(xs + W * 0.02, c.ch), r1: pt(xs + W * 0.02 + t, c.ch) })
  const flag = path(xs + W * 0.0, c.ch - hf).l(pt(W * 0.78, c.ch - hf), pt(W * 0.9, c.ch + c.osC), pt(W * 0.84, c.ch + c.osC)).c(pt(W * 0.8, c.ch), pt(W * 0.78, c.ch), pt(W * 0.72, c.ch)).l(pt(xs + W * 0.02, c.ch)).close()
  return fig(c, [bowl], [stem, flag, drop(c, bowl, 'end', pt(0.5, 1))])
}
const six = (c: Ctx): Drawn => {
  const W = FW(c) * 0.97, V = FV(c), H = FH(c), top = c.ch + c.osC, o = box(0, W, -c.osC, c.ch * 0.6), yl = o.cy
  const back = sk(W * 0.9, top - H * 0.5, { w: H * 0.95 }).curve(pt(W * 0.5, top - c.ch * 0.05), pt(V * 0.36, c.ch * 0.59), V * 0.36, yl, { w: V * 0.72 }).line(V * 0.36, o.cy - 4, { w: V * 0.72 }).done(c.flat(), c.flat(0))
  return fig(c, [ring(c, o, { V, H, lean: 0.4 }), back])
}
const nine = (c: Ctx): Drawn => { const d = six(c), W = FW(c) * 0.97; return { ...d, strokes: d.strokes.map((s) => rot180(s, W / 2, c.ch / 2)) } }
const seven = (c: Ctx): Drawn => {
  const W = FW(c), H = FH(c), hb = c.ch * 0.115, V = FV(c), d = slash(c, W * 0.25, -1, -c.osC * 0.4, W * 0.94, 1, c.ch - hb * 0.35, V * 0.86)
  const b = path(W * 0.0, c.ch - c.ch * 0.21).l(pt(W * 0.045, c.ch - c.ch * 0.21)).bend(pt(W * 0.1, c.ch - hb), pt(W * 0.27, c.ch - hb), 0.6).l(pt(W * 0.9, c.ch - hb), pt(W * 0.94, c.ch - hb * 0.35), pt(W * 0.94, c.ch), pt(W * 0.055, c.ch)).close()
  return fig(c, [], [d.k, b])
}
const eight = (c: Ctx): Drawn => {
  const W = FW(c) * 0.94, V = FV(c), H = FH(c), ym = c.ch * 0.53
  return fig(c, [ring(c, box(W * 0.07, W * 0.93, ym - H * 0.5, c.ch + c.osC), { V: V * 0.78, H, lean: 1.1 }), ring(c, box(0, W, -c.osC, ym + H * 0.5), { V: V * 0.95, H, lean: 1.1 })])
}

// ---- letters made of two ------------------------------------------------------------------

const ae = (c: Ctx): Drawn => {
  const a = ROMAN_LETTERS.a(c), x1 = c.w(c.xh * 0.68 + c.V * 0.62) - c.V * 1.02, we = c.w(c.xh * 0.76 + c.V * 0.36), e = eAt(c, x1, we)
  return set(c, { s: [a.strokes[0], a.strokes[2], ...e.s], k: a.contours!.slice(0, 1) }, [0, S(c) * round], [x1 + we, S(c) * round * 0.9])
}
const eAt = (c: Ctx, x: number, W: number) => {
  const o = box(x, x + W, -c.os, c.xh + c.os), a0 = (Math.asin((c.xh * 0.575 - c.H / 2 - o.cy) / o.ry) * 180) / Math.PI, s = arcs(c, o, [a0, 45, 90, 135, 180, 225, 270, 360 - apt(c, 14, 40)], { w0: c.V * 0.84, w1: c.H * 0.8 })
  return { s: [{ ...s, start: c.flat(0) }, bar(c, s.nodes[4].p.x, s.nodes[0].p.x + c.V * 0.36, s.nodes[0].p.y + c.H / 2)] }
}
const oe = (c: Ctx): Drawn => {
  const W = oWide(c) * 0.96, we = c.w(c.xh * 0.76 + c.V * 0.36), x = W - side(c)
  return set(c, { s: [ring(c, box(0, W, -c.os, c.xh + c.os)), ...eAt(c, x, we).s] }, [0, S(c) * round], [x + we, S(c) * round * 0.9])
}
const crossed = (c: Ctx, d: Drawn, o: { x0: number; x1: number; y0: number; y1: number }, t: number): Drawn => {
  const u = norm(pt(o.x1 - o.x0, o.y1 - o.y0)), n = pt((-u.y * t) / 2, (u.x * t) / 2), p = pt(o.x0, o.y0), q = pt(o.x1, o.y1)
  return { ...d, contours: [...(d.contours ?? []), cw(path(p.x + n.x, p.y + n.y).l(add(q, n), sub(q, n), sub(p, n)).close())] }
}
const oslash = (c: Ctx): Drawn => { const W = oWide(c), e = c.xh * 0.09; return crossed(c, ROMAN_LETTERS.o(c), { x0: W * 0.06, x1: W * 0.94, y0: -e, y1: c.xh + e }, c.H * 0.95) }
const Oslash = (c: Ctx): Drawn => { const W = OW(c), e = c.ch * 0.05; return crossed(c, ROMAN_LETTERS.O(c), { x0: W * 0.1, x1: W * 0.9, y0: -e, y1: c.ch + e }, CH(c)) }
const barred = (d: Drawn, k: Contour | Stroke): Drawn => ('nodes' in k ? { ...d, strokes: [...d.strokes, k] } : { ...d, contours: [...(d.contours ?? []), k] })
const lslash = (c: Ctx): Drawn => { const e = c.w(c.xh * 0.15); return crossed(c, ROMAN_LETTERS.l(c), { x0: c.V / 2 - e - c.V * 0.4, x1: c.V / 2 + e + c.V * 0.4, y0: c.asc * 0.4, y1: c.asc * 0.6 }, c.H * 1.15) }
const Lslash = (c: Ctx): Drawn => { const V = CV(c), e = c.w(c.ch * 0.15); return crossed(c, ROMAN_LETTERS.L(c), { x0: V / 2 - e - V * 0.35, x1: V / 2 + e * 1.4 + V * 0.35, y0: c.ch * 0.38, y1: c.ch * 0.64 }, CH(c) * 1.1) }
const dcroat = (c: Ctx): Drawn => { const W = bellyW(c); return barred(ROMAN_LETTERS.d(c), bar(c, W - c.V - c.w(c.xh * 0.26), W + c.w(c.xh * 0.1), lerp(c.xh, c.asc, 0.52), c.H * 0.95)) }
const Eth = (c: Ctx): Drawn => { const V = CV(c); return barred(ROMAN_LETTERS.D(c), bar(c, -serifOf(c).e, V + c.w(c.ch * 0.24), c.ch * 0.515, CH(c))) }
const thorn = (c: Ctx): Drawn => {
  const W = bellyW(c), x0 = c.V / 2
  return set(c, { s: [belly(c, x0, W)], k: [tall(c, x0, c.dsc, c.asc, both)] }, [0, S(c)], [W, S(c) * round])
}
const Thorn = (c: Ctx): Drawn => {
  const V = CV(c), H = CH(c), W = c.w(c.ch * 0.63 + c.V * 0.58), y0 = c.ch * 0.2, y1 = c.ch * 0.77, o = { cx: W - (y1 - y0) * 0.6 - c.V * 0.3, cy: (y0 + y1) / 2, rx: (y1 - y0) * 0.6 + c.V * 0.3, ry: (y1 - y0) / 2 }
  const s = arcs(c, o, [90, 45, 0, -45, -90], { V: V * c.p.roundComp, H, lean: 0 }), l = (y: number) => bar(c, V / 2, o.cx + 2, y, H)
  return set(c, { s: [s, l(y1 - H / 2), l(y0 + H / 2)], k: [post(c, V / 2, 0, c.ch, V, both, both)] }, [0, SC(c)], [W, SC(c) * round])
}
const eth = (c: Ctx): Drawn => {
  const W = oWide(c), V = side(c), o = box(0, W, -c.os, c.xh + c.os), x = W - V / 2
  const up = sk(x, o.cy - 4, { w: V }).line(x, o.cy + c.xh * 0.06, { w: V }).curve(pt(x, c.xh * 0.98), pt(W * 0.62, c.asc * 0.94), W * 0.2, c.asc + c.os - c.H * 0.5, { w: c.H }).done(c.flat(0), c.flat())
  return set(c, { s: [ring(c, o), up], k: crossed(c, { strokes: [], left: 'round', right: 'round' }, { x0: W * 0.3, x1: W * 0.9, y0: lerp(c.xh, c.asc, 0.36), y1: lerp(c.xh, c.asc, 0.86) }, c.H * 0.95).contours }, [0, S(c) * round], [W, S(c) * round])
}
const germandbls = (c: Ctx): Drawn => {
  const V = c.V, x = V / 2, W = c.w(c.xh * 0.86 + V * 0.62), top = c.asc + c.os, xr = W * 0.88, rx = (xr - 0) / 2, ym = c.xh * 0.94
  const arch = arcs(c, { cx: rx, cy: top - c.asc * 0.25, rx, ry: c.asc * 0.25 }, [180, 135, 90, 45, 0], { V, lean: 0, w1: V * 0.84 }), st = goes(from(x, 0, V, arch, c.flat(0)), pt(W * 0.52, ym), c.H * 1.1, c.asc * 0.09, pt(W * 0.1, c.xh * 0.06))
  const o = box(W * 0.24, W, -c.os, ym + c.H * 0.55), low = arcs(c, o, [90, 45, 0, -45, -90, -apt(c, 150, 138)], { V: V * 1.04, lean: 0.3, w1: neck(c) })
  return set(c, { s: [st, low], k: [endSerif(c, x, 0, 'b', { l: 1, r: inner(c, W * 0.3) * 0.7 }), drop(c, low, 'end', pt(0.4, 1), 0.9)] }, [0, S(c)], [W, S(c) * round])
}
const AE = (c: Ctx): Drawn => {
  const V = CV(c), H = CH(c), xs = c.w(c.ch * 0.62) + V * 0.4, W = xs + c.w(c.ch * 0.6 + c.V * 0.1), l = slash(c, 0, -1, 0, xs + V * 0.1, 0, c.ch, thinD(c, H), { l: 0.85, r: 0.8 }), yb = c.ch * 0.31
  return set(c, { s: [bar(c, l.at(yb), xs, yb, H)], k: [l.k, post(c, xs, 0, c.ch, V, { l: 0.9 }), arm(c, xs - V * 0.35, W * 0.965, c.ch, H, 1, c.ch * 0.21, -H * 0.1), arm(c, xs, W, 0, H, -1, c.ch * 0.245, H * 0.7), midArm(c, xs, lerp(xs, W, 0.68), c.ch * 0.52, H, c.ch * 0.105)] }, [0, SC(c) * 0.68], [W, SC(c) * 0.42])
}
const OE = (c: Ctx): Drawn => {
  const V = CV(c), H = CH(c), w = OW(c) * 0.92, xs = w * 0.72, W = xs + c.w(c.ch * 0.62 + c.V * 0.1), o = { cx: w / 2, cy: c.ch / 2, rx: w / 2, ry: c.ch / 2 }
  const half = arcs(c, o, [90, 135, 180, 225, 270], { V: V * c.p.roundComp, H, lean: 0 }), l = (y: number) => bar(c, o.cx - 2, xs, y, H)
  return set(c, { s: [half, l(c.ch - H / 2), l(H / 2)], k: [post(c, xs, 0, c.ch, V), arm(c, xs, W * 0.97, c.ch, H, 1, c.ch * 0.21, -H * 0.1), arm(c, xs, W, 0, H, -1, c.ch * 0.245, H * 0.7), midArm(c, xs, lerp(xs, W, 0.68), c.ch * 0.52, H, c.ch * 0.105)] }, [0, SC(c) * round], [W, SC(c) * 0.42])
}

// ---- signs --------------------------------------------------------------------------------

/** Comma: a dot with a tail that curls down to the left. `yTop` its top. */
const comma = (x: number, yTop: number, d: number): Contour => {
  const y = yTop - d / 2, r = d / 2, k = r * 0.5523
  return path(x - r, y).c(pt(x - r, y + k), pt(x - k, y + r), pt(x, y + r)).c(pt(x + k * 1.05, y + r), pt(x + r * 1.08, y + k * 0.7), pt(x + r * 1.08, y - r * 0.12)).c(pt(x + r * 1.08, y - d * 0.8), pt(x + r * 0.35, y - d * 1.2), pt(x - r * 0.72, y - d * 1.5)).l(pt(x - r * 0.86, y - d * 1.36)).c(pt(x - r * 0.1, y - d * 1.08), pt(x + r * 0.32, y - d * 0.8), pt(x + r * 0.3, y - r * 0.92)).c(pt(x - r * 0.45, y - r * 1.12), pt(x - r, y - r * 0.62), pt(x - r, y)).done()
}
const D = (c: Ctx) => dotSize(c) * 0.98
const signs = (k: Contour[], s: Stroke[] = [], sd: 'round' | 'open' | 'stem' = 'round'): Drawn => ({ strokes: s, contours: k, left: sd, right: sd })
const turned = (ct: Contour, c: Ctx, d: number) => rotContour(ct, 0, c.ch - d * 0.98)
const pip = (x: number, y: number, d: number) => oval(x, y, d / 2, d / 2)
const pair = (c: Ctx) => D(c) * 1.02 + c.w(c.xh * 0.13)
const slid = (ct: Contour, dx: number): Contour => mapContour(ct, (p) => pt(p.x + dx, p.y))
const bang = (c: Ctx): Contour[] => {
  const d = D(c), yb = d + c.ch * 0.1, r = c.V * 0.62, y = c.ch + c.osC - r, b = c.V * 0.13
  return [pip(0, d / 2 - c.os, d), path(-r, y).c(pt(-r, y + r * 0.55), pt(-r * 0.55, y + r), pt(0, y + r)).c(pt(r * 0.55, y + r), pt(r, y + r * 0.55), pt(r, y)).c(pt(r, lerp(y, yb, 0.35)), pt(b * 1.6, lerp(y, yb, 0.65)), pt(b, yb)).l(pt(-b, yb)).c(pt(-b * 1.6, lerp(y, yb, 0.65)), pt(-r, lerp(y, yb, 0.35)), pt(-r, y)).done()]
}
const ask = (c: Ctx): { s: Stroke; k: Contour[]; x: number } => {
  const d = D(c), W = c.w(c.ch * 0.44 + c.V * 0.5), top = c.ch + c.osC, o = box(0, W, top - c.ch * 0.52, top), x = W * 0.42
  const s = goes(arcs(c, o, [apt(c, 172, 158), 90, 45, -10], { V: c.V * 1.04, lean: 0.4, w0: neck(c) }), pt(x, d + c.ch * 0.1), c.H * 0.95, c.ch * 0.13, pt(0, c.ch * 0.17))
  return { s: { ...s, smooth: true, end: c.flat(0) }, k: [drop(c, s, 'start', pt(0.5, -1)), pip(x, d / 2 - c.os, d)], x }
}
const flipped = (c: Ctx, k: Contour[], s: Stroke[] = [], x = 0): Drawn => signs(k.map((ct) => rotContour(ct, x, c.xh / 2)), s.map((q) => rot180(q, x, c.xh / 2)))

const dollar = (c: Ctx): Drawn => {
  const W = c.w(c.ch * 0.54 + c.V * 0.5), g = esses(c, W, -c.osC, c.ch + c.osC, FV(c), FH(c), c.ch * 0.25), e = c.ch * 0.09, x = W * 0.485, t = c.H * 0.95
  return { ...signs(g.contours!, g.strokes.map((s) => ({ ...s, smooth: true }))), strokes: [...g.strokes.map((s) => ({ ...s, smooth: true })), { nodes: [{ p: pt(x, -e), w: t }, { p: pt(x, c.ch + e), w: t }], segs: [{ kind: 'L' }], start: c.flat(0), end: c.flat(0) }] }
}
const cent = (c: Ctx): Drawn => {
  const d = ROMAN_LETTERS.c(c), W = c.w(c.xh * 0.79 + c.V * 0.36), e = c.xh * 0.17, t = c.H * 0.95
  return barred(d, { nodes: [{ p: pt(W * 0.53, -e), w: t }, { p: pt(W * 0.53, c.xh + e), w: t }], segs: [{ kind: 'L' }], start: c.flat(0), end: c.flat(0) })
}
const yen = (c: Ctx): Drawn => { const d = ROMAN_LETTERS.Y(c), W = c.w(c.ch * 0.84 + c.V * 0.5); return [0.33, 0.19].reduce((q, y) => barred(q, bar(c, W * 0.2, W * 0.8, c.ch * y, c.H * 0.95)), d) }
const sterling = (c: Ctx): Drawn => {
  const W = FW(c) * 1.06, V = FV(c), H = FH(c), xs = W * 0.37, top = c.ch + c.osC, o = box(xs - V / 2, W * 0.95, top - c.ch * 0.5, top), hk = crook(c, o, 180, 90 - apt(c, 44, 58), V, H, neck(c)), hb = H * 1.7
  const st: Stroke = { ...from(xs, c.ch * 0.4, V, hk, c.flat()) }, low = sk(xs, c.ch * 0.42, { w: V }).curve(pt(xs, c.ch * 0.2), pt(xs - W * 0.06, hb), W * 0.05, hb * 0.55, { w: H }).done(c.flat(0), c.flat())
  return signs([arm(c, W * 0.0, W, 0, hb, -1, c.ch * 0.2, H * 0.4), drop(c, st, 'end', pt(-0.4, -1))], [{ ...st, smooth: true }, { ...low, smooth: true }, bar(c, W * 0.1, W * 0.68, c.ch * 0.46, H)], 'open')
}
const euro = (c: Ctx): Drawn => {
  const W = c.w(c.ch * 0.8 + c.V * 0.3), x = c.w(c.ch * 0.07), s = arcs(c, box(x, W, -c.osC, c.ch + c.osC), [apt(c, 40, 52), 90, 135, 180, 225, 270, 360 - apt(c, 30, 46)], { V: CV(c), w0: c.H * 1.2, w1: c.H })
  return signs([spur(c, s, 'start', W * 0.96, c.ch + c.osC * 0.6, c.ch * 0.26)], [{ ...s, smooth: true }, bar(c, 0, W * 0.66, c.ch * 0.59, c.H * 0.95), bar(c, 0, W * 0.6, c.ch * 0.43, c.H * 0.95)], 'open')
}
const ampersand = (c: Ctx): Drawn => {
  const V = CV(c), H = CH(c), W = c.w(c.ch * 1.02 + c.V * 0.55), top = c.ch + c.osC - H * 0.45, bot = -c.osC + H * 0.5, xa = W * 0.86, ya = c.ch * 0.565
  const s = sk(xa, ya, { w: H * 0.92 })
    .curve(pt(W * 0.79, c.ch * 0.24), pt(W * 0.6, bot), W * 0.33, bot, { w: H * 1.45 })
    .curve(pt(W * 0.15, bot), pt(V * 0.52, c.ch * 0.08), V * 0.52, c.ch * 0.225, { w: V * 0.98 })
    .curve(pt(V * 0.52, c.ch * 0.4), pt(W * 0.27, c.ch * 0.47), W * 0.4, c.ch * 0.545, { w: H * 1.15 })
    .curve(pt(W * 0.52, c.ch * 0.61), pt(W * 0.575, c.ch * 0.7), W * 0.575, c.ch * 0.815, { w: V * 0.62 })
    .curve(pt(W * 0.575, c.ch * 0.93), pt(W * 0.51, top), W * 0.425, top, { w: H * 0.9 })
    .curve(pt(W * 0.32, top), pt(W * 0.255, c.ch * 0.93), W * 0.255, c.ch * 0.8, { w: V * 0.6 })
    .curve(pt(W * 0.255, c.ch * 0.63), pt(W * 0.42, c.ch * 0.42), W * 0.56, c.ch * 0.26, { w: V })
    .curve(pt(W * 0.68, c.ch * 0.12), pt(W * 0.8, H * 0.55), W * 0.99, H * 0.62, { w: H * 0.95 })
    .done(c.flat(0), c.flat())
  return set(c, { s: [s], k: [limb(c, { l0: pt(xa - H * 0.72, ya - H * 1.2), r0: pt(xa + H * 0.28, ya - H * 1.2), l1: pt(xa - H * 0.35, c.ch * 0.62), r1: pt(xa + H * 0.65, c.ch * 0.62) }, {}, { l: 1.35, r: 0.8 })] }, [0, SC(c) * round], [W, SC(c) * 0.4])
}

const section = (c: Ctx): Drawn => {
  const W = c.w(c.xh * 0.62 + c.V * 0.5), top = c.ch + c.osC, bot = c.dsc * 0.6, up = esses(c, W, lerp(bot, top, 0.32), top, c.V * 0.8, c.H, 0).strokes[0]
  const k = drop(c, up, 'start', pt(0.2, -1), 0.85), q: Stroke = { ...up, nodes: up.nodes.slice(0, -1), segs: up.segs.slice(0, -1), smooth: true }, m = [W * 0.49, (top + bot) / 2] as const
  return signs([k, rotContour(k, ...m)], [q, rot180(q, ...m)])
}

// ---- brackets, quotes and marks: thin where the pen turns, as heavy as the text where it runs ----

const mirrored = (ct: Contour) => cw(mapContour(ct, (p) => pt(-p.x, p.y)))
const heavy = (c: Ctx, f = 0.6) => lerp(c.H, c.V, f)
const span = (c: Ctx) => { const t = Math.max(c.asc, c.ch + c.osC * 2), b = c.dsc * 0.88; return { t, b, m: (t + b) / 2 } }
const paren = (c: Ctx): Contour => {
  const { t, b, m } = span(c), h = (t - b) / 2, W = c.w(c.xh * 0.3) + c.V * 0.35, T = heavy(c, 0.85), e = c.H * 0.55
  return path(W, t).c(pt(W * 0.36, t - h * 0.32), pt(0, m + h * 0.44), pt(0, m)).c(pt(0, m - h * 0.44), pt(W * 0.36, b + h * 0.32), pt(W, b)).l(pt(W + e, b + e)).c(pt(W * 0.42 + T * 0.72, b + h * 0.36), pt(T, m - h * 0.42), pt(T, m)).c(pt(T, m + h * 0.42), pt(W * 0.42 + T * 0.72, t - h * 0.36), pt(W + e, t - e)).close()
}
const square = (c: Ctx): Contour => {
  const { t, b } = span(c), w = heavy(c, 0.55), W = w + c.w(c.xh * 0.24), H = c.H * 0.95
  return cw(path(0, b).l(pt(W, b), pt(W, b + H), pt(w, b + H), pt(w, t - H), pt(W, t - H), pt(W, t), pt(0, t)).close())
}
const curly = (c: Ctx): Stroke[] => {
  const { t, b, m } = span(c), w = heavy(c, 0.62), x1 = c.w(c.xh * 0.17) + w * 0.5, x2 = x1 + c.w(c.xh * 0.2) + w * 0.4, r = (t - b) * 0.15, y = t - c.H * 0.45
  const up: Stroke = { ...sk(x2, y, { w: c.H * 0.85 }).curve(pt(lerp(x1, x2, 0.3), y), pt(x1, y - r * 0.4), x1, y - r, { w }).line(x1, m + r * 1.05, { w }).curve(pt(x1, m + r * 0.42), pt(x1 * 0.72, m), 0, m, { w: c.H * 0.7 }).done(c.flat(), c.flat(0)), smooth: true }
  return [up, { ...up, nodes: up.nodes.map((n) => ({ ...n, p: pt(n.p.x, 2 * m - n.p.y) })), segs: up.segs.map((g) => (g.kind === 'C' ? { ...g, c1: pt(g.c1.x, 2 * m - g.c1.y), c2: pt(g.c2.x, 2 * m - g.c2.y) } : g)) }]
}
const flop = (s: Stroke): Stroke => ({ ...s, nodes: s.nodes.map((n) => ({ ...n, p: pt(-n.p.x, n.p.y) })), segs: s.segs.map((g) => (g.kind === 'C' ? { ...g, c1: pt(-g.c1.x, g.c1.y), c2: pt(-g.c2.x, g.c2.y) } : g)) })
const guil = (c: Ctx, dx = 0): Contour => {
  const y = c.xh * 0.47, h = c.xh * 0.26 + c.V * 0.06, wd = h * 0.86, tv = heavy(c, 0.62) * 1.1, te = tv * 0.62, X = dx, kx = X + wd * 0.44
  return path(X, y).bend(pt(kx, y + h * 0.4), pt(X + wd, y + h)).l(pt(X + wd + te, y + h)).bend(pt(kx + tv * 0.9, y + h * 0.4), pt(X + tv, y)).bend(pt(kx + tv * 0.9, y - h * 0.4), pt(X + wd + te, y - h)).l(pt(X + wd, y - h)).bend(pt(kx, y - h * 0.4), pt(X, y)).done()
}
const guils = (c: Ctx): Contour[] => [guil(c), guil(c, (c.xh * 0.26 + c.V * 0.06) * 0.72 + heavy(c) * 0.75)]
const star = (c: Ctx): Contour[] => {
  const R = c.w(c.xh * 0.26) + c.V * 0.36, r = c.V * 0.26 + c.H * 0.3, b = c.H * 0.24, y = c.ch - R
  const petal = path(-b, 0).c(pt(-b, R * 0.35), pt(-r, R * 0.45), pt(-r, R - r)).c(pt(-r, R - r * 0.45), pt(-r * 0.55, R), pt(0, R)).c(pt(r * 0.55, R), pt(r, R - r * 0.45), pt(r, R - r)).c(pt(r, R * 0.45), pt(b, R * 0.35), pt(b, 0)).close()
  return [0, 72, 144, 216, 288].map((a) => { const s = Math.sin((a * Math.PI) / 180), k = Math.cos((a * Math.PI) / 180); return mapContour(petal, (p) => pt(p.x * k - p.y * s, y + p.x * s + p.y * k)) })
}
const straight = (x0: number, y0: number, x1: number, y1: number, w: number, c: Ctx): Stroke => ({ nodes: [{ p: pt(x0, y0), w }, { p: pt(x1, y1), w }], segs: [{ kind: 'L' }], start: c.flat(0), end: c.flat(0) })
const hash = (c: Ctx): Drawn => {
  const W = c.w(c.ch * 0.56 + c.V * 0.4), h = c.ch * 0.96, sl = W * 0.09, w = heavy(c, 0.3), t = c.H * 0.95
  return { strokes: [straight(W * 0.32 - sl, 0, W * 0.32 + sl, h, w, c), straight(W * 0.68 - sl, 0, W * 0.68 + sl, h, w, c), bar(c, sl * 0.6, W, h * 0.66, t), bar(c, 0, W - sl * 0.6, h * 0.34, t)], left: 'diag', right: 'diag' }
}
const percent = (c: Ctx): Drawn => {
  const W = c.w(c.ch * 0.82 + c.V * 1.1), w = W * 0.37, h = c.ch * 0.47, pen = { V: heavy(c, 0.62), H: c.H * 0.85, lean: 0.5 }
  return signs([], [{ ...ring(c, box(0, w, c.ch - h + c.osC, c.ch + c.osC), pen), smooth: true }, { ...ring(c, box(W - w, W, -c.osC, h - c.osC), pen), smooth: true }, straight(W * 0.2, 0, W * 0.8, c.ch, c.H * 0.85, c)])
}
const pilcrow = (c: Ctx): Drawn => {
  const W = c.w(c.ch * 0.56 + c.V * 0.6), w = heavy(c, 0.42), b = c.dsc * 0.7, xi = W * 0.62, m = c.ch * 0.42, y = (c.ch + m) / 2, ry = (c.ch - m) / 2, k = 0.5523, H = c.H * 0.95
  const lobe = path(xi, c.ch).c(pt(xi * (1 - k), c.ch), pt(0, y + ry * k), pt(0, y)).c(pt(0, y - ry * k), pt(xi * (1 - k), m), pt(xi, m)).close(), post2 = (x: number) => cw(path(x - w / 2, b).l(pt(x + w / 2, b), pt(x + w / 2, c.ch), pt(x - w / 2, c.ch)).close())
  return { ...signs([lobe, post2(xi), post2(W - w / 2)], [bar(c, xi, W, c.ch - H / 2, H)]), right: 'stem' }
}
const at = (c: Ctx): Drawn => {
  const W = c.w(c.ch * 1.12 + c.V * 0.8), b = c.dsc * 0.66, t = c.ch + c.osC, V = heavy(c, 0.66), H = c.H * 0.88, o = box(0, W, b, t), R = W - V / 2
  const ih = c.xh * 0.84, iw = W * 0.37, y0 = o.cy - ih / 2, x0 = W * 0.27, xs = x0 + iw - V * 0.42, turn = -c.H * 0.1
  const round2 = arcs(c, o, [0, 45, 90, 135, 180, 225, 270, 305], { V, H, lean: 0.4, w1: H * 1.05 }), a = round2.nodes[0]
  const s: Stroke = {
    ...round2, start: c.flat(0), smooth: true,
    nodes: [{ p: pt(xs, y0 + ih), w: V }, { p: pt(xs, y0 + ih * 0.24), w: V }, { p: pt(xs + W * 0.115, y0 + turn), w: H * 1.15 }, ...round2.nodes],
    segs: [{ kind: 'L' }, { kind: 'C', c1: pt(xs, y0 + ih * 0.08), c2: pt(xs + W * 0.05, y0 + turn) }, { kind: 'C', c1: pt(xs + W * 0.21, y0 + turn), c2: pt(R, lerp(a.p.y, y0, 0.72)) }, ...round2.segs],
  }
  return signs([], [{ ...ring(c, box(x0, x0 + iw, y0 - c.os * 0.5, y0 + ih + c.os * 0.5), { V, H, lean: 0.8 }), smooth: true }, s])
}

// ---- small copies -------------------------------------------------------------------------

const small = (c: Ctx, f: number, w: number) => resolve({ ...c.p, xHeight: c.xh * f, capHeight: c.ch * f, ascender: c.asc * f, descender: c.dsc * f, weight: c.V * w, contrast: c.p.contrast * 0.8 })
const placed = (m: Ctx, d: Drawn, dx: number, dy: number): Contour[] => [...d.strokes.flatMap((s) => expandStroke(s, m.pen)), ...(d.contours ?? [])].map((ct) => mapContour(ct, (p) => pt(p.x + dx, p.y + dy)))
const wide = (k: Contour[]) => { const xs = k.flatMap((ct) => ct.map((g) => g.p0.x)); return [Math.min(...xs), Math.max(...xs)] }
const ordinal = (c: Ctx, id: 'a' | 'o'): Drawn => {
  const m = small(c, 0.6, 0.64), y = c.ch - m.xh, k = placed(m, ROMAN_LETTERS[id](m), 0, y), [x0, x1] = wide(k)
  return signs(k, [bar(c, x0, x1, y - m.xh * 0.26, m.H * 1.05)], 'open')
}
const circled = (c: Ctx, id: 'C' | 'R', f: number): Drawn => {
  const R = c.ch / 2 + c.osC + c.V * 0.1, t = Math.max(c.H * 0.7, 12), m = small(c, f, f * 1.12), k = placed(m, ROMAN_LETTERS[id](m), 0, c.ch / 2 - m.ch / 2), [x0, x1] = wide(k)
  return signs(k.map((ct) => slid(ct, R - (x0 + x1) / 2)), [{ ...ring(c, box(0, 2 * R, c.ch / 2 - R, c.ch / 2 + R), { V: t, H: t, lean: 0 }), smooth: true }])
}
const trademark = (c: Ctx): Drawn => {
  const m = small(c, 0.42, 0.5), y = c.ch - m.ch, T = placed(m, ROMAN_LETTERS.T(m), 0, y), M = placed(m, ROMAN_LETTERS.M(m), 0, y), [, r] = wide(T), [l] = wide(M)
  return signs([...T, ...M.map((ct) => slid(ct, r - l + m.V * 0.6))], [], 'open')
}

export const ROMAN: Record<string, (c: Ctx) => Drawn> = {
  ...ROMAN_LETTERS,
  zero, one, two, three, four, five, six, seven, eight, nine,
  ae, oe, oslash, Oslash, lslash, Lslash, dcroat, Eth, Dcroat: Eth, thorn, Thorn, eth, germandbls, AE, OE,
  period: (c) => signs([pip(0, D(c) / 2 - c.os, D(c))]),
  comma: (c) => signs([comma(0, D(c) - c.os, D(c))]),
  colon: (c) => signs([pip(0, D(c) / 2 - c.os, D(c)), pip(0, c.xh - D(c) / 2, D(c))]),
  semicolon: (c) => signs([comma(0, D(c) - c.os, D(c)), pip(0, c.xh - D(c) / 2, D(c))]),
  ellipsis: (c) => signs([0, 1, 2].map((i) => pip(i * (D(c) + c.w(c.xh * 0.22)), D(c) / 2 - c.os, D(c)))),
  periodcentered: (c) => signs([pip(0, c.xh * 0.5, D(c))]),
  exclam: (c) => signs(bang(c), [], 'stem'), exclamdown: (c) => ({ ...flipped(c, bang(c)), left: 'stem', right: 'stem' }),
  question: (c) => { const q = ask(c); return signs(q.k, [q.s]) }, questiondown: (c) => { const q = ask(c); return flipped(c, q.k, [q.s], q.x) },
  quoteright: (c) => signs([comma(0, c.ch, D(c))], [], 'open'), quotedblright: (c) => signs([comma(0, c.ch, D(c)), comma(pair(c), c.ch, D(c))], [], 'open'),
  quoteleft: (c) => signs([turned(comma(0, c.ch, D(c)), c, D(c))], [], 'open'), quotedblleft: (c) => { const k = turned(comma(0, c.ch, D(c)), c, D(c)); return signs([k, slid(k, pair(c))], [], 'open') },
  quotesinglbase: (c) => signs([comma(0, D(c) - c.os, D(c))]), quotedblbase: (c) => signs([comma(0, D(c) - c.os, D(c)), comma(pair(c), D(c) - c.os, D(c))]),
  parenleft: (c) => ({ ...signs([paren(c)]), right: 'open' }), parenright: (c) => ({ ...signs([mirrored(paren(c))]), left: 'open' }),
  bracketleft: (c) => ({ ...signs([square(c)]), left: 'stem', right: 'open' }), bracketright: (c) => ({ ...signs([mirrored(square(c))]), left: 'open', right: 'stem' }),
  braceleft: (c) => signs([], curly(c), 'open'), braceright: (c) => signs([], curly(c).map(flop), 'open'),
  guilsinglleft: (c) => signs([guil(c)], [], 'open'), guilsinglright: (c) => signs([mirrored(guil(c))], [], 'open'), guillemetleft: (c) => signs(guils(c), [], 'open'), guillemetright: (c) => signs(guils(c).map(mirrored), [], 'open'),
  asterisk: (c) => signs(star(c), [], 'open'), numbersign: hash, percent, paragraph: pilcrow, at,
  dollar, cent, yen, sterling, euro, ampersand, section,
  ordfeminine: (c) => ordinal(c, 'a'), ordmasculine: (c) => ordinal(c, 'o'), copyright: (c) => circled(c, 'C', 0.52), registered: (c) => circled(c, 'R', 0.5), trademark,
}
