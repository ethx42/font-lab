import { type Contour, type Pt, pt } from '../../geometry'
import type { Ctx } from '../../params'
import type { Drawn } from '../../glyphs/types'
import { type Curve, type Dk, dk, P, X, circ, hl, vl, ln, pol, poly, rot } from './kit'
import { fc, hc, out, ringPart, ringO, thru, toward } from './solid'

// ---- shared constructions ----

/** D-shaped lobe on a stem of width S: flat bars of thickness T, a round side of thickness Sr (eccentric inner circle). f = counter width / radius. */
export const lobe = (k: Dk, yb: number, yt: number, f = 0.8) => {
  const ro = (yt - yb) / 2, yc = (yt + yb) / 2, ri = ro - k.T
  const xc = k.S + k.Sr - ro + ro * f, xci = xc - (k.Sr - k.T)
  const c = pt(xc, yc), ci = pt(xci, yc)
  return { ro, ri, yc, yb, yt, xc, xci, c, ci, O: circ(c, ro), I: circ(ci, ri), e: pt(xc + ro - k.Sr / 2, yc), right: xc + ro }
}
type Lobe = ReturnType<typeof lobe>

/** Upper cap of a lobe above face u (stem on the left, x ∈ [0, S]). */
const lobeTop = (k: Dk, L: Lobe, u: Curve) =>
  P(X(vl(0), u, pt(0, L.yc))).L(pt(0, L.yt), k.rr).L(pt(L.xc, L.yt)).A(L.c, X(L.O, u, L.e), false).on(u, X(L.I, u, L.e)).A(L.ci, pt(L.xci, L.yt - k.T), true).L(pt(k.S, L.yt - k.T)).L(X(vl(k.S), u, pt(k.S, L.yc))).onZ(u)

/** Lower half of a lobe below face d, continued by the stem down to the baseline (y0 = where the stem stops). */
const lobeBottom = (k: Dk, L: Lobe, d: Curve, y0 = 0) => {
  const p = P(pt(0, y0), y0 === 0 ? k.rr : 0).L(X(vl(0), d, pt(0, L.yc))).on(d, X(vl(k.S), d, pt(k.S, L.yc))).L(pt(k.S, L.yb + k.T)).L(pt(L.xci, L.yb + k.T)).A(L.ci, X(L.I, d, L.e), true).on(d, X(L.O, d, L.e)).A(L.c, pt(L.xc, L.yb), false)
  // a lobe resting on y0 closes straight back to the start corner (no duplicate node)
  return L.yb === y0 ? p : p.L(pt(k.S, L.yb))
}

const rotCurve = (cv: Curve, c: Pt): Curve => (cv.k === 'L' ? { k: 'L', p: pt(2 * c.x - cv.p.x, 2 * c.y - cv.p.y), d: cv.d } : { k: 'C', c: pt(2 * c.x - cv.c.x, 2 * c.y - cv.c.y), r: cv.r })

// ---- letters ----

export const drawB = (c: Ctx): Drawn => {
  const k = dk(c), H = k.H, T = k.T, ym = H * 0.53
  const up = lobe(k, ym - T / 2, H, 0.78), lo = lobe(k, 0, ym + T / 2, 0.86)
  const cu = hc(k, up.xc, up.yc, 1), cl = hc(k, lo.xc, lo.yc, -1)
  const waist = X(up.O, lo.O, pt(Math.max(up.right, lo.right), ym))
  const mid = P(X(vl(0), cl.u, pt(0, lo.yc))).L(X(vl(0), cu.d, pt(0, up.yc))).on(cu.d, X(vl(k.S), cu.d, pt(k.S, up.yc))).L(pt(k.S, up.yb + T)).L(pt(up.xci, up.yb + T)).A(up.ci, X(up.I, cu.d, up.e), true).on(cu.d, X(up.O, cu.d, up.e)).A(up.c, waist, false).A(lo.c, X(lo.O, cl.u, lo.e), false).on(cl.u, X(lo.I, cl.u, lo.e)).A(lo.ci, pt(lo.xci, lo.yt - T), true).L(pt(k.S, lo.yt - T)).L(X(vl(k.S), cl.u, pt(k.S, lo.yc))).onZ(cl.u)
  return out(k, [lobeTop(k, up, cu.u), mid, lobeBottom(k, lo, cl.d).Z()], 'stem', 'round')
}

