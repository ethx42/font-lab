import { type Pt, flatten } from '../../geometry'
import { dir } from './brush'
import { type Params, resolve } from '../../params'
import { og, grow } from './organism'
import { reflect } from './dress'
import { ORGANIC_FORMS, formSpec, type Form } from '.'
import { VF_BLENDS } from './organicity'

/**
 * Web anchoring (no web built in mid-air): at every master and at the variable font's blends between them,
 * every mooring of an orb, sector, sheet or bridge, and the top of every dew strand, sits in the ink of a
 * stroke (the glyph's filled outline without its webs and engraved cuts) with a disc of MIN_DEPTH around it
 * all ink, and that disc is ink in the finished glyph too (an attachment disc covers a cut it lands on). An orb
 * holds on with ≥ 3 moorings spread over ≥ 180° around its hub, a sector with ≥ 2 on the flanks of its
 * opening, a sheet with ≥ 3; a dew strand hangs from its one mooring (its highest point).
 */
export const MIN_DEPTH = 3
export const ANCHOR_LOCS = [
  ...VF_BLENDS.masters.map(({ wght, GROW }) => `${wght}/${GROW}`),
  ...[[650, 50], [400, 50], [900, 50], [650, 0], [650, 100]].map(([w, g]) => `${w}/${g} blend`),
]

type Poly = { pts: Pt[]; x1: number; y0: number; y1: number }
const poly = (pts: Pt[]): Poly => ({ pts, x1: Math.max(...pts.map((p) => p.x)), y0: Math.min(...pts.map((p) => p.y)), y1: Math.max(...pts.map((p) => p.y)) })
/** Nonzero winding of p (ink CW, cuts CCW: a point in a cut is out of the ink). */
const winding = (ps: Poly[], p: Pt) => {
  let w = 0
  for (const { pts, x1, y0, y1 } of ps) {
    if (p.y < y0 || p.y > y1 || p.x > x1) continue
    for (let i = 0, n = pts.length; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % n], s = (b.x - a.x) * (p.y - a.y) - (p.x - a.x) * (b.y - a.y)
      if (a.y <= p.y) { if (b.y > p.y && s > 0) w++ }
      else if (b.y <= p.y && s < 0) w--
    }
  }
  return w
}
/** Distance from p to the nearest outline edge (a lower bound of its depth: edges inside other ink count too). */
const edgeDist = (ps: Poly[], p: Pt) => {
  let best = Infinity
  for (const { pts } of ps)
    for (let i = 0, n = pts.length; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % n], ex = b.x - a.x, ey = b.y - a.y, l2 = ex * ex + ey * ey
      const t = l2 > 0 ? Math.min(1, Math.max(0, ((p.x - a.x) * ex + (p.y - a.y) * ey) / l2)) : 0
      best = Math.min(best, Math.hypot(a.x + ex * t - p.x, a.y + ey * t - p.y))
    }
  return best
}
/** Depth of p in the ink: 0 outside; else the edge distance, or MIN_DEPTH when a disc that wide is all ink. */
const depth = (ps: Poly[], p: Pt) => {
  if (winding(ps, p) === 0) return 0
  const d = edgeDist(ps, p)
  if (d >= MIN_DEPTH) return d
  for (const r of [MIN_DEPTH / 2, MIN_DEPTH])
    for (let k = 0; k < 16; k++) {
      const q = dir((k * Math.PI) / 8)
      if (winding(ps, { x: p.x + q.x * r, y: p.y + q.y * r }) === 0) return d
    }
  return MIN_DEPTH
}
/** The disc of MIN_DEPTH around p is ink (nonzero winding) in the finished glyph. */
const inked = (ps: Poly[], p: Pt) =>
  winding(ps, p) !== 0 && [MIN_DEPTH / 2, MIN_DEPTH].every((r) => Array.from({ length: 16 }, (_, k) => dir((k * Math.PI) / 8)).every((q) => winding(ps, { x: p.x + q.x * r, y: p.y + q.y * r }) !== 0))
/** Largest angle between neighbouring moorings seen from the hub (≤ π: they spread over ≥ 180°). */
const maxGap = (hub: Pt, ps: Pt[]) => {
  const as = ps.map((p) => Math.atan2(p.y - hub.y, p.x - hub.x)).sort((a, b) => a - b)
  return Math.max(...as.map((a, i) => (i ? a - as[i - 1] : a + 2 * Math.PI - as[as.length - 1])))
}

export type Anchoring = { name: string; loc: string; webs: number; anchors: number; minDepth: number; fails: string[] }

