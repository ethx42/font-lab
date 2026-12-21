import { type Contour, type Pt, mapContour, rad } from '../../geometry'
import { type Fx, type Box, pt, path, loop, seg, hair, facet, arc, ring, stem, dia, spur, top, bot, out, mul } from './kit'
import type { Draw } from './letters'
import { a_, o_ } from './letters'

const only = (...ix: number[]) => (i: number) => ix.includes(i)
const move = (cs: Contour[], dx: number, dy: number) => cs.map((c) => mapContour(c, (p) => pt(p.x + dx, p.y + dy)))
/** 180° turn about c: keeps the nib logic (a rotated nib stroke is still drawn at θ). */
const turn = (cs: Contour[], c: Pt) => cs.map((k) => mapContour(k, (p) => pt(2 * c.x - p.x, 2 * c.y - p.y)))
const flagTR = (f: Fx, x: number, y: number) => {
  const e = spur(f)
  return [pt(x + e * 0.15, y - e * 1.05), pt(x - e * 0.85, y)]
}

/** Half height of a diamond of size s (vertical reach of nib + perpendicular drag). */
export const diaH = (f: Fx, s = 0.72) => ((Math.cos(rad(f.th)) * s + Math.sin(rad(f.th))) * f.W) / 2
const dot = (f: Fx, x: number, y: number, s = 0.72) => dia(f, pt(x, y + diaH(f, s)), s)

// ---- figures (lining, cap height) ----------------------------------------------------------

const gF = (f: Fx) => f.S + f.w(f.ch * 0.3)
const fbox = (f: Fx, x0: number, x1: number, yb = bot(f, -f.os), yt = top(f, f.ch + f.os)): Box => ({ x0, x1, yb, yt })
const fig = (f: Fx, cs: Contour[], body?: [number, number]) => out(f, cs, 'round', 'round', { body })