export const drawD = (c: Ctx): Drawn => {
  const k = dk(c), L = lobe(k, 0, k.H, 0.82), h = hc(k, L.xc, L.yc, 1)
  return out(k, [lobeTop(k, L, h.u), lobeBottom(k, L, h.d).Z()], 'stem', 'round')
}

export const drawP = (c: Ctx): Drawn => {
  const k = dk(c), L = lobe(k, k.H * 0.36, k.H, 0.84), h = hc(k, L.xc, L.yc, 1)
  return out(k, [lobeTop(k, L, h.u), lobeBottom(k, L, h.d).L(pt(k.S, 0), k.rr).Z()], 'stem', 'round')
}

export const drawR = (c: Ctx): Drawn => {
  const k = dk(c), L = lobe(k, k.H * 0.36, k.H, 0.84), h = hc(k, L.xc, L.yc, 1)
  const yt = L.yb - k.g, xa = k.S + k.g + k.S * 0.12, lw = (k.D * 0.95) / Math.sin(Math.PI / 3)
  const run = yt / Math.tan(Math.PI / 3)
  const leg = poly([pt(xa, yt), pt(xa + lw, yt), pt(xa + lw + run, 0), pt(xa + run, 0)], [0, k.rr * 0.5, k.rr, k.rr * 0.5])
  return out(k, [lobeTop(k, L, h.u), lobeBottom(k, L, h.d).L(pt(k.S, 0), k.rr).Z(), leg], 'stem', 'diag')
}

/** C (and the shell of G, €): ring opened on the right, terminals on radial lines, equator cut on the left. */
const cRing = (k: Dk, upDeg: number, loDeg: number, loFace?: [Curve, Pt]) => {
  const ctr = pt(k.R, k.H / 2), ro = k.R, ri = k.R - k.Sr, rm = (ro + ri) / 2
  const h = hc(k, ctr.x, ctr.y, 1)
  const top = ringPart(ctr, ro, ri, ln(ctr, upDeg), pol(ctr, rm, upDeg), h.u, pol(ctr, rm, 180), 2)
  const [lf, lh] = loFace ?? [ln(ctr, loDeg), pol(ctr, rm, loDeg)]
  return { ctr, ro, ri, rm, parts: [top, ringPart(ctr, ro, ri, h.d, pol(ctr, rm, 180), lf, lh, 2)] }
}
const aperture = (k: Dk) => 30 + 28 * k.p.aperture

export const drawC = (c: Ctx): Drawn => {
  const k = dk(c), a = aperture(k)
  return out(k, cRing(k, a, -a).parts, 'round', 'open')
}

export const drawG = (c: Ctx): Drawn => {
  const k = dk(c), ctr = pt(k.R, k.H / 2), tb = k.T, rm = k.R - k.Sr / 2
  const bar = hc(k, ctr.x + k.R * 0.5, ctr.y - tb, -1)
  const ring = cRing(k, aperture(k) + 4, 0, [bar.d, pol(ctr, rm, -20)])
  const xb = ctr.x + ring.ri * 0.12
  const O = circ(ctr, ring.ro)
  const barP = P(X(vl(xb), bar.u, pt(xb, ctr.y - tb))).L(pt(xb, ctr.y)).L(X(hl(ctr.y), O, pol(ctr, ring.ro, 0))).A(ctr, X(bar.u, O, pol(ctr, ring.ro, -10)), false).onZ(bar.u)
  return out(k, [...ring.parts, barP], 'round', 'stem')
}

/** 45° miter cut through an inner corner: returns the faces toward the stem and toward the arm. */
const miter = (k: Dk, corner: Pt, deg: number, stemSide: Pt, armSide: Pt) => {
  const cv = k.cut(corner, deg)
  return { s: fc(k, cv, stemSide), a: fc(k, cv, armSide) }
}

