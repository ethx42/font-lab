import { describe, expect, test } from 'bun:test'
import {
  ORGANIC_KNOBS, ORGANIC_VARIATION, type OrganicGenome, organicChars, organicChild, organicGenomeBreed, organicMutate, organicPatch, organicProposal, organicRoot, organicTile,
  swallowed, organicGaugeOf,
} from './breed-organic'
import { letterLock } from './breed-liquid'
import { compose } from './compose'
import { genomeFrom } from './cppn'
import { breedLitter, type Level } from './engine-adapter'
import { renderSvg } from './render'
import { hash } from './rng'
import { type Composition, mergeComposition, parseComposition } from './schema'
import { organicSource } from './sources'

// the designer's pieces as they stood (projects/espina/lettering/history/naswa/{217,331,343}.json), with the fast render's hash
// taken before this genome existed: the root tile, and what a save merges, must draw exactly that
const STYLE = { grow: 1, interlock: 1, symmetry: 0.74, chaos: 0.4, weight: 0.085, whip: 1, swell: 0.35, web: 1, drip: 0, hook: 0.65, sigils: 3, field: 0, reach: 0.33, silk: 1, noise: 1, cppn: 0 }
const LETTERS = [null, { seed: 514121785, variant: 2, grow: 1 }, { seed: 1062782132, variant: 3 }, null, { seed: 838164690, variant: 2 }]
const PAPER = { kind: 'mono', intensity: 0, ink: '#111111', background: '#f2f0eb', grain: 1, texture: 'hatch', fusion: 0.4, inflate: 0, env: 'strips', tones: 2, blacks: 0, dryness: 0, variation: 1 }
const LIQUID = { edition: 2, tension: 0.35, tips: 0.6, lean: 0.3, extend: 1.3, entries: 0.55, fusion: 1, overlap: 0.3, rhythm: 1, caption: null }
const naswa = (rev: number, patch: Record<string, unknown>) =>
  parseComposition({ schemaVersion: 1, name: 'naswa', source: { kind: 'organic' }, canvas: { width: 1600, height: 1000, padding: 0.055 }, rev, ...patch })
const PIECES = {
  217: naswa(217, {
    text: 'cactactumba', seed: 558333812, layout: { path: { kind: 'line' }, tracking: -0.285, lead: 1, case: 'upper', mirror: false }, style: STYLE, letters: LETTERS.slice(0, 3),
    finish: { kind: 'mono', intensity: 0, ink: '#eef0f2', background: '#000000', grain: 0.5, texture: 'hatch' },
  }),
  331: naswa(331, { text: 'cocteutwins', seed: 237665105, layout: { path: { kind: 'line' }, tracking: -0.285, lead: 1, case: 'lower', mirror: true }, style: STYLE, liquid: LIQUID, letters: LETTERS, finish: PAPER }),
  343: naswa(343, {
    text: 'araña', seed: 85392250, layout: { path: { kind: 'line' }, tracking: 0.5, lead: 1, case: 'upper', mirror: false }, style: { ...STYLE, chaos: 0.92, weight: 0.075 }, liquid: LIQUID, letters: LETTERS, finish: PAPER,
  }),
}
const GOLDEN = { 217: 3188831495, 331: 2484987682, 343: 3200730094 }
const svg = (c: Composition) => renderSvg(compose(c, organicSource(), { fast: true }), { finish: c.finish, fast: true })
const small = (c: Composition, patch: Record<string, unknown> = {}) => mergeComposition(c, { canvas: { width: 900, height: 560 }, ...patch })
const LEVELS: Level[] = ['menos', 'media', 'mas']
const spec = (c: Composition, level: Level = 'media', locks: string[] = []) => ({ parents: [organicRoot(c)], generation: 1, seed: 3, level, locks: new Set(locks) })
const trim = <T,>(xs: T[]) => { const out = [...xs]; while (out.length && !out.at(-1)) out.pop(); return out }
const dist = (a: ArrayLike<number>, b: ArrayLike<number>) => Math.hypot(...Array.from(a, (v, i) => v - b[i]))
/** Everything a genome does not carry: two pieces equal here differ only where the Criadero may change them. */
const outside = (c: Composition) => ({
  ...c,
  seed: 0,
  style: { ...c.style, ...Object.fromEntries(ORGANIC_KNOBS.map((k) => [k, 0])), cppn: 0, genome: undefined },
  layout: { ...c.layout, mirror: false },
  letters: trim(c.letters.map((l) => (l ? Object.fromEntries(Object.entries(l).filter(([k]) => k !== 'seed' && k !== 'variant')) : null)).map((l) => (l && Object.keys(l).length ? l : null))),
})

