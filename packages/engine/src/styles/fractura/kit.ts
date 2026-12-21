import { type Contour, type Pt, type Seg, pt, add, sub, mul, norm, dot, cross, leftNormal, lerp, lerpPt, rad, bounds } from '../../geometry'
import type { Ctx } from '../../params'
import type { Drawn, Side } from '../../glyphs/types'

/**
 * Broken-pen construction: every stroke is a polyline swept by a broad nib held at a fixed angle,
 * so each segment is a parallelogram (Minkowski sum of segment and nib). Curves are facets whose
 * break points slide between an elliptic arc (fracture 0) and a chamfered corner (fracture 1).
 * Contour and point counts never depend on numeric params (masters stay compatible).
 */
export type Fx = {
  c: Ctx
  /** nib width (vertical stem = W·cos θ = S) */
  W: number
  /** nib angle, degrees from horizontal */
  th: number
  /** half nib vector */
  n: Pt
  /** vertical half-extent of the nib */
  ny: number
  hair: number
  fr: number
  /** Relieve (ss01): carve a bevel into every main stroke */
  relief: boolean
  xh: number
  ch: number
  asc: number
  dsc: number
  os: number
  /** horizontal proportion */
  w: (v: number) => number
  /** vertical stem thickness */
  S: number
  /** lowercase counter width */
  C: number
}

export const PEN_ANGLE = 40

export const fx = (c: Ctx, relief = false): Fx => {
  const th = PEN_ANGLE + c.p.stress / 3
  const S = c.p.weight
  const W = S / Math.cos(rad(th))
  const n = mul(pt(Math.cos(rad(th)), Math.sin(rad(th))), W / 2)
  return {
    c, W, th, n, ny: n.y,
    hair: Math.max(12, 0.55 * S * (1 - c.p.contrast)),
    fr: c.p.fracture ?? 0.85,
    relief,
    xh: c.xh, ch: c.ch, asc: c.asc, dsc: c.dsc, os: c.os,
    w: c.w, S,
    C: c.w(c.xh * 0.36),
  }
}

const poly = (ps: Pt[]): Contour => ps.map((p, i): Seg => ({ kind: 'L', p0: p, p1: ps[(i + 1) % ps.length] }))

/** Light comes from the upper left: the bevel sits on that side of each stroke. */
const LIGHT = norm(pt(-1, 0.35))

/**
 * Relieve cut: the stroke splits along its length into a narrow lit facet and a wide shaded one,
 * separated by a chiselled groove that runs from nib edge to nib edge (joins and spurs fill it back).
 */
const chisel = (f: Fx, P: Pt, Q: Pt, a: Pt): Contour[] => {
  const N = leftNormal(norm(sub(Q, P)))
  const t = Math.abs(dot(a, N)) * 2
  const g = Math.max(12, t * 0.18) / (t / 2)
  const c = (dot(a, LIGHT) >= 0 ? 1 : -1) * 0.36
  const band = (s1: number, s2: number) => quad(add(P, mul(a, (s1 + s2) / 2)), add(Q, mul(a, (s1 + s2) / 2)), mul(a, (s2 - s1) / 2))
  return [band(-1, c - g / 2), band(c + g / 2, 1)]
}

/** Quad P±a → Q±a, clockwise for cross(d, a) ≥ 0. */
const quad = (P: Pt, Q: Pt, a: Pt) => poly([sub(P, a), add(P, a), add(Q, a), sub(Q, a)])

/**
 * Nib stroke P→Q: a parallelogram. Near the nib direction the nib eases (continuously) into a
 * perpendicular hairline, so the vertex order never flips and interpolated masters never twist.
 */
export const seg = (f: Fx, P: Pt, Q: Pt, bev = false): Contour[] => {
  const d = norm(sub(Q, P)), N = leftNormal(d)
  const k = cross(d, f.n), s = Math.max(-1, Math.min(1, k / f.hair))
  const a = add(mul(f.n, s), mul(N, Math.max(0, f.hair / 2 - s * k)))
  return f.relief && bev ? chisel(f, P, Q, a) : [quad(P, Q, a)]
}

/** Hairline P→Q of fixed thickness (for strokes that travel along the nib: no side flip between masters). */
export const hair = (f: Fx, P: Pt, Q: Pt, t = f.hair): Contour[] => [quad(P, Q, mul(leftNormal(norm(sub(Q, P))), t / 2))]

/** Open polyline swept by the nib; `bev` marks which segments carry the Relieve bevel. */
export const path = (f: Fx, ps: Pt[], bev: boolean | ((i: number) => boolean) = false): Contour[] =>
  ps.slice(1).flatMap((q, i) => seg(f, ps[i], q, typeof bev === 'function' ? bev(i) : bev))

/** Closed loop swept by the nib (the counter emerges from the overlap). */
export const loop = (f: Fx, ps: Pt[], bev: boolean | ((i: number) => boolean) = false): Contour[] => path(f, [...ps, ps[0]], bev)

/** Two break points of a corner A→C→B: arc samples (fracture 0) → chamfer near C (fracture 1). */
export const facet = (f: Fx, A: Pt, C: Pt, B: Pt, chamfer = 0.3): [Pt, Pt] => {
  const O = sub(add(A, B), C)
  const arc = (u: number) => add(O, add(mul(sub(C, B), Math.cos(rad(u))), mul(sub(C, A), Math.sin(rad(u)))))
  return [lerpPt(arc(30), lerpPt(C, A, chamfer), f.fr), lerpPt(arc(60), lerpPt(C, B, chamfer), f.fr)]
}