const eArms = (k: Dk, W: number, withBottom: boolean, midW: number) => {
  const { S, T, H } = k, ym = H * 0.52
  const mt = miter(k, pt(S, H - T), 135, pt(0, H - T * 2), pt(S + T, H))
  const mb = miter(k, pt(S, T), 45, pt(0, T * 2), pt(S + T, 0))
  const top = P(X(hl(H), mt.a, pt(S, H))).L(pt(W, H), k.rr).L(pt(W, H - T), k.rr).L(X(hl(H - T), mt.a, pt(S, H - T))).onZ(mt.a)
  const st = P(pt(0, 0), k.rr).L(pt(0, H), k.rr).L(X(hl(H), mt.s, pt(S, H))).on(mt.s, X(vl(S), mt.s, pt(S, H - T))).L(pt(S, ym + T / 2)).L(pt(midW, ym + T / 2), k.rr * 0.6).L(pt(midW, ym - T / 2), k.rr * 0.6).L(pt(S, ym - T / 2))
  const stem = withBottom ? st.L(X(vl(S), mb.s, pt(S, T))).on(mb.s, X(hl(0), mb.s, pt(S, 0))).Z() : st.L(pt(S, 0), k.rr).Z()
  const bot = withBottom ? [P(X(hl(0), mb.a, pt(S, 0))).on(mb.a, X(hl(T), mb.a, pt(S, T))).L(pt(W, T), k.rr).L(pt(W, 0), k.rr).Z()] : []
  return [top, stem, ...bot]
}

export const drawE = (c: Ctx): Drawn => {
  const k = dk(c)
  if (k.soft) return drawEe(c)
  const W = k.w(k.H * 0.44 + k.S * 1.2)
  return out(k, eArms(k, W, true, W * 0.86), 'stem', 'open')
}
export const drawF = (c: Ctx): Drawn => {
  const k = dk(c), W = k.w(k.H * 0.43 + k.S * 1.15)
  return out(k, eArms(k, W, false, W * 0.84), 'stem', 'open')
}

export const drawL = (c: Ctx): Drawn => {
  const k = dk(c), { S, T, H } = k, W = k.w(H * 0.4 + S * 1.15)
  const mb = miter(k, pt(S, T), 45, pt(0, T * 2), pt(S + T, 0))
  const stem = P(pt(0, 0), k.rr).L(pt(0, H), k.rr).L(pt(S, H), k.rr).L(X(vl(S), mb.s, pt(S, T))).on(mb.s, X(hl(0), mb.s, pt(S, 0))).Z()
  const arm = P(X(hl(0), mb.a, pt(S, 0))).on(mb.a, X(hl(T), mb.a, pt(S, T))).L(pt(W, T), k.rr).L(pt(W, 0), k.rr).Z()
  return out(k, [stem, arm], 'stem', 'open')
}

export const drawH = (c: Ctx): Drawn => {
  const k = dk(c)
  if (k.soft) return drawHh(c)
  const { S, T, H } = k, W = k.w(H * 0.58 + S * 1.5), ym = H * 0.5
  const c1 = hc(k, W / 2, ym + T / 2, 1), c2 = hc(k, W / 2, ym - T / 2, -1)
  const stemTop = (x0: number, x1: number) => P(X(vl(x0), c1.u, pt(x0, ym))).L(pt(x0, H), k.rr).L(pt(x1, H), k.rr).L(X(vl(x1), c1.u, pt(x1, ym))).onZ(c1.u)
  const stemBot = (x0: number, x1: number) => P(pt(x0, 0), k.rr).L(X(vl(x0), c2.d, pt(x0, ym))).on(c2.d, X(vl(x1), c2.d, pt(x1, ym))).L(pt(x1, 0), k.rr).Z()
  const band = P(X(vl(0), c1.d, pt(0, ym))).on(c1.d, X(vl(W), c1.d, pt(W, ym))).L(X(vl(W), c2.u, pt(W, ym))).on(c2.u, X(vl(0), c2.u, pt(0, ym))).Z()
  return out(k, [stemTop(0, S), stemBot(0, S), band, stemTop(W - S, W), stemBot(W - S, W)], 'stem', 'stem')
}

export const drawI = (c: Ctx): Drawn => {
  const k = dk(c), S = k.S * 1.05, cv = k.cut(pt(S / 2, k.H / 2), 45)
  const lo = fc(k, cv, pt(S, 0)), up = fc(k, cv, pt(0, k.H))
  return out(k, [
    P(pt(0, 0), k.rr).L(X(vl(0), lo, pt(0, k.H / 2))).on(lo, X(vl(S), lo, pt(S, k.H / 2))).L(pt(S, 0), k.rr).Z(),
    P(X(vl(0), up, pt(0, k.H / 2))).L(pt(0, k.H), k.rr).L(pt(S, k.H), k.rr).L(X(vl(S), up, pt(S, k.H / 2))).onZ(up),
  ], 'stem', 'stem')
}

