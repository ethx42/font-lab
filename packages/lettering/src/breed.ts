/**
 * Criadero of the organic brush, interactive selection (propuestas/analisis-nature-of-code.md §7): litters of CPPN genomes
 * bred from the one or two parents the designer picks. Pure and deterministic: the same parents, generation and seed give the
 * same litter. The core draws it plain (no spreading, no guard), so these litters are the ones it has always drawn.
 */
import { crossover, genomeFrom, mutate, type Genome } from './cppn'
import { type Breed, type Level, breedLitter } from './engine-adapter'
import type { Composition } from './schema'

export { LITTER } from './engine-adapter'

/** Coarse variation levels, σ of the weight mutation. Experiment 2: σ 0.03–0.05 moves 4–7 % of the ink, σ 0.8 is about a new genome. */
export const VARIATION: Record<Level, number> = { menos: 0.015, media: 0.03, mas: 0.08 }
export type Variation = Level
/** CPPN influence when the piece has it off (the amount experiment 2 used). */
export const CPPN_AMOUNT = 0.8

/** The genome the piece renders with today: its own, or the one compose draws from the seed. */
export const rootGenome = (c: Composition): Genome => c.style.genome ?? genomeFrom(c.seed)

/** One child: the two parents crossed by node (or the single parent), then mutated. */
export const offspring = (parents: Genome[], sigma: number, seed: number): Genome =>
  mutate(parents.length > 1 ? crossover(parents[0], parents[1], seed) : parents[0], sigma, seed)

const breedAt = (sigma: (level: Level) => number): Breed<Genome> => ({
  mutate: (g, level, _, seed) => mutate(g, sigma(level), seed),
  cross: (a, b, _, seed) => crossover(a, b, seed),
  key: (g) => g.join(','),
})
export const organicBreed = breedAt((level) => VARIATION[level])

export type LitterSpec = { parents: Genome[]; generation: number; seed: number; sigma: number; size?: number }

/** Slot 0 keeps the first parent. Child seeds leave σ out, so another variation level scales the same litter. */
export const litter = ({ sigma, ...spec }: LitterSpec): Genome[] => breedLitter(breedAt(() => sigma), { ...spec, level: 'media' }).children.map((c) => c.genome)

/** The style a genome brings (cppn is an amount, 0..1): tiles render with it and the saved proposal carries it. */
export const genomeStyle = (c: Composition, genome: Genome) => ({ cppn: c.style.cppn || CPPN_AMOUNT, genome })

/** A litter tile: the piece with the genome, never with reaction-diffusion (seconds per render). Render it with `fast`. */
export const tileComposition = (c: Composition, genome: Genome): Composition => ({
  ...c,
  style: { ...c.style, ...genomeStyle(c, genome) },
  finish: { ...c.finish, texture: 'hatch' },
})

/** How the kept genome was reached: the picks (0-based slots) in each generation and the σ that bred it. */
export type Lineage = { generation: number; picks: number[]; sigma: number }[]

/** compose_lettering input for the kept genome: a style patch only, so the server merges it over the saved piece. */
export const criaderoProposal = (c: Composition, genome: Genome, lineage: Lineage) => {
  const style = genomeStyle(c, genome)
  const steps = lineage.map((l) => `G${l.generation} ${l.picks.map((i) => `#${i + 1}`).join('×')} (σ ${l.sigma})`).join(' → ')
  const last = lineage.at(-1)
  return {
    name: c.name,
    patch: { style },
    title: `Criadero: generación ${last?.generation ?? 0}, cría #${(last?.picks[0] ?? 0) + 1}`,
    rationale: `Elegida en el Criadero por selección, sin escribir números: ${steps}. Solo cambia la CPPN (influencia ${style.cppn}, genoma de ${genome.length} pesos); el resto de la pieza queda igual.`.slice(0, 2000),
  }
}
