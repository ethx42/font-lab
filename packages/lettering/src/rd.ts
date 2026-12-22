/**
 * Reaction-diffusion striations (Gray-Scott, Pearson 1993) for the engraved finishes: a grid masked to the ink, a
 * diffusion tensor stretched along the strokes (striae run with the stroke and flow through joins and membranes),
 * seeded init, fixed iterations, then the stripe cores traced as filled contours (marching squares). Pure arithmetic
 * on typed arrays with a mulberry init, so it is deterministic everywhere.
 */
import type { Ribbon } from './brush'
import { type Pt, clamp, flattenOutline, simplify } from './geom'
import { stream } from './rng'
import type { Scene } from './types'

export type RdOpts = {
  /** grid cell in canvas px */
  cell: number
  iterations: number
  seed: number
  /** stripe core threshold on v (higher = thinner striae) */
  level: number
  /** inset from the silhouette in px where striae stop */
  margin: number
  /** diffusion scale: the stripe period in cells grows with its square root (Sims' rates at 1) */
  scale?: number
  /** the activator's along-stroke diffusion (Sims' 0.5 across; from ~1 only waves across the stroke grow) */
  along?: number
  /** only ribbons this wide (px half-width) steer the grain and carry striae */
  minHw: number
  /** level shift from the spine (thinner) to the rim (thicker) */
  tone?: number
}

// feed and kill in the stripe regime (Pearson's θ/κ border): long fingerprint striae that fork and break, not spots
const F = 0.037, K = 0.06

/** Nonzero scanline fill of closed polygons into the mask. */
const fillPolys = (polys: Pt[][], gw: number, gh: number, c: number, mask: Uint8Array) => {
  let y0 = Infinity, y1 = -Infinity
  for (const p of polys) for (const q of p) (y0 = Math.min(y0, q.y)), (y1 = Math.max(y1, q.y))
  const j0 = Math.max(0, Math.floor(y0 / c - 0.5)), j1 = Math.min(gh - 1, Math.ceil(y1 / c - 0.5))
  const xs: { x: number; w: number }[] = []
  for (let j = j0; j <= j1; j++) {
    const y = (j + 0.5) * c
    xs.length = 0
    for (const p of polys)
      for (let i = 0; i < p.length; i++) {
        const a = p[i], b = p[(i + 1) % p.length]
        if ((a.y <= y) === (b.y <= y)) continue
        xs.push({ x: a.x + ((y - a.y) / (b.y - a.y)) * (b.x - a.x), w: b.y > a.y ? 1 : -1 })
      }
    xs.sort((s, t) => s.x - t.x)
    let wind = 0
    for (let k = 0; k < xs.length - 1; k++) {
      wind += xs[k].w
      if (!wind) continue
      const i0 = Math.max(0, Math.ceil(xs[k].x / c - 0.5)), i1 = Math.min(gw - 1, Math.floor(xs[k + 1].x / c - 0.5))
      for (let i = i0; i <= i1; i++) mask[j * gw + i] = 1
    }
  }
}

/** Stamp a ribbon: mask, and the tangent tensor t⊗t weighted toward deep cells of wide strokes. */
const stampRibbon = (r: Ribbon, gw: number, gh: number, c: number, mask: Uint8Array, T: Float32Array, H: Float32Array) => {
  for (let s = 0; s < r.pts.length - 1; s++) {
    const a = r.pts[s], b = r.pts[s + 1], ha = r.hw[s], hb = r.hw[s + 1]
    const dx = b.x - a.x, dy = b.y - a.y, L2 = dx * dx + dy * dy
    if (L2 < 1e-9) continue
    const L = Math.sqrt(L2), tx = dx / L, ty = dy / L
    const h = Math.max(ha, hb)
    const i0 = Math.max(0, Math.floor((Math.min(a.x, b.x) - h) / c)), i1 = Math.min(gw - 1, Math.ceil((Math.max(a.x, b.x) + h) / c))
    const j0 = Math.max(0, Math.floor((Math.min(a.y, b.y) - h) / c)), j1 = Math.min(gh - 1, Math.ceil((Math.max(a.y, b.y) + h) / c))
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const px = (i + 0.5) * c - a.x, py = (j + 0.5) * c - a.y
        const u = clamp((px * dx + py * dy) / L2, 0, 1)
        const ex = px - u * dx, ey = py - u * dy
        const hw = ha + (hb - ha) * u
        const d2 = ex * ex + ey * ey
        if (d2 >= hw * hw) continue
        const k = j * gw + i
        mask[k] = 1
        const w = (hw - Math.sqrt(d2)) ** 2
        if (w > T[3 * k] + T[3 * k + 2]) H[k] = hw
        T[3 * k] += w * tx * tx
        T[3 * k + 1] += w * tx * ty
        T[3 * k + 2] += w * ty * ty
      }
  }
}

