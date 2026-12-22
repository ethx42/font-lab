import { type Contour, type Pt, clamp, contourArea, pt, reverseContour } from '../geometry'
import { type Cut, close, crossings, headingOf, placeOf, sameCut, slice } from './cut'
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
    return { xl, xr, gl, gr, edge: Math.max(...rows.map((r) => r[0][1])) + (xr - xl) * 0.02 }
  })
  if (legs.some((l) => !l || l.xr - l.xl > (l.gl - l.xr) * 2.4)) return 'no se distinguen dos astas separadas'
  const side = legs.map((l) => (p: Pt) => p.x - l!.edge), inBand = (i: number) => (p: Pt) => p.y > tall[i] * band[0] && p.y < tall[i] * band[1]
  const found = cs[home].flatMap((c, ci) => crossings(c, side[home]).filter((k) => inBand(home)(placeOf(c, k))).map((k) => ({ ci, k })))
  if (found.length !== 2 || found[0].ci !== found[1].ci) return 'el arranque desde el asta no es un solo trazo'
  const joint = found[0].ci, [a, b] = found.map((f) => f.k).sort((u, v) => placeOf(cs[home][joint], v).y - placeOf(cs[home][joint], u).y)
  if (headingOf(cs[home][joint], a).x < 0) return 'el contorno se cruza consigo mismo'
  const l0 = legs[home]!, own = row(inkOf([cs[home][joint]]), tall[home] * 0.3)[0], merged = !!own && own[0] < (l0.xl + l0.xr) / 2 && own[1] > (l0.xl + l0.xr) / 2
  const toStem = cs[home].map((c, i) => i !== joint && middle(inkOf([c])) < l0.edge)
  if (!merged && !toStem.some(Boolean)) return 'no se encuentra el asta'
  const out: Split[] = []
  for (const [i, c] of cs.entries()) {
    const l = legs[i]!, j = c[joint], cuts: (Cut | null)[] = i === home ? [a, b] : [a, b].map((k) => sameCut(j, k, side[i], tall[i] * 0.12))
    if (!cuts[0] || !cuts[1]) return 'el asta y el arco se unen de otra manera en cada peso'
    const [o, n] = cuts as Cut[], O = placeOf(j, o), N = placeOf(j, n), V = l.xr - l.xl
    const rise = (k: Cut, lo: number, hi: number) => { const d = headingOf(j, k); return clamp(Math.abs(d.x) < 1e-3 ? hi : Math.abs(d.y / d.x), lo, hi) }
    // the arch goes on into the stem along its own edges, so another leg can take the stem's place
    const run = V * 0.45, tail = [pt(N.x - run, Math.min(N.y - run * rise(n, 0.8, 3), O.y - run * 0.6)), pt(O.x - run, O.y - run * rise(o, 0.35, 2.2))]
    if (tail[0].y > tail[1].y - 4) tail[0] = pt(tail[0].x, tail[1].y - 4)
    const k = inks[i], mid = column(k, (l.xl + l.xr) / 2)
    out.push({
      stem: [...(merged ? [close(slice(j, n, o))] : []), ...c.filter((_, x) => toStem[x])],
      rest: [merged ? close(slice(j, o, n), ...tail) : j, ...c.filter((_, x) => x !== joint && !toStem[x])],
      xl: l.xl, xr: l.xr, gl: l.gl, gr: l.gr, top: mid[mid.length - 1][1], yo: O.y, yi: N.y, left: l.xl, right: per[i].advance - l.gr, advance: per[i].advance,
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
export const ringSides = (r: Ring) => { const y = (r.in.box.yMin + r.in.box.yMax) / 2, s = row(r.ink, y); return { left: wide(s[0]), right: wide(s[1]) } }
