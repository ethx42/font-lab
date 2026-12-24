/**
 * Signed distance fields for the liquid species (world units, y-down): strokes are spines with a radius per vertex,
 * stamped as exact round cones, joined by a polynomial smooth-min whose blend width follows the thinner of the two
 * strokes where they meet (a fixed width would swallow hairlines and eyes). Contours come from the shared marching squares.
 */
import { type Pt, clamp, polyArea, simplify } from '../geom'
import { contours } from '../rd'

/** Centerline with a radius per vertex; `cut` strokes are carved out (eyes); `body` = index range without tails (spacing). */
export type Spine = { pts: Pt[]; r: number[]; cut?: boolean; body?: [number, number] }
/** Sampling grid: cell (i, j) samples (x0 + (i + ½)c, y0 + (j + ½)c). */
export type Grid = { x0: number; y0: number; c: number; w: number; h: number }
/** A patch of the grid: distance to the shape (BIG = far) and the radius of the stroke nearest to each cell. */
export type Layer = { i0: number; j0: number; w: number; h: number; d: Float32Array; r: Float32Array }

export const BIG = 1e6
/** Cells a letter may sample; the largest ordinary one, bone with every knob at its top, takes 300,000. */
export const MAX_CELLS = 1_000_000
/** The grid step that keeps w × h units within the budget: the one asked for, unless the shape is huge. */
export const stepFor = (w: number, h: number, c: number, cells = MAX_CELLS) => Math.max(c, Math.sqrt((w * h) / cells), Math.max(w, h) / cells)

const blank = (i0: number, j0: number, w: number, h: number): Layer => ({ i0, j0, w, h, d: new Float32Array(w * h).fill(BIG), r: new Float32Array(w * h) })

/** Polynomial smooth minimum (blend width k; k = 0 is min). */
export const smin = (a: number, b: number, k: number) => {
  const h = k > 0 ? Math.max(k - Math.abs(a - b), 0) / k : 0
  return Math.min(a, b) - h * h * k * 0.25
}

/** Patch covering the spines plus `margin`, clipped to the grid (null when outside). */
export const patchFor = (g: Grid, spines: Spine[], margin: number): Layer | null => {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
  for (const s of spines)
    s.pts.forEach((p, i) => {
      const e = s.r[i] + margin
      x0 = Math.min(x0, p.x - e), y0 = Math.min(y0, p.y - e), x1 = Math.max(x1, p.x + e), y1 = Math.max(y1, p.y + e)
    })
  const i0 = clamp(Math.floor((x0 - g.x0) / g.c), 0, g.w), j0 = clamp(Math.floor((y0 - g.y0) / g.c), 0, g.h)
  const w = clamp(Math.ceil((x1 - g.x0) / g.c), 0, g.w) - i0, h = clamp(Math.ceil((y1 - g.y0) / g.c), 0, g.h) - j0
  return w > 0 && h > 0 ? blank(i0, j0, w, h) : null
}

/** Stamp a spine into a layer: distance to its union of round cones (Quilez), within `margin` of its edge. */
export const stamp = (g: Grid, L: Layer, s: Spine, margin: number) => {
  const { c } = g
  // a hair thinner than the sampling diagonal would break into dashes on small canvases and in the preview
  const thin = c * Math.SQRT1_2
  for (let k = 0; k < s.pts.length - 1; k++) {
    const a = s.pts[k], b = s.pts[k + 1], ra = Math.max(s.r[k], thin), rb = Math.max(s.r[k + 1], thin)
    const bx = b.x - a.x, by = b.y - a.y, l2 = bx * bx + by * by
    const rr = ra - rb, a2 = l2 - rr * rr
    // one disc swallows the other: the pair is just the bigger disc
    const ball = a2 <= 1e-6
    const il2 = 1 / Math.max(l2, 1e-9), rs = Math.sign(rr) * rr * rr, ia2 = Math.sqrt(a2)
    const e = Math.max(ra, rb) + margin
    const i0 = Math.max(L.i0, Math.floor((Math.min(a.x, b.x) - e - g.x0) / c)), i1 = Math.min(L.i0 + L.w - 1, Math.ceil((Math.max(a.x, b.x) + e - g.x0) / c))
    const j0 = Math.max(L.j0, Math.floor((Math.min(a.y, b.y) - e - g.y0) / c)), j1 = Math.min(L.j0 + L.h - 1, Math.ceil((Math.max(a.y, b.y) + e - g.y0) / c))
    for (let j = j0; j <= j1; j++) {
      const py = g.y0 + (j + 0.5) * c - a.y, row = (j - L.j0) * L.w - L.i0
      for (let i = i0; i <= i1; i++) {
        const px = g.x0 + (i + 0.5) * c - a.x
        let d: number, u: number
        if (ball) {
          const q = ra >= rb
          d = (q ? Math.sqrt(px * px + py * py) : Math.sqrt((px - bx) ** 2 + (py - by) ** 2)) - Math.max(ra, rb)
          u = q ? 0 : 1
        } else {
          const y = px * bx + py * by, z = y - l2
          const cr = px * by - py * bx
          const x2 = cr * cr * l2
          const kk = rs * x2
          // signs spelled out: Math.sign was a quarter of the time of a letter
          if ((z > 0 ? a2 : z < 0 ? -a2 : 0) * z * z * l2 > kk) (d = Math.sqrt(x2 + z * z * l2) * il2 - rb), (u = 1)
          else if ((y > 0 ? a2 : y < 0 ? -a2 : 0) * y * y * l2 < kk) (d = Math.sqrt(x2 + y * y * l2) * il2 - ra), (u = 0)
          else (d = (Math.sqrt(x2 * a2 * il2) + y * rr) * il2 - ra), (u = clamp((y - (Math.abs(cr) * rr) / ia2) * il2, 0, 1))
        }
        const q = row + i
        if (d < L.d[q]) (L.d[q] = d), (L.r[q] = ra + (rb - ra) * u)
      }
    }
  }
  return L
}

