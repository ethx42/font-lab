/** The rest of Latin Core: marks, punctuation and symbols, cut from the same circle as the letters. */
import { type Contour, bounds, mapContour, pt } from '@lab/engine'
import { type Kit, bar, bowl, corner, crescent, dot, drop, flipX, flipY, poly, quarterTurn, shoulder, quadrant, spur, stem, tailTo, turn, wave, wedge } from './kit'
import { BOW, BOWL, bows, FIG, FIGURES, type Letter, LOWER, UPPER } from './letters'

type Make = (k: Kit) => Letter
type Side = Letter['left']
const of = (left: Side, right: Side, ...ink: Contour[]): Letter => ({ ink, left, right })
const both = (side: Side, ...ink: Contour[]) => of(side, side, ...ink)
const at = (ink: Contour[], dx: number, dy = 0, s = 1) => ink.map((c) => mapContour(c, (p) => pt(p.x * s + dx, p.y * s + dy)))
const box = (ink: Contour[]) => bounds(ink)!
/** A small copy whose stems are drawn heavier, so it keeps the colour of the line. */
const small = (k: Kit, make: Make, s: number) => make({ ...k, S: Math.min(k.S * (0.55 + 0.45 / s), k.r * 0.95), T: Math.min(k.T * (0.55 + 0.45 / s), k.r * 0.98) }).ink.map((c) => mapContour(c, (p) => pt(p.x * s, p.y * s)))
const row = (gap: number, ...parts: Contour[][]) => { let x = 0; return parts.flatMap((p) => { const b = box(p), out = at(p, x - b.xMin); x += b.xMax - b.xMin + gap; return out }) }

const DOT = (k: Kit) => k.S * 0.5 + k.r * 0.09
/** The upper dot of a colon stands on the x-height, or higher when the dots would run together. */
const UPPER_DOT = (k: Kit) => Math.max(k.xh - DOT(k), DOT(k) * 3 + k.r * 0.36)
const THIN = (k: Kit) => k.S * 0.62 + 6
const ringOf = (k: Kit, x: number, y: number, R: number, w: number) => { const c = crescent(k, x, y - R, y + R, R, w, R - w); return [c, flipX(c, x)] }
const disc = (k: Kit, x: number, y: number, R = DOT(k)) => [dot(x, y, R)]
/** The comma is the bowl of the b, small. */
const tear = (k: Kit, x: number, top: number, R = DOT(k) * 1.35) => turn(drop({ ...k, r: R, ra: R * 0.56, t: 3 }, x, top - 2 * R, top), x, top - R)
/** Two spandrels back to back: a point with hollow sides. */
const peak = (k: Kit, x: number, y: number, w: number, h = w) => [corner(k, x, y, -1, 1, w, h), corner(k, x, y, 1, 1, w, h)]

const Q = (k: Kit) => k.r * 0.5
export type MarkId = '\u0300' | '\u0301' | '\u0302' | '\u0303' | '\u0304' | '\u0306' | '\u0307' | '\u0308' | '\u030a' | '\u030b' | '\u030c' | '\u0326' | '\u0327' | '\u0328' | 'turned'
/** Marks stand on `y` (or hang from the baseline) about `x`. */
export const MARKS: Record<MarkId, (k: Kit, x: number, y: number) => Contour[]> = {
  '\u0301': (k, x, y) => [wedge(k, x - Q(k) * 0.75, y, Q(k) * 1.5, Q(k) * 1.5, THIN(k) * 0.9)],
  '\u0300': (k, x, y) => MARKS['\u0301'](k, x, y).map((c) => flipX(c, x)),
  '\u0302': (k, x, y) => peak(k, x, y, Q(k) * 1.15, Q(k) * 1.45),
  '\u030c': (k, x, y) => MARKS['\u0302'](k, x, y).map((c) => flipY(c, y + Q(k) * 0.72)),
  '\u0303': (k, x, y) => [wave(x, y + Q(k) * 0.62, Q(k) * 1.3, Q(k) * 0.8, THIN(k) * 0.42 + 8)],
  '\u0304': (k, x, y) => [bar(k, x - Q(k) * 1.15, x + Q(k) * 1.15, y + Q(k) * 0.3, 'cup', THIN(k) * 0.75)],
  '\u0306': (k, x, y) => { const R = Q(k) * 1.1; return at([flipY(quarterTurn(crescent(k, 0, -R, R, R, THIN(k) * 0.52), 0, 0), 0)], x, y + R) },
  '\u0307': (k, x, y) => disc(k, x, y + DOT(k) * 0.85, DOT(k) * 0.85),
  '\u0308': (k, x, y) => { const d = DOT(k) * 0.72, g = d + k.r * 0.11; return [...disc(k, x - g, y + d + 8, d), ...disc(k, x + g, y + d + 8, d)] },
  '\u030a': (k, x, y) => { const R = Q(k) * 0.85; return ringOf(k, x, y + R, R, Math.min(THIN(k) * 0.55, R * 0.62)) },
  '\u030b': (k, x, y) => [-0.62, 0.62].flatMap((d) => [wedge(k, x + Q(k) * (d - 0.5), y, Q(k), Q(k) * 1.5, THIN(k) * 0.62)]),
  '\u0326': (k, x) => [tear(k, x, -Q(k) * 0.35, DOT(k) * 0.95)],
  '\u0327': (k, x, y) => { const R = Q(k) * 0.85; return [flipX(crescent(k, x, -2 * R, y + 18, R, THIN(k) * 0.52), x)] },
  '\u0328': (k, x) => { const R = Q(k) * 0.85; return [crescent(k, x, -2 * R, 10, R, THIN(k) * 0.52)] },
  turned: (k, x, y) => { const R = DOT(k) * 0.95; return [turn(tear(k, x, y + 2 * R, R), x, y + R)] },
}

