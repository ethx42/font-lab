import { type Glyph, sideBearing } from './build'
import { flatten } from './geometry'
import type { GlyphDef } from './glyphs/types'
import { type Params, resolve } from './params'

/** A kerning pair. `left`/`right` are glyph names or class names (`@KR_x` / `@KL_x`). */
export type KernPair = { left: string; right: string; value: number }

/** Kerning classes: KL_x (left side of right glyph) and KR_x (right side of left glyph). */
export const kernGroups = (defs: GlyphDef[]): Record<string, string[]> => {
  const groups: Record<string, string[]> = {}
  for (const d of defs) {
    if (d.kr) (groups[`KR_${d.kr}`] ??= []).push(d.name)
    if (d.kl) (groups[`KL_${d.kl}`] ??= []).push(d.name)
  }
  return groups
}

/** Calibration knobs: power-mean exponent, white cap (× stem sidebearing, + x-height share), gain, closest approach after kerning (× stem sidebearing). */
export type KernTuning = { power: number; capS: number; capXh: number; gain: number; minGap: number }
/**
 * Calibrated on a synthetic sans (Light/Regular/Bold): AV ≈ −65, To ≈ −65, LT ≈ −70…−100, P. ≈ clamp, nn/no/oo/OO = 0, AA/VV = 0.
 * A plain mean (power 1) with a 2s cap leaks every round side's excess white into all its pairs (oo +15, no −10 at the gain
 * AV needs); a soft-min (power −0.5) weighs the closest approach like the eye does and keeps controls at 0.
 */
export const KERN_TUNING: KernTuning = { power: -0.5, capS: 6, capXh: 0, gain: 0.6, minGap: 1 }

const BAND = 10
const Y0 = -600
const NB = 240

type Profile = { left: Float64Array; right: Float64Array; yMin: number; yMax: number; advance: number; upper: boolean }

/** Leftmost/rightmost ink per 10-unit band (exact on the flattened outline, clipped to each band). */
const profile = (g: Glyph): Profile => {
  const left = new Float64Array(NB).fill(Infinity)
  const right = new Float64Array(NB).fill(-Infinity)
  const hit = (i: number, x: number) => {
    if (i < 0 || i >= NB) return
    if (x < left[i]) left[i] = x
    if (x > right[i]) right[i] = x
  }
  for (const c of g.contours) {
    const poly = flatten(c, 8)
    for (let k = 0; k < poly.length; k++) {
      const p = poly[k], q = poly[(k + 1) % poly.length]
      const lo = Math.min(p.y, q.y), hi = Math.max(p.y, q.y)
      const b0 = Math.floor((lo - Y0) / BAND), b1 = Math.floor((hi - Y0) / BAND)
      if (b0 === b1 || p.y === q.y) {
        hit(b0, p.x), hit(b0, q.x)
        continue
      }
      const xAt = (y: number) => p.x + ((y - p.y) * (q.x - p.x)) / (q.y - p.y)
      for (let i = Math.max(0, b0); i <= Math.min(NB - 1, b1); i++) {
        const ya = Math.max(lo, Y0 + i * BAND), yb = Math.min(hi, Y0 + (i + 1) * BAND)
        hit(i, xAt(ya)), hit(i, xAt(yb))
      }
    }
  }
  return { left, right, yMin: g.yMin, yMax: g.yMax, advance: g.advance, upper: g.category === 'upper' || g.category === 'figure' }
}

/** Tabular figures never kern (their cell is the point); their proportional alternates (pnum) do. */
const SKIP = new Set(['figure', 'space'])
const kerns = (d: GlyphDef) => !SKIP.has(d.category) || d.feature === 'pnum'

const representative = (key: string, members: GlyphDef[]) =>
  members.find((d) => d.name === key) ?? members.find((d) => !d.base) ?? members[0]

/** Automatic class kerning from outline profiles: pair white vs. the white each side makes against a stem. */
export const autoKern = (glyphs: Glyph[], defs: GlyphDef[], params: Params, strength = 1, tune: Partial<KernTuning> = {}): KernPair[] => {
  const t = { ...KERN_TUNING, ...tune }
  const byName = new Map(glyphs.map((g) => [g.name, g]))
  const usable = defs.filter((d) => d.name !== '.notdef' && kerns(d) && byName.get(d.name)?.contours.length)
  const side = (prefix: 'KR' | 'KL', key: (d: GlyphDef) => string | undefined) => {
    const groups = new Map<string, GlyphDef[]>()
    for (const d of usable) {
      const k = key(d)
      if (k) groups.set(k, [...(groups.get(k) ?? []), d])
    }
    return [...groups].map(([k, members]) => {
      const g = byName.get(representative(k, members).name)!
      return { cls: `@${prefix}_${k}`, prof: profile(g), minAdv: Math.min(...members.map((m) => byName.get(m.name)!.advance)) }
    })
  }
  const lefts = side('KR', (d) => d.kr)
  const rights = side('KL', (d) => d.kl)
  const ctx = resolve(params)
  const stem = (upper: boolean) => byName.get(upper ? 'H' : 'n')?.lsb ?? sideBearing(ctx, 'stem', upper ? 'upper' : 'lower')
  const mean = (sum: number, n: number) => (t.power === 1 ? sum / n : Math.pow(sum / n, 1 / t.power))
  const acc = (v: number) => (t.power === 1 ? v : Math.pow(Math.max(1, v), t.power))
  const out: KernPair[] = []
  for (const L of lefts) {
    for (const R of rights) {
      const a = L.prof, b = R.prof
      const zLo = Math.max(a.yMin, b.yMin), zHi = Math.min(a.yMax, b.yMax)
      if (zHi - zLo < 40) continue
      const sL = stem(a.upper), sR = stem(b.upper), s = (sL + sR) / 2
      const cap = s * t.capS + params.xHeight * t.capXh
      let sum = 0, sumL = 0, sumR = 0, n = 0, minD = Infinity
      for (let i = Math.max(0, Math.floor((zLo - Y0) / BAND)); i <= Math.min(NB - 1, Math.floor((zHi - Y0) / BAND)); i++) {
        const inkL = a.right[i] > -Infinity, inkR = b.left[i] < Infinity
        const gL = inkL ? a.advance - a.right[i] : cap
        const gR = inkR ? b.left[i] : cap
        const d = inkL && inkR ? gL + gR : cap
        if (inkL && inkR && d < minD) minD = d
        sum += acc(Math.min(d, cap))
        sumL += acc(Math.min(gL + sR, cap))
        sumR += acc(Math.min(sL + gR, cap))
        n++
      }
      if (!n) continue
      const A = mean(sum, n), ref = (mean(sumL, n) + mean(sumR, n)) / 2
      const lo = Math.ceil(Math.max(-0.3 * Math.min(L.minAdv, R.minAdv), Math.min(0, s * t.minGap - minD)) / 5) * 5
      const value = Math.min(40, Math.max(lo, Math.round((-(A - ref) * strength * t.gain) / 5) * 5))
      if (Math.abs(value) >= 10) out.push({ left: L.cls, right: R.cls, value })
    }
  }
  return out
}
