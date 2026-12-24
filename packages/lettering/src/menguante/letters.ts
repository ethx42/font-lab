import type { Contour, Side } from '@lab/engine'
import { type Kit, bar, corner, crescent, drop, flipX, flipY, quarterTurn, shoulder, spur, stem, turn, RISE, rise, ROUND } from './kit'

/** Sides as the eye reads them; `open` is a side that ends in tips. */
/** `span`: the sides it is spaced by, when a mark reaches past them. */
export type Letter = { ink: Contour[]; left: Side; right: Side; span?: [number, number] }
type Make = (k: Kit) => Letter
const of = (left: Side, right: Side, ...ink: Contour[]): Letter => ({ ink, left, right })

/** A bowl open to the right (c) and the same one turned (b, p). */
const c = (k: Kit, cx: number, y0 = 0) => drop(k, cx, y0, y0 + k.xh)
const b = (k: Kit, cx: number, y0 = 0) => turn(c(k, cx, y0), cx, y0 + k.r)
/** From the side of a stem to the axis of its bowl, where the tip of the spur meets it. */
const AXIS = (k: Kit) => k.r - 6
/** White of a hook: from the stem to the far corner. */
const HOOK = (k: Kit) => k.r * 1.72
/** White the o keeps between its halves. */
const SLIT = (k: Kit) => k.r * 0.21
/** The same white between two tall halves: a heavy back leaves the blob less room, so they stand further apart. */
const GAP = (k: Kit, R: number, back: number) => Math.max(SLIT(k), back + k.ra - R + SLIT(k))
const CAP = (k: Kit) => k.r * 1.25

/** What a stem gives back so that its spike ends where the one of the reference does. */
const RISE_AT = (k: Kit, side: 1 | -1 = 1) => side * (rise(k, k.S) - RISE(k))

