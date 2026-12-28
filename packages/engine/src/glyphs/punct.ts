import { type Contour, type Pt, lerp, pt, reverseContour, contourArea } from '../geometry'
import { type Ctx, resolve } from '../params'
import { sk } from '../skeleton'
import { type Stroke, expandStroke } from '../stroke'
import type { Drawn } from './types'
import { drawA, drawO } from './control'
import { apt, drawC } from './lower'
import { CWidth, SWidth, drawUpperC, drawUpperM, drawUpperR, drawUpperT, drawUpperY } from './upper'
import { giving,
  bowlFit, diagFit, dot, dotSize, hbar, line, mapStroke, mirror, moveDrawn, openBowl, ring, rot180, rotContour, sCurve, soft, terms, tc,
} from './shapes'

const kS = (c: Ctx) => c.kScale
const mathY = (c: Ctx) => c.xh * 0.52
const mathT = (c: Ctx) => lerp(c.Ht, c.V, 0.5) * 0.88
const mathS = (c: Ctx) => c.w(c.xh * 0.34) + c.V * 0.25
const P = (strokes: Stroke[], contours: Contour[] = [], left: Drawn['left'] = 'open', right: Drawn['right'] = 'open'): Drawn => ({ strokes, contours, left, right })
const flipY = (s: Stroke, cy: number) => mapStroke(s, (p) => pt(p.x, 2 * cy - p.y))
const cw = (ct: Contour) => (contourArea(ct) > 0 ? reverseContour(ct) : ct)

/** Smaller copy of the design for superscripts and enclosed letters. */
export const mini = (c: Ctx, f: number, wf: number): Ctx =>
  resolve({ ...c.p, xHeight: c.xh * f, capHeight: c.ch * f, ascender: c.asc * f, descender: c.dsc * f, weight: c.V * wf, serif: 'none' })
/** Expand a mini drawing with its own pen (the build would use the full-size one). */
const baked = (m: Ctx, d: Drawn): Contour[] => [...d.strokes.flatMap((s) => expandStroke(s, m.pen)), ...(d.contours ?? [])]
const heavyT = (c: Ctx) => (c.V - 40) / 130

// ---- dots & commas ----

export const drawPeriod = (c: Ctx): Drawn => P([], [dot(c, 0, dotSize(c) / 2)], 'round', 'round')

/** Wedge comma whose top sits at yTop (aligned with a dot of size d). */
export const commaShape = (c: Ctx, x: number, yTop: number, d = dotSize(c), maxLen = Infinity): Stroke => {
  const round = c.p.terminal === 'round'
  const y0 = round ? yTop - d / 2 : yTop
  const len = Math.min(d * 1.95 + c.V * 0.1, maxLen)
  const lean = d * 0.42
  return { nodes: [{ p: pt(x, y0), w: d * 0.94 }, { p: pt(x - lean, y0 - len), w: d * 0.36 }], segs: [{ kind: 'L' }], start: soft(c, 0), end: soft(c) }
}
export const drawComma = (c: Ctx): Drawn => P([commaShape(c, 0, dotSize(c))], [], 'round', 'round')
export const drawColon = (c: Ctx): Drawn => {
  const d = dotSize(c)
  return P([], [dot(c, 0, d / 2), dot(c, 0, c.xh - d / 2)], 'round', 'round')
}
export const drawSemicolon = (c: Ctx): Drawn => {
  const d = dotSize(c)
  return P([commaShape(c, 0, d)], [dot(c, 0, c.xh - d / 2)], 'round', 'round')
}
export const drawEllipsis = (c: Ctx): Drawn => {
  const d = dotSize(c), g = d + c.w(c.xh * 0.2)
  return P([], [0, 1, 2].map((i) => dot(c, i * g, d / 2)), 'round', 'round')
}
export const drawPeriodcentered = (c: Ctx): Drawn => P([], [dot(c, 0, c.xh * 0.5)], 'round', 'round')
export const drawBullet = (c: Ctx): Drawn => P([], [dot(c, 0, mathY(c), dotSize(c) * 1.65)], 'round', 'round')

const exclamParts = (c: Ctx) => {
  const d = dotSize(c)
  const yb = d + Math.max(c.V * 0.55, c.ch * 0.1)
  const round = c.p.terminal === 'round'
  const top = round ? c.ch - c.V * 0.48 : c.ch
  const s: Stroke = { nodes: [{ p: pt(0, top), w: c.V * 0.98 }, { p: pt(0, yb + (round ? c.V * 0.36 : 0)), w: c.V * 0.72 }], segs: [{ kind: 'L' }], start: soft(c, 0), end: soft(c, 0) }
  return { s, dt: dot(c, 0, d / 2) }
}
export const drawExclam = (c: Ctx): Drawn => {
  const { s, dt } = exclamParts(c)
  return P([s], [dt], 'stem', 'stem')
}
export const drawExclamdown = (c: Ctx): Drawn => {
  const { s, dt } = exclamParts(c)
  return P([rot180(s, 0, c.xh / 2)], [rotContour(dt, 0, c.xh / 2)], 'stem', 'stem')
}