export const zero: Draw = (f) => fig(f, loop(f, ring(f, fbox(f, 0, gF(f))), only(0, 5, 6, 11)))
export const one: Draw = (f) => fig(f, [...stem(f, 0, 0, f.ch), ...hair(f, pt(0, f.ch * 0.9), pt(-f.C * 0.45, f.ch * 0.7), f.hair * 1.2)], [-f.S / 2 - f.C * 0.25, f.S / 2 + f.C * 0.25])
export const two: Draw = (f) => {
  const g = gF(f), e = spur(f), yt = top(f, f.ch + f.os), yb = bot(f, 0)
  const A = pt(0, f.ch * 0.74), C = pt(g, yt), B = pt(g, f.ch * 0.6)
  return fig(f, path(f, [pt(-e * 0.6, f.ch * 0.74 + e * 0.7), A, ...facet(f, A, C, B, 0.35), B, pt(0, yb), pt(g, yb - f.S * 0.08), pt(g + e * 0.6, yb + e * 0.8)], only(5)))
}
export const three: Draw = (f) => {
  const g = gF(f), e = spur(f), yt = top(f, f.ch + f.os), yb = bot(f, -f.os), ym = f.ch * 0.52
  const up = path(f, [pt(-e * 0.5, yt - e * 0.7), pt(0, yt), ...facet(f, pt(0, yt), pt(g * 0.9, yt), pt(g * 0.9, (yt + ym) / 2), 0.4), pt(g * 0.9, (yt + ym) / 2), pt(g * 0.35, ym)])
  const lo = path(f, [pt(g * 0.35, ym), ...facet(f, pt(g * 0.35, ym), pt(g, ym), pt(g, (ym + yb) / 2), 0.45), pt(g, (ym + yb) / 2), ...facet(f, pt(g, (ym + yb) / 2), pt(g, yb), pt(g / 2, yb), 0.5), pt(g / 2, yb), pt(0, yb), pt(-e * 0.3, yb + e)], only(2, 3))
  return fig(f, [...up, ...lo])
}
export const four: Draw = (f) => {
  const g = gF(f), xs = g * 0.78, yt = top(f, f.ch)
  return fig(f, [...stem(f, xs, 0, f.ch, false), ...path(f, [pt(xs, yt), pt(0, f.ch * 0.3)]), ...seg(f, pt(-f.S * 0.1, f.ch * 0.3), pt(g + f.S * 0.4, f.ch * 0.32))])
}
export const five: Draw = (f) => {
  const g = gF(f), e = spur(f), yt = top(f, f.ch), yb = bot(f, -f.os), ym = f.ch * 0.56
  const topBar = path(f, [pt(0, yt), pt(g * 0.95, yt + f.S * 0.1), pt(g * 0.95 + e * 0.6, yt - e * 0.8)])
  const bowl = path(f, [pt(0, yt), pt(0, ym), ...facet(f, pt(0, ym), pt(g, ym), pt(g, (ym + yb) / 2), 0.45), pt(g, (ym + yb) / 2), ...facet(f, pt(g, (ym + yb) / 2), pt(g, yb), pt(g / 2, yb), 0.5), pt(g / 2, yb), pt(0, yb), pt(-e * 0.3, yb + e)], only(0, 3, 4))
  return fig(f, [...topBar, ...bowl])
}
const sixPts = (f: Fx) => {
  const g = gF(f), b = fbox(f, 0, g)
  const [p0, p1] = flagTR(f, g, b.yt)
  const yk = f.ch * 0.58
  const outer = arc(f, { ...b, xm: p1.x / 2 }, 'T', 'B', false)
  const lower = [...facet(f, outer[outer.length - 1], pt(g, b.yb), pt(g, (yk + b.yb) / 2), 0.45), pt(g, (yk + b.yb) / 2), ...facet(f, pt(g, (yk + b.yb) / 2), pt(g, yk), pt(g / 2, yk), 0.45), pt(g / 2, yk), pt(f.S * 0.3, f.ch * 0.42)]
  return path(f, [p0, p1, ...outer, ...lower], only(4, 5, 10, 11))
}
export const six: Draw = (f) => fig(f, sixPts(f))
export const nine: Draw = (f) => fig(f, turn(sixPts(f), pt(gF(f) / 2, f.ch / 2)))
export const seven: Draw = (f) => {
  const g = gF(f), e = spur(f), yt = top(f, f.ch)
  return fig(f, path(f, [pt(-e * 0.6, yt - e * 0.7), pt(0, yt), pt(g, yt + f.S * 0.08), pt(g * 0.3, bot(f, 0) + e * 0.4), pt(g * 0.3 + e * 0.5, bot(f, 0))], only(2)))
}
export const eight: Draw = (f) => {
  const g = gF(f)
  const up = loop(f, ring(f, { x0: g * 0.07, x1: g * 0.93, yb: f.ch * 0.5, yt: top(f, f.ch + f.os) }), only(0, 5, 6, 11))
  const lo = loop(f, ring(f, { x0: 0, x1: g, yb: bot(f, -f.os), yt: f.ch * 0.56 }), only(0, 5, 6, 11))
  return fig(f, [...up, ...lo])
}

// ---- punctuation ---------------------------------------------------------------------------

const P = (f: Fx, cs: Contour[], l: 'open' | 'diag' | 'round' | 'stem' = 'open', r: 'open' | 'diag' | 'round' | 'stem' = 'open') => out(f, cs, l, r)

export const period: Draw = (f) => P(f, dot(f, 0, 0))
const commaAt = (f: Fx, x: number, y: number) => [...dot(f, x, y), ...hair(f, pt(x + f.S * 0.15, y + diaH(f) * 0.6), pt(x - f.S * 0.45, y - f.S * 1.05), f.hair * 1.3)]
export const comma: Draw = (f) => P(f, commaAt(f, 0, 0))
export const colon: Draw = (f) => P(f, [...dot(f, 0, 0), ...dot(f, 0, f.xh - 2 * diaH(f))])
export const semicolon: Draw = (f) => P(f, [...commaAt(f, 0, 0), ...dot(f, 0, f.xh - 2 * diaH(f))])
export const ellipsis: Draw = (f) => {
  const k = f.W * 0.95 + f.C * 0.35
  return P(f, [...dot(f, 0, 0), ...dot(f, k, 0), ...dot(f, 2 * k, 0)])
}
export const periodcentered: Draw = (f) => P(f, dot(f, 0, f.xh * 0.45 - diaH(f)))

