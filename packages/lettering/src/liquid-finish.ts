/**
 * Cromo líquido (finish 'liquid'): a high-key chrome printed in two or three flat tones. The finish is shape-agnostic: it
 * reads the scene's closed shapes (ribbon outlines, blob polygons, glyph outlines), grouped by `letter`, and turns their
 * ink into a field on a grid of at most 1000 cells on the long side:
 * - Fusión: letters melt into each other through a polynomial smooth-min of per-letter signed distances, so
 *   joins get fillets and near neighbours bridge while each letter keeps its own counters and apertures. 0 = the union.
 * - Inflado: the fused shape becomes a pillow, an edge rolled over a quarter circle plus a gentle dome, on the blurred
 *   distance to the edge. The roll radius is measured in stroke half-widths estimated from the ink itself, so a brush
 *   word and a font word react alike. Thin strokes stay all roll (dark, with a lit spine), thick ones get a lit top.
 * - Entorno: normals from the height reflect the view ray into a procedural black-and-white studio.
 * - Tonos: the reflected luminance is cut at one or two levels and traced by marching squares into even-odd paths.
 * Negros, Sequedad and Variación switch to a second field (`printField`) that turns the clean print into a worn, inky one.
 * The renderer keeps the exact vector silhouette underneath in ink; the field only adds the fillets and paints the
 * light inside a thin keyline, so edges stay as crisp as Mono's at any output size.
 */
import { ribbonOutline } from './brush'
import { type Pt, boxValid, clamp, emptyBox, flattenOutline, growBox, lerp, polyArea, simplify, smoothstep } from './geom'
import { fbm1, noise2 } from './noise'
import { contours } from './rd'
import type { Finish } from './schema'
import type { Scene } from './types'

export type LiquidEnv = Finish['env']
export type LiquidOpts = Pick<Finish, 'fusion' | 'inflate' | 'env' | 'tones' | 'intensity'> & {
  /** Negros, Sequedad, Variación 0..1; all absent or 0 = the clean print */
  blacks?: number
  dryness?: number
  variation?: number
  /** cells on the long side of the canvas (the browser fast path asks for fewer) */
  cells?: number
}
export type LiquidField = {
  gw: number
  gh: number
  /** cell size in canvas px */
  c: number
  /** canvas px of the grid's corner */
  x0: number
  y0: number
  /** coverage of the body ink before fusion, 0..1 */
  cov: Float32Array
  /** signed distance to the fused body in cells (negative inside) */
  sdf: Float32Array
  /** pillow height (cells) */
  h: Float32Array
  /** reflected luminance 0..1 (0 outside and on the keyline) */
  lum: Float32Array
}
export type LiquidLayers = {
  /** fused body traced slightly inside its edge (empty at Fusión 0): ink, even-odd */
  fused: Pt[][]
  /** one polygon set per tone above the darkest, from mid to light: even-odd */
  tones: Pt[][][]
  field: LiquidField
}

/** Print knobs of new pieces. Older ones store none: absent = 0, the clean print they were made with. */
export const LIQUID_PRINT = { blacks: 0.75, dryness: 0.5, variation: 0.5 }

/**
 * Print knobs across a change of finish (`from` = the previous kind, undefined for a new piece): entering liquid fills the
 * absent ones with the new look, leaving it pins them at 0, so an older piece that goes and comes back does not change.
 * Values already set always win, and nothing happens while the kind stays the same.
 */
export const switchPrint = (from: Finish['kind'] | undefined, f: Finish): Finish => {
  if (from === f.kind || (from !== 'liquid' && f.kind !== 'liquid')) return f
  const fill = f.kind === 'liquid' ? LIQUID_PRINT : { blacks: 0, dryness: 0, variation: 0 }
  return { ...f, blacks: f.blacks ?? fill.blacks, dryness: f.dryness ?? fill.dryness, variation: f.variation ?? fill.variation }
}

export const LIQUID_CELLS = 1000
/** most points a tone may take in the printed look; past it the smallest scratches go first */
export const PRINT_POINTS = 60_000
export const LIQUID_FAST_CELLS = 420
/** scanlines per cell of the coverage raster */
const SUB = 6

/**
 * Signed distance to a coverage raster's edge in cells (negative inside): the anti-aliased Euclidean transform of
 * Gustavson & Strand 2011. Every cell keeps its best edge cell p by |q − p| ± (½ − cov(p)), passed along in raster
 * sweeps, so shallow edges leave no staircase in the reflections.
 */
