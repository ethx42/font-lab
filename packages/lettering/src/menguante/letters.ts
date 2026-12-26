import type { Contour, Side } from '@lab/engine'
import { type Kit, bar, beak, corner, crescent, drop, flipX, flipY, quarterTurn, shoulder, spur, stem, turn, wedge, widen, RISE, rise, ROUND } from './kit'

/** Sides as the eye reads them; `open` is a side that ends in tips. */
/** `span`: the sides it is spaced by, when a mark reaches past them. */
export type Letter = { ink: Contour[]; left: Side; right: Side; span?: [number, number] }
type Make = (k: Kit) => Letter
const of = (left: Side, right: Side, ...ink: Contour[]): Letter => ({ ink, left, right })

/** A bowl open to the right (c) and the same one turned (b, p). */
const c = (k: Kit, cx: number, y0 = 0) => widen(drop(k, cx, y0, y0 + k.xh), cx, k.wide)
/** Half the width of that bowl. */
export const BOWL = (k: Kit) => k.r * k.wide
const b = (k: Kit, cx: number, y0 = 0) => turn(c(k, cx, y0), cx, y0 + k.r)
/** From the side of a stem to the axis of its bowl, where the tip of the spur meets it. */
const AXIS = (k: Kit) => k.r - 6
/** White of a hook: from the stem to the far corner. */
const HOOK = (k: Kit) => k.r * 1.72
/** The foot of a hook, left of the stem at `x`: two cuts that meet halfway in one curve. */
const foot = (k: Kit, x: number, y: number) => [spur(k, x, y, -1, 1, HOOK(k) / 2 + 6, true, k.r), corner(k, x - HOOK(k), y, 1, 1, HOOK(k) / 2, k.r)]
/** White the o keeps between its halves. */
const SLIT = (k: Kit) => k.r * (0.25 + (k.wide - 1) * 0.12)
/** The same white between two tall halves: a heavy back leaves the blob less room, so they stand further apart. */
const GAP = (k: Kit, R: number, back: number) => Math.max(SLIT(k), back + k.ra - R + SLIT(k))
const CAP = (k: Kit) => k.r * 1.25

/** What a stem gives back so that its spike ends where the one of the reference does. */
const RISE_AT = (k: Kit, side: 1 | -1 = 1) => side * (rise(k, k.S) - RISE(k))

/** Two halves face to face end in finer tips, so the white between them never closes. */
const fine = (k: Kit): Kit => ({ ...k, t: k.t / 2 })

