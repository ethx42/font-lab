import type { Ctx } from '../../params'

/** One height alternate of the skyline: `lift` stretches the storey above the floor line, `peak` places the ridge (−1 shed high left · 0 gable · 1 shed high right), `pitch` scales the roof rise (0 = flat). */
export type RoofAlt = { lift: number; peak: number; pitch: number }

/** Cubierta's own DNA (kept apart from the global sans `Params`). Vertical sizes scale with `height`, horizontal ones with `width`; the stroke never changes across the axes. */
export type CubiertaParams = {
  /** monoline stroke weight in units */
  stroke: number
  /** body width factor: 0.5 very condensed → 2 very extended (wdth / 100) */
  width: number
  /** eave height of the default form (HGHT) */
  height: number
  /** roof pitch 0 (flat) → 1 (steep) (ROOF / 100) */
  pitch: number
  /** ridge position of the default form: −1 shed high left · 0 gable · 1 shed high right */
  peak: number
  /** floor line (crossbars, bowls, junctions) as a fraction of `height`; shared by every alternate */
  floor: number
  /** sidebearing multiplier */
  spacing: number
  /** the .h1 .h2 .h3 alternates */
  alts: [RoofAlt, RoofAlt, RoofAlt]
}

export const CUBIERTA_DEFAULTS: CubiertaParams = {
  stroke: 30,
  width: 1,
  height: 700,
  pitch: 0.5,
  peak: 0,
  floor: 0.44,
  spacing: 1,
  alts: [
    { lift: 0.6, peak: 1, pitch: 1 },
    { lift: 1.34, peak: -1, pitch: 1 },
    { lift: 1.62, peak: 0, pitch: 0 },
  ],
}

export const CUBIERTA_AXES = [
  { tag: 'wdth', name: 'Width', min: 50, default: 100, max: 200 },
  { tag: 'HGHT', name: 'Height', min: 480, default: 700, max: 1000 },
  { tag: 'ROOF', name: 'Roof', min: 0, default: 50, max: 100 },
]

export type Location = Record<string, number>

export const atLocation = (loc: Location, base: CubiertaParams = CUBIERTA_DEFAULTS): CubiertaParams => ({
  ...base,
  width: (loc.wdth ?? 100) / 100,
  height: loc.HGHT ?? base.height,
  pitch: (loc.ROOF ?? base.pitch * 100) / 100,
})

/** Project bridge: the global sans params drive the elastic library (weight → stroke, width, cap height, spacing). */
export const fromCtx = (c: Ctx): CubiertaParams => ({
  ...CUBIERTA_DEFAULTS,
  stroke: Math.round(c.p.weight * 0.45),
  width: c.p.width,
  height: c.p.capHeight,
  spacing: c.p.spacing,
})
