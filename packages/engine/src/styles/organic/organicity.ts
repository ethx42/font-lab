import { type Contour, type Pt, flatten } from '../../geometry'
import { type Params, resolve } from '../../params'
import { og, grow } from './organism'
import { ORGANIC_FORMS, formSpec, type Form } from '.'

/**
 * Organicity audit (analysis §8, measured instead of eyeballed): per glyph, the longest straight run of
 * outline against the cap height, thick:thin ratio, branch depth, membranes per junction and budgets.
 */
export type Organicity = {
  name: string
  /** longest outline run within 1 u of its chord, ÷ cap height */
  straight: number
  /** widest primary width ÷ finest whip width */
  ratio: number
  level: number
  junctions: number
  membranes: number
  webs: number
  webSpecs: number
  contours: number
  segments: number
  /** GROW of the measured location (0–1): dormant growth only needs to bud */
  grow: number
}

export const LIMITS = { straight: 0.1, ratio: 30, level: 3, contours: 150, segments: 2600 }
/**
 * Intentional straightness exceptions (§8 "except intentional"), each with its reason. The S spine inflects
 * between two bowls of ~170 u radius, so its centre stays within 1 u of the chord for ~110 u; only a visible
 * tremor would break it.
 */
export const STRAIGHT_EXCEPTIONS: Record<string, { limit: number; reason: string }> = {}
/** Exempt by construction from the straightness measure (reported, never silent). */
export const STRAIGHT_EXEMPT = ['corner webs (membranes along centrelines)', 'spider webs and silk (taut by nature)', 'sigils (geometric emblems)', 'hair tendrils < 10 u wide past their junction membrane']

const longestStraight = (c: Contour, tol = 1) => {
  const p = flatten(c, 8)
  const n = p.length
  let best = 0
  for (let i = 0; i < n - 1; ) {
    let j = i + 1
    for (; j < n; j++) {
      const a = p[i], b = p[j], dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy)
      if (L < 1e-6) continue
      let ok = true
      for (let k = i + 1; k < j && ok; k++) ok = Math.abs((p[k].x - a.x) * dy - (p[k].y - a.y) * dx) / L <= tol
      if (!ok) break
    }
    const a = p[i], b = p[j - 1]
    best = Math.max(best, Math.hypot(b.x - a.x, b.y - a.y))
    i = Math.max(i + 1, j - 1)
  }
  return best
}

export const organicity = (params: Params, names?: string[], forms: Form[] = ORGANIC_FORMS): Organicity[] => {
  const c = resolve(params)
  return forms.filter((fm) => !names || names.includes(fm.e.name + fm.suffix)).map((fm) => {
    const f = og(c, fm.v)
    const { contours, stats, parts } = grow(f, fm.e.name, formSpec(f, fm))
    // exempt by intent: webs run along stroke centrelines (hidden; their free edge is a sagging curve by
    // construction), nest strands are silk stretched between walls, hair tendrils (< 10 u past their membrane) are taut needles
    const hairs = new Set(stats.hairs)
    const within = (i: number, [a, b]: [number, number]) => i >= a && i < b
    const skip = (i: number) => hairs.has(i) || within(i, parts.webs) || within(i, parts.nests) || within(i, parts.sigils)
    const outlines = contours.filter((_, i) => !skip(i))
    return {
      name: fm.e.name + fm.suffix,
      straight: Math.max(...outlines.map((ct) => longestStraight(ct))) / c.ch,
      ratio: stats.maxW / stats.minW,
      level: stats.level,
      junctions: stats.junctions,
      membranes: stats.membranes,
      webs: stats.webs,
      webSpecs: stats.webSpecs,
      contours: contours.length,
      segments: contours.reduce((s, ct) => s + ct.length, 0),
      grow: f.grow,
    }
  })
}

/**
 * Longest straight run (fraction of cap height) the variable font shows between its masters: the four corner
 * masters' outlines blended linearly with each weight set, as a font renderer does. Same exemptions as above,
 * kept only where the contour is exempt in every master.
 */
