import type { Glyph } from './build'
import type { GlyphDef, Has } from './glyphs/types'
import type { Ctx, Params } from './params'

/**
 * A glyph library other than the engine's own sans. It signs itself in on load, whether it lives here (`styles`) or in another package,
 * and says everything the engine has to know of it: no other file asks for a library by its name.
 */
export type GlyphLibrary = {
  glyphs: () => GlyphDef[]
  /** the only params it reads, or the ones it never does (probed: changing them leaves glyphs, kerning and metrics untouched); with neither, it reads them all */
  reads?: readonly (keyof Params)[]
  ignores?: readonly (keyof Params)[]
  /** why a param it reads does nothing next to these others, in the designer's words */
  idle?: (p: Params, key: keyof Params) => string | undefined
  /** heights its drawings set by themselves, whatever is stored: metrics, guides and drawn letters read these */
  heights?: (p: Params) => Pick<Params, 'capHeight' | 'ascender' | 'descender'>
  /** the line taken from the ink of the default master, for a library that reads no ascender or descender */
  line?: (glyphs: Glyph[]) => { ascender: number; descender: number }
  /** OpenType features of its own, over the glyphs the font has */
  features?: (c: Ctx, has: Has) => string
  /** its italic is the same drawing, slanted */
  leans?: true
  /** slanted by design, with no roman to pair with: upright names and metadata, the lean lives in the outlines */
  upright?: true
  /** ornament around the letter (tendrils, webs): its white is measured on the body */
  ornate?: true
  /** its set is what it draws; without this, a family owes all of Latin Core before a release */
  partial?: true
  /** why the font Criadero does not breed it */
  noBreed?: string
}

/** The id of a registered library, or 'sans'. Open: a new library adds none here. */
export type Library = string

const libraries = new Map<string, GlyphLibrary>()
const knobs = (l: GlyphLibrary) => l.reads ?? l.ignores
/** One id, one library: a second one would take the place of the first in silence, and redraw its fonts. */
export const registerLibrary = (id: Library, library: GlyphLibrary) => {
  if (id === 'sans') throw new Error('"sans" is the engine\'s own glyph library: sign yours in under another id')
  const there = libraries.get(id)
  // a changed copy of the one that is there may take its place, as a test of apps/server does: it keeps the same list of knobs
  if (there && !(knobs(there) && knobs(there) === knobs(library))) throw new Error(`The glyph library "${id}" is already signed in: use another id`)
  libraries.set(id, library)
}
/** Undefined for the engine's own sans, and for an id nobody signed in. */
export const libraryOf = (id: string | undefined) => libraries.get(id ?? '')
/** The name it had, which a test of apps/server still uses. */
export const outerLibrary = libraryOf
export const isLibrary = (id: string) => id === 'sans' || libraries.has(id)
export const libraryIds = (): Library[] => ['sans', ...libraries.keys()]
/** Whether a family of this library owes the whole of Latin Core. */
export const owesAll = (id: string | undefined) => { const l = libraryOf(id); return !!l && !l.partial }