const HOOK = (k: Kit) => k.r * 1.72
const e = (k: Kit, x: number) => at(LOWER.e(k).ink, x)
const cut = (k: Kit, x0: number, y0: number, x1: number, y1: number, w = THIN(k) * 0.7) => poly([x0, y0], [x0 + w, y0], [x1 + w, y1], [x1, y1])
const flat = (k: Kit, x0: number, x1: number, y: number, w = THIN(k)) => bar(k, x0, x1, y - w / 2, 'flat', w)
const plus = (k: Kit, make: Make, more: (k: Kit) => Contour[]): Letter => { const l = make(k); return { ...l, ink: [...l.ink, ...more(k)] } }
const sharp = (k: Kit, T: number): Letter => {
  // an arch that leaves the stem, over the lower bowl of the 3
  const [, low] = bows(k), R = FIG(k), cx = T + k.r * 0.75, y = k.H * 0.54 - k.t, w = Math.min(k.T * 0.96, Math.min(R, (k.H - y) / 2) * 0.72)
  return of('stem', 'round', stem(k, 0, 0, k.H, 'left', 'flat', T), spur(k, T, k.H, 1, -1, k.r * 0.75 + 6, true, k.r * 0.75), flipX(crescent(k, cx, y, k.H, Math.min(R, (k.H - y) / 2), w, Math.max(4, Math.min(R, (k.H - y) / 2) - w)), cx), ...at([low], cx - BOW(k) * 1.08))
}

const slash = (k: Kit, w: number) => { const q = k.r * 0.5, h = (w + 2 * q) * 0.3, v = THIN(k) * 0.42, y = k.xh * 1.1; return poly([-q, y - h - v], [w + q, y + h - v], [w + q, y + h + v], [-q, y - h + v]) }