export const drawJ = (c: Ctx): Drawn => {
  const k = dk(c), ro = k.H * 0.39, W = 2 * ro, ctr = pt(ro, ro), ri = ro - k.Sr, rm = (ro + ri) / 2
  const h = hc(k, W - k.S / 2, ro, -1)
  const stem = P(X(vl(W - k.Sr), h.u, pt(W - k.Sr, ro))).L(pt(W - k.Sr, k.H), k.rr).L(pt(W, k.H), k.rr).L(X(vl(W), h.u, pt(W, ro))).onZ(h.u)
  const hook = ringPart(ctr, ro, ri, hl(ro), pol(ctr, rm, 180), h.d, pol(ctr, rm, 0))
  return out(k, [stem, hook], 'open', 'stem')
}

export const drawK = (c: Ctx): Drawn => {
  const k = dk(c), { S, H } = k, ym = H * 0.5, xj = S + k.g + S * 0.06, a = 60
  const uo = ln(pt(xj, ym), a), lo = ln(pt(xj, ym), -a)
  const tip = pt(xj + 400, ym)
  const ui = toward(uo, k.D, tip), li = toward(lo, k.D, tip)
  const h = hc(k, xj + S * 0.6, ym, 1)
  const stem = P(pt(0, 0), k.rr).L(pt(0, H), k.rr).L(pt(S, H), k.rr).L(pt(S, 0), k.rr).Z()
  const upArm = P(X(uo, h.u, pt(xj, ym))).L(X(uo, hl(H)), k.rr).L(X(ui, hl(H)), k.rr * 0.5).L(X(ui, h.u, tip)).onZ(h.u)
  const loArm = P(X(lo, h.d, pt(xj, ym))).on(h.d, X(li, h.d, tip)).L(X(li, hl(0)), k.rr * 0.5).L(X(lo, hl(0)), k.rr).Z()
  return out(k, [stem, upArm, loArm], 'stem', 'diag')
}

/** M: two stems under the heads of a V (like N, mirrored). */
export const drawM = (c: Ctx): Drawn => {
  const k = dk(c), { S, H } = k, W = k.w(H * 0.62 + S * 2.1), D = k.D * 1.0
  const bot = pt(W / 2, 0)
  const loL = thru(bot, pt(-S * 0.15, H)), loR = thru(bot, pt(W + S * 0.15, H))
  const upL = toward(loL, D, pt(W, H)), upR = toward(loR, D, pt(0, H))
  const yl = X(loL, vl(S)).y, yr = X(loR, vl(W - S)).y
  const cL = hc(k, S / 2, yl, 1), cR = hc(k, W - S / 2, yr, 1)
  const ls = P(pt(0, 0), k.rr).L(X(vl(0), cL.d, pt(0, yl))).on(cL.d, X(vl(S), cL.d, pt(S, yl))).L(pt(S, 0), k.rr).Z()
  const rs = P(pt(W - S, 0), k.rr).L(X(vl(W - S), cR.d, pt(W - S, yr))).on(cR.d, X(vl(W), cR.d, pt(W, yr))).L(pt(W, 0), k.rr).Z()
  const vb = X(loL, loR, pt(W / 2, 0))
  const v = P(X(vl(0), cL.u, pt(0, yl))).L(pt(0, H), k.rr).L(X(upL, hl(H)), k.rr * 0.5).L(X(upL, upR, pt(W / 2, H * 0.5))).L(X(upR, hl(H)), k.rr * 0.5).L(pt(W, H), k.rr).L(X(vl(W), cR.u, pt(W, yr))).on(cR.u, X(loR, cR.u, pt(W - S, yr))).L(vb, k.rr).L(X(loL, cL.u, pt(S, yl))).onZ(cL.u)
  return out(k, [ls, v, rs], 'stem', 'stem')
}

/** Q: the ring is opened by a -45° tail band crossing its lower-right wall. */
export const drawQ = (c: Ctx): Drawn => {
  const k = dk(c), ctr = pt(k.R, k.H / 2), ro = k.R, ri = k.R - k.Sr, rm = (ro + ri) / 2, tw = k.S * 0.78
  const cl = ln(ctr, -45)
  const eA = toward(cl, tw / 2 + k.g, pt(ctr.x + 400, ctr.y + 400)), eB = toward(cl, tw / 2 + k.g, pt(ctr.x - 400, ctr.y - 400))
  const ring = ringPart(ctr, ro, ri, eA, pol(ctr, rm, -45), eB, pol(ctr, rm, -45), 4)
  const tA = toward(cl, tw / 2, pt(ctr.x + 400, ctr.y + 400)), tB = toward(cl, tw / 2, pt(ctr.x - 400, ctr.y - 400))
  const y0 = ctr.y - ri * 0.42
  const tail = poly([X(tA, hl(y0)), X(tA, hl(-k.os)), X(tB, hl(-k.os)), X(tB, hl(y0))], [k.rr * 0.5, k.rr, k.rr, k.rr * 0.5])
  return out(k, [ring, tail], 'round', 'round')
}

