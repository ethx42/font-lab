import { liquidGlyphs } from '../liquid/glyph'
import { skeletonsOf } from '../liquid/letter'
import type { Typeface } from './fitness'
/**
 * The registry of species: everything a host (stage, server, workers, inspector) needs to draw a piece without asking what
 * kind of letters it has. A new species is its own module, an entry here and one in ./manifest.
 */
import { shownChars } from '../compose'
import type { Project } from '../engine-adapter'
import { liquidSource } from '../liquid/compose'
import type { Knob } from '../knobs'
import { LIQUID_PRESETS, LIQUID_SLIDERS, LiquidCaptionSchema, type LiquidCaption, liquidDefaults, liquidStyle } from '../liquid/style'
import { type Composition, type LetterOverride, type Source, STYLE_SLIDERS, StyleSchema } from '../schema'
import { organicSource } from '../sources'
import type { LetterSource } from '../types'
import { type Breeding, liquidBreeding, organicBreeding } from './breeding'
import { type Form, liquidForms, organicForms, projectForms } from './forms'

export type { Breeding } from './breeding'
export { formPiece, type Form } from './forms'

/** A font project the piece needs loaded before it can be drawn, as plain data. */
export type FontNeed = { project: string; location?: Record<string, number> }

/** The document section that shapes a species, as the inspector shows it. */
export type Section = {
  key: 'style' | 'liquid'
  title: string
  sliders: Knob[]
  values: (c: Composition) => Record<string, unknown>
  /** What each knob resets to. */
  defaults: (c: Composition) => Record<string, unknown>
  write: (c: Composition, patch: Record<string, unknown>) => Composition
  /** One-click starting points. */
  presets?: { id: string; label: string; hint: string; style: Record<string, unknown> }[]
  /** Offered to a piece that keeps an older edition; null when it has the current one. */
  upgrade?: (c: Composition) => { label: string; hint: string; patch: Record<string, unknown> } | null
  /** A small technical line under the word. */
  caption?: { read: (c: Composition) => LiquidCaption | null; fresh: () => LiquidCaption }
}

const STYLE_DEFAULTS = StyleSchema.parse({})
const styleSection: Section = {
  key: 'style',
  title: 'Estilo',
  sliders: STYLE_SLIDERS,
  values: (c) => c.style,
  defaults: () => STYLE_DEFAULTS,
  write: (c, patch) => ({ ...c, style: { ...c.style, ...patch } }),
}
const liquidSection: Section = {
  key: 'liquid',
  title: 'Líquida',
  sliders: LIQUID_SLIDERS,
  values: (c) => liquidStyle(c.liquid),
  defaults: (c) => liquidDefaults(liquidStyle(c.liquid)),
  write: (c, patch) => ({ ...c, liquid: { ...liquidStyle(c.liquid), ...patch } }),
  presets: LIQUID_PRESETS,
  upgrade: (c) => {
    const { edition } = liquidStyle(c.liquid)
    if (edition === 3) return null
    return edition === 2
      ? { label: 'Segunda edición', hint: 'Las mismas letras a–z, sin eñe, acentos, cifras ni signos. Pasar a la nueva solo añade esos caracteres.', patch: { edition: 3 } }
      : { label: 'Primera edición', hint: 'Esta pieza conserva las letras con las que se hizo. En ella Ritmo solo cambia las alturas.', patch: { edition: 3 } }
  },
  caption: { read: (c) => liquidStyle(c.liquid).caption, fresh: () => LiquidCaptionSchema.parse({}) },
}

export type Species = {
  label: string
  section: Section
  /** Fonts to load; `source` gets them in this order. */
  needs: (c: Composition) => FontNeed[]
  source: (c: Composition, fonts: LetterSource[]) => LetterSource
  /** The forms the letter at `index` can take; `fonts` are the projects of `needs`. Fewer than two leave nothing to choose. */
  forms: (c: Composition, char: string, index: number, fonts: Project[]) => Form[]
  /** Honours the shared Trazado section (baseline, tracking, case, mirror). */
  layout: boolean
  /** Letter overrides that act on it, besides seed, form, scale and offset. */
  letter: readonly Extract<keyof LetterOverride, 'rotate' | 'grow' | 'web'>[]
  /** How the Criadero breeds it, or why it cannot. The genome is its own business. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  breeding: (c: Composition) => Breeding<any> | string
  /** Its letters as glyphs of a typeface, or why they are not. */
  typeface: Typeface | string
  /** Its letters arrive fused: a finish that melts them has nothing to add. */
  fused?: boolean
}

export const SPECIES: Record<Source['kind'], Species> = {
  organic: {
    label: 'Orgánico (pincel)',
    section: styleSection,
    needs: () => [],
    source: organicSource,
    forms: organicForms,
    layout: true,
    letter: ['rotate', 'grow', 'web'],
    breeding: organicBreeding,
    typeface: 'El pincel orgánico crece sobre la palabra entera: sus letras no existen por separado. Su versión tipográfica en el laboratorio es Espina.',
  },
  liquid: {
    label: 'Líquida',
    section: liquidSection,
    needs: (c) => ((caption) => (caption ? [{ project: caption.font }] : []))(liquidStyle(c.liquid).caption),
    source: (_, [caption]) => liquidSource(caption ?? undefined),
    forms: liquidForms,
    layout: false,
    letter: [],
    breeding: liquidBreeding,
    typeface: {
      library: 'liquid',
      species: (c) => ({ style: liquidStyle(c.liquid), seed: c.seed }),
      chars: (c) => Object.keys(skeletonsOf(liquidStyle(c.liquid))),
      glyphs: (c, chars, cell) => liquidGlyphs(chars, liquidStyle(c.liquid), c.seed, cell),
    },
    fused: true,
  },
  font: {
    label: 'Fuente',
    section: styleSection,
    needs: ({ source }) => (source.kind === 'font' ? [{ project: source.project, location: source.location }] : []),
    source: (_, [font]) => font,
    forms: (c, char, index, [font]) => projectForms(c, char, index, font),
    layout: true,
    letter: ['rotate'],
    breeding: () =>
      'Esta pieza toma sus letras de una fuente ya dibujada, y el Criadero cría letras que se dibujan aquí: Orgánico (pincel) o Líquida.',
    typeface: 'Las letras de esta pieza ya son de una tipografía.',
  },
}

/** The species a piece can switch to without choosing a font project. */
export const DRAWN_SPECIES = (['organic', 'liquid'] as const).map((id) => ({ id, label: SPECIES[id].label }))

export const speciesOf = (c: Pick<Composition, 'source'>) => SPECIES[c.source.kind]

/** The characters a piece asks for and its letters cannot draw, once each; `fonts` are the projects of `needs`. */
export const undrawn = (c: Composition, fonts: Project[]) =>
  [...new Set(shownChars(c).filter((ch, i) => !/\s/u.test(ch) && !speciesOf(c).forms(c, ch, i, fonts).length))]
