import { norm, lerp, pt } from '../geometry'
import type { Ctx } from '../params'
import { onEllipse, sk } from '../skeleton'
import type { Stroke } from '../stroke'
import type { Drawn, Side } from './types'
import { apt } from './lower'
import { beak, bowl, bowlFit, giving, diagFit, hbar, rot180, serifT, slab, stem, terms, tc } from './shapes'

/** Tabular figures: one advance for all ten; ink width derived from it. */
const margin = (c: Ctx) => (c.xh * 0.1 + c.V * 0.17) * c.p.spacing * 0.9
export const figAdvance = (c: Ctx) => Math.round(c.w(c.ch * 0.5 + c.V * 1.1) + 2 * margin(c))
const figW = (c: Ctx) => figAdvance(c) - 2 * margin(c)
const fig = (c: Ctx, strokes: Stroke[]): Drawn => ({ strokes, left: 'round', right: 'round', advance: figAdvance(c), center: true })
const T = (c: Ctx) => c.Ht * 0.97
const kS = (c: Ctx) => c.kScale

export const drawZero = (c: Ctx): Drawn => {
  const b = bowlFit(c, 0, figW(c) * 0.97, -c.osC, c.ch + c.osC)
  return fig(c, [bowl(c, b.cx, b.cy, b.rx, b.ry)])
}

export const drawOne = (c: Ctx): Drawn => {
  const W = figW(c), xs = W * 0.62
  const w = c.H * 0.95
  const xc = xs - c.V / 2 + c.V * 0.12
  const xe = xs - W * 0.42, yeTop = c.ch * 0.78
  const th = Math.atan2(c.ch - yeTop, xc - xe)
  const dy = w / 2 / Math.cos(th)
  const flag: Stroke = { nodes: [{ p: pt(xc, c.ch - dy), w }, { p: pt(xe, yeTop - dy), w }], segs: [{ kind: 'L' }], start: c.flat(90) }
  return fig(c, [stem(c, xs, 0, c.ch), { ...flag, end: tc(c, pt(xe - xc, yeTop - c.ch)) }, ...slab(c, xs, 0, 'b', 'both', c.V, 1.4)])
}

export const drawTwo = (c: Ctx): Drawn => {
  const W = figW(c) * 0.95, t = T(c)
  const top = c.ch + c.osC - c.Ht / 2
  const rx = (W - c.Vr) / 2, cx = W / 2, ry = c.ch * 0.27, cy = top - ry
  const th = lerp(168, 148, c.p.aperture)
  const p0 = onEllipse(cx, cy, rx, ry, th)
  const xb = c.Vr * 0.55
  const s = sk(p0.x, p0.y)
    .arc(cx, cy, rx, ry, th, 90, kS(c))
    .arc(cx, cy, rx, ry, 90, 0, kS(c), { ws: c.p.roundComp })
    .curve(pt(cx + rx, cy - ry * 0.7), pt(xb + (cx + rx - xb) * 0.3, t / 2 + c.ch * 0.2), xb, t / 2, { ws: 1.02 })
    .done(undefined, c.flat(0))
  return fig(c, [terms(c, s, 'start'), hbar(c, 0, W, t / 2, t)])
}