export const signedDistance = (cov: Float32Array, w: number, h: number) => {
  const n = w * h
  const best = new Float32Array(n).fill(w + h), src = new Int32Array(n).fill(-1)
  for (let j = 0, q = 0; j < h; j++)
    for (let i = 0; i < w; i++, q++) {
      const a = cov[q]
      if (a <= 0) continue
      if (a < 1 || (i > 0 && cov[q - 1] <= 0) || (i < w - 1 && cov[q + 1] <= 0) || (j > 0 && cov[q - w] <= 0) || (j < h - 1 && cov[q + w] <= 0)) (src[q] = q), (best[q] = Math.abs(0.5 - a))
    }
  // p's column and row are recovered from its index; `o` is the neighbour to ask
  const ask = (q: number, i: number, j: number, o: number) => {
    const p = src[o]
    if (p < 0 || p === src[q]) return
    const py = (p / w) | 0, dx = i - (p - py * w), dy = j - py
    const d = Math.sqrt(dx * dx + dy * dy) + (cov[q] >= 0.5 ? cov[p] - 0.5 : 0.5 - cov[p])
    if (d < best[q]) (best[q] = d), (src[q] = p)
  }
  const sweep = (dir: 1 | -1) => {
    for (let r = 0; r < h; r++) {
      const j = dir > 0 ? r : h - 1 - r, prev = r > 0 ? -dir * w : 0
      for (let i = 0; i < w; i++) {
        const q = j * w + i
        if (prev) {
          ask(q, i, j, q + prev)
          if (i > 0) ask(q, i, j, q + prev - 1)
          if (i < w - 1) ask(q, i, j, q + prev + 1)
        }
        if (i > 0) ask(q, i, j, q - 1)
      }
      for (let i = w - 2; i >= 0; i--) ask(j * w + i, i, j, j * w + i + 1)
    }
  }
  sweep(1), sweep(-1)
  for (let q = 0; q < n; q++) if (cov[q] >= 0.5) best[q] = -best[q]
  return best
}

/**
 * Nonzero scanline fill of closed polygons (canvas px) into a w×h coverage raster of cell size c whose first cell is
 * (x0, y0) of the grid. Keeps the larger coverage of what is there and the new shape, so separate calls union.
 */
export const fillCoverage = (polys: Pt[][], cov: Float32Array, w: number, h: number, c: number, x0 = 0, y0 = 0) => {
  const toRow = (y: number) => (y / c - y0) * SUB - 0.5
  let top = Infinity, bottom = -Infinity
  for (const p of polys) for (const q of p) (top = Math.min(top, q.y)), (bottom = Math.max(bottom, q.y))
  // only the rows of cells the shapes touch
  const j0 = clamp(Math.floor(top / c - y0), 0, h), j1 = clamp(Math.ceil(bottom / c - y0) + 1, 0, h)
  if (!(j1 > j0)) return
  const rows: number[][] = Array.from({ length: (j1 - j0) * SUB }, () => [])
  for (const p of polys)
    for (let i = 0, n = p.length; i < n; i++) {
      const a = p[i], b = p[(i + 1) % n]
      const ay = toRow(a.y), by = toRow(b.y)
      if (ay === by) continue
      const up = ay < by, lo = up ? ay : by, hi = up ? by : ay
      const ax = a.x / c - x0, slope = (b.x - a.x) / c / (by - ay)
      for (let r = Math.max(j0 * SUB, Math.ceil(lo)), r1 = Math.min(j1 * SUB - 1, Math.ceil(hi) - 1); r <= r1; r++) rows[r - j0 * SUB].push(ax + (r - ay) * slope, up ? 1 : -1)
    }
  const acc = new Float32Array(w)
  for (let j = j0; j < j1; j++) {
    let lo = w, hi = -1
    for (let r = (j - j0) * SUB; r < (j - j0 + 1) * SUB; r++) {
      const cross = rows[r]
      if (cross.length < 4) continue
      const idx = Array.from({ length: cross.length / 2 }, (_, i) => i).sort((s, t) => cross[2 * s] - cross[2 * t])
      let wind = 0
      for (let q = 0; q < idx.length - 1; q++) {
        wind += cross[2 * idx[q] + 1]
        const xa = clamp(cross[2 * idx[q]], 0, w), xb = clamp(cross[2 * idx[q + 1]], 0, w)
        if (!wind || xb <= xa) continue
        const i0 = Math.floor(xa), i1 = Math.min(w - 1, Math.floor(xb))
        for (let i = i0; i <= i1; i++) acc[i] += Math.min(xb, i + 1) - Math.max(xa, i)
        lo = Math.min(lo, i0)
        hi = Math.max(hi, i1)
      }
    }
    for (let i = lo; i <= hi; i++) {
      // full cells sum to 1 up to rounding: snap them, a stray 0.9999 would seed an edge
      const a = acc[i] / SUB
      cov[j * w + i] = Math.max(cov[j * w + i], a > 0.999 ? 1 : a < 0.001 ? 0 : a)
      acc[i] = 0
    }
  }
}

/** Polynomial smooth minimum (blend width k; k = 0 is min). */
export const smin = (a: number, b: number, k: number) => {
  if (k <= 0) return Math.min(a, b)
  const h = Math.max(k - Math.abs(a - b), 0) / k
  return Math.min(a, b) - h * h * k * 0.25
}

/**
 * Fusion groups: one per letter (its ribbons, blobs and glyph outlines), and every letter-less piece (connectors,
 * sigils, the drop) on its own, so fillets form wherever two of them meet. Hairs, webs and dew stay out (drawn flat).
 * Each group is a list of polygon sets, filled separately (a set is nonzero within itself: a glyph with its counters).
 */
export const fusionGroups = (scene: Scene): Pt[][][][] => {
  const byLetter = new Map<number, Pt[][][]>()
  const loose: Pt[][][][] = []
  const add = (letter: number, set: Pt[][]) => {
    if (letter < 0) return void loose.push([set])
    byLetter.set(letter, [...(byLetter.get(letter) ?? []), set])
  }
  for (const r of scene.ribbons) if (r.level < 3 && !r.web) add(r.letter, [ribbonOutline(r)])
  for (const b of scene.blobs) if (b.level < 3 && !b.web) add(b.letter, [b.poly])
  for (const f of scene.fills) add(f.letter, f.outlines.map((o) => flattenOutline(o, 8)))
  return [...[...byLetter].sort(([a], [b]) => a - b).map(([, sets]) => sets), ...loose]
}

