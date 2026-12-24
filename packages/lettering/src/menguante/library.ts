/** Menguante as a glyph library of the engine: importing this module signs it in. */
import { type Ctx, type Drawn, type GlyphDef, type Project, GLYPHS, newProject, registerLibrary } from '@lab/engine'
import { type Kit, kitOf } from './kit'
import { FIGURES, type Letter, LOWER, UPPER } from './letters'

const own = new Map(GLYPHS.map((g) => [g.name, g]))
const MADE = new Map(Object.entries({ ...LOWER, ...UPPER, ...FIGURES }))
/** Sidebearings in circles: straight sides ask for air, tips almost touch, as in the reference. */
const AIR: Record<Drawn['left'], number> = { stem: 0.4, round: 0.22, open: 0.08, diag: 0.1, none: 0 }
const CELL = (k: Kit) => Math.round(k.r * 2 + k.T * 1.5)

const draw = (make: (k: Kit) => Letter, figure: boolean, room: number) => (c: Ctx): Drawn => {
  const k = kitOf(c), { ink, left, right } = make(k), side = (s: Drawn['left']) => Math.round(AIR[s] * k.r * c.p.spacing * room)
  return { strokes: [], contours: ink, left, right, ...(figure ? { advance: Math.round(CELL(k) * (0.9 + 0.1 * c.p.spacing)), center: true } : { lsb: side(left), rsb: side(right) }) }
}

const glyphs = (() => {
  let defs: GlyphDef[] | null = null
  return () => (defs ??= [...own.values()].flatMap((g): GlyphDef[] => {
    if (g.name === '.notdef') return [g]
    if (g.category === 'space') return [{ ...g, draw: (c): Drawn => ({ strokes: [], left: 'none', right: 'none', advance: Math.round(kitOf(c).r * 1.15 * c.p.spacing) }) }]
    const make = MADE.get(g.name)
    return make && !g.feature ? [{ name: g.name, unicode: g.unicode, category: g.category, kl: g.name, kr: g.name, draw: draw(make, g.name in FIGURES, g.category === 'upper' ? 1.2 : 1) }] : []
  }))
})()

registerLibrary('menguante', {
  glyphs,
  reads: ['xHeight', 'weight', 'spacing', 'slant'],
  noBreed: 'El Criadero aún no cría Menguante: mueve su peso y su altura de x.',
})

const WEIGHTS: [name: string, wght: number][] = [['Thin', 100], ['ExtraLight', 200], ['Light', 300], ['Regular', 400], ['Medium', 500], ['SemiBold', 600], ['Bold', 700], ['ExtraBold', 800], ['Black', 900]]

/** Regular is the weight of the reference. It grows letter by letter: what is not drawn yet stays out of the font. */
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
    blank: { kept: glyphs().map((g) => g.name) },
  }
}