/** The lowercase of the reference, part by part. */
export const LOWER: Record<string, Make> = {
  a: (k) => { const w = BOWL(k), x = w + k.ra * k.wide - 5; return of('round', 'open', c(k, w), stem(k, x, 0, k.xh, 'flat', 'cup'), spur(k, x + k.S, 0, 1, 1)) },
  b: (k) => of('stem', 'round', stem(k, 0, 0, k.H, 'left', 'cup'), spur(k, k.S, 0, 1, 1, k.r, true), b(k, k.S + AXIS(k))),
  c: (k) => of('round', 'round', c(k, BOWL(k))),
  d: (k) => { const x = BOWL(k) + AXIS(k); return of('round', 'stem', c(k, BOWL(k)), stem(k, x, 0, k.H, 'right', 'cup'), spur(k, x, 0, -1, 1, k.r, true)) },
  e: (k) => of('stem', 'open', widen(quarterTurn(drop(k, k.r, 0, k.xh), k.r, k.r), 0, k.wide), corner(k, 0, 0, 1, 1, BOWL(k), k.r)),
  f: (k) => { const x = k.r * 0.83, top = k.xh * 2.125, bar0 = k.xh * 1.125 - k.S; return of('open', 'open', stem(k, x, -k.xh * 0.17, top, 'left', 'cup'), spur(k, x + k.S, top, 1, -1), bar(k, 0, x + k.S + k.r * 0.55, bar0, 'point')) },
  g: (k) => { const x = BOWL(k) + AXIS(k), y = -k.xh; return of('round', 'stem', c(k, BOWL(k)), stem(k, x, y, k.xh, 'cup', 'left'), ...foot(k, x, y)) },
  h: (k) => of('stem', 'stem', stem(k, 0, 0, k.H, 'left', 'cup'), spur(k, k.S, k.xh, 1, -1, k.r, true), stem(k, k.S + k.G, 0, k.xh, 'flat', 'left')),
  // its flag flies over the letter before it, so it is spaced by its stem and part of the flag
  i: (k) => ({ ...of('stem', 'stem', stem(k, 0, 0, k.xh, 'flat', 'left'), corner(k, k.S, k.xh + k.r * 1.4, -1, -1)), span: [(k.S - k.r) * 0.45, k.S] }),
  j: (k) => { const x = HOOK(k), y = -k.xh; return { span: [x * 0.16, x + k.S], ...of('open', 'stem', stem(k, x, y, k.xh, 'cup', 'left'), ...foot(k, x, y)) } },
  k: (k) => of('stem', 'open', stem(k, 0, 0, k.H, 'left', 'cup'), spur(k, k.S, k.xh, 1, -1), corner(k, k.S + k.r, k.r, -1, -1, k.r, k.r, true)),
  l: (k) => of('stem', 'stem', stem(k, 0, 0, k.H, 'left', 'left')),
  m: (k) => {
    const x = k.S + k.r * 0.86, z = x + k.S + k.r * 0.78
    return of('stem', 'stem', stem(k, 0, 0, k.xh, 'flat', 'left'), spur(k, k.S, k.xh, 1, -1, x - k.S + 6, true, k.r), stem(k, x, 0, k.xh, 'cup'), spur(k, x + k.S, k.xh, 1, -1, z - x - k.S + 6, true, k.r), stem(k, z, 0, k.xh, 'left'))
  },
  n: (k) => of('stem', 'stem', stem(k, 0, 0, k.xh, 'flat', 'left'), spur(k, k.S, k.xh, 1, -1, k.r, true), stem(k, k.S + k.G, 0, k.xh, 'left')),
  o: (k) => { const f = fine(k); return of('round', 'round', c(f, BOWL(k)), b(f, BOWL(k) + SLIT(k))) },
  p: (k) => of('stem', 'round', stem(k, 0, -k.xh, k.xh, 'cup', 'left'), spur(k, k.S, k.xh, 1, -1, k.r, true), b(k, k.S + AXIS(k))),
  q: (k) => { const x = BOWL(k) + AXIS(k); return of('round', 'stem', c(k, BOWL(k)), stem(k, x, -k.xh, k.xh, 'cup', 'right'), spur(k, x, k.xh, -1, -1, k.r, true)) },
  r: (k) => of('stem', 'open', stem(k, 0, 0, k.xh, 'flat', 'left'), corner(k, k.S + k.r * 0.98, k.xh, -1, -1)),
  s: (k) => { const x = k.r - 6; return of('open', 'open', stem(k, x, 0, k.xh, 'flat', 'cup'), spur(k, x, 0, -1, 1), spur(k, x + k.S, k.xh, 1, -1)) },
  t: (k) => { const x = k.r * 0.69; return of('open', 'open', stem(k, x, RISE_AT(k), k.H + k.r * 0.66 + RISE_AT(k, -1), 'left', 'left'), bar(k, 0, x * 2 + k.S, k.xh, 'cup')) },
  u: (k) => { const x = k.S + k.G; return of('stem', 'stem', stem(k, 0, 0, k.xh, 'flat', 'left'), spur(k, x, 0, -1, 1, k.r, true), stem(k, x, 0, k.xh, 'left')) },
  v: (k) => { const x = k.S + k.r * 0.83; return of('stem', 'stem', stem(k, 0, 0, k.xh, 'flat', 'left'), beak(k, x, 0, k.S), stem(k, x, 0, k.xh, 'left')) },
  w: (k) => {
    const x = k.S + k.r * 0.8, z = x + k.S + k.r * 0.88
    return of('stem', 'stem', stem(k, 0, 0, k.xh, 'flat', 'left'), beak(k, x, 0, k.S), stem(k, x, 0, k.xh, 'flat', 'cup'), beak(k, z, 0, k.S), stem(k, z, 0, k.xh, 'left'))
  },
  x: (k) => { const x = k.r - 6; return of('open', 'open', stem(k, x, 0, k.xh, 'left'), spur(k, x, k.xh, -1, -1), spur(k, x + k.S, 0, 1, 1)) },
  y: (k) => of('stem', 'stem', stem(k, 0, 0, k.xh, 'flat', 'left'), spur(k, k.S, 0, 1, 1, k.r * 0.91 + 6, true, k.r), stem(k, k.S + k.r * 0.91, -k.xh + RISE_AT(k), k.xh, 'left', 'cup')),
  z: (k) => of('open', 'open', corner(k, 0, k.xh, 1, -1, k.r, k.r, true), stem(k, k.r, 0, k.xh, 'flat', 'cup'), corner(k, k.r * 2 + k.S, 0, -1, 1, k.r, k.r, true)),
}

