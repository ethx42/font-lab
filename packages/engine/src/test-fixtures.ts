import { pt, type Contour } from './geometry'
import type { Ctx } from './params'
import { sk } from './skeleton'
import type { Cap, Stroke } from './stroke'
import type { GlyphDef, Drawn } from './glyphs/types'
import { GLYPHS } from './glyphs'

/** Simple sans test glyphs for kerning/QA tests and calibration; only the control glyphs come from the registry. */
const reg = (name: string) => GLYPHS.find((d) => d.name === name)!.draw
const line = (x0: number, y0: number, x1: number, y1: number, start?: Cap, end?: Cap, w?: number): Stroke => ({ nodes: [{ p: pt(x0, y0), w }, { p: pt(x1, y1), w }], segs: [{ kind: 'L' }], start, end })
const nWidth = (c: Ctx) => c.w(c.xh * 0.6 + c.V * 1.45)
const HWidth = (c: Ctx) => c.w(c.ch * 0.6 + c.V * 1.4)
const poly = (...xy: number[]): Contour => {
  const ps = Array.from({ length: xy.length / 2 }, (_, i) => pt(xy[2 * i], xy[2 * i + 1]))
  return ps.map((p, i) => ({ kind: 'L' as const, p0: p, p1: ps[(i + 1) % ps.length] }))
}
const box = (x0: number, y0: number, x1: number, y1: number) => poly(x0, y0, x1, y0, x1, y1, x0, y1)

const vee = (c: Ctx, W: number, top: number, bar?: number): Drawn['strokes'] => {
  const h = c.V / 2
  const strokes = bar === undefined
    ? [line(h, top, W / 2, 0, c.flat(0), c.flat(0)), line(W / 2, 0, W - h, top, c.flat(0), c.flat(0))]
    : [line(h, 0, W / 2, top, c.flat(0), c.flat(0)), line(W / 2, top, W - h, 0, c.flat(0), c.flat(0))]
  if (bar !== undefined) strokes.push(line(W * 0.25, bar, W * 0.75, bar, c.flat(), c.flat(), c.H * 0.9))
  return strokes
}

const drawA = (c: Ctx): Drawn => ({ strokes: vee(c, c.w(c.ch * 0.82 + c.V), c.ch, c.ch * 0.3), left: 'diag', right: 'diag' })
const drawV = (c: Ctx): Drawn => ({ strokes: vee(c, c.w(c.ch * 0.8 + c.V), c.ch), left: 'diag', right: 'diag' })
const drawv = (c: Ctx): Drawn => ({ strokes: vee(c, c.w(c.xh * 0.85 + c.V), c.xh), left: 'diag', right: 'diag' })
const drawy = (c: Ctx): Drawn => {
  const W = c.w(c.xh * 0.85 + c.V)
  return { strokes: [...vee(c, W, c.xh), line(W / 2, 0, W * 0.3, c.dsc, c.flat(0), c.flat(0))], left: 'diag', right: 'diag' }
}
const drawT = (c: Ctx): Drawn => {
  const W = c.w(c.ch * 0.66 + c.V)
  return { strokes: [line(0, c.ch - c.H / 2, W, c.ch - c.H / 2, c.flat(90), c.flat(90), c.H), line(W / 2, 0, W / 2, c.ch - c.H / 2, c.flat(0), c.flat(0))], left: 'open', right: 'open' }
}
const drawL = (c: Ctx): Drawn => {
  const W = c.w(c.ch * 0.5 + c.V)
  return { strokes: [line(c.V / 2, 0, c.V / 2, c.ch, c.flat(0), c.flat(0)), line(c.V / 2, c.H / 2, W, c.H / 2, c.flat(90), c.flat(90), c.H)], left: 'stem', right: 'open' }
}
const drawF = (c: Ctx): Drawn => {
  const W = c.w(c.ch * 0.52 + c.V), x0 = c.V / 2
  return {
    strokes: [line(x0, 0, x0, c.ch, c.flat(0), c.flat(0)), line(x0, c.ch - c.H / 2, W, c.ch - c.H / 2, c.flat(90), c.flat(90), c.H), line(x0, c.ch * 0.5, W * 0.9, c.ch * 0.5, c.flat(90), c.flat(90), c.H)],
    left: 'stem',
    right: 'open',
  }
}
const drawP = (c: Ctx): Drawn => {
  const W = HWidth(c) * 0.95, x0 = c.V / 2, yb = c.ch * 0.45, r = (c.ch - yb) / 2
  const bowlS = sk(x0, c.ch - c.H / 2).line(W - r - c.V / 2, c.ch - c.H / 2).quad(W - c.V / 2, c.ch - r, 'h', c.k).quad(W - r - c.V / 2, yb + c.H / 2, 'v', c.k).line(x0, yb + c.H / 2).done(c.flat(90), c.flat(90))
  return { strokes: [line(x0, 0, x0, c.ch, c.flat(0), c.flat(0)), bowlS], left: 'stem', right: 'round' }
}
const drawY = (c: Ctx): Drawn => {
  const W = c.w(c.ch * 0.8 + c.V), h = c.V / 2, mid = c.ch * 0.42
  return { strokes: [line(h, c.ch, W / 2, mid, c.flat(0), c.flat(0)), line(W / 2, mid, W - h, c.ch, c.flat(0), c.flat(0)), line(W / 2, 0, W / 2, mid, c.flat(0), c.flat(0))], left: 'diag', right: 'diag' }
}
const drawr = (c: Ctx): Drawn => {
  const W = nWidth(c) * 0.62, x0 = c.V / 2
  const arm = sk(x0, c.xh * 0.6, { w: c.H * c.p.joinThin }).quad(W * 0.62, c.xh + c.os - c.Ht / 2, 'v', c.k).line(W, c.xh + c.os - c.Ht / 2).done(c.flat(), c.flat(90))
  return { strokes: [line(x0, 0, x0, c.xh, c.flat(0), c.flat(0)), arm], left: 'stem', right: 'open' }
}
const dot = (c: Ctx) => Math.round(c.V * 1.15)
const drawPeriod = (c: Ctx): Drawn => ({ strokes: [], contours: [box(0, 0, dot(c), dot(c))], left: 'round', right: 'round' })
const drawComma = (c: Ctx): Drawn => {
  const d = dot(c)
  return { strokes: [], contours: [box(0, 0, d, d), poly(0, -d * 1.2, d * 0.45, -d * 1.2, d, d * 0.5, d * 0.4, d * 0.5)], left: 'round', right: 'round' }
}
const drawQuote = (c: Ctx): Drawn => ({ strokes: [], contours: [box(0, c.ch - c.ch * 0.3, c.V, c.ch)], left: 'stem', right: 'stem' })
const drawGuillemet = (c: Ctx): Drawn => {
  const w = c.xh * 0.3, y = c.xh / 2, t = c.V * 0.8
  const chev = (x: number) => poly(x, y, x + w, y + w, x + w + t, y + w, x + t, y, x + w + t, y - w, x + w, y - w)
  return { strokes: [], contours: [chev(0), chev(w * 0.9)], left: 'diag', right: 'diag' }
}
const drawEacute = (c: Ctx): Drawn => {
  const e = reg('e')(c), W = c.w(c.xh * 0.7 + c.V * 1.25) * 0.97
  return { ...e, contours: [poly(W * 0.45, c.xh + 60, W * 0.45 + c.V, c.xh + 60, W * 0.75 + c.V, c.ch, W * 0.75, c.ch)] }
}
const drawI = (c: Ctx): Drawn => ({ strokes: [line(c.V / 2, 0, c.V / 2, c.ch, c.flat(0), c.flat(0))], left: 'stem', right: 'stem' })
const drawl = (c: Ctx): Drawn => ({ strokes: [line(c.V / 2, 0, c.V / 2, c.asc, c.flat(0), c.flat(0))], left: 'stem', right: 'stem' })
const drawZero = (c: Ctx): Drawn => {
  const W = c.w(c.ch * 0.56 + c.V), cx = W / 2, cy = c.ch / 2, rx = W / 2 - c.V / 2, ry = c.ch / 2 + c.osC - c.H / 2
  const ring = sk(cx + rx, cy).quad(cx, cy + ry, 'v', c.k).quad(cx - rx, cy, 'h', c.k).quad(cx, cy - ry, 'v', c.k).closeQuad('h', c.k)
  return { strokes: [ring], left: 'round', right: 'round', advance: Math.round(W + c.xh * 0.2), center: true }
}