describe('Criadero of the organic brush', () => {
  test('the root genome is the piece: its tile draws the designer’s pieces exactly as they were', () => {
    for (const [rev, c] of Object.entries(PIECES)) {
      const tile = svg(organicTile(c, organicRoot(c)))
      expect(hash(tile)).toBe(GOLDEN[rev as unknown as keyof typeof GOLDEN])
      expect(tile).toBe(svg(c))
      expect(organicChild(c, organicRoot(c))).toEqual(c)
    }
    // with the network on and its weights stored, the root keeps both
    const net = small(PIECES[343], { style: { cppn: 0.6, genome: genomeFrom(9) } })
    expect(organicChild(net, organicRoot(net))).toEqual(net)
    expect(organicPatch(net, organicRoot(net)).style).not.toHaveProperty('genome')
  }, 30000)

  test('a litter is deterministic and spread, with no child whose letters the ornament swallows', () => {
    const c = small(PIECES[343]), breed = organicGenomeBreed(c), a = breedLitter(breed, spec(c, 'mas'))
    expect(breedLitter(organicGenomeBreed(c), spec(c, 'mas'))).toEqual(a)
    expect(a.children).toHaveLength(9)
    const looks = a.children.map((k) => breed.describe!(k.genome))
    for (let i = 0; i < looks.length; i++) for (let j = i + 1; j < looks.length; j++) expect(dist(looks[i], looks[j])).toBeGreaterThanOrEqual(1)
    expect(a.children.slice(1).every((k) => breed.accept!(k.genome, [organicRoot(c)]) === null)).toBe(true)
    expect(a.rejected.every((r) => ['letras tragadas por el adorno', 'letras cerradas en una mancha'].includes(r.reason))).toBe(true)
    // the guard is relative: a piece already dense lets its children be as dense as it is
    const m = organicGaugeOf(c), root = organicRoot(c)
    expect(swallowed(m(root))).toBeLessThan(0.45)
  }, 60000)

  test('the levels move the same children nearer or farther; Menos keeps the seed and Espejo', () => {
    const c = PIECES[331], mut = organicMutate(organicChars(c)), root = organicRoot(c)
    const move = (g: OrganicGenome) => Math.hypot(...ORGANIC_KNOBS.map((k) => (g.knobs[k] - root.knobs[k]) / (k === 'sigils' ? 12 : k === 'weight' ? 0.27 : 1)))
    const kids = Array.from({ length: 60 }, (_, i) => LEVELS.map((l) => mut(root, l, new Set(), 1000 + i)))
    const median = (xs: number[]) => xs.sort((a, b) => a - b)[xs.length >> 1]
    const [menos, media, mas] = LEVELS.map((_, l) => median(kids.map((k) => move(k[l]))))
    expect(menos).toBeLessThan(media)
    expect(media).toBeLessThan(mas)
    // the largest knob move of a Media child is about the designer's own (a quarter to two thirds of a range)
    const largest = median(kids.map((k) => Math.max(...ORGANIC_KNOBS.map((n) => Math.abs(k[1].knobs[n] - root.knobs[n]) / (n === 'sigils' ? 12 : n === 'weight' ? 0.27 : 1)))))
    expect(largest).toBeGreaterThan(0.15)
    expect(largest).toBeLessThan(0.5)
    const touched = (g: OrganicGenome) => g.letters.flatMap((l, i) => (l.seed !== root.letters[i].seed || l.variant !== root.letters[i].variant ? [i] : []))
    for (const [a, b, z] of kids) {
      expect(touched(b)).toEqual(expect.arrayContaining(touched(a)))
      expect(touched(z)).toEqual(expect.arrayContaining(touched(b)))
      expect([a.seed, a.mirror, a.cppn]).toEqual([root.seed, root.mirror, root.cppn])
    }
    // what the designer rolls by hand, each in some children: another letter, another word seed, Espejo, the network
    const all = kids.flatMap((k) => k.slice(1))
    expect(all.filter((g) => touched(g).length).length).toBeGreaterThan(all.length / 2)
    expect(all.some((g) => g.seed !== root.seed)).toBe(true)
    expect(all.some((g) => g.mirror !== root.mirror)).toBe(true)
    expect(all.some((g) => g.cppn.amount > 0)).toBe(true)
    // only letters with more than one drawing change variant (cocteutwins: c, o, e, i, n, s have hand-drawn ones)
    for (const g of all) g.letters.forEach((l, i) => l.variant !== root.letters[i].variant && expect(['c', 'o', 'e', 'i', 'n', 's']).toContain(organicChars(c)[i]))
    expect(ORGANIC_VARIATION.menos.knobs).toBeLessThan(ORGANIC_VARIATION.mas.knobs)
  })

  test('locks: a held knob, letter, seed, Espejo or network comes through every child untouched, crosses too', () => {
    const c = small(PIECES[343]), root = organicRoot(c), locks = ['weight', 'sigils', 'espejo', 'cppn', letterLock(2)]
    const { children } = breedLitter(organicGenomeBreed(c), { ...spec(c, 'mas', locks), size: 12 })
    for (const { genome: g } of children) {
      expect([g.knobs.weight, g.knobs.sigils, g.mirror, g.cppn, g.seed, g.letters[2]]).toEqual([root.knobs.weight, root.knobs.sigils, root.mirror, root.cppn, root.seed, root.letters[2]])
    }
    expect(children.some((k) => k.genome.knobs.chaos !== root.knobs.chaos)).toBe(true)
    const other: OrganicGenome = { ...root, seed: 5, mirror: true, knobs: { ...root.knobs, weight: 0.2, chaos: 0.1 }, letters: root.letters.map(() => ({ seed: 77 })) }
    for (const { genome: g } of breedLitter(organicGenomeBreed(c), { ...spec(c, 'menos', locks), parents: [root, other] }).children)
      expect([g.knobs.weight, g.seed, g.mirror, g.letters[2]]).toEqual([root.knobs.weight, root.seed, root.mirror, root.letters[2]])
  }, 60000)

  test('a save is a patch of the genome alone: merged, it is the tile, and every other field of the piece stays', () => {
    const net = small(PIECES[331], { style: { cppn: 0.5, genome: genomeFrom(4) }, finish: { texture: 'rd' } })
    for (const c of [PIECES[331], small(PIECES[343]), net]) {
      const kids = breedLitter(organicGenomeBreed(c), spec(c, 'mas')).children.slice(1).map((k) => k.genome)
      for (const g of kids.slice(0, 4)) {
        const input = organicProposal(c, g, [{ generation: 0, picks: [3], level: 'mas' }])
        expect(['letters', 'seed', 'style', 'layout']).toEqual(expect.arrayContaining(Object.keys(input.patch)))
        expect(Object.keys(input.patch.layout ?? { mirror: 0 })).toEqual(['mirror'])
        const merged = mergeComposition(c, input.patch)
        expect(merged).toEqual(organicChild(c, g))
        expect(outside(merged)).toEqual(outside(c))
        expect(trim(merged.letters)).toEqual(trim(organicChild(c, g).letters))
        // the network's weights stay stored unless the child changed them
        if (g.cppn.weights === c.style.genome) expect(merged.style.genome).toBe(c.style.genome)
        expect(input.rationale).not.toMatch(/σ|CPPN|RD/)
      }
      // the tile draws the child, the slow texture aside
      expect(svg(organicTile(c, kids[0]))).toBe(svg({ ...organicChild(c, kids[0]), finish: { ...organicChild(c, kids[0]).finish, texture: 'hatch' } }))
    }
  }, 60000)

  test('field on: the growth the counters push away is found on a grid, and draws as it did', () => {
    // hashes taken with the quadratic search this replaces (1.4 s per render on this piece, now a tenth)
    expect(hash(svg(mergeComposition(PIECES[331], { style: { field: 0.3 } })))).toBe(223467152)
    expect(hash(svg(mergeComposition(PIECES[331], { style: { field: 0.9 } })))).toBe(2763000795)
  }, 30000)
})