/** S: racetrack loops (flat bars + eccentric half rings), 45° terminals, one 45° cut through the spine. */
export const drawS = (c: Ctx): Drawn => {
  const k = dk(c), { T, H } = k, W = k.w(H * 0.62 + k.S * 0.9), ym = H / 2
  const ro = (H - (ym - T / 2)) / 2, yu = H - ro, xa = ro, xai = xa + (k.Sr - T), ri = ro - T
  const ctr = pt(W / 2, ym)
  const cv = k.cut(ctr, 45)
  const half = (face: Curve) =>
    P(pt(W, H), k.rr * 0.5).L(pt(xa, H)).A(pt(xa, yu), pt(xa, ym - T / 2), true).L(X(hl(ym - T / 2), face, ctr)).on(face, X(hl(ym + T / 2), face, ctr)).L(pt(xai, ym + T / 2)).A(pt(xai, yu), pt(xai, H - T), false).L(pt(W - T, H - T)).Z()
  const up = half(fc(k, cv, pt(0, H)))
  const lo = rot([half(rotCurve(fc(k, cv, pt(W, 0)), ctr))], ctr, 180)[0]
  return out(k, [up, lo], 'round', 'round')
}

export const drawT = (c: Ctx): Drawn => {
  const k = dk(c), { S, T, H } = k, W = k.w(H * 0.62 + S * 0.6), x0 = (W - S) / 2
  const h = hc(k, W / 2, H - T, -1)
  const bar = P(pt(0, H), k.rr).L(pt(W, H), k.rr).L(X(vl(W), h.u, pt(W, H - T))).on(h.u, X(vl(0), h.u, pt(0, H - T))).Z()
  const stem = P(pt(x0, 0), k.rr).L(X(vl(x0), h.d, pt(x0, H - T))).on(h.d, X(vl(x0 + S), h.d, pt(x0 + S, H - T))).L(pt(x0 + S, 0), k.rr).Z()
  return out(k, [bar, stem], 'open', 'open')
}

export const drawU = (c: Ctx): Drawn => {
  const k = dk(c), ro = k.w(k.H * 0.43 + k.S * 0.2), W = 2 * ro, ctr = pt(ro, ro), ri = ro - k.Sr, rm = (ro + ri) / 2
  const h = hc(k, ro, ro, -1)
  const stem = (x0: number, x1: number) => P(X(vl(x0), h.u, pt(x0, ro))).L(pt(x0, k.H), k.rr).L(pt(x1, k.H), k.rr).L(X(vl(x1), h.u, pt(x1, ro))).onZ(h.u)
  return out(k, [stem(0, k.Sr), stem(W - k.Sr, W), ringPart(ctr, ro, ri, h.d, pol(ctr, rm, 180), h.d, pol(ctr, rm, 0))], 'stem', 'stem')
}

