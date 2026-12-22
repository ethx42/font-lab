/**
 * Counter field (spike A, analysis-nature-of-code §6.1): p' = p + Σ v(p) over a fixed number of steps, where every zone
 * (a counter or an aperture, an ellipse) pushes along its normal at full speed inside and falls off smoothly to nothing
 * `reach` × radius past the rim. Pure displacement: no point is added, dropped or reordered. Used in the letter frame
 * while a letter grows, and in the composition frame for what one letter (or the emblem's mirror) throws into another's.
 */
import { type Mat, type Pt, apply, arcLengths, smoothstep } from './geom'
import { CAP } from './organic/skeletons'
import type { Blob, Ribbon } from './brush'
import { edgeStraight } from './metrics'

export type Ellipse = { c: Pt; rx: number; ry: number }
/** `own`: whose zone it is (a counter index in the letter frame, a letter index in the composition); `to` maps points
 * into the zone's frame and `back` the push out of it (composition zones only). */
export type Zone = Ellipse & { own: number; to?: Mat; back?: Mat }
export type Field = { zones: Zone[]; strength: number; reach: number }
export type RepelOpts = { anchor?: number; skip?: number; weight?: (p: Pt, i: number) => number }

const FIELD_STEPS = 8
const FLAT = 0.085 * CAP

/** `anchor`: arc length over which the root eases in (it stays on its parent); `skip`: zones of this owner are ignored;
 * `weight`: per-point strength (0 pins the point). */
export const repel = (pts: Pt[], f: Field, { anchor = 0, skip = -1, weight }: RepelOpts = {}): Pt[] => {
  const L = anchor > 0 ? arcLengths(pts) : null
  return pts.map((p0, i) => {
    const w = (weight ? weight(p0, i) : 1) * (L ? smoothstep(0, anchor, L[i]) : 1)
    if (w <= 0) return p0
    let x = p0.x, y = p0.y
    for (let k = 0; k < FIELD_STEPS; k++) {
      let dx = 0, dy = 0
      for (const z of f.zones) {
        if (skip >= 0 && z.own === skip) continue
        const q = z.to ? apply(z.to, { x, y }) : { x, y }
        const ux = (q.x - z.c.x) / z.rx, uy = (q.y - z.c.y) / z.ry
        const d = Math.sqrt(ux * ux + uy * uy)
        const fall = 1 - smoothstep(1, 1 + f.reach, d)
        if (fall <= 0 || d === 0) continue
        const gx = ux / z.rx, gy = uy / z.ry
        const m = (f.strength * fall * 0.3 * Math.min(z.rx, z.ry)) / Math.sqrt(gx * gx + gy * gy)
        const b = z.back
        dx += b ? (b[0] * gx + b[2] * gy) * m : gx * m
        dy += b ? (b[1] * gx + b[3] * gy) * m : gy * m
      }
      if (dx === 0 && dy === 0) break
      x += dx * w
      y += dy * w
    }
    return { x, y }
  })
}

/**
 * Whether a field displacement kept the stroke's shape: it neither bunched up against a rim (a stroke aimed at a counter
 * stalls there) nor split across a zone (points pushed to both sides leave a long chord). If not, the caller falls back.
 */
export const graceful = (before: Pt[], after: Pt[]) => {
  const L0 = arcLengths(before), L1 = arcLengths(after)
  const ratio = L1[L1.length - 1] / Math.max(1e-6, L0[L0.length - 1])
  let seg0 = 0, seg1 = 0
  for (let i = 1; i < before.length; i++) (seg0 = Math.max(seg0, L0[i] - L0[i - 1])), (seg1 = Math.max(seg1, L1[i] - L1[i - 1]))
  return ratio > 0.8 && ratio < 1.25 && seg1 < 3 * seg0 + 2
}

/** Whether a point (or a chord midpoint, which still bridges) lies inside a zone, as `lim` × its normalised radius². */
const inZone = (p: Pt, f: Field, skip: number, lim: number) =>
  f.zones.some((z) => {
    if (z.own === skip) return false
    const q = z.to ? apply(z.to, p) : p
    return ((q.x - z.c.x) / z.rx) ** 2 + ((q.y - z.c.y) / z.ry) ** 2 < lim
  })

const mul = (a: Mat, b: Mat): Mat => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]]
const inv = (m: Mat): Mat => {
  const d = m[0] * m[3] - m[1] * m[2]
  const a = m[3] / d, b = -m[1] / d, c = -m[2] / d, e = m[0] / d
  return [a, b, c, e, -(a * m[4] + c * m[5]), -(b * m[4] + e * m[5])]
}

/** Kinds that grow and may be bent; everything else (bones, whips, connectors, drips) is fixed and pins what touches it. */
const GROWTH = new Set(['branch', 'thorn', 'thread'])

/**
 * The composition pass: bends every letter's growth (never its webs) out of the other letters' zones and, for the
 * emblem, out of the mirror images of all zones, so the twins made afterwards stay clear as well and the emblem stays
 * exactly symmetric. The push depends on position only and fades to nothing within `fade` of any fixed stroke: roots stay
 * on their strokes, and a branch, the twigs on it and the membrane in its crotch move together. `unit`: one em unit, for the straight-run guard.
 */
