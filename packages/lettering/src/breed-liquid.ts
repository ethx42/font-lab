/**
 * Criadero of the liquid species: a genome is what the designer would otherwise hunt for by hand, its eight knobs, its seed
 * and each letter's own seed and variant. Everything else (edition, finish, caption, text, canvas, placed letters) is the
 * piece's and stays out of it. Pure and deterministic.
 */
import type { Breed, Level, Locks } from './engine-adapter'
import { clamp } from './geom'
import { type Gauge, gauge } from './liquid/gauge'
import { layoutWord, liquidVariants } from './liquid/letter'
import { type LiquidStyle, liquidStyle } from './liquid/style'
import { type Rng, stream } from './rng'
import type { Composition } from './schema'

export const KNOBS = ['tension', 'tips', 'lean', 'extend', 'entries', 'fusion', 'overlap', 'rhythm'] as const
export type Knob = (typeof KNOBS)[number]
export type LetterGene = { seed?: number; variant?: number }
export type LiquidGenome = { seed: number; knobs: Record<Knob, number>; letters: LetterGene[] }

/** Range of each knob and the step a full move takes in it: less where the designer moves little or legibility pays most. */
const RANGE: Record<Knob, { lo: number; hi: number; step: number }> = {
  tension: { lo: 0, hi: 1, step: 1 },
  tips: { lo: 0, hi: 1, step: 1 },
  lean: { lo: -0.2, hi: 0.5, step: 0.6 },
  extend: { lo: 0.6, hi: 1.8, step: 1 },
  entries: { lo: 0, hi: 1, step: 1 },
  fusion: { lo: 0, hi: 2, step: 1.4 },
  overlap: { lo: 0, hi: 1, step: 0.6 },
  rhythm: { lo: 0, hi: 2, step: 1.4 },
}
/**
 * How far each level goes. knobs = rms move over the eight, in steps: the designer's own single moves are a quarter to a third
 * of a knob's range, and their presets sit 0.3 rms apart. letters = how many letters change on average; seed = chance of a
 * new seed for the whole word (what «Nueva semilla» does).
 */
export const LIQUID_VARIATION: Record<Level, { knobs: number; letters: number; seed: number }> = {
  menos: { knobs: 0.07, letters: 0.6, seed: 0 },
  media: { knobs: 0.16, letters: 1.6, seed: 0.35 },
  mas: { knobs: 0.32, letters: 3, seed: 0.7 },
}
/** Lock names: a knob, «semilla», or «letra:3» (by index in the text). A held letter also holds the word's seed, which draws it. */
export const letterLock = (index: number) => `letra:${index}`
const holdsSeed = (locks: Locks) => locks.has('semilla') || [...locks].some((l) => l.startsWith('letra:'))

const charsOf = (c: Composition) => [...(c.layout.case === 'upper' ? c.text.toUpperCase() : c.layout.case === 'lower' ? c.text.toLowerCase() : c.text)]
const round = (v: number) => Math.round(v * 100) / 100
const newSeed = (r: Rng) => r.int(1, 2 ** 30)

/** The genome the piece renders with today. */
export const liquidRoot = (c: Composition): LiquidGenome => {
  const st = liquidStyle(c.liquid)
  return {
    seed: c.seed,
    knobs: Object.fromEntries(KNOBS.map((k) => [k, st[k]])) as Record<Knob, number>,
    letters: charsOf(c).map((_, i) => ({ seed: c.letters[i]?.seed, variant: c.letters[i]?.variant })),
  }
}

/** The piece's letter overrides with each letter's seed and variant from the genome, over whatever else the letter carries. */
export const letterPatch = (c: Composition, genes: LetterGene[]) => {
  const letters = Array.from({ length: Math.max(c.letters.length, genes.length) }, (_, i) => {
    if (i >= genes.length) return c.letters[i]
    const { seed: _s, variant: _v, ...rest } = c.letters[i] ?? {}, { seed, variant } = genes[i]
    const own = { ...rest, ...(seed !== undefined && { seed }), ...(variant !== undefined && { variant }) }
    return Object.keys(own).length ? own : null
  })
  while (letters.length > c.letters.length && !letters.at(-1)) letters.pop()
  return letters
}
/** The patch a genome is: knobs, seed, and each letter's seed and variant over whatever else the letter carries. */
export const liquidPatch = (c: Composition, g: LiquidGenome) => ({ seed: g.seed, liquid: g.knobs, letters: letterPatch(c, g.letters) })
/** The piece with a genome: what a tile draws, and what the proposal becomes once merged. */
export const liquidChild = (c: Composition, g: LiquidGenome): Composition => {
  const { liquid, ...rest } = liquidPatch(c, g)
  return { ...c, ...rest, liquid: { ...liquidStyle(c.liquid), ...liquid } }
}

