import type { Blob, Ribbon } from './brush'
import type { Ellipse } from './field'
import type { Box, Outline, Pt } from './geom'
import type { Composition, LetterOverride, Style } from './schema'

/** A free stroke end a connector may grow from: position, outward direction, half-width (letter-local, y-down, em 1000). */
export type End = { id: number; p: Pt; d: Pt; hw: number }

/** Letter geometry in its own frame: brush ribbons, filled blobs and exact outlines (font glyphs, nonzero per group). */
export type LetterGeometry = { ribbons: Ribbon[]; blobs: Blob[]; fills: Outline[][] }

export type LetterPlan = {
  char: string
  advance: number
  /** above / below the baseline, positive */
  ascent: number
  descent: number
  ends: End[]
  /** samples of the letter body (connector fallback, hit tests) */
  body: Pt[]
  /** typical primary half-width, for scaling connectors and ornaments */
  hw: number
  /** counters and apertures the counter field keeps clear of other letters' growth (letter frame) */
  zones?: Ellipse[]
  build: (consumed: ReadonlySet<number>) => LetterGeometry
}

/** Letter-local point → the CPPN's fields (density, curl, species preference, striation phase), each −1..1 × style.cppn. */
export type Gene = (p: Pt) => number[]

export type PlanCtx = { index: number; char: string; seed: number; style: Style; override: LetterOverride | null; gene?: Gene }

/** Where letters come from: a font project through the engine, the organic brush, later anything else. */
export type LetterSource = {
  kind: string
  spaceAdvance: number
  /** Letters grown by the brush: the piece also gets the mirror, the counter field across letters and the ornaments. */
  grown?: boolean
  /** Letters that only exist as a whole word: draws the piece itself, instead of `plan` letter by letter. */
  whole?: (comp: Composition, opts: { fast?: boolean }) => Scene
  /** null: the source cannot draw this character (it is skipped like a space) */
  plan: (ctx: PlanCtx) => LetterPlan | null
}

export type PlacedLetter = { index: number; char: string; quad: Pt[]; center: Pt; box: Box }

export type Scene = {
  width: number
  height: number
  /** world → canvas scale (for finishes that need units per pixel) */
  unit: number
  ribbons: Ribbon[]
  blobs: Blob[]
  fills: { outlines: Outline[]; letter: number }[]
  letters: PlacedLetter[]
  /** the composition's seed, for finishes with their own noise */
  seed?: number
  stats: { ribbons: number; points: number; blobs: number; letters: number; ms: number }
}
