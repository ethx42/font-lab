import { type Contour, type Pt, pt, add, sub, mul, norm, leftNormal, intersect, lerp, clamp, deg, rad } from '../../geometry'
import type { Cap, Stroke } from '../../stroke'
import { sk } from '../../skeleton'
import type { CubiertaParams } from './params'

/** Reference body width: roofs rise in proportion to a glyph's width, so every roof shares one pitch at a given wdth. */
export const REF_W = 440

/** Drawing frame of one glyph (one height alternate). Centerline coordinates; the ink box starts at x = 0. */
export type Frame = {
  p: CubiertaParams
  s: number
  hs: number
  W: number
  x0: number
  x1: number
  xm: number
  /** HGHT: eave height of the default form */
  Hb: number
  /** eave height (ink top) of this alternate */
  H: number
  /** floor line (centerline), shared by all alternates */
  F: number
  /** roof ink-top at x0, xm, x1 */
  yL: number
  yM: number
  yR: number
  /** ink top of the roof line at x */
  top: (x: number) => number
  /** roof angle (deg) at x; `right` picks the right pitch at the ridge */
  ang: (x: number, right?: boolean) => number
  /** vertical radius of round bottoms (∝ HGHT, so it never kinks) */
  ry: number
  /** bottom centerline of rounds (with overshoot) */
  bot: number
  k: number
}

/** `roof`: 'full' (any pitch), 'shed' (gables flatten, sheds stay: letters whose stem would turn a gable into an arrow), 'flat'. */
export type RoofKind = 'full' | 'shed' | 'flat'

export const frame = (p: CubiertaParams, baseW: number, alt = 0, kind: RoofKind = 'full'): Frame => {
  const s = p.stroke, hs = s / 2
  const W = baseW * p.width
  const Hb = p.height
  const a = alt === 0 ? { lift: 1, peak: p.peak, pitch: 1 } : p.alts[alt - 1]
  const F = p.floor * Hb
  const H = F + (Hb - F) * a.lift
  // rise ∝ pitch · height · (a + b·width): a product of per-axis linear terms, so the master grid interpolates it exactly
  const kindMul = kind === 'flat' ? 0 : kind === 'shed' ? Math.abs(a.peak) : 1
  const rise = kindMul * p.pitch * a.pitch * 0.34 * Hb * (0.6 + 0.4 * p.width) * clamp(baseW / REF_W, 0.3, 1.3)
  const x0 = hs, x1 = hs + W, xm = hs + W / 2
  const yL = H + rise * Math.max(0, -a.peak)
  const yR = H + rise * Math.max(0, a.peak)
  const yM = H + rise * (1 - Math.abs(a.peak) / 2)
  const top = (x: number) => (x <= xm ? lerp(yL, yM, (x - x0) / (xm - x0)) : lerp(yM, yR, (x - xm) / (x1 - xm)))
  const ang = (x: number, right = false) => (x < xm || (x === xm && !right) ? deg(Math.atan2(yM - yL, xm - x0)) : deg(Math.atan2(yR - yM, x1 - xm)))
  return { p, s, hs, W, x0, x1, xm, Hb, H, F, yL, yM, yR, top, ang, ry: 0.3 * Hb, bot: hs - Math.round(0.012 * Hb), k: 0.6 }
}

export const perp: Cap = { kind: 'flat' }
export const cut = (angle: number): Cap => ({ kind: 'flat', angle })
export const V: Cap = cut(90)
export const Hz: Cap = cut(0)

/** Open polyline, square corners at every inner node. */
export const poly = (f: Frame, pts: Pt[], start: Cap = perp, end: Cap = perp): Stroke => ({
  nodes: pts.map((q, i) => ({ p: q, w: f.s, corner: i > 0 && i < pts.length - 1 })),
  segs: pts.slice(1).map(() => ({ kind: 'L' as const })),
  start,
  end,
})

/** Closed polygon with square corners. */
export const ring = (f: Frame, pts: Pt[]): Stroke => ({
  nodes: pts.map((q) => ({ p: q, w: f.s, corner: true })),
  segs: pts.map(() => ({ kind: 'L' as const })),
  closed: true,
})

/** Path builder with the monoline width preset (rounds = quarter superellipses). */
export const path = (f: Frame, x: number, y: number, corner = false) => {
  const o = (c: boolean) => ({ w: f.s, corner: c })
  const b = sk(x, y, o(corner))
  const api = {
    L: (q: Pt, c = false) => (b.line(q.x, q.y, o(c)), api),
    Q: (q: Pt, axis: 'h' | 'v', c = false) => (b.quad(q.x, q.y, axis, f.k, o(c)), api),
    C: (c1: Pt, c2: Pt, q: Pt, c = false) => (b.curve(c1, c2, q.x, q.y, o(c)), api),
    done: (start: Cap = perp, end: Cap = perp) => b.done(start, end),
    close: () => b.close(),
  }
  return api
}