export const drawThree = (c: Ctx): Drawn => {
  const W = figW(c) * 0.93, tm = c.Ht * 0.92
  const top = c.ch + c.osC - c.Ht / 2, bot = -c.osC + c.Ht / 2
  const ym = c.ch * 0.56, xm = W * 0.36
  const rxU = (W * 0.93 - c.Vr) / 2, cxU = c.Vr / 2 + rxU, ryU = (top - ym) / 2, cyU = top - ryU
  const rxL = (W - c.Vr) / 2, cxL = c.Vr / 2 + rxL, ryL = (ym - bot) / 2, cyL = bot + ryL
  const th1 = lerp(165, 145, c.p.aperture), th2 = 180 + lerp(16, 42, c.p.aperture)
  const p0 = onEllipse(cxU, cyU, rxU, ryU, th1)
  const xr = cxU + rxU
  const upper = sk(p0.x, p0.y)
    .arc(cxU, cyU, rxU, ryU, th1, 90, kS(c))
    .arc(cxU, cyU, rxU, ryU, 90, 0, kS(c), { ws: c.p.roundComp })
    .curve(pt(xr, cyU - ryU * c.k), pt(lerp(xm, xr, 0.55), ym), xm, ym, { w: tm })
    .done(undefined, c.flat())
  const xa = lerp(xm, cxL, 0.6)
  const lower = sk(xm, ym, { w: tm })
    .curve(pt(lerp(xa, cxL + rxL, 0.5), ym), pt(cxL + rxL, cyL + ryL * c.k), cxL + rxL, cyL, { ws: c.p.roundComp })
    .arc(cxL, cyL, rxL, ryL, 0, -90, kS(c))
    .arc(cxL, cyL, rxL, ryL, 270, th2, kS(c))
    .done(c.flat())
  return fig(c, [terms(c, upper, 'start'), terms(c, lower, 'end')])
}

export const drawFour = (c: Ctx): Drawn => {
  const W = figW(c), tm = c.Ht * 0.92
  const xs = W * 0.7, yb = c.ch * 0.27
  const d = diagFit(c, xs + c.V / 2, c.ch, 0, yb - tm / 2, 1, -1, false, 0.92)
  return fig(c, [stem(c, xs, 0, c.ch), d.stroke, hbar(c, 0, W, yb, tm), ...slab(c, xs, 0, 'b', 'both', c.V, 1.1)])
}

export const drawFive = (c: Ctx): Drawn => {
  const W = figW(c) * 0.93, t = T(c)
  const bot = -c.osC + c.Ht / 2
  const xs0 = c.Vr / 2 + W * 0.08, xs1 = c.Vr / 2 + W * 0.05
  const yj = c.ch * 0.53
  const ybt = c.ch * 0.6 - c.Ht / 2
  const rx = (W - c.Vr) / 2, cx = c.Vr / 2 + rx, ry = (ybt - bot) / 2, cy = bot + ry
  const th2 = 270 - lerp(52, 36, c.p.aperture)
  // its two handles share a line: past each other they would bend the bowl back
  const exact = c.pen.edge === 'exact', reach = exact ? 0.3 : 0.4
  // thicker where it leaves the stem, upwards: below, it would stick out under it
  const thin = c.H * c.p.joinThin, w0 = exact ? lerp(thin, c.H, 0.7) : thin
  const y0 = yj - c.V * 0.12 + (w0 - thin) / 2, out = norm(pt(reach * (cx - xs1), ybt - y0))
  const bw = sk(xs1, y0, { w: w0 })
    .curve(pt(lerp(xs1, cx, reach), ybt), pt(exact ? lerp(xs1, cx, 0.45) : cx - rx * c.k, ybt), cx, ybt)
    .arc(cx, cy, rx, ry, 90, 0, kS(c), { ws: c.p.roundComp })
    .arc(cx, cy, rx, ry, 0, -90, kS(c))
    .arc(cx, cy, rx, ry, 270, th2, kS(c))
    .done(c.flat())
  // the stem ends where the lower corner of the bowl is, and covers it
  const foot = exact ? Math.min(yj - c.V * 0.32, y0 - (w0 / 2) * out.x) : yj - c.V * 0.32
  const st: Stroke = { nodes: [{ p: pt(xs0, c.ch), w: c.V * 0.95 }, { p: pt(xs1, foot), w: c.V * 0.92 }], segs: [{ kind: 'L' }], start: c.flat(0), end: c.flat(0) }
  return fig(c, [st, hbar(c, xs0 - c.V * 0.47, W * 0.93, c.ch - t / 2, t), terms(c, bw, 'end')])
}

