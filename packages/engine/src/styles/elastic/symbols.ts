import { type Pt, pt } from '../../geometry'
import type { Stroke } from '../../stroke'
import { sk } from '../../skeleton'
import { type Frame, type Out, type RoofKind, Hz, V, accentLine, block, cut, flush, onBase, path, poly, ring, roof, roofC } from './kit'
import { LETTERS } from './letters'

type Draw = (f: Frame) => Out
const box = (f: Frame) => f.W + f.s
export const dotSize = (f: Frame) => Math.round(f.s * 1.3 + 0.02 * f.Hb)
const dotGap = (f: Frame) => 0.07 * f.Hb + f.s * 0.3

// ---- accents: they ride the roof of the alternate they sit on ----

export type Mark = 'acute' | 'dieresis' | 'tilde'

export const markStrokes = (mark: Mark, o: Out): Stroke[] => {
  const f = o.f, line = accentLine(o)
  const gap = Math.max(0.08 * f.Hb, f.s * 1.2)
  const at = (x: number, dy: number) => pt(x, line(x) + gap + dy)
  if (mark === 'acute') {
    const aw = 0.055 * f.Hb + 0.02 * f.W, ah = 0.16 * f.Hb
    return [poly(f, [at(f.xm - aw, 0), at(f.xm + aw, ah)], Hz, Hz)]
  }
  if (mark === 'dieresis') {
    const d = dotSize(f), sep = d * 0.5 + 0.02 * f.Hb + 0.12 * f.W
    return [-1, 1].map((sd) => {
      const q = at(f.xm + sd * sep, 0)
      return block(q.x, q.y, q.y + d, d)
    })
  }
  const tw = 0.04 * f.Hb + 0.3 * f.W, th = 0.08 * f.Hb
  const P = (dx: number, dy: number) => at(f.xm + dx, dy)
  const p1 = P(-tw / 3, th), p2 = P(tw / 3, 0), p3 = P(tw, th * 0.8), o2 = { w: f.s }
  const s0 = P(-tw, th * 0.2)
  return [
    sk(s0.x, s0.y, o2)
      .curve(P(-tw * 0.88, th * 0.72), P(-tw / 3 - tw * 0.26, th), p1.x, p1.y, o2)
      .curve(P(-tw / 3 + tw * 0.34, th), P(tw / 3 - tw * 0.34, 0), p2.x, p2.y, o2)
      .curve(P(tw / 3 + tw * 0.26, 0), P(tw * 0.88, th * 0.28), p3.x, p3.y, o2)
      .done(),
  ]
}

// ---- figures (they carry the roof too) ----

const zero: Draw = (f) => LETTERS.O.draw(f)

const one: Draw = (f) => {
  const [a, m, b] = roof(f, 0, f.x1)
  return { strokes: [poly(f, [a, m, b, pt(f.x1, 0)], V, Hz)], width: box(f), left: 'open', right: 'stem', top: 'closed', f }
}

const two: Draw = (f) => {
  const [a, m, b] = roof(f, 0, f.x1)
  const k = pt(f.x1, f.F + 0.04 * f.Hb)
  const e = flush(f, 0, k, () => f.hs, () => 0, 'min')
  return {
    strokes: [poly(f, [a, m, b, k, e], V, Hz), poly(f, [pt(0, f.hs), pt(box(f), f.hs)], V, V)],
    width: box(f), left: 'open', right: 'open', top: 'closed', f,
  }
}

const three: Draw = (f) => {
  const [a, m, b] = roof(f, 0, f.x1)
  return {
    strokes: [path(f, a.x, a.y).L(m, true).L(b, true).L(pt(f.x1, f.ry)).Q(pt(f.xm, f.bot), 'v').L(pt(0, f.bot)).done(V, V), poly(f, [pt(f.x0 + f.W * 0.3, f.F), pt(f.x1, f.F)], V, V)],
    width: box(f), left: 'open', right: 'round', top: 'closed', f,
  }
}

const four: Draw = (f) => {
  const xs = f.x0 + f.W * 0.7
  return {
    strokes: [poly(f, [pt(f.x0, f.top(f.x0)), pt(f.x0, f.F), pt(box(f), f.F)], cut(f.ang(f.x0)), V), poly(f, [pt(xs, 0), pt(xs, f.top(xs))], Hz, cut(f.ang(xs, true)))],
    width: box(f), left: 'stem', right: 'open', top: 'open', f,
  }
}

