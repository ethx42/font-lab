/**
 * Menguante's grammar, measured on the reference: one circle, half an x-height in radius (`r`), cuts everything.
 * Letters are overlapping solids (the release merges them), so every weight keeps the same points.
 */
import { type Contour, type Ctx, type Pt, type Seg, clamp, contourArea, cubicAt, lerp, mapContour, pt, reverseContour } from '@lab/engine'

export type Kit = {
  /** the circle: half an x-height */
  r: number
  xh: number
  /** capitals and ascenders: two x-heights */
  H: number
  /** stem, and that of the capitals */
  S: number
  T: number
  /** thickness left at the tip of a spike, so it prints */
  t: number
  /** how square the cuts are: rounder shoulders would outweigh a thin stem */
  k: number
  /** radius of the blob of a bowl */
  ra: number
  /** how much wider the bowls get past the weight of the reference: they are almost solid, so only width makes them bolder */
  wide: number
  /** 0 at the weight of the reference, 1 at the lightest */
  light: number
  /** white between two stems joined by a spur */
  G: number
}

export const ROUND = 0.5523
/** The weight of the reference: a third of the x-height. */
const HOME = 0.33

export const kitOf = (c: Ctx): Kit => {
  // under 20 units a stem is thinner than its cuts, and some corners would close
  const r = c.xh / 2, S = Math.min(Math.max(c.V, 20), r * 0.95), at = S / c.xh
  const light = clamp((HOME - at) / 0.22, 0, 1), dark = clamp((at - HOME) / 0.14, 0, 1)
  return {
    r, xh: c.xh, H: c.xh * 2, S, T: Math.min(S * 1.08, r * 0.98), t: 8,
    k: lerp(ROUND, 0.7, light),
    ra: r * (0.5 - 0.35 * light), wide: 1 + 0.2 * dark, light,
    G: r * 0.97,
  }
}

type Cubic = [Pt, Pt, Pt, Pt]
const C = ([p0, c1, c2, p1]: Cubic): Seg => ({ kind: 'C', p0, c1, c2, p1 })
const back = ([a, b, c, d]: Cubic): Cubic => [d, c, b, a]

/** Closes a run of curves and points with straight lines, always counter-clockwise. */
const shape = (...run: (Pt | Cubic)[]): Contour => {
  const ends = run.map((e) => (Array.isArray(e) ? [e[0], e[3]] : [e, e]))
  const out = run.flatMap((e, i): Seg[] => {
    const next = ends[(i + 1) % run.length][0], end = ends[i][1], join: Seg[] = Math.hypot(next.x - end.x, next.y - end.y) > 1e-6 ? [{ kind: 'L', p0: end, p1: next }] : []
    return Array.isArray(e) ? [C(e), ...join] : join
  })
  return contourArea(out) < 0 ? reverseContour(out) : out
}
/** A quarter turn from `a` to `b`, leaving `a` along x (or along y). */
const quarter = (a: Pt, b: Pt, along: 'x' | 'y', k = ROUND): Cubic =>
  along === 'x' ? [a, pt(lerp(a.x, b.x, k), a.y), pt(b.x, lerp(b.y, a.y, k)), b] : [a, pt(a.x, lerp(a.y, b.y, k)), pt(lerp(b.x, a.x, k), b.y), b]

/** First part of a curve, up to where it reaches `x` (x grows along it). */
const until = (q: Cubic, x: number): Cubic => {
  let lo = 0, hi = 1
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (cubicAt(...q, m).x < x) lo = m; else hi = m }
  const mix = (a: Pt, b: Pt) => pt(lerp(a.x, b.x, lo), lerp(a.y, b.y, lo)), [a, b, c, d] = q
  const ab = mix(a, b), bc = mix(b, c), cd = mix(c, d), abc = mix(ab, bc), bcd = mix(bc, cd)
  return [a, ab, abc, mix(abc, bcd)]
}

const place = (c: Contour, f: (p: Pt) => Pt) => { const m = mapContour(c, f); return contourArea(m) < 0 ? reverseContour(m) : m }
export const flipX = (c: Contour, x: number) => place(c, (p) => pt(2 * x - p.x, p.y))
/** Widens a shape about a vertical axis. */
export const widen = (c: Contour, x: number, s: number) => place(c, (p) => pt(x + (p.x - x) * s, p.y))
export const flipY = (c: Contour, y: number) => place(c, (p) => pt(p.x, 2 * y - p.y))
export const turn = (c: Contour, x: number, y: number) => place(c, (p) => pt(2 * x - p.x, 2 * y - p.y))
/** A quarter turn clockwise about a point. */
export const quarterTurn = (c: Contour, x: number, y: number) => place(c, (p) => pt(x + (p.y - y), y - (p.x - x)))

/** How a stem ends: straight, hollowed by the circle, or cut by it into a spike on its left or its right. */
export type End = 'flat' | 'cup' | 'left' | 'right'

/** How far across the cut of a spike would go: a thin stem takes a narrower one, so its point still tapers. */
const reach = (kit: Kit, w: number) => Math.max(Math.min(kit.r, w * 1.02), lerp(kit.r, Math.min(kit.r, w * 1.4), kit.light))