const questionParts = (c: Ctx) => {
  const W = c.w(c.ch * 0.42 + c.V * 1.05)
  const d = dotSize(c)
  const rx = (W - c.Vr) / 2, cx = W / 2, ry = c.ch * 0.25, ws = giving(c, [rx, ry]), cy = c.ch + c.osC - (c.Ht * ws) / 2 - ry
  const xm = W * 0.47
  const yb = d + Math.max(c.V * 0.55, c.ch * 0.1)
  const ys0 = Math.min(cy - ry * 0.9, c.ch * 0.42), exact = c.pen.edge === 'exact', ys = exact ? Math.max(ys0, yb + c.V * 0.05) : ys0
  const th = lerp(165, 145, c.p.aperture)
  const p0 = { x: cx + rx * Math.cos((th * Math.PI) / 180), y: cy + ry * Math.sin((th * Math.PI) / 180) }
  const s = sk(p0.x, p0.y)
    .arc(cx, cy, rx, ry, th, 90, kS(c), ws < 1 ? { ws } : {})
    .arc(cx, cy, rx, ry, 90, 0, kS(c), { ws: c.p.roundComp })
    .curve(pt(cx + rx, cy - ry * (exact ? 0.62 : 0.55)), pt(xm, ys + (exact ? (cy - ys) * 0.65 : (cy - ry * 0.4 - ys) * 0.55)), xm, ys, { ws: exact ? 0.9 : 0.95 })
    .line(xm, yb, { ws: 0.9 })
    .done(undefined, soft(c, 0))
  return { s: terms(c, s, 'start'), dt: dot(c, xm, d / 2), xm }
}
export const drawQuestion = (c: Ctx): Drawn => {
  const { s, dt } = questionParts(c)
  return P([s], [dt], 'round', 'round')
}
export const drawQuestiondown = (c: Ctx): Drawn => {
  const { s, dt, xm } = questionParts(c)
  return P([rot180(s, xm, c.xh / 2)], [rotContour(dt, xm, c.xh / 2)], 'round', 'round')
}

// ---- quotes ----

const tick = (c: Ctx, x: number) => {
  const round = c.p.terminal === 'round'
  const h = c.ch * 0.3
  return { nodes: [{ p: pt(x, c.ch - (round ? c.V * 0.42 : 0)), w: c.V * 0.88 }, { p: pt(x, c.ch - h), w: c.V * 0.6 }], segs: [{ kind: 'L' }], start: soft(c, 0), end: soft(c, 0) } as Stroke
}
const qSep = (c: Ctx) => dotSize(c) + c.w(c.xh * 0.12)
export const drawQuotesingle = (c: Ctx): Drawn => P([tick(c, 0)])
export const drawQuotedbl = (c: Ctx): Drawn => P([tick(c, 0), tick(c, c.V * 0.88 + c.w(c.xh * 0.16))])

const quoteR = (c: Ctx, x: number) => commaShape(c, x, c.ch)
const quoteL = (c: Ctx, x: number) => {
  const d = dotSize(c)
  const q = commaShape(c, x, c.ch, d)
  const yb = q.nodes[1].p.y, yt = c.ch
  return rot180(q, x - d * 0.21, (yt + yb) / 2 + (c.p.terminal === 'round' ? 0 : 0))
}
export const drawQuoteright = (c: Ctx): Drawn => P([quoteR(c, 0)])
export const drawQuoteleft = (c: Ctx): Drawn => P([quoteL(c, 0)])
export const drawQuotedblright = (c: Ctx): Drawn => P([quoteR(c, 0), quoteR(c, qSep(c))])
export const drawQuotedblleft = (c: Ctx): Drawn => P([quoteL(c, 0), quoteL(c, qSep(c))])
export const drawQuotesinglbase = (c: Ctx): Drawn => P([commaShape(c, 0, dotSize(c))], [], 'round', 'round')
export const drawQuotedblbase = (c: Ctx): Drawn => P([commaShape(c, 0, dotSize(c)), commaShape(c, qSep(c), dotSize(c))], [], 'round', 'round')

// ---- guillemets, chevrons ----