const five: Draw = (f) => {
  const [a, m, b] = roof(f, f.x0, box(f))
  const r = 0.1 * f.Hb
  return {
    strokes: [path(f, b.x, b.y).L(m, true).L(a, true).L(pt(f.x0, f.F), true).L(pt(f.x1 - r, f.F)).Q(pt(f.x1, f.F - r), 'h').L(pt(f.x1, f.ry)).Q(pt(f.xm, f.bot), 'v').L(pt(0, f.bot)).done(V, V)],
    width: box(f), left: 'open', right: 'round', top: 'closed', f,
  }
}

const six: Draw = (f) => {
  const [a, m, b] = roof(f, f.x0, box(f))
  const r = 0.1 * f.Hb
  return {
    strokes: [path(f, b.x, b.y).L(m, true).L(a, true).L(pt(f.x0, f.ry)).Q(pt(f.xm, f.bot), 'v').Q(pt(f.x1, f.ry), 'h').L(pt(f.x1, f.F - r)).Q(pt(f.x1 - r, f.F), 'v').L(pt(f.x0, f.F)).done(V, V)],
    width: box(f), left: 'round', right: 'round', top: 'closed', f,
  }
}

const seven: Draw = (f) => {
  const [a, m, b] = roof(f, 0, box(f))
  const lo = pt(f.x0 + f.W * 0.2, 0)
  const t = flush(f, box(f), lo, (x) => roofC(f, x), (x) => f.ang(x, true), 'max')
  return { strokes: [poly(f, [a, m, b], V, V), poly(f, [t, lo], cut(f.ang(t.x, true)), Hz)], width: box(f), left: 'open', right: 'open', top: 'closed', f }
}

const eight: Draw = (f) => {
  const u0 = f.x0 + f.W * 0.07, u1 = f.x1 - f.W * 0.07
  const [a, m, b] = roof(f, u0, u1)
  return {
    strokes: [ring(f, [a, m, b, pt(u1, f.F), pt(u0, f.F)]), path(f, f.x0, f.F, true).L(pt(f.x1, f.F), true).L(pt(f.x1, f.ry)).Q(pt(f.xm, f.bot), 'v').Q(pt(f.x0, f.ry), 'h').close()],
    width: box(f), left: 'round', right: 'round', top: 'closed', f,
  }
}

const nine: Draw = (f) => {
  const [a, m, b] = roof(f)
  const r = 0.1 * f.Hb
  return {
    strokes: [path(f, f.x1, f.F).L(pt(f.x0 + r, f.F)).Q(pt(f.x0, f.F + r), 'h').L(a, true).L(m, true).L(b, true).L(pt(f.x1, f.ry)).Q(pt(f.xm, f.bot), 'v').L(pt(0, f.bot)).done(V, V)],
    width: box(f), left: 'round', right: 'round', top: 'closed', f,
  }
}

// ---- punctuation (flat frames: punctuation never takes the roof) ----

const dotted = (f: Frame, x: number, y: number) => block(x, y, y + dotSize(f), dotSize(f))

const period: Draw = (f) => ({ strokes: [dotted(f, dotSize(f) / 2, 0)], width: dotSize(f), left: 'punct', right: 'punct', top: 'open', f })

const commaStroke = (f: Frame, y = 0): Stroke => {
  const d = dotSize(f)
  return { nodes: [{ p: pt(d * 0.62, y + d), w: d * 0.8 }, { p: pt(d * 0.32, y - d * 0.62), w: d * 0.8 }], segs: [{ kind: 'L' }], start: Hz, end: Hz }
}
const comma: Draw = (f) => ({ strokes: [commaStroke(f)], width: dotSize(f), left: 'punct', right: 'punct', top: 'open', f })
const colon: Draw = (f) => ({ strokes: [dotted(f, dotSize(f) / 2, 0), dotted(f, dotSize(f) / 2, 0.42 * f.Hb)], width: dotSize(f), left: 'punct', right: 'punct', top: 'open', f })
const semicolon: Draw = (f) => ({ strokes: [commaStroke(f), dotted(f, dotSize(f) / 2, 0.42 * f.Hb)], width: dotSize(f), left: 'punct', right: 'punct', top: 'open', f })