/** Centreline end of a stem whose ink stops a clear gap above the dot. */
const overDot = (f: Fx) => 2 * diaH(f) + f.S * 0.45 + f.ny
const exclamCs = (f: Fx) => [...path(f, [pt(-spur(f), top(f, f.ch)), pt(0, top(f, f.ch) - spur(f)), pt(0, Math.max(overDot(f), f.ch * 0.3))], only(1)), ...dot(f, 0, 0)]
export const exclam: Draw = (f) => P(f, exclamCs(f), 'stem', 'stem')
const qPts = (f: Fx) => {
  const g = gF(f), e = spur(f), yt = top(f, f.ch + f.os)
  const A = pt(0, f.ch * 0.62), T = pt(g * 0.5, yt), R = pt(g, f.ch * 0.62), K = pt(g * 0.46, f.ch * 0.42)
  const hook = [pt(-e * 0.5, f.ch * 0.62 - e * 0.6), A, ...facet(f, A, pt(0, yt), T, 0.5), T, ...facet(f, T, pt(g, yt), R, 0.55), R, ...facet(f, R, pt(g, K.y), K, 0.5), K, pt(K.x, Math.max(overDot(f), f.ch * 0.26))]
  return [...path(f, hook, only(7, 12)), ...dot(f, K.x, 0)]
}
export const question: Draw = (f) => P(f, qPts(f), 'open', 'round')
/** Spanish opening marks: the closing ones turned 180°, hanging below the baseline. */
const hang = (f: Fx) => (f.ch + f.dsc * 0.45) / 2
export const exclamdown: Draw = (f) => P(f, turn(exclamCs(f), pt(0, hang(f))), 'stem', 'stem')
export const questiondown: Draw = (f) => P(f, turn(qPts(f), pt(gF(f) * 0.45, hang(f))), 'round', 'open')

const quoteR = (f: Fx, x: number) => commaAt(f, x, f.ch - 2 * diaH(f))
const quoteL = (f: Fx, x: number) => turn(quoteR(f, x), pt(x - f.S * 0.15, f.ch - diaH(f) - f.S * 0.52))
const qk = (f: Fx) => f.W * 0.75 + f.C * 0.15
export const quoteright: Draw = (f) => P(f, quoteR(f, 0))
export const quoteleft: Draw = (f) => P(f, quoteL(f, 0))
export const quotedblright: Draw = (f) => P(f, [...quoteR(f, 0), ...quoteR(f, qk(f))])
export const quotedblleft: Draw = (f) => P(f, [...quoteL(f, 0), ...quoteL(f, qk(f))])
const tick = (f: Fx, x: number) => path(f, [pt(x, top(f, f.ch)), pt(x, f.ch * 0.66)])
export const quotesingle: Draw = (f) => P(f, tick(f, 0))
export const quotedbl: Draw = (f) => P(f, [...tick(f, 0), ...tick(f, f.S + f.C * 0.35)])

/** Guillemet chevron pointing left (dir 1) or right (dir -1): one thick arm, one hairline arm. */
const chevron = (f: Fx, x: number, dir: 1 | -1) => {
  const a = f.S * 1.0 + f.C * 0.35, h = f.xh * 0.27, y = f.xh * 0.46
  const tip = pt(dir > 0 ? x : x + a, y), up = pt(dir > 0 ? x + a : x, y + h), lo = pt(dir > 0 ? x + a : x, y - h)
  return dir > 0 ? [...hair(f, up, tip, f.hair * 1.25), ...seg(f, tip, lo)] : [...seg(f, up, tip), ...hair(f, tip, lo, f.hair * 1.25)]
}
const gk = (f: Fx) => f.S * 0.9 + f.C * 0.38
export const guilsinglleft: Draw = (f) => P(f, chevron(f, 0, 1))
export const guilsinglright: Draw = (f) => P(f, chevron(f, 0, -1))
export const guillemetleft: Draw = (f) => P(f, [...chevron(f, 0, 1), ...chevron(f, gk(f), 1)])
export const guillemetright: Draw = (f) => P(f, [...chevron(f, 0, -1), ...chevron(f, gk(f), -1)])

