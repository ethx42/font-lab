import type { GlyphDef } from './glyphs/types'
import type { Params } from './params'

/** A glyph library drawn outside the engine (a lettering species). It signs itself in on load; the engine never imports it. */
export type OuterLibrary = {
  glyphs: () => GlyphDef[]
  /** the only params it reads */
  reads: (keyof Params)[]
  /** heights its drawings set by themselves, whatever is stored: metrics, guides and drawn letters read these */
  heights?: (p: Params) => Pick<Params, 'capHeight' | 'ascender' | 'descender'>
  /** its italic is the same drawing, slanted */
  leans?: true
  /** why the font Criadero does not breed it */
  noBreed?: string
}

/** The engine's own, drawn from skeletons. */
export const OWN_LIBRARIES = ['sans', 'deco', 'elastic', 'fractura', 'organic'] as const
export type OwnLibrary = (typeof OWN_LIBRARIES)[number]
export type Library = OwnLibrary | 'liquid' | 'osario' | 'menguante'

const outer = new Map<string, OuterLibrary>()
export const registerLibrary = (id: Exclude<Library, OwnLibrary>, library: OuterLibrary) => void outer.set(id, library)
export const outerLibrary = (id: string | undefined) => outer.get(id ?? '')
export const isLibrary = (id: string) => (OWN_LIBRARIES as readonly string[]).includes(id) || outer.has(id)