const exclam: Draw = (f) => {
  const d = dotSize(f), x = d / 2
  return { strokes: [poly(f, [pt(x, f.Hb), pt(x, d + dotGap(f))], Hz, Hz), dotted(f, x, 0)], width: d, left: 'punct', right: 'punct', top: 'open', f }
}
const exclamdown: Draw = (f) => {
  const d = dotSize(f), x = d / 2
  return { strokes: [poly(f, [pt(x, f.Hb - d - dotGap(f)), pt(x, 0)], Hz, Hz), dotted(f, x, f.Hb - d)], width: d, left: 'punct', right: 'punct', top: 'open', f }
}

const question: Draw = (f) => {
  const d = dotSize(f), xq = f.x0 + f.W * 0.45, yq = 0.46 * f.Hb, t = f.Hb - f.hs
  return {
    strokes: [poly(f, [pt(f.x0, f.Hb - 0.3 * f.Hb), pt(f.x0, t), pt(f.x1, t), pt(f.x1, yq), pt(xq, yq), pt(xq, d + dotGap(f))], Hz, Hz), dotted(f, xq, 0)],
    width: box(f), left: 'open', right: 'stem', top: 'open', f,
  }
}

const rot = (q: Pt, cx: number, cy: number) => pt(2 * cx - q.x, 2 * cy - q.y)
const rot180 = (s: Stroke, cx: number, cy: number): Stroke => ({
  ...s,
  nodes: s.nodes.map((n) => ({ ...n, p: rot(n.p, cx, cy) })),
  segs: s.segs.map((g) => (g.kind === 'L' ? g : { kind: 'C', c1: rot(g.c1, cx, cy), c2: rot(g.c2, cx, cy) })),
})
const questiondown: Draw = (f) => {
  const q = question(f)
  return { ...q, strokes: q.strokes.map((s) => rot180(s, box(f) / 2, f.Hb / 2)), left: 'stem', right: 'open' }
}

const hyphen: Draw = (f) => ({ strokes: [poly(f, [pt(0, f.F), pt(f.W, f.F)], V, V)], width: f.W, left: 'punct', right: 'punct', top: 'open', f })

const chevrons = (f: Frame, dir: 1 | -1): Out => {
  const cw = 0.1 * f.Hb + 0.06 * f.W, ch = 0.11 * f.Hb, gap = 0.06 * f.Hb + 0.08 * f.W + f.s
  const half = Math.atan2(ch, cw)
  const tip = f.hs / Math.sin(half)
  const width = tip + gap + cw + f.hs * Math.sin(half)
  const flip = (q: Pt) => (dir === -1 ? q : pt(width - q.x, q.y))
  const one = (x: number) => [pt(x + cw, f.F + ch), pt(x, f.F), pt(x + cw, f.F - ch)].map(flip)
  return { strokes: [tip, tip + gap].map((x) => poly(f, one(x))), width, left: 'punct', right: 'punct', top: 'open', f }
}

const quotesingle: Draw = (f) => ({ strokes: [poly(f, [pt(f.hs, f.Hb), pt(f.hs, f.Hb * 0.76)], Hz, Hz)], width: f.s, left: 'punct', right: 'punct', top: 'open', f })
const quotedbl: Draw = (f) => {
  const g = f.s + 0.05 * f.Hb + 0.06 * f.W
  return { strokes: [0, g].map((dx) => poly(f, [pt(f.hs + dx, f.Hb), pt(f.hs + dx, f.Hb * 0.76)], Hz, Hz)), width: f.s + g, left: 'punct', right: 'punct', top: 'open', f }
}

const ampersand: Draw = (f) => {
  const xa = f.x0 + f.W * 0.14, xb = f.x0 + f.W * 0.62, yU = 0.58 * f.Hb, t = f.Hb - f.hs
  const leg = onBase(f, box(f), pt(xa, yU), 'max')
  const r = 0.16 * f.Hb
  return {
    strokes: [
      path(f, leg.x, leg.y).L(pt(xa, yU), true).L(pt(xa, t), true).L(pt(xb, t), true).L(pt(xb, yU), true).L(pt(f.x0, 0.34 * f.Hb), true)
        .L(pt(f.x0, r)).Q(pt(f.x0 + f.W * 0.16, f.hs), 'v').L(pt(f.x0 + f.W * 0.56, f.hs), true).L(pt(f.x1, 0.4 * f.Hb)).done(Hz, Hz),
    ],
    width: box(f), left: 'round', right: 'diag', top: 'open', f,
  }
}

