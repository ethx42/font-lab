import type { Contour } from '../geometry'

/**
 * Pixel grid over font units (y up): column = (x − x0)·scale, row = (y1 − y)·scale.
 * Pure arithmetic (+ − × ÷ √) so a buffer is bit-identical wherever it is computed.
 */
export type Grid = { x0: number; y1: number; scale: number; w: number; h: number }

/** Sub-scanlines per pixel row: vertical coverage resolution of 1/16 px; horizontal coverage is exact. */
const SUB = 16
/** Max distance (px) between a cubic and its flattening (tight: the chords of a 3 px circle lose < 0.2 % of its area). */
const FLAT_TOL = 0.005

type Edge = { ya: number; yb: number; xa: number; slope: number; dir: number }

/** Grid covering a box in units with `pad` px of margin on every side. */
export const gridFor = (xMin: number, xMax: number, yMin: number, yMax: number, scale: number, pad = 0): Grid => {
  const c0 = Math.floor(xMin * scale) - pad
  const r0 = Math.ceil(yMax * scale) + pad
  return { x0: c0 / scale, y1: r0 / scale, scale, w: Math.max(1, Math.ceil(xMax * scale) + pad - c0), h: Math.max(1, r0 - (Math.floor(yMin * scale) - pad)) }
}

/** Wang's bound: segments so a cubic's flattening stays within FLAT_TOL px. */
const cubicSteps = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number, dx: number, dy: number) => {
  const ux = ax - 2 * bx + cx, uy = ay - 2 * by + cy, vx = bx - 2 * cx + dx, vy = by - 2 * cy + dy
  const m = Math.sqrt(Math.max(ux * ux + uy * uy, vx * vx + vy * vy))
  return Math.max(1, Math.min(128, Math.ceil(Math.sqrt((0.75 * m) / FLAT_TOL))))
}

const edgesOf = (contours: Contour[], g: Grid, dx: number): Edge[] => {
  const out: Edge[] = []
  const X = (x: number) => (x + dx - g.x0) * g.scale
  const Y = (y: number) => (g.y1 - y) * g.scale
  const push = (x0: number, y0: number, x1: number, y1: number) => {
    if (y0 === y1) return
    const dir = y1 > y0 ? 1 : -1
    const [xa, ya, xb, yb] = dir > 0 ? [x0, y0, x1, y1] : [x1, y1, x0, y0]
    out.push({ ya, yb, xa, slope: (xb - xa) / (yb - ya), dir })
  }
  for (const c of contours) {
    if (!c.length) continue
    for (const s of c) {
      const x0 = X(s.p0.x), y0 = Y(s.p0.y), x1 = X(s.p1.x), y1 = Y(s.p1.y)
      if (s.kind === 'L') {
        push(x0, y0, x1, y1)
        continue
      }
      const bx = X(s.c1.x), by = Y(s.c1.y), cx = X(s.c2.x), cy = Y(s.c2.y)
      const n = cubicSteps(x0, y0, bx, by, cx, cy, x1, y1)
      let px = x0, py = y0
      for (let i = 1; i <= n; i++) {
        const t = i / n, mt = 1 - t
        const a = mt * mt * mt, b = 3 * mt * mt * t, cc = 3 * mt * t * t, d = t * t * t
        const qx = i === n ? x1 : a * x0 + b * bx + cc * cx + d * x1
        const qy = i === n ? y1 : a * y0 + b * by + cc * cy + d * y1
        push(px, py, qx, qy)
        px = qx
        py = qy
      }
    }
    // close the contour if its last point misses the first
    const first = c[0].p0, last = c[c.length - 1].p1
    if (first.x !== last.x || first.y !== last.y) push(X(last.x), Y(last.y), X(first.x), Y(first.y))
  }
  return out
}

/**
 * Antialiased coverage of closed contours under the nonzero winding rule, added into `out` (clamped to 1).
 * Each call has its own winding: rasterize glyphs one by one so neighbours never cancel each other.
 * `dx` shifts the contours in font units.
 */
