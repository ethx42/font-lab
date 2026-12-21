/** Screen-space geometry (y down), independent of the font engine. */
export type Pt = { x: number; y: number }
export type Seg = { kind: 'L'; p1: Pt } | { kind: 'C'; c1: Pt; c2: Pt; p1: Pt }
/** Closed outline: start point + segments (cubic outlines keep exact curves through affine transforms). */
export type Outline = { start: Pt; segs: Seg[] }

export const P = (x: number, y: number): Pt => ({ x, y })
export const add = (a: Pt, b: Pt): Pt => ({ x: a.x + b.x, y: a.y + b.y })
export const sub = (a: Pt, b: Pt): Pt => ({ x: a.x - b.x, y: a.y - b.y })
export const scale = (a: Pt, s: number): Pt => ({ x: a.x * s, y: a.y * s })
export const dot = (a: Pt, b: Pt) => a.x * b.x + a.y * b.y
export const cross = (a: Pt, b: Pt) => a.x * b.y - a.y * b.x
export const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y)
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const mix = (a: Pt, b: Pt, t: number): Pt => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) })
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
export const norm = (a: Pt): Pt => {
  const l = Math.hypot(a.x, a.y)
  return l < 1e-12 ? { x: 1, y: 0 } : { x: a.x / l, y: a.y / l }
}
/** Rotate +90° in y-down screen space (points to the right of travel when x is right). */
export const perp = (d: Pt): Pt => ({ x: -d.y, y: d.x })
export const rot = (d: Pt, a: number): Pt => {
  const c = Math.cos(a), s = Math.sin(a)
  return { x: d.x * c - d.y * s, y: d.x * s + d.y * c }
}
export const angleOf = (d: Pt) => Math.atan2(d.y, d.x)
export const dir = (a: number): Pt => ({ x: Math.cos(a), y: Math.sin(a) })
export const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp((x - e0) / (e1 - e0 || 1e-9), 0, 1)
  return t * t * (3 - 2 * t)
}
export const TAU = Math.PI * 2

/** Affine transform [a b c d e f]: x' = a x + c y + e, y' = b x + d y + f (SVG matrix order). */
export type Mat = [number, number, number, number, number, number]
export const IDENTITY: Mat = [1, 0, 0, 1, 0, 0]
export const apply = (m: Mat, p: Pt): Pt => ({ x: m[0] * p.x + m[2] * p.y + m[4], y: m[1] * p.x + m[3] * p.y + m[5] })
export const applyDir = (m: Mat, d: Pt): Pt => norm({ x: m[0] * d.x + m[2] * d.y, y: m[1] * d.x + m[3] * d.y })
export const compose = (m: Mat, n: Mat): Mat => [
  m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5],
]
export const trs = (tx: number, ty: number, angle: number, s: number): Mat => {
  const c = Math.cos(angle) * s, si = Math.sin(angle) * s
  return [c, si, -si, c, tx, ty]
}
export const matScale = (m: Mat) => Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2]))
export const mapOutline = (m: Mat, o: Outline): Outline => ({
  start: apply(m, o.start),
  segs: o.segs.map((s) => (s.kind === 'L' ? { kind: 'L', p1: apply(m, s.p1) } : { kind: 'C', c1: apply(m, s.c1), c2: apply(m, s.c2), p1: apply(m, s.p1) })),
})

/** Natural cubic spline through `pts` (chord-length parameter), sampled to about `step` units: C2, hence G2. */
export const spline = (pts: Pt[], step: number): Pt[] => {
  const n = pts.length
  if (n < 2) return pts.slice()
  if (n === 2) return resample(pts, step)
  const t = [0]
  for (let i = 1; i < n; i++) t.push(t[i - 1] + Math.max(1e-6, dist(pts[i - 1], pts[i])))
  const solve = (v: number[]) => {
    // second derivatives M with natural ends (tridiagonal, Thomas algorithm)
    const h = t.slice(1).map((ti, i) => ti - t[i])
    const a = new Array(n).fill(0), b = new Array(n).fill(1), c = new Array(n).fill(0), d = new Array(n).fill(0)
    for (let i = 1; i < n - 1; i++) {
      a[i] = h[i - 1]
      b[i] = 2 * (h[i - 1] + h[i])
      c[i] = h[i]
      d[i] = 6 * ((v[i + 1] - v[i]) / h[i] - (v[i] - v[i - 1]) / h[i - 1])
    }
    for (let i = 1; i < n; i++) {
      const w = a[i] / b[i - 1]
      b[i] -= w * c[i - 1]
      d[i] -= w * d[i - 1]
    }
    const M = new Array(n).fill(0)
    M[n - 1] = d[n - 1] / b[n - 1]
    for (let i = n - 2; i >= 0; i--) M[i] = (d[i] - c[i] * M[i + 1]) / b[i]
    return (i: number, u: number) => {
      const hi = h[i], A = (t[i + 1] - u) / hi, B = (u - t[i]) / hi
      return A * v[i] + B * v[i + 1] + ((A ** 3 - A) * M[i] + (B ** 3 - B) * M[i + 1]) * (hi * hi) / 6
    }
  }
  const fx = solve(pts.map((p) => p.x)), fy = solve(pts.map((p) => p.y))
  const out: Pt[] = []
  for (let i = 0; i < n - 1; i++) {
    const k = Math.max(1, Math.ceil((t[i + 1] - t[i]) / step))
    for (let j = 0; j < k; j++) {
      const u = t[i] + ((t[i + 1] - t[i]) * j) / k
      out.push({ x: fx(i, u), y: fy(i, u) })
    }
  }
  out.push(pts[n - 1])
  return out
}

