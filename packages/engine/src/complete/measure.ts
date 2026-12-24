import { type Contour, clamp, deg, mapContour, skewX } from '../geometry'
import { type Ink, type Span, column, inkOf, median, row, steps, wide } from './scan'

/** What a master's drawn letters say by themselves, in font units (slant in degrees). Only what could be read. */
export type Measures = Partial<{
  xHeight: number
  capHeight: number
  ascender: number
  descender: number
  /** upright stem of the lowercase and of the capitals */
  stem: number
  capStem: number
  /** thin horizontal stroke: top of the o (or O), else the bar of the H */
  thin: number
  bar: number
  contrast: number
  /** angle of the thinnest point of the round letter, 0 = vertical axis */
  stress: number
  /** 0 = ellipse, 1 = the squarest the engine draws */
  squareness: number
  overshoot: number
  slant: number
  nWidth: number
  oWidth: number
  HWidth: number
  OWidth: number
  serifs: boolean
  /** the serifs join their stem in a curve, as in a book roman; a slab or a didone meets it dry */
  curvedFeet: boolean
  roundEnds: boolean
  /** gap of the c or the e over their height */
  aperture: number
  /** left and right sidebearings of the straight and of the round letters */
  stemSide: number
  roundSide: number
}>
export type Letter = { contours: Contour[]; advance: number }
export type Letters = Record<string, Letter>

const upright = (l: Letter, slant: number): Letter => (slant ? { ...l, contours: l.contours.map((c) => mapContour(c, skewX(-slant))) } : l)
export const straighten = (ls: Letters, slant: number): Letters => Object.fromEntries(Object.entries(ls).map(([n, l]) => [n, upright(l, slant)]))

const STEMMED: [string, number, number][] = [['H', 0.14, 0.4], ['h', 0.14, 0.7], ['l', 0.2, 0.8], ['I', 0.2, 0.8], ['n', 0.14, 0.5], ['b', 0.62, 0.86], ['k', 0.62, 0.86], ['p', 0.08, 0.2], ['m', 0.14, 0.5], ['u', 0.5, 0.86]]
/** Lean of the first straight stem found, from the middle of its ink at several heights. */
export const leanOf = (ls: Letters): number | undefined => {
  for (const [name, a, b] of STEMMED) {
    if (!ls[name]?.contours.length) continue
    const k = inkOf(ls[name].contours), h = k.box.yMax - k.box.yMin
    const mids = steps(k.box.yMin + h * a, k.box.yMin + h * b, 9).flatMap((y) => { const s = row(k, y)[0]; return s ? [[y, (s[0] + s[1]) / 2]] : [] })
    if (mids.length < 7) continue
    const my = mids.reduce((s, m) => s + m[0], 0) / mids.length, mx = mids.reduce((s, m) => s + m[1], 0) / mids.length
    const slope = mids.reduce((s, [y, x]) => s + (y - my) * (x - mx), 0) / mids.reduce((s, [y]) => s + (y - my) ** 2, 0)
    if (Math.max(...mids.map(([y, x]) => Math.abs(x - mx - slope * (y - my)))) > h * 0.03) continue
    const lean = deg(Math.atan(slope))
    return Math.abs(lean) < 0.4 ? 0 : lean
  }
}

/** Stem thickness; a stem that flares counts with the ink of its ends, but not a serif. */
const stemOf = (k: Ink, a: number, b: number) => {
  const at = (lo: number) => steps(k.box.yMin + (k.box.yMax - k.box.yMin) * lo, k.box.yMin + (k.box.yMax - k.box.yMin) * b, 9).flatMap((y) => row(k, y).slice(0, 1).map(wide)), mid = median(at(a)), foot = footOf(k), all = at(0.04)
  // another stroke meets the stem there: only its middle counts
  return foot.slab || foot.round || Math.max(...all) > mid * 1.7 ? mid : clamp(all.reduce((s, v) => s + v, 0) / all.length, mid, mid * 1.2)
}

type Round = { thin: number; side: number; stress: number; squareness: number }
/** Reads a closed bowl by rays from its centre. */
const roundOf = (k: Ink): Round | null => {
  const { xMin, xMax, yMin, yMax } = k.box, cx = (xMin + xMax) / 2, cy = (yMin + yMax) / 2, h = yMax - yMin
  const sides = row(k, cy), caps = column(k, cx)
  if (sides.length !== 2 || caps.length !== 2) return null
  const thinAt = (sx: number, top: boolean): Span | undefined => { const s = column(k, sx); return s.length === 2 ? s[top ? 1 : 0] : undefined }
  // the thinnest place along the top and the bottom says where the axis leans
  const w = xMax - xMin, find = (top: boolean) => steps(cx - w * 0.2, cx + w * 0.2, 21).flatMap((x) => { const s = thinAt(x, top); return s ? [{ x, t: wide(s) }] : [] }).sort((a, b) => a.t - b.t || Math.abs(a.x - cx) - Math.abs(b.x - cx))[0]
  const t = find(true), b = find(false), rx = w / 2, ry = h / 2
  // where the outline crosses the diagonal of its box: 0.7071 for an ellipse
  const m = steps(0.6, 1, 81).map((q) => { const s = row(k, cy + ry * q)[0], r = row(k, cy + ry * q).at(-1); return s && r ? { q, far: (r[1] - s[0]) / (2 * rx) } : { q, far: 0 } }).find((v) => v.far <= v.q)?.q ?? 0.7071
  return {
    thin: (wide(caps[0]) + wide(caps[1])) / 2,
    side: (wide(sides[0]) + wide(sides[1])) / 2,
    stress: t && b ? clamp(deg(Math.atan2(t.x - b.x, h)), -45, 45) : 0,
    squareness: clamp(((8 * m - 4) / 3 - 0.5523) / (0.8 - 0.5523), 0, 1),
  }
}