/** The lowercase of the reference, part by part. */
export const LOWER: Record<string, Make> = {
  a: (k) => { const x = k.r + k.ra; return of('round', 'open', c(k, k.r), stem(k, x, 0, k.xh, 'flat', 'cup'), spur(k, x + k.S, 0, 1, 1)) },
  b: (k) => of('stem', 'round', stem(k, 0, 0, k.H, 'left', 'cup'), spur(k, k.S, 0, 1, 1), b(k, k.S + AXIS(k))),
  c: (k) => of('round', 'round', c(k, k.r)),
  d: (k) => { const x = k.r + AXIS(k); return of('round', 'stem', c(k, k.r), stem(k, x, 0, k.H, 'right', 'cup'), spur(k, x, 0, -1, 1)) },
  e: (k) => of('stem', 'open', quarterTurn(c(k, k.r), k.r, k.r), corner(k, 0, 0, 1, 1)),
  f: (k) => { const x = k.r * 0.83; return of('open', 'open', stem(k, x, 0, k.H + k.S, 'left', 'cup'), spur(k, x + k.S, k.H + k.S, 1, -1), bar(k, 0, x + k.S + k.r * 0.55, k.xh, 'point')) },
  g: (k) => { const x = k.r + AXIS(k), y = -k.xh; return of('round', 'stem', c(k, k.r), stem(k, x, y, k.xh, 'cup', 'left'), spur(k, x, y, -1, 1), corner(k, x - HOOK(k), y, 1, 1)) },
  h: (k) => of('stem', 'stem', stem(k, 0, 0, k.H, 'left', 'cup'), spur(k, k.S, k.xh, 1, -1), stem(k, k.S + k.G, 0, k.xh, 'flat', 'left')),
  i: (k) => of('stem', 'stem', stem(k, 0, 0, k.xh, 'flat', 'left'), corner(k, k.S, k.xh + k.r * 1.4, -1, -1)),
  j: (k) => { const x = HOOK(k), y = -k.xh; return of('open', 'stem', stem(k, x, y, k.xh, 'cup', 'left'), spur(k, x, y, -1, 1), corner(k, 0, y, 1, 1)) },
  k: (k) => of('stem', 'open', stem(k, 0, 0, k.H, 'left', 'cup'), spur(k, k.S, k.xh, 1, -1), corner(k, k.S + k.r, k.r, -1, -1)),
  l: (k) => of('stem', 'stem', stem(k, 0, 0, k.H, 'left', 'left')),
  m: (k) => {
    const x = k.S + k.r * 0.86, z = x + k.S + k.r * 0.78
    return of('stem', 'stem', stem(k, 0, 0, k.xh, 'flat', 'left'), spur(k, k.S, k.xh, 1, -1, x - k.S + 6), stem(k, x, 0, k.xh, 'cup'), spur(k, x + k.S, k.xh, 1, -1, z - x - k.S + 6), stem(k, z, 0, k.xh, 'left'))
  },
  n: (k) => of('stem', 'stem', stem(k, 0, 0, k.xh, 'flat', 'left'), spur(k, k.S, k.xh, 1, -1), stem(k, k.S + k.G, 0, k.xh, 'left')),
  o: (k) => of('round', 'round', c(k, k.r), b(k, k.r + SLIT(k))),
  p: (k) => of('stem', 'round', stem(k, 0, -k.xh, k.xh, 'cup', 'left'), spur(k, k.S, k.xh, 1, -1), b(k, k.S + AXIS(k))),
  q: (k) => { const x = k.r + AXIS(k); return of('round', 'stem', c(k, k.r), stem(k, x, -k.xh, k.xh, 'cup', 'right'), spur(k, x, k.xh, -1, -1)) },
  r: (k) => of('stem', 'open', stem(k, 0, 0, k.xh, 'flat', 'left'), corner(k, k.S + k.r * 0.98, k.xh, -1, -1)),
  s: (k) => { const x = k.r - 6; return of('open', 'open', stem(k, x, 0, k.xh, 'flat', 'cup'), spur(k, x, 0, -1, 1), spur(k, x + k.S, k.xh, 1, -1)) },
  t: (k) => { const x = k.r * 0.69; return of('open', 'open', stem(k, x, RISE_AT(k), k.H + k.r * 0.66 + RISE_AT(k, -1), 'left', 'left'), bar(k, 0, x * 2 + k.S, k.xh, 'cup')) },
  u: (k) => { const x = k.S + k.G; return of('stem', 'stem', stem(k, 0, 0, k.xh, 'flat', 'left'), spur(k, x, 0, -1, 1), stem(k, x, 0, k.xh, 'left')) },
  v: (k) => { const x = k.S + k.r * 0.83; return of('stem', 'stem', stem(k, 0, 0, k.xh, 'flat', 'left'), corner(k, x, 0, -1, -1), stem(k, x, 0, k.xh, 'left')) },
  w: (k) => {
    const x = k.S + k.r * 0.8, z = x + k.S + k.r * 0.88
    return of('stem', 'stem', stem(k, 0, 0, k.xh, 'flat', 'left'), corner(k, x, 0, -1, -1), stem(k, x, 0, k.xh, 'flat', 'cup'), corner(k, z, 0, -1, -1), stem(k, z, 0, k.xh, 'left'))
  },
  x: (k) => { const x = k.r - 6; return of('open', 'open', stem(k, x, 0, k.xh, 'left'), spur(k, x, k.xh, -1, -1), spur(k, x + k.S, 0, 1, 1)) },
  y: (k) => of('stem', 'stem', stem(k, 0, 0, k.xh, 'flat', 'left'), spur(k, k.S, 0, 1, 1), stem(k, k.S + k.r * 0.91, -k.xh + RISE_AT(k), k.xh, 'left', 'cup')),
  z: (k) => of('open', 'open', corner(k, 0, k.xh, 1, -1), stem(k, k.r, 0, k.xh, 'flat', 'cup'), corner(k, k.r * 2 + k.S, 0, -1, 1)),
}

const tall = (k: Kit, cx: number) => drop(k, cx, 0, k.H, { R: CAP(k), back: k.T })
/** The upper half of an S: its blob lies across the middle, so two of them share one spine. */
const half = (k: Kit, R = SPAN(k)) => { const ra = Math.min(k.T * 0.56, k.r * 0.48); return drop(k, R, k.xh - ra, k.H, { R, ra, back: k.T * 0.92 }) }
const SPAN = (k: Kit) => Math.max(k.r, k.T * 0.92 + k.r * 0.38)
/** What squares the round foot of a half: its cut is the very circle of that foot, so no white is left between them. */
const heel = (k: Kit) => corner({ ...k, k: ROUND }, 0, 0, 1, 1, SPAN(k), Math.min(SPAN(k), (k.xh + Math.min(k.T * 0.56, k.r * 0.48)) / 2 - 2))
const cap = (k: Kit, x: number, bottom: Parameters<typeof stem>[4], top: Parameters<typeof stem>[5], y0 = 0, y1 = k.H) => stem(k, x, y0, y1, bottom, top, k.T)
/** An arm: the spur of the stem and the far corner, with the circle between them. */
const arm = (k: Kit, x: number, y: number, sy: 1 | -1, reach = HOOK(k)) => [spur(k, x, y, 1, sy), corner(k, x + reach, y, -1, sy)]

