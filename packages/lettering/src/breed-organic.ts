/**
 * Criadero of the organic brush: a genome is what the designer rolls by hand, the style's knobs, the seed, Espejo, each letter's
 * own seed and variant, and the CPPN (its amount and weights) as one gene among them. Text, finish, canvas, the rest of the
 * layout and whatever else a letter carries are the piece's and stay out of it. Pure and deterministic.
 */
import { BudgetError, compose } from './compose'
import { crossover, genomeFrom, mutate as mutateWeights, type Genome } from './cppn'
import { type Breed, type Level, type Locks, sansSkeleton } from './engine-adapter'
import { clamp } from './geom'
import { type LetterGene, letterPatch, letterLock } from './breed-liquid'
import { type OrganicGauge, organicGauge } from './organic/gauge'
import { SKELETONS } from './organic/skeletons'
import { hash, type Rng, stream } from './rng'
import type { Composition, Style } from './schema'
import { organicSource } from './sources'

export const ORGANIC_KNOBS = ['grow', 'interlock', 'symmetry', 'chaos', 'weight', 'whip', 'swell', 'web', 'drip', 'hook', 'sigils', 'field', 'reach', 'silk', 'noise'] as const
export type OrganicKnob = (typeof ORGANIC_KNOBS)[number]
export type OrganicGenome = { seed: number; knobs: Record<OrganicKnob, number>; cppn: { amount: number; weights?: Genome }; mirror: boolean; letters: LetterGene[] }

/** Range of each knob, the step a full move takes in it and its grain. */
const RANGE: Record<OrganicKnob, { lo: number; hi: number; step: number; grain: number }> = Object.fromEntries(
  ORGANIC_KNOBS.map((k) => [k, k === 'weight' ? { lo: 0.03, hi: 0.3, step: 0.27, grain: 0.005 } : k === 'sigils' ? { lo: 0, hi: 12, step: 12, grain: 1 } : { lo: 0, hi: 1, step: 1, grain: 0.01 }]),
) as Record<OrganicKnob, { lo: number; hi: number; step: number; grain: number }>

/**
 * How far each level goes, the way the designer moves things by hand: a few knobs at a time. knobs = how many move (this many or
 * one more), step = how far each goes, in parts of its range, 0.6 to 1.4 times it (the designer's own single moves on «naswa» are
 * a quarter to two thirds of a range, median 0.43). letters = how many letters get another seed or variant on average («Otra
 * semilla: letra», the designer's most frequent roll); seed = chance of a new seed for the whole word; mirror = chance Espejo
 * flips; cppnOn = chance the growth network comes on where it is off, sigma = how far its weights move where it is on.
 */
export const ORGANIC_VARIATION: Record<Level, { knobs: number; step: number; letters: number; seed: number; mirror: number; cppnOn: number; sigma: number }> = {
  menos: { knobs: 1, step: 0.12, letters: 1, seed: 0, mirror: 0, cppnOn: 0, sigma: 0.03 },
  media: { knobs: 2, step: 0.3, letters: 1.5, seed: 0.25, mirror: 0.08, cppnOn: 0.15, sigma: 0.08 },
  mas: { knobs: 4, step: 0.45, letters: 3, seed: 0.5, mirror: 0.2, cppnOn: 0.3, sigma: 0.2 },
}
/** Lock names: a knob, «semilla», «espejo», «cppn», or «letra:3». A letter is drawn from the word's seed, so holding one holds it. */
const holdsSeed = (locks: Locks) => locks.has('semilla') || [...locks].some((l) => l.startsWith('letra:'))

const charsOf = (c: Composition) => [...(c.layout.case === 'upper' ? c.text.toUpperCase() : c.layout.case === 'lower' ? c.text.toLowerCase() : c.text)]
const newSeed = (r: Rng) => r.int(1, 2 ** 30)
const drawable = new Map<string, number>()
/** Skeletons the brush has for a character: hand-drawn variants, else one from the sans, else none (drawn as a space). */
export const organicVariants = (ch: string) => {
  if (/\s/u.test(ch)) return 0
  if (!drawable.has(ch)) drawable.set(ch, SKELETONS[ch]?.length ?? (sansSkeleton(ch) ? 1 : 0))
  return drawable.get(ch)!
}

