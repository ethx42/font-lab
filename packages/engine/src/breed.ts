/**
 * The Criadero's core: litters bred from the one or two parents the designer picks, for any kind of letter. A kind says how
 * its genome mutates, crosses, looks and passes; the core draws the litter. Pure and deterministic.
 */
export type Level = 'menos' | 'media' | 'mas'
/** Names of the parts that must not change; each kind names its own (a knob, a letter, a param). */
export type Locks = ReadonlySet<string>

export type Breed<G> = {
  /** `seed` is the child's own. Draw the same numbers whatever the level and the locks: the level only scales them, so a child
   * keeps its direction from one level to the next, and locking a part leaves the others as they were. */
  mutate: (g: G, level: Level, locks: Locks, seed: number) => G
  /** Locked parts come from `a`. */
  cross: (a: G, b: G, locks: Locks, seed: number) => G
  /** Stable identity, for caches and exact duplicates. */
  key: (g: G) => string
  /** How it looks, as numbers whose euclidean distance is 1 where a difference starts to show. Without it the litter is not spread. */
  describe?: (g: G) => ArrayLike<number>
  /** null when it passes, else a short reason in Spanish. The parents are there to judge against: they always pass. */
  accept?: (g: G, parents: G[]) => string | null
}

/** pool = candidates drawn per child when the kind describes or judges them. */
export const LITTER = { size: 9, max: 12, pool: 4 } as const

export type LitterSpec<G> = { parents: G[]; generation: number; seed: number; level: Level; locks?: Locks; size?: number }
/** `id` names the draw (0 = the first parent): the same id at another level is the same child, nearer or farther. */
export type Child<G> = { id: number; genome: G }
type Face = { key: string; look?: ArrayLike<number> }
/** Candidate 0 also carries the second parent's face: a cross that looks like either parent is a wasted tile. */
export type Candidate<G> = Child<G> & Face & { reason: string | null; other?: Face }
/** `near` = passed, but too like a parent or a sister. */
export type Litter<G> = { children: Child<G>[]; rejected: { reason: string; count: number }[]; near: number }

const OPEN: Locks = new Set()

/** FNV-1a, the hash of @lab/lettering's rng: the organic litters depend on it. */
const childSeed = (...parts: (string | number)[]) => {
  let h = 0x811c9dc5
  for (const c of parts.map((p) => `${p}\u0001`).join('')) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193)
  return h >>> 0
}

const sizeOf = (size: number = LITTER.size) => Math.max(2, Math.min(LITTER.max, Math.round(size)))
/** How many candidates a litter draws, the parent included: the bound on its work. */
export const poolSize = <G>(breed: Breed<G>, spec: LitterSpec<G>) => 1 + (sizeOf(spec.size) - 1) * (breed.describe || breed.accept ? LITTER.pool : 1)

/** Candidate `id` alone (0 = the first parent), so a screen can spread the work over several frames. */
export const candidate = <G>(breed: Breed<G>, { parents, generation, seed, level, locks = OPEN }: LitterSpec<G>, id: number): Candidate<G> => {
  if (parents.length < 1 || parents.length > 2) throw new Error('a litter needs one or two parents')
  const [a, b] = parents, own = childSeed('criadero', seed, generation, id - 1)
  const genome = id === 0 ? a : breed.mutate(b === undefined ? a : breed.cross(a, b, locks, own), level, locks, own)
  const reason = id === 0 ? null : (breed.accept?.(genome, parents) ?? null)
  const face = (g: G): Face => ({ key: breed.key(g), look: breed.describe?.(g) })
  return { id, genome, ...(reason === null ? face(genome) : { key: breed.key(genome) }), reason, ...(id === 0 && b !== undefined && { other: face(b) }) }
}

const distance = (a: ArrayLike<number>, b: ArrayLike<number>) => {
  let s = 0
  for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) ** 2
  return Math.sqrt(s)
}

/** The first parent, then the candidates that pass, each the farthest from both parents and everything already in; fewer than
 * asked when they run out. */
export const choose = <G>(candidates: Candidate<G>[], size?: number): Litter<G> => {
  const [first, ...rest] = candidates
  const parents: Face[] = first.other ? [first, first.other] : [first]
  const seen = new Set(parents.map((p) => p.key)), counts = new Map<string, number>()
  const fresh = rest.filter(({ key, reason }) => {
    if (reason !== null) return counts.set(reason, (counts.get(reason) ?? 0) + 1), false
    return !seen.has(key) && !!seen.add(key)
  })
  const want = sizeOf(size) - 1, passed = rest.filter((c) => c.reason === null).length
  const done = (kids: Candidate<G>[], unused: number): Litter<G> => ({
    // in drawing order: a child that stays in the litter at another level keeps about its place
    children: [first, ...kids.sort((a, b) => a.id - b.id)].map(({ id, genome }) => ({ id, genome })),
    rejected: [...counts].map(([reason, count]) => ({ reason, count })).sort((a, b) => b.count - a.count),
    near: passed - kids.length - unused,
  })
  if (!first.look) return done(fresh.slice(0, want), Math.max(0, fresh.length - want))
  const kids: Candidate<G>[] = []
  let left = fresh.map((c) => ({ c, d: Math.min(...parents.map((p) => distance(c.look!, p.look!))) })).filter(({ d }) => d >= 1)
  while (kids.length < want && left.length) {
    const { c } = left.reduce((a, b) => (b.d > a.d ? b : a))
    kids.push(c)
    left = left.map((x) => ({ c: x.c, d: Math.min(x.d, distance(x.c.look!, c.look!)) })).filter(({ d }) => d >= 1)
  }
  return done(kids, left.length)
}

export const breedLitter = <G>(breed: Breed<G>, spec: LitterSpec<G>): Litter<G> =>
  choose(Array.from({ length: poolSize(breed, spec) }, (_, id) => candidate(breed, spec, id)), spec.size)
