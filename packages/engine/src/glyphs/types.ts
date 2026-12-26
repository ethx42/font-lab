import type { Ctx } from '../params'
import type { Stroke } from '../stroke'
import type { Contour } from '../geometry'

/** How a glyph side reads optically; drives default sidebearings (Tracy-style). */
export type Side = 'stem' | 'round' | 'diag' | 'open' | 'none'

export type Drawn = {
  strokes: Stroke[]
  /** extra ready-made contours (e.g. dots) */
  contours?: Contour[]
  left: Side
  right: Side
  /** x of the top/bottom diacritic anchors in glyph-local coordinates (defaults to ink center) */
  anchorX?: number
  /** fixed advance width (spaces, tabular figures) */
  advance?: number
  /** with a fixed advance: center the ink instead of using lsb */
  center?: boolean
  /** explicit sidebearings (override side kinds) */
  lsb?: number
  rsb?: number
}

export type GlyphCategory = 'lower' | 'upper' | 'figure' | 'punct' | 'symbol' | 'space' | 'accented'

export type GlyphDef = {
  name: string
  unicode: number | null
  category: GlyphCategory
  draw: (c: Ctx) => Drawn
  /** extra code points mapped to the same glyph (unicase: lowercase → caps) */
  alts?: number[]
  /** base glyph for composites (edits and kerning groups inherit from it) */
  base?: string
  /** what the library takes off the base to fit its marks; the base redrawn by the designer loses the same */
  trim?: (ink: Contour[], c: Ctx) => Contour[]
  /** proportional figure reached by OpenType pnum from `base`: the base's drawing and edits, its own spacing and kerning */
  feature?: 'pnum'
  /** kerning group of the left side (as the right glyph of a pair) */
  kl?: string
  /** kerning group of the right side (as the left glyph of a pair) */
  kr?: string
}

/** Every code point a glyph (or its def) answers to: its own plus the aliases. */
/** Whether the font holds a glyph: on an empty canvas most of a library is missing, and feature code may only name what is there. */
export type Has = (name: string) => boolean
export const all: Has = () => true

export const glyphCodepoints = (g: { unicode: number | null; alts?: number[] }): number[] => [...(g.unicode === null ? [] : [g.unicode]), ...(g.alts ?? [])]