const tall = (k: Kit, cx: number) => drop(k, cx, 0, k.H, { R: CAP(k), back: k.T })
/** The upper half of an S: its blob lies across the middle, so two of them share one spine. */
const half = (k: Kit, R = SPAN(k)) => { const ra = Math.min(k.T * 0.56, k.r * 0.48); return drop(k, R, k.xh - ra, k.H, { R, ra, back: k.T * 0.92 }) }
const SPAN = (k: Kit) => Math.max(k.r, k.T * 0.92 + k.r * 0.38)
/** What squares the round foot of a half: its cut is the very circle of that foot, so no white is left between them. */
const heel = (k: Kit) => corner({ ...k, k: ROUND }, 0, 0, 1, 1, SPAN(k), Math.min(SPAN(k), (k.xh + Math.min(k.T * 0.56, k.r * 0.48)) / 2 - 2))
const cap = (k: Kit, x: number, bottom: Parameters<typeof stem>[4], top: Parameters<typeof stem>[5], y0 = 0, y1 = k.H) => stem(k, x, y0, y1, bottom, top, k.T)
/** An arm: the spur of the stem and the far corner, with the circle between them. */
const arm = (k: Kit, x: number, y: number, sy: 1 | -1, reach = HOOK(k)) => [spur(k, x, y, 1, sy, reach / 2 + 6, true, k.r), corner(k, x + reach, y, -1, sy, reach / 2, k.r)]