/** Chamfer (3-4) distance to the outside of the mask, in cells. */
const distanceIn = (mask: Uint8Array, gw: number, gh: number) => {
  const D = new Float32Array(gw * gh)
  const BIG = 1e9
  for (let k = 0; k < D.length; k++) D[k] = mask[k] ? BIG : 0
  const at = (i: number, j: number) => (i < 0 || j < 0 || i >= gw || j >= gh ? 0 : D[j * gw + i])
  for (let j = 0; j < gh; j++)
    for (let i = 0; i < gw; i++) {
      const k = j * gw + i
      if (D[k]) D[k] = Math.min(D[k], at(i - 1, j) + 1, at(i, j - 1) + 1, at(i - 1, j - 1) + 1.4142, at(i + 1, j - 1) + 1.4142)
    }
  for (let j = gh - 1; j >= 0; j--)
    for (let i = gw - 1; i >= 0; i--) {
      const k = j * gw + i
      if (D[k]) D[k] = Math.min(D[k], at(i + 1, j) + 1, at(i, j + 1) + 1, at(i + 1, j + 1) + 1.4142, at(i - 1, j + 1) + 1.4142)
    }
  return D
}

/** Where each crossed edge leads, plus one (0 = nowhere). Kept between calls and left clean: a letter is traced several times. */
let leads = new Int32Array(0)
/** Edges of the largest field whose table is worth keeping (4 MB). */
const KEPT = 1 << 20
/** Marching squares on the v field at `level`, contours in canvas px (cells outside the active set read 0). */
export const contours = (V: Float32Array, gw: number, gh: number, c: number, level: number): Pt[][] => {
  // edge id: horizontal edge (i,j)-(i+1,j) → 2k, vertical (i,j)-(i,j+1) → 2k+1; segments chained by shared edge ids
  const size = 2 * gw * gh, next = leads.length >= size ? leads : new Int32Array(size)
  if (size <= KEPT) leads = next
  const starts: number[] = [], link = (a: number, b: number) => void ((next[a] = b + 1), starts.push(a))
  const point = (e: number): Pt => {
    const k = e >> 1, i = k % gw, j = (k / gw) | 0, i2 = e & 1 ? i : i + 1, j2 = e & 1 ? j + 1 : j
    const a = V[k], b = V[j2 * gw + i2], t = clamp((level - a) / (b - a), 0, 1)
    return { x: (i + 0.5 + (i2 - i) * t) * c, y: (j + 0.5 + (j2 - j) * t) * c }
  }
  for (let j = 0; j < gh - 1; j++) {
    // the right side of a cell is the left one of the next
    let west = (V[j * gw] > level ? 1 : 0) | (V[(j + 1) * gw] > level ? 8 : 0)
    for (let i = 0, k = j * gw; i < gw - 1; i++, k++) {
      const east = (V[k + 1] > level ? 2 : 0) | (V[k + gw + 1] > level ? 4 : 0), idx = west | east
      west = (east >> 1 & 1) | ((east & 4) << 1)
      if (idx === 0 || idx === 15) continue
      const top = 2 * k, right = 2 * (k + 1) + 1, bottom = 2 * (k + gw), left = 2 * k + 1
      // inside on the left of each segment (a consistent winding for the nonzero fill)
      if (idx === 5 || idx === 10) {
        const full = (V[k] + V[k + 1] + V[k + gw + 1] + V[k + gw]) / 4 > level
        if (idx === 5) full ? (link(left, bottom), link(right, top)) : (link(left, top), link(right, bottom))
        else full ? (link(top, left), link(bottom, right)) : (link(top, right), link(bottom, left))
      } else if (idx === 1) link(left, top)
      else if (idx === 2) link(top, right)
      else if (idx === 3) link(left, right)
      else if (idx === 4) link(right, bottom)
      else if (idx === 6) link(top, bottom)
      else if (idx === 7) link(left, bottom)
      else if (idx === 8) link(bottom, left)
      else if (idx === 9) link(bottom, top)
      else if (idx === 11) link(bottom, right)
      else if (idx === 12) link(right, left)
      else if (idx === 13) link(right, top)
      else link(top, left)
    }
  }
  const out: Pt[][] = []
  for (const start of starts) {
    if (!next[start]) continue
    const loop: Pt[] = []
    for (let e = start; next[e]; ) {
      loop.push(point(e))
      const n = next[e] - 1
      next[e] = 0
      e = n
    }
    if (loop.length >= 3) out.push(loop)
  }
  return out
}

