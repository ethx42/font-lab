export type Pt = { x: number; y: number }

export type Seg =
  | { kind: 'L'; p0: Pt; p1: Pt }
  | { kind: 'C'; p0: Pt; c1: Pt; c2: Pt; p1: Pt }

/** Closed contour: consecutive segments, last p1 === first p0. */
export type Contour = Seg[]

export const pt = (x: number, y: number): Pt => ({ x, y })
export const add = (a: Pt, b: Pt): Pt => ({ x: a.x + b.x, y: a.y + b.y })
export const sub = (a: Pt, b: Pt): Pt => ({ x: a.x - b.x, y: a.y - b.y })
export const mul = (a: Pt, s: number): Pt => ({ x: a.x * s, y: a.y * s })
export const dot = (a: Pt, b: Pt) => a.x * b.x + a.y * b.y
/** 0 to 1 with no corners. */
export const smooth = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t) }
export const cross = (a: Pt, b: Pt) => a.x * b.y - a.y * b.x
export const len = (a: Pt) => Math.hypot(a.x, a.y)
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const lerpPt = (a: Pt, b: Pt, t: number): Pt => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) })
export const norm = (a: Pt): Pt => {
  const l = len(a)
  return l < 1e-9 ? { x: 0, y: 0 } : { x: a.x / l, y: a.y / l }
}
/** Left normal of a direction (rotate +90°). */
export const leftNormal = (d: Pt): Pt => ({ x: -d.y, y: d.x })
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
export const deg = (r: number) => (r * 180) / Math.PI
export const rad = (d: number) => (d * Math.PI) / 180
export const near = (a: Pt, b: Pt, eps = 1e-6) => Math.abs(a.x - b.x) < eps && Math.abs(a.y - b.y) < eps

/** Intersection of line (a, a+da) and (b, b+db); null when parallel. */
export const intersect = (a: Pt, da: Pt, b: Pt, db: Pt): Pt | null => {
  const den = cross(da, db)
  if (Math.abs(den) < 1e-9) return null
  const t = cross(sub(b, a), db) / den
  return add(a, mul(da, t))
}

export const cubicAt = (p0: Pt, c1: Pt, c2: Pt, p1: Pt, t: number): Pt => {
  const mt = 1 - t
  const a = mt * mt * mt, b = 3 * mt * mt * t, c = 3 * mt * t * t, d = t * t * t
  return { x: a * p0.x + b * c1.x + c * c2.x + d * p1.x, y: a * p0.y + b * c1.y + c * c2.y + d * p1.y }
}

export const segAt = (s: Seg, t: number): Pt => (s.kind === 'L' ? lerpPt(s.p0, s.p1, t) : cubicAt(s.p0, s.c1, s.c2, s.p1, t))

/** Flatten a contour into a polygon (for area, bounds, spacing and kerning). */
export const flatten = (c: Contour, steps = 12): Pt[] =>
  c.flatMap((s) => (s.kind === 'L' ? [s.p0] : Array.from({ length: steps }, (_, i) => segAt(s, i / steps))))

export const polyArea = (poly: Pt[]) => {
  let a = 0
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length]
    a += p.x * q.y - q.x * p.y
  }
  return a / 2
}

/** Positive = counter-clockwise (y-up). */
export const contourArea = (c: Contour) => polyArea(flatten(c))

export const reverseContour = (c: Contour): Contour =>
  c
    .slice()
    .reverse()
    .map((s) => (s.kind === 'L' ? { kind: 'L', p0: s.p1, p1: s.p0 } : { kind: 'C', p0: s.p1, c1: s.c2, c2: s.c1, p1: s.p0 }))

export const mapContour = (c: Contour, f: (p: Pt) => Pt): Contour =>
  c.map((s) => (s.kind === 'L' ? { kind: 'L', p0: f(s.p0), p1: f(s.p1) } : { kind: 'C', p0: f(s.p0), c1: f(s.c1), c2: f(s.c2), p1: f(s.p1) }))

export type Box = { xMin: number; yMin: number; xMax: number; yMax: number }

export const bounds = (contours: Contour[]): Box | null => {
  const pts = contours.flatMap((c) => flatten(c, 16))
  if (!pts.length) return null
  return pts.reduce<Box>(
    (b, p) => ({ xMin: Math.min(b.xMin, p.x), yMin: Math.min(b.yMin, p.y), xMax: Math.max(b.xMax, p.x), yMax: Math.max(b.yMax, p.y) }),
    { xMin: Infinity, yMin: Infinity, xMax: -Infinity, yMax: -Infinity },
  )
}

const r = (v: number) => Math.round(v * 100) / 100

export const contourToSvgPath = (c: Contour): string => {
  if (!c.length) return ''
  const head = `M${r(c[0].p0.x)} ${r(c[0].p0.y)}`
  const body = c
    .map((s) => (s.kind === 'L' ? `L${r(s.p1.x)} ${r(s.p1.y)}` : `C${r(s.c1.x)} ${r(s.c1.y)} ${r(s.c2.x)} ${r(s.c2.y)} ${r(s.p1.x)} ${r(s.p1.y)}`))
    .join('')
  return `${head}${body}Z`
}

export const contoursToSvgPath = (cs: Contour[]) => cs.map(contourToSvgPath).join('')

/** Horizontal skew (for slant/italic), pivot at baseline. */
export const skewX = (angleDeg: number) => {
  const t = Math.tan(rad(angleDeg))
  return (p: Pt): Pt => ({ x: p.x + p.y * t, y: p.y })
}
