/**
 * How each species breeds in the Criadero: its genome, what the designer can hold still and the words on screen. The host
 * draws the tiles and keeps the session; it never looks inside a genome.
 */
import { KNOBS, type LiquidGenome, LIQUID_VARIATION, letterLock, liquidBreed, liquidChild, liquidPatch, liquidProposal, liquidRoot } from '../breed-liquid'
import { ORGANIC_KNOBS, type OrganicGenome, organicGenomeBreed, organicPatch, organicProposal, organicRoot, organicTile, organicVariants } from '../breed-organic'
import { shownChars } from '../compose'
import type { Breed, Level } from '../engine-adapter'
import { liquidVariants } from '../liquid/letter'
import { liquidStyle } from '../liquid/style'
import type { Composition } from '../schema'

export type Breeding<G> = {
  root: G
  breed: Breed<G>
  /** Judging a candidate costs a render: do it off the main thread. */
  measured?: boolean
  /** The piece a tile draws. */
  tile: (g: G) => Composition
  /** Another value starts the session over (besides the piece's name and the root genome). */
  piece: unknown
  /** Every render input the genome does not carry. */
  carried: unknown
  levels: Record<Level, string>
  locks: { id: string; label: string; title: string }[]
  notes: { text: string; warn?: boolean }[]
  patch: (c: Composition, g: G) => Record<string, unknown>
  proposal: (c: Composition, g: G, steps: { generation: number; picks: number[]; level: Level }[]) => ReturnType<typeof liquidProposal> | ReturnType<typeof organicProposal>
}

const bare = (comp: Composition) => ({ ...comp, rev: 0, updatedAt: '' })

/** What each letter carries besides the genome's seed and variant (a letter with nothing else is no override). */
const placedOf = (comp: Composition) =>
  comp.letters.map((l) => {
    const { seed: _s, variant: _v, ...rest } = l ?? {}
    return Object.keys(rest).length ? rest : null
  })

const ORGANIC_TIPS: Record<Level, string> = {
  menos: 'Retoques: los mandos se mueven poco y cambia alrededor de una letra; la semilla de la palabra y el espejo, quietos',
  media: 'Parientes: los mandos se mueven como cuando los tocas a mano y cambian una o dos letras; a veces otra semilla para la palabra o el espejo',
  mas: 'Otra dirección: mandos lejos, tres letras de media, y más a menudo otra semilla, el espejo o las corrientes del crecimiento',
}
const KNOB_LOCKS = [
  { id: 'espejo', label: 'Espejo', title: 'Fijar el espejo: ninguna cría lo enciende ni lo apaga' },
  { id: 'weight', label: 'Peso', title: 'Fijar el peso del trazo' },
]

/** The organic brush: a genome is what the designer rolls by hand (knobs, seeds, Espejo, letters). */
export const organicBreeding = (comp: Composition): Breeding<OrganicGenome> | string => {
  const chars = shownChars(comp), placed = placedOf(comp)
  const letters = chars.flatMap((ch, i) => (organicVariants(ch) ? [{ id: letterLock(i), label: ch, title: `Fijar la letra ${i + 1} (${ch}): su forma pasa igual a todas las crías, y con ella la semilla de la palabra` }] : []))
  if (!letters.length) return `El pincel no dibuja ninguna letra de «${comp.text}»: no hay nada que criar.`
  const genes = new Set<string>([...ORGANIC_KNOBS, 'cppn', 'genome'])
  // every render input the genome does not carry
  const style = Object.fromEntries(Object.entries(comp.style).filter(([k]) => !genes.has(k)))
  return {
    root: organicRoot(comp),
    breed: organicGenomeBreed(comp),
    measured: true,
    tile: (g) => organicTile(comp, g),
    piece: [comp.text, comp.layout.case],
    carried: { ...bare(comp), seed: 0, style, layout: { ...comp.layout, mirror: false }, letters: placed },
    levels: ORGANIC_TIPS,
    locks: [...KNOB_LOCKS, ...letters],
    notes: comp.finish.texture === 'rd' ? [{ text: 'Las crías se ven con el rayado simple; al aplicarla, la pieza conserva sus estrías.', warn: true }] : [],
    patch: organicPatch,
    proposal: organicProposal,
  }
}

const LEVEL_TIPS = Object.fromEntries((['menos', 'media', 'mas'] as const).map((l) => {
  const v = LIQUID_VARIATION[l]
  return [l, `Mandos ±${Math.round(v.knobs * 100)} % · ${v.letters} letras de media${v.seed ? ` · semilla nueva ${Math.round(v.seed * 100)} %` : ''}`]
})) as Record<'menos' | 'media' | 'mas', string>

export const liquidBreeding = (comp: Composition): Breeding<LiquidGenome> | string => {
  const st = liquidStyle(comp.liquid), chars = shownChars(comp)
  const locks = chars.flatMap((ch, i) => (liquidVariants(ch, st) ? [{ id: letterLock(i), label: ch, title: `Fijar la letra ${i + 1} (${ch}): su forma pasa igual a todas las crías, y con ella la semilla de la palabra` }] : []))
  if (!locks.length) return `Líquida no dibuja ninguna letra de «${comp.text}» (solo a–z): no hay nada que criar.`
  const placed = placedOf(comp)
  const style = Object.fromEntries(Object.entries(st).filter(([k]) => !(KNOBS as readonly string[]).includes(k)))
  return {
    root: liquidRoot(comp),
    breed: liquidBreed(comp),
    tile: (g) => liquidChild(comp, g),
    piece: [comp.text, comp.layout.case, st.edition ?? 1, placed],
    carried: { ...bare(comp), seed: 0, liquid: { ...style, edition: st.edition ?? 1 }, letters: placed },
    levels: LEVEL_TIPS,
    locks,
    notes: st.edition === 2 ? [] : [{ text: 'Pieza de la primera edición: aquí Ritmo solo cambia alturas y las crías varían menos. «Pasar a la nueva», en el inspector, la lleva a las letras y el ritmo actuales (cambia su aspecto; se puede deshacer).', warn: true }],
    patch: liquidPatch,
    proposal: liquidProposal,
  }
}