const chevron = (c: Ctx, x: number, cy: number, h: number, wd: number, t: number, dir: 1 | -1): Stroke => {
  const tip = dir < 0 ? x : x + wd, back = dir < 0 ? x + wd : x
  return { nodes: [{ p: pt(back, cy + h), w: t }, { p: pt(tip, cy), w: t, corner: true }, { p: pt(back, cy - h), w: t }], segs: [{ kind: 'L' }, { kind: 'L' }], start: c.flat(0), end: c.flat(0) }
}
const guilT = (c: Ctx) => lerp(c.H, c.V, 0.6) * 0.84
const guilH = (c: Ctx) => c.xh * 0.23 + c.V * 0.1
export const drawGuilsinglleft = (c: Ctx): Drawn => P([chevron(c, 0, c.xh * 0.48, guilH(c), guilH(c) * 0.95, guilT(c), -1)])
export const drawGuilsinglright = (c: Ctx): Drawn => P([chevron(c, 0, c.xh * 0.48, guilH(c), guilH(c) * 0.95, guilT(c), 1)])
const guilSep = (c: Ctx) => guilH(c) * 0.85 + guilT(c) * 0.9
export const drawGuillemetleft = (c: Ctx): Drawn =>
  P([chevron(c, 0, c.xh * 0.48, guilH(c), guilH(c) * 0.95, guilT(c), -1), chevron(c, guilSep(c), c.xh * 0.48, guilH(c), guilH(c) * 0.95, guilT(c), -1)])
export const drawGuillemetright = (c: Ctx): Drawn =>
  P([chevron(c, 0, c.xh * 0.48, guilH(c), guilH(c) * 0.95, guilT(c), 1), chevron(c, guilSep(c), c.xh * 0.48, guilH(c), guilH(c) * 0.95, guilT(c), 1)])
const mathChevron = (c: Ctx, dir: 1 | -1): Drawn => {
  const s = mathS(c), h = s * 0.92, wd = s * 1.62, t = mathT(c), cy = mathY(c)
  const tip = dir < 0 ? 0 : wd, back = dir < 0 ? wd : 0
  const st: Stroke = { nodes: [{ p: pt(back, cy + h), w: t }, { p: pt(tip, cy), w: t, corner: true }, { p: pt(back, cy - h), w: t }], segs: [{ kind: 'L' }, { kind: 'L' }], start: c.flat(90), end: c.flat(90) }
  return P([st])
}
export const drawLess = (c: Ctx): Drawn => mathChevron(c, -1)
export const drawGreater = (c: Ctx): Drawn => mathChevron(c, 1)

// ---- dashes & lines ----

const dashT = (c: Ctx) => lerp(c.Ht, c.V, 0.45) * 0.92
const dashY = (c: Ctx) => c.xh * 0.47
export const drawHyphen = (c: Ctx): Drawn => P([hbar(c, 0, c.w(c.xh * 0.42) + c.V * 0.3, dashY(c), dashT(c), soft(c), soft(c))])
export const drawEndash = (c: Ctx): Drawn => ({ ...P([hbar(c, 0, c.w(470), dashY(c), dashT(c), soft(c), soft(c))]), lsb: Math.round(c.w(15)), rsb: Math.round(c.w(15)) })
export const drawEmdash = (c: Ctx): Drawn => ({ ...P([hbar(c, 0, c.w(970), dashY(c), dashT(c), soft(c), soft(c))]), lsb: Math.round(c.w(15)), rsb: Math.round(c.w(15)) })
export const drawUnderscore = (c: Ctx): Drawn => ({ ...P([hbar(c, 0, c.w(c.xh * 0.95), c.dsc * 0.5, dashT(c) * 0.9)]), lsb: 0, rsb: 0 })

const brTop = (c: Ctx) => Math.max(c.asc, c.ch + c.osC * 2)
const brBot = (c: Ctx) => c.dsc * 0.88

