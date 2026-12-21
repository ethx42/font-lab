import { type Mat, type Pt, P, add, angleOf, arcLengths, compose, pointAt, rot, trs } from './geom'
import type { BaselinePath, Composition } from './schema'
import type { LetterPlan } from './types'

export type Item = { kind: 'letter'; index: number; char: string; plan: LetterPlan } | { kind: 'space'; index: number; advance: number }
export type Placement = { index: number; char: string; plan: LetterPlan; m: Mat; scale: number; word: number; center: Pt; tangent: Pt }

const rad = (d: number) => (d * Math.PI) / 180
const EM = 1000

/** Polyline of the baseline for a chord length C (y-down, starts at the origin). */
const pathPoints = (path: BaselinePath, C: number): Pt[] => {
  if (path.kind === 'arc' && Math.abs(path.bend) > 1e-3) {
    const h = path.bend * C * 0.5
    const R = (C * C / 4 + h * h) / (2 * Math.abs(h))
    const cy = h > 0 ? -h + R : -h - R
    const a0 = Math.atan2(0 - cy, 0 - C / 2), a1 = Math.atan2(0 - cy, C - C / 2)
    // |bend| ≤ 1 keeps the arc within a half circle, so the short way between the end angles is the right one
    const span = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0))
    return Array.from({ length: 97 }, (_, i) => P(C / 2 + R * Math.cos(a0 + (span * i) / 96), cy + R * Math.sin(a0 + (span * i) / 96)))
  }
  if (path.kind === 'bezier') {
    const p1 = P(path.c1[0] * C, -path.c1[1] * C), p2 = P(path.c2[0] * C, -path.c2[1] * C), p3 = P(C, 0)
    return Array.from({ length: 97 }, (_, i) => {
      const t = i / 96, m = 1 - t
      return P(3 * m * m * t * p1.x + 3 * m * t * t * p2.x + t * t * t * p3.x, 3 * m * m * t * p1.y + 3 * m * t * t * p2.y + t * t * t * p3.y)
    })
  }
  return [P(0, 0), P(C, 0)]
}

/** Place letters along the baseline: arc length for line/arc/bezier (rotated with the path), stepped and upright for diagonal. */
export const layout = (comp: Composition, items: Item[]): { placements: Placement[]; baseline: Pt[] } => {
  const { lead, tracking, path } = comp.layout
  const widths = items.map((it, k) => {
    if (it.kind === 'space') return it.advance
    const o = comp.letters[it.index]
    const sc = (o?.scale ?? 1) * (k === items.findIndex((x) => x.kind === 'letter') ? lead : 1)
    return it.plan.advance * sc
  })
  const gaps = Math.max(0, items.length - 1) * tracking * EM
  const total = Math.max(1, widths.reduce((s, w) => s + w, 0) + gaps)
  let pts = pathPoints(path, total)
  if (path.kind === 'arc' || path.kind === 'bezier')
    // rescale the chord until the arc itself is as long as the text
    for (let pass = 0; pass < 2; pass++) pts = pathPoints(path, (pts.at(-1)!.x - pts[0].x) * (total / Math.max(1, arcLengths(pts).at(-1)!)))
  const L = arcLengths(pts)
  const len = L[L.length - 1]
  const diag = path.kind === 'diagonal'
  const slope = diag ? Math.tan(rad(path.angle)) : 0
  const placements: Placement[] = []
  let s = 0, word = 0
  items.forEach((it, k) => {
    const w = widths[k]
    if (it.kind === 'space') {
      word++
      s += w + tracking * EM
      return
    }
    const mid = s + w / 2
    const at = diag ? { p: P(mid, mid * slope), d: P(1, 0) } : pointAt(pts, L, mid / len)
    const o = comp.letters[it.index]
    const sc = w / it.plan.advance
    const ang = diag ? 0 : angleOf(at.d)
    const off = rot(P((o?.dx ?? 0) * EM, (o?.dy ?? 0) * EM), ang)
    const c = add(at.p, off)
    const m = compose(trs(c.x, c.y, ang + rad(o?.rotate ?? 0), sc), [1, 0, 0, 1, -it.plan.advance / 2, 0])
    placements.push({ index: it.index, char: it.char, plan: it.plan, m, scale: sc, word, center: c, tangent: diag ? P(Math.cos(Math.atan(slope)), Math.sin(Math.atan(slope))) : at.d })
    s += w + tracking * EM
  })
  return { placements, baseline: diag ? [P(0, 0), P(total, total * slope)] : pts }
}