/** Two x-heights tall: the capitals pile up the bowls, the cuts and the spurs of the lowercase. */
export const UPPER: Record<string, Make> = {
  A: (k) => { const x = k.T + k.G; return of('stem', 'open', shoulder(k, 0, 0, k.H, x + 6), cap(k, x, 'flat', 'cup'), spur(k, x, k.xh, -1, -1), spur(k, x + k.T, 0, 1, 1)) },
  B: (k) => { const x = k.T + AXIS(k); return of('stem', 'round', cap(k, 0, 'flat', 'cup'), spur(k, k.T, k.xh, 1, 1), b(k, x, k.xh), spur(k, k.T, 0, 1, 1), b(k, x)) },
  C: (k) => of('round', 'open', tall(k, CAP(k)), corner(k, CAP(k) + k.r * 0.98, k.H, -1, -1)),
  D: (k) => { const x = k.T + AXIS(k); return of('stem', 'round', cap(k, 0, 'left', 'cup'), spur(k, k.T, 0, 1, 1), turn(tall(k, x), x, k.xh)) },
  E: (k) => of('stem', 'open', cap(k, 0, 'flat', 'flat'), ...arm(k, k.T, k.H, -1), spur(k, k.T, k.xh, 1, -1), ...arm(k, k.T, 0, 1)),
  F: (k) => of('stem', 'open', cap(k, 0, 'left', 'flat'), ...arm(k, k.T, k.H, -1), spur(k, k.T, k.xh, 1, -1)),
  G: (k) => { const R = CAP(k), x = R + AXIS(k); return of('round', 'stem', crescent(k, R, 0, k.H, R, k.T), corner(k, x + k.T, k.H, -1, -1), cap(k, x, 'flat', 'left', 0, k.xh * 0.85), spur(k, x, 0, -1, 1)) },
  H: (k) => of('stem', 'stem', cap(k, 0, 'left', 'cup'), spur(k, k.T, k.xh, 1, -1), cap(k, k.T + k.G, 'flat', 'left')),
  I: (k) => { const x = k.r / 2; return of('open', 'open', cap(k, x, 'flat', 'cup'), ...([1, -1] as const).flatMap((s) => [spur(k, s > 0 ? x + k.T : x, 0, s, 1, x + 6), spur(k, s > 0 ? x + k.T : x, k.H, s, -1, x + 6)])) },
  J: (k) => { const x = HOOK(k); return of('open', 'stem', cap(k, x, 'cup', 'left'), spur(k, x, 0, -1, 1), corner(k, 0, 0, 1, 1)) },
  K: (k) => { const x = k.T + k.r * 1.4; return of('stem', 'open', cap(k, 0, 'left', 'cup'), corner(k, x, k.xh, -1, 1, k.r * 1.4, k.xh), corner(k, x, k.xh, -1, -1, k.r * 1.4, k.xh)) },
  L: (k) => of('stem', 'open', cap(k, 0, 'flat', 'left'), ...arm(k, k.T, 0, 1)),
  M: (k) => { const x = k.T + k.G, z = x + k.T + k.G; return of('stem', 'stem', cap(k, 0, 'flat', 'left'), spur(k, k.T, k.H, 1, -1), cap(k, x, 'left', 'flat', k.xh), spur(k, x + k.T, k.H, 1, -1), cap(k, z, 'left', 'flat')) },
  N: (k) => of('stem', 'stem', cap(k, 0, 'flat', 'left'), spur(k, k.T, k.H, 1, -1), cap(k, k.T + k.G, 'left', 'flat')),
  O: (k) => { const R = CAP(k), x = R + GAP(k, R, k.T); return of('round', 'round', tall(k, R), turn(tall(k, x), x, k.xh)) },
  P: (k) => { const x = k.T + AXIS(k); return of('stem', 'round', cap(k, 0, 'left', 'cup'), spur(k, k.T, k.xh, 1, 1), b(k, x, k.xh)) },
  Q: (k) => { const R = CAP(k), x = R + GAP(k, R, k.T); return of('round', 'round', tall(k, R), turn(tall(k, x), x, k.xh), corner(k, x + R, 0, -1, -1)) },
  R: (k) => { const x = k.T + AXIS(k); return of('stem', 'open', cap(k, 0, 'left', 'cup'), spur(k, k.T, k.xh, 1, 1), b(k, x, k.xh), corner(k, k.T + k.r * 1.5, k.xh, -1, -1, k.r * 1.5, k.xh)) },
  S: (k) => of('round', 'round', half(k), turn(half(k), SPAN(k), k.xh)),
  T: (k) => of('open', 'open', corner(k, 0, k.H, 1, -1), cap(k, k.r, 'left', 'flat'), corner(k, k.r * 2 + k.T, k.H, -1, -1)),
  U: (k) => { const x = k.T + k.G; return of('stem', 'stem', cap(k, 0, 'flat', 'left'), spur(k, x, 0, -1, 1), cap(k, x, 'left', 'flat')) },
  V: (k) => { const x = k.T + k.G; return of('stem', 'stem', cap(k, 0, 'flat', 'left'), corner(k, x, 0, -1, -1), cap(k, x, 'left', 'flat')) },
  W: (k) => { const x = k.T + k.G, z = x + k.T + k.G; return of('stem', 'stem', cap(k, 0, 'flat', 'left'), corner(k, x, 0, -1, -1), cap(k, x, 'flat', 'cup', 0, k.xh * 1.5), corner(k, z, 0, -1, -1), cap(k, z, 'left', 'flat')) },
  // the cup of the Y and the same cup turned, joined at the waist
  X: (k) => {
    const x = k.T + k.G, m = x / 2, a = k.G / 2 + 6, w = k.r * 0.42, y = k.xh + w
    const cup = [cap(k, 0, 'flat', 'left', y), cap(k, x, 'flat', 'cup', y), spur(k, k.T, y, 1, 1, a), spur(k, x, y, -1, 1, a), corner(k, m + 6, y, -1, -1, m + 6, w), corner(k, m + k.T - 6, y, 1, -1, m + 6, w)]
    return of('round', 'round', ...cup, ...cup.map((c) => turn(c, m + k.T / 2, k.xh)), cap(k, m, 'flat', 'flat', k.xh - w - k.t, y + k.t))
  },
  // a cup on a central stem: the skeleton of the lowercase y belongs to the 4 here
  Y: (k) => { const x = k.T + k.G, m = x / 2, a = k.G / 2 + 6; return of('round', 'round', cap(k, 0, 'flat', 'left', k.xh), cap(k, x, 'flat', 'cup', k.xh), spur(k, k.T, k.xh, 1, 1, a), spur(k, x, k.xh, -1, 1, a), cap(k, m, 'left', 'flat', 0, k.xh + k.t), spur(k, m, k.xh, -1, -1, m + 6), spur(k, m + k.T, k.xh, 1, -1, m + 6)) },
  Z: (k) => of('open', 'open', corner(k, 0, k.H, 1, -1), cap(k, k.r, 'flat', 'cup'), corner(k, k.r * 2 + k.T, 0, -1, 1)),
}