export const rasterizeInto = (out: Float32Array, contours: Contour[], g: Grid, dx = 0) => {
  const edges = edgesOf(contours, g, dx)
  if (!edges.length) return out
  let yTop = Infinity, yBot = -Infinity, xL = Infinity, xR = -Infinity
  for (const e of edges) {
    if (e.ya < yTop) yTop = e.ya
    if (e.yb > yBot) yBot = e.yb
    const xb = e.xa + e.slope * (e.yb - e.ya)
    xL = Math.min(xL, e.xa, xb)
    xR = Math.max(xR, e.xa, xb)
  }
  const r0 = Math.max(0, Math.floor(yTop)), r1 = Math.min(g.h, Math.ceil(yBot))
  const c0 = Math.max(0, Math.floor(xL)), c1 = Math.min(g.w, Math.ceil(xR) + 1)
  if (r0 >= r1 || c0 >= c1) return out
  const n = c1 - c0
  const acc = new Float64Array(n + 2), diff = new Float64Array(n + 2)
  const order = edges.map((_, i) => i).sort((a, b) => edges[a].ya - edges[b].ya || a - b)
  let next = 0
  let active: number[] = []
  const xs: number[] = [], ds: number[] = [], idx: number[] = []
  const w = 1 / SUB
  const span = (xa: number, xb: number) => {
    xa = Math.max(0, xa - c0)
    xb = Math.min(n, xb - c0)
    if (xb <= xa) return
    const ia = Math.floor(xa), ib = Math.floor(xb)
    if (ia === ib) acc[ia] += (xb - xa) * w
    else {
      acc[ia] += (ia + 1 - xa) * w
      diff[ia + 1] += w
      diff[ib] -= w
      acc[ib] += (xb - ib) * w
    }
  }
  for (let r = r0; r < r1; r++) {
    while (next < order.length && edges[order[next]].ya < r + 1) active.push(order[next++])
    active = active.filter((i) => edges[i].yb > r)
    if (!active.length) continue
    acc.fill(0)
    diff.fill(0)
    for (let s = 0; s < SUB; s++) {
      const y = r + (s + 0.5) * w
      xs.length = ds.length = idx.length = 0
      for (const i of active) {
        const e = edges[i]
        if (e.ya <= y && y < e.yb) {
          idx.push(xs.length)
          xs.push(e.xa + (y - e.ya) * e.slope)
          ds.push(e.dir)
        }
      }
      if (xs.length < 2) continue
      idx.sort((a, b) => xs[a] - xs[b] || a - b)
      let wind = 0
      for (let k = 0; k + 1 < idx.length; k++) {
        wind += ds[idx[k]]
        if (wind !== 0) span(xs[idx[k]], xs[idx[k + 1]])
      }
    }
    let run = 0
    const row = r * g.w + c0
    for (let c = 0; c < n; c++) {
      run += diff[c]
      const v = acc[c] + run
      if (v > 0) out[row + c] = Math.min(1, out[row + c] + v)
    }
  }
  return out
}

export const rasterize = (contours: Contour[], g: Grid, dx = 0) => rasterizeInto(new Float32Array(g.w * g.h), contours, g, dx)

/** Gaussian taps quantized to 2⁻²⁰ (absorbs last-ulp differences of Math.exp between JS engines), normalized. */
export const gaussianKernel = (sigma: number): Float64Array => {
  if (!(sigma > 0.05)) return new Float64Array([1])
  const r = Math.ceil(3 * sigma)
  const q = Array.from({ length: 2 * r + 1 }, (_, i) => Math.round(Math.exp(-((i - r) * (i - r)) / (2 * sigma * sigma)) * 1048576))
  const total = q.reduce((a, b) => a + b, 0)
  return new Float64Array(q.map((v) => v / total))
}

/** Separable Gaussian blur; outside the grid is paper (0). Pad the grid by 3σ to keep all ink. */
export const gaussianBlur = (img: Float32Array, w: number, h: number, sigma: number): Float32Array => {
  const k = gaussianKernel(sigma)
  if (k.length === 1) return img.slice()
  const r = (k.length - 1) / 2
  const tmp = new Float32Array(w * h), out = new Float32Array(w * h)
  for (let y = 0; y < h; y++) {
    const row = y * w
    for (let x = 0; x < w; x++) {
      let s = 0
      const a = Math.max(0, x - r), b = Math.min(w - 1, x + r)
      for (let i = a; i <= b; i++) s += img[row + i] * k[i - x + r]
      tmp[row + x] = s
    }
  }
  for (let y = 0; y < h; y++) {
    const a = Math.max(0, y - r), b = Math.min(h - 1, y + r)
    for (let x = 0; x < w; x++) {
      let s = 0
      for (let i = a; i <= b; i++) s += tmp[i * w + x] * k[i - y + r]
      out[y * w + x] = s
    }
  }
  return out
}