/** Square dot / block: a stroke of width `w` from (x, y0) to (x, y1). */
export const block = (x: number, y0: number, y1: number, w: number): Stroke => ({
  nodes: [{ p: pt(x, y0), w }, { p: pt(x, y1), w }],
  segs: [{ kind: 'L' }],
  start: perp,
  end: perp,
})

/** Roof centerline nodes over [xa, xb] (ridge node fixed at xm) so the ink top follows `top` exactly. */
export const roof = (f: Frame, xa = f.x0, xb = f.x1): [Pt, Pt, Pt] => {
  const A = pt(xa, f.top(xa)), M = pt(f.xm, f.yM), B = pt(xb, f.top(xb))
  const d1 = norm(sub(M, A)), d2 = norm(sub(B, M))
  const o1 = sub(A, mul(leftNormal(d1), f.hs)), o2 = sub(M, mul(leftNormal(d2), f.hs))
  const up = pt(0, 1)
  const a = intersect(o1, d1, pt(xa, 0), up) ?? pt(xa, A.y - f.hs)
  const b = intersect(o2, d2, pt(xb, 0), up) ?? pt(xb, B.y - f.hs)
  const m = intersect(o1, d1, o2, d2) ?? pt(f.xm, M.y - f.hs / Math.cos(Math.atan2(d1.y, d1.x)))
  return [a, m, b]
}

/** Centerline y of the roof stroke at x (for strokes ending inside the roof). */
export const roofC = (f: Frame, x: number) => f.top(x) - f.hs / Math.cos(rad(f.ang(x)))

/** Corner of a flat cap at P (cut at `beta`°) on the stroke P→Q, on the side with min (or max) x. */
const capCorner = (P: Pt, Q: Pt, beta: number, hs: number, side: 'min' | 'max'): Pt => {
  const d = norm(sub(Q, P))
  const dir = pt(Math.cos(rad(beta)), Math.sin(rad(beta)))
  const cs = [1, -1].map((sd) => {
    const off = add(P, mul(leftNormal(d), hs * sd))
    return intersect(off, d, P, dir) ?? off
  })
  return side === 'min' ? (cs[0].x < cs[1].x ? cs[0] : cs[1]) : cs[0].x > cs[1].x ? cs[0] : cs[1]
}

/** End point on the line y = yAt(x) whose flat cap (cut at beta(x)) has its outer corner exactly at xEdge. */
export const flush = (f: Frame, xEdge: number, Q: Pt, yAt: (x: number) => number, beta: (x: number) => number, side: 'min' | 'max'): Pt => {
  let x = xEdge
  for (let i = 0; i < 6; i++) x += xEdge - capCorner(pt(x, yAt(x)), Q, beta(x), f.hs, side).x
  return pt(x, yAt(x))
}

/** Diagonal from the roof line down to a baseline point, both ends flush with the ink box where asked. */
export const onRoof = (f: Frame, xEdge: number, Q: Pt, side: 'min' | 'max') => flush(f, xEdge, Q, f.top, (x) => f.ang(x), side)
export const onBase = (f: Frame, xEdge: number, Q: Pt, side: 'min' | 'max', y = 0) => flush(f, xEdge, Q, () => y, () => 0, side)

export type SB = 'stem' | 'round' | 'open' | 'diag' | 'punct' | number

/** Sidebearings depend on the stroke only: constant across every master, so ss01 stem sharing is one GPOS value. */
export const bearing = (p: CubiertaParams, k: SB) => {
  if (typeof k === 'number') return k
  const s = p.stroke, stem = 0.62 * s + 46
  const v = { stem, round: stem * 0.82, open: 0.32 * s + 16, diag: 0.18 * s + 8, punct: 0.5 * s + 30 }[k]
  return Math.round(v * p.spacing)
}

/** Result of drawing one glyph: ink in a box [0, width] plus spacing kinds and roof kind (for accents). */
export type Out = {
  strokes: Stroke[]
  contours?: Contour[]
  width: number
  left: SB
  right: SB
  /** closed: the roof is drawn; open: stems are cut along it (accents ride the chord between stem tops) */
  top: 'closed' | 'open'
  f: Frame
}

/** Roof line accents sit on. */
export const accentLine = (o: Out) => (x: number) =>
  o.top === 'closed' ? o.f.top(x) : lerp(o.f.top(o.f.x0), o.f.top(o.f.x1), (x - o.f.x0) / (o.f.x1 - o.f.x0))
