import { type Contour, bounds, mapContour, skewX } from './geometry'
import { type Ctx, type Params, resolve } from './params'
import { expandStroke } from './stroke'
import type { Drawn, GlyphDef, Side, GlyphCategory } from './glyphs/types'

export type Glyph = {
  name: string
  unicode: number | null
  alts?: number[]
  category: GlyphCategory
  advance: number
  lsb: number
  rsb: number
  contours: Contour[]
  /** ink extents in final coordinates */
  xMin: number
  xMax: number
  yMin: number
  yMax: number
  anchorX: number
  /** why the project's skin left it as it was */
  undressed?: string
}

export const sideBearing = (c: Ctx, side: Side, cat: GlyphCategory) => {
  const base = (c.xh * 0.1 + c.V * 0.17) * c.p.spacing
  const capBoost = cat === 'upper' ? 1.22 : cat === 'figure' ? 1.1 : 1
  const ratio = { stem: 1, round: 0.62, diag: 0.18, open: 0.5, none: 0 }[side]
  return Math.round(base * ratio * capBoost)
}

export type SpacingOverride = { lsb?: number; rsb?: number; lsbDelta?: number; rsbDelta?: number }

/** A drawing whose ornaments reach past it: sides, centring and advance are those of its body. */
export type Placed = Drawn & { body?: { xMin: number; xMax: number }; undressed?: string }

export const buildGlyph = (def: GlyphDef, c: Ctx, sp: SpacingOverride = {}): Glyph => {
  const d: Placed = def.draw(c)
  const raw = [...d.strokes.flatMap((s) => expandStroke(s, c.pen)), ...(d.contours ?? [])]
  const ink = bounds(raw), b = ink && (d.body ?? ink)
  const lsb = (sp.lsb ?? d.lsb ?? sideBearing(c, d.left, def.category)) + (sp.lsbDelta ?? 0)
  const rsb = (sp.rsb ?? d.rsb ?? sideBearing(c, d.right, def.category)) + (sp.rsbDelta ?? 0)
  if (!b) {
    const advance = d.advance ?? lsb + rsb
    return { name: def.name, unicode: def.unicode, alts: def.alts, category: def.category, advance, lsb, rsb, contours: [], xMin: 0, xMax: 0, yMin: 0, yMax: 0, anchorX: advance / 2 }
  }
  // a centred glyph keeps its cell: sidebearing deltas only move the ink, by half their difference
  const centring = ((sp.lsbDelta ?? 0) - (sp.rsbDelta ?? 0)) / 2
  const dx = d.advance !== undefined && d.center ? (d.advance - (b.xMax - b.xMin)) / 2 - b.xMin + centring : lsb - b.xMin
  const skew = skewX(c.p.slant)
  const contours = raw.map((ct) => mapContour(ct, (p) => skew({ x: p.x + dx, y: p.y })))
  const fb = bounds(contours)!
  return {
    name: def.name,
    unicode: def.unicode,
    alts: def.alts,
    category: def.category,
    advance: d.advance ?? Math.round(b.xMax - b.xMin + lsb + rsb),
    lsb: Math.round(b.xMin + dx),
    rsb: Math.round((d.advance ?? b.xMax - b.xMin + lsb + rsb) - (b.xMax + dx)),
    contours,
    xMin: fb.xMin,
    xMax: fb.xMax,
    yMin: fb.yMin,
    yMax: fb.yMax,
    anchorX: (d.anchorX ?? (b.xMin + b.xMax) / 2) + dx,
    ...(d.undressed && { undressed: d.undressed }),
  }
}

export const buildGlyphs = (defs: GlyphDef[], p: Params, spacing: Record<string, SpacingOverride> = {}) => {
  const c = resolve(p)
  return defs.map((d) => buildGlyph(d, c, spacing[d.name]))
}
