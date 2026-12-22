import type { Pt } from '@lab/engine'
import { wordField } from './compose'
import { trace } from './field'
import { layoutWord } from './letter'
import type { LiquidStyle } from './style'

/** Species units (x-height 1000, y down) to font units (y up). */
export const GLYPH_SCALE = 0.5

/** Air at each side of a sign: between two n's a quote slips into the room over them, so signs are spaced from their own ink. */
const SIGN_SIDE = 45

export type SpeciesGlyph = { char: string; advance: number; contours: Pt[][] }

/** What a letter keeps when it leaves its word: no rhythm between neighbours, no swash at the ends of the line, no overlap. */
const alone = (st: LiquidStyle): LiquidStyle => ({ ...st, rhythm: 0, entries: 0, overlap: 0, caption: null })

/**
 * Letters as glyphs: each one drawn with no neighbours, first form, one seed. The spacing is the species' own, read from
 * n·c·n: with sides measured that way, «n» next to any letter falls exactly where the word would put it.
 */
export const liquidGlyphs = (chars: string[], style: LiquidStyle, seed: number, cell = 5): SpeciesGlyph[] => {
  const st = alone(style)
  const at = (text: string[]) => layoutWord(text.map((char, index) => ({ char, index })), seed, st, text.map(() => ({ variant: 0 }))).letters
  const nn = at(['n', 'n']), pitch = nn[1].x - nn[0].x
  return chars.flatMap((char) => {
    const [l] = at([char])
    if (!l) return []
    const [n0, c, n1] = at(['n', char, 'n'])
    const left = c.x - n0.x - pitch, advance = Math.round((n1.x - n0.x - pitch) * GLYPH_SCALE)
    const field = wordField([l], st.fusion, cell)
    const contours = field ? trace(field.grid, field.word, 0.4) : []
    const ink = contours.map((poly) => poly.map((p) => ({ x: (p.x - l.x + left) * GLYPH_SCALE, y: -p.y * GLYPH_SCALE })))
    if (/[\p{Ll}\p{Lu}\p{Nd}]/u.test(char) || !ink.length) return [{ char, advance, contours: ink }]
    const xs = ink.flat().map((p) => p.x), x0 = Math.min(...xs), dx = SIGN_SIDE - x0
    return [{ char, advance: Math.round(Math.max(...xs) - x0) + 2 * SIGN_SIDE, contours: ink.map((poly) => poly.map((p) => ({ x: p.x + dx, y: p.y }))) }]
  })
}