export const drawParenleft = (c: Ctx): Drawn => {
  const top = brTop(c), bot = brBot(c), cy = (top + bot) / 2
  const W = c.w(c.xh * 0.26) + c.V * 0.5
  const x1 = W, x0 = c.V * 0.5
  const s = sk(x1, top, { ws: 0.95 })
    .curve(pt(x1 - (x1 - x0) * 0.55, top - (top - cy) * 0.28), pt(x0, cy + (top - cy) * 0.5), x0, cy, { ws: 0.95 })
    .curve(pt(x0, cy - (cy - bot) * 0.5), pt(x1 - (x1 - x0) * 0.55, bot + (cy - bot) * 0.28), x1, bot, { ws: 0.95 })
    .done(soft(c, 0), soft(c, 0))
  return P([s], [], 'round', 'open')
}
export const drawParenright = (c: Ctx): Drawn => {
  const d = drawParenleft(c)
  return { ...d, strokes: d.strokes.map((s) => mirror(s, 0)), left: 'open', right: 'round' }
}
export const drawBracketleft = (c: Ctx): Drawn => {
  const top = brTop(c), bot = brBot(c), t = c.Ht * 0.95, x0 = c.V * 0.45
  const W = x0 + c.w(c.xh * 0.2) + c.V * 0.45
  return P([line(x0, bot, x0, top, c.flat(0), c.flat(0), c.V * 0.9), hbar(c, x0, W, top - t / 2, t), hbar(c, x0, W, bot + t / 2, t)], [], 'stem', 'open')
}
export const drawBracketright = (c: Ctx): Drawn => {
  const d = drawBracketleft(c)
  return { ...d, strokes: d.strokes.map((s) => mirror(s, 0)), left: 'open', right: 'stem' }
}
export const drawBraceleft = (c: Ctx): Drawn => {
  const top = brTop(c), bot = brBot(c), cy = (top + bot) / 2, t = c.Ht * 0.95
  const x0 = 0, x1 = c.w(c.xh * 0.14) + c.V * 0.5, x2 = x1 + c.w(c.xh * 0.14) + c.V * 0.3
  const r = (top - bot) * 0.12
  const yt = top - t / 2
  const upper = sk(x2, yt, { w: t })
    .curve(pt(x1 + (x2 - x1) * 0.3, yt), pt(x1, yt - r * 0.45), x1, yt - r, { ws: 0.88 })
    .line(x1, cy + r, { ws: 0.88 })
    .curve(pt(x1, cy + r * 0.4), pt(x0 + (x1 - x0) * 0.45, cy), x0, cy, { w: t })
    .done(c.flat(), c.flat())
  return P([upper, flipY(upper, cy)], [], 'open', 'open')
}
export const drawBraceright = (c: Ctx): Drawn => {
  const d = drawBraceleft(c)
  return { ...d, strokes: d.strokes.map((s) => mirror(s, 0)) }
}
export const drawSlash = (c: Ctx): Drawn => {
  const top = brTop(c), bot = c.dsc * 0.45
  const W = (top - bot) * 0.33
  return P([diagFit(c, 0, bot, W, top, -1, 1, false, 0.9).stroke], [], 'diag', 'diag')
}
export const drawBackslash = (c: Ctx): Drawn => {
  const d = drawSlash(c)
  return { ...d, strokes: d.strokes.map((s) => mirror(s, 0)) }
}
export const drawBar = (c: Ctx): Drawn => P([line(0, c.dsc, 0, brTop(c), c.flat(0), c.flat(0), c.V * 0.85)], [], 'stem', 'stem')
export const drawBrokenbar = (c: Ctx): Drawn => {
  const g = c.V * 0.5 + c.xh * 0.06, m = c.xh * 0.45
  return P([line(0, c.dsc, 0, m - g, c.flat(0), c.flat(0), c.V * 0.85), line(0, m + g, 0, brTop(c), c.flat(0), c.flat(0), c.V * 0.85)], [], 'stem', 'stem')
}

// ---- math ----

export const drawPlus = (c: Ctx): Drawn => {
  const s = mathS(c), t = mathT(c), y = mathY(c)
  return P([hbar(c, 0, 2 * s, y, t), line(s, y - s, s, y + s, c.flat(0), c.flat(0), t)])
}
export const drawMinus = (c: Ctx): Drawn => P([hbar(c, 0, 2 * mathS(c), mathY(c), mathT(c))])
export const drawEqual = (c: Ctx): Drawn => {
  const s = mathS(c), t = mathT(c), y = mathY(c), g = s * 0.42 + t * 0.3
  return P([hbar(c, 0, 2 * s, y + g, t), hbar(c, 0, 2 * s, y - g, t)])
}
export const drawMultiply = (c: Ctx): Drawn => {
  const s = mathS(c) * 0.74, t = mathT(c), y = mathY(c)
  return P([line(-s, y - s, s, y + s, c.flat(), c.flat(), t), line(-s, y + s, s, y - s, c.flat(), c.flat(), t)])
}
export const drawDivide = (c: Ctx): Drawn => {
  const s = mathS(c), t = mathT(c), y = mathY(c), d = dotSize(c) * 0.9
  const g = s * 0.6 + d * 0.15
  return P([hbar(c, 0, 2 * s, y, t)], [dot(c, s, y + g, d), dot(c, s, y - g, d)])
}
export const drawPlusminus = (c: Ctx): Drawn => {
  const s = mathS(c), t = mathT(c), y = mathY(c) + s * 0.3
  return P([hbar(c, 0, 2 * s, y, t), line(s, y - s * 0.95, s, y + s * 0.95, c.flat(0), c.flat(0), t), hbar(c, 0, 2 * s, y - s * 1.3 - t * 0.5, t)])
}