export const polyLength = (pts: Pt[]) => pts.reduce((s, p, i) => (i ? s + dist(pts[i - 1], p) : 0), 0)

/** Cumulative arc length per vertex. */
export const arcLengths = (pts: Pt[]) => {
  const out = [0]
  for (let i = 1; i < pts.length; i++) out.push(out[i - 1] + dist(pts[i - 1], pts[i]))
  return out
}

/** Even spacing of about `step` along the polyline (keeps both ends). */
export const resample = (pts: Pt[], step: number): Pt[] => {
  if (pts.length < 2) return pts.slice()
  const L = arcLengths(pts)
  const total = L[L.length - 1]
  const n = Math.max(2, Math.ceil(total / Math.max(step, 1e-6)) + 1)
  const out: Pt[] = []
  let j = 0
  for (let i = 0; i < n; i++) {
    const s = (total * i) / (n - 1)
    while (j < L.length - 2 && L[j + 1] < s) j++
    const seg = L[j + 1] - L[j]
    out.push(mix(pts[j], pts[j + 1], seg > 1e-9 ? (s - L[j]) / seg : 0))
  }
  return out
}

/** Point and unit tangent at arc-length fraction u ∈ [0, 1]. */
export const pointAt = (pts: Pt[], L: number[], u: number) => {
  const s = clamp(u, 0, 1) * L[L.length - 1]
  let j = 0
  while (j < L.length - 2 && L[j + 1] < s) j++
  const seg = L[j + 1] - L[j]
  const t = seg > 1e-9 ? (s - L[j]) / seg : 0
  return { p: mix(pts[j], pts[j + 1], t), d: norm(sub(pts[Math.min(j + 1, pts.length - 1)], pts[j])), i: j }
}

/** Tangents by central differences (unit vectors). */
export const tangents = (pts: Pt[]) =>
  pts.map((_, i) => norm(sub(pts[Math.min(pts.length - 1, i + 1)], pts[Math.max(0, i - 1)])))

/** Ramer–Douglas–Peucker on a closed or open polyline. */
export const simplify = (pts: Pt[], tol: number): Pt[] => {
  if (pts.length < 4 || tol <= 0) return pts
  const keep = new Uint8Array(pts.length)
  keep[0] = keep[pts.length - 1] = 1
  const stack: [number, number][] = [[0, pts.length - 1]]
  while (stack.length) {
    const [a, b] = stack.pop()!
    const A = pts[a], B = pts[b]
    const d = sub(B, A)
    const L = Math.hypot(d.x, d.y)
    let best = -1, bi = -1
    for (let i = a + 1; i < b; i++) {
      const v = sub(pts[i], A)
      const e = L < 1e-9 ? Math.hypot(v.x, v.y) : Math.abs(cross(d, v)) / L
      if (e > best) (best = e), (bi = i)
    }
    if (best > tol && bi > 0) {
      keep[bi] = 1
      stack.push([a, bi], [bi, b])
    }
  }
  return pts.filter((_, i) => keep[i])
}

export const polyArea = (poly: Pt[]) => {
  let a = 0
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length]
    a += p.x * q.y - q.x * p.y
  }
  return a / 2
}

export type Box = { x0: number; y0: number; x1: number; y1: number }
export const emptyBox = (): Box => ({ x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity })
export const growBox = (b: Box, p: Pt, pad = 0) => {
  b.x0 = Math.min(b.x0, p.x - pad)
  b.y0 = Math.min(b.y0, p.y - pad)
  b.x1 = Math.max(b.x1, p.x + pad)
  b.y1 = Math.max(b.y1, p.y + pad)
  return b
}
export const boxValid = (b: Box) => Number.isFinite(b.x0) && b.x1 >= b.x0

/** Flatten an outline (for bounds and hit tests). */
export const flattenOutline = (o: Outline, steps = 10): Pt[] => {
  const out: Pt[] = [o.start]
  let cur = o.start
  for (const s of o.segs) {
    if (s.kind === 'L') out.push(s.p1)
    else
      for (let i = 1; i <= steps; i++) {
        const t = i / steps, m = 1 - t
        out.push({
          x: m * m * m * cur.x + 3 * m * m * t * s.c1.x + 3 * m * t * t * s.c2.x + t * t * t * s.p1.x,
          y: m * m * m * cur.y + 3 * m * m * t * s.c1.y + 3 * m * t * t * s.c2.y + t * t * t * s.p1.y,
        })
      }
    cur = s.p1
  }
  return out
}

export const pointInPoly = (p: Pt, poly: Pt[]) => {
  let inside = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j]
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside
  }
  return inside
}

/** Distance from p to a polyline, with the nearest vertex index. */
export const nearestOn = (pts: Pt[], p: Pt) => {
  let best = Infinity, bi = 0
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], d = sub(pts[i + 1], a)
    const L2 = dot(d, d)
    const t = L2 < 1e-12 ? 0 : clamp(dot(sub(p, a), d) / L2, 0, 1)
    const e = dist(p, add(a, scale(d, t)))
    if (e < best) (best = e), (bi = t < 0.5 ? i : i + 1)
  }
  return { d: best, i: bi }
}
