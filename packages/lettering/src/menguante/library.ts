/** Menguante as a glyph library of the engine: importing this module signs it in. */
import { type Ctx, type Drawn, type GlyphDef, type Project, GLYPHS, TARGET_CODEPOINTS, newProject, registerLibrary, bounds } from '@lab/engine'
import { type Kit, kitOf } from './kit'
import { FIGURES, type Letter, LOWER, UPPER } from './letters'
import { LETTERS, SIGNS, accented, plainOf, trimOf } from './more'

const own = new Map(GLYPHS.map((g) => [g.name, g]))
const MADE = new Map(Object.entries({ ...LOWER, ...UPPER, ...FIGURES }))
/** Sidebearings in circles: straight sides ask for air, tips almost touch, as in the reference. */
const AIR: Record<Drawn['left'], number> = { stem: 0.4, round: 0.22, open: 0.08, diag: 0.1, none: 0 }
const CELL = (k: Kit) => Math.round(k.r * 2.27 + k.T * 0.95)

const draw = (make: (k: Kit) => Letter, figure: boolean, room: number, least = 0) => (c: Ctx): Drawn => {
  const k = kitOf(c), { ink, left, right, span } = make(k), b = bounds(ink)!, [x0, x1] = span ?? [b.xMin, b.xMax], side = (s: Drawn['left']) => Math.round(Math.max(least, AIR[s] * k.r * room) * c.p.spacing)
  return { strokes: [], contours: ink, left, right, ...(figure ? { advance: Math.round(CELL(k) * (0.9 + 0.1 * c.p.spacing)), center: true } : { lsb: Math.round(side(left) + b.xMin - x0), rsb: Math.round(side(right) + x1 - b.xMax) }) }
}

/** Every character of Latin Core, by the letter, the sign or the base and marks that draw it. */
const makeOf = (ch: string): { make: (k: Kit) => Letter; base?: string; trim?: ReturnType<typeof trimOf> } | null => {
  const g = own.get([...own.values()].find((x) => x.unicode === ch.codePointAt(0))?.name ?? ''), plain = MADE.get(g?.name ?? '') ?? LETTERS[ch] ?? SIGNS[ch]
  if (plain) return { make: plain }
  const [base, ...marks] = [...ch.normalize('NFD')]
  if (!marks.length) return null
  const from = makeOf('\u0307' === marks[0] && base === 'i' ? 'i' : /[\u0328]/.test(marks[0]) ? base : plainOf(base))
  return from && { make: accented(ch, base, marks, from.make), base: marks[0] === '\u0328' ? base : plainOf(base), trim: trimOf(base, marks) }
}
const glyphs = (() => {
  let defs: GlyphDef[] | null = null
  return () => {
    if (defs) return defs
    const byCode = new Map([...own.values()].filter((g) => g.unicode !== null && !g.feature).map((g) => [g.unicode!, g]))
    const codes = [...new Set([...byCode.keys(), ...TARGET_CODEPOINTS['latin-core'], ...[...'≈≠≤≥'].map((ch) => ch.codePointAt(0)!)])]
    const nameOf = (u: number) => byCode.get(u)?.name ?? `uni${u.toString(16).toUpperCase().padStart(4, '0')}`
    return (defs = [own.get('.notdef')!, ...codes.flatMap((u): GlyphDef[] => {
      const g = byCode.get(u), ch = String.fromCodePoint(u), name = nameOf(u)
      if (g?.category === 'space') return [{ ...g, draw: (c): Drawn => ({ strokes: [], left: 'none', right: 'none', advance: Math.round(kitOf(c).r * 1.15 * c.p.spacing) }) }]
      const m = makeOf(ch)
      if (!m) return []
      const upper = /\p{Lu}/u.test(ch), base = m.base && nameOf(m.base.codePointAt(0)!), figure = name in FIGURES, kern = base ?? name
      const letter = /\p{L}/u.test(ch) && !'ªºƒ'.includes(ch)
      // signs share the kerning classes of the engine; the ones it does not kern stay out
      const sides = letter ? { kl: kern, kr: 'ďľťĽ'.includes(ch) ? name : kern } : { ...(g?.kl && { kl: g.kl }), ...(g?.kr && { kr: g.kr }) }
      const own2 = draw(m.make, figure, upper ? 1.2 : 1)
      return [{ name, unicode: u, category: base ? 'accented' : g?.category ?? (upper ? 'upper' : /\p{L}/u.test(ch) ? 'lower' : 'symbol'), ...(base && { base }), ...(m.trim && { trim: (ink, c) => m.trim!(kitOf(c), ink) }), ...sides, draw: own2 }]
    }),
    // proportional figures, reached by the pnum feature; the tabular ones stay the default
    ...Object.entries(FIGURES).map(([base, make]): GlyphDef => ({ name: `${base}.pnum`, unicode: null, category: 'figure', base, feature: 'pnum', kl: `${base}.pnum`, kr: `${base}.pnum`, draw: draw(make, false, 1.1, 42) }))])
  }
})()

registerLibrary('menguante', {
  glyphs,
  reads: ['xHeight', 'weight', 'spacing', 'slant'],
  // capitals stand two x-heights tall, and the line opens with them
  heights: (q) => { const capHeight = q.xHeight * 2, by = capHeight / q.capHeight; return { capHeight, ascender: q.ascender * by, descender: q.descender * by } },
  leans: true,
  noBreed: 'El Criadero aún no cría Sagat: mueve su peso y su altura de x.',
})

const WEIGHTS: [name: string, wght: number][] = [['Thin', 100], ['ExtraLight', 200], ['Light', 300], ['Regular', 400], ['Medium', 500], ['SemiBold', 600], ['Bold', 700], ['ExtraBold', 800], ['Black', 900]]

/** Regular is the weight of the reference. */
export const newMenguante = (id: string, family: string): Project => {
  const base = newProject(id, family), [, regular] = base.masters
  const master = (mid: string, name: string, wght: number, weight: number) => ({ id: mid, name, location: { wght }, params: { ...regular.params, xHeight: 400, capHeight: 800, ascender: 860, descender: -400, weight, contrast: 0 } })
  return {
    ...base,
    library: 'menguante',
    brief: { ...base.brief, intent: 'titular', purpose: 'Display modular: astas góticas cortadas por un solo círculo y cuerpos en forma de media luna.', useCases: ['display', 'logo', 'poster'], personality: ['afilada', 'lunar', 'sistemática'], constraints: 'Todo corte sale del mismo círculo, de radio media altura de x.' },
    axes: [{ tag: 'wght', name: 'Weight', min: 100, default: 400, max: 900 }],
    masters: [master('thin', 'Thin', 100, 44), master('regular', 'Regular', 400, 132), master('black', 'Black', 900, 190)],
    instances: WEIGHTS.map(([name, wght]) => ({ name, location: { wght }, weightClass: wght })),
  }
}
