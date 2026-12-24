import { decoProject, fracturaProject, newProject, organicProject, type Params, type Project } from '@lab/engine'
import { newMenguante } from './menguante/library'
import { newOsario } from './osario/library'

/** A place to start a typeface from: a glyph library with its design space and knobs already set. */
export type Start = {
  id: string
  label: string
  /** how far from a text face it stands */
  use: 'propio' | 'texto' | 'titular' | 'experimental'
  /** what it looks like and what it is for, in one line */
  note: string
  make: (id: string, family: string) => Project
}

/** The sans kit with other bones: the same change on every master keeps the family interpolable. */
const sans = (patch: Partial<Params>, heavy: Partial<Params>, brief: Partial<Project['brief']>, thin: Partial<Params> = {}) => (id: string, family: string): Project => {
  const base = newProject(id, family)
  return { ...base, brief: { ...base.brief, ...brief }, masters: base.masters.map((m) => ({ ...m, params: { ...m.params, ...patch, ...(m.id === 'bold' ? heavy : m.id === 'light' ? thin : {}) } })) }
}

/**
 * The book roman: Light, Regular and Bold sit on the masters, so the axis ends at Bold.
 * `narrowH`: the H is the only capital with two full stems, so it outgrows the O as the weight goes up; its width gives that back.
 * The engine's serifs grow with the stem, so the heavy master asks for shorter ones.
 */
const roman = (patch: Partial<Params>, thin: Partial<Params>, heavy: Partial<Params>, narrowH: number, brief: Partial<Project['brief']>) => (id: string, family: string): Project => {
  const p = sans({ serif: 'bracket', ...patch }, heavy, brief, thin)(id, family)
  return {
    ...p, axes: p.axes.map((a) => ({ ...a, max: 700 })), instances: p.instances.filter((i) => i.weightClass <= 700),
    masters: p.masters.map((m) => (m.id === 'bold' ? { ...m, location: { wght: 700 } } : m)),
    glyphEdits: { H: { paramDeltas: { width: -narrowH }, note: 'De partida, más estrecha: sus dos astas gruesas la ensanchan frente a la O.' } },
  }
}

export const STARTS: Start[] = [
  { id: 'lienzo', label: 'Lienzo vacío', use: 'propio', note: 'Nada dibujado. Cada letra nace de tu mano; las de una sans neutra quedan de guía.', make: (id, family) => ({ ...newProject(id, family), blank: { kept: [] } }) },
  { id: 'neutra', label: 'Neutra', use: 'texto', note: 'Sans limpia, de Light a ExtraBold. Para interfaces y texto corrido.', make: newProject },
  { id: 'humanista', label: 'Humanista', use: 'texto', note: 'Sans con contraste, eje inclinado y formas abiertas. Para leer largo.', make: sans({ contrast: 0.5, stress: -22, aperture: 0.95, terminalCut: 0.1, squareness: 0, xHeight: 490, width: 0.95 }, { contrast: 0.56, width: 1 }, { purpose: 'Texto corrido', useCases: ['text'], personality: ['cálida', 'abierta'] }) },
  { id: 'redonda', label: 'Redonda', use: 'texto', note: 'Trazo parejo y puntas redondas. Para marcas amables e interfaces.', make: sans({ terminal: 'round', contrast: 0.02, squareness: 0.35, xHeight: 550, weight: 96, joinThin: 0.9, width: 1.08 }, { contrast: 0.08, weight: 170, joinThin: 0.7, width: 1.12 }, { purpose: 'Interfaz y marca', useCases: ['ui', 'logo'], personality: ['amable', 'suave'] }, { weight: 58 }) },
  { id: 'egipcia', label: 'Egipcia', use: 'texto', note: 'Serifas rectas y firmes. Para titulares con peso y texto editorial.', make: sans({ serif: 'slab', serifLength: 0.6, serifWeight: 0.85, contrast: 0.18 }, { contrast: 0.26 }, { purpose: 'Editorial', useCases: ['text', 'display'], personality: ['firme', 'editorial'] }) },
  { id: 'romana', label: 'Romana', use: 'texto', note: 'Serifas unidas al asta con una curva, eje inclinado y contraste de pluma. Para libros y prensa.', make: roman({ weight: 76, contrast: 0.56, stress: -18, xHeight: 452, capHeight: 652, ascender: 706, descender: -222, overshoot: 0.02, joinThin: 0.8, roundComp: 1.06, squareness: 0, aperture: 0.6, width: 1, spacing: 1 }, { weight: 56, contrast: 0.5, joinThin: 0.85 }, { weight: 122, contrast: 0.68, joinThin: 0.7, width: 1.05, serifLength: 0.25 }, 0.05, { purpose: 'Libros y prensa', useCases: ['text'], personality: ['clásica', 'serena'] }) },
  { id: 'didona', label: 'Didona', use: 'titular', note: 'Contraste extremo, serifas de hilo sin curva y gotas en bola. Para portadas y titulares grandes.', make: roman({ weight: 92, contrast: 0.75, stress: 0, xHeight: 470, capHeight: 690, ascender: 720, descender: -230, overshoot: 0.016, joinThin: 0.8, roundComp: 1.1, squareness: 0.12, aperture: 0.25, width: 0.98, serifBracket: 0, serifTip: 1, serifWeight: 0.85, serifLength: 0.62, ball: 1 }, { weight: 58, contrast: 0.66 }, { weight: 144, contrast: 0.75, width: 1.06, ball: 0.72, serifLength: 0.3 }, 0.07, { purpose: 'Portadas y titulares', useCases: ['display', 'editorial'], personality: ['elegante', 'dramática'] }) },
  { id: 'condensada', label: 'Condensada', use: 'titular', note: 'Estrecha, alta y de costados rectos. Para carteles y mucha letra en poco sitio.', make: sans({ width: 0.74, squareness: 0.6, xHeight: 570, aperture: 0.3, spacing: 0.85 }, { width: 0.8 }, { purpose: 'Titulares y carteles', useCases: ['display', 'poster'], personality: ['directa', 'compacta'] }) },
  { id: 'prisma', label: 'Prisma', use: 'titular', note: 'Triángulos y círculos macizos con cortes finos. Eje de esténcil.', make: (id, family) => decoProject(id, 'prisma', family) },
  { id: 'orbita', label: 'Órbita', use: 'titular', note: 'La geometría de Prisma con vértices redondeados; más legible.', make: (id, family) => decoProject(id, 'orbita', family) },
  { id: 'sigilo', label: 'Sigilo', use: 'titular', note: 'Una sola línea que dibuja triángulos y círculos y los atraviesa.', make: (id, family) => decoProject(id, 'sigilo', family) },
  { id: 'fractura', label: 'Fractura', use: 'titular', note: 'Gótica de pluma ancha, con curvas quebradas y remates en diamante.', make: fracturaProject },
  { id: 'espina', label: 'Espina', use: 'experimental', note: 'Tejido vivo: látigos, ramas y membranas. Eje de crecimiento.', make: organicProject },
  { id: 'osario', label: 'Osario', use: 'experimental', note: 'Hueso calado, cuernos curvos y agujas largas.', make: newOsario },
  { id: 'menguante', label: 'Menguante', use: 'titular', note: 'Astas góticas cortadas por un solo círculo y cuerpos de media luna. De Thin a Black.', make: newMenguante },
]

export const startOf = (id: string) => STARTS.find((s) => s.id === id)
