/** Líquida as a glyph library of the engine: importing this module signs it in. Projects keep its knobs and seed, never an outline. */
import { CHARSETS, GLYPHS, TARGET_CODEPOINTS, type Contour, type Ctx, type Drawn, type GlyphDef, bounds, glyphCodepoints, registerLibrary } from '@lab/engine'
import { z } from 'zod'
import { fitContour } from './curves'
import { liquidGlyphs } from './glyph'
import { skeletonsOf } from './letter'
import { LIQUID_START, type LiquidStyle, LiquidStyleSchema } from './style'

const SPACE = 260
type Cut = { advance: number; contours: Contour[] }
type Alphabet = { style: LiquidStyle; seed: number; cuts: Map<string, Cut> }

const alphabets = new Map<string, Alphabet>()
const alphabetOf = ({ species }: Ctx['p']): Alphabet => {
  const key = JSON.stringify(species ?? null)
  let a = alphabets.get(key)
  if (!a) {
    if (alphabets.size >= 6) alphabets.delete(alphabets.keys().next().value!)
    alphabets.set(key, (a = { style: LiquidStyleSchema.parse(species?.style ?? LIQUID_START), seed: species?.seed ?? 1, cuts: new Map() }))
  }
  return a
}
const cut = (p: Ctx['p'], char: string): Cut => {
  const a = alphabetOf(p)
  if (!a.cuts.has(char)) {
    const [g] = liquidGlyphs([char], a.style, a.seed)
    a.cuts.set(char, { advance: g?.advance ?? SPACE, contours: (g?.contours ?? []).map((c) => fitContour(c)).filter((c) => c.length > 1) })
  }
  return a.cuts.get(char)!
}

const draw = (char: string) => (c: Ctx): Drawn => {
  const { advance, contours } = cut(c.p, char), ink = bounds(contours), air = (c.p.spacing - 1) * 60
  // the species' own spacing, measured in n·c·n
  return ink ? { strokes: [], contours, left: 'none', right: 'none', lsb: ink.xMin + air, rsb: advance - ink.xMax + air } : { strokes: [], left: 'none', right: 'none', advance }
}

const blank = (c: Ctx): Drawn => ({ strokes: [], left: 'none', right: 'none', advance: Math.round(SPACE * c.p.spacing) })
const stem = (char: string) => [...char.normalize('NFD')][0]

/** Latin Core under the engine's own glyph names. One drawing serves both cases (the species is unicase). */
const glyphs = (() => {
  let defs: GlyphDef[] | null = null
  return () => {
    if (defs) return defs
    const names = new Set(CHARSETS['latin-core']), drawn = skeletonsOf({ edition: 3 })
    defs = GLYPHS.filter((g) => names.has(g.name)).flatMap(({ name, unicode, category, alts, draw: own }): GlyphDef[] => {
      if (name === '.notdef') return [{ name, unicode, category, draw: own }]
      if (unicode === null) return []
      if (category === 'space') return [{ name, unicode, category, alts, draw: blank }]
      const char = String.fromCodePoint(unicode).toLowerCase(), kern = /\p{L}/u.test(char) ? stem(char) : undefined
      return char in drawn ? [{ name, unicode, category, alts, draw: draw(char), kl: kern, kr: kern }] : []
    })
    const named = new Set(defs.flatMap(glyphCodepoints))
    // what the species draws and the engine's own list has no name for
    for (const u of TARGET_CODEPOINTS['latin-core']) {
      const char = String.fromCodePoint(u), low = char.toLowerCase(), kern = /\p{L}/u.test(low) ? stem(low) : undefined
      if (named.has(u) || !(low in drawn)) continue
      const category = !kern ? 'symbol' : low === char ? 'lower' : 'upper'
      defs.push({ name: `uni${u.toString(16).toUpperCase().padStart(4, '0')}`, unicode: u, category, draw: draw(low), kl: kern, kr: kern })
    }
    return defs
  }
})()

registerLibrary('liquid', {
  glyphs,
  reads: ['ascender', 'descender', 'spacing'],
  problem: ({ species }) => { const e = species && LiquidStyleSchema.safeParse(species.style).error; return e ? `species.style: ${z.prettifyError(e)}` : null },
  noBreed: 'Esta tipografía nació de una pieza de Líquida: se cría en Composición, en el Criadero de piezas.',
})