/** The genome the piece renders with today. */
export const organicRoot = (c: Composition): OrganicGenome => ({
  seed: c.seed,
  knobs: Object.fromEntries(ORGANIC_KNOBS.map((k) => [k, c.style[k]])) as Record<OrganicKnob, number>,
  cppn: { amount: c.style.cppn, ...(c.style.genome && { weights: c.style.genome }) },
  mirror: c.layout.mirror,
  letters: charsOf(c).map((_, i) => ({ seed: c.letters[i]?.seed, variant: c.letters[i]?.variant })),
})

const same = (a?: Genome, b?: Genome) => a === b || (!!a && !!b && a.length === b.length && a.every((w, i) => w === b[i]))
/** The patch a genome is: seed, the style's knobs and CPPN, Espejo when it flips, each letter's seed and variant. The weights go
 * only when they changed: a patch cannot take a stored genome away, and does not need to. */
export const organicPatch = (c: Composition, g: OrganicGenome) => ({
  seed: g.seed,
  style: { ...g.knobs, cppn: g.cppn.amount, ...(g.cppn.weights && !same(g.cppn.weights, c.style.genome) && { genome: g.cppn.weights }) } as Partial<Style>,
  ...(g.mirror !== c.layout.mirror && { layout: { mirror: g.mirror } }),
  letters: letterPatch(c, g.letters),
})
/** The piece with a genome: what the patch becomes once merged. */
export const organicChild = (c: Composition, g: OrganicGenome): Composition => {
  const { style, layout, ...rest } = organicPatch(c, g)
  return { ...c, ...rest, style: { ...c.style, ...style }, layout: { ...c.layout, ...layout } }
}
/** What a tile draws: the child, with the plain hatch for the slow reaction-diffusion texture (seconds per render). */
export const organicTile = (c: Composition, g: OrganicGenome): Composition => {
  const k = organicChild(c, g)
  return k.finish.texture === 'rd' ? { ...k, finish: { ...k.finish, texture: 'hatch' } } : k
}

const mutate = (chars: string[]): Breed<OrganicGenome>['mutate'] => (g, level, locks, seed) => {
  const v = ORGANIC_VARIATION[level], r = stream('criadero-organico', seed)
  // the same child moves the same knobs the same way at every level, more of them and further at the higher ones
  const order = ORGANIC_KNOBS.map((k) => ({ k, at: r(), up: r() < 0.5, far: 0.6 + 0.8 * r() })).filter(({ k }) => !locks.has(k)).sort((a, b) => a.at - b.at)
  const knobs = { ...g.knobs }
  for (const { k, up, far } of order.slice(0, Math.floor(v.knobs + r()))) {
    const { lo, hi, step, grain } = RANGE[k], to = g.knobs[k] + (up ? 1 : -1) * far * v.step * step
    // off the end of the range, it turns back («naswa» has six knobs at their top)
    knobs[k] = Math.round(Math.round(clamp(to > hi ? 2 * hi - to : to < lo ? 2 * lo - to : to, lo, hi) / grain) * grain * 1000) / 1000
  }
  const drawn = chars.filter((ch) => organicVariants(ch)).length || 1, chance = v.letters / drawn
  const letters = g.letters.map((l, i): LetterGene => {
    const q = stream('criadero-organico-letra', seed, i), change = q(), how = q(), step = q(), fresh = newSeed(q), n = organicVariants(chars[i])
    if (locks.has(letterLock(i)) || !n || change >= chance) return l
    if (n > 1 && how < 0.5) return { ...l, variant: ((l.variant ?? 0) + 1 + Math.floor(step * (n - 1))) % n }
    return l.seed !== undefined && step < 0.25 ? { variant: l.variant } : { ...l, seed: fresh }
  })
  const s = stream('criadero-organico-semilla', seed), word = s(), fresh = newSeed(s), flip = s(), on = s(), amount = s(), move = s.tri()
  const held = holdsSeed(locks), cp = g.cppn
  const cppn = locks.has('cppn') ? cp
    : cp.amount > 0 ? { amount: Math.round(clamp(Math.abs(cp.amount + move * v.step), 0, 1) * 100) / 100, weights: mutateWeights(cp.weights ?? genomeFrom(g.seed), v.sigma, seed) }
    : on < v.cppnOn ? { amount: Math.round((0.3 + 0.5 * amount) * 100) / 100, ...(cp.weights && { weights: cp.weights }) }
    : cp
  return { seed: word < v.seed && !held ? fresh : g.seed, knobs, cppn, mirror: flip < v.mirror && !locks.has('espejo') ? !g.mirror : g.mirror, letters }
}