/** Two x-heights tall: the capitals pile up the bowls, the cuts and the spurs of the lowercase. */
export const UPPER: Record<string, Make> = {
  A: (k) => { const x = k.T + k.G; return of('stem', 'open', shoulder(k, 0, 0, k.H, x), cap(k, x, 'flat', 'cup'), spur(k, x, k.xh, -1, -1, k.r, true), spur(k, x + k.T, 0, 1, 1)) },
  B: (k) => { const x = k.T + AXIS(k); return of('stem', 'round', cap(k, 0, 'flat', 'cup'), spur(k, k.T, k.xh, 1, 1, k.r, true), b(k, x, k.xh), spur(k, k.T, 0, 1, 1, k.r, true), b(k, x)) },
  C: (k) => of('round', 'open', tall(k, CAP(k)), corner(k, CAP(k) + k.r * 0.98, k.H, -1, -1, k.r * 0.98, k.r, true)),
  D: (k) => { const x = k.T + AXIS(k); return of('stem', 'round', cap(k, 0, 'left', 'cup'), spur(k, k.T, 0, 1, 1, k.r, true), turn(tall(k, x), x, k.xh)) },
  E: (k) => of('stem', 'open', cap(k, 0, 'flat', 'flat'), ...arm(k, k.T, k.H, -1), spur(k, k.T, k.xh, 1, -1), ...arm(k, k.T, 0, 1)),
  F: (k) => of('stem', 'open', cap(k, 0, 'left', 'flat'), ...arm(k, k.T, k.H, -1), spur(k, k.T, k.xh, 1, -1)),
  G: (k) => { const R = CAP(k), x = R + AXIS(k), end = x + k.T; return of('round', 'stem', crescent(k, R, 0, k.H, R, k.T, R - k.T), bar(k, R - 6, end - 6, k.H - k.t, 'flat', k.t), corner(k, end, k.H, -1, -1, k.r * 0.98, k.r, true), cap(k, x, 'flat', 'left', 0, k.xh * 0.85), spur(k, x, 0, -1, 1, k.r, true)) },
  H: (k) => of('stem', 'stem', cap(k, 0, 'left', 'cup'), spur(k, k.T, k.xh, 1, -1, k.r, true), cap(k, k.T + k.G, 'flat', 'left')),
  I: (k) => { const x = k.r / 2; return of('open', 'open', cap(k, x, 'flat', 'cup'), ...([1, -1] as const).flatMap((s) => [spur(k, s > 0 ? x + k.T : x, 0, s, 1, x + 6), spur(k, s > 0 ? x + k.T : x, k.H, s, -1, x + 6)])) },
  J: (k) => { const x = HOOK(k); return of('open', 'stem', cap(k, x, 'cup', 'left'), ...foot(k, x, 0)) },
  K: (k) => { const x = k.T - 6, w = k.r * 1.3 + 6, up = wedge(k, x, k.xh - k.t, w, k.xh + k.t, k.T * 0.96); return of('stem', 'open', cap(k, 0, 'left', 'cup'), up, flipY(wedge(k, x, k.xh - k.t, w + k.r * 0.12, k.xh + k.t, k.T * 0.96), k.xh)) },
  L: (k) => of('stem', 'open', cap(k, 0, 'flat', 'left'), ...arm(k, k.T, 0, 1)),
  M: (k) => { const x = k.T + k.G, z = x + k.T + k.G; return of('stem', 'stem', cap(k, 0, 'flat', 'left'), spur(k, k.T, k.H, 1, -1, k.r, true), cap(k, x, 'cup', 'flat', k.xh * 0.8), spur(k, x + k.T, k.H, 1, -1, k.r, true), cap(k, z, 'left', 'flat')) },
  N: (k) => of('stem', 'stem', cap(k, 0, 'flat', 'left'), spur(k, k.T, k.H, 1, -1, k.r, true), cap(k, k.T + k.G, 'left', 'flat')),
  O: (k0) => { const k = fine(k0); const R = CAP(k), x = R + GAP(k, R, k.T); return of('round', 'round', tall(k, R), turn(tall(k, x), x, k.xh)) },
  P: (k) => { const x = k.T + AXIS(k); return of('stem', 'round', cap(k, 0, 'left', 'cup'), spur(k, k.T, k.xh, 1, 1, k.r, true), b(k, x, k.xh)) },
  Q: (k0) => { const k = fine(k0); const R = CAP(k), x = R + GAP(k, R, k.T), z = x + R - k.T; return of('round', 'round', tall(k, R), turn(tall(k, x), x, k.xh), stem(k, z, 0, k.xh, 'right', 'flat', k.T), spur({ ...k, k: ROUND }, z, 0, -1, 1, R - k.T + 6, true, R - k.T)) },
  R: (k) => { const x = k.T + AXIS(k); return of('stem', 'open', cap(k, 0, 'left', 'cup'), spur(k, k.T, k.xh, 1, 1, k.r, true), b(k, x, k.xh), flipY(wedge(k, k.T + k.r * 0.2, k.xh - k.t, k.r * 1.42, k.xh + k.t, k.T * 0.96), k.xh)) },
  S: (k) => of('round', 'round', half(k), turn(half(k), SPAN(k), k.xh)),
  T: (k) => of('open', 'open', corner(k, 0, k.H, 1, -1, k.r, k.r, true), cap(k, k.r, 'left', 'flat'), corner(k, k.r * 2 + k.T, k.H, -1, -1, k.r, k.r, true)),
  U: (k) => { const x = k.T + k.G; return of('stem', 'stem', cap(k, 0, 'flat', 'left'), spur(k, x, 0, -1, 1, k.r, true), cap(k, x, 'left', 'flat')) },
  V: (k) => { const x = k.T + k.G, m = (x + k.T) / 2, far = rise(k, k.T) + k.t; return of('stem', 'stem', cap(k, 0, 'flat', 'left'), corner(k, m + k.t / 2, k.t, -1, -1, m + k.t / 2, far), corner(k, m - k.t / 2, k.t, 1, -1, m + k.t / 2, far), cap(k, x, 'flat', 'flat')) },
  W: (k) => { const x = k.T + k.G, z = x + k.T + k.G; return of('stem', 'stem', cap(k, 0, 'flat', 'left'), beak(k, x, 0, k.T, k.G + 34), cap(k, x, 'flat', 'cup', 0, k.xh * 1.5), beak(k, z, 0, k.T, k.G + 34), cap(k, z, 'left', 'flat')) },
  // the cup of the Y and the same cup turned, joined at the waist
  X: (k) => {
    const x = k.T + k.G, m = x / 2, a = k.G / 2 + 6, w = k.r * 0.75, y = k.xh + w
    const cup = [cap(k, 0, 'flat', 'left', y), cap(k, x, 'flat', 'cup', y), spur(k, k.T, y, 1, 1, a, true), spur(k, x, y, -1, 1, a, true), corner(k, m + 6, y, -1, -1, m + 6, w), corner(k, m + k.T - 6, y, 1, -1, m + 6, w)]
    return of('round', 'round', ...cup, ...cup.map((c) => turn(c, m + k.T / 2, k.xh)), cap(k, m, 'flat', 'flat', k.xh - w - k.t, y + k.t))
  },
  // a cup on a central stem: the skeleton of the lowercase y belongs to the 4 here
  Y: (k) => { const x = k.T + k.G, m = x / 2, a = k.G / 2 + 6; return of('round', 'round', cap(k, 0, 'flat', 'left', k.xh), cap(k, x, 'flat', 'cup', k.xh), spur(k, k.T, k.xh, 1, 1, a, true), spur(k, x, k.xh, -1, 1, a, true), cap(k, m, 'left', 'flat', 0, k.xh + k.t), spur(k, m, k.xh, -1, -1, m + 6), spur(k, m + k.T, k.xh, 1, -1, m + 6), bar(k, m - 10, m + k.T + 10, k.xh - 6, 'flat', 10)) },
  Z: (k) => of('open', 'open', corner(k, 0, k.H, 1, -1, k.r, k.r, true), cap(k, k.r, 'flat', 'cup'), corner(k, k.r * 2 + k.T, 0, -1, 1, k.r, k.r, true)),
}