/** W: two V's sharing a lower middle peak; cut where the notches close. */
export const drawW = (c: Ctx): Drawn => {
  const k = dk(c), { H } = k, D = k.S * 0.74, t = Math.tan((64 * Math.PI) / 180), run = k.w(H / t), hm = H * 0.6
  const W = 2 * run + k.w((2 * hm) / t), b1 = pt(run, 0), b2 = pt(W - run, 0), peak = pt(W / 2, hm)
  const o1 = thru(pt(0, H), b1), m1 = thru(b1, peak), m2 = thru(peak, b2), o2 = thru(b2, pt(W, H))
  const o1i = toward(o1, D, pt(b1.x, H)), m1i = toward(m1, D, pt(0, H)), m2i = toward(m2, D, pt(W, H)), o2i = toward(o2, D, pt(b2.x, H))
  const n1 = X(o1i, m1i), n2 = X(m2i, o2i)
  const c1 = hc(k, b1.x, n1.y, -1), c2 = hc(k, b2.x, n2.y, -1)
  const tri = (o: Curve, m: Curve, cc: { d: Curve }, b: Pt) => P(X(o, cc.d, b)).on(cc.d, X(m, cc.d, b)).L(b, k.rr).Z()
  const arm1 = P(X(o1, c1.u, b1)).L(pt(0, H), k.rr).L(X(o1i, hl(H)), k.rr * 0.5).L(X(o1i, c1.u, n1)).onZ(c1.u)
  const arm2 = P(X(o2i, c2.u, n2)).L(X(o2i, hl(H)), k.rr * 0.5).L(pt(W, H), k.rr).L(X(o2, c2.u, b2)).onZ(c2.u)
  const mid = P(X(m1i, c1.u, n1)).L(X(m1i, hl(H)), k.rr * 0.5).L(X(m2i, hl(H)), k.rr * 0.5).L(X(m2i, c2.u, n2)).on(c2.u, X(m2, c2.u, b2)).L(peak, k.rr * 0.5).L(X(m1, c1.u, b1)).onZ(c1.u)
  return out(k, [tri(o1, m1, c1, b1), arm1, mid, arm2, tri(m2, o2, c2, b2)], 'diag', 'diag')
}

/** X: a V over a Λ, split by one horizontal cut. */
export const drawX = (c: Ctx): Drawn => {
  const k = dk(c), { H } = k, W = k.w(H * 0.6 + k.S * 1.25), D = k.D * 0.95, ym = H / 2
  const b1 = thru(pt(k.S * 0.5, H), pt(W - k.S * 0.5, 0)), b2 = thru(pt(W - k.S * 0.5, H), pt(k.S * 0.5, 0))
  const e1a = toward(b1, D / 2, pt(W, H)), e1b = toward(b1, D / 2, pt(0, 0)), e2a = toward(b2, D / 2, pt(0, H)), e2b = toward(b2, D / 2, pt(W, 0))
  const h = hc(k, W / 2, ym, 1)
  const ctr = pt(W / 2, ym)
  const up = P(X(e1b, hl(H)), k.rr).L(X(e1a, hl(H)), k.rr * 0.5).L(X(e1a, e2a, pt(W / 2, H))).L(X(e2a, hl(H)), k.rr * 0.5).L(X(e2b, hl(H)), k.rr).L(X(e2b, h.u, ctr)).on(h.u, X(e1b, h.u, ctr)).Z()
  const lo = P(X(e1b, h.d, ctr)).on(h.d, X(e2b, h.d, ctr)).L(X(e2b, hl(0)), k.rr).L(X(e2a, hl(0)), k.rr * 0.5).L(X(e2a, e1a, pt(W / 2, 0))).L(X(e1a, hl(0)), k.rr * 0.5).L(X(e1b, hl(0)), k.rr).Z()
  return out(k, [up, lo], 'diag', 'diag')
}

export const drawY = (c: Ctx): Drawn => {
  const k = dk(c), { S, H } = k, W = k.w(H * 0.62 + S * 1.1), ym = H * 0.42, D = k.D * 0.95
  const eL = thru(pt(0, H), pt(W / 2 - S / 2, ym)), eR = thru(pt(W, H), pt(W / 2 + S / 2, ym))
  const eLi = toward(eL, D, pt(W / 2, H)), eRi = toward(eR, D, pt(W / 2, H))
  const h = hc(k, W / 2, ym, -1)
  const v = P(pt(0, H), k.rr).L(X(eLi, hl(H)), k.rr * 0.5).L(X(eLi, eRi)).L(X(eRi, hl(H)), k.rr * 0.5).L(pt(W, H), k.rr).L(X(eR, h.u, pt(W / 2, ym))).on(h.u, X(eL, h.u, pt(W / 2, ym))).Z()
  const x0 = W / 2 - S / 2
  const stem = P(pt(x0, 0), k.rr).L(X(vl(x0), h.d, pt(x0, ym))).on(h.d, X(vl(x0 + S), h.d, pt(x0 + S, ym))).L(pt(x0 + S, 0), k.rr).Z()
  return out(k, [v, stem], 'diag', 'diag')
}