const sixParts = (c: Ctx) => {
  const W = figW(c) * 0.95
  const b = bowlFit(c, 0, W, -c.osC, c.ch * 0.6)
  const ws = giving(c, [b.rx, c.ch + c.osC - c.Ht / 2 - b.cy]), ry2 = c.ch + c.osC - (c.Ht * ws) / 2 - b.cy
  const phi = lerp(32, 52, c.p.aperture)
  const arm = sk(b.cx - b.rx, b.cy, { ws: c.p.roundComp })
    .arc(b.cx, b.cy, b.rx, ry2, 180, 135, kS(c))
    .arc(b.cx, b.cy, b.rx, ry2, 135, 90, kS(c), ws < 1 ? { ws } : {})
    .arc(b.cx, b.cy, b.rx, ry2, 90, 90 - phi, kS(c))
    .done(c.flat(0))
  return { W, strokes: [bowl(c, b.cx, b.cy, b.rx, b.ry), terms(c, arm, 'end')] }
}
export const drawSix = (c: Ctx): Drawn => fig(c, sixParts(c).strokes)
export const drawNine = (c: Ctx): Drawn => {
  const { W, strokes } = sixParts(c)
  return fig(c, strokes.map((s) => rot180(s, W / 2, c.ch / 2)))
}

export const drawSeven = (c: Ctx): Drawn => {
  const W = figW(c) * 0.95, t = T(c)
  const d = diagFit(c, W, c.ch - t * 0.5, W * 0.3, 0, 1, 0, true)
  return fig(c, [hbar(c, 0, W, c.ch - t / 2, t), d.stroke, ...beak(c, serifT(c), c.ch, 1, t)])
}

export const drawEight = (c: Ctx): Drawn => {
  const W = figW(c) * 0.96
  const top = c.ch + c.osC - c.Ht / 2, bot = -c.osC + c.Ht / 2
  const yw = c.ch * 0.54
  const rxL = (W - c.Vr) / 2, rxU = rxL * 0.87
  return fig(c, [bowl(c, W / 2, (bot + yw) / 2, rxL, (yw - bot) / 2), bowl(c, W / 2, (yw + top) / 2, rxU, (top - yw) / 2)])
}

/**
 * Side kinds of the proportional figures (pnum), read off the drawings and their side profiles over the cap band
 * (mean ink depth, Regular: stem 0; round O/D 60–70 u; diagonal V/A ≈ 125 u, a straight slope; open Z/T/C/E ≥ 150 u,
 * a bar end or terminal over a hollow). Open: the 1's flag over an empty foot (a slab foot does not close it: the flag
 * outreaches it by ~75 u), the 7's bar, the 2's and 3's terminals, and both sides of the 4 (the bar end over nothing,
 * then its diagonal; on the right the bar end standing ~90 u past the stem, like E's arms). Stem: the 1's right.
 * Diagonal: the 7's right (depth 122 u, a straight slope like V). Round: the bowls (0 and 8, the 3's right, the 6's left,
 * the 9's right) and the sides where a bowl fills most of the height around a terminal or a bar end (2 right, 5 both,
 * 6 right, 9 left: 80–120 u, S-like).
 */
export const PNUM_SIDES: Record<string, [Side, Side]> = {
  zero: ['round', 'round'],
  one: ['open', 'stem'],
  two: ['open', 'round'],
  three: ['open', 'round'],
  four: ['open', 'open'],
  five: ['round', 'round'],
  six: ['round', 'round'],
  seven: ['open', 'diag'],
  eight: ['round', 'round'],
  nine: ['round', 'round'],
}

/** The tabular drawing out of its cell: spaced by its own side kinds instead of centred. */
export const proportional = (draw: (c: Ctx) => Drawn, [left, right]: [Side, Side]) => (c: Ctx): Drawn => ({ ...draw(c), advance: undefined, center: undefined, left, right })