/** Coverage of every group's ink on the grid (0..1 per cell): the body before fusion. */
export const rasterize = (groups: Pt[][][][], gw: number, gh: number, c: number) => {
  const cov = new Float32Array(gw * gh)
  for (const sets of groups) for (const set of sets) fillCoverage(set, cov, gw, gh, c)
  return cov
}

/**
 * Typical stroke half-width of the ink in cells, from its signed distance (any source: brush, glyph outlines, ...):
 * across a strip the distance to the edge is uniform on [0, w], so its 90th percentile over the ink is 0.9 w.
 */
export const strokeHalfWidth = (sd: Float32Array) => {
  const bins = new Uint32Array(4096)
  let n = 0
  for (const d of sd) if (d < 0) bins[Math.min(4095, Math.floor(-d * 4))]++, n++
  if (!n) return 1
  let acc = 0, i = 0
  while (i < 4095 && (acc += bins[i]) < 0.9 * n) i++
  return Math.max(1, (i + 0.5) / 4 / 0.9)
}

/**
 * Fused signed distance (cells, negative inside) on the grid: a polynomial smooth-min of every group's own signed
 * distance, each computed on its box plus the blend reach; `k` is the blend width in cells (k = 0 would be the union).
 */
export const fuse = (groups: Pt[][][][], gw: number, gh: number, c: number, k: number) => {
  const cap = k + 2
  const sdf = new Float32Array(gw * gh).fill(cap)
  const pad = Math.ceil(k) + 3
  for (const sets of groups) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
    for (const set of sets) for (const p of set) for (const q of p) (x0 = Math.min(x0, q.x)), (y0 = Math.min(y0, q.y)), (x1 = Math.max(x1, q.x)), (y1 = Math.max(y1, q.y))
    if (!(x1 >= x0)) continue
    const i0 = clamp(Math.floor(x0 / c) - pad, 0, gw), j0 = clamp(Math.floor(y0 / c) - pad, 0, gh)
    const w = clamp(Math.ceil(x1 / c) + pad, 0, gw) - i0, h = clamp(Math.ceil(y1 / c) + pad, 0, gh) - j0
    if (w <= 0 || h <= 0) continue
    const cov = new Float32Array(w * h)
    for (const set of sets) fillCoverage(set, cov, w, h, c, i0, j0)
    const sd = signedDistance(cov, w, h)
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const g = (j0 + j) * gw + i0 + i
        sdf[g] = smin(sdf[g], Math.min(sd[j * w + i], cap), k)
      }
  }
  return sdf
}

// ---- environment ------------------------------------------------------------------------------

const soft = (x: number, w: number) => smoothstep(-w, w, x)
/** key light direction on screen (y down): upper left */
const KEY = Math.atan2(-0.72, -0.69)
/** tilt of the chrome horizon */
const COS = Math.cos((24 * Math.PI) / 180), SIN = Math.sin((24 * Math.PI) / 180)
const angle = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)))

/**
 * Luminance of the environment seen along the reflected ray R (x right, y down, z toward the viewer; R·z = 1 is the ray
 * straight back at the camera, −1 grazing past the silhouette). `I` (intensity) raises the dark.
 */
export const ENVIRONMENTS: Record<LiquidEnv, (rx: number, ry: number, rz: number, I: number) => number> = {
  // high-key studio: a white cyclorama behind the camera and dark walls at grazing angles, lower toward the key light
  // (thin rims on the lit side, fat ones in shadow); a key and a rim softbox in the dark put white glints in the rims
  studio: (rx, ry, rz, I) => {
    const az = Math.atan2(ry, rx), lit = Math.cos(az - KEY)
    const z0 = lerp(-0.2, 0.7, I) - 0.5 * lit
    const base = soft(rz - z0, 0.05)
    const box = (a: number, half: number, lo: number, hi: number) => soft(half - angle(az, a), 0.07) * soft(rz - lo, 0.04) * soft(hi - rz, 0.04)
    const glint = Math.max(box(KEY, 0.5, z0 - 0.42, z0 - 0.22), box(0.35, 0.35, -0.6, -0.42))
    return Math.max(base, glint)
  },
  // the classic chrome horizon, tilted 24° toward the key light so upright strokes pick a side too: white sky, black
  // ground with a bright band just under the horizon and one small softbox deep in the ground (slivers in the pools);
  // at grazing angles the sky darkens, less on the lit side, so the contour swells from a hairline to a thick rim
  horizon: (rx, ry, rz, I) => {
    const up = -(ry * COS + rx * SIN), across = rx * COS - ry * SIN
    const hz = lerp(-0.18, 0.12, I)
    const sky = soft(up - hz, 0.035) * soft(rz - lerp(-0.6, -0.17, I) - 0.35 * across, 0.06)
    const band = soft(up - (hz - 0.27), 0.03) * soft(hz - 0.11 - up, 0.03)
    const box = soft(up + 0.86, 0.03) * soft(-0.7 - up, 0.03) * soft(0.34 - Math.abs(across - 0.12), 0.05)
    return Math.max(sky, 0.9 * band, box)
  },
  // a dark studio lit by three tall softboxes: black bodies crossed by white strips that follow their curvature
  strips: (rx, _ry, rz, I) => {
    const w = lerp(1.4, 0.7, I)
    const strip = (cx: number, half: number) => soft(half * w - Math.abs(rx - cx), 0.03)
    return Math.max(strip(-0.56, 0.12), strip(0.04, 0.07), strip(0.6, 0.1)) * soft(rz + 0.6, 0.08)
  },
}