const mutate = (chars: string[], edition: LiquidStyle['edition']): Breed<LiquidGenome>['mutate'] => (g, level, locks, seed) => {
  const v = LIQUID_VARIATION[level], r = stream('criadero-liquida', seed)
  // a few knobs carry most of the move, so each child has something of its own
  const raw = KNOBS.map(() => { const x = r.tri() + r.tri(); return x * Math.abs(x) }), size = Math.sqrt(raw.reduce((s, x) => s + x * x, 0) / raw.length) || 1
  const knobs = Object.fromEntries(KNOBS.map((k, i) => {
    const { lo, hi, step } = RANGE[k], to = g.knobs[k] + (raw[i] / size) * v.knobs * step
    // off the end of the range, it turns back
    return [k, locks.has(k) ? g.knobs[k] : round(clamp(to > hi ? 2 * hi - to : to < lo ? 2 * lo - to : to, lo, hi))]
  })) as Record<Knob, number>
  const drawn = chars.filter((ch) => liquidVariants(ch, { edition })).length || 1, chance = v.letters / drawn
  const draws = g.letters.map((l, i) => {
    const q = stream('criadero-liquida-letra', seed, i), change = q(), how = q(), step = q(), fresh = newSeed(q), n = liquidVariants(chars[i], { edition })
    const kind = locks.has(letterLock(i)) || !n || change >= chance ? 'same' : n > 1 && how < 0.6 ? 'variant' : l.seed !== undefined ? (step < 0.5 ? 'release' : 'reseed') : 'own'
    return { l, change, step, fresh, n, kind }
  })
  // a letter with its own seed leaves the word's rhythm: new ones only up to a third of the letters, the likeliest first,
  // so a level keeps every change the level below made
  const room = Math.max(0, Math.ceil(drawn / 3) - g.letters.filter((l) => l.seed !== undefined).length)
  const owned = new Set(draws.filter((d) => d.kind === 'own').sort((a, b) => a.change - b.change).slice(0, room).map((d) => d.l))
  const letters = draws.map(({ l, step, fresh, n, kind }): LetterGene =>
    kind === 'variant' ? { ...l, variant: ((l.variant ?? 0) + 1 + Math.floor(step * (n - 1))) % n }
    : kind === 'release' ? { variant: l.variant }
    : kind === 'reseed' || (kind === 'own' && owned.has(l)) ? { ...l, seed: fresh }
    : l)
  const s = stream('criadero-liquida-semilla', seed), draw = s(), fresh = newSeed(s)
  return { seed: draw < v.seed && !holdsSeed(locks) ? fresh : g.seed, knobs, letters }
}

const cross: Breed<LiquidGenome>['cross'] = (a, b, locks, seed) => {
  const r = stream('criadero-liquida-cruce', seed), from = (held: boolean) => { const x = r() < 0.5; return x || held ? a : b }
  return {
    seed: from(holdsSeed(locks)).seed,
    knobs: Object.fromEntries(KNOBS.map((k) => [k, from(locks.has(k)).knobs[k]])) as Record<Knob, number>,
    letters: a.letters.map((_, i) => from(locks.has(letterLock(i))).letters[i]),
  }
}

export const liquidKey = (g: LiquidGenome) => `${g.seed}|${KNOBS.map((k) => g.knobs[k]).join(',')}|${g.letters.map((l) => `${l.seed ?? ''}.${l.variant ?? ''}`).join(',')}`

/** The gauge of a genome on this piece, kept for the core's three questions about the same child. */
export const liquidGauge = (c: Composition) => {
  const chars = charsOf(c).map((char, index) => ({ char, index })), kept = new Map<string, ReturnType<typeof gauge>>()
  return (g: LiquidGenome) => {
    const k = liquidKey(g), had = kept.get(k)
    if (had) return had
    const child = liquidChild(c, g), st = liquidStyle(child.liquid), got = gauge(layoutWord(chars, child.seed, st, child.letters).letters, st)
    if (kept.size > 200) kept.delete(kept.keys().next().value!)
    kept.set(k, got)
    return got
  }
}