export const drawZ = (c: Ctx): Drawn => {
  const k = dk(c), { T, H } = k, W = k.w(H * 0.56 + k.S * 0.9), wd = k.D * 1.22
  const c1 = hc(k, W / 2, H - T, -1), c2 = hc(k, W / 2, T, 1)
  const eA = thru(pt(W, H - T), pt(wd, T)), eB = thru(pt(W - wd, H - T), pt(0, T))
  const top = P(pt(0, H), k.rr).L(pt(W, H), k.rr).L(X(vl(W), c1.u, pt(W, H - T))).on(c1.u, X(vl(0), c1.u, pt(0, H - T))).Z()
  const bot = P(pt(0, 0), k.rr).L(X(vl(0), c2.d, pt(0, T))).on(c2.d, X(vl(W), c2.d, pt(W, T))).L(pt(W, 0), k.rr).Z()
  const dg = P(X(eB, c1.d, pt(W - wd, H - T))).on(c1.d, X(eA, c1.d, pt(W, H - T))).L(X(eA, c2.u, pt(wd, T))).on(c2.u, X(eB, c2.u, pt(0, T))).Z()
  return out(k, [top, dg, bot], 'open', 'open')
}

// ---- Órbita unicase alternates (legible e, d, h) ----

/** e: dome closed by the bar (counter kept as a hole), lower arc to an open terminal. */
export const drawEe = (c: Ctx): Drawn => {
  const k = dk(c), ctr = pt(k.R, k.H / 2), ro = k.R, ri = ro - k.Sr, rm = (ro + ri) / 2, tb = k.T * 0.9
  const yb = ctr.y - tb / 2, yt = ctr.y + tb / 2
  const h = hc(k, ctr.x - ro * 0.6, yb - k.T * 0.7, -1)
  const O = circ(ctr, ro), I = circ(ctr, ri)
  const dome = P(X(hl(yb), O, pol(ctr, ro, -5))).A(ctr, X(h.u, O, pol(ctr, ro, 200)), true, 2).on(h.u, X(h.u, I, pol(ctr, ri, 200))).A(ctr, X(hl(yb), I, pol(ctr, ri, 185)), false, 1).L(X(hl(yb), I, pol(ctr, ri, -5))).Z()
  const counter = P(X(hl(yt), I, pol(ctr, ri, 10))).A(ctr, X(hl(yt), I, pol(ctr, ri, 170)), true, 2).Z(true)
  const lower = ringPart(ctr, ro, ri, h.d, pol(ctr, rm, 200), ln(ctr, -32), pol(ctr, rm, -32), 2)
  return out(k, [dome, counter, lower], 'round', 'open')
}

/** d: round bowl at x-height proportions against a full stem. */
export const drawDd = (c: Ctx): Drawn => {
  const k = dk(c), rb = k.H * 0.37 + k.os, ctr = pt(rb, rb - k.os), ri = rb - k.Sr * 0.96, rm = (rb + ri) / 2
  const xs = ctr.x + rb - k.S * 0.82, W = xs + k.S
  const cv = k.cut(pt(xs, ctr.y), 90, -1), f = fc(k, cv, pt(0, ctr.y))
  const bowl = ringPart(ctr, rb, ri, f, pol(ctr, rm, 60), f, pol(ctr, rm, -60))
  const stem = poly([pt(xs, 0), pt(xs, k.H), pt(W, k.H), pt(W, 0)], k.rr)
  return out(k, [bowl, stem], 'round', 'stem')
}
const drawHh = (c: Ctx): Drawn => {
  const k = dk(c), { S, H } = k, ra = k.w(H * 0.3 + S * 0.55), W = 2 * ra, ya = H * 0.72 - ra, ctr = pt(ra, ya), ri = ra - k.Sr, rm = (ra + ri) / 2
  const cv = k.cut(pt(S, ya + ra * 0.6), 90, 1), f = fc(k, cv, pt(W, ya)), h = hc(k, W - S / 2, ya, -1)
  const stem = poly([pt(0, 0), pt(0, H), pt(S, H), pt(S, 0)], k.rr)
  const arch = ringPart(ctr, ra, ri, h.u, pol(ctr, rm, 0), f, pol(ctr, rm, 150))
  const leg = P(pt(W - k.Sr, 0), k.rr).L(X(vl(W - k.Sr), h.d, pt(W - k.Sr, ya))).on(h.d, X(vl(W), h.d, pt(W, ya))).L(pt(W, 0), k.rr).Z()
  return out(k, [stem, arch, leg], 'stem', 'stem')
}
export const drawDsolid = (c: Ctx): Drawn => (dk(c).soft ? drawDd(c) : drawD(c))
export { ringO, rot }
export type { Contour }
