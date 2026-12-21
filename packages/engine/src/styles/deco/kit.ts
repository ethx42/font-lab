import { type Contour, type Pt, type Seg, pt, add, sub, mul, norm, len, dot, cross, lerp, rad, intersect, leftNormal, contourArea, reverseContour, mapContour } from '../../geometry'
import type { Ctx } from '../../params'

// ---- curves: infinite lines and circles, used for exact intersections ----

export type Curve = { k: 'L'; p: Pt; d: Pt } | { k: 'C'; c: Pt; r: number }

export const ln = (p: Pt, deg: number): Curve => ({ k: 'L', p, d: pt(Math.cos(rad(deg)), Math.sin(rad(deg))) })
export const hl = (y: number) => ln(pt(0, y), 0)
export const vl = (x: number) => ln(pt(x, 0), 90)
export const circ = (c: Pt, r: number): Curve => ({ k: 'C', c, r })
/** Polar point around c (degrees). */
export const pol = (c: Pt, r: number, deg: number) => pt(c.x + r * Math.cos(rad(deg)), c.y + r * Math.sin(rad(deg)))

/** Offset a curve: lines move along their left normal, circles grow. */
export const off = (cv: Curve, d: number): Curve => (cv.k === 'L' ? { k: 'L', p: add(cv.p, mul(leftNormal(cv.d), d)), d: cv.d } : { k: 'C', c: cv.c, r: cv.r + d })

const crossings = (a: Curve, b: Curve): Pt[] => {
  if (a.k === 'L' && b.k === 'L') {
    const m = intersect(a.p, a.d, b.p, b.d)
    return m ? [m] : []
  }
  if (a.k === 'C' && b.k === 'L') return crossings(b, a)
  if (a.k === 'L' && b.k === 'C') {
    const f = sub(a.p, b.c), B = dot(f, a.d), s = Math.sqrt(Math.max(0, B * B - (dot(f, f) - b.r * b.r)))
    return [add(a.p, mul(a.d, -B - s)), add(a.p, mul(a.d, -B + s))]
  }
  if (a.k === 'C' && b.k === 'C') {
    const d = len(sub(b.c, a.c)), u = norm(sub(b.c, a.c)), n = leftNormal(u)
    const x = (d * d + a.r * a.r - b.r * b.r) / (2 * d), h = Math.sqrt(Math.max(0, a.r * a.r - x * x))
    const m = add(a.c, mul(u, x))
    return [add(m, mul(n, h)), add(m, mul(n, -h))]
  }
  return []
}

/** Intersection of two curves; with two candidates, the one nearest `hint`. */
export const X = (a: Curve, b: Curve, hint: Pt = pt(0, 0)): Pt =>
  crossings(a, b).reduce((best, q) => (len(sub(q, hint)) < len(sub(best, hint)) ? q : best))

// ---- path builder: lines, circular arcs (fixed segment count), optional corner fillets ----

type Edge = { k: 'L' } | { k: 'A'; c: Pt; ccw: boolean; n?: number }
type Node = { p: Pt; r: number; e: Edge }

const arcSegs = (s: Pt, t: Pt, c: Pt, ccw: boolean, n?: number): Seg[] => {
  const a0 = Math.atan2(s.y - c.y, s.x - c.x)
  let span = Math.atan2(t.y - c.y, t.x - c.x) - a0
  if (ccw) while (span <= 1e-9) span += 2 * Math.PI
  else while (span >= -1e-9) span -= 2 * Math.PI
  const k = n ?? Math.max(1, Math.round(Math.abs(span) / (Math.PI / 2)))
  const r0 = len(sub(s, c)), r1 = len(sub(t, c))
  const at = (i: number) => {
    const a = a0 + (span * i) / k, r = lerp(r0, r1, i / k)
    return { p: i === 0 ? s : i === k ? t : pt(c.x + r * Math.cos(a), c.y + r * Math.sin(a)), a, r }
  }
  const h = (4 / 3) * Math.tan(span / k / 4)
  return Array.from({ length: k }, (_, i) => {
    const A = at(i), B = at(i + 1)
    return {
      kind: 'C' as const,
      p0: A.p,
      c1: pt(A.p.x - h * A.r * Math.sin(A.a), A.p.y + h * A.r * Math.cos(A.a)),
      c2: pt(B.p.x + h * B.r * Math.sin(B.a), B.p.y - h * B.r * Math.cos(B.a)),
      p1: B.p,
    }
  })
}

const fillet = (P: Pt, V: Pt, N: Pt, r: number) => {
  const u1 = norm(sub(P, V)), u2 = norm(sub(N, V))
  const th = Math.acos(Math.max(-1, Math.min(1, dot(u1, u2))))
  const t = Math.min(r / Math.tan(th / 2), 0.45 * len(sub(P, V)), 0.45 * len(sub(N, V)))
  const a = add(V, mul(u1, t)), b = add(V, mul(u2, t))
  const k = (4 / 3) * Math.tan((Math.PI - th) / 4) * t * Math.tan(th / 2)
  return { a, b, seg: { kind: 'C' as const, p0: a, c1: sub(a, mul(u1, k)), c2: sub(b, mul(u2, k)), p1: b } }
}

const emit = (nodes: Node[]): Contour => {
  const n = nodes.length
  const corner = nodes.map((nd, i) => {
    const prev = nodes[(i - 1 + n) % n]
    if (nd.r <= 0 || prev.e.k !== 'L' || nd.e.k !== 'L') return { a: nd.p, b: nd.p, seg: null }
    return fillet(prev.p, nd.p, nodes[(i + 1) % n].p, nd.r)
  })
  return nodes.flatMap((nd, i): Seg[] => {
    const s = corner[i].b, t = corner[(i + 1) % n].a
    const edge: Seg[] = nd.e.k === 'L' ? [{ kind: 'L', p0: s, p1: t }] : arcSegs(s, t, nd.e.c, nd.e.ccw, nd.e.n)
    return corner[i].seg ? [corner[i].seg!, ...edge] : edge
  })
}

