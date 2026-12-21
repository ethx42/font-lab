import { describe, expect, test } from 'bun:test'
import { LITTER, type Breed, type Level, type LitterSpec, breedLitter, candidate, choose, poolSize } from './breed'

// a toy kind: three numbers, one part each
type G = [number, number, number]
const PARTS = ['a', 'b', 'c'], STEP: Record<Level, number> = { menos: 2, media: 4, mas: 8 }
const draws = (seed: number) => [0, 8, 16].map((bits) => ((Math.imul(seed ^ 0x5bd1e995, 0x27d4eb2d) >>> bits) & 255) / 127.5 - 1)
const toy = (more: Partial<Breed<G>> = {}): Breed<G> => ({
  mutate: (g, level, locks, seed) => { const d = draws(seed); return g.map((v, i) => (locks.has(PARTS[i]) ? v : v + d[i] * STEP[level])) as G },
  cross: (a, b, locks, seed) => { const d = draws(seed + 1); return a.map((v, i) => (locks.has(PARTS[i]) || d[i] < 0 ? v : b[i])) as G },
  key: (g) => g.join(),
  ...more,
})
const look = { describe: (g: G) => g }
const spec: LitterSpec<G> = { parents: [[0, 0, 0]], generation: 1, seed: 5, level: 'mas' }
const gap = (a: G, b: G) => Math.hypot(...a.map((v, i) => v - b[i]))
const nearest = (gs: G[]) => Math.min(...gs.flatMap((a, i) => gs.slice(i + 1).map((b) => gap(a, b))))
const genomes = (kind: Breed<G>, s = spec) => breedLitter(kind, s).children.map((c) => c.genome)

describe('Criadero core', () => {
  test('a litter is deterministic per (parents, generation, seed, level) and slot 0 keeps the first parent', () => {
    const a = breedLitter(toy(look), spec)
    expect(a.children).toHaveLength(LITTER.size)
    expect(a.children[0]).toEqual({ id: 0, genome: [0, 0, 0] })
    expect(breedLitter(toy(look), spec)).toEqual(a)
    for (const other of [{ seed: 6 }, { generation: 2 }, { level: 'media' as const }]) expect(genomes(toy(look), { ...spec, ...other }).slice(1)).not.toEqual(a.children.slice(1).map((c) => c.genome))
    expect(breedLitter(toy(look), { ...spec, size: 99 }).children.length).toBeLessThanOrEqual(LITTER.max)
    expect(() => breedLitter(toy(), { ...spec, parents: [] })).toThrow()
    expect(() => breedLitter(toy(), { ...spec, parents: [1, 2, 3].map((v): G => [v, v, v]) })).toThrow()
  })

  test('without describe or accept it is the plain litter: the first draws, in order, and no more work than that', () => {
    expect(poolSize(toy(), spec)).toBe(LITTER.size)
    expect(breedLitter(toy(), spec).children.map((c) => c.id)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8])
  })

  test('describe spreads the litter, and nothing nearer than 1 gets in', () => {
    expect(nearest(genomes(toy(look)))).toBeGreaterThan(nearest(genomes(toy())))
    expect(nearest(genomes(toy(look)))).toBeGreaterThanOrEqual(1)
    const tight = breedLitter(toy({ describe: (g) => g.map((v) => v / 12) }), spec)
    expect(tight.children.length).toBeLessThan(LITTER.size)
    expect(tight.near).toBe(poolSize(toy(look), spec) - tight.children.length)
  })

  test('a cross that looks like either parent is dropped, the second one included', () => {
    const b: G = [6, 0, 0], two: LitterSpec<G> = { ...spec, parents: [[0, 0, 0], b], level: 'menos' }
    const wide = toy({ describe: (g) => g.map((v) => v / 2) }), litter = breedLitter(wide, two)
    expect(litter.near).toBeGreaterThan(0)
    expect(litter.children.slice(1).every((c) => two.parents.every((p) => gap(c.genome, p) >= 2))).toBe(true)
    // plain copies of the second parent, without describe
    const copy: Breed<G> = toy({ mutate: (g) => g, cross: (_, y) => y })
    expect(breedLitter(copy, two)).toEqual({ children: [{ id: 0, genome: [0, 0, 0] }], rejected: [], near: LITTER.size - 1 })
  })

  test('accept replaces the children that fail and says why; with few passing the litter is short, never padded', () => {
    const calls: G[][] = []
    const half = breedLitter(toy({ ...look, accept: (g, parents) => (calls.push(parents), g[0] < 0 ? 'ilegible' : null) }), spec)
    expect(half.children.every((c) => c.genome[0] >= 0)).toBe(true)
    expect(half.children).toHaveLength(LITTER.size)
    expect(half.rejected).toEqual([{ reason: 'ilegible', count: expect.any(Number) }])
    expect(calls).toHaveLength(LITTER.pool * (LITTER.size - 1))
    expect(calls.every((p) => p === spec.parents)).toBe(true)
    // the parent is never judged, and nothing loops when no child passes
    const none = breedLitter(toy({ ...look, accept: () => 'ilegible' }), spec)
    expect(none).toEqual({ children: [{ id: 0, genome: [0, 0, 0] }], rejected: [{ reason: 'ilegible', count: LITTER.pool * (LITTER.size - 1) }], near: 0 })
  })

  test('locks reach both operators: a locked part is the first parent’s in every child, the others are drawn as before', () => {
    const two: LitterSpec<G> = { ...spec, parents: [[0, 0, 0], [50, 50, 50]] }, free = genomes(toy(), two), held = genomes(toy(), { ...two, locks: new Set(['b']) })
    expect(held.every((g) => g[1] === 0)).toBe(true)
    expect(held.map((g) => [g[0], g[2]])).toEqual(free.map((g) => [g[0], g[2]]))
    // everything locked: exact copies of the parent are not children
    expect(breedLitter(toy(), { ...two, locks: new Set(PARTS) })).toMatchObject({ children: [{ id: 0 }], near: LITTER.size - 1 })
  })

  test('an id is the same child at every level, and candidates can be drawn one by one', () => {
    const at = (level: Level) => candidate(toy(), { ...spec, level }, 3).genome
    at('menos').forEach((v, i) => expect(v * 4).toBeCloseTo(at('mas')[i], 9))
    const kind = toy(look), pool = Array.from({ length: poolSize(kind, spec) }, (_, id) => candidate(kind, spec, id))
    expect(choose(pool)).toEqual(breedLitter(kind, spec))
  })
})