// ---- arrows (plus/minus weight, on the math axis) ----

const arrowHead = (c: Ctx, x: number, dir: 1 | -1, hh: number, t: number): Stroke => ({
  nodes: [{ p: pt(x - dir * hh, hh), w: t }, { p: pt(x, 0), w: t, corner: true }, { p: pt(x - dir * hh, -hh), w: t }],
  segs: [{ kind: 'L' }, { kind: 'L' }],
  start: c.flat(),
  end: c.flat(),
})
/** Built pointing +x along y = 0 (perpendicular caps, explicit widths), then turned onto the math axis. */
const arrow = (c: Ctx, dir: 'l' | 'r' | 'u' | 'd' | 'lr'): Drawn => {
  const s = mathS(c), t = mathT(c), cy = mathY(c)
  const hh = s * 0.7 + t * 0.4
  const L = (s * 2.7 + t * 0.6) * (dir === 'lr' ? 1.18 : 1)
  const half = (L + t * Math.SQRT1_2) / 2
  const strokes = [hbar(c, 0, L, 0, t), arrowHead(c, L, 1, hh, t), ...(dir === 'lr' ? [arrowHead(c, 0, -1, hh, t)] : [])]
  const place = {
    r: (p: Pt) => pt(p.x, p.y + cy),
    lr: (p: Pt) => pt(p.x, p.y + cy),
    l: (p: Pt) => pt(L - p.x, p.y + cy),
    u: (p: Pt) => pt(-p.y, cy - half + p.x),
    d: (p: Pt) => pt(p.y, cy + half - p.x),
  }[dir]
  return P(strokes.map((st) => mapStroke(st, place)))
}
export const drawArrowleft = (c: Ctx): Drawn => arrow(c, 'l')
export const drawArrowup = (c: Ctx): Drawn => arrow(c, 'u')
export const drawArrowright = (c: Ctx): Drawn => arrow(c, 'r')
export const drawArrowdown = (c: Ctx): Drawn => arrow(c, 'd')
export const drawArrowboth = (c: Ctx): Drawn => arrow(c, 'lr')

const wave = (c: Ctx, x: number, cy: number, w: number, h: number, ws: number): Stroke =>
  sk(x - w, cy - h * 0.3, { ws })
    .curve(pt(x - w, cy + h * 0.2), pt(x - w * 0.75, cy + h * 0.5), x - w * 0.45, cy + h * 0.5, { ws })
    .curve(pt(x - w * 0.15, cy + h * 0.5), pt(x + w * 0.15, cy - h * 0.5), x + w * 0.45, cy - h * 0.5, { ws })
    .curve(pt(x + w * 0.75, cy - h * 0.5), pt(x + w, cy - h * 0.2), x + w, cy + h * 0.3, { ws })
    .done(soft(c), soft(c))
export const drawAsciitilde = (c: Ctx): Drawn => P([wave(c, 0, mathY(c), mathS(c), mathS(c) * 0.55 + c.V * 0.25, 0.85)])
export const drawAsciicircum = (c: Ctx): Drawn => {
  const W = mathS(c) * 1.9, y0 = c.ch * 0.42
  const l = diagFit(c, 0, y0, W / 2, c.ch, -1, 0, false, 0.85)
  const r = diagFit(c, W, y0, W / 2, c.ch, 1, 0, false, 0.85)
  return P([l.stroke, r.stroke], [], 'diag', 'diag')
}

export const drawNumbersign = (c: Ctx): Drawn => {
  const W = c.w(c.ch * 0.52 + c.V * 0.6), h = c.ch * 0.92, sl = W * 0.1
  const tv = c.V * 0.82, th = c.Ht * 0.88
  const xa = W * 0.3, xb = W * 0.68
  return P([
    line(xa - sl, 0, xa + sl, h, c.flat(0), c.flat(0), tv),
    line(xb - sl, 0, xb + sl, h, c.flat(0), c.flat(0), tv),
    hbar(c, 0, W, h * 0.66, th),
    hbar(c, -sl * 0.6, W - sl * 0.6, h * 0.33, th),
  ], [], 'diag', 'diag')
}