/**
 * Viewing conditions for the simulated reader. Sizes are CSS px, and a CSS px is an angle:
 * 0.0213° ≈ 1.278′ at the nominal viewing distance (CSS Values 4, reference pixel).
 * The eye is a Gaussian of σ ≈ 0.6′ in the fovea (optics plus cone sampling, order of magnitude)
 * that grows as 1 + E/E₂ with eccentricity E (E₂ ≈ 2° for letter acuity). Approximations, not fitted constants.
 */
export type ViewingId = 'reading' | 'far' | 'glance' | 'squint'
export const VIEWINGS: Record<ViewingId, { distance: number; eccentricity: number; note: string }> = {
  reading: { distance: 1, eccentricity: 0, note: 'fixated text at the nominal distance' },
  far: { distance: 2, eccentricity: 0, note: 'twice the nominal distance (slides, signage)' },
  glance: { distance: 1, eccentricity: 2, note: 'parafoveal preview of the next word, as in Bouma (1971)' },
  squint: { distance: 1, eccentricity: 6, note: 'peripheral view: strokes merge into typographic colour' },
}
const ARCMIN_PER_CSS_PX = 1.278
const FOVEAL_SIGMA_ARCMIN = 0.6
const E2_DEG = 2

/** Eye PSF σ in CSS px for a viewing preset (the same at every size: the CSS px is an angle). */
export const eyeSigma = (viewing: ViewingId) => {
  const v = VIEWINGS[viewing]
  return (FOVEAL_SIGMA_ARCMIN * (1 + v.eccentricity / E2_DEG) * v.distance) / ARCMIN_PER_CSS_PX
}

/**
 * PSF σ in raster px for text read at `ppem` (CSS px) and rasterized at `rasterPpem` px per em:
 * the eye plus the display pixel (a 1 px box, σ² = 1/12), scaled to the raster.
 */
export const psfSigma = (ppem: number, viewing: ViewingId, rasterPpem = ppem, pixel = true) => {
  const e = eyeSigma(viewing)
  return Math.sqrt(e * e + (pixel ? 1 / 12 : 0)) * (rasterPpem / ppem)
}

const FAR = 1e20

/** Squared Euclidean distance (px²) from each pixel to the nearest `on` pixel (Felzenszwalb–Huttenlocher, exact). */
export const distanceSq = (on: Uint8Array, w: number, h: number): Float64Array => {
  const d = new Float64Array(w * h)
  for (let i = 0; i < d.length; i++) d[i] = on[i] ? 0 : FAR
  const n = Math.max(w, h)
  const f = new Float64Array(n), out = new Float64Array(n), z = new Float64Array(n + 1), v = new Int32Array(n)
  const pass = (len: number) => {
    let k = 0
    v[0] = 0
    z[0] = -FAR
    z[1] = FAR
    for (let q = 1; q < len; q++) {
      let s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k])
      while (s <= z[k]) {
        k--
        s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k])
      }
      k++
      v[k] = q
      z[k] = s
      z[k + 1] = FAR
    }
    k = 0
    for (let q = 0; q < len; q++) {
      while (z[k + 1] < q) k++
      out[q] = (q - v[k]) * (q - v[k]) + f[v[k]]
    }
  }
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) f[y] = d[y * w + x]
    pass(h)
    for (let y = 0; y < h; y++) d[y * w + x] = out[y]
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) f[x] = d[y * w + x]
    pass(w)
    for (let x = 0; x < w; x++) d[y * w + x] = out[x]
  }
  return d
}

/** Morphological opening of the ink (coverage ≥ ½) by a disc of radius `r` px: drops every feature thinner than 2r. */
export const opening = (img: Float32Array, w: number, h: number, r: number): Uint8Array => {
  const paper = new Uint8Array(w * h)
  for (let i = 0; i < paper.length; i++) paper[i] = img[i] < 0.5 ? 1 : 0
  const toPaper = distanceSq(paper, w, h)
  const core = new Uint8Array(w * h)
  for (let i = 0; i < core.length; i++) core[i] = toPaper[i] > r * r ? 1 : 0
  const toCore = distanceSq(core, w, h)
  const out = new Uint8Array(w * h)
  for (let i = 0; i < out.length; i++) out[i] = toCore[i] <= r * r && !paper[i] ? 1 : 0
  return out
}