/** The top end of a stem of width `w` whose short side stands at 0, from left to right. */
const topEnd = (kit: Kit, w: number, end: End): (Pt | Cubic)[] => {
  const { r, t, k } = kit
  if (end === 'flat') return [pt(0, 0), pt(w, 0)]
  if (end === 'cup') {
    const a = Math.asin(Math.min(1, w / 2 / r)), h = (4 / 3) * Math.tan(a / 2) * r
    return [[pt(0, 0), pt(h * Math.cos(a), -h * Math.sin(a)), pt(w - h * Math.cos(a), -h * Math.sin(a)), pt(w, 0)]]
  }
  const cut = until(quarter(pt(t, r), pt(reach(kit, w), t), 'y', k), w), low = cut[3].y
  const spike = cut.map((p) => pt(p.x, p.y - low)) as Cubic
  const tip = pt(0, r - low)
  return end === 'left' ? [tip, spike] : [back(spike.map((p) => pt(w - p.x, p.y)) as Cubic), pt(w, r - low)]
}
/** A stem from `y0` to `y1`, told by its short sides: spikes reach past them. */
export const stem = (kit: Kit, x: number, y0: number, y1: number, bottom: End = 'flat', top: End = 'flat', w = kit.S): Contour => {
  const move = (e: Pt | Cubic, f: (p: Pt) => Pt) => (Array.isArray(e) ? (e.map(f) as Cubic) : f(e))
  const up = topEnd(kit, w, top).map((e) => move(e, (p) => pt(x + p.x, y1 + p.y)))
  const down = topEnd(kit, w, bottom).map((e) => move(e, (p) => pt(x + p.x, y0 - p.y))).reverse().map((e) => (Array.isArray(e) ? back(e) : e))
  return shape(...up, ...down)
}
/** A horizontal bar; its right end is straight, hollowed, or a point along its top edge. */
export const bar = (kit: Kit, x0: number, x1: number, y: number, end: 'flat' | 'cup' | 'point' = 'flat', h = kit.S): Contour =>
  place(stem(kit, 0, x0, x1, 'flat', end === 'point' ? 'right' : end, h), (p) => pt(p.y, y + p.x))

/** The spandrel the circle leaves in a corner: its square corner at (x, y), its two tips `size` away towards sx and sy. */
export const corner = (kit: Kit, x: number, y: number, sx: 1 | -1, sy: 1 | -1, size = kit.r, tall = size, meets = false): Contour => {
  const { t, k } = kit, f = (p: Pt) => pt(x + sx * p.x, y + sy * p.y)
  const cut = quarter(pt(size, t), pt(t, tall), 'x', k).map(f) as Cubic
  return shape(f(pt(0, 0)), ...(meets ? [f(pt(size, 0)), f(pt(size + 6, t / 2)), f(pt(size + 6, t))] : [f(pt(size, 0))]), cut, f(pt(0, tall)))
}
/** How deep a part sinks into the one it grows from, so no seam shows between them. */
const ROOT = 6
/**
 * The same spandrel growing out of a stem whose side stands at `x`: its cut leaves that side along it, with no corner,
 * and its root hides inside the stem. `size` counts from the root. `meets`: its tip goes on into the part it reaches.
 */
export const spur = (kit: Kit, x: number, y: number, sx: 1 | -1, sy: 1 | -1, size = kit.r, meets = false, tall = size): Contour => {
  const { t, k } = kit, wide = size - ROOT, f = (px: number, py: number) => pt(x + sx * px, y + sy * py)
  const q = quarter(pt(wide, t), pt(0, tall), 'x', k).map((p) => f(p.x, p.y)) as Cubic
  return shape(f(0, 0), ...(meets ? [f(wide + ROOT, 0), f(wide + ROOT, t)] : [f(wide, 0)]), q, f(-ROOT, tall - ROOT * 2), f(-ROOT, ROOT * 4))
}
/** The point under the foot of a stem whose left side stands at `x`: it leaves the baseline along it and ends in the very tip of that stem's spike. */
export const beak = (kit: Kit, x: number, y: number, w: number, size = kit.r): Contour => {
  const { t, k } = kit, tall = rise(kit, w), f = (px: number, py: number) => pt(x + t - px, y - py)
  return shape(f(0, -t), f(size, -t), f(size, 0), quarter(pt(size, 0), pt(t, tall), 'x', k).map((p) => f(p.x, p.y)) as Cubic, f(0, tall))
}

/**
 * Half a yin-yang: round on the left, a blob at the foot, thinning into a tip at the top. Taller than its circle, its back runs straight.
 * `back`: thickness of that straight back (by default the circle decides, as in the reference).
 */