const cross: Breed<OrganicGenome>['cross'] = (a, b, locks, seed) => {
  const r = stream('criadero-organico-cruce', seed), from = (held: boolean) => { const x = r() < 0.5; return x || held ? a : b }
  const pa = a.cppn, pb = b.cppn, both = pa.weights && pb.weights
  return {
    seed: from(holdsSeed(locks)).seed,
    knobs: Object.fromEntries(ORGANIC_KNOBS.map((k) => [k, from(locks.has(k)).knobs[k]])) as Record<OrganicKnob, number>,
    // two networks cross by node, so whole functional units survive
    cppn: locks.has('cppn') ? pa : both && pa.amount > 0 && pb.amount > 0 ? { amount: from(false).cppn.amount, weights: crossover(pa.weights!, pb.weights!, seed) } : from(false).cppn,
    mirror: from(locks.has('espejo')).mirror,
    letters: a.letters.map((_, i) => from(locks.has(letterLock(i))).letters[i]),
  }
}

export const organicKey = (g: OrganicGenome) =>
  `${g.seed}|${ORGANIC_KNOBS.map((k) => g.knobs[k]).join(',')}|${g.cppn.amount}:${g.cppn.weights ? hash(g.cppn.weights.join(',')) : ''}|${+g.mirror}|${g.letters.map((l) => `${l.seed ?? ''}.${l.variant ?? ''}`).join(',')}`

/** The gauge of a genome on this piece (one quick compose), kept for the core's three questions about the same child. */
export const organicGaugeOf = (c: Composition) => {
  const kept = new Map<string, OrganicGauge>()
  return (g: OrganicGenome) => {
    const k = organicKey(g), had = kept.get(k)
    if (had) return had
    const got = organicGauge(compose(organicTile(c, g), organicSource(), { fast: true }))
    if (kept.size > 80) kept.delete(kept.keys().next().value!)
    kept.set(k, got)
    return got
  }
}

/** What a difference starts to show at, per measure, on tiles (judged in pairs: below these two children look the same). */
const SHOWS = { ink: 0.1, reach: 0.08, spread: 0.06, tilt: 0.05, web: 0.04, thumb: 0.9 }
/** A child's look: the measures over what shows, then its silhouette (distance between two = how far apart they look). */
export const organicLook = (q: OrganicGauge) => {
  let len = 0
  for (const v of q.thumb) len += v * v
  const thumb = Array.from(q.thumb, (v) => v / (Math.sqrt(len) || 1) / SHOWS.thumb)
  return [Math.log(q.ink) / SHOWS.ink, Math.log(q.reach) / SHOWS.reach, Math.log(q.spread) / SHOWS.spread, q.tilt / SHOWS.tilt, q.web / SHOWS.web, ...thumb]
}

/** How swallowed the word is: the mean over its most swallowed third of letters. */
export const swallowed = (q: OrganicGauge) => {
  const s = [...q.swallowed].sort((a, b) => b - a), n = Math.max(1, Math.ceil(s.length / 3))
  return s.slice(0, n).reduce((a, b) => a + b, 0) / n
}
/** The guard, against the parents: a child goes when heavy ornament fills the ring around its letters much more than theirs, or
 * when heavy ink shuts its letters into one blot (a stroke too heavy for the word, mostly). Seen on the designer's pieces: below
 * the floors the word still reads. */