export const drawPercent = (c: Ctx): Drawn => {
  const W = c.w(c.ch * 0.78 + c.V * 1.2)
  const rw = W * 0.34, rh = c.ch * 0.44, t = lerp(c.H, c.V, 0.5) * 0.8
  const sl = diagFit(c, W * 0.18, 0, W * 0.82, c.ch, 0, 0, false, 0.85)
  return P([ring(c, rw / 2, c.ch - rh / 2, rw / 2, rh / 2, t, t * 0.85), ring(c, W - rw / 2, rh / 2, rw / 2, rh / 2, t, t * 0.85), sl.stroke], [], 'round', 'round')
}

export const drawAsterisk = (c: Ctx): Drawn => {
  const R = c.w(c.xh * 0.23) + c.V * 0.4, t = lerp(c.H, c.V, 0.5) * 0.8
  const cy = c.ch - R * 1.02
  return P(
    [90, 18, -54, -126, 162].map((a) => {
      const r = (a * Math.PI) / 180
      return line(0, cy, R * Math.cos(r), cy + R * Math.sin(r), c.flat(), soft(c), t)
    }),
  )
}

// ---- currency & misc symbols ----

export const drawDollar = (c: Ctx): Drawn => {
  const W = SWidth(c) * 0.95
  const s = sCurve(c, 0, W, -c.osC, c.ch + c.osC, apt(c, 16, 42), 180 + apt(c, 18, 46), { inset: 0.05, spine: 0.9 })
  const e = c.ch * 0.1
  return P([s, line(W / 2, -e, W / 2, c.ch + e, c.flat(0), c.flat(0), c.V * 0.72)], [], 'round', 'round')
}

export const drawCent = (c: Ctx): Drawn => {
  const d = drawC(c)
  const W = c.w(c.xh * 0.7 + c.V * 1.25) * 0.9
  const e = c.xh * 0.14
  return { ...d, strokes: [...d.strokes, line(W * 0.52, -e, W * 0.52, c.xh + e, c.flat(0), c.flat(0), c.V * 0.72)] }
}

export const drawEuro = (c: Ctx): Drawn => {
  const W = CWidth(c) * 0.95, x0 = c.w(c.ch * 0.06)
  const t = c.Ht * 0.88
  const b = bowlFit(c, x0, W, -c.osC, c.ch + c.osC)
  return P(
    [openBowl(c, x0, W, -c.osC, c.ch + c.osC, apt(c, 0.2, 0.42), 1 - apt(c, 0.18, 0.4)), hbar(c, 0, b.cx + b.rx * 0.25, c.ch * 0.6, t), hbar(c, 0, b.cx + b.rx * 0.15, c.ch * 0.4, t)],
    [],
    'open',
    'open',
  )
}

export const drawSterling = (c: Ctx): Drawn => {
  const W = c.w(c.ch * 0.5 + c.V * 1.1), t = c.Ht * 0.95
  const top = c.ch + c.osC - c.Ht / 2
  const xs = W * 0.36
  const rx = (W * 0.92 - xs) / 2, cx = xs + rx, ry = c.ch * 0.22, cy = top - ry
  const th = lerp(32, 52, c.p.aperture)
  const p0 = { x: cx + rx * Math.cos((th * Math.PI) / 180), y: cy + ry * Math.sin((th * Math.PI) / 180) }
  const s = sk(p0.x, p0.y)
    .arc(cx, cy, rx, ry, th, 90, kS(c))
    .arc(cx, cy, rx, ry, 90, 180, kS(c), { ws: c.p.roundComp })
    .line(xs, t, { ws: 0.95 })
    .done(undefined, c.flat(0))
  return P([terms(c, s, 'start'), hbar(c, xs - W * 0.3, W, t / 2, t), hbar(c, xs - W * 0.24, xs + c.V * 0.5 + W * 0.16, c.ch * 0.46, c.Ht * 0.88)], [], 'open', 'open')
}

export const drawYen = (c: Ctx): Drawn => {
  const cy = { ...c, w: (n: number) => c.w(n) * 0.95 }
  const y = drawUpperY(cy)
  const W = cy.w(c.ch * 0.6 + c.V * 1.45), t = c.Ht * 0.85
  return { ...y, strokes: [...y.strokes, hbar(c, W * 0.14, W * 0.86, c.ch * 0.36, t), hbar(c, W * 0.14, W * 0.86, c.ch * 0.18, t)] }
}