/** Letters the alphabet of the reference does not have. */
export const LETTERS: Record<string, Make> = {
  ı: (k) => both('stem', stem(k, 0, 0, k.xh, 'flat', 'cup')),
  ȷ: (k) => { const [, ...rest] = LOWER.j(k).ink; return of('open', 'stem', stem(k, HOOK(k), -k.xh, k.xh, 'cup', 'cup'), ...rest) },
  ß: (k) => sharp(k, k.S), ẞ: (k) => sharp(k, k.T),
  æ: (k) => { const a = LOWER.a(k).ink.slice(0, 2), x = box(a).xMax; return of('round', 'open', ...a, ...e(k, x - k.t)) }, œ: (k) => of('round', 'open', LOWER.c(k).ink[0], ...e(k, BOWL(k) + k.ra * k.wide - k.t)),
  ø: (k) => plus(k, LOWER.o, () => [cut(k, k.r * 0.2, -k.r * 0.35, BOWL(k) * 2 - k.r * 0.25, k.r * 2.35)]), Ø: (k) => plus(k, UPPER.O, () => [cut(k, k.r * 0.45, -k.r * 0.35, k.r * 1.85, k.H + k.r * 0.35)]),
  ð: (k) => { const o = LOWER.o(k).ink, x = box(o).xMax; return both('round', ...o, flipX(shoulder(k, 0, k.r, k.H, k.r * 1.3, k.S * 0.9), x / 2), flat(k, x - k.r * 1.25, x + k.r * 0.25, k.xh * 1.5, THIN(k) * 0.8)) },
  þ: (k) => of('stem', 'round', stem(k, 0, -k.xh, k.H, 'cup', 'cup'), ...LOWER.b(k).ink.slice(1)),
  Þ: (k) => of('stem', 'round', stem(k, 0, 0, k.H, 'left', 'left', k.T), ...at(UPPER.P(k).ink.slice(1), 0, -k.r)),
  ł: (k) => plus(k, LOWER.l, () => [slash(k, k.S)]), Ł: (k) => plus(k, UPPER.L, () => [slash(k, k.T)]),
  đ: (k) => { const x = BOWL(k) + k.r - 6; return plus(k, LOWER.d, () => [flat(k, x - k.r * 0.7, x + k.S + k.r * 0.3, k.xh * 1.55)]) },
  Đ: (k) => plus(k, UPPER.D, () => [flat(k, -k.r * 0.4, k.T + k.r * 0.6, k.xh)]), Ð: (k) => plus(k, UPPER.D, () => [flat(k, -k.r * 0.4, k.T + k.r * 0.6, k.xh)]),
  Æ: (k) => { const x = k.T + k.G; return of('stem', 'open', ...UPPER.A(k).ink.slice(0, 1), spur(k, x, k.xh, -1, -1), ...at(UPPER.E(k).ink, x)) },
  Œ: (k) => { const R = k.r * 1.25; return of('round', 'open', crescent(k, R, 0, k.H, R, k.T, R - k.T), ...at(UPPER.E(k).ink, R)) },
  Ħ: (k) => plus(k, UPPER.H, () => [flat(k, -k.r * 0.3, k.T * 2 + k.G + k.r * 0.3, k.H * 0.8, THIN(k) * 0.8)]), ħ: (k) => plus(k, LOWER.h, () => [flat(k, -k.r * 0.4, k.S + k.r * 0.7, k.xh * 1.55)]),
  Ŧ: (k) => plus(k, UPPER.T, () => [flat(k, k.r * 0.4, k.r * 1.6 + k.T, k.xh)]), ŧ: (k) => plus(k, LOWER.t, () => [flat(k, k.r * 0.34, k.r * 1.04 + k.S, k.r * 0.95, THIN(k) * 0.6)]),
  Ĳ: (k) => of('open', 'stem', ...row(k.r * 0.35, UPPER.I(k).ink, UPPER.J(k).ink)), ĳ: (k) => of('stem', 'stem', ...LOWER.i(k).ink, ...at([...LOWER.j(k).ink, corner(k, HOOK(k) + k.S, k.xh + k.r * 1.4, -1, -1)], k.S + k.r * 0.1)),
  ĸ: (k) => of('stem', 'open', stem(k, 0, 0, k.xh, 'flat', 'cup'), ...LOWER.k(k).ink.slice(1)),
  Ŀ: (k) => plus(k, UPPER.L, () => disc(k, k.T + k.r * 0.95, k.xh)), ŀ: (k) => of('stem', 'round', ...LOWER.l(k).ink, ...disc(k, k.S + k.r * 0.75, k.xh)),
  ŋ: (k) => { const x = k.S + k.G, n = LOWER.n(k).ink.slice(0, 2); return of('stem', 'stem', ...n, stem(k, x, -k.xh * 0.75, k.xh, 'cup'), spur(k, x, -k.xh * 0.75, -1, 1)) },
  Ŋ: (k) => { const x = k.T + k.G, n = UPPER.N(k).ink.slice(0, 2); return of('stem', 'stem', ...n, stem(k, x, -k.r, k.H, 'cup', 'flat', k.T), spur(k, x, -k.r, -1, 1)) },
  ſ: (k) => of('stem', 'open', stem(k, 0, 0, k.H, 'left', 'cup'), spur(k, k.S, k.H, 1, -1)),
}