/** Foot of a stem against its middle: slabs jump, flares grow, round ends shrink. */
const footOf = (k: Ink) => {
  const h = k.box.yMax - k.box.yMin, spans = (y: number) => row(k, k.box.yMin + y), at = (y: number) => { const s = spans(y)[0]; return s ? wide(s) : 0 }
  const mid = at(h * 0.32), foot = Math.max(at(h * 0.015), at(h * 0.03)), half = steps(h * 0.02, h * 0.26, 25).find((y) => at(y) < mid + (foot - mid) / 2) ?? h
  // height over which the foot narrows to the stem, in stems: 0.26 and up in romans, under 0.03 in slabs and didones
  const under = (t: number) => steps(h * 0.015, h * 0.3, 120).find((y) => at(y) < mid + (foot - mid) * t) ?? 0
  return { curved: under(0.1) - under(0.8) > mid * 0.12, slab: foot > mid * 1.25 && half < h * 0.22 && at(half + h * 0.05) < mid + (foot - mid) * 0.3, round: spans(h * 0.004).length === spans(h * 0.32).length && at(h * 0.004) < mid * 0.72 && at(mid * 0.25) > mid * 0.8 }
}

const def = (n: number | undefined) => n !== undefined && Number.isFinite(n)
/** Measures of one master's drawn letters. `lean` = slant already read elsewhere. */
export const measure = (seen: Letters, lean = leanOf(seen)): Measures => {
  const ls = straighten(seen, lean ?? 0), k = Object.fromEntries(Object.entries(ls).filter(([, l]) => l.contours.length).map(([n, l]) => [n, inkOf(l.contours)])) as Record<string, Ink | undefined>
  const first = (...names: string[]) => names.map((n) => k[n]).find(Boolean)
  const topAt = (q: Ink | undefined, y: number) => { const s = q && row(q, y)[0]; return s ? column(q, (s[0] + s[1]) / 2).at(-1)?.[1] : undefined }
  const straight = first('n', 'm', 'r', 'p', 'u', 'i'), o = k.o && roundOf(k.o), O = k.O && roundOf(k.O), H = first('H', 'I', 'E', 'F', 'L', 'T')
  const cup = straight === k.u, xHeight = topAt(straight, cup ? 340 : 90) ?? (k.o ? k.o.box.yMax + k.o.box.yMin : undefined)
  const capHeight = H?.box.yMax ?? (k.O ? k.O.box.yMax + k.O.box.yMin : undefined)
  const tall = first('h', 'l', 'b', 'd', 'k'), deep = first('p', 'q')
  const stem = straight ? (cup ? stemOf(straight, 0.6, 0.85) : straight === k.p ? stemOf(straight, 0.08, 0.24) : stemOf(straight, 0.18, 0.42)) : tall ? (tall === k.h || tall === k.l ? stemOf(tall, 0.15, 0.4) : stemOf(tall, 0.78, 0.93)) : o?.side, capStem = H ? stemOf(H, 0.18, 0.4) : O?.side
  const bar = k.H && (() => { const s = column(k.H!, (k.H!.box.xMin + k.H!.box.xMax) / 2); return s.length === 1 ? wide(s[0]) : undefined })()
  const thin = o?.thin ?? O?.thin ?? bar, foot = straight ?? tall ?? H
  // a stem whose foot is its own: in u b d E L a bowl or an arm leaves it there
  const free = first('n', 'm', 'r', 'p', 'i', 'h', 'l', 'k', 'H', 'I', 'F', 'T')
  const over = k.o && xHeight && straight ? (k.o.box.yMax - xHeight) / xHeight : k.O && capHeight && H ? (k.O.box.yMax - capHeight) / capHeight : undefined
  const open = first('c', 'e'), gap = open && (() => { const s = column(open, open.box.xMax - (open.box.xMax - open.box.xMin) * 0.12); return s.length >= 2 ? (s[1][0] - s[0][1]) / (open.box.yMax - open.box.yMin) : undefined })()
  const side = (n: string) => (ls[n] && k[n] ? (k[n]!.box.xMin + ls[n].advance - k[n]!.box.xMax) / 2 : undefined), across = (n: string) => (k[n] ? k[n]!.box.xMax - k[n]!.box.xMin : undefined)
  const out: Measures = {
    xHeight, capHeight, ascender: tall && topAt(tall, 90), descender: deep?.box.yMin, stem, capStem, thin, bar,
    contrast: thin && (stem || capStem) ? clamp(1 - thin / (stem ?? capStem)!, 0, 1) : undefined,
    stress: (o ?? O)?.stress, squareness: (o ?? O)?.squareness, overshoot: over, slant: lean,
    nWidth: across('n'), oWidth: across('o'), HWidth: across('H'), OWidth: across('O'),
    serifs: foot && footOf(foot).slab, curvedFeet: free && footOf(free).slab && footOf(free).curved, roundEnds: foot && footOf(foot).round, aperture: gap, stemSide: side('n') ?? side('H'), roundSide: side('o') ?? side('O'),
  }
  return Object.fromEntries(Object.entries(out).filter(([, v]) => typeof v === 'boolean' || def(v))) as Measures
}
