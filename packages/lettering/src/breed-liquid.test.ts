import { describe, expect, test } from 'bun:test'
import { breedLitter, type Level } from './engine-adapter'
import { KNOBS, LIQUID_VARIATION, type LiquidGenome, letterLock, liquidBreed, liquidChild, liquidLook, liquidMutate, liquidChars, liquidPatch, liquidProposal, liquidRoot } from './breed-liquid'
import { compose } from './compose'
import { liquidSource } from './liquid/compose'
import { gauge } from './liquid/gauge'
import { layoutWord } from './liquid/letter'
import { liquidStyle } from './liquid/style'
import { renderSvg } from './render'
import { mergeComposition, newComposition, parseComposition, type Composition } from './schema'

// the designer's piece as it stood (projects/espina/lettering/history/naswa/298.json): pinned letters from an older word included
const piece = (patch: Record<string, unknown> = {}) =>
  newComposition('naswa', 'cocteutwins', {
    seed: 203654429, source: { kind: 'liquid' }, layout: { case: 'upper' }, canvas: { width: 900, height: 560, padding: 0.08 },
    letters: [null, { seed: 514121785, variant: 2, grow: 1 }, { seed: 1062782132, variant: 3, dx: 0.1 }, null, { seed: 838164690, variant: 2, scale: 1.1 }],
    ...patch,
  })
// a piece from before the second edition: no liquid section, its look frozen
const first = () => parseComposition({ schemaVersion: 1, name: 'old', text: 'nasqa', seed: 7, source: { kind: 'liquid' }, canvas: { width: 600, height: 300 } })
const svg = (c: Composition) => renderSvg(compose(c, liquidSource(), { fast: true }), { finish: c.finish, fast: true })
const LEVELS: Level[] = ['menos', 'media', 'mas']
const spec = (c: Composition, level: Level = 'media', locks: string[] = []) => ({ parents: [liquidRoot(c)], generation: 1, seed: 3, level, locks: new Set(locks) })
const dist = (a: number[], b: number[]) => Math.hypot(...a.map((v, i) => v - b[i]))
const lookOf = (c: Composition, g: LiquidGenome) => {
  const k = liquidChild(c, g), st = liquidStyle(k.liquid)
  return liquidLook(gauge(layoutWord(liquidChars(k).map((char, index) => ({ char, index })), k.seed, st, k.letters).letters, st))
}

