/**
 * CPPN genotype (Stanley 2007; Picbreeder, Secretan et al. 2008): a small fixed network with mixed activations maps a
 * point of the piece to continuous ornament fields. Its weights are the genome, so variation has locality: a small σ
 * moves the fields a little, where re-rolling an integer seed changes everything at once.
 */
import { clamp } from './geom'
import { type Rng, stream } from './rng'

type Act = 'sin' | 'gauss' | 'sigmoid' | 'abs' | 'linear'
const ACT: Record<Act, (z: number) => number> = {
  sin: Math.sin,
  gauss: (z) => Math.exp(-z * z),
  sigmoid: (z) => 2 / (1 + Math.exp(-z)) - 1,
  abs: (z) => Math.min(Math.abs(z), 3),
  linear: (z) => clamp(z, -3, 3),
}

/** inputs: x, y, d = √(x² + y²), |x| (mirror symmetry about the word's axis), bias */
const IN = 5
const H1: Act[] = ['sin', 'gauss', 'sigmoid', 'abs', 'linear', 'sin', 'gauss', 'sigmoid']
const H2: Act[] = ['gauss', 'sin', 'abs', 'sigmoid', 'linear', 'sin']
/** outputs (tanh, −1..1): growth density, curl bias, web species preference, striation phase */
export const CPPN_OUT = 4
/** incoming-weight block per node, in evaluation order: the unit crossover swaps */
const BLOCKS = [...H1.map(() => IN), ...H2.map(() => H1.length + 1), ...Array.from({ length: CPPN_OUT }, () => H2.length + 1)]
export const GENES = BLOCKS.reduce((s, n) => s + n, 0)
export const WMAX = 8

export type Genome = number[]
export type Cppn = (x: number, y: number) => number[]

const normal = (r: Rng) => (r() + r() + r() + r() - 2) * Math.sqrt(3)
const gene = (w: number) => Math.round(clamp(w, -WMAX, WMAX) * 1e4) / 1e4

/** A fresh genome from a seed (weights ~ N(0, 1.4²): a few oscillations across a word). */
export const genomeFrom = (seed: number): Genome => {
  const r = stream('cppn', seed)
  return Array.from({ length: GENES }, () => gene(normal(r) * 1.4))
}

/** Gaussian mutation of every weight; σ = 0 returns the parent unchanged. */
export const mutate = (g: Genome, sigma: number, seed: number): Genome => {
  const r = stream('cppn-mutate', seed)
  return g.map((w) => gene(w + sigma * normal(r)))
}

/** Crossover by node: each node keeps its whole incoming-weight block from one parent (functional units survive). */
export const crossover = (a: Genome, b: Genome, seed: number): Genome => {
  const r = stream('cppn-cross', seed)
  const out: Genome = []
  for (const n of BLOCKS) {
    const from = r() < 0.5 ? a : b
    out.push(...from.slice(out.length, out.length + n))
  }
  return out
}

export const cppn = (g: Genome): Cppn => (x, y) => {
  const inp = [x, y, Math.hypot(x, y), Math.abs(x), 1]
  let o = 0
  const layer = (acts: Act[], src: number[]) =>
    acts.map((a) => {
      let z = 0
      for (const v of src) z += g[o++] * v
      return ACT[a](z)
    })
  const h1 = [...layer(H1, inp), 1]
  const h2 = [...layer(H2, h1), 1]
  // a third of the pre-activation: at full gain most outputs sat at ±1 everywhere (a constant with sharp edges, not
  // a field); at 1/3 about a third saturate and the spatial spread is ~0.37
  return Array.from({ length: CPPN_OUT }, () => {
    let z = 0
    for (const v of h2) z += g[o++] * v
    return Math.tanh(z / 3)
  })
}
