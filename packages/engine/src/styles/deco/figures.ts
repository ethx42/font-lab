import { type Contour, pt } from '../../geometry'
import type { Ctx } from '../../params'
import type { Drawn } from '../../glyphs/types'
import { type Curve, type Dk, dk, P, X, circ, hl, vl, ln, pol, poly, rot } from './kit'
import { fc, hc, out, ringPart, thru, toward } from './solid'

/** Tabular figures: one advance per master, ink centred. */
const fig = (k: Dk, cs: Contour[]): Drawn => out(k, cs, 'round', 'round', { advance: Math.round(figW(k) + k.sb * 1.25), center: true })
export const figW = (k: Dk) => k.w(k.H * 0.5 + k.S * 0.75)

/** Horizontal stadium loop: half rings left and right (eccentric inner circles keep the side walls at Sr), flat bars of thickness T. */
const loop = (k: Dk, x0: number, x1: number, yb: number, yt: number) => {
  const ro = (yt - yb) / 2, yc = (yt + yb) / 2, ri = ro - k.T, e = k.Sr - k.T
  const cl = pt(x0 + ro, yc), cr = pt(x1 - ro, yc), il = pt(cl.x + e, yc), ir = pt(cr.x - e, yc)
  return { ro, ri, yc, yb, yt, cl, cr, il, ir, Ol: circ(cl, ro), Or: circ(cr, ro), Il: circ(il, ri), Ir: circ(ir, ri), hl: pt(x0 + k.Sr / 2, yc), hr: pt(x1 - k.Sr / 2, yc) }
}
type Loop = ReturnType<typeof loop>
const capTop = (k: Dk, L: Loop, u: Curve) =>
  P(X(L.Ol, u, L.hl)).A(L.cl, pt(L.cl.x, L.yt), false).L(pt(L.cr.x, L.yt)).A(L.cr, X(L.Or, u, L.hr), false).on(u, X(L.Ir, u, L.hr)).A(L.ir, pt(L.ir.x, L.yt - k.T), true).L(pt(L.il.x, L.yt - k.T)).A(L.il, X(L.Il, u, L.hl), true).onZ(u)
const capBot = (k: Dk, L: Loop, d: Curve) =>
  P(X(L.Ol, d, L.hl)).on(d, X(L.Il, d, L.hl)).A(L.il, pt(L.il.x, L.yb + k.T), true).L(pt(L.ir.x, L.yb + k.T)).A(L.ir, X(L.Ir, d, L.hr), true).on(d, X(L.Or, d, L.hr)).A(L.cr, pt(L.cr.x, L.yb), false).L(pt(L.cl.x, L.yb)).AZ(L.cl, false)

export const drawZero = (c: Ctx): Drawn => {
  const k = dk(c), W = figW(k), r = W / 2, h = hc(k, W / 2, k.H / 2, 1), yt = k.H - r, yb = r
  const top = P(X(vl(0), h.u, pt(0, k.H / 2))).L(pt(0, yt)).A(pt(r, yt), pt(W, yt), false, 2).L(X(vl(W), h.u, pt(W, k.H / 2))).on(h.u, X(vl(W - k.Sr), h.u, pt(W - k.Sr, k.H / 2))).L(pt(W - k.Sr, yt)).A(pt(r, yt), pt(k.Sr, yt), true, 2).L(X(vl(k.Sr), h.u, pt(k.Sr, k.H / 2))).onZ(h.u)
  const bot = P(X(vl(0), h.d, pt(0, k.H / 2))).on(h.d, X(vl(k.Sr), h.d, pt(k.Sr, k.H / 2))).L(pt(k.Sr, yb)).A(pt(r, yb), pt(W - k.Sr, yb), true, 2).L(X(vl(W - k.Sr), h.d, pt(W - k.Sr, k.H / 2))).on(h.d, X(vl(W), h.d, pt(W, k.H / 2))).L(pt(W, yb)).A(pt(r, yb), pt(0, yb), false, 2).Z()
  return fig(k, [top, bot])
}

export const drawOne = (c: Ctx): Drawn => {
  const k = dk(c), S = k.S * 1.02, fw = k.S * 0.95, x1 = fw + k.g
  const stem = poly([pt(x1, 0), pt(x1, k.H), pt(x1 + S, k.H), pt(x1 + S, 0)], k.rr)
  const flag = poly([pt(x1 - k.g, k.H), pt(x1 - k.g, k.H - fw), pt(x1 - k.g - fw, k.H - fw)], k.rr * 0.5)
  return fig(k, [flag, stem])
}

