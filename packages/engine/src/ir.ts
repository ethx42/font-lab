import type { Contour } from './geometry'
import type { Glyph } from './build'
import { glyphCodepoints } from './glyphs/types'

/** Interchange format consumed by the Python production pipeline (pipeline/fontlab). */
export type IRContour = [[number, number], ...(['L', number, number] | ['C', number, number, number, number, number, number])[]]

export type IRGlyph = { advance: number; contours: IRContour[] }

export type IRMaster = {
  name: string
  style: string
  weightClass: number
  italic?: boolean
  location: Record<string, number>
  glyphs: Record<string, IRGlyph>
  kerning?: [string, string, number][]
}

/** One more source of the variable font, for the letters and pairs that need it. The static fonts and the designer never see it. */
export type IRSupport = { location: Record<string, number>; glyphs: Record<string, IRGlyph>; kerning: [string, string, number][] }

export type FontIR = {
  family: string
  version: string
  designer?: string
  vendor?: string
  license?: string
  licenseUrl?: string
  copyright?: string
  description?: string
  upm: number
  slant?: number
  metrics: { ascender: number; descender: number; xHeight: number; capHeight: number; stem: number }
  glyphOrder: string[]
  cmap: Record<string, string>
  masters: IRMaster[]
  supports?: IRSupport[]
  axes?: { tag: string; name: string; min: number; default: number; max: number }[]
  instances?: { name: string; location: Record<string, number> }[]
  kernClasses?: Record<string, string[]>
  features?: string
}

const r2 = (v: number) => Math.round(v * 100) / 100

export const contourToIR = (c: Contour): IRContour => [
  [r2(c[0].p0.x), r2(c[0].p0.y)],
  ...c.map((s) =>
    s.kind === 'L'
      ? (['L', r2(s.p1.x), r2(s.p1.y)] as ['L', number, number])
      : (['C', r2(s.c1.x), r2(s.c1.y), r2(s.c2.x), r2(s.c2.y), r2(s.p1.x), r2(s.p1.y)] as ['C', number, number, number, number, number, number]),
  ),
]

/*
 * What the font file stores as a whole number is whole in the IR, halves going up: the compiler cannot pack a fraction, and the blend of a
 * preview gives 859.9999999999999. Coordinates keep two decimals, and the slant and the places of the design space are fractions in the file.
 */
export const metricsToIR = (m: FontIR['metrics']): FontIR['metrics'] => ({
  ascender: Math.round(m.ascender), descender: Math.round(m.descender), xHeight: Math.round(m.xHeight), capHeight: Math.round(m.capHeight), stem: Math.round(m.stem),
})

export const kerningToIR = (left: string, right: string, value: number): [string, string, number] => [left, right, Math.round(value)]

export const glyphToIR = (g: Glyph): IRGlyph => ({ advance: Math.round(g.advance), contours: g.contours.map(contourToIR) })

export const cmapOf = (glyphs: Glyph[]) =>
  Object.fromEntries(glyphs.flatMap((g) => glyphCodepoints(g).map((u) => [String(u), g.name])))