const at: Draw = (f) => {
  const xa = f.x0 + f.W * 0.27, xb = f.x0 + f.W * 0.64, ya = 0.24 * f.Hb, yb = 0.62 * f.Hb, t = f.Hb - f.hs
  return {
    strokes: [
      ring(f, [pt(xa, ya), pt(xb, ya), pt(xb, yb), pt(xa, yb)]),
      path(f, xb, yb).L(pt(xb, ya), true).L(pt(f.x1, ya), true).L(pt(f.x1, t), true).L(pt(f.x0, t), true).L(pt(f.x0, 0.22 * f.Hb)).Q(pt(f.x0 + f.W * 0.14, f.hs), 'v').L(pt(f.x1 - f.W * 0.04, f.hs)).done(Hz, V),
    ],
    width: box(f), left: 'round', right: 'round', top: 'open', f,
  }
}

const euro: Draw = (f) => {
  const xw = f.W * 0.16 + f.hs, t = f.Hb - f.hs
  return {
    strokes: [
      path(f, box(f), t).L(pt(xw, t), true).L(pt(xw, f.ry)).Q(pt((xw + f.x1) / 2, f.bot), 'v').Q(pt(f.x1, f.ry), 'h').L(pt(f.x1, f.ry + 0.07 * f.Hb)).done(V, Hz),
      poly(f, [pt(0, 0.56 * f.Hb), pt(xw + f.W * 0.46, 0.56 * f.Hb)], V, V),
      poly(f, [pt(0, 0.4 * f.Hb), pt(xw + f.W * 0.4, 0.4 * f.Hb)], V, V),
    ],
    width: box(f), left: 'open', right: 'open', top: 'open', f,
  }
}

const notdef: Draw = (f) => ({
  strokes: [ring(f, [pt(f.x0, f.hs), pt(f.x1, f.hs), pt(f.x1, f.Hb - f.hs), pt(f.x0, f.Hb - f.hs)])],
  width: box(f), left: 'punct', right: 'punct', top: 'open', f,
})

type Sym = { ch: string | null; w: number; draw: Draw; flat?: boolean; roof?: RoofKind }

/** Figures take the roof; punctuation stays flat. */
export const SYMBOLS: Record<string, Sym> = {
  '.notdef': { ch: null, w: 400, draw: notdef, flat: true },
  zero: { ch: '0', w: 370, draw: zero }, one: { ch: '1', w: 200, draw: one, roof: 'shed' }, two: { ch: '2', w: 360, draw: two, roof: 'shed' },
  three: { ch: '3', w: 350, draw: three, roof: 'shed' }, four: { ch: '4', w: 400, draw: four }, five: { ch: '5', w: 360, draw: five, roof: 'shed' },
  six: { ch: '6', w: 370, draw: six, roof: 'shed' }, seven: { ch: '7', w: 360, draw: seven, roof: 'shed' }, eight: { ch: '8', w: 380, draw: eight },
  nine: { ch: '9', w: 370, draw: nine },
  period: { ch: '.', w: 0, draw: period, flat: true }, comma: { ch: ',', w: 0, draw: comma, flat: true },
  colon: { ch: ':', w: 0, draw: colon, flat: true }, semicolon: { ch: ';', w: 0, draw: semicolon, flat: true },
  exclam: { ch: '!', w: 0, draw: exclam, flat: true }, exclamdown: { ch: '¡', w: 0, draw: exclamdown, flat: true },
  question: { ch: '?', w: 300, draw: question, flat: true }, questiondown: { ch: '¿', w: 300, draw: questiondown, flat: true },
  hyphen: { ch: '-', w: 220, draw: hyphen, flat: true },
  guillemetleft: { ch: '«', w: 300, draw: (f) => chevrons(f, -1), flat: true }, guillemetright: { ch: '»', w: 300, draw: (f) => chevrons(f, 1), flat: true },
  quotesingle: { ch: "'", w: 0, draw: quotesingle, flat: true }, quotedbl: { ch: '"', w: 0, draw: quotedbl, flat: true },
  ampersand: { ch: '&', w: 460, draw: ampersand, flat: true }, at: { ch: '@', w: 640, draw: at, flat: true },
  euro: { ch: '€', w: 420, draw: euro, flat: true },
}