/** Every form at the 4 masters (VF_BLENDS order) and the 5 blends: where its webs hold on, and what floats. */
export const webAnchoring = (corners: Params[], forms: Form[] = ORGANIC_FORMS): Anchoring[] => {
  const cs = corners.map(resolve)
  return forms.flatMap((fm) => {
    const name = fm.e.name + fm.suffix
    const ms = cs.map((c) => {
      const f = og(c, fm.v), spec = formSpec(f, fm), g = grow(f, fm.e.name, spec), cx = (spec.body[0] + spec.body[1]) / 2
      const [n0, n1] = g.parts.nests, ink = g.contours.filter((_, i) => i < n0 || (i >= n1 && i < g.parts.cuts[0]))
      const m = (p: Pt) => ({ x: 2 * cx - p.x, y: p.y })
      // ss01 grows half and reflects it: so do its webs
      const sym = fm.suffix === '.ss01'
      return {
        ink: (sym ? [...ink, ...reflect(ink, cx)] : ink).map((c) => flatten(c, 6)),
        all: (sym ? [...g.contours, ...reflect(g.contours, cx)] : g.contours).map((c) => flatten(c, 6)),
        webs: sym ? [...g.moorings, ...g.moorings.map((w) => ({ ...w, hub: w.hub && m(w.hub), anchors: w.anchors.map(m), ends: w.ends.map(m), strand: w.strand?.map(m) }))] : g.moorings,
      }
    })
    const at = (wt: number[]) => {
      const mixP = (get: (k: number) => Pt) => wt.reduce((q, w, k) => ({ x: q.x + get(k).x * w, y: q.y + get(k).y * w }), { x: 0, y: 0 })
      return {
        ink: ms[0].ink.map((pl, ci) => pl.map((_, pi) => mixP((k) => ms[k].ink[ci][pi]))),
        all: ms[0].all.map((pl, ci) => pl.map((_, pi) => mixP((k) => ms[k].all[ci][pi]))),
        webs: ms[0].webs.map((w, wi) => ({
          ...w,
          hub: w.hub && mixP((k) => ms[k].webs[wi].hub!),
          anchors: w.anchors.map((_, ai) => mixP((k) => ms[k].webs[wi].anchors[ai])),
          ends: w.ends.map((_, ai) => mixP((k) => ms[k].webs[wi].ends[ai])),
          strand: w.strand?.map((_, ai) => mixP((k) => ms[k].webs[wi].strand![ai])),
        })),
      }
    }
    const locs = [...cs.map((_, k) => at(cs.map((__, q) => (q === k ? 1 : 0)))), ...VF_BLENDS.weights.map(at)]
    return locs.map(({ ink, all, webs }, li): Anchoring => {
      const ps = ink.map(poly), fin = all.map(poly), fails: string[] = []
      let anchors = 0, minDepth = Infinity
      webs.forEach((w) => {
        const tag = `${name} ${w.kind} (counter ${w.counter})`
        const held = [...w.anchors, ...w.ends].map((p) => depth(ps, p))
        anchors += held.length
        held.forEach((d, i) => {
          minDepth = Math.min(minDepth, d)
          if (d < MIN_DEPTH) fails.push(`${tag}: ${i < w.anchors.length ? 'mooring' : 'stray end'} ${i} ${d ? `only ${d.toFixed(1)} u deep` : 'in the air'}`)
        })
        ;[...w.anchors, ...w.ends].forEach((p, i) => {
          if (!inked(fin, p)) fails.push(`${tag}: ${i < w.anchors.length ? 'mooring' : 'stray end'} ${i} not ink in the finished glyph`)
        })
        const need = { orb: 3, sector: 2, sheet: 3, bridge: 2, dew: 1, none: 0 }[w.kind]
        if (w.anchors.length < need) fails.push(`${tag}: ${w.anchors.length} moorings < ${need}`)
        if (w.kind === 'orb' && w.hub && maxGap(w.hub, w.anchors) > Math.PI) fails.push(`${tag}: moorings spread over ${((2 * Math.PI - maxGap(w.hub, w.anchors)) * 180 / Math.PI).toFixed(0)}° < 180°`)
        if (w.kind === 'sector' && w.hub && 2 * Math.PI - maxGap(w.hub, w.anchors) < Math.PI / 3) fails.push(`${tag}: moorings do not reach both flanks`)
        if (w.kind === 'dew' && w.strand && w.strand.some((p) => p.y > w.anchors[0].y + 0.5)) fails.push(`${tag}: strand rises above its mooring`)
      })
      return { name, loc: ANCHOR_LOCS[li], webs: webs.length, anchors, minDepth, fails }
    })
  })
}