export const ORGANIC_GUARD = { swallowed: 0.1, swallowedFloor: 0.55, shut: 0.08, shutFloor: 0.9 }
const judge = (child: OrganicGauge, parents: OrganicGauge[]) => {
  const s = swallowed(child), g = ORGANIC_GUARD
  if (s > Math.max(...parents.map(swallowed)) + g.swallowed && s > g.swallowedFloor) return 'letras tragadas por el adorno'
  if (child.shut > Math.max(...parents.map((p) => p.shut)) + g.shut && child.shut > g.shutFloor) return 'letras cerradas en una mancha'
  return null
}

/** The organic brush as a kind for the Criadero's core. */
export const organicGenomeBreed = (c: Composition): Breed<OrganicGenome> => {
  const measure = organicGaugeOf(c)
  return {
    mutate: mutate(charsOf(c)),
    cross,
    key: organicKey,
    describe: (g) => organicLook(measure(g)),
    // a child that cannot be drawn (too much stroke for the budget, say) is one more rejected, not a failed litter
    accept: (g, parents) => {
      try {
        return judge(measure(g), parents.map(measure))
      } catch (e) {
        return e instanceof BudgetError ? 'demasiado trazo para dibujarla' : 'no se pudo dibujar'
      }
    },
  }
}

const KNOB_NAME: Record<OrganicKnob, string> = {
  grow: 'Crecimiento', interlock: 'Enlace', symmetry: 'Simetría', chaos: 'Caos', weight: 'Peso', whip: 'Látigos', swell: 'Nudos', web: 'Telaraña',
  drip: 'Goteo', hook: 'Ganchos', sigils: 'Sigilos', field: 'Campo', reach: 'Alcance', silk: 'Seda', noise: 'Ruido',
}
const LEVEL_NAME: Record<Level, string> = { menos: 'Menos', media: 'Media', mas: 'Más' }
export type OrganicSteps = { generation: number; picks: number[]; level: Level }[]

/** What changed from the piece, in the designer's words. */
export const organicChanges = (c: Composition, g: OrganicGenome) => {
  const root = organicRoot(c)
  const moved = ORGANIC_KNOBS.filter((k) => g.knobs[k] !== root.knobs[k]).map((k) => `${KNOB_NAME[k]} ${root.knobs[k]}→${g.knobs[k]}`)
  const letters = g.letters.flatMap((l, i) => (l.seed !== root.letters[i]?.seed || l.variant !== root.letters[i]?.variant ? [i + 1] : []))
  return [
    moved.length ? `Mandos: ${moved.join(', ')}.` : '',
    g.seed !== root.seed ? `Semilla ${root.seed}→${g.seed}.` : '',
    g.mirror !== root.mirror ? `Espejo ${g.mirror ? 'activado' : 'desactivado'}.` : '',
    g.cppn.amount !== root.cppn.amount || !same(g.cppn.weights, root.cppn.weights) ? `Corrientes del crecimiento ${g.cppn.amount ? `a ${g.cppn.amount}` : 'apagadas'}.` : '',
    letters.length ? `Letras con otra semilla o variante: ${letters.join(', ')}.` : '',
  ].filter(Boolean)
}

/** compose_lettering input for the kept child (the agents' path): seed, style, Espejo and the letters' seeds and variants. */
export const organicProposal = (c: Composition, g: OrganicGenome, steps: OrganicSteps) => {
  const last = steps.at(-1), path = steps.map((s) => `G${s.generation} ${s.picks.map((i) => `#${i + 1}`).join('×')} (${LEVEL_NAME[s.level]})`).join(' → ')
  return {
    name: c.name,
    patch: organicPatch(c, g),
    title: `Criadero: generación ${last?.generation ?? 0}, cría #${(last?.picks[0] ?? 0) + 1}`,
    rationale: [`Elegida en el Criadero por selección, sin escribir números: ${path}.`, ...organicChanges(c, g), 'Texto, acabado, lienzo y el resto de cada letra quedan como estaban.'].join(' ').slice(0, 2000),
  }
}
export { mutate as organicMutate, charsOf as organicChars }