/** Stamp a filled polygon (a web) with a constant blend radius. */
export const stampPoly = (g: Grid, L: Layer, poly: Pt[], r: number) => {
  for (let j = 0; j < L.h; j++) {
    const y = g.y0 + (j + L.j0 + 0.5) * g.c
    for (let i = 0; i < L.w; i++) {
      const x = g.x0 + (i + L.i0 + 0.5) * g.c
      let d2 = Infinity, inside = false
      for (let k = 0, m = poly.length - 1; k < poly.length; m = k++) {
        const a = poly[k], b = poly[m], ex = b.x - a.x, ey = b.y - a.y, wx = x - a.x, wy = y - a.y
        const t = clamp((wx * ex + wy * ey) / Math.max(1e-9, ex * ex + ey * ey), 0, 1)
        d2 = Math.min(d2, (wx - ex * t) ** 2 + (wy - ey * t) ** 2)
        if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) inside = !inside
      }
      const q = j * L.w + i
      L.d[q] = (inside ? -1 : 1) * Math.sqrt(d2)
      L.r[q] = r
    }
  }
  return L
}

/**
 * Smooth the radius field in place (two box passes each way, over the cells within `reach` of the edge). The nearest point jumps
 * across a stroke's own medial axis, and a jump in radius is a jump in blend width: a step in the outline.
 */
export const softenRadius = (L: Layer, n: number, reach: number) => {
  if (n < 1) return L
  const line = (start: number, stride: number, len: number, buf: Float32Array) => {
    let sum = 0, count = 0
    const on = (i: number) => i >= 0 && i < len && L.d[start + i * stride] < reach
    for (let i = 0; i < len; i++) buf[i] = L.r[start + i * stride]
    for (let i = 0; i < Math.min(n, len); i++) if (on(i)) (sum += buf[i]), count++
    for (let i = 0; i < len; i++) {
      if (on(i + n)) (sum += buf[i + n]), count++
      if (on(i - n - 1)) (sum -= buf[i - n - 1]), count--
      if (on(i)) L.r[start + i * stride] = sum / count
    }
  }
  const buf = new Float32Array(Math.max(L.w, L.h))
  for (let pass = 0; pass < 2; pass++) {
    for (let j = 0; j < L.h; j++) line(j * L.w, 1, L.w, buf)
    for (let i = 0; i < L.w; i++) line(i, L.w, L.h, buf)
  }
  return L
}

/** Join b into a (a must cover b's cells): smooth-min with a blend width from the two local radii. */
export const join = (a: Layer, b: Layer, width: (ra: number, rb: number) => number) => {
  for (let j = 0; j < b.h; j++) {
    const qa0 = (j + b.j0 - a.j0) * a.w + (b.i0 - a.i0)
    for (let i = 0; i < b.w; i++) {
      const qb = j * b.w + i, qa = qa0 + i
      const db = b.d[qb]
      if (db >= BIG) continue
      const da = a.d[qa]
      if (da >= BIG) {
        a.d[qa] = db
        a.r[qa] = b.r[qb]
        continue
      }
      // the radius blends over the same width as the distance: a hard switch would notch the next join
      const ra = a.r[qa], rb = b.r[qb], k = width(ra, rb)
      a.d[qa] = smin(da, db, k)
      a.r[qa] = ra + (rb - ra) * (k > 0 ? clamp(0.5 + (da - db) / (2 * k), 0, 1) : +(db < da))
    }
  }
  return a
}

/** Carve b out of a (sharp). */
export const carve = (a: Layer, b: Layer) => {
  for (let j = 0; j < b.h; j++)
    for (let i = 0; i < b.w; i++) {
      const db = b.d[j * b.w + i]
      if (db >= BIG) continue
      const qa = (j + b.j0 - a.j0) * a.w + (i + b.i0 - a.i0)
      a.d[qa] = Math.max(a.d[qa], -db)
    }
  return a
}

const chaikin = (p: Pt[]) => {
  const out: Pt[] = []
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length]
    out.push({ x: 0.75 * a.x + 0.25 * b.x, y: 0.75 * a.y + 0.25 * b.y }, { x: 0.25 * a.x + 0.75 * b.x, y: 0.25 * a.y + 0.75 * b.y })
  }
  return out
}

/** Holes smaller than this (units²) are slits, not eyes. Ink specks under 8 cells are a needle broken by sampling. */
const SLIT = 1500, CRUMB_CELLS = 8

/** Zero contours of a layer in world units (outer loops and holes wind opposite ways), smoothed and simplified. */
export const trace = (g: Grid, L: Layer, tol = 0.1, slit = SLIT): Pt[][] => {
  const v = new Float32Array(L.d.length)
  for (let q = 0; q < v.length; q++) v[q] = -L.d[q]
  const ox = g.x0 + L.i0 * g.c, oy = g.y0 + L.j0 * g.c
  const loops = contours(v, L.w, L.h, g.c, 0)
  const outer = Math.sign(loops.reduce((m, p) => (Math.abs(polyArea(p)) > Math.abs(m) ? polyArea(p) : m), 0))
  return loops
    .filter((p) => (Math.sign(polyArea(p)) === outer ? Math.abs(polyArea(p)) > CRUMB_CELLS * g.c * g.c : Math.abs(polyArea(p)) > slit))
    .map((p) => simplify(chaikin(p), tol * g.c).map((q) => ({ x: q.x + ox, y: q.y + oy })))
    .filter((p) => p.length >= 3)
}