/**
 * One explicit Gray-Scott step over the active cells (kept small so the JIT compiles it tight). U (substrate) diffuses
 * isotropically with Sims' kernel × du; V (activator) through its own per-cell stencil.
 */
const step = (n: number, du: number, NB: Int32Array, WV: Float32Array, U: Float32Array, V: Float32Array, U2: Float32Array, V2: Float32Array) => {
  for (let a = 0; a < n; a++) {
    const b = 9 * a
    const u = U[a], v = V[a]
    const lu = du * (0.2 * (U[NB[b + 1]] + U[NB[b + 2]] + U[NB[b + 3]] + U[NB[b + 4]]) + 0.05 * (U[NB[b + 5]] + U[NB[b + 6]] + U[NB[b + 7]] + U[NB[b + 8]]) - u)
    let lv = 0
    for (let q = 0; q < 9; q++) lv += WV[b + q] * V[NB[b + q]]
    const uvv = u * v * v
    U2[a] = u + lu - uvv + F * (1 - u)
    V2[a] = v + lv + uvv - (F + K) * v
  }
}

/** Gray-Scott striae over the scene's ink; polygons (nonzero) in canvas px. */
export const rdField = (scene: Scene, o: RdOpts) => {
  const c = o.cell
  const gw = Math.ceil(scene.width / c), gh = Math.ceil(scene.height / c)
  const mask = new Uint8Array(gw * gh)
  const T = new Float32Array(3 * gw * gh), H = new Float32Array(gw * gh)
  for (const r of scene.ribbons) if (r.level < 3 && !r.web && Math.max(...r.hw) >= o.minHw) stampRibbon(r, gw, gh, c, mask, T, H)
  fillPolys(scene.blobs.filter((b) => b.level < 3 && !b.web).map((b) => b.poly), gw, gh, c, mask)
  for (const f of scene.fills) fillPolys(f.outlines.map((ol) => flattenOutline(ol, 1)), gw, gh, c, mask)
  const D = distanceIn(mask, gw, gh)
  const inset = o.margin / c
  // grain direction: the stroke tensor where ribbons steer it, spread into membranes and blobs, else along the contour
  for (let pass = 0; pass < 24; pass++) {
    let filled = 0
    for (let j = 1; j < gh - 1; j++)
      for (let i = 1; i < gw - 1; i++) {
        const k = j * gw + i
        if (!mask[k] || T[3 * k] + T[3 * k + 2] > 0) continue
        let xx = 0, xy = 0, yy = 0
        for (const n of [k - 1, k + 1, k - gw, k + gw]) {
          const s = T[3 * n] + T[3 * n + 2]
          if (s <= 0) continue
          xx += T[3 * n] / s
          xy += T[3 * n + 1] / s
          yy += T[3 * n + 2] / s
        }
        if (xx + yy > 0) (T[3 * k] = xx * 1e-6), (T[3 * k + 1] = xy * 1e-6), (T[3 * k + 2] = yy * 1e-6), filled++
      }
    if (!filled) break
  }
  const active: number[] = []
  for (let k = 0; k < gw * gh; k++) if (mask[k] && D[k] > inset) active.push(k)
  const n = active.length
  const slot = new Int32Array(gw * gh).fill(-1)
  active.forEach((k, a) => (slot[k] = a))
  // V's 9-point stencil per active cell: Sims' isotropic kernel × the across diffusion plus the second derivative along
  // the grain (t⊗t) × the extra along-stroke diffusion. The activator spreading faster along the stroke than the
  // substrate damps every wave along it, so only waves across the stroke grow: striae parallel to the stroke (Witkin &
  // Kass 1991). Equal anisotropy for both species would only stretch an isotropic labyrinth. No-flux walls: an outside
  // neighbour reads the cell itself.
  const NB = new Int32Array(9 * n), WV = new Float32Array(9 * n)
  const offs = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]
  const scale = o.scale ?? 0.3
  const dn = 0.5 * scale, dt = ((o.along ?? 1) - 0.5) * scale
  for (let a = 0; a < n; a++) {
    const k = active[a], i = k % gw, j = (k / gw) | 0
    let tx = 1, ty = 0
    const xx = T[3 * k], xy = T[3 * k + 1], yy = T[3 * k + 2]
    if (xx + yy > 0) {
      // principal eigenvector of the symmetric tensor
      const th = 0.5 * Math.atan2(2 * xy, xx - yy)
      tx = Math.cos(th)
      ty = Math.sin(th)
    } else {
      // no stroke nearby: along the contour (perpendicular to the distance gradient)
      const gx = D[k + 1] - D[k - 1], gy = D[k + gw] - D[k - gw]
      const gl = Math.hypot(gx, gy)
      if (gl > 0) (tx = -gy / gl), (ty = gx / gl)
    }
    // uₜₜ = tx²uₓₓ + 2txty uₓᵧ + ty²uᵧᵧ, in Sims' scale (0.3)
    const xx3 = 0.3 * dt * tx * tx, yy3 = 0.3 * dt * ty * ty, xy3 = 0.15 * dt * tx * ty
    const w = [-dn - 2 * (xx3 + yy3), 0.2 * dn + xx3, 0.2 * dn + xx3, 0.2 * dn + yy3, 0.2 * dn + yy3, 0.05 * dn + xy3, 0.05 * dn + xy3, 0.05 * dn - xy3, 0.05 * dn - xy3]
    for (let q = 0; q < 9; q++) {
      const ni = i + offs[q][0], nj = j + offs[q][1]
      const sl = ni < 0 || nj < 0 || ni >= gw || nj >= gh ? -1 : slot[nj * gw + ni]
      NB[9 * a + q] = sl < 0 ? a : sl
      WV[9 * a + q] = w[q]
    }
  }
  const U = new Float32Array(n).fill(1), V = new Float32Array(n)
  const r = stream('rd', o.seed)
  for (let a = 0; a < n; a++) if (r() < 0.2) (V[a] = 0.25 + 0.25 * r()), (U[a] = 0.5)
  const U2 = new Float32Array(n), V2 = new Float32Array(n)
  for (let it = 0; it < o.iterations; it += 2) {
    step(n, scale, NB, WV, U, V, U2, V2)
    step(n, scale, NB, WV, U2, V2, U, V)
  }
  // tone: striae swell toward the rim and thin out on the lit spine, as engraving renders volume (depth = distance to
  // the edge over the stroke's half-width; blobs and outlines without a ribbon stay neutral)
  const grid = new Float32Array(gw * gh)
  for (let a = 0; a < n; a++) {
    const k = active[a]
    const depth = H[k] > 0 ? clamp((D[k] * c) / H[k], 0, 1) : 0.5
    grid[k] = V[a] + (o.tone ?? 0) * (0.5 - depth)
  }
  return { grid, gw, gh, active: n, polys: () => contours(grid, gw, gh, c, o.level).map((p) => simplify(p, c * 0.3)).filter((p) => p.length >= 3) }
}