const dash = (f: Fx, len: number) => seg(f, pt(0, f.xh * 0.42), pt(len, f.xh * 0.42 + len * 0.12))
export const hyphen: Draw = (f) => P(f, dash(f, f.C * 0.9))
export const endash: Draw = (f) => P(f, dash(f, f.C * 1.8 + f.S * 0.5))
export const emdash: Draw = (f) => P(f, dash(f, f.C * 3.2 + f.S))

const parenPts = (f: Fx, left: boolean) => {
  const a = f.S * 0.4 + f.C * 0.45, yt = top(f, f.asc), yb = bot(f, f.dsc * 0.75)
  const xs = left ? [a, 0, 0, a] : [0, a, a, 0]
  return path(f, [pt(xs[0], yt), pt(xs[1], f.ch * 0.62), pt(xs[2], f.ch * 0.08), pt(xs[3], yb)], only(1))
}
export const parenleft: Draw = (f) => P(f, parenPts(f, true), 'round', 'open')
export const parenright: Draw = (f) => P(f, parenPts(f, false), 'open', 'round')
export const slash: Draw = (f) => P(f, path(f, [pt(0, bot(f, f.dsc * 0.3)), pt(f.C * 1.15, top(f, f.asc))]), 'diag', 'diag')

export const ampersand: Draw = (f) => {
  const g = gF(f) * 1.1, e = spur(f)
  const up = loop(f, ring(f, { x0: g * 0.14, x1: g * 0.62, yb: f.ch * 0.5, yt: top(f, f.ch + f.os) }), only(0))
  const leg = path(f, [pt(g * 0.25, f.ch * 0.5), pt(g, bot(f, 0) + e), pt(g + e, bot(f, 0))], only(0))
  const bowl = path(f, [pt(g * 0.2, f.ch * 0.52), ...facet(f, pt(g * 0.2, f.ch * 0.52), pt(0, f.ch * 0.38), pt(0, f.ch * 0.2), 0.4), pt(0, f.ch * 0.2), ...facet(f, pt(0, f.ch * 0.2), pt(0, bot(f, -f.os)), pt(g * 0.4, bot(f, -f.os)), 0.5), pt(g * 0.4, bot(f, -f.os)), pt(g * 0.95, f.ch * 0.4), pt(g * 0.95 + e * 0.8, f.ch * 0.4 - e * 0.2)], only(3))
  return P(f, [...up, ...leg, ...bowl], 'round', 'diag')
}

export const Euro: Draw = (f) => {
  const g = f.S + f.w(f.ch * 0.42), b: Box = { x0: 0, x1: g, yb: bot(f, -f.os), yt: top(f, f.ch + f.os) }, e = spur(f)
  const [p0, p1] = flagTR(f, g, b.yt)
  const c = path(f, [p0, p1, ...arc(f, { ...b, xm: p1.x / 2 }, 'T', 'B', false), pt(g - e * 0.1, b.yb + e * 0.45)], only(4, 5))
  const bars = [...hair(f, pt(-f.S * 0.75, f.ch * 0.58), pt(g * 0.7, f.ch * 0.6), f.hair * 1.5), ...hair(f, pt(-f.S * 0.75, f.ch * 0.4), pt(g * 0.6, f.ch * 0.42), f.hair * 1.5)]
  return P(f, [...c, ...bars], 'round', 'open')
}

export const dollar: Draw = (f) => {
  const w = f.w(f.ch * 0.36) + f.S * 0.5, e = spur(f)
  const yt = top(f, f.ch * 0.94), yb = bot(f, f.ch * 0.02)
  const [p0, p1] = flagTR(f, w, yt)
  const U = pt(0, f.ch * 0.64), D = pt(w, f.ch * 0.34)
  const s = path(f, [p0, p1, ...facet(f, pt(p1.x, yt), pt(0, yt), U, 0.5), U, D, ...facet(f, D, pt(w, yb), pt(w * 0.35, yb), 0.5), pt(w * 0.35, yb), pt(-e * 0.15, yb + e)], only(5))
  return P(f, [...s, ...hair(f, pt(w * 0.5, f.ch * 1.04), pt(w * 0.5, f.ch * -0.1), f.hair * 1.4)], 'open', 'open')
}