export const drawSection = (c: Ctx): Drawn => {
  const top = c.ch + c.osC, bot = c.dsc * 0.55
  const H = top - bot, W = c.w(c.xh * 0.6 + c.V * 1.0)
  const th1 = apt(c, 20, 42), th2 = 180 + apt(c, 22, 44)
  const up = sCurve(c, 0, W, bot + H * 0.3, top, th1, th2, { spine: 0.9 })
  const lo = sCurve(c, 0, W, bot, bot + H * 0.7, th1, th2, { spine: 0.9 })
  return P([up, lo], [], 'round', 'round')
}

export const drawParagraph = (c: Ctx): Drawn => {
  const top = c.ch, bot = c.dsc * 0.7
  const W = c.w(c.ch * 0.52 + c.V * 0.9), t = c.Ht * 0.95
  const xr = W - c.V * 0.4, xi = W * 0.58
  const ym = c.ch * 0.4
  const tv = c.V * 0.82
  const yt = top
  const k = c.k * 1.05
  const ry = (yt - ym) / 2, cy = (yt + ym) / 2
  const xl = 0
  const solid: Contour = cw([
    { kind: 'C', p0: pt(xi, yt), c1: pt(xi - (xi - xl) * k, yt), c2: pt(xl, cy + ry * k), p1: pt(xl, cy) },
    { kind: 'C', p0: pt(xl, cy), c1: pt(xl, cy - ry * k), c2: pt(xi - (xi - xl) * k, ym), p1: pt(xi, ym) },
    { kind: 'L', p0: pt(xi, ym), p1: pt(xi, yt) },
  ])
  return P([line(xi, bot, xi, top, c.flat(0), c.flat(0), tv), line(xr, bot, xr, top, c.flat(0), c.flat(0), tv), hbar(c, xi, xr + tv / 2, top - t / 2, t)], [solid], 'round', 'stem')
}

const enclosed = (c: Ctx, inner: (m: Ctx) => Drawn, innerW: (m: Ctx) => number): Drawn => {
  const R = (c.ch + 2 * c.osC) / 2 + c.V * 0.15, cx = R, cyy = c.ch / 2
  const t = Math.max(c.H * 0.62, 12)
  const m = mini(c, 0.5, 0.5 * lerp(1.2, 1.0, heavyT(c)))
  const iw = innerW(m)
  const d = moveDrawn(inner(m), cx - iw / 2, cyy - m.ch / 2)
  return { strokes: [ring(c, cx, cyy, R, R, t, t)], contours: baked(m, d), left: 'round', right: 'round' }
}
export const drawCopyright = (c: Ctx): Drawn => enclosed(c, drawUpperC, (m) => CWidth(m) * 0.98)
export const drawRegistered = (c: Ctx): Drawn => enclosed(c, drawUpperR, (m) => m.w(m.ch * 0.53 + m.V * 1.38) * 1.04)

export const drawTrademark = (c: Ctx): Drawn => {
  const m = mini(c, 0.4, 0.4 * lerp(1.35, 1.1, heavyT(c)))
  const y0 = c.ch - m.ch
  const tW = m.w(m.ch * 0.54 + m.V * 1.0)
  const T = moveDrawn(drawUpperT(m), 0, y0)
  const M = moveDrawn(drawUpperM(m), tW + m.V * 0.6, y0)
  return { strokes: [], contours: [...baked(m, T), ...baked(m, M)], left: 'open', right: 'stem' }
}

export const drawDegree = (c: Ctx): Drawn => {
  const r = c.w(c.xh * 0.15) + c.V * 0.35, t = Math.min(lerp(c.H, c.V, 0.5) * 0.72, r * 0.6)
  return P([ring(c, r, c.ch - r, r, r, t, t * 0.9)], [], 'round', 'round')
}

const ordinal = (c: Ctx, draw: (m: Ctx) => Drawn, w: (m: Ctx) => number): Drawn => {
  const m = mini(c, 0.6, 0.6 * lerp(1.15, 0.95, heavyT(c)))
  const y0 = c.ch - m.xh - m.os
  const d = moveDrawn(draw(m), 0, y0)
  const t = m.Ht * 0.95
  const W = w(m)
  return { strokes: [hbar(c, 0, W, y0 - m.xh * 0.28 - t / 2, t)], contours: baked(m, d), left: 'open', right: 'open' }
}
export const drawOrdfeminine = (c: Ctx): Drawn => ordinal(c, drawA, (m) => m.w(m.xh * 0.6 + m.V * 1.45) * 0.96)
export const drawOrdmasculine = (c: Ctx): Drawn => ordinal(c, drawO, (m) => m.w(m.xh * 0.7 + m.V * 1.25))

// ---- ampersand & at ----

