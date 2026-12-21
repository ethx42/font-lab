/**
 * Deterministic gradient (Perlin) noise in 1D and 2D with fractal octaves (Nature of Code, ch. 0). Integer hashing and a
 * fixed gradient table: no Math.random and no trig, so it is identical across JS engines.
 */
import { lerp } from './geom'

const hash = (a: number, b: number, seed: number) => {
  let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b ^ 0x7f4a7c15, 0xc2b2ae35) ^ Math.imul(seed, 0x27d4eb2f)
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d)
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39)
  return (h ^ (h >>> 15)) >>> 0
}
const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10)

/** 1D gradient noise: zero at the integers, smooth (C2) between them, roughly in [-1, 1]. */
export const noise1 = (x: number, seed: number) => {
  const i = Math.floor(x), f = x - i
  const g0 = hash(i, 0, seed) / 2147483648 - 1
  const g1 = hash(i + 1, 0, seed) / 2147483648 - 1
  return 2 * lerp(g0 * f, g1 * (f - 1), fade(f))
}

const D = Math.SQRT1_2
const G2 = [[1, 0], [-1, 0], [0, 1], [0, -1], [D, D], [-D, D], [D, -D], [-D, -D]]

/** 2D gradient noise, roughly in [-1, 1]. */
export const noise2 = (x: number, y: number, seed: number) => {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j
  const g = (a: number, b: number, dx: number, dy: number) => {
    const v = G2[hash(a, b, seed) & 7]
    return v[0] * dx + v[1] * dy
  }
  const u = fade(fx)
  return 1.4 * lerp(lerp(g(i, j, fx, fy), g(i + 1, j, fx - 1, fy), u), lerp(g(i, j + 1, fx, fy - 1), g(i + 1, j + 1, fx - 1, fy - 1), u), fade(fy))
}

/** Octaves at double frequency and half amplitude, normalised to the first octave's range. */
export const fbm1 = (x: number, seed: number, octaves = 3) => {
  let s = 0, n = 0
  for (let k = 0, a = 1; k < octaves; k++, a /= 2) (s += a * noise1(x * 2 ** k, seed + k)), (n += a)
  return s / n
}
export const fbm2 = (x: number, y: number, seed: number, octaves = 2) => {
  let s = 0, n = 0
  for (let k = 0, a = 1; k < octaves; k++, a /= 2) (s += a * noise2(x * 2 ** k, y * 2 ** k, seed + k)), (n += a)
  return s / n
}

/** An integer seed from a float phase (the sine tremor's random phase becomes the noise's position in its own space). */
export const seedOf = (phase: number) => Math.floor(phase * 9973) | 0