/** Tone thresholds on the luminance: one for two tones, two for three. */
export const toneLevels = (tones: number) => (tones >= 3 ? [0.34, 0.68] : [0.5])

/** Fusión 0..1 → smooth-min width, in the units of the stroke half-width `hw` (∝ fusion², up to 3.2 hw). */
export const fusionWidth = (fusion: number, hw: number) => fusion * fusion * hw * 3.2

/** Repeated box blurs ≈ a Gaussian of deviation σ (cells), in place. */
export const blur = (v: Float32Array, w: number, h: number, sigma: number, passes = 3) => {
  // variance of `passes` boxes of radius r: passes · r(r + 1)/3
  const r = Math.max(0, Math.round(Math.sqrt((3 * sigma * sigma) / passes + 0.25) - 0.5))
  if (!r) return v
  const src = new Float32Array(w * h), acc = new Float64Array(w), size = 2 * r + 1
  for (let pass = 0; pass < passes; pass++) {
    src.set(v)
    for (let j = 0; j < h; j++) {
      const o = j * w, last = o + w - 1
      let a = 0
      for (let i = -r; i <= r; i++) a += src[clamp(o + i, o, last)]
      for (let q = o; q <= last; q++) {
        v[q] = a / size
        a += src[Math.min(last, q + r + 1)] - src[Math.max(o, q - r)]
      }
    }
    // columns, a row at a time (kind to the cache)
    src.set(v)
    acc.fill(0)
    for (let j = -r; j <= r; j++) for (let i = 0, o = clamp(j, 0, h - 1) * w; i < w; i++) acc[i] += src[o + i]
    for (let j = 0; j < h; j++) {
      const o = j * w, add = Math.min(h - 1, j + r + 1) * w, sub = Math.max(0, j - r) * w
      for (let i = 0; i < w; i++) {
        v[o + i] = acc[i] / size
        acc[i] += src[add + i] - src[sub + i]
      }
    }
  }
  return v
}

/**
 * Pillow height (cells): the edge rolls over a quarter circle of radius R and the top keeps a gentle dome of slope
 * `dome`, on the signed distance to the fused edge, blurred so the medial creases round off. A stroke
 * thinner than 2R never reaches the top: it stays all roll (dark) with a lit spine; a thick one gets a broad lit top
 * inside rolled dark edges. Monotonic from the edge inward along any cross-section.
 */
export const pillowHeight = (sd: Float32Array, gw: number, gh: number, R: number, hw: number, dome = 0.22) => {
  const n = gw * gh
  const s = new Float32Array(n)
  for (let k = 0; k < n; k++) s[k] = -sd[k]
  blur(s, gw, gh, Math.max(0.8, hw * 0.36))
  const H = new Float32Array(n)
  for (let k = 0; k < n; k++) {
    if (s[k] <= 0) continue
    const t = Math.min(1, s[k] / R)
    H[k] = R * Math.sqrt(1 - (1 - t) * (1 - t)) + dome * s[k]
  }
  // a last light blur: the reflection reads the slope, which would show the grid's staircase
  return blur(H, gw, gh, Math.max(1.2, hw * 0.14))
}

/** Inflado 0..1 → roll radius of the pillow edge, in the units of the stroke half-width `hw` (a thin rim → all rolled). */
export const rollRadius = (inflate: number, hw: number) => lerp(0.25, 1.9, inflate) * hw

/** Downhill slopes of a height field: (gx, gy) is the horizontal part of its normal. */
const slopes = (h: Float32Array, gw: number, gh: number) => {
  const gx = new Float32Array(gw * gh), gy = new Float32Array(gw * gh)
  for (let j = 1; j < gh - 1; j++)
    for (let i = 1; i < gw - 1; i++) {
      const q = j * gw + i
      gx[q] = (h[q - 1] - h[q + 1]) / 2
      gy[q] = (h[q - gw] - h[q + gw]) / 2
    }
  return [gx, gy] as const
}

/**
 * Environment light over a cell, summed over 3×3 samples: the slope turns fast across a ridge, and the mean makes hairline
 * bands fade instead of fray. (co, si) turns the environment about the view axis.
 */
const reflected = (gx: Float32Array, gy: Float32Array, q: number, gw: number, env: (typeof ENVIRONMENTS)[LiquidEnv], I: number, co: number, si: number) => {
  let sum = 0
  for (let v = -1; v <= 1; v++)
    for (let u = -1; u <= 1; u++) {
      const p = (u < 0 ? q - 1 : q) - (v < 0 ? gw : 0), fx = u < 0 ? 2 / 3 : u / 3, fy = v < 0 ? 2 / 3 : v / 3
      const sx = lerp(lerp(gx[p], gx[p + 1], fx), lerp(gx[p + gw], gx[p + gw + 1], fx), fy)
      const sy = lerp(lerp(gy[p], gy[p + 1], fx), lerp(gy[p + gw], gy[p + gw + 1], fx), fy)
      // N = (sx, sy, 1)/|·|; R = 2(N·V)N − V with V = (0, 0, 1)
      const n2 = 2 / (sx * sx + sy * sy + 1)
      sum += env(n2 * (co * sx + si * sy), n2 * (co * sy - si * sx), n2 - 1, I)
    }
  return sum
}

