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
 * The renderer keeps the exact vector silhouette underneath in ink; the field only adds the fillets and paints the
 * light inside a thin keyline, so edges stay as crisp as Mono's at any output size.
 */
import { ribbonOutline } from './brush'
import { type Pt, clamp, flattenOutline, lerp, polyArea, simplify, smoothstep } from './geom'
import { contours } from './rd'
import type { Finish } from './schema'
import type { Scene } from './types'

export type LiquidEnv = Finish['env']
export type LiquidOpts = Pick<Finish, 'fusion' | 'inflate' | 'env' | 'tones' | 'intensity'> & {
  /** cells on the long side of the canvas (the browser fast path asks for fewer) */
  cells?: number
}
export type LiquidField = {
  gw: number
  gh: number
  /** cell size in canvas px */
  c: number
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

export const LIQUID_CELLS = 1000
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
  const tmp = new Float32Array(Math.max(w, h))
  const run = (get: (i: number) => number, set: (i: number, x: number) => void, n: number) => {
    for (let i = 0; i < n; i++) tmp[i] = get(i)
    let acc = 0
    for (let i = -r; i <= r; i++) acc += tmp[clamp(i, 0, n - 1)]
    for (let i = 0; i < n; i++) {
      set(i, acc / (2 * r + 1))
      acc += tmp[Math.min(n - 1, i + r + 1)] - tmp[Math.max(0, i - r)]
    }
  }
  for (let pass = 0; pass < passes; pass++) {
    for (let j = 0; j < h; j++) run((i) => v[j * w + i], (i, x) => (v[j * w + i] = x), w)
    for (let i = 0; i < w; i++) run((j) => v[j * w + i], (j, x) => (v[j * w + i] = x), h)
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
  const gx = new Float32Array(gw * gh), gy = new Float32Array(gw * gh)
  for (let j = 1; j < gh - 1; j++)
    for (let i = 1; i < gw - 1; i++) {
      const q = j * gw + i
      gx[q] = (h[q - 1] - h[q + 1]) / 2
      gy[q] = (h[q - gw] - h[q + gw]) / 2
    }
  for (let j = 2; j < gh - 2; j++)
    for (let i = 2; i < gw - 2; i++) {
      const q = j * gw + i
      // keyline: the light never reaches the silhouette (the edge is always grazing, and the vector outline owns it)
      const key = smoothstep(0.7 * rim, 1.7 * rim, -sdf[q])
      if (key <= 0) continue
      // the slope turns fast across a ridge, so the reflection is the mean of 3×3 samples: hairline bands fade, not fray
      let sum = 0
      for (let v = -1; v <= 1; v++)
        for (let u = -1; u <= 1; u++) {
          const x = u < 0 ? q - 1 : q, y = v < 0 ? gw : 0, fx = u < 0 ? 2 / 3 : u / 3, fy = v < 0 ? 2 / 3 : v / 3
          const p = x - y
          const sx = lerp(lerp(gx[p], gx[p + 1], fx), lerp(gx[p + gw], gx[p + gw + 1], fx), fy)
          const sy = lerp(lerp(gy[p], gy[p + 1], fx), lerp(gy[p + gw], gy[p + gw + 1], fx), fy)
          // N = (sx, sy, 1)/|·|; R = 2(N·V)N − V with V = (0, 0, 1)
          const n2 = 2 / (sx * sx + sy * sy + 1)
          sum += env(n2 * sx, n2 * sy, n2 - 1, o.intensity)
        }
      lum[q] = (key * sum) / 9
    }
  // reflections thinner than a cell or two would trace as dashes: soften before the cut
  if (hw > 4) blur(lum, gw, gh, 0.8, 1)
  return { gw, gh, c, cov, sdf, h, lum }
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

const memo = new WeakMap<Scene, Map<string, LiquidLayers>>()

/** Vector layers of the finish, memoized per scene (the SVG and the PDF of one scene share one field). */
export const liquidLayers = (scene: Scene, o: LiquidOpts): LiquidLayers => {
  const key = `${o.fusion} ${o.inflate} ${o.env} ${o.tones} ${o.intensity} ${o.cells ?? LIQUID_CELLS}`
  const seen = memo.get(scene) ?? new Map<string, LiquidLayers>()
  memo.set(scene, seen)
  const hit = seen.get(key)
  if (hit) return hit
  const field = liquidField(scene, o)
  const { gw, gh, c, sdf, lum } = field
  // the fused body, half a cell inside its edge: under the exact outline where nothing fused, the fillets where it did
  let fused: Pt[][] = []
  if (o.fusion > 0) {
    const neg = new Float32Array(sdf.length)
    for (let q = 0; q < sdf.length; q++) neg[q] = -sdf[q]
    fused = trace(neg, gw, gh, c, 0.5)
  }
  const out = { fused, tones: toneLevels(o.tones).map((t) => trace(lum, gw, gh, c, t)), field }
  seen.set(key, out)
  return out
}

/** Paint of each layer: ink, then the tones toward the background (the mid tone halfway). */
export const liquidPaint = (tones: number) => (tones >= 3 ? [0.5, 1] : [1])
