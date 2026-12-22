import { type Contour, type Pt, clamp, contourArea, pt, reverseContour } from '../geometry'
import { type Cut, close, crossings, headingOf, placeOf, sameCut, slice, warp } from './cut'
import type { Letter } from './measure'
import { type Ink, column, inkOf, median, row, steps, wide } from './scan'

/** A letter's two pieces around the right edge of its left stem, plus where that stem stands. */
export type Split = {
  stem: Contour[]
  /** everything that leaves the stem: the arch and leg of the n, the bar and far stem of the H */
  rest: Contour[]
  /** edges of the left stem and of the leg, at mid height */
  xl: number; xr: number; gl: number; gr: number
  /** height of the stem at its middle */
  top: number
  /** where the outer and the inner edge of the rest meet the stem */
  yo: number; yi: number
  /** white from the stem to the left edge of the cell, and from the leg to the right one */
  left: number; right: number
  advance: number
}
export type Ring = { outer: Contour; inner: Contour; out: Ink; in: Ink; ink: Ink; left: number; right: number; advance: number }
/** What could be read on every master, or why not. */
export type Reading<T> = T[] | string

const middle = (k: Ink) => (k.box.xMin + k.box.xMax) / 2
const outward = (cs: Contour[]) => { const big = cs.reduce((a, c) => (Math.abs(contourArea(c)) > Math.abs(contourArea(a)) ? c : a)); return contourArea(big) > 0 ? cs.map(reverseContour) : cs }

/**
 * Splits n, h or H along the right edge of the left stem. `tall` = height the arch reaches (x-height, or the capitals').
 * The cut is chosen on the home master and repeated in the same segments of the others.
 */