export const drawTwo = (c: Ctx): Drawn => {
  const k = dk(c), W = figW(k), r = W / 2, ctr = pt(r, k.H - r), ri = r - k.Sr, rm = (r + ri) / 2
  const h = hc(k, W - k.Sr / 2, ctr.y, -1), b = hc(k, W / 2, k.T, 1), wd = k.Sr * 1.1
  const arc = ringPart(ctr, r, ri, h.u, pol(ctr, rm, 0), hl(ctr.y), pol(ctr, rm, 180), 2)
  const eA = thru(pt(W, ctr.y), pt(wd, k.T)), eB = thru(pt(W - k.Sr, ctr.y), pt(0, k.T))
  const dg = P(X(eB, h.d, pt(W - k.Sr, ctr.y))).on(h.d, X(eA, h.d, pt(W, ctr.y))).L(X(eA, b.u, pt(wd, k.T))).on(b.u, X(eB, b.u, pt(0, k.T))).Z()
  const bar = P(pt(0, 0), k.rr).L(X(vl(0), b.d, pt(0, k.T))).on(b.d, X(vl(W), b.d, pt(W, k.T))).L(pt(W, 0), k.rr).Z()
  return fig(k, [arc, dg, bar])
}

/** 3: the right half of an 8 with bars running to the left terminals. */
export const drawThree = (c: Ctx): Drawn => {
  const k = dk(c), W = figW(k), { T, H } = k, ym = H * 0.53, xt = W * 0.06, xm = W * 0.3
  const up = loop(k, W - 2 * ((H - ym + T / 2) / 2) - W * 0.1, W - W * 0.04, ym - T / 2, H), lo = loop(k, W - 2 * ((ym + T / 2) / 2) - W * 0.12, W, 0, ym + T / 2)
  const cu = hc(k, up.cr.x, up.yc, 1), cl = hc(k, lo.cr.x, lo.yc, -1)
  const waist = X(up.Or, lo.Or, pt(W, ym))
  const top = P(pt(xt, H), k.rr).L(pt(up.cr.x, H)).A(up.cr, X(up.Or, cu.u, up.hr), false).on(cu.u, X(up.Ir, cu.u, up.hr)).A(up.ir, pt(up.ir.x, H - T), true).L(pt(xt, H - T), k.rr).Z()
  const mid = P(pt(xm, ym + T / 2), k.rr * 0.5).L(pt(up.ir.x, ym + T / 2)).A(up.ir, X(up.Ir, cu.d, up.hr), true).on(cu.d, X(up.Or, cu.d, up.hr)).A(up.cr, waist, false).A(lo.cr, X(lo.Or, cl.u, lo.hr), false).on(cl.u, X(lo.Ir, cl.u, lo.hr)).A(lo.ir, pt(lo.ir.x, ym - T / 2), true).L(pt(xm, ym - T / 2), k.rr * 0.5).Z()
  const bot = P(pt(xt, 0), k.rr).L(pt(xt, T), k.rr).L(pt(lo.ir.x, T)).A(lo.ir, X(lo.Ir, cl.d, lo.hr), true).on(cl.d, X(lo.Or, cl.d, lo.hr)).A(lo.cr, pt(lo.cr.x, 0), false).Z()
  return fig(k, [top, mid, bot])
}

export const drawFour = (c: Ctx): Drawn => {
  const k = dk(c), W = figW(k) * 1.04, { S, T, H } = k, yb = H * 0.2, xs = W - S
  const c1 = hc(k, W / 2, yb + T, 1), c2 = hc(k, W / 2, yb, -1)
  const outer = thru(pt(xs, H), pt(0, yb + T)), inner = toward(outer, k.D * 0.92, pt(W, 0))
  const lam = P(X(outer, c1.u, pt(0, yb + T))).L(pt(xs, H), k.rr * 0.5).L(pt(W, H), k.rr).L(X(vl(W), c1.u, pt(W, yb + T))).on(c1.u, X(vl(xs), c1.u, pt(xs, yb + T))).L(X(inner, vl(xs))).L(X(inner, c1.u, pt(S, yb + T))).onZ(c1.u)
  const bar = P(X(vl(0), c1.d, pt(0, yb + T))).on(c1.d, X(vl(W), c1.d, pt(W, yb + T))).L(X(vl(W), c2.u, pt(W, yb))).on(c2.u, X(vl(0), c2.u, pt(0, yb))).Z()
  const foot = P(pt(xs, 0), k.rr).L(X(vl(xs), c2.d, pt(xs, yb))).on(c2.d, X(vl(W), c2.d, pt(W, yb))).L(pt(W, 0), k.rr).Z()
  return fig(k, [lam, bar, foot])
}