describe('Criadero of the liquid species', () => {
  test('the root genome is the piece: its tile draws exactly the piece, in either edition', () => {
    for (const c of [piece(), first(), piece({ liquid: { edition: 2, rhythm: 1.8, overlap: 0.15 } })]) expect(svg(liquidChild(c, liquidRoot(c)))).toBe(svg(c))
  })

  test('a litter is deterministic and spread: no two children nearer than what shows, none that fails the guard', () => {
    const c = piece(), a = breedLitter(liquidBreed(c), spec(c, 'mas'))
    expect(breedLitter(liquidBreed(c), spec(c, 'mas'))).toEqual(a)
    expect(a.children).toHaveLength(9)
    const looks = a.children.map((k) => lookOf(c, k.genome))
    for (let i = 0; i < looks.length; i++) for (let j = i + 1; j < looks.length; j++) expect(dist(looks[i], looks[j])).toBeGreaterThanOrEqual(1)
    const breed = liquidBreed(c)
    expect(a.children.slice(1).every((k) => breed.accept!(k.genome, [liquidRoot(c)]) === null)).toBe(true)
    expect(a.rejected.every((r) => ['se lee peor', 'letras tapadas'].includes(r.reason))).toBe(true)
  }, 30000)

  test('the levels draw the same children nearer or farther: Menos refines', () => {
    const c = piece(), mut = liquidMutate(liquidChars(c), 2), root = liquidRoot(c)
    const move = (g: LiquidGenome) => Math.hypot(...KNOBS.map((k) => g.knobs[k] - root.knobs[k]))
    const kids = Array.from({ length: 40 }, (_, i) => LEVELS.map((l) => mut(root, l, new Set(), 1000 + i)))
    const median = (xs: number[]) => xs.sort((a, b) => a - b)[xs.length >> 1]
    const [menos, media, mas] = LEVELS.map((_, l) => median(kids.map((k) => move(k[l]))))
    expect(menos).toBeLessThan(media)
    expect(media).toBeLessThan(mas)
    // the letters a level touches include the ones the level below touched, and Menos never draws a new word seed
    const touched = (g: LiquidGenome) => g.letters.flatMap((l, i) => (l.seed !== root.letters[i].seed || l.variant !== root.letters[i].variant ? [i] : []))
    for (const [a, b, z] of kids) {
      expect(touched(b)).toEqual(expect.arrayContaining(touched(a)))
      expect(touched(z)).toEqual(expect.arrayContaining(touched(b)))
      expect(a.seed).toBe(root.seed)
    }
    expect(kids.filter(([, b]) => b.seed !== root.seed).length).toBeGreaterThan(4)
    expect(LIQUID_VARIATION.menos.knobs).toBeLessThan(LIQUID_VARIATION.mas.knobs)
    // and in what shows: the median child at Menos is a refinement, at Más a different one
    const shows = (l: number) => median(kids.slice(0, 12).map((k) => dist(lookOf(c, k[l]), lookOf(c, root))))
    expect(shows(0)).toBeLessThan(shows(2) / 2)
  }, 30000)

  test('locks: a held knob or letter comes through every child untouched; a held letter keeps the word seed', () => {
    const c = piece(), root = liquidRoot(c), locks = ['tension', 'overlap', letterLock(3), letterLock(4)]
    const { children } = breedLitter(liquidBreed(c), { ...spec(c, 'mas', locks), size: 12 })
    for (const { genome: g } of children) {
      expect([g.knobs.tension, g.knobs.overlap, g.seed]).toEqual([root.knobs.tension, root.knobs.overlap, root.seed])
      expect([g.letters[3], g.letters[4]]).toEqual([root.letters[3], root.letters[4]])
    }
    expect(children.some((k) => k.genome.knobs.rhythm !== root.knobs.rhythm)).toBe(true)
    // crosses too: the held parts come from the first parent
    const other: LiquidGenome = { ...root, seed: 5, knobs: { ...root.knobs, tension: 0.9, rhythm: 0.2 }, letters: root.letters.map(() => ({ variant: 1 })) }
    for (const { genome: g } of breedLitter(liquidBreed(c), { ...spec(c, 'menos', locks), parents: [root, other] }).children)
      expect([g.knobs.tension, g.seed, g.letters[3], g.letters[4]]).toEqual([root.knobs.tension, root.seed, root.letters[3], root.letters[4]])
  }, 30000)

  test('the proposal is a patch of seed, knobs and the letters’ seeds and variants; merged, it is the tile and keeps the piece', () => {
    for (const c of [piece({ liquid: { edition: 2, caption: { lines: ['A', 'B'] } } }), first()]) {
      const kid = breedLitter(liquidBreed(c), spec(c, 'mas')).children[3].genome
      const input = liquidProposal(c, kid, [{ generation: 0, picks: [3], level: 'mas' }])
      expect(Object.keys(input.patch).sort()).toEqual(['letters', 'liquid', 'seed'])
      expect(Object.keys(input.patch.liquid).sort()).toEqual([...KNOBS].sort())
      expect(input.title).toContain('#4')
      const merged = mergeComposition(c, input.patch)
      expect(merged.liquid?.edition).toBe(c.liquid?.edition)
      expect([merged.text, merged.finish, merged.canvas, merged.layout, liquidStyle(merged.liquid).caption]).toEqual([c.text, c.finish, c.canvas, c.layout, liquidStyle(c.liquid).caption])
      // what each letter carries besides its seed and variant stays
      c.letters.forEach((l, i) => l && expect(merged.letters[i]).toMatchObject(Object.fromEntries(Object.entries(l).filter(([k]) => k !== 'seed' && k !== 'variant'))))
      expect(svg(merged)).toBe(svg(liquidChild(c, kid)))
    }
    expect(liquidPatch(piece(), liquidRoot(piece())).letters).toEqual(piece().letters)
  }, 30000)

  test('a word with gaps: letters are counted on the whole text, so a held letter after a space or an undrawn one holds', () => {
    // index 3 is ñ (not in the species), 5 a space; 6 is the l after them
    const c = newComposition('gap', 'araña lab', { seed: 11, source: { kind: 'liquid' }, liquid: { edition: 2 }, canvas: { width: 900, height: 400, padding: 0.08 } })
    const root = liquidRoot(c), locks = [letterLock(6)], breed = liquidBreed(c)
    expect(root.letters).toHaveLength(9)
    const other: LiquidGenome = { ...root, seed: 5, letters: root.letters.map(() => ({ seed: 77, variant: 1 })) }
    const litters = [breedLitter(breed, { ...spec(c, 'mas', locks), size: 12 }), breedLitter(breed, { ...spec(c, 'media', locks), parents: [root, other] })]
    for (const { children } of litters) for (const { genome: g } of children) expect(g.letters[6]).toEqual(root.letters[6])
    expect(breedLitter(breed, { ...spec(c, 'mas'), size: 12 }).children.some((k) => k.genome.letters[6].variant !== root.letters[6].variant || k.genome.letters[6].seed !== root.letters[6].seed)).toBe(true)
    const kids = litters.flatMap((l) => l.children.slice(1).map((k) => k.genome))
    expect(kids.some((g) => g.letters.some((l, i) => i !== 6 && i !== 5 && i !== 3 && (l.seed !== root.letters[i].seed || l.variant !== root.letters[i].variant)))).toBe(true)
    for (const g of kids.slice(0, 4)) {
      const merged = mergeComposition(c, liquidPatch(c, g))
      expect(merged.letters.length).toBeLessThanOrEqual(9)
      expect(svg(merged)).toBe(svg(liquidChild(c, g)))
    }
  }, 30000)

  test('first-edition pieces breed too, without moving to the new edition', () => {
    const c = first(), { children } = breedLitter(liquidBreed(c), spec(c, 'mas'))
    expect(children.length).toBeGreaterThan(1)
    expect(children.every((k) => liquidChild(c, k.genome).liquid?.edition === undefined)).toBe(true)
  }, 30000)
})
