/**
 * The registry of species: everything a host (stage, server, workers, inspector) needs to draw a piece without asking what
 * kind of letters it has. A new species is its own module, an entry here and one in ./manifest.
 */
import { organicVariants } from '../breed-organic'
import { liquidSource } from '../liquid/compose'
import { liquidVariants } from '../liquid/letter'
import { liquidStyle } from '../liquid/style'
import type { Composition, LetterOverride, Source } from '../schema'
import { organicSource } from '../sources'
import type { LetterSource } from '../types'

/** A font project the piece needs loaded before it can be drawn, as plain data. */
export type FontNeed = { project: string; location?: Record<string, number> }

export type Species = {
  label: string
  /** Fonts to load; `source` gets them in this order. */
  needs: (c: Composition) => FontNeed[]
  source: (c: Composition, fonts: LetterSource[]) => LetterSource
  /** How many forms it can draw of a character: only two or more are worth a control. */
  forms: (c: Composition, char: string) => number
  /** The form of a letter with no choice stored; null = the seed picks it. */
  plainForm: 0 | null
  /** Honours the shared Trazado and Estilo sections. */
  shared: boolean
  /** Letter overrides that act on it, besides seed, form, scale and offset. */
  letter: readonly Extract<keyof LetterOverride, 'rotate' | 'grow' | 'web'>[]
  /** Its letters arrive fused: a finish that melts them has nothing to add. */
  fused?: boolean
}

export const SPECIES: Record<Source['kind'], Species> = {
  organic: {
    label: 'Orgánico (pincel)',
    needs: () => [],
    source: organicSource,
    forms: (_, char) => organicVariants(char),
    plainForm: 0,
    shared: true,
    letter: ['rotate', 'grow', 'web'],
  },
  liquid: {
    label: 'Líquida (a–z)',
    needs: (c) => ((caption) => (caption ? [{ project: caption.font }] : []))(liquidStyle(c.liquid).caption),
    source: (_, [caption]) => liquidSource(caption),
    forms: (c, char) => liquidVariants(char, liquidStyle(c.liquid)),
    plainForm: null,
    shared: false,
    letter: [],
    fused: true,
  },
  font: {
    label: 'Fuente',
    needs: ({ source }) => (source.kind === 'font' ? [{ project: source.project, location: source.location }] : []),
    source: (_, [font]) => font,
    forms: () => 1,
    plainForm: 0,
    shared: true,
    letter: ['rotate'],
  },
}

export const speciesOf = (c: Pick<Composition, 'source'>) => SPECIES[c.source.kind]