/** TrueType winding: outer contours clockwise, counters counter-clockwise. */
export const orient = (ct: Contour, hole = false): Contour => ((hole ? contourArea(ct) < 0 : contourArea(ct) > 0) ? reverseContour(ct) : ct)

export type Path = {
  /** straight edge to p (r = fillet radius at p, soft style only) */
  L: (p: Pt, r?: number) => Path
  /** arc around c to p */
  A: (c: Pt, p: Pt, ccw: boolean, n?: number) => Path
  /** edge along a curve to p: line, or the short arc of a circle */
  on: (cv: Curve, p: Pt) => Path
  /** close with a straight edge / with an arc / along a curve */
  Z: (hole?: boolean) => Contour
  AZ: (c: Pt, ccw: boolean, n?: number, hole?: boolean) => Contour
  onZ: (cv: Curve, hole?: boolean) => Contour
}

export const P = (p0: Pt, r0 = 0): Path => {
  const nodes: Node[] = [{ p: p0, r: r0, e: { k: 'L' } }]
  const last = () => nodes[nodes.length - 1]
  const shortArc = (cv: Curve & { k: 'C' }, a: Pt, b: Pt): Edge => ({ k: 'A', c: cv.c, ccw: cross(sub(a, cv.c), sub(b, cv.c)) > 0, n: 1 })
  const api: Path = {
    L: (p, r = 0) => (nodes.push({ p, r, e: { k: 'L' } }), api),
    A: (c, p, ccw, n) => ((last().e = { k: 'A', c, ccw, n }), nodes.push({ p, r: 0, e: { k: 'L' } }), api),
    on: (cv, p) => {
      if (cv.k === 'C') last().e = shortArc(cv, last().p, p)
      nodes.push({ p, r: 0, e: { k: 'L' } })
      return api
    },
    Z: (hole = false) => orient(emit(nodes), hole),
    AZ: (c, ccw, n, hole = false) => ((last().e = { k: 'A', c, ccw, n }), orient(emit(nodes), hole)),
    onZ: (cv, hole = false) => {
      if (cv.k === 'C') last().e = shortArc(cv, last().p, nodes[0].p)
      return orient(emit(nodes), hole)
    },
  }
  return api
}

/** Closed polygon; r = fillet radius applied to every vertex (or per vertex). */
export const poly = (pts: Pt[], r: number | number[] = 0, hole = false): Contour => {
  const rs = (i: number) => (Array.isArray(r) ? r[i] ?? 0 : r)
  const p = P(pts[0], rs(0))
  pts.slice(1).forEach((q, i) => p.L(q, rs(i + 1)))
  return p.Z(hole)
}
export const rect = (x0: number, y0: number, x1: number, y1: number, r: number | number[] = 0) => poly([pt(x0, y0), pt(x0, y1), pt(x1, y1), pt(x1, y0)], r)

/** Full circle as 4 cubics (clockwise unless hole). */
export const disc = (c: Pt, r: number, hole = false): Contour => P(pol(c, r, 0)).A(c, pol(c, r, 180), true, 2).AZ(c, true, 2, hole)

export const shift = (cts: Contour[], dx: number, dy = 0) => cts.map((ct) => mapContour(ct, (q) => pt(q.x + dx, q.y + dy)))
export const flipX = (cts: Contour[], ax: number) => cts.map((ct) => orient(mapContour(ct, (q) => pt(2 * ax - q.x, q.y))))
export const flipY = (cts: Contour[], ay: number) => cts.map((ct) => orient(mapContour(ct, (q) => pt(q.x, 2 * ay - q.y))))
export const rot = (cts: Contour[], c: Pt, deg: number) => {
  const cs = Math.cos(rad(deg)), sn = Math.sin(rad(deg))
  return cts.map((ct) => orient(mapContour(ct, (q) => pt(c.x + (q.x - c.x) * cs - (q.y - c.y) * sn, c.y + (q.x - c.x) * sn + (q.y - c.y) * cs))))
}

// ---- the deco drawing context ----

export type Dk = ReturnType<typeof dk>

export const dk = (c: Ctx) => {
  const p = c.p
  const H = p.capHeight
  const S = p.weight * 1.05
  const soft = p.terminal === 'round'
  const g = Math.max(0, p.cutWidth + p.stencil)
  const os = c.osC
  const Rc = H * 1.25
  /** cut centerline through q at angle deg: a straight band (Prisma) or an orbit arc tangent to it (Órbita); bow = which side the arc bulges to */
  const cut = (q: Pt, deg: number, bow: 1 | -1 = 1): Curve => (soft ? circ(add(q, mul(leftNormal(pt(Math.cos(rad(deg)), Math.sin(rad(deg)))), -bow * Rc)), Rc) : ln(q, deg))
  return {
    c,
    p,
    H,
    S,
    /** horizontal strokes */
    T: S * (1 - p.contrast),
    /** diagonal strokes (perpendicular thickness) */
    D: S * 0.92,
    /** round walls */
    Sr: S * p.roundComp,
    g,
    os,
    R: H / 2 + os,
    soft,
    /** corner fillet radius (Órbita) */
    rr: soft ? lerp(S * 0.12, S * 0.5, p.squareness) : 0,
    w: (n: number) => n * p.width,
    sb: (S * 0.3 + 34) * p.spacing,
    cut,
    /** the two faces of a cut band (+1 = left of a line / outside of an orbit) */
    face: (cv: Curve, s: 1 | -1) => off(cv, (s * g) / 2),
  }
}
