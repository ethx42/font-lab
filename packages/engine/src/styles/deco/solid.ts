import { type Contour, type Pt, pt, add, sub, mul, dot, leftNormal, bounds } from '../../geometry'
import type { Ctx } from '../../params'
import type { Drawn, Side } from '../../glyphs/types'
import { type Curve, type Dk, dk, P, X, circ, hl, vl, ln, off, pol, poly, rect, disc, shift } from './kit'

// ---- helpers ----

/** Line through two points. */
export const thru = (a: Pt, b: Pt): Curve => ({ k: 'L', p: a, d: mul(sub(b, a), 1 / Math.hypot(b.x - a.x, b.y - a.y)) })
/** Offset a line by d toward q. */
export const toward = (cv: Curve, d: number, q: Pt) => (cv.k === 'L' ? off(cv, dot(sub(q, cv.p), leftNormal(cv.d)) > 0 ? d : -d) : cv)

/** The face of cut band cv that lies toward q. */
export const fc = (k: Dk, cv: Curve, q: Pt): Curve =>
  k.face(cv, cv.k === 'L' ? (dot(sub(q, cv.p), leftNormal(cv.d)) > 0 ? 1 : -1) : Math.hypot(q.x - cv.c.x, q.y - cv.c.y) > cv.r ? 1 : -1)
/** Horizontal cut through (x, y): upper and lower faces. */
export const hc = (k: Dk, x: number, y: number, bow: 1 | -1 = 1) => {
  const cv = k.cut(pt(x, y), 0, bow)
  return { u: k.face(cv, 1), d: k.face(cv, -1) }
}

const SB: Record<Side, number> = { stem: 1, round: 0.62, diag: 0.16, open: 0.55, none: 0 }
/** Wrap contours as a Drawn with deco spacing. */
export const out = (k: Dk, contours: Contour[], left: Side, right: Side, o: Partial<Drawn> = {}): Drawn => ({
  strokes: [],
  contours,
  left,
  right,
  lsb: Math.round(k.sb * SB[left]),
  rsb: Math.round(k.sb * SB[right]),
  ...o,
})

/** Segment count of an arc from its nominal (param-independent) span, so topology never follows the params. */
export const nominal = (ctr: Pt, ha: Pt, hb: Pt) => {
  let span = Math.atan2(hb.y - ctr.y, hb.x - ctr.x) - Math.atan2(ha.y - ctr.y, ha.x - ctr.x)
  while (span <= 1e-6) span += 2 * Math.PI
  return Math.max(1, Math.round(span / (Math.PI / 2)))
}

/** Ring (disc when ri ≤ 0) sector travelling counter-clockwise from face a to face b; ha/hb lie near where each face crosses the wall (their angles fix the segment count). */
export const ringPart = (ctr: Pt, ro: number, ri: number, a: Curve, ha: Pt, b: Curve, hb: Pt, n = nominal(ctr, ha, hb)): Contour => {
  const O = circ(ctr, ro), ao = X(a, O, ha), bo = X(b, O, hb)
  if (ri <= 0) return P(ao).A(ctr, bo, true, n).on(b, X(a, b, ctr)).onZ(a)
  const I = circ(ctr, ri)
  return P(ao).A(ctr, bo, true, n).on(b, X(b, I, hb)).A(ctr, X(a, I, ha), false, n).onZ(a)
}

// ---- letters ----

/** O: perfect ring split by one 45° cut (an orbit arc in Órbita). */
export const ringO = (k: Dk, cx: number, deg = 45): Contour[] => {
  const ctr = pt(cx, k.H / 2), ro = k.R, ri = k.R - k.Sr, rm = (ro + ri) / 2
  const cv = k.cut(ctr, deg)
  const a = k.face(cv, 1), b = k.face(cv, -1)
  return [ringPart(ctr, ro, ri, a, pol(ctr, rm, deg), a, pol(ctr, rm, deg + 180)), ringPart(ctr, ro, ri, b, pol(ctr, rm, deg + 180), b, pol(ctr, rm, deg))]
}
export const drawO = (c: Ctx): Drawn => {
  const k = dk(c)
  return out(k, ringO(k, k.R), 'round', 'round')
}