/** The straight back of the 6: never so thick that the hook of its head is lost. */
const BACK = (k: Kit) => Math.min(k.T * 0.96, k.r * 0.8)
const six = (k0: Kit) => { const k = fine(k0); const w = BOWL(k); return [widen(drop(k, w, 0, k.H, { back: BACK(k) }), w, k.wide), b(k, w + GAP(k, k.r, BACK(k)) * k.wide)] }
/** A bowl of a figure, round on the right: a blob where it starts or ends, a tip at the other end. */
const belly = (k: Kit, cx: number, y0: number, y1: number, blob: 'top' | 'foot', R: number) => {
  const d = drop(k, cx, y0, y1, { R, ra: Math.min(k.ra, k.T * 0.62, (y1 - y0) * 0.24), back: Math.min(k.T * 0.96, R * 0.78) })
  return blob === 'foot' ? flipX(d, cx) : turn(d, cx, (y0 + y1) / 2)
}
export const FIG = (k: Kit) => Math.max(k.r * 1.12, k.T * 0.96 + k.r * 0.34)
/** How wide the bowls of the 3 are, from their axis. */
export const BOW = (k: Kit) => FIG(k) * (1.24 - (k.wide - 1) * 0.2)
/** Two bowls whose tips meet at the waist. */
export const bows = (k: Kit) => { const R = BOW(k), y = k.H * 0.54, x = R * 1.08; return [belly(k, x, y - k.t, k.H, 'top', R), belly(k, x, 0, y, 'foot', R * 1.08)] }
/** Lining figures, as tall as the capitals. */
export const FIGURES: Record<string, Make> = {
  zero: (k0) => { const k = fine(k0); const R = k.r * 0.96, back = Math.min(k.T * 0.96, R * 0.9), x = R + GAP(k, R, back), l = drop(k, R, 0, k.H, { R, back }); return of('round', 'round', l, turn(drop(k, x, 0, k.H, { R, back }), x, k.xh)) },
  one: (k) => { const x = k.r; return of('open', 'open', cap(k, x, 'flat', 'flat'), spur(k, x, k.H, -1, -1), spur(k, x, 0, -1, 1, k.r / 2), spur(k, x + k.T, 0, 1, 1, k.r / 2)) },
  two: (k) => of('round', 'open', flipX(half(k), SPAN(k)), flipY(half(k), k.xh), heel(k), corner(k, SPAN(k) * 2, 0, -1, 1, SPAN(k), k.r, true)),
  three: (k) => of('open', 'round', ...bows(k)),
  four: (k) => { const x = k.S + k.r * 0.55, y = k.r * 0.75; return of('stem', 'open', stem(k, 0, y, k.H, 'flat', 'left'), bar(k, 0, x + 6, y), spur(k, x + k.S, y + k.S, 1, -1, k.r * 0.5, false, k.r), stem(k, x, 0, k.H, 'left', 'cup')) },
  five: (k) => { const R = FIG(k) * 1.06, y = k.H * 0.6, x = Math.max(k.T + k.r * 0.5, R * 0.95); return of('stem', 'round', cap(k, 0, 'flat', 'flat', y - k.t), spur(k, k.T, y - k.t, 1, 1, x - k.T + 6, true, k.r * 0.7), corner(k, x + R * 0.8, k.H, -1, -1, x + R * 0.8 - k.T, k.r * 0.72, true), belly(k, x, 0, y, 'foot', R)) },
  six: (k) => of('round', 'round', ...six(k)),
  seven: (k) => { const x = HOOK(k); return of('open', 'stem', corner(k, 0, k.H, 1, -1, x / 2, k.r), spur(k, x, k.H, -1, -1, x / 2 + 6, true, k.r), cap(k, x, 'left', 'flat')) },
  eight: (k0) => { const k = fine(k0); const w = BOWL(k), x = w + SLIT(k); return of('round', 'round', c(k, w, k.xh - 1), b(k, x, k.xh - 1), c(k, w, 1), b(k, x, 1)) },
  nine: (k) => of('round', 'round', ...six(k).map((s) => turn(s, BOWL(k) + (GAP(k, k.r, BACK(k)) * k.wide) / 2, k.xh))),
}