/** What a difference starts to show at, per measure (judged on tiles of «cocteutwins»: below these, two children look the same). */
const SHOWS = { mass: 0.08, variation: 0.08, aspect: 0.09, lean: 0.08, thick: 0.12, thumb: 0.9 }
/** A child's look: the measures over what shows, then its silhouette at tile size (distance between two = how far apart they look). */
export const liquidLook = (q: Gauge, k = 1) => {
  let len = 0
  for (const v of q.thumb) len += v * v
  const thumb = Array.from(q.thumb, (v) => v / (Math.sqrt(len) || 1) / SHOWS.thumb)
  return [Math.log(q.mass) / SHOWS.mass, q.variation / SHOWS.variation, Math.log(q.aspect) / SHOWS.aspect, q.lean / SHOWS.lean, Math.log(q.thick) / SHOWS.thick, ...thumb].map((v) => v / k)
}

export const hiddenShare = (q: { crowd: { hidden: number }[] }) => q.crowd.reduce((s, x) => s + x.hidden, 0) / Math.max(1, q.crowd.length)
/**
 * The legibility guard, against the parent: a child goes when its letters read much worse than the parent's against the species'
 * clean letters, or when its neighbours bury them. Calibrated on the template reader (scratch, rank 0.56 on its margin within a
 * word) and by eye on 200 children of five starting points; the reader alone misses buried letters.
 */
export const GUARD = { reading: 0.15, buried: 0.05, buriedFloor: 0.09 }
const judge = (child: ReturnType<typeof gauge>, parents: ReturnType<typeof gauge>[]) => {
  const reads = Math.min(...parents.map((p) => p.clarity)), buried = Math.max(...parents.map(hiddenShare)), h = hiddenShare(child)
  if (child.clarity < reads - GUARD.reading) return 'se lee peor'
  if (h > buried + GUARD.buried && h > GUARD.buriedFloor) return 'letras tapadas'
  return null
}

/** The liquid species as a kind for the Criadero's core. */
export const liquidBreed = (c: Composition): Breed<LiquidGenome> => {
  const st = liquidStyle(c.liquid), chars = charsOf(c), measure = liquidGauge(c)
  return {
    mutate: mutate(chars, st.edition),
    cross,
    key: liquidKey,
    describe: (g) => liquidLook(measure(g)),
    accept: (g, parents) => judge(measure(g), parents.map(measure)),
  }
}

const LEVEL_LABEL: Record<Level, string> = { menos: 'Menos', media: 'Media', mas: 'Más' }
export type Steps = { generation: number; picks: number[]; level: Level }[]

/** compose_lettering input for the kept child: seed, knobs and the letters' seeds and variants, merged over the saved piece. */
export const liquidProposal = (c: Composition, g: LiquidGenome, steps: Steps) => {
  const patch = liquidPatch(c, g), root = liquidRoot(c), last = steps.at(-1)
  const moved = KNOBS.filter((k) => g.knobs[k] !== root.knobs[k]).map((k) => `${k} ${root.knobs[k]}→${g.knobs[k]}`)
  const letters = g.letters.flatMap((l, i) => (l.seed !== root.letters[i]?.seed || l.variant !== root.letters[i]?.variant ? [i + 1] : []))
  const path = steps.map((s) => `G${s.generation} ${s.picks.map((i) => `#${i + 1}`).join('×')} (${LEVEL_LABEL[s.level]})`).join(' → ')
  return {
    name: c.name,
    patch,
    title: `Criadero: generación ${last?.generation ?? 0}, cría #${(last?.picks[0] ?? 0) + 1}`,
    rationale: [
      `Elegida en el Criadero por selección, sin escribir números: ${path}.`,
      `Mandos: ${moved.join(', ') || 'sin cambios'}.`,
      g.seed !== root.seed ? `Semilla ${root.seed}→${g.seed}.` : '',
      letters.length ? `Letras con otra semilla o variante: ${letters.join(', ')}.` : '',
      'Edición, acabado, pie, texto y lienzo quedan como estaban.',
    ].filter(Boolean).join(' ').slice(0, 2000),
  }
}
export { mutate as liquidMutate, charsOf as liquidChars }