/** A: Λ + crossbar band + two feet, separated by two horizontal cuts. */
export const drawA = (c: Ctx): Drawn => {
  const k = dk(c), W = k.w((2 * k.H) / Math.sqrt(3)), D = k.S * 0.8, mid = pt(W / 2, k.H * 0.45)
  const apex = pt(W / 2, k.H)
  const Lo = thru(pt(0, 0), apex), Ro = thru(pt(W, 0), apex)
  const Li = toward(Lo, D, mid), Ri = toward(Ro, D, mid)
  const yb = k.H * 0.34, tb = k.S * 0.6
  const c1 = k.cut(pt(W / 2, yb), 0), c2 = k.cut(pt(W / 2, yb - tb), 0, -1)
  const u1 = k.face(c1, 1), d1 = k.face(c1, -1), u2 = k.face(c2, 1), d2 = k.face(c2, -1)
  const hL = (y: number) => pt(W * 0.2, y), hR = (y: number) => pt(W * 0.8, y)
  const top = P(X(Lo, u1, hL(yb))).L(apex, k.rr).L(X(Ro, u1, hR(yb))).on(u1, X(Ri, u1, hR(yb))).L(X(Li, Ri)).L(X(Li, u1, hL(yb))).onZ(u1)
  const bar = P(X(Lo, d1, hL(yb))).on(d1, X(Ro, d1, hR(yb))).L(X(Ro, u2, hR(yb - tb))).on(u2, X(Lo, u2, hL(yb - tb))).Z()
  const lf = P(X(Lo, d2, hL(yb - tb))).on(d2, X(Li, d2, hL(yb - tb))).L(X(Li, hl(0)), k.rr * 0.5).L(pt(0, 0), k.rr).Z()
  const rf = P(X(Ro, d2, hR(yb - tb))).L(pt(W, 0), k.rr).L(X(Ri, hl(0)), k.rr * 0.5).on(d2, X(Ri, d2, hR(yb - tb))).onZ(d2)
  return out(k, [top, bar, lf, rf], 'diag', 'diag')
}

/** N: two stems and a diagonal whose heads are separated from the stems by horizontal cuts. */
export const drawN = (c: Ctx): Drawn => {
  const k = dk(c), S = k.S, W = k.w(k.H * 0.62 + S * 1.5), D = k.S * 0.95
  const cl = thru(pt(S, k.H), pt(W - S, 0)), up = off(cl, D / 2), lo = off(cl, -D / 2)
  const yl = X(lo, vl(S)).y, yr = X(up, vl(W - S)).y
  const c1 = k.cut(pt(S / 2, yl), 0), c2 = k.cut(pt(W - S / 2, yr), 0, -1)
  const u1 = k.face(c1, 1), d1 = k.face(c1, -1), u2 = k.face(c2, 1), d2 = k.face(c2, -1)
  const ls = P(pt(0, 0), k.rr).L(X(vl(0), d1, pt(0, yl))).on(d1, X(vl(S), d1, pt(S, yl))).L(pt(S, 0), k.rr).Z()
  const rs = P(pt(W, k.H), k.rr).L(X(vl(W), u2, pt(W, yr))).on(u2, X(vl(W - S), u2, pt(W - S, yr))).L(pt(W - S, k.H), k.rr).Z()
  const dg = P(X(vl(0), u1, pt(0, yl))).L(pt(0, k.H), k.rr).L(X(up, hl(k.H))).L(X(up, d2, pt(W - S, yr))).on(d2, X(vl(W), d2, pt(W, yr))).L(pt(W, 0), k.rr).L(X(lo, hl(0))).L(X(lo, u1, pt(S, yl))).onZ(u1)
  return out(k, [ls, dg, rs], 'stem', 'stem')
}

/** V: solid lower triangle + two arms, cut where the notch closes. */
export const drawV = (c: Ctx): Drawn => {
  const k = dk(c), W = k.w((2 * k.H) / Math.sqrt(3)), D = k.S * 0.8, mid = pt(W / 2, k.H * 0.6)
  const Lo = thru(pt(0, k.H), pt(W / 2, 0)), Ro = thru(pt(W, k.H), pt(W / 2, 0))
  const Li = toward(Lo, D, mid), Ri = toward(Ro, D, mid)
  const na = X(Li, Ri), cv = k.cut(na, 0, -1), u = k.face(cv, 1), d = k.face(cv, -1)
  const hL = pt(W * 0.3, na.y), hR = pt(W * 0.7, na.y)
  const tri = P(X(Lo, d, hL)).on(d, X(Ro, d, hR)).L(pt(W / 2, 0), k.rr).Z()
  const la = P(X(Lo, u, hL)).L(pt(0, k.H), k.rr).L(X(Li, hl(k.H)), k.rr * 0.5).L(X(Li, u, hL)).onZ(u)
  const ra = P(X(Ro, u, hR)).on(u, X(Ri, u, hR)).L(X(Ri, hl(k.H)), k.rr * 0.5).L(pt(W, k.H), k.rr).Z()
  return out(k, [tri, la, ra], 'diag', 'diag')
}

// ---- punctuation & marks ----