const quote = (k: Kit, n: number, y: number, back = false) => Array.from({ length: n }, (_, i) => { const R = DOT(k) * 1.35, x = i * R * 2.05, c = tear(k, x, y, R); return back ? turn(c, x, y - R) : c })
const tick = (k: Kit, x: number) => stem(k, x, k.H - k.r * 0.75, k.H, 'left', 'cup', Math.min(THIN(k) * 1.15, k.r * 0.8))
const chevron = (k: Kit, x: number, y: number, w = k.r * 0.62) => peak(k, 0, 0, w * 0.95, w).map((c) => mapContour(c, (p) => pt(x + w - p.y, y + p.x)))
/** An angle with a hollow back: two claws that meet at the point. */
const guil = (k: Kit, n: number) => Array.from({ length: n }, (_, i) => { const w = k.r * 0.62, h = k.r * 0.66, x = i * (w * 0.72 + THIN(k) * 0.55), y = k.xh * 0.5, up = wedge(k, x, y - k.t, w, h, THIN(k) * 0.95); return [up, flipY(up, y)] }).flat()
const mirrored = (make: Make): Make => (k) => { const l = make(k), b = box(l.ink); return of(l.right, l.left, ...l.ink.map((c) => flipX(c, (b.xMin + b.xMax) / 2))) }
const inverted = (make: Make): Make => (k) => { const l = make(k), b = box(l.ink); return of(l.right, l.left, ...l.ink.map((c) => turn(c, (b.xMin + b.xMax) / 2, k.r))) }
const angle = (k: Kit): Contour[] => { const w = k.r * 1.7, h = k.r * 0.85, y = k.xh, t = Math.min(THIN(k) * 1.1, k.r * 0.52); return [poly([w, y + h], [w, y + h - t], [0, y - t / 2], [0, y + t / 2]), poly([w, y - h], [w, y - h + t], [0, y + t / 2], [0, y - t / 2])] }
const cross = (k: Kit, y = k.xh) => [flat(k, 0, k.r * 1.7, y), bar({ ...k }, 0, k.r * 1.7, 0, 'flat', THIN(k))].map((c, i) => (i ? at([quarterTurn(c, 0, 0)], k.r * 0.85 - THIN(k) / 2, y + k.r * 0.85)[0] : c))
const arrow = (k: Kit): Contour[] => { const y = k.xh, w = k.r * 0.62 + THIN(k) * 0.45; return [flat(k, w - 6, k.r * 2.4, y), ...chevron(k, 0, y, w)] }
const spinArrow = (k: Kit) => arrow(k).map((c) => quarterTurn(c, k.r * 1.2, k.xh))
const heavy = (k: Kit) => THIN(k) * 0.42 + 10
const badge = (k: Kit, make: Make, s: number, R = k.r * 1.95): Letter => { const g = small(k, make, s), b = box(g), y = k.xh; return both('round', ...ringOf({ ...k, t: heavy(k) }, R, y, R, heavy(k)), ...at(g, R - (b.xMin + b.xMax) / 2, y - (b.yMin + b.yMax) / 2)) }
const middle = (ink: Contour[]) => (box(ink).xMin + box(ink).xMax) / 2
const sup = (n: string): Make => (k) => both('round', ...at(small(k, FIGURES[n], 0.52), 0, k.H * 0.48))
const frac = (a: string, b: string): Make => (k) => both('round', ...row(k.r * 0.06, sup(a)(k).ink, [cut(k, 0, 0, k.r * 1.3, k.H)], small(k, FIGURES[b], 0.52)))
/** The zeros of a percent sign, wider in the dark weights. */
const nought = (k: Kit) => FIGURES.zero({ ...k, T: Math.min(k.T * 1.2, k.r * 0.86) }).ink.map((c) => mapContour(c, (p) => pt(p.x * 0.52, p.y * 0.52))).map((c) => mapContour(c, (p) => pt(p.x * k.wide, p.y)))
const per = (n: number): Make => (k) => both('round', ...row(k.r * 0.08, at(nought(k), 0, k.H * 0.48), [cut(k, 0, 0, k.r * 1.3, k.H)], ...Array.from({ length: n }, () => nought(k))))
const ord = (l: string): Make => (k) => { const g = at(small(k, LOWER[l], 0.62), 0, k.H - k.xh * 0.62), b = box(g); return both('round', ...g, flat(k, b.xMin, b.xMax, k.H - k.xh * 0.86, THIN(k) * 0.6)) }
const dagger = (n: number): Make => (k) => both('open', stem(k, k.r * 0.6, 0, k.H, 'left', 'cup'), ...Array.from({ length: n }, (_, i) => flat(k, 0, k.r * 1.2 + k.S, k.H * (0.7 - 0.36 * i))))
const delta: Make = (k) => { const w = k.r * 2.7, t = THIN(k) * 1.2, a = w / 2; return both('diag', poly([0, 0], [t * 0.6, 0], [a + t * 0.2, k.H], [a - t * 0.5, k.H]), poly([w, 0], [w - t * 1.7, 0], [a - t * 0.5, k.H], [a + t * 0.4, k.H]), flat(k, t * 0.2, w - t * 0.4, t * 0.3, t * 0.6)) }