export const drop = (kit: Kit, cx: number, y0: number, y1: number, opts: { R?: number; ra?: number; back?: number } = {}): Contour => {
  const { r, t } = kit, R = opts.R ?? r, ra = opts.ra ?? kit.ra, neck = y0 + 2 * ra, tip = y1 - t
  const free = (tip - neck) / 2, wb = opts.back === undefined ? free : R - opts.back, ry = opts.back === undefined ? free : Math.min(free - 2, wb)
  // a straight stretch never quite closes: every weight keeps its points
  const h = (y1 - y0) / 2, Ry = Math.abs(h - R) < 1e-6 ? R : Math.min(R, h - 2)
  const left = cx - R
  return shape(
    quarter(pt(cx, y1), pt(left, y1 - Ry), 'x'),
    quarter(pt(left, y0 + Ry), pt(cx, y0), 'y'),
    quarter(pt(cx, y0), pt(cx + ra, y0 + ra), 'x'),
    quarter(pt(cx + ra, y0 + ra), pt(cx, neck), 'y'),
    quarter(pt(cx, neck), pt(cx - wb, neck + ry), 'x'),
    quarter(pt(cx - wb, tip - ry), pt(cx, tip), 'y'),
  )
}
/** A crescent: round on the left, thinning into a tip at the head and another at the foot. */
export const crescent = (kit: Kit, cx: number, y0: number, y1: number, R: number, thick: number, bend = Math.max(R - thick, R * 0.75)): Contour => {
  const { t } = kit, left = cx - R, wb = R - thick, ry = Math.min((y1 - y0) / 2 - t, bend)
  return shape(
    quarter(pt(cx, y1), pt(left, y1 - R), 'x'),
    quarter(pt(left, y0 + R), pt(cx, y0), 'y'),
    quarter(pt(cx, y0 + t), pt(cx - wb, y0 + t + ry), 'x'),
    quarter(pt(cx - wb, y1 - t - ry), pt(cx, y1 - t), 'y'),
  )
}
/** A stem whose head bends to the right into a tip at `cx`. */
export const shoulder = (kit: Kit, x: number, y0: number, y1: number, cx: number, w = kit.T): Contour => {
  const { t } = kit, R = cx - x, wb = R - w
  return shape(quarter(pt(cx, y1), pt(x, y1 - R), 'x'), pt(x, y0), pt(x + w, y0), quarter(pt(x + w, y1 - t - Math.max(wb, R * 0.8)), pt(cx, y1 - t), 'y'), pt(cx + ROOT, y1 - t))
}
/** A solid bowl: round on the left of `x`, square on its right up to `x1`. */
export const bowl = (x: number, y1: number, R: number, x1: number): Contour =>
  shape(quarter(pt(x, y1), pt(x - R, y1 - R), 'x'), quarter(pt(x - R, y1 - R), pt(x, y1 - 2 * R), 'y'), pt(x1, y1 - 2 * R), pt(x1, y1))
export const poly = (...ps: [number, number][]): Contour => shape(...ps.map(([x, y]) => pt(x, y)))
/** A claw: thin where it starts, `w` thick at its head, both sides cut by the circle. */
export const wedge = (kit: Kit, x: number, y: number, wide: number, tall: number, w: number): Contour => {
  const { t } = kit, top = y + tall, head = Math.min(w, wide * 0.8)
  return shape(quarter(pt(x, y), pt(x + wide, top), 'x', 0.3), quarter(pt(x + wide - head, top), pt(x, y + t), 'y', 0.3))
}
/** One wave about (x, y): thin at its tips, `v` heavy in its belly. */
export const wave = (x: number, y: number, half: number, rise: number, v: number): Contour => {
  const p = (a: number, b: number) => pt(x + a * half, y + b), d = rise * 0.4
  return shape([p(-1, -d), p(-0.45, rise + v), p(0.45, v - rise), p(1, d)], [p(1, d), p(0.45, -rise - v), p(-0.45, rise - v), p(-1, -d)])
}
/** A quarter of a ring from its top at (x, y1) round to its side at (x + R, y1 - R). */
export const quadrant = (x: number, y1: number, R: number, w: number, top = w): Contour =>
  shape(quarter(pt(x, y1), pt(x + R, y1 - R), 'x'), quarter(pt(x + R - w, y1 - R), pt(x, y1 - top), 'y'))
/** From a side at (x, y), `w` thick, curving down into a tip at (tx, ty). */
export const tailTo = (kit: Kit, x: number, y: number, tx: number, ty: number, w: number): Contour =>
  shape(quarter(pt(x, y), pt(tx, ty), 'y'), quarter(pt(tx, ty + kit.t), pt(x - w, y), 'x'))
/** How far a spike cut from a stem of width `w` reaches past its short side. */
export const rise = (kit: Kit, w: number) => kit.r - until(quarter(pt(kit.t, kit.r), pt(reach(kit, w), kit.t), 'y', kit.k), w)[3].y
/** The same at the weight of the reference: long spikes end at one height in the whole family. */
export const RISE = (kit: Kit) => kit.r * 0.9194
export const dot = (x: number, y: number, R: number): Contour =>
  shape(quarter(pt(x - R, y), pt(x, y + R), 'y'), quarter(pt(x, y + R), pt(x + R, y), 'x'), quarter(pt(x + R, y), pt(x, y - R), 'y'), quarter(pt(x, y - R), pt(x - R, y), 'x'))
