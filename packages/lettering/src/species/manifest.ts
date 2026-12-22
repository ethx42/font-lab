/**
 * What the composition schema and the agents' tools need to know of each species: its `source`, its own section of the
 * document and how both are described. Only zod here (the schema imports it); how a species draws is in ./index.
 */
import { LiquidStyleSchema, startLiquid } from '../liquid/style'
import { z } from 'zod'

/** The species a piece can name in `source.kind`, besides a font project. */
export const SPECIES_SOURCES = [
  z.object({ kind: z.literal('organic') }),
  /** Líquida: the liquid letter species, shaped by the `liquid` section */
  z.object({ kind: z.literal('liquid') }),
] as const

/** Sections of the document that belong to one species; absent = that species' own defaults. */
export const SPECIES_SECTIONS = { liquid: LiquidStyleSchema }

type Side = { source: string; sections: Partial<Record<string, unknown>> }
/** The sections an edit adds when a piece enters or leaves a species, so an older piece never changes on its way. */
export const startSections = (was: Side, now: Side) =>
  startLiquid({ liquid: was.source === 'liquid', section: was.sections.liquid as never }, { liquid: now.source === 'liquid', section: now.sections.liquid as never })