export const drawAmpersand = (c: Ctx): Drawn => {
  // wide enough for the pen to leave both counters open
  const W0 = c.w(c.ch * 0.66 + c.V * 1.3), W = c.pen.edge === 'exact' ? Math.max(W0, Math.min(c.V * 4, W0 * 1.2)) : W0
  const top = c.ch + c.osC - c.Ht / 2, bot = -c.osC + c.Ht / 2
  const ryU = c.ch * 0.19, cyU = top - ryU
  const rxU = W * 0.19 + c.V * 0.34, cxU = W * 0.38 + c.V * 0.08
  const xlU = cxU - rxU, xrU = cxU + rxU
  const yW = c.ch * 0.52
  const rxL = W * 0.34, cxL = c.Vr / 2 + rxL, ryL = (yW - bot) / 2, cyL = bot + ryL
  const xe = W - c.V * 0.5
  const rc = { ws: c.p.roundComp }
  const main = sk(xe, 0, { ws: 0.95 })
    .curve(pt(xe - (xe - xlU) * 0.5, (cyU - ryU) * 0.42), pt(xlU, cyU - ryU * 0.95), xlU, cyU, rc)
    .arc(cxU, cyU, rxU, ryU, 180, 90, kS(c))
    .arc(cxU, cyU, rxU, ryU, 90, 0, kS(c), rc)
    .curve(pt(xrU, cyU - ryU * 0.75), pt(cxL - rxL * 0.35, yW + c.ch * 0.01), cxL - rxL * 0.82, cyL + ryL * 0.5, { ws: 0.95 })
    .curve(pt(cxL - rxL * 1.0, cyL + ryL * 0.25), pt(cxL - rxL, cyL - ryL * 0.3), cxL - rxL * 0.8, cyL - ryL * 0.62, rc)
    .curve(pt(cxL - rxL * 0.55, bot - ryL * 0.02), pt(cxL + rxL * 0.35, bot), cxL + rxL * 0.6, bot + ryL * 0.08)
    .curve(pt(cxL + rxL * 1.05, bot + ryL * 0.3), pt(W * 0.88, c.ch * 0.26), W * 0.9, c.ch * 0.44, { ws: 0.92 })
    .done(c.flat(0))
  return P([terms(c, main, 'end')], [], 'round', 'diag')
}

export const drawAt = (c: Ctx): Drawn => {
  const W = c.w(c.ch * 1.08 + c.V * 1.2)
  const yb = c.dsc * 0.62, yt = c.ch + c.osC
  const t = lerp(c.H, c.V, 0.6) * 0.82
  const R = { cx: W / 2, cy: (yb + yt) / 2, rx: W / 2 - t / 2, ry: (yt - yb) / 2 - t / 2 }
  // inner bowl and stem
  const ih = c.xh * 0.86, iw = W * 0.4
  const iyb = R.cy - ih / 2 - c.xh * 0.02, ixc = R.cx - W * 0.05
  const bw = { cx: ixc, cy: iyb + ih / 2, rx: iw / 2 - t / 2, ry: ih / 2 - t / 2 }
  const xs = ixc + iw / 2 + t * 0.1
  const ang = -38
  const outerStart = { x: R.cx + R.rx * Math.cos((ang * Math.PI) / 180), y: R.cy + R.ry * Math.sin((ang * Math.PI) / 180) }
  const spiral = sk(xs, iyb + ih, { w: t })
    .line(xs, iyb + t * 0.9, { w: t })
    .curve(pt(xs, iyb - t * 0.2), pt(xs + (outerStart.x - xs) * 0.4, iyb - t * 0.3), outerStart.x - R.rx * 0.15, iyb + t * 0.1, { w: t * 0.95 })
    .curve(pt(outerStart.x + R.rx * 0.05, iyb + t * 0.4), pt(R.cx + R.rx, R.cy - R.ry * 0.25), R.cx + R.rx, R.cy, { w: t * 1.02 })
    .arc(R.cx, R.cy, R.rx, R.ry, 0, 90, kS(c), { w: t * 0.9 })
    .arc(R.cx, R.cy, R.rx, R.ry, 90, 180, kS(c), { w: t * 1.02 })
    .arc(R.cx, R.cy, R.rx, R.ry, 180, 270, kS(c), { w: t * 0.9 })
    .arc(R.cx, R.cy, R.rx, R.ry, 270, 305, kS(c), { w: t * 0.9 })
    .done(c.flat(0), tc(c, pt(1, 0.7)))
  return P([ring(c, bw.cx, bw.cy, bw.rx + t / 2, bw.ry + t / 2, t, t * 0.9), terms(c, spiral, 'end')], [], 'round', 'round')
}
