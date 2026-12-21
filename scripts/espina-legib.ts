import { type Contour, flatten } from '../packages/engine/src/geometry'
import { type Params, resolve } from '../packages/engine/src/params'
import { type Counter, og, grow } from '../packages/engine/src/styles/organic/organism'
import { ORGANIC_FORMS, formSpec } from '../packages/engine/src/styles/organic'

/**
 * Legibility at text size, local to the lab scripts (report only, not a gate; the shared cross-family metric will live in packages/engine/src/perception): each glyph rasterized as it lands at 48 px
 * (1000 upm), nonzero fill, 4×4 supersampled. Two measures:
 * - `sep`: how different two confusable glyphs look, centred on their bodies: Σ|a − b| / Σ max(a, b)
 *   (0 = identical silhouettes, 1 = disjoint);
 * - `clear`: the share of a glyph's declared counters and apertures left free of ink (1 = empty counters).
 */
export const CONFUSABLES: [string, string][] = [['E', 'six'], ['S', 'five'], ['O', 'Q'], ['I', 'L']]
const PX = 1000 / 48, SS = 4, X0 = -620, Y1 = 1160, W = Math.ceil(1240 / PX), H = Math.ceil(1560 / PX)

const raster = (cs: Contour[], dx: number) => {
  const polys = cs.map((c) => flatten(c, 6).map((p) => ({ x: p.x + dx, y: p.y })))
  const cov = new Float32Array(W * H), sub = PX / SS
  for (let r = 0; r < H * SS; r++) {
    const y = Y1 - (r + 0.5) * sub
    const xs: [number, number][] = []
    for (const P of polys)
      for (let i = 0; i < P.length; i++) {
        const a = P[i], b = P[(i + 1) % P.length]
        if (a.y <= y !== b.y <= y) xs.push([a.x + ((y - a.y) / (b.y - a.y)) * (b.x - a.x), b.y > a.y ? 1 : -1])
      }
    xs.sort((p, q) => p[0] - q[0])
    let wn = 0
    for (let k = 0; k < xs.length - 1; k++) {
      wn += xs[k][1]
      if (!wn) continue
      const c0 = Math.max(0, Math.ceil((xs[k][0] - X0) / sub - 0.5)), c1 = Math.min(W * SS - 1, Math.floor((xs[k + 1][0] - X0) / sub - 0.5))
      for (let c = c0; c <= c1; c++) cov[Math.floor(r / SS) * W + Math.floor(c / SS)] += 1 / (SS * SS)
    }
  }
  return cov
}

/** A base form grown at these params, centred on its body, with its counters. */
const sample = (params: Params, name: string) => {
  const fm = ORGANIC_FORMS.find((x) => x.e.name === name && !x.suffix)!
  const f = og(resolve(params), fm.v), spec = formSpec(f, fm), dx = -(spec.body[0] + spec.body[1]) / 2
  return { cov: raster(grow(f, name, spec).contours, dx), counters: (spec.counters ?? []).map((k) => ({ ...k, c: { x: k.c.x + dx, y: k.c.y } })) }
}

const clearOf = (cov: Float32Array, cs: Counter[]) => {
  let ink = 0, n = 0
  for (let r = 0; r < H; r++)
    for (let c = 0; c < W; c++) {
      const x = X0 + (c + 0.5) * PX, y = Y1 - (r + 0.5) * PX
      const inside = cs.some((k) => {
        const a = ((k.rot ?? 0) * Math.PI) / 180, dx = x - k.c.x, dy = y - k.c.y
        return (((Math.cos(a) * dx + Math.sin(a) * dy) / k.r[0]) ** 2 + ((-Math.sin(a) * dx + Math.cos(a) * dy) / k.r[1]) ** 2) < 1
      })
      if (inside) (ink += Math.min(1, cov[r * W + c]), n++)
    }
  return n ? 1 - ink / n : NaN
}

export type Legibility = { a: string; b: string; sep: number; clearA: number; clearB: number }
export const legibility = (params: Params, pairs = CONFUSABLES): Legibility[] =>
  pairs.map(([a, b]) => {
    const A = sample(params, a), B = sample(params, b)
    let d = 0, m = 0
    for (let i = 0; i < A.cov.length; i++) {
      const p = Math.min(1, A.cov[i]), q = Math.min(1, B.cov[i])
      d += Math.abs(p - q)
      m += Math.max(p, q)
    }
    return { a, b, sep: m ? d / m : 0, clearA: clearOf(A.cov, A.counters), clearB: clearOf(B.cov, B.counters) }
  })