export const dotD = (k: Dk) => k.S * 1.02
/** Square dot (Prisma: a diamond; Órbita: a disc). */
export const pdot = (k: Dk, cx: number, cy: number, d = dotD(k)): Contour =>
  k.soft ? disc(pt(cx, cy), d / 2) : poly([pt(cx - d / 2, cy), pt(cx, cy + d / 2), pt(cx + d / 2, cy), pt(cx, cy - d / 2)].map((q) => q), 0)

export const drawPeriod = (c: Ctx): Drawn => {
  const k = dk(c), d = dotD(k) * 1.15
  return out(k, [pdot(k, d / 2, d / 2, d)], 'none', 'none', { lsb: Math.round(k.sb * 0.7), rsb: Math.round(k.sb * 0.7) })
}

/** Accent band: [ACC0, ACC1] is fixed so vertical metrics do not move between masters. */
export const ACC0 = 785, ACC1 = 945
export const accT = (k: Dk) => Math.min(k.S * 0.45, (ACC1 - ACC0) * 0.32)

/** Ñ tilde: a ╱╲╱ zigzag of 45° strokes with horizontal end cuts, centred on cx. */
export const tildeZ = (k: Dk, cx: number): Contour[] => {
  const h = ACC1 - ACC0, t = accT(k), s = t * Math.SQRT2, A = h - s
  const legs = [ln(pt(0, 0), 45), ln(pt(A, A), -45), ln(pt(2 * A, 0), 45)]
  const lo = legs.map((l) => off(l, -t / 2)), up = legs.map((l) => off(l, t / 2))
  const hb = hl(-s / 2), ht = hl(A + s / 2)
  const pts = [X(up[0], hb), X(lo[0], hb), X(lo[0], lo[1]), X(lo[1], lo[2]), X(lo[2], ht), X(up[2], ht), X(up[2], up[1]), X(up[1], up[0])]
  const w = pts[4].x - pts[0].x
  return shift([poly(pts, k.rr * 0.25)], cx - pts[0].x - w / 2, ACC0 + s / 2)
}

/** Acute (dir 1) / grave (dir -1): a wedge with one 45° side, pointed at the letter. */
export const wedge = (k: Dk, cx: number, dir: 1 | -1): Contour[] => {
  const h = ACC1 - ACC0, a = h / 2, b = accT(k) * 1.5
  const pts = [pt(cx - a, ACC0), pt(cx + a - b, ACC1), pt(cx + a, ACC1)]
  return [poly(dir > 0 ? pts : pts.map((q) => pt(2 * cx - q.x, q.y)), k.rr * 0.25)]
}

/** Dieresis: two dots. */
export const dier = (k: Dk, cx: number): Contour[] => {
  const d = Math.min(k.S * 0.85, (ACC1 - ACC0) * 0.8), y = (ACC0 + ACC1) / 2 - 8, gap = Math.max(d * 0.9, 70)
  return [pdot(k, cx - gap / 2 - d / 2, y, d), pdot(k, cx + gap / 2 + d / 2, y, d)]
}

/** Cedilla: a small inverted triangle under the letter (depth fixed). */
export const CED = -185
export const cedilla = (k: Dk, cx: number): Contour[] => {
  const b = Math.min(k.S * 0.9, 150), top = -k.os - 32
  return [poly([pt(cx - b / 2, top), pt(cx + b / 2, top), pt(cx + b * 0.12, CED)], k.rr * 0.25)]
}

export const drawNotdef = (c: Ctx): Drawn => {
  const k = dk(c), W = k.H * 0.6, t = Math.max(30, k.S * 0.4)
  return out(k, [rect(0, 0, W, k.H), P(pt(t, t)).L(pt(W - t, t)).L(pt(W - t, k.H - t)).L(pt(t, k.H - t)).Z(true)], 'stem', 'stem')
}
export const drawSpace = (c: Ctx): Drawn => {
  const k = dk(c)
  return { strokes: [], left: 'none', right: 'none', advance: Math.round(k.H * 0.3 + k.S * 0.3) }
}

// ---- composites ----

/** Base + marks; the base keeps its own sidebearings whatever the mark's width. */
export const withMarks = (base: Drawn, marks: Contour[]): Drawn => {
  const b0 = bounds(base.contours ?? []), b1 = bounds([...(base.contours ?? []), ...marks])
  if (!b0 || !b1) return base
  return { ...base, contours: [...(base.contours ?? []), ...marks], lsb: (base.lsb ?? 0) - (b0.xMin - b1.xMin), rsb: (base.rsb ?? 0) - (b1.xMax - b0.xMax) }
}
export const inkCenter = (d: Drawn) => {
  const b = bounds(d.contours ?? [])
  return b ? (b.xMin + b.xMax) / 2 : 0
}

export { add, shift, ln, rect }