/** The straight back of the 6: never so thick that the hook of its head is lost. */
const BACK = (k: Kit) => Math.min(k.T * 0.96, k.r * 0.8)
const six = (k: Kit) => [drop(k, k.r, 0, k.H, { back: BACK(k) }), b(k, k.r + GAP(k, k.r, BACK(k)))]
/** Lining figures, as tall as the capitals. */
export const FIGURES: Record<string, Make> = {
  zero: (k) => { const R = Math.max(k.r * 1.1, k.T * 0.96 + k.r * 0.32), l = crescent(k, R, 0, k.H, R, k.T * 0.96, R - k.T * 0.96); return of('round', 'round', l, flipX(l, R)) },
  one: (k) => { const x = k.r; return of('open', 'open', cap(k, x, 'flat', 'flat'), spur(k, x, k.H, -1, -1), spur(k, x, 0, -1, 1, k.r / 2), spur(k, x + k.T, 0, 1, 1, k.r / 2)) },
  two: (k) => of('round', 'open', flipX(half(k), SPAN(k)), flipY(half(k), k.xh), heel(k), corner(k, SPAN(k) * 2, 0, -1, 1)),
  three: (k) => { const R = SPAN(k) * 1.2; return of('open', 'round', flipX(half(k, R), R), turn(half(k, R), R, k.xh)) },
  four: (k) => { const x = k.S + k.r * 0.55, y = k.r * 0.75; return of('stem', 'open', stem(k, 0, y, k.H, 'flat', 'left'), bar(k, 0, x + k.S - 2, y, 'point'), stem(k, x, 0, k.H, 'left', 'cup')) },
  five: (k) => of('stem', 'round', cap(k, 0, 'flat', 'flat', k.xh), corner(k, k.T + k.r, k.H, -1, -1), turn(half(k), SPAN(k), k.xh)),
  six: (k) => of('round', 'round', ...six(k)),
  seven: (k) => { const x = HOOK(k); return of('open', 'stem', corner(k, 0, k.H, 1, -1), spur(k, x, k.H, -1, -1), cap(k, x, 'left', 'flat')) },
  eight: (k) => of('round', 'round', c(k, k.r, k.xh), b(k, k.r + SLIT(k), k.xh), c(k, k.r), b(k, k.r + SLIT(k))),
  nine: (k) => of('round', 'round', ...six(k).map((s) => turn(s, k.r + GAP(k, k.r, BACK(k)) / 2, k.xh))),
}