export const SIGNS: Record<string, Make> = {
  '.': (k) => both('round', ...disc(k, 0, DOT(k))), ',': (k) => both('round', tear(k, 0, DOT(k) * 1.7)), ':': (k) => both('stem', ...disc(k, 0, DOT(k)), ...disc(k, 0, UPPER_DOT(k))),
  ';': (k) => both('stem', tear(k, 0, DOT(k) * 1.7), ...disc(k, 0, UPPER_DOT(k))), '…': (k) => both('round', ...[0, 1, 2].flatMap((i) => disc(k, i * (DOT(k) * 2 + k.r * 0.4), DOT(k)))),
  '·': (k) => both('round', ...disc(k, 0, k.xh * 0.5)), '•': (k) => both('round', ...disc(k, 0, k.xh * 0.75, k.r * 0.75)),
  '!': (k) => { const y = DOT(k) * 2 + k.r * 0.32, low = box([stem(k, 0, 0, k.H, 'left', 'cup')]).yMin; return both('stem', stem(k, 0, y - low, k.H, 'left', 'cup'), ...disc(k, k.S / 2, DOT(k))) }, '¡': (k) => inverted(SIGNS['!'])(k),
  '?': (k) => { const g = flipX(UPPER.S(k).ink[0], 0), b = box([g]), x = b.xMin + k.r * 0.55; return both('round', g, ...disc(k, x, DOT(k))) }, '¿': (k) => inverted(SIGNS['?'])(k),
  "'": (k) => both('round', tick(k, 0)), '"': (k) => both('round', tick(k, 0), tick(k, THIN(k) * 1.15 + k.r * 0.3)),
  '’': (k) => both('round', ...quote(k, 1, k.H)), '‘': (k) => both('round', ...quote(k, 1, k.H, true)), '“': (k) => both('round', ...quote(k, 2, k.H, true)), '”': (k) => both('round', ...quote(k, 2, k.H)),
  '‚': (k) => both('round', ...quote(k, 1, DOT(k) * 1.7)), '„': (k) => both('round', ...quote(k, 2, DOT(k) * 1.7)),
  '‹': (k) => both('open', ...guil(k, 1)), '«': (k) => both('open', ...guil(k, 2)), '›': mirrored((k) => both('open', ...guil(k, 1))), '»': mirrored((k) => both('open', ...guil(k, 2))),
  '-': (k) => both('round', bar(k, 0, k.r * 1.1, k.r - THIN(k) / 2, 'cup', THIN(k))), '–': (k) => both('round', bar(k, 0, k.r * 2.4, k.r - THIN(k) / 2, 'cup', THIN(k))), '—': (k) => both('round', bar(k, 0, k.r * 4.2, k.r - THIN(k) / 2, 'cup', THIN(k))),
  _: (k) => both('none', flat(k, 0, k.r * 2.5, -k.r * 0.6, THIN(k) * 0.8)), '/': (k) => both('diag', cut(k, 0, -k.r * 0.4, k.r * 1.6, k.H + k.r * 0.2, THIN(k))), '\\': mirrored((k) => SIGNS['/'](k)),
  '|': (k) => both('stem', stem(k, 0, -k.r, k.H + k.r * 0.6, 'cup', 'cup', THIN(k))), '¦': (k) => both('stem', stem(k, 0, -k.r, k.r * 1.55, 'cup', 'flat', THIN(k)), stem(k, 0, k.r * 2.05, k.H + k.r * 0.6, 'flat', 'cup', THIN(k))),
  '(': (k) => { const w = k.S * 0.85, R = Math.max(k.r * 1.1, w + k.r * 0.5); return of('round', 'open', crescent(k, R, -k.r * 0.7, k.H + k.r * 0.4, R, w, R - w)) }, ')': mirrored((k) => SIGNS['('](k)),
  '[': (k) => of('stem', 'open', stem(k, 0, -k.r * 0.7, k.H + k.r * 0.4, 'flat', 'flat', k.S * 0.85), spur(k, k.S * 0.85, k.H + k.r * 0.4, 1, -1, k.r * 0.9), spur(k, k.S * 0.85, -k.r * 0.7, 1, 1, k.r * 0.9)), ']': mirrored((k) => SIGNS['['](k)),
  '{': (k) => { const x = k.r * 0.6, w = k.S * 0.85, y = k.r * 1.85; return of('open', 'open', stem(k, x, -k.r * 0.7, k.H + k.r * 0.4, 'flat', 'flat', w), spur(k, x + w, k.H + k.r * 0.4, 1, -1, k.r * 0.75), spur(k, x + w, -k.r * 0.7, 1, 1, k.r * 0.75), spur(k, x, y, -1, 1, x), spur(k, x, y, -1, -1, x)) }, '}': mirrored((k) => SIGNS['{'](k)),
  '*': (k) => { const s = k.r * 0.72, y = k.H - s; return both('open', ...peak(k, s, y, s), ...peak(k, s, y, s).map((c) => flipY(c, y))) },
  '+': (k) => both('round', ...cross(k)), '−': (k) => both('round', flat(k, 0, k.r * 1.7, k.xh)), '=': (k) => { const g = k.r * 0.16 + THIN(k) * 0.55; return both('round', flat(k, 0, k.r * 1.7, k.xh + g), flat(k, 0, k.r * 1.7, k.xh - g)) },
  '±': (k) => both('round', ...cross(k, k.xh * 1.12), flat(k, 0, k.r * 1.7, k.xh * 1.12 - k.r * 1.07 - THIN(k) / 2)), '÷': (k) => { const x = k.r * 0.85, d = DOT(k) * 0.85, g = THIN(k) / 2 + d + k.r * 0.12; return both('round', flat(k, 0, x * 2, k.xh), ...disc(k, x, k.xh + g, d), ...disc(k, x, k.xh - g, d)) },
  '×': (k) => { const w = k.r * 0.72, y = k.xh, a = wedge(k, w - k.t, y - k.t, w, w, THIN(k) * 1.1), b = flipX(a, w); return both('open', a, b, flipY(a, y), flipY(b, y)) },
  '≈': (k) => both('open', ...[0.72, 1.28].flatMap((y) => at(MARKS['\u0303'](k, 0, 0), 0, k.xh * y - k.r * 0.46, 1.5))),
  '≠': (k) => both('round', ...SIGNS['='](k).ink, cut(k, k.r * 0.45 - THIN(k) * 0.3, k.xh - k.r * 1.05, k.r * 1.25 - THIN(k) * 0.3, k.xh + k.r * 1.05, THIN(k) * 0.6)),
  '≤': (k) => { const g = at(angle(k), 0, k.r * 0.25); return both('diag', ...g, flat(k, 0, k.r * 1.7, box(g).yMin - k.r * 0.16 - THIN(k) * 0.4, THIN(k) * 0.8)) }, '≥': mirrored((k) => SIGNS['≤'](k)),
  '<': (k) => both('diag', ...angle(k)), '>': mirrored((k) => both('diag', ...angle(k))), '¬': (k) => both('round', flat(k, 0, k.r * 1.7, k.xh), stem(k, k.r * 1.7 - THIN(k), k.r * 1.2, k.xh, 'left', 'flat', THIN(k))),
  '^': (k) => both('open', ...peak(k, k.r * 0.8, k.H - k.r * 1.1, k.r * 0.8, k.r * 1.1)), '~': (k) => both('open', ...at(MARKS['\u0303'](k, 0, 0), 0, k.xh * 0.8, 1.5)),
  '#': (k) => { const x = k.r * 0.45, z = x + THIN(k) + k.r * 0.6; return both('round', stem(k, x, 0, k.H, 'cup', 'cup', THIN(k)), stem(k, z, 0, k.H, 'cup', 'cup', THIN(k)), flat(k, 0, z + THIN(k) + x, k.H * 0.66, THIN(k) * 0.85), flat(k, 0, z + THIN(k) + x, k.H * 0.34, THIN(k) * 0.85)) },
  // one thin bar behind the S: it never fills the counters
  $: (k) => { const s = UPPER.S(k), w = THIN(k) * 0.32; return { ...s, ink: [...s.ink, stem(k, middle(s.ink) - w / 2, -k.r * 0.55, k.H + k.r * 0.55, 'flat', 'flat', w)] } },
  // two bowls that meet the bar of a t: an Et
  '&': (k) => { const g = mirrored(FIGURES.three)(k).ink, b = box(g), y = k.H * 0.54 - k.t / 2, x = b.xMax + k.r * 0.3, w = THIN(k), reach = x - b.xMin - BOW(k) * 1.08 + 14; return of('round', 'open', ...g, stem(k, x, 0, k.xh * 1.5, 'cup', 'left'), ...([1, -1] as const).map((s) => spur({ ...k, t: k.t / 2 }, x, y, -1, s, reach, true, k.r * 0.36)), bar(k, x - 10, x + 10, y - 2, 'flat', 4), bar(k, x + k.S - 6, x + k.S + k.r * 0.42, y - w / 2, 'cup', w)) },
  '%': per(1), '‰': per(2), '@': (k) => { const R = k.r * 2.05, w = heavy(k), y = k.xh, g = small(k, LOWER.a, 0.85), b = box(g), dx = R + k.r * 0.07 - (b.xMin + b.xMax) / 2, dy = y - (b.yMin + b.yMax) / 2; return both('round', crescent(k, R, y - R, y + R, R, w, R - w), quadrant(R - 2, y + R, R + 2, w, k.t), tailTo(k, R * 2, y, b.xMax + dx - 12, dy, w), ...at(g, dx, dy)) }, '©': (k) => badge(k, UPPER.C, 0.5), '®': (k) => { const g = badge(k, UPPER.R, 0.5).ink; return both('round', ...at(g, 0, k.H * 0.38, 0.62)) },
  '™': (k) => both('open', ...at(row(k.r * 0.2, small(k, UPPER.T, 0.48), small(k, UPPER.M, 0.48)), 0, k.H * 0.52)), ª: ord('a'), º: ord('o'), '°': (k) => { const R = k.r * 0.6; return both('round', ...ringOf(k, R, k.H - R, R, THIN(k) * 0.58)) },
  '§': (k) => { const s = small(k, UPPER.S, 0.72); return both('round', ...at(s, 0, k.H * 0.28), ...at(s, 0, k.H * 0.28 - k.xh * 0.72)) }, '¶': (k) => { const x = k.r * 1.1, R = Math.min(k.r, k.r * 0.72 + k.S * 0.42); return of('round', 'stem', bowl(x, k.H, R, x + THIN(k) + k.r * 0.3 + 6), stem(k, x, -k.r * 0.5, k.H, 'cup', 'flat', THIN(k)), stem(k, x + THIN(k) + k.r * 0.3, -k.r * 0.5, k.H, 'cup', 'flat', THIN(k))) },
  '£': (k) => { const x = k.r * 0.45; return both('open', ...at(UPPER.L(k).ink.slice(1), x), stem(k, x, 0, k.H, 'flat', 'cup', k.T), spur(k, x + k.T, k.H, 1, -1), spur(k, x, 0, -1, 1, x + 6, false, k.r * 0.6), flat(k, 0, x + k.T + k.r * 0.7, k.xh)) },
  '¥': (k) => { const x = (k.T + k.G) / 2, a = x - k.r * 0.55, z = x + k.T + k.r * 0.55; return plus(k, UPPER.Y, () => [flat(k, a, z, k.r * 0.88, THIN(k) * 0.6), flat(k, a, z, k.r * 0.24, THIN(k) * 0.6)]) }, '€': (k) => plus(k, UPPER.C, () => [1.15, 0.85].map((y) => flat(k, -k.r * 0.35, k.r * 1.4, k.xh * y + (y > 1 ? 1 : -1) * THIN(k) * 0.12, THIN(k) * 0.62))),
  '¢': (k) => { const c = LOWER.c(k), x = k.r - THIN(k) * 0.35; return { ...c, ink: [...c.ink, stem(k, x, -k.r * 0.5, k.xh + k.r * 0.5, 'left', 'left', THIN(k) * 0.7)] } }, ƒ: (k) => { const l = LOWER.f(k); return { ...l, ink: [...l.ink.slice(1), stem(k, k.r * 0.83, -k.r, k.H + k.S, 'cup', 'cup'), spur(k, k.r * 0.83, -k.r, -1, 1)] } },
  '¤': (k) => { const R = k.r * 0.85, y = k.xh, c = R + k.r * 0.1; return both('round', ...ringOf(k, c, y, R, THIN(k) * 0.8), ...([1, -1] as const).flatMap((a) => ([1, -1] as const).map((b) => corner(k, c + a * R * 1.12, y + b * R * 1.12, -a as 1 | -1, -b as 1 | -1, R * 0.7)))) },
  µ: (k) => { const [, ...rest] = LOWER.u(k).ink; return both('stem', stem(k, 0, -k.xh * 0.9, k.xh, 'left', 'left'), ...rest) }, '†': dagger(1), '‡': dagger(2),
  '¹': sup('one'), '²': sup('two'), '³': sup('three'), '⁄': (k) => both('none', cut(k, 0, 0, k.r * 1.3, k.H)), '¼': frac('one', 'four'), '½': frac('one', 'two'), '¾': frac('three', 'four'),
  '←': (k) => both('open', ...arrow(k)), '→': mirrored((k) => both('open', ...arrow(k))), '↑': (k) => both('open', ...spinArrow(k)), '↓': (k) => both('open', ...spinArrow(k).map((c) => flipY(c, k.xh))), '↔': (k) => { const a = arrow(k), x = k.r * 1.5; return both('open', ...a, ...a.map((c) => flipX(c, x))) },
  Δ: delta, '∆': delta,
}
const loose: [string, MarkId][] = [['`', '\u0300'], ['´', '\u0301'], ['ˆ', '\u0302'], ['ˇ', '\u030c'], ['˜', '\u0303'], ['¯', '\u0304'], ['˘', '\u0306'], ['˙', '\u0307'], ['¨', '\u0308'], ['˚', '\u030a'], ['˝', '\u030b'], ['¸', '\u0327'], ['˛', '\u0328']]
for (const [ch, id] of loose) SIGNS[ch] = (k) => both('round', ...MARKS[id](k, 0, k.xh + k.r * 0.3))