const g = (name: string, unicode: number, category: GlyphDef['category'], draw: GlyphDef['draw'], kl?: string, kr?: string, base?: string): GlyphDef => ({ name, unicode, category, draw, kl, kr, base })

export const FIXTURE_DEFS: GlyphDef[] = [
  g('H', 0x48, 'upper', reg('H'), 'H', 'H'),
  g('O', 0x4f, 'upper', reg('O'), 'O', 'O'),
  g('A', 0x41, 'upper', drawA, 'A', 'A'),
  g('V', 0x56, 'upper', drawV, 'V', 'V'),
  g('T', 0x54, 'upper', drawT, 'T', 'T'),
  g('L', 0x4c, 'upper', drawL, 'H', 'L'),
  g('F', 0x46, 'upper', drawF, 'H', 'F'),
  g('P', 0x50, 'upper', drawP, 'H', 'P'),
  g('Y', 0x59, 'upper', drawY, 'Y', 'Y'),
  g('I', 0x49, 'upper', drawI, 'H', 'H'),
  g('n', 0x6e, 'lower', reg('n'), 'n', 'n'),
  g('o', 0x6f, 'lower', reg('o'), 'o', 'o'),
  g('a', 0x61, 'lower', reg('a'), 'a', 'n'),
  g('e', 0x65, 'lower', reg('e'), 'o', 'e'),
  g('r', 0x72, 'lower', drawr, 'n', 'r'),
  g('l', 0x6c, 'lower', drawl, 'n', 'n'),
  g('v', 0x76, 'lower', drawv, 'v', 'v'),
  g('y', 0x79, 'lower', drawy, 'v', 'v'),
  g('eacute', 0xe9, 'accented', drawEacute, 'o', 'e', 'e'),
  g('period', 0x2e, 'punct', drawPeriod, 'period', 'period'),
  g('comma', 0x2c, 'punct', drawComma, 'period', 'period'),
  g('quotesingle', 0x27, 'punct', drawQuote, 'quote', 'quote'),
  g('guillemotleft', 0xab, 'punct', drawGuillemet, 'guillemotleft', 'guillemotleft'),
  g('zero', 0x30, 'figure', drawZero, 'zero', 'zero'),
  g('space', 0x20, 'space', reg('space')),
]
