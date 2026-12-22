import { type Project, newProject } from '@lab/engine'
import { GLYPH_SCALE } from '../liquid/glyph'
import type { Composition } from '../schema'
import { speciesOf } from './index'

const X_HEIGHT = 1000 * GLYPH_SCALE

/** A static font project whose glyphs are the letters of a piece, or why there is none. The piece is only read. */
export const fromPiece = (c: Composition, id: string, family: string): Project | string => {
  const { typeface, label } = speciesOf(c)
  if (typeof typeface === 'string') return typeface
  const base = newProject(id, family), [, regular] = base.masters
  return {
    ...base,
    library: typeface.library,
    brief: { ...base.brief, purpose: `Tipografía nacida de la pieza «${c.name}» (${label}, semilla ${c.seed}).`, useCases: ['display'] },
    axes: [],
    // the species spaces its own letters; the automatic pairs are tuned on a sans
    kerning: { ...base.kerning, auto: false },
    // unicase: capitals stand on the x-height; ascenders and marks need the room above
    masters: [{ ...regular, location: {}, params: { ...regular.params, xHeight: X_HEIGHT, capHeight: X_HEIGHT, species: typeface.species(c) } }],
    instances: [{ name: 'Regular', location: {}, weightClass: 400 }],
  }
}
