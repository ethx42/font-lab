import { type Contour, type Pt, type Seg, add, len, lerpPt, mul, norm, pt, segAt, sub } from '../geometry'
import { splitCub } from '../glyphs/shapes'
import { mapPoints } from '../drawing'

/** A place on a contour. */
export type Cut = { seg: number; t: number }

const part = (s: Seg, a: number, b: number): Seg => {
  if (s.kind === 'L') return { kind: 'L', p0: lerpPt(s.p0, s.p1, a), p1: lerpPt(s.p0, s.p1, b) }
  const right = a > 0 ? splitCub([s.p0, s.c1, s.c2, s.p1], a)[1] : ([s.p0, s.c1, s.c2, s.p1] as const), [p0, c1, c2, p1] = b < 1 ? splitCub([...right], (b - a) / Math.max(1e-9, 1 - a))[0] : right
  return { kind: 'C', p0, c1, c2, p1 }
}
/** The stretch of a closed contour from one place forward to another. */
export const slice = (c: Contour, a: Cut, b: Cut): Seg[] => {
  if (a.seg === b.seg && a.t < b.t) return [part(c[a.seg], a.t, b.t)]
  const between = Array.from({ length: (b.seg - a.seg - 1 + c.length) % c.length }, (_, i) => c[(a.seg + 1 + i) % c.length])
  return [part(c[a.seg], a.t, 1), ...between, part(c[b.seg], 0, b.t)]
}
/** Closes a stretch through the given points with straight lines. */
export const close = (segs: Seg[], ...via: Pt[]): Contour => {
  const pts = [segs[segs.length - 1].p1, ...via, segs[0].p0]
  return [...segs, ...pts.slice(1).map((p, i): Seg => ({ kind: 'L', p0: pts[i], p1: p }))]
}
export const placeOf = (c: Contour, k: Cut) => segAt(c[k.seg], k.t)
/** Direction of travel at a place. */
export const headingOf = (c: Contour, k: Cut) => norm(sub(segAt(c[k.seg], Math.min(1, k.t + 0.01)), segAt(c[k.seg], Math.max(0, k.t - 0.01))))

/** Every place where the contour goes through the zero of `side` (a signed distance). `straight` = steps a line is read in, when the zero is not one. */
export const crossings = (c: Contour, side: (p: Pt) => number, straight = 1): Cut[] =>
  c.flatMap((s, seg) => {
    const n = s.kind === 'L' ? straight : 12, v = Array.from({ length: n + 1 }, (_, i) => side(segAt(s, i / n)))
    return v.slice(1).flatMap((b, i) => (v[i] > 0 !== b > 0 ? [{ seg, t: root(s, side, i / n, (i + 1) / n) }] : []))
  })
const root = (s: Seg, side: (p: Pt) => number, a: number, b: number) => {
  const up = side(segAt(s, b)) > 0
  for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (side(segAt(s, m)) > 0 === up) b = m; else a = m }
  return (a + b) / 2
}
/** The same cut on another master: in the same segment, at its crossing or as near as the segment comes; null when that is too far off. */
export const sameCut = (c: Contour, like: Cut, side: (p: Pt) => number, reach: number): Cut | null => {
  const s = c[like.seg], own = crossings([s], side).sort((a, b) => Math.abs(a.t - like.t) - Math.abs(b.t - like.t))[0]
  if (own) return { seg: like.seg, t: own.t }
  const t = Math.abs(side(s.p0)) < Math.abs(side(s.p1)) ? 0 : 1
  return Math.abs(side(segAt(s, t))) < reach ? { seg: like.seg, t } : null
}

/** Moves the points on the curve with `f`; each one's handles take the stretch of the map at that point, so what was smooth stays smooth. */
export const bend = (cs: Contour[], f: (p: Pt) => Pt): Contour[] => {
  const stretch = (p: Pt) => { const a = f(pt(p.x - 0.5, p.y - 0.5)), b = f(pt(p.x + 0.5, p.y + 0.5)); return pt(b.x - a.x, b.y - a.y) }
  return cs.map((c) => c.map((s): Seg => {
    const p0 = f(s.p0), p1 = f(s.p1)
    if (s.kind === 'L') return { kind: 'L', p0, p1 }
    const a = stretch(s.p0), b = stretch(s.p1), u = sub(s.c1, s.p0), v = sub(s.c2, s.p1)
    return { kind: 'C', p0, c1: pt(p0.x + u.x * a.x, p0.y + u.y * a.y), c2: pt(p1.x + v.x * b.x, p1.y + v.y * b.y), p1 }
  }))
}
/** Every point, handles too, through `f`. */
export const warp = (cs: Contour[], f: (p: Pt) => Pt): Contour[] => mapPoints(cs, (_c, _i, p) => f(p))
export const shift = (cs: Contour[], dx: number, dy = 0) => warp(cs, (p) => pt(p.x + dx, p.y + dy))
/** Half a turn around a point: the shape keeps its winding and its axis. */
export const turn = (cs: Contour[], cx: number, cy: number) => warp(cs, (p) => pt(2 * cx - p.x, 2 * cy - p.y))

const K = 0.5523
/** End of a stroke from `a` to `b`: a straight cut, or half a circle leaning out. */
export const capOf = (a: Pt, b: Pt, round: boolean): Seg[] => {
  if (!round) return [{ kind: 'L', p0: a, p1: b }]
  const m = lerpPt(a, b, 0.5), r = len(sub(a, b)) / 2, u = norm(sub(a, m)), d = pt(u.y, -u.x), tip = add(m, mul(d, r))
  return [
    { kind: 'C', p0: a, c1: add(a, mul(d, r * K)), c2: add(tip, mul(u, r * K)), p1: tip },
    { kind: 'C', p0: tip, c1: sub(tip, mul(u, r * K)), c2: add(b, mul(d, r * K)), p1: b },
  ]
}
/** Clockwise rectangle (solid, y up). */
export const box = (x0: number, y0: number, x1: number, y1: number): Contour => close([{ kind: 'L', p0: pt(x0, y0), p1: pt(x0, y1) }], pt(x1, y1), pt(x1, y0))