/** The VF's four masters and the in-between locations the gate checks: edge midpoints and the centre. */
export const VF_BLENDS = {
  masters: [{ wght: 400, GROW: 0 }, { wght: 900, GROW: 0 }, { wght: 400, GROW: 100 }, { wght: 900, GROW: 100 }],
  weights: [[650, 50], [400, 50], [900, 50], [650, 0], [650, 100]].map(([w, g]) => {
    const t = (w - 400) / 500, u = g / 100
    return [(1 - t) * (1 - u), t * (1 - u), (1 - t) * u, t * u]
  }),
}
export const blendedStraight = (corners: Params[], weights: number[][], forms: Form[] = ORGANIC_FORMS) => {
  const cs = corners.map(resolve)
  return forms.map((fm) => {
    const rs = cs.map((c) => {
      const f = og(c, fm.v)
      return grow(f, fm.e.name, formSpec(f, fm))
    })
    const within = (i: number, [a, b]: [number, number]) => i >= a && i < b
    const skip = (i: number) => rs.every((r) => r.stats.hairs.includes(i)) || ['webs', 'nests', 'sigils'].some((k) => within(i, rs[0].parts[k as 'webs']))
    const worst = Math.max(...weights.map((wt) => {
      const mix = (ci: number, si: number, k: 'p0' | 'c1' | 'c2' | 'p1') =>
        rs.reduce((q, r, m) => {
          const sg = r.contours[ci][si], v: Pt = k === 'p0' || k === 'p1' ? sg[k] : sg.kind === 'C' ? sg[k] : sg.p0
          return { x: q.x + v.x * wt[m], y: q.y + v.y * wt[m] }
        }, { x: 0, y: 0 })
      return Math.max(...rs[0].contours.map((ct, ci) => (skip(ci) ? 0 : longestStraight(ct.map((sg, si) =>
        sg.kind === 'L' ? { kind: 'L', p0: mix(ci, si, 'p0'), p1: mix(ci, si, 'p1') } : { kind: 'C', p0: mix(ci, si, 'p0'), c1: mix(ci, si, 'c1'), c2: mix(ci, si, 'c2'), p1: mix(ci, si, 'p1') }) as Contour))))
    }))
    return { name: fm.e.name + fm.suffix, straight: worst / cs[0].ch }
  })
}

/**
 * Failures against the §8 limits, one line each (empty = organic enough). Gate: every corner of the design space.
 * Junctions count only once the growth emerges; below GROW 50 the growth is dormant, so buds (level 1) suffice.
 */
const letters = (name: string) => name.split('.')[0].split('_').length
export const organicityFailures = (rows: Organicity[]) =>
  rows.flatMap((r) => [
    r.straight >= (STRAIGHT_EXCEPTIONS[r.name.split('.')[0]]?.limit ?? LIMITS.straight) && `${r.name}: straight run ${(r.straight * 100).toFixed(1)} % of cap height`,
    r.ratio < LIMITS.ratio && `${r.name}: thick:thin ${r.ratio.toFixed(1)} < ${LIMITS.ratio}`,
    r.level < (r.grow >= 0.5 ? LIMITS.level : 1) && `${r.name}: branch depth ${r.level} < ${r.grow >= 0.5 ? LIMITS.level : 1}`,
    r.membranes < r.junctions && `${r.name}: ${r.junctions - r.membranes} junctions without membrane`,
    r.webs < r.webSpecs && `${r.name}: ${r.webSpecs - r.webs} corner webs hidden inside the strokes`,
    // a ligature (L_A) is two letters: twice the budget
    r.contours > LIMITS.contours * letters(r.name) && `${r.name}: ${r.contours} contours > ${LIMITS.contours * letters(r.name)}`,
    r.segments > LIMITS.segments * letters(r.name) && `${r.name}: ${r.segments} segments > ${LIMITS.segments * letters(r.name)}`,
  ].filter((x): x is string => !!x))