/** The field: mask, fusion, height and luminance on the grid. */
export const liquidField = (scene: Scene, o: LiquidOpts): LiquidField => {
  const cells = o.cells ?? LIQUID_CELLS
  const c = Math.max(Math.max(scene.width, scene.height) / cells, 0.5)
  const gw = Math.ceil(scene.width / c), gh = Math.ceil(scene.height / c)
  const groups = fusionGroups(scene)
  const cov = rasterize(groups, gw, gh, c)
  const union = signedDistance(cov, gw, gh)
  const hw = strokeHalfWidth(union)
  const k = fusionWidth(o.fusion, hw)
  // the smooth-min bends distances away from the edge, so the fused shape is measured again from its own coverage
  const sdf = k > 0 ? signedDistance(fuse(groups, gw, gh, c, k).map((d) => clamp(0.5 - d, 0, 1)), gw, gh) : union
  const h = pillowHeight(sdf, gw, gh, Math.max(1, rollRadius(o.inflate, hw)), hw)
  const env = ENVIRONMENTS[o.env]
  // thinner than a cell on strokes only a few cells wide (coarse grid, fine brush), or it would eat all their light
  const rim = Math.min(1, hw / 8)
  const lum = new Float32Array(gw * gh)
  const [gx, gy] = slopes(h, gw, gh)
  for (let j = 2; j < gh - 2; j++)
    for (let i = 2; i < gw - 2; i++) {
      const q = j * gw + i
      // keyline: the light never reaches the silhouette (the edge is always grazing, and the vector outline owns it)
      const key = smoothstep(0.7 * rim, 1.7 * rim, -sdf[q])
      if (key <= 0) continue
      lum[q] = (key * reflected(gx, gy, q, gw, env, o.intensity, 1, 0)) / 9
    }
  // reflections thinner than a cell or two would trace as dashes: soften before the cut
  if (hw > 4) blur(lum, gw, gh, 0.8, 1)
  return { gw, gh, c, x0: 0, y0: 0, cov, sdf, h, lum }
}

// ---- print: Negros, Sequedad, Variación --------------------------------------------------------

/** `f` summed over s×s blocks and blurred there: a wide blur for the price of a small one, read back bilinearly. */
const coarse = (f: (q: number) => number, gw: number, gh: number, s: number, sigma: number) => {
  const w = Math.ceil(gw / s) + 1, h = Math.ceil(gh / s) + 1
  const v = new Float32Array(w * h)
  for (let j = 0, q = 0; j < gh; j++) for (let i = 0; i < gw; i++, q++) v[((j / s) | 0) * w + ((i / s) | 0)] += f(q)
  blur(v, w, h, sigma / s)
  return (i: number, j: number) => {
    const x = Math.max(0, (i + 0.5) / s - 0.5), y = Math.max(0, (j + 0.5) / s - 0.5)
    const a = x | 0, k = (y | 0) * w + a, fx = x - a, fy = y - (y | 0)
    return lerp(lerp(v[k], v[k + 1], fx), lerp(v[k + w], v[k + w + 1], fx), fy)
  }
}

/**
 * The printed field. Same body, pillow and environments as `liquidField`, on a finer grid that covers only the ink, plus:
 * - Negros raises the environment's dark cell by cell: more where the ink is locally thick and where the surface turns
 *   away from the key light, so black pools in bulges, joins and the lower right. Hairline reflections run inside it.
 * - Variación turns the environment, its horizon and the pooling slowly along the word (a function of x, so fused
 *   letters show no seam).
 * - Sequedad drags the tones along the stroke by a streak noise (white noise convolved along the stroke direction):
 *   edges that cross a stroke feather into fingers, edges that run with it stay clean, contours thin out and skip.
 */