export const percent: Draw = (f) => {
  const r = f.C * 0.55 + f.S * 0.2, g = r * 3.2
  const small = (x: number, y: number) => loop(f, ring(f, { x0: x, x1: x + r, yb: y, yt: y + f.ch * 0.36 }))
  return P(f, [...small(0, f.ch * 0.6), ...small(g - r, bot(f, 0)), ...path(f, [pt(f.S * 0.2, bot(f, 0)), pt(g - f.S * 0.2, top(f, f.ch))])], 'round', 'round')
}

export const numbersign: Draw = (f) => {
  const g = gF(f) * 1.1
  return P(f, [
    ...seg(f, pt(g * 0.3, f.ch * 0.05), pt(g * 0.42, f.ch * 0.85)), ...seg(f, pt(g * 0.68, f.ch * 0.05), pt(g * 0.8, f.ch * 0.85)),
    ...hair(f, pt(0, f.ch * 0.58), pt(g, f.ch * 0.6), f.hair * 1.5), ...hair(f, pt(-f.S * 0.1, f.ch * 0.32), pt(g * 0.95, f.ch * 0.34), f.hair * 1.5),
  ])
}

/** Small raised copy of a lowercase drawing (ordinals): same nib, scaled. */
const small = (f: Fx, k: number): Fx => ({ ...f, W: f.W * k, S: f.S * k, n: mul(f.n, k), ny: f.ny * k, hair: Math.max(10, f.hair * k), xh: f.xh * k, C: f.C * k, os: f.os * k, relief: false })
const ordinal = (f: Fx, d: Draw) => {
  const s = small(f, 0.55), base = d(s).contours ?? []
  const lift = f.ch - s.xh
  return P(f, [...move(base, 0, lift), ...hair(f, pt(-s.S * 0.4, lift - f.S * 0.55), pt(s.S + s.C + s.S * 0.4, lift - f.S * 0.5), f.hair * 1.4)])
}
export const ordfeminine: Draw = (f) => ordinal(f, a_)
export const ordmasculine: Draw = (f) => ordinal(f, o_)

export const at: Draw = (f) => {
  const g = f.S + f.w(f.ch * 0.6)
  const outer = loop(f, ring(f, { x0: 0, x1: g, yb: bot(f, f.dsc * 0.2), yt: top(f, f.ch) }))
  const s = small(f, 0.62), inner = a_(s).contours ?? []
  return P(f, [...outer, ...move(inner, g * 0.3, f.ch * 0.22)], 'round', 'round')
}

// ---- marks (glyph-local, above x-height / cap height) ----------------------------------------

export type Mark = 'acute' | 'grave' | 'dieresis' | 'tilde' | 'cedilla'
export const markAt = (f: Fx, mark: Mark, cx: number, upper: boolean): Contour[] => {
  const y0 = (upper ? f.ch : f.xh) + f.W * (upper ? 0.18 : 0.26) + f.ny
  const k = upper ? 0.82 : 1
  if (mark === 'acute') return seg(f, pt(cx - f.S * 0.08, y0), pt(cx + f.S * 0.3, y0 + f.S * 1.05 * k))
  if (mark === 'grave') return seg(f, pt(cx + f.S * 0.3, y0), pt(cx - f.S * 0.75, y0 + f.S * 0.8 * k))
  if (mark === 'dieresis') {
    const dx = f.S * 0.55 + f.C * 0.2
    return [...dot(f, cx - dx, y0 - f.ny), ...dot(f, cx + dx, y0 - f.ny)]
  }
  if (mark === 'tilde') {
    const a = f.S * 0.4 + f.C * 0.25, h = f.S * 0.55 * k
    const p = [pt(cx - 2 * a, y0), pt(cx - a * 0.6, y0 + h), pt(cx + a * 0.6, y0), pt(cx + 2 * a, y0 + h)]
    return [...hair(f, p[0], p[1], f.hair * 1.3), ...seg(f, p[1], p[2]), ...hair(f, p[2], p[3], f.hair * 1.3)]
  }
  // cedilla: a broken hook under the baseline
  return [...seg(f, pt(cx, f.ny * 0.5), pt(cx + f.S * 0.3, f.dsc * 0.28)), ...hair(f, pt(cx + f.S * 0.3, f.dsc * 0.28), pt(cx - f.S * 0.45, f.dsc * 0.55), f.hair * 1.3)]
}