export const splitStem = (per: Letter[], home: number, tall: number[], band: [number, number]): Reading<Split> => {
  const cs = per.map((l) => outward(l.contours)), inks = cs.map(inkOf)
  const legs = inks.map((k, i) => {
    const rows = steps(tall[i] * 0.2, tall[i] * (band[0] > 0.3 ? 0.46 : 0.36), 9).map((y) => row(k, y))
    if (rows.some((r) => r.length !== 2)) return null
    const [xl, xr, gl, gr] = [0, 1, 2, 3].map((j) => median(rows.map((r) => r[j >> 1][j % 2])))
    return { xl, xr, gl, gr, ink: Math.max(...rows.map((r) => r[0][1])), edge: Math.max(...rows.map((r) => r[0][1])) + 2 + (xr - xl) * 0.02 }
  })
  if (legs.some((l) => !l || l.xr - l.xl > (l.gl - l.xr) * 2.4)) return 'no se distinguen dos astas separadas'
  const side = legs.map((l) => (p: Pt) => p.x - l!.edge), inBand = (i: number) => (p: Pt) => p.y > tall[i] * band[0] && p.y < tall[i] * band[1]
  const l0 = legs[home]!, joint = cs[home].findIndex((c) => { const b = inkOf([c]).box; return b.xMin < l0.edge && b.xMax > (l0.xr + l0.gl) / 2 && crossings(c, side[home]).some((k) => inBand(home)(placeOf(c, k))) })
  if (joint < 0) return 'no se ve qué sale del asta'
  // a stem that flares crosses the line again over the join: the join is the lowest stretch of ink
  const found = crossings(cs[home][joint], side[home]).filter((k) => inBand(home)(placeOf(cs[home][joint], k))).sort((u, v) => placeOf(cs[home][joint], u).y - placeOf(cs[home][joint], v).y)
  if (found.length % 2) return 'el arranque desde el asta no es un solo trazo'
  const [b, a] = found
  if (headingOf(cs[home][joint], a).x < 0) return 'el contorno se cruza consigo mismo'
  const own = row(inkOf([cs[home][joint]]), tall[home] * 0.3)[0], merged = !!own && own[0] < (l0.xl + l0.xr) / 2 && own[1] > (l0.xl + l0.xr) / 2
  const toStem = cs[home].map((c, i) => i !== joint && middle(inkOf([c])) < l0.edge)
  if (!merged && !toStem.some(Boolean)) return 'no se encuentra el asta'
  const out: Split[] = []
  for (const [i, c] of cs.entries()) {
    const l = legs[i]!, j = c[joint], cuts: (Cut | null)[] = i === home ? [a, b] : [a, b].map((k) => sameCut(j, k, side[i], tall[i] * 0.12))
    if (!cuts[0] || !cuts[1]) return 'el asta y el arco se unen de otra manera en cada peso'
    const [o, n] = cuts as Cut[], O = placeOf(j, o), N = placeOf(j, n), V = l.xr - l.xl
    // slope of an edge as it leaves the stem, read over a short stretch
    const rise = (k: Cut, lo: number, hi: number) => { const p = placeOf(j, k), far = crossings(j, (q) => q.x - p.x - V * 0.14).map((q) => placeOf(j, q)).sort((u, v) => Math.abs(u.y - p.y) - Math.abs(v.y - p.y))[0]; return clamp(far ? (far.y - p.y) / (far.x - p.x) : lo, lo, hi) }
    // the arch goes on into the stem along its own edges, so another leg can take the stem's place
    const run = V * 0.45, tail = [pt(N.x - run, Math.min(N.y - run * rise(n, 0.8, 3), O.y - run * 0.6)), pt(O.x - run, O.y - run * rise(o, 0.35, 2.2))]
    if (tail[0].y > tail[1].y - 4) tail[0] = pt(tail[0].x, tail[1].y - 4)
    // its lower edge first grazes the stem, as the drawn one does
    const d = headingOf(j, n), graze = N.x - l.xr + 1, touch = pt(N.x - graze, Math.max(tail[0].y + 1, N.y - graze * clamp(Math.abs(d.x) < 1e-3 ? 10 : d.y / d.x, 0, 10)))
    // seen from the stem the join is a plain edge again, from where the stem is found under it to where it is found over it
    const k = inks[i], stemAt = (y: number) => { const q = row(k, y)[0]; return q && Math.abs(q[1] - l.xr) < V * 0.25 ? q[1] : l.ink }, low = stemAt(N.y - tall[i] * 0.06), over = stemAt(O.y + tall[i] * 0.025), high = Math.abs(over - low) < V * 0.12 ? low : over
    const near = V * 0.045, smooth = (p: Pt) => {
      if (Math.hypot(p.x - O.x, p.y - O.y) < 0.5 || (p.x > high && Math.abs(p.y - O.y) < 0.5)) return pt(high, p.y)
      if (p.y > O.y) return Math.abs(p.x - over) < near ? pt(high === low ? low : p.x, p.y) : p
      // the corner where the arch leaves lies between both cuts: a stem a little thinner over the join has it further in
      return p.y > N.y - tall[i] * 0.3 && p.x > low - (p.y > N.y ? V * 0.12 : near) ? pt(low, p.y) : p
    }
    const mid = column(k, (l.xl + l.xr) / 2)
    const stem = [...(merged ? warp([close(slice(j, n, o))], smooth) : []), ...c.filter((_, x) => toStem[x])], alone = inkOf(stem), head = mid[mid.length - 1][1]
    if (steps(head * 0.15, head * 0.85, 25).some((y) => row(alone, y).length !== 1) || steps(head * 0.3, head * 0.7, 15).some((y) => Math.abs(wide(row(alone, y)[0]) - V) > V * 0.45)) return 'el asta no queda limpia al separarla del resto'
    out.push({
      stem,
      rest: [merged ? close(slice(j, o, n), touch, ...tail) : j, ...c.filter((_, x) => x !== joint && !toStem[x])],
      xl: l.xl, xr: l.xr, gl: l.gl, gr: l.gr, top: head, yo: O.y, yi: N.y, left: l.xl, right: per[i].advance - l.gr, advance: per[i].advance,
    })
  }
  return out
}

/** A closed bowl: one outline and its counter. */
export const readRing = (per: Letter[], home: number): Reading<Ring> => {
  const out: Ring[] = [], size = (c: Contour) => Math.abs(contourArea(c)), swap = per[home].contours.length === 2 && size(per[home].contours[0]) < size(per[home].contours[1])
  for (const { contours, advance } of per) {
    if (contours.length !== 2) return 'no es un anillo de dos contornos'
    const [a, b] = swap ? [contours[1], contours[0]] : contours, outer = contourArea(a) > 0 ? reverseContour(a) : a, inner = contourArea(b) < 0 ? reverseContour(b) : b
    const o = inkOf([outer]), n = inkOf([inner]), ink = inkOf([outer, inner]), cy = (n.box.yMin + n.box.yMax) / 2, rows = row(ink, cy)
    if (rows.length !== 2 || n.box.xMin <= o.box.xMin || n.box.xMax >= o.box.xMax || n.box.yMin <= o.box.yMin || n.box.yMax >= o.box.yMax) return 'su contraforma no está cerrada'
    out.push({ outer, inner, out: o, in: n, ink, left: o.box.xMin, right: advance - o.box.xMax, advance })
  }
  return out
}