const printField = (scene: Scene, o: LiquidOpts, room = 0): LiquidField => {
  const B = o.blacks ?? 0, D = o.dryness ?? 0, V = o.variation ?? 0, seed = scene.seed ?? 0
  const abs = fusionGroups(scene), box = emptyBox()
  for (const sets of abs) for (const set of sets) for (const p of set) for (const q of p) growBox(box, q)
  if (!boxValid(box)) return liquidField(scene, o)
  const cells = o.cells ?? LIQUID_CELLS
  const pad = Math.max(room, 0.05 * Math.max(box.x1 - box.x0, box.y1 - box.y0) + 6)
  const x0 = Math.max(0, box.x0 - pad), y0 = Math.max(0, box.y0 - pad)
  const W = Math.max(1, Math.min(scene.width, box.x1 + pad) - x0), H = Math.max(1, Math.min(scene.height, box.y1 + pad) - y0)
  const c = Math.max(Math.max(W, H) / (2 * cells), Math.sqrt(W * H) / cells, 0.5)
  const gw = Math.ceil(W / c), gh = Math.ceil(H / c), n = gw * gh
  const groups = abs.map((sets) => sets.map((set) => set.map((p) => p.map((q) => ({ x: q.x - x0, y: q.y - y0 })))))
  const cov = rasterize(groups, gw, gh, c)
  const union = signedDistance(cov, gw, gh)
  const hw = strokeHalfWidth(union)
  const k = fusionWidth(o.fusion, hw)
  const sdf = k > 0 && groups.length > 1 ? signedDistance(fuse(groups, gw, gh, c, k).map((d) => clamp(0.5 - d, 0, 1)), gw, gh) : union
  // heavy letters can melt past the crop (by the blend width at most): only then, again with room for it
  if (!room && sdf !== union && spills(sdf, gw, gh, [x0 > 0, y0 > 0, x0 + W < scene.width, y0 + H < scene.height])) return printField(scene, o, pad + (k + 3) * c)
  const h = pillowHeight(sdf, gw, gh, Math.max(1, rollRadius(o.inflate, hw)), hw)
  const [gx, gy] = slopes(h, gw, gh)
  // cells of the clean print's grid: its keyline and prefilter are kept at the same size on paper
  const u = Math.max(Math.max(scene.width, scene.height) / LIQUID_CELLS, 0.5) / c
  const rim = Math.min(1, hw / u / 8) * u

  const ink: number[] = []
  for (let j = 3; j < gh - 3; j++) for (let i = 3; i < gw - 3; i++) if (sdf[j * gw + i] < 2) ink.push(j * gw + i)
  const s = Math.max(1, Math.floor(hw / 5))
  // noise lives in canvas px and its size steps by quarter octaves of the stroke, so it stays put while a knob is dragged
  const size = 2 ** (Math.round(4 * Math.log2(hw * c)) / 4) / c, ox = x0 / c, oy = y0 / c
  // local half-width over the typical one: across a strip of half-width w the inside distance d has E[d²]/E[d] = 2w/3
  const deep = coarse((q) => Math.min(0, sdf[q]) ** 2, gw, gh, s, hw * 0.8), depth = coarse((q) => Math.max(0, -sdf[q]), gw, gh, s, hw * 0.8)
  const thick = new Float32Array(n)
  for (const q of ink) {
    const i = q % gw, j = (q / gw) | 0
    thick[q] = (1.5 * deep(i, j)) / Math.max(1e-3, depth(i, j)) / hw
  }

  // slow drift along the word, about one swing every letter and a half
  const swing = (1.5 * (box.x1 - box.x0)) / Math.max(2, scene.letters.length) / c
  const drift = (id: number, amp: number) => Float32Array.from({ length: gw }, (_, i) => (V > 0 ? V * amp * fbm1(i / swing + 0.37 + id * 7.13, seed + id, 2) : 0))
  const turn = drift(1, 3.4), tide = drift(2, 7)
  const cos = turn.map(Math.cos), sin = turn.map(Math.sin)

  const env = ENVIRONMENTS[o.env], kx = Math.cos(KEY), ky = Math.sin(KEY)
  const lum = new Float32Array(n), lit = new Float32Array(n)
  for (const q of ink) {
    const i = q % gw, co = cos[i], si = sin[i]
    const f = 1 / Math.sqrt(1 + gx[q] * gx[q] + gy[q] * gy[q])
    lit[q] = f * ((co * gx[q] + si * gy[q]) * kx + (co * gy[q] - si * gx[q]) * ky)
    const key = smoothstep(0.7 * rim, 1.7 * rim, -sdf[q])
    if (key <= 0) continue
    const I = o.intensity + 0.12 * tide[i] + B * (POOL.base + POOL.thick * (thick[q] - 1) - POOL.lit * lit[q] + tide[i])
    lum[q] = (key * reflected(gx, gy, q, gw, env, I, co, si)) / 9
  }
  if (hw / u > 4) blur(lum, gw, gh, 0.8 * u, 1)

  // hairline reflections in the blacks: level lines of the depth relative to the local half-width, with a width in px
  if (B > 0) {
    const soft1 = blur(sdf.slice(), gw, gh, Math.max(0.8, hw * 0.1), 1)
    const rho = new Float32Array(n)
    for (const q of ink) rho[q] = -soft1[q] / Math.max(1, thick[q] * hw)
    const reach = 1 / (3.2 * size), hair = Math.max(0.8, hw * 0.055)
    for (const q of ink) {
      if (sdf[q] > -1.5 * rim || lum[q] > 0.9) continue
      const i = q % gw, j = (q / gw) | 0
      const g = Math.hypot(rho[q + 1] - rho[q - 1], rho[q + gw] - rho[q - gw]) / 2
      if (g < 1e-4) continue
      for (let m = 0; m < 2; m++) {
        const on = noise2((i + ox) * reach, (j + oy) * reach, seed + 31 + m) + 0.5 * (thick[q] - 1) + 0.25 * lit[q] * (m ? -1 : 1) - (m ? 0.12 : 0)
        const w = B * hair * smoothstep(0, 0.35, on)
        if (w > 0.1) lum[q] = Math.max(lum[q], smoothstep(-0.6, 0.6, w - Math.abs(rho[q] - (m ? 0.74 : 0.42)) / g))
      }
    }
  }
  if (D > 0) dry(lum, { sdf, lit, ink, gw, gh, hw, rim, D, seed, s, size, ox, oy })
  return { gw, gh, c, x0, y0, cov, sdf, h, lum }
}

/** Whether the shape reaches the three outer cells of a side that cuts the canvas short (left, top, right, bottom). */
const spills = (sdf: Float32Array, gw: number, gh: number, [left, top, right, bottom]: boolean[]) => {
  for (let j = 0, q = 0; j < gh; j++)
    for (let i = 0; i < gw; i++, q++) if (sdf[q] < 0 && ((left && i < 3) || (top && j < 3) || (right && i >= gw - 3) || (bottom && j >= gh - 3))) return true
  return false
}