const TALL = 'bdhklĥ', PLAIN: Record<string, string> = { i: 'ı', j: 'ȷ' }
/** A letter with its marks, spaced like the letter alone. `rise`: how far the mark reaches past its sides. */
/** A stem ends flat under a mark, where its spike would read as a second accent, and a foot over one, so the two never fuse. */
export const trimOf = (base: string, marks: string[]) => {
  const under = (m: string) => '\u0326\u0327\u0328'.includes(m), low = marks.some(under) && 'tTuU'.includes(base), high = marks.some((m) => !under(m)) && !'lLgtfT'.includes(base)
  if (!low && !high) return undefined
  return (k: Kit, ink: Contour[]) => {
    const foot = 'tT'.includes(base) ? k.r * 0.12 : 0, over = !high ? Infinity : base !== base.toLowerCase() || TALL.includes(base) ? k.H : k.xh
    return ink.map((c) => mapContour(c, (p) => pt(p.x, low && p.y < foot ? 0 : Math.min(p.y, over))))
  }
}
export const accented = (ch: string, base: string, marks: string[], from: Make): Make => (k) => {
  const raw = from(k), l = { ...raw, ink: trimOf(base, marks)?.(k, raw.ink) ?? raw.ink }
  const b = box(l.ink), up = base !== base.toLowerCase(), gap = k.r * (up ? 0.22 : 0.3)
  if ('ďľťĽ'.includes(ch)) return { ...l, ink: [...l.ink, tear(k, (ch === 'Ľ' ? k.T : ch === 'ť' ? b.xMax - DOT(k) * 1.2 : b.xMax) + DOT(k) * 1.5, k.H, DOT(k) * 1.05)] }
  const top = up || TALL.includes(base) ? k.H : k.xh
  const x = base === 'L' ? k.T + k.r * 0.45 : base === 'l' ? k.S + k.r * 0.05 : 'gdq'.includes(base) ? BOWL(k) : base === 'r' ? k.S + k.r * 0.5 : base === 'h' ? k.S + k.G : (b.xMin + b.xMax) / 2
  const below = base === 't' || base === 'T' ? (base === 't' ? k.r * 0.69 + k.S * 0.8 : k.r + k.T / 2) : 'nN'.includes(base) ? Math.min(x, (up ? k.T : k.S) + k.G - DOT(k) * 0.95 - k.r * 0.24) : base === 'c' ? BOWL(k) : base === 'C' ? k.r * 1.25 : base === 'S' ? (b.xMin + b.xMax) / 2 + Math.max(k.T * 0.3, k.r * 0.22) : x, tail = 'AEaeuUIi'.includes(base) ? (base === 'I' || base === 'i' ? x : b.xMax - k.r * (base === 'u' || base === 'U' ? 0.2 : 0.6)) : x
  const spiked = base !== 'l' && b.yMax > top + 10
  const high = base === 'l' ? k.r * 0.75 : 0
  const extra = marks.flatMap((m) => (ch === 'ģ' ? MARKS.turned(k, x, top + gap) : m === '\u0326' || (m === '\u0327' && !'CcSsTtŢţ'.includes(base)) ? MARKS['\u0326'](k, below, 0) : m === '\u0327' ? MARKS[m](k, below, base === 'S' ? -4 : 0) : m === '\u0328' ? MARKS[m](k, tail, 0) : MARKS[m as MarkId](m === '\u0308' && base === 'i' ? { ...k, S: k.S * 0.66 } : k, x + (spiked && '\u0308\u0303\u030a\u030b\u0304\u0306'.includes(m) ? k.S * 0.25 : 0), top + gap + high + (spiked && '\u0308\u0303'.includes(m) ? k.r * 0.16 : 0))))
  // spaced like the letter alone, unless the mark would run into the one next to it
  const m = box(extra), air = k.r * 0.4, hold = marks.includes('\u0326') || base === 'l' ? 0.3 : 0.7, [s0, s1] = raw.span ?? [b.xMin, b.xMax]
  return { ...l, span: [Math.min(s0, m.xMin + air * (l.left === 'stem' ? hold : -0.2)), Math.max(s1, m.xMax - air * (l.right === 'stem' ? hold : -0.2))], ink: [...l.ink, ...extra] }
}
export const plainOf = (base: string) => PLAIN[base] ?? base