/** 5: mitered top bar, stem into the upper half of the bowl, lower half of the bowl. */
export const drawFive = (c: Ctx): Drawn => {
  const k = dk(c), W = figW(k), { S, T, H } = k, ylt = H * 0.6, ro = ylt / 2, xc = W - ro, xci = xc - (k.Sr - T), ri = ro - T
  const ctr = pt(xc, ro), ci = pt(xci, ro), O = circ(ctr, ro), I = circ(ci, ri), e = pt(W - k.Sr / 2, ro)
  const mt = k.cut(pt(S, H - T), 135), ms = fc(k, mt, pt(0, H - 2 * T)), ma = fc(k, mt, pt(S + T, H))
  const h = hc(k, xc, ro, 1)
  const bar = P(X(hl(H), ma, pt(S, H))).L(pt(W * 0.98, H), k.rr).L(pt(W * 0.98, H - T), k.rr).L(X(hl(H - T), ma, pt(S, H - T))).onZ(ma)
  const mid = P(pt(0, ylt), k.rr * 0.5).L(pt(0, H), k.rr).L(X(hl(H), ms, pt(S, H))).on(ms, X(vl(S), ms, pt(S, H - T))).L(pt(S, ylt - T)).L(pt(xci, ylt - T)).A(ci, X(I, h.u, e), false).on(h.u, X(O, h.u, e)).A(ctr, pt(xc, ylt), true).Z()
  const bot = P(pt(W * 0.04, 0), k.rr).L(pt(W * 0.04, T), k.rr).L(pt(xci, T)).A(ci, X(I, h.d, e), true).on(h.d, X(O, h.d, e)).A(ctr, pt(xc, 0), false).Z()
  return fig(k, [bar, mid, bot])
}

/** 6: a ring under the spine arc of a larger circle that shares its left tangent. 9 is the same, turned. */
const sixParts = (k: Dk): Contour[] => {
  const W = figW(k), r = W / 2, c6 = pt(r, r), ri = r - k.Sr * 0.92
  const Rb = k.H - r, cb = pt(Rb, r), rib = Rb - k.Sr, rmb = (Rb + rib) / 2
  const h = hc(k, k.Sr / 2, r, -1)
  const spine = ringPart(cb, Rb, rib, ln(cb, 100), pol(cb, rmb, 100), h.u, pol(cb, rmb, 180), 1)
  const clip = circ(cb, rib - k.g)
  const ring = P(X(h.d, circ(c6, r), pol(c6, r, 180))).A(c6, X(clip, circ(c6, r), pol(c6, r, 118)), true, 3).on(clip, X(clip, circ(c6, ri), pol(c6, ri, 130))).A(c6, X(h.d, circ(c6, ri), pol(c6, ri, 180)), false, 3).onZ(h.d)
  return [spine, ring]
}
export const drawSix = (c: Ctx): Drawn => fig(dk(c), sixParts(dk(c)))
export const drawNine = (c: Ctx): Drawn => {
  const k = dk(c), W = figW(k)
  return fig(k, rot(sixParts(k), pt(W / 2, k.H / 2), 180))
}

export const drawSeven = (c: Ctx): Drawn => {
  const k = dk(c), W = figW(k), { T, H } = k, wd = k.D * 1.12, x7 = W * 0.16
  const h = hc(k, W / 2, H - T, -1)
  const bar = P(pt(0, H), k.rr).L(pt(W, H), k.rr).L(X(vl(W), h.u, pt(W, H - T))).on(h.u, X(vl(0), h.u, pt(0, H - T))).Z()
  const eA = thru(pt(W, H - T), pt(x7 + wd, 0)), eB = thru(pt(W - wd, H - T), pt(x7, 0))
  const dg = P(X(eB, h.d, pt(W - wd, H - T))).on(h.d, X(eA, h.d, pt(W, H - T))).L(X(eA, hl(0)), k.rr).L(X(eB, hl(0)), k.rr).Z()
  return fig(k, [bar, dg])
}

export const drawEight = (c: Ctx): Drawn => {
  const k = dk(c), W = figW(k), { T, H } = k, ym = H * 0.54
  const up = loop(k, W * 0.05, W * 0.95, ym - T / 2, H), lo = loop(k, 0, W, 0, ym + T / 2)
  const cu = hc(k, W / 2, up.yc, 1), cl = hc(k, W / 2, lo.yc, -1)
  const wl = X(up.Ol, lo.Ol, pt(0, ym)), wr = X(up.Or, lo.Or, pt(W, ym))
  const mid = P(X(up.Ol, cu.d, up.hl)).A(up.cl, wl, true).A(lo.cl, X(lo.Ol, cl.u, lo.hl), true).on(cl.u, X(lo.Il, cl.u, lo.hl)).A(lo.il, pt(lo.il.x, ym - T / 2), false).L(pt(lo.ir.x, ym - T / 2)).A(lo.ir, X(lo.Ir, cl.u, lo.hr), false).on(cl.u, X(lo.Or, cl.u, lo.hr)).A(lo.cr, wr, true).A(up.cr, X(up.Or, cu.d, up.hr), true).on(cu.d, X(up.Ir, cu.d, up.hr)).A(up.ir, pt(up.ir.x, ym + T / 2), false).L(pt(up.il.x, ym + T / 2)).A(up.il, X(up.Il, cu.d, up.hl), false).onZ(cu.d)
  return fig(k, [capTop(k, up, cu.u), mid, capBot(k, lo, cl.d)])
}