/** Negros: how the dark offset follows the local thickness and the side away from the light. */
const POOL = { base: 3.4, thick: 3, lit: 2.8 }

type DryIn = { sdf: Float32Array; lit: Float32Array; ink: number[]; gw: number; gh: number; hw: number; rim: number; D: number; seed: number; s: number; size: number; ox: number; oy: number }

/** Sequedad, in place on the luminance. Noise sizes follow the stroke width, so every grid breaks at the same places. */
const dry = (lum: Float32Array, { sdf, lit, ink, gw, gh, hw, rim, D, seed, s, size, ox, oy }: DryIn) => {
  const n = gw * gh
  // stroke direction: least-change axis of the distance field (structure tensor), steady across the spine
  // ink can touch the canvas edge, where a cell has no neighbour to compare with
  const slope = (q: number, d: number) => (sdf[q] < 0 && q >= gw && q < n - gw && q % gw > 0 && q % gw < gw - 1 ? sdf[q + d] - sdf[q - d] : 0)
  const fx = (q: number) => slope(q, 1), fy = (q: number) => slope(q, gw)
  const xx = coarse((q) => fx(q) ** 2, gw, gh, s, hw * 0.45), xy = coarse((q) => fx(q) * fy(q), gw, gh, s, hw * 0.45), yy = coarse((q) => fy(q) ** 2, gw, gh, s, hw * 0.45)
  const dx = new Float32Array(n), dy = new Float32Array(n), grain = new Float32Array(n), flow = new Float32Array(n)
  // a streak under two cells wide would not survive the cut
  const across = 1 / Math.max(3.2, size * 0.09), fine = 1 / Math.max(2.2, size * 0.045)
  const na = new Float32Array(n), nb = new Float32Array(n)
  const tone = coarse((q) => lum[q], gw, gh, s, hw * 0.3)
  // reflections narrower than about a quarter of the half-width: dragging dark over them would erase them whole
  const near = blur(lum.slice(), gw, gh, Math.max(1, hw * 0.12)), gap = 1 / Math.max(3, size * 0.55), cut = lerp(0.7, 0.42, D)
  for (const q of ink) {
    const i = q % gw, j = (q / gw) | 0
    const a = xx(i, j), b = xy(i, j), d = yy(i, j)
    const t = 0.5 * Math.atan2(2 * b, a - d)
    dx[q] = -Math.sin(t)
    dy[q] = Math.cos(t)
    // only where there is a direction to follow, and where the tone changes along it: edges that run with the stroke stay clean
    const tx = tone(Math.min(gw - 1, i + s), j) - tone(i - s, j), ty = tone(i, Math.min(gh - 1, j + s)) - tone(i, j - s)
    const cross = Math.abs(tx * dx[q] + ty * dy[q]) / (Math.hypot(tx, ty) + 1e-6)
    grain[q] = smoothstep(0.1, 0.45, Math.hypot(a - d, 2 * b) / Math.max(1e-6, a + d))
    flow[q] = grain[q] * lerp(0.12, 1, smoothstep(0.15, 0.6, cross))
    na[q] = noise2((i + ox) * across, (j + oy) * across, seed + 101)
    nb[q] = noise2((i + ox) * fine, (j + oy) * fine, seed + 102)
  }
  // one walk along the stroke per cell: the noise averaged on the way (line integral convolution) is its streak, and the
  // streak's strength is how far along the walk the tone is dragged: the lightest one met if positive, else the darkest
  const reach = Math.max(4, hw * (1 + 1.4 * D)), m = Math.min(Math.round(20 + 8 * D), Math.round(reach)), step = reach / m
  const path = new Int32Array(2 * m + 1)
  const walk = (q: number, side: 1 | -1) => {
    let x = (q % gw) + 0.5, y = ((q / gw) | 0) + 0.5, px = side * dx[q], py = side * dy[q], at = q
    for (let r = 1; r <= m; r++) {
      let vx = dx[at], vy = dy[at]
      if (vx * px + vy * py < 0) (vx = -vx), (vy = -vy)
      const X = x + vx * step, Y = y + vy * step
      const t = (Y | 0) * gw + (X | 0)
      if (X > 1 && Y > 1 && X < gw - 2 && Y < gh - 2 && sdf[t] < 1) (x = X), (y = Y), (px = vx), (py = vy), (at = t)
      path[m + side * r] = at
    }
  }
  const streak = (q: number, noise: Float32Array) => {
    let a = 0
    for (let r = 0; r <= 2 * m; r++) a += noise[path[r]]
    return a
  }
  // the averages shrink with the length: bring both back to unit deviation, on a sample. By the median: walks that get
  // stuck in a tip repeat one value and would drown the rest
  const sa: number[] = [], sb: number[] = []
  for (let e = 0; e < ink.length; e += 41) (path[m] = ink[e]), walk(ink[e], 1), walk(ink[e], -1), sa.push(Math.abs(streak(ink[e], na))), sb.push(Math.abs(streak(ink[e], nb)))
  const unit = (v: number[]) => 0.6745 / (v.sort((a, b) => a - b)[v.length >> 1] + 1e-9), ea = unit(sa), eb = unit(sb)
  const amount = D ** 0.75, scratch = 3.3 - 1.4 * Math.sqrt(D), out = new Float32Array(n), skip: number[] = []
  for (const q of ink) {
    path[m] = q
    walk(q, 1), walk(q, -1)
    const wide = streak(q, na) * ea, thin = streak(q, nb) * eb, v = 0.45 * wide + 0.9 * thin
    // long tails: most streaks barely move the edge, a few run far
    const slim = lum[q] * smoothstep(0.8, 0.5, near[q])
    const r = Math.round(amount * flow[q] * Math.min(1, (Math.abs(v) / 1.7) ** 1.3) * m * (v > 0 ? 1 : 1 - slim))
    let best = lum[q]
    for (let e = m - r; e <= m + r; e++) best = v > 0 ? Math.max(best, lum[path[e]]) : Math.min(best, lum[path[e]])
    // the thinnest streaks scratch right through, light in the blacks and dark in the lights
    out[q] = Math.abs(thin) * grain[q] < scratch || -sdf[q] < 2 * rim ? best : thin > 0 ? 1 : 0
    // they dry into dashes instead
    if (slim > 0) out[q] *= 1 - slim * smoothstep(cut - 0.08, cut + 0.08, noise2(((q % gw) + ox) * gap, (((q / gw) | 0) + oy) * gap, seed + 103) + 0.16 * thin)
    // the contour on the lit side wears off in streaks: the light just inside it reaches the paper
    if (-sdf[q] < 2.2 * rim && D * smoothstep(0.1, 0.5, lit[q]) * smoothstep(0.5, 1.8, wide + 0.4 * v) > 0.3) skip.push(q)
  }
  for (const q of skip) {
    const i = q % gw, j = (q / gw) | 0, nx = sdf[q - 1] - sdf[q + 1], ny = sdf[q - gw] - sdf[q + gw], l = (3 * rim + sdf[q]) / (Math.hypot(nx, ny) || 1)
    const t = clamp(Math.round(j + ny * l), 0, gh - 1) * gw + clamp(Math.round(i + nx * l), 0, gw - 1)
    out[q] = Math.max(out[q], lum[t])
  }
  const even = blur(out.slice(), gw, gh, 0.7, 1)
  for (const q of ink) out[q] = (out[q] + even[q]) / 2
  lum.set(out)
}