/** Most active cells a render simulates (bounds time: about 9 ns per cell and step). */
export const RD_MAX_CELLS = 400_000
/** Iterations: by 2000 the striae run long and clean (at 1000–1400 they still read as short dashes). */
export const RD_ITERATIONS = 2000

const memo = new WeakMap<Scene, Map<string, Pt[][]>>()

/**
 * Striae for a finish: the cell follows the primary stroke width, so a primary stroke carries about `across` striae at
 * any canvas size (the stripe period is ~7.5 cells); coarsened when the ink would exceed the cell budget. Polygons in
 * canvas px, even-odd; memoized per scene (the SVG and the PDF of one scene share one simulation).
 */
export const rdStriae = (scene: Scene, hwPx: number, s: { across: number; level: number; tone: number }) => {
  const key = `${hwPx} ${s.across} ${s.level} ${s.tone}`
  const seen = memo.get(scene) ?? new Map<string, Pt[][]>()
  memo.set(scene, seen)
  const hit = seen.get(key)
  if (hit) return hit
  const opts = (cell: number): RdOpts => ({ cell, iterations: RD_ITERATIONS, seed: scene.stats.points, level: s.level, tone: s.tone, margin: Math.max(1.5, cell * 1.5), minHw: hwPx * 0.3 })
  let cell = Math.max((2 * hwPx) / (7.5 * s.across), Math.sqrt((scene.width * scene.height) / 8e6))
  const probe = rdField(scene, { ...opts(cell), iterations: 0 })
  if (probe.active > RD_MAX_CELLS) cell *= Math.sqrt(probe.active / RD_MAX_CELLS)
  const polys = rdField(scene, opts(cell)).polys()
  seen.set(key, polys)
  return polys
}
