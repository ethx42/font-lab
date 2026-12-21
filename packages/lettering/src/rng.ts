/** Deterministic randomness: every value comes from a named substream, so editing one letter never shifts another. */

/** 32-bit FNV-1a over strings and numbers (numbers hashed by their decimal text). */
export const hash = (...parts: (string | number)[]) => {
  let h = 0x811c9dc5
  for (const part of parts) {
    const s = `${part}\u0001`
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i)
      h = Math.imul(h, 0x01000193)
    }
  }
  return h >>> 0
}

export type Rng = {
  /** uniform [0, 1) */
  (): number
  range: (lo: number, hi: number) => number
  int: (lo: number, hi: number) => number
  sign: () => 1 | -1
  pick: <T>(xs: readonly T[]) => T
  /** sum of two uniforms: triangular in [-1, 1] */
  tri: () => number
  chance: (p: number) => boolean
  fork: (...parts: (string | number)[]) => Rng
}

export const mulberry32 = (seed: number): Rng => {
  let a = seed >>> 0
  const next = (() => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }) as Rng
  next.range = (lo, hi) => lo + (hi - lo) * next()
  next.int = (lo, hi) => Math.floor(next.range(lo, hi + 1))
  next.sign = () => (next() < 0.5 ? -1 : 1)
  next.pick = (xs) => xs[Math.floor(next() * xs.length)]
  next.tri = () => next() + next() - 1
  next.chance = (p) => next() < p
  next.fork = (...parts) => mulberry32(hash(seed, ...parts))
  return next
}

export const stream = (...parts: (string | number)[]) => mulberry32(hash(...parts))