/** Corner A→C→B as [A, b1, b2] (append B yourself or chain the next corner). */
export const corner = (f: Fx, A: Pt, C: Pt, B: Pt, chamfer = 0.3): Pt[] => [A, ...facet(f, A, C, B, chamfer)]

/** Ink line helpers: centreline y so the nib's ink touches a height. */
export const top = (f: Fx, y: number) => y - f.ny
export const bot = (f: Fx, y: number) => y + f.ny

/** Head / foot spur size. */
export const spur = (f: Fx) => f.S * 0.4

/** Stem with textura head and foot: short down-right strokes into and out of the vertical. Ink spans yb..yt. */
export const stemPts = (f: Fx, x: number, yb: number, yt: number, head = true, foot = true): Pt[] => {
  const e = spur(f)
  return [
    ...(head ? [pt(x - e, top(f, yt)), pt(x, top(f, yt) - e)] : [pt(x, top(f, yt))]),
    ...(foot ? [pt(x, bot(f, yb) + e), pt(x + e, bot(f, yb))] : [pt(x, bot(f, yb))]),
  ]
}
export const stem = (f: Fx, x: number, yb: number, yt: number, head = true, foot = true): Contour[] =>
  path(f, stemPts(f, x, yb, yt, head, foot), (i) => i === (head ? 1 : 0))

/** Diamond (lozenge) centred on p: the nib dragged perpendicular to itself. */
export const dia = (f: Fx, p: Pt, s = 0.5): Contour[] => {
  const u = mul(norm(pt(f.n.y, -f.n.x)), (f.W * s) / 2)
  return seg(f, sub(p, u), add(p, u))
}

export type Sb = Side | number

/** Sidebearing of a side kind, scaled by the spacing param. */
export const sb = (f: Fx, k: Sb, cap = false) => {
  if (typeof k === 'number') return k
  const r = { stem: 0.5, round: 0.34, diag: 0.1, open: 0.26, none: 0 }[k]
  return Math.round(f.C * r * f.c.p.spacing * (cap ? 1.15 : 1))
}

/**
 * Wrap contours as a Drawn. `body` = x range the sidebearings measure from (stem edges, not spurs);
 * defaults to the ink box.
 */
export const out = (f: Fx, contours: Contour[], left: Sb, right: Sb, o: { body?: [number | null, number | null]; cap?: boolean; anchorX?: number } = {}): Drawn => {
  const b = bounds(contours)
  const side = (k: Sb): Side => (typeof k === 'number' ? 'none' : k)
  if (!b) return { strokes: [], contours, left: side(left), right: side(right) }
  const x0 = o.body?.[0] ?? b.xMin, x1 = o.body?.[1] ?? b.xMax
  return {
    strokes: [], contours, left: side(left), right: side(right),
    lsb: Math.round(sb(f, left, o.cap) - (x0 - b.xMin)),
    rsb: Math.round(sb(f, right, o.cap) - (b.xMax - x1)),
    anchorX: o.anchorX ?? (x0 + x1) / 2,
  }
}

export { pt, lerp, lerpPt, add, sub, mul }

// ---- broken bowls: a box whose corners break into facets ----

export type Box = { x0: number; x1: number; yb: number; yt: number; ym?: number; xm?: number }
type Mid = 'L' | 'T' | 'R' | 'B'
const ORDER: Mid[] = ['L', 'T', 'R', 'B']
/** Default chamfers (TL, TR, BR, BL): small where the nib draws a hairline, large where it draws the thick diagonal. */
export const CH: Record<Mid, number> = { L: 0.42, T: 0.55, R: 0.42, B: 0.55 }

const mids = (b: Box) => {
  const ym = b.ym ?? (b.yb + b.yt) / 2, xm = b.xm ?? (b.x0 + b.x1) / 2
  return { L: pt(b.x0, ym), T: pt(xm, b.yt), R: pt(b.x1, ym), B: pt(xm, b.yb) } as Record<Mid, Pt>
}
/** Corner after mid `m` in clockwise order (L→TL, T→TR, R→BR, B→BL). */
const cornerAfter = (b: Box, m: Mid) => ({ L: pt(b.x0, b.yt), T: pt(b.x1, b.yt), R: pt(b.x1, b.yb), B: pt(b.x0, b.yb) })[m]

/**
 * Points of the broken bowl from mid `from` to mid `to`, clockwise (L→T→R→B) or counter-clockwise.
 * `ch` overrides corner chamfers keyed by the clockwise mid before the corner.
 */
export const arc = (f: Fx, b: Box, from: Mid, to: Mid, cw = true, ch: Partial<Record<Mid, number>> = {}): Pt[] => {
  const M = mids(b), k = { ...CH, ...ch }
  const step = cw ? 1 : 3
  const outPts: Pt[] = [M[from]]
  let m = from
  do {
    const nx = ORDER[(ORDER.indexOf(m) + step) % 4]
    const key = cw ? m : nx
    const [p1, p2] = facet(f, M[m], cornerAfter(b, key), M[nx], k[key])
    outPts.push(p1, p2, M[nx])
    m = nx
  } while (m !== to)
  return outPts
}

/** Full broken loop (12 points) starting at L, clockwise. */
export const ring = (f: Fx, b: Box, ch: Partial<Record<Mid, number>> = {}) => arc(f, b, 'L', 'L', true, ch).slice(0, -1)