export const clearCounters = (ribbons: Ribbon[], blobs: Blob[], letters: { index: number; m: Mat; zones: Ellipse[] }[], strength: number, reach: number, fade: number, mirrorAxis: number | null, unit: number) => {
  const zones: Zone[] = letters.flatMap((l) => {
    const own = l.zones.map((z) => ({ ...z, own: l.index, to: inv(l.m), back: l.m }))
    if (mirrorAxis === null) return own
    const mm = mul([-1, 0, 0, 1, 2 * mirrorAxis, 0], l.m)
    return [...own, ...l.zones.map((z) => ({ ...z, own: -1, to: inv(mm), back: mm }))]
  })
  if (!zones.length) return
  // fixed strokes on a grid, for the distance to the nearest stroke edge
  const fixed = ribbons.filter((r) => !GROWTH.has(r.kind) && r.kind !== 'nest')
  const maxHw = Math.max(1, ...fixed.flatMap((r) => r.hw))
  const C = maxHw + fade, grid = new Map<string, { p: Pt; hw: number }[]>()
  for (const r of fixed) r.pts.forEach((p, i) => {
    const k = `${Math.floor(p.x / C)},${Math.floor(p.y / C)}`
    grid.get(k)?.push({ p, hw: r.hw[i] }) ?? grid.set(k, [{ p, hw: r.hw[i] }])
  })
  const weight = (p: Pt) => {
    const gx = Math.floor(p.x / C), gy = Math.floor(p.y / C)
    let best = fade
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of grid.get(`${gx + i},${gy + j}`) ?? []) best = Math.min(best, Math.hypot(p.x - q.p.x, p.y - q.p.y) - q.hw)
    return smoothstep(0, fade, best)
  }
  const f: Field = { zones, strength, reach }
  // what the field cannot bend gracefully clear is dropped, with the twigs rooted on it (letters build parents first)
  // their points on a grid as wide as the reach of the widest, so a lookup reads only its own and the next cells
  let D = 1
  for (const r of ribbons) for (const w of r.hw) D = Math.max(D, w)
  D += 1.5
  const near = new Map<string, { q: Pt; hw: number }[]>()
  const drop = (r: Ribbon) => r.pts.forEach((q, i) => {
    const k = `${Math.floor(q.x / D)},${Math.floor(q.y / D)}`
    near.get(k)?.push({ q, hw: r.hw[i] }) ?? near.set(k, [{ q, hw: r.hw[i] }])
  })
  const onDropped = (p: Pt) => {
    const gx = Math.floor(p.x / D), gy = Math.floor(p.y / D)
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const d of near.get(`${gx + i},${gy + j}`) ?? []) if (Math.hypot(p.x - d.q.x, p.y - d.q.y) < d.hw + 1.5) return true
    return false
  }
  const kept = ribbons.filter((r) => {
    if (!GROWTH.has(r.kind) || r.web) return true
    if (onDropped(r.pts[0])) return void drop(r)
    const w = r.pts.map((p) => weight(p))
    const moved = repel(r.pts, f, { skip: r.letter, weight: (_, i) => w[i] })
    // pinned points count too: growth rooted where a mirror twin lands inside another letter's counter has to go
    const stuck = moved.some((p, i) => inZone(p, f, r.letter, 0.85) || (i > 0 && inZone({ x: (p.x + moved[i - 1].x) / 2, y: (p.y + moved[i - 1].y) / 2 }, f, r.letter, 0.85)))
    // pressed against a rim, a stroke loses its tremor: one ironed into a straight run (§8: 8.5 % of the cap, hairs exempt) goes too
    const ironed = Math.max(...r.hw) >= 5 * unit && edgeStraight(moved, r.hw, unit) > Math.max(FLAT * unit, edgeStraight(r.pts, r.hw, unit) + 2 * unit)
    if (stuck || ironed || !graceful(r.pts, moved)) return void drop(r)
    r.pts = moved
    return true
  })
  ribbons.splice(0, ribbons.length, ...kept)
  // connectors are bent too (every letter's zones, ends held where they join their letters), and left as they were when
  // that is not graceful: they are structure, never dropped
  for (const r of ribbons) {
    if (r.kind !== 'connector') continue
    const n = r.pts.length - 1
    const moved = repel(r.pts, f, { skip: Number.NaN, weight: (_, i) => smoothstep(0, 0.2, Math.min(i, n - i) / n) })
    const ironed = edgeStraight(moved, r.hw, unit) > Math.max(FLAT * unit, edgeStraight(r.pts, r.hw, unit) + 2 * unit)
    if (!ironed && graceful(r.pts, moved)) r.pts = moved
  }
  // crotch membranes go with a dropped branch; the kept ones stay put, as the branch roots they fill do (moving their
  // free corners while the corners on the stroke hold would stretch them into slivers)
  const keptBlobs = blobs.filter((b) => b.kind !== 'membrane' || b.letter < 0 || !b.poly.some(onDropped))
  blobs.splice(0, blobs.length, ...keptBlobs)
}