/** Contours of `v` above `level`, smoothed (one Chaikin pass) and simplified; specks under 6 cells² dropped. */
const trace = (v: Float32Array, gw: number, gh: number, c: number, level: number) =>
  contours(v, gw, gh, c, level)
    .filter((p) => Math.abs(polyArea(p)) > 6 * c * c)
    .map((p) => simplify(chaikin(p), c * 0.12))
    .filter((p) => p.length >= 3)

const chaikin = (p: Pt[]) => {
  const out: Pt[] = []
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length]
    out.push({ x: 0.75 * a.x + 0.25 * b.x, y: 0.75 * a.y + 0.25 * b.y }, { x: 0.25 * a.x + 0.75 * b.x, y: 0.25 * a.y + 0.75 * b.y })
  }
  return out
}

export const within = (polys: Pt[][], budget: number) => {
  let left = budget
  if (polys.reduce((s, p) => s + p.length, 0) <= left) return polys
  const keep = new Set([...polys].sort((a, b) => Math.abs(polyArea(b)) - Math.abs(polyArea(a))).filter((p) => (left -= p.length) >= 0))
  return polys.filter((p) => keep.has(p))
}

const memo = new WeakMap<Scene, Map<string, LiquidLayers>>()

/** Vector layers of the finish, memoized per scene (the SVG and the PDF of one scene share one field). */
export const liquidLayers = (scene: Scene, o: LiquidOpts): LiquidLayers => {
  const printed = !!(o.blacks || o.dryness || o.variation)
  const key = [o.fusion, o.inflate, o.env, o.tones, o.intensity, o.cells ?? LIQUID_CELLS, ...(printed ? [o.blacks, o.dryness, o.variation] : [])].join(' ')
  const seen = memo.get(scene) ?? new Map<string, LiquidLayers>()
  memo.set(scene, seen)
  const hit = seen.get(key)
  if (hit) return hit
  const field = printed ? printField(scene, o) : liquidField(scene, o)
  const { gw, gh, c, x0, y0, sdf, lum } = field
  const place = (polys: Pt[][]) => (x0 || y0 ? polys.map((p) => p.map((q) => ({ x: q.x + x0, y: q.y + y0 }))) : polys)
  // the fused body, half a cell inside its edge: under the exact outline where nothing fused, the fillets where it did
  let fused: Pt[][] = []
  if (o.fusion > 0) {
    const neg = new Float32Array(sdf.length)
    for (let q = 0; q < sdf.length; q++) neg[q] = -sdf[q]
    fused = place(trace(neg, gw, gh, c, 0.5))
  }
  // a worn contour lets paper over the edge, but a mid tone past it would print as a stain
  const body = printed && o.tones >= 3 ? lum.map((v, q) => (sdf[q] > 0 ? 0 : v)) : lum
  const tones = toneLevels(o.tones).map((t, i, all) => trace(i < all.length - 1 ? body : lum, gw, gh, c, t))
  const out = { fused, tones: tones.map((t) => place(printed ? within(t, PRINT_POINTS) : t)), field }
  seen.set(key, out)
  return out
}

/** Paint of each layer: ink, then the tones toward the background (the mid tone halfway). */
export const liquidPaint = (tones: number) => (tones >= 3 ? [0.5, 1] : [1])
