import { clamp, lerp, pt } from '../geometry'
import type { Ctx } from '../params'
import { fitted, sk } from '../skeleton'
import type { Stroke } from '../stroke'
import type { Drawn } from './types'
import { drawH, drawUpperO } from './control'
import { apt } from './lower'
import {
  beak, bowlFit, dLobe, diagFit, halves, hbar, hookStem, line, mirror, moveDrawn, OWidth, openBowl, quarter, sCurve, slab, stem, strokeFromCubics, subCub, terms,
} from './shapes'

const T = (c: Ctx) => c.Ht * 0.97
const TM = (c: Ctx) => c.Ht * 0.9
/** Where a line through (x0,y0)-(x1,y1) crosses height y. */
const xAtY = (x0: number, y0: number, x1: number, y1: number, y: number) => x0 + ((x1 - x0) * (y - y0)) / (y1 - y0)
const legSerifs = (c: Ctx, xs: number[], y: number, at: 'b' | 't', w = c.V) => xs.flatMap((x) => slab(c, x, y, at, 'both', w, 0.75))

export const drawUpperA = (c: Ctx): Drawn => {
  const W = c.w(c.ch * 0.66 + c.V * 1.55), xm = W / 2
  const l = diagFit(c, xm, c.ch, 0, 0, 0, -1)
  const r = diagFit(c, xm, c.ch, W, 0, 0, 1)
  const by = c.ch * 0.27, bt = TM(c)
  const bar = hbar(c, xAtY(xm, c.ch, l.x1, 0, by), xAtY(xm, c.ch, r.x1, 0, by), by, bt)
  return { strokes: [l.stroke, r.stroke, bar, ...legSerifs(c, [l.x1, r.x1], 0, 'b')], left: 'diag', right: 'diag' }
}

/** Δ / ∆: A's legs (no serifs) closed by a baseline bar whose ends are cut along the legs. */
export const drawUpperDelta = (c: Ctx): Drawn => {
  const W = c.w(c.ch * 0.64 + c.V * 1.5), xm = W / 2, t = T(c)
  const l = diagFit(c, xm, c.ch, 0, 0, 0, -1)
  const r = diagFit(c, xm, c.ch, W, 0, 0, 1)
  const along = (x1: number) => c.flat((Math.atan2(c.ch, xm - x1) * 180) / Math.PI)
  const bar = hbar(c, xAtY(xm, c.ch, l.x1, 0, t / 2), xAtY(xm, c.ch, r.x1, 0, t / 2), t / 2, t, along(l.x1), along(r.x1))
  return { strokes: [l.stroke, r.stroke, bar], left: 'diag', right: 'diag' }
}

export const drawUpperB = (c: Ctx): Drawn => {
  const W = c.w(c.ch * 0.5 + c.V * 1.35), x0 = c.V / 2, t = T(c), tm = TM(c)
  const ym = c.ch * 0.53
  const up = dLobe(c, x0, W - c.Vr / 2 - W * 0.07, ym, c.ch - t / 2, { tt: t, tb: tm })
  const lo = dLobe(c, x0, W - c.Vr / 2, t / 2, ym, { tt: tm, tb: t })
  return { strokes: [stem(c, x0, 0, c.ch), up, lo, ...slab(c, x0, c.ch, 't', 'l'), ...slab(c, x0, 0, 'b', 'l')], left: 'stem', right: 'round' }
}

export const CWidth = (c: Ctx) => c.w(c.ch * 0.68 + c.V * 1.22)
export const drawUpperC = (c: Ctx): Drawn => ({
  strokes: [openBowl(c, 0, CWidth(c), -c.osC, c.ch + c.osC, apt(c, 0.2, 0.42), 1 - apt(c, 0.18, 0.4))],
  left: 'round',
  right: 'open',
})

export const drawUpperD = (c: Ctx): Drawn => {
  const W = c.w(c.ch * 0.6 + c.V * 1.35), x0 = c.V / 2, t = T(c)
  const ry = (c.ch - t) / 2
  return {
    strokes: [stem(c, x0, 0, c.ch), dLobe(c, x0, W - c.Vr / 2, t / 2, c.ch - t / 2, { rx: ry * 0.92, tt: t, tb: t }), ...slab(c, x0, c.ch, 't', 'l'), ...slab(c, x0, 0, 'b', 'l')],
    left: 'stem',
    right: 'round',
  }
}

export const EWidth = (c: Ctx) => c.w(c.ch * 0.45 + c.V * 1.15)
export const drawUpperE = (c: Ctx): Drawn => {
  const W = EWidth(c), x0 = c.V / 2, t = T(c), tm = TM(c)
  return {
    strokes: [
      stem(c, x0, 0, c.ch),
      hbar(c, x0, W - c.V * 0.04, c.ch - t / 2, t),
      hbar(c, x0, W * 0.93, c.ch * 0.5 + tm * 0.1, tm),
      hbar(c, x0, W, t / 2, t),
      ...slab(c, x0, c.ch, 't', 'l'),
      ...slab(c, x0, 0, 'b', 'l'),
      ...beak(c, W - c.V * 0.04, c.ch, 1, t),
      ...beak(c, W, 0, -1, t),
    ],
    left: 'stem',
    right: 'open',
  }
}

export const drawUpperF = (c: Ctx): Drawn => {
  const W = EWidth(c) * 0.97, x0 = c.V / 2, t = T(c), tm = TM(c)
  return {
    strokes: [stem(c, x0, 0, c.ch), hbar(c, x0, W, c.ch - t / 2, t), hbar(c, x0, W * 0.92, c.ch * 0.47 + tm * 0.1, tm), ...slab(c, x0, c.ch, 't', 'l'), ...slab(c, x0, 0, 'b'), ...beak(c, W, c.ch, 1, t)],
    left: 'stem',
    right: 'open',
  }
}

export const drawUpperG = (c: Ctx): Drawn => {
  const W = c.w(c.ch * 0.72 + c.V * 1.25)
  const b = bowlFit(c, 0, W, -c.osC, c.ch + c.osC)
  const k = typeof c.kScale === 'number' ? c.k : fitted(c.kScale, b.rx, b.ry), q = (i: number) => quarter(b.cx, b.cy, b.rx, b.ry, i, k)
  const xR = b.cx + b.rx
  const bh = TM(c)
  const barTop = Math.max(b.cy + 2, c.ch * 0.5 + bh * 0.4)
  const cubs = [...halves([subCub(q(0), apt(c, 0.2, 0.42), 1)]), ...halves([q(1), q(2)]), ...halves([q(3)]), [pt(xR, b.cy), pt(xR, lerp(b.cy, barTop, 1 / 3)), pt(xR, lerp(b.cy, barTop, 2 / 3)), pt(xR, barTop)] as [ReturnType<typeof pt>, ReturnType<typeof pt>, ReturnType<typeof pt>, ReturnType<typeof pt>]]
  const s = strokeFromCubics(cubs, { end: c.flat(0), node: (i) => (i === 4 || i === 8 ? { ws: c.p.roundComp } : {}) })
  return {
    strokes: [terms(c, s, 'start'), hbar(c, b.cx + b.rx * 0.08, xR + c.Vr / 2, barTop - bh / 2, bh)],
    left: 'round',
    right: 'stem',
  }
}

export const drawUpperH = drawH

export const drawUpperI = (c: Ctx): Drawn => {
  const x0 = c.V / 2
  return { strokes: [stem(c, x0, 0, c.ch), ...slab(c, x0, c.ch, 't'), ...slab(c, x0, 0, 'b')], left: 'stem', right: 'stem' }
}

export const drawUpperJ = (c: Ctx): Drawn => {
  // the hook turns in no less than the pen needs
  const W0 = c.w(c.ch * 0.36 + c.V * 1.1), W = c.pen.edge === 'exact' ? Math.max(W0, (c.V + c.Vr) / 2 + c.V * 1.45) : W0, x1 = W - c.V / 2
  const rx = (x1 - c.Vr / 2) * 0.5
  const ry = clamp(rx * 1.1, c.V, c.ch * 0.35)
  return {
    strokes: [hookStem(c, x1, c.ch, -c.osC, -1, rx, ry, apt(c, 70, 50), { tail: 1, tailY: 1.5 }), ...slab(c, x1, c.ch, 't')],
    left: 'open',
    right: 'stem',
  }
}

export const drawUpperK = (c: Ctx): Drawn => {
  const W = c.w(c.ch * 0.56 + c.V * 1.5), x0 = c.V / 2
  const yj = c.ch * 0.36
  const bx = x0 + c.V * 0.25
  const top = diagFit(c, W - c.V * 0.04, c.ch, bx, yj, 1, 0, false, 0.95)
  const ax = top.x0
  const arm: Stroke = { nodes: [{ p: pt(ax, c.ch), w: top.w }, { p: pt(bx, yj), w: top.w * 0.85 }], segs: [{ kind: 'L' }], start: c.flat(0), end: c.flat(90) }
  const u = 0.4
  const sx = lerp(bx, ax, u), sy = lerp(yj, c.ch, u)
  const armAng = (Math.atan2(c.ch - yj, ax - bx) * 180) / Math.PI
  const leg = diagFit(c, sx, sy, W, 0, 0, 1)
  return {
    strokes: [stem(c, x0, 0, c.ch), arm, { ...leg.stroke, start: c.flat(armAng) }, ...slab(c, x0, c.ch, 't'), ...slab(c, x0, 0, 'b'), ...legSerifs(c, [ax], c.ch, 't', top.w), ...legSerifs(c, [leg.x1], 0, 'b', leg.w)],
    left: 'stem',
    right: 'diag',
  }
}

export const drawUpperL = (c: Ctx): Drawn => {
  const W = c.w(c.ch * 0.42 + c.V * 1.08), x0 = c.V / 2, t = T(c)
  return { strokes: [stem(c, x0, 0, c.ch), hbar(c, x0, W, t / 2, t), ...slab(c, x0, c.ch, 't'), ...slab(c, x0, 0, 'b', 'l'), ...beak(c, W, 0, -1, t)], left: 'stem', right: 'open' }
}

export const drawUpperM = (c: Ctx): Drawn => {
  const W = c.w(c.ch * 0.72 + c.V * 1.95), ws = 0.92
  const x0 = (c.V * ws) / 2, x1 = W - x0, a = c.V * 0.08
  const l = diagFit(c, 0, c.ch, W / 2 - a, 0, -1, 0, false, 0.86)
  const r = diagFit(c, W, c.ch, W / 2 + a, 0, 1, 0, false, 0.86)
  return {
    strokes: [stem(c, x0, 0, c.ch, ws), stem(c, x1, 0, c.ch, ws), l.stroke, r.stroke, ...[x0, x1].flatMap((x) => slab(c, x, 0, 'b', 'both', c.V * ws, 0.8)), ...slab(c, x0, c.ch, 't', 'l'), ...slab(c, x1, c.ch, 't', 'r')],
    left: 'stem',
    right: 'stem',
  }
}

export const drawUpperN = (c: Ctx): Drawn => {
  const W = c.w(c.ch * 0.58 + c.V * 1.45), ws = 0.88
  const x0 = (c.V * ws) / 2, x1 = W - x0
  const d = diagFit(c, 0, c.ch, W, 0, -1, 1, true)
  return {
    strokes: [stem(c, x0, 0, c.ch, ws), stem(c, x1, 0, c.ch, ws), d.stroke, ...slab(c, x0, 0, 'b', 'both', c.V * ws), ...slab(c, x0, c.ch, 't', 'l'), ...slab(c, x1, c.ch, 't', 'both', c.V * ws)],
    left: 'stem',
    right: 'stem',
  }
}

const pLobe = (c: Ctx, W: number, ym: number) => {
  const t = T(c), tm = TM(c)
  return dLobe(c, c.V / 2, W - c.Vr / 2, ym, c.ch - t / 2, { tt: t, tb: tm, rx: (c.ch - t / 2 - ym) * 0.55 })
}

export const drawUpperP = (c: Ctx): Drawn => {
  const W = c.w(c.ch * 0.5 + c.V * 1.32), x0 = c.V / 2
  return { strokes: [stem(c, x0, 0, c.ch), pLobe(c, W, c.ch * 0.42), ...slab(c, x0, c.ch, 't', 'l'), ...slab(c, x0, 0, 'b')], left: 'stem', right: 'round' }
}

export const drawUpperQ = (c: Ctx): Drawn => {
  const W = OWidth(c)
  const b = bowlFit(c, 0, W, -c.osC, c.ch + c.osC)
  const tail = diagFit(c, b.cx + b.rx * 0.18, b.cy - b.ry * 0.5, b.cx + b.rx + c.Vr * 0.55, -c.ch * 0.07 - c.V * 0.2, 0, 1)
  return { strokes: [...drawUpperO(c).strokes, tail.stroke], left: 'round', right: 'round' }
}

export const drawUpperR = (c: Ctx): Drawn => {
  const W = c.w(c.ch * 0.53 + c.V * 1.38), x0 = c.V / 2
  const ym = c.ch * 0.45
  const lobeW = W - c.V * 0.1
  const t = TM(c)
  const lx = lerp(x0, lobeW - c.Vr / 2, 0.5)
  const leg = diagFit(c, lx, ym - t / 2 + 1, W, 0, 0, 1)
  return {
    strokes: [stem(c, x0, 0, c.ch), pLobe(c, lobeW, ym), leg.stroke, ...slab(c, x0, c.ch, 't', 'l'), ...slab(c, x0, 0, 'b'), ...slab(c, leg.x1, 0, 'b', 'both', leg.w, 0.75)],
    left: 'stem',
    right: 'diag',
  }
}

export const SWidth = (c: Ctx) => c.w(c.ch * 0.5 + c.V * 1.25)
export const drawUpperS = (c: Ctx): Drawn => ({
  strokes: [sCurve(c, 0, SWidth(c), -c.osC, c.ch + c.osC, apt(c, 16, 42), 180 + apt(c, 18, 46), { inset: 0.05 })],
  left: 'round',
  right: 'round',
})

export const drawUpperT = (c: Ctx): Drawn => {
  const W = c.w(c.ch * 0.54 + c.V * 1.0), t = T(c)
  return {
    strokes: [hbar(c, 0, W, c.ch - t / 2, t), stem(c, W / 2, 0, c.ch - t / 2), ...slab(c, W / 2, 0, 'b'), ...beak(c, 0 + serifTW(c), c.ch, 1, t), ...beak(c, W, c.ch, 1, t)],
    left: 'open',
    right: 'open',
  }
}
const serifTW = (c: Ctx) => (c.p.serif === 'slab' ? Math.max(c.H * c.p.serifWeight, c.V * 0.28) : 0)

export const drawUpperU = (c: Ctx): Drawn => {
  const W = c.w(c.ch * 0.56 + c.V * 1.4), x0 = c.V / 2, x1 = W - c.V / 2
  const bot = -c.osC + c.Ht / 2
  const rx = (x1 - x0) / 2, ry = clamp(rx * 1.05, c.V, c.ch * 0.42), cy = bot + ry, kS = c.kScale
  const s = sk(x0, c.ch)
    .line(x0, cy)
    .arc(x0 + rx, cy, rx, ry, 180, 225, kS)
    .arc(x0 + rx, cy, rx, ry, 225, 270, kS)
    .arc(x0 + rx, cy, rx, ry, 270, 315, kS)
    .arc(x0 + rx, cy, rx, ry, 315, 360, kS)
    .line(x1, c.ch)
    .done(c.flat(0), c.flat(0))
  return { strokes: [s, ...slab(c, x0, c.ch, 't'), ...slab(c, x1, c.ch, 't')], left: 'stem', right: 'stem' }
}

export const drawUpperV = (c: Ctx): Drawn => {
  const W = c.w(c.ch * 0.64 + c.V * 1.5), a = c.V * 0.06
  const l = diagFit(c, 0, c.ch, W / 2 - a, 0, -1, 0)
  const r = diagFit(c, W, c.ch, W / 2 + a, 0, 1, 0)
  return { strokes: [l.stroke, r.stroke, ...legSerifs(c, [l.x0], c.ch, 't', l.w), ...legSerifs(c, [r.x0], c.ch, 't', r.w)], left: 'diag', right: 'diag' }
}

export const drawUpperW = (c: Ctx): Drawn => {
  const W = c.w(c.ch * 0.94 + c.V * 2.3), a = c.V * 0.06
  const x2 = W * 0.27, x4 = W * 0.73, xm = W / 2
  const s1 = diagFit(c, 0, c.ch, x2 - a, 0, -1, 0)
  const s4 = diagFit(c, W, c.ch, x4 + a, 0, 1, 0)
  const s2 = diagFit(c, x2 + a, 0, xm - a * 0.5, c.ch, 0, 0, false, 0.86)
  const s3 = diagFit(c, x4 - a, 0, xm + a * 0.5, c.ch, 0, 0, false, 0.86)
  return { strokes: [s1.stroke, s2.stroke, s3.stroke, s4.stroke, ...legSerifs(c, [s1.x0], c.ch, 't', s1.w), ...legSerifs(c, [s4.x0], c.ch, 't', s4.w)], left: 'diag', right: 'diag' }
}

export const drawUpperX = (c: Ctx): Drawn => {
  const W = c.w(c.ch * 0.6 + c.V * 1.48), d = W * 0.03
  const a = diagFit(c, d, c.ch, W, 0, -1, 1)
  const b = diagFit(c, W - d, c.ch, 0, 0, 1, -1)
  return {
    strokes: [a.stroke, b.stroke, ...legSerifs(c, [a.x0, b.x0], c.ch, 't', a.w), ...legSerifs(c, [a.x1, b.x1], 0, 'b', a.w)],
    left: 'diag',
    right: 'diag',
  }
}

export const drawUpperY = (c: Ctx): Drawn => {
  const W = c.w(c.ch * 0.6 + c.V * 1.45), xm = W / 2, yj = c.ch * 0.42
  const l = diagFit(c, 0, c.ch, xm, yj, -1, 0)
  const r = diagFit(c, W, c.ch, xm, yj, 1, 0)
  const ang = (s: { x0: number; x1: number }) => (Math.atan2(c.ch - yj, s.x0 - s.x1) * 180) / Math.PI
  return {
    strokes: [{ ...l.stroke, end: c.flat(ang(r)) }, { ...r.stroke, end: c.flat(ang(l)) }, stem(c, xm, 0, yj + c.V * 0.2), ...slab(c, xm, 0, 'b'), ...legSerifs(c, [l.x0], c.ch, 't', l.w), ...legSerifs(c, [r.x0], c.ch, 't', r.w)],
    left: 'diag',
    right: 'diag',
  }
}

export const drawUpperZ = (c: Ctx): Drawn => {
  const W = c.w(c.ch * 0.52 + c.V * 1.2), t = T(c)
  const d = diagFit(c, W - c.V * 0.04, c.ch - t / 2, c.V * 0.02, t / 2, 1, -1, true)
  return {
    strokes: [hbar(c, c.V * 0.1, W - c.V * 0.04, c.ch - t / 2, t), d.stroke, hbar(c, 0, W, t / 2, t), ...beak(c, c.V * 0.1 + serifTW(c), c.ch, 1, t), ...beak(c, W, 0, -1, t)],
    left: 'open',
    right: 'open',
  }
}

// ---- extended uppercase ----

export const drawUpperAE = (c: Ctx): Drawn => {
  const W = c.w(c.ch * 0.88 + c.V * 2.0), t = T(c), tm = TM(c)
  const xs = W * 0.5
  const d = diagFit(c, xs - c.V * 0.1, c.ch, 0, 0, 0, -1)
  const by = c.ch * 0.27
  return {
    strokes: [
      d.stroke,
      stem(c, xs, 0, c.ch),
      hbar(c, xAtY(d.x0, c.ch, d.x1, 0, c.ch - t / 2), W - c.V * 0.04, c.ch - t / 2, t),
      hbar(c, xs, W * 0.95, c.ch * 0.5 + tm * 0.1, tm),
      hbar(c, xs, W, t / 2, t),
      hbar(c, xAtY(d.x0, c.ch, d.x1, 0, by), xs, by, tm),
      ...legSerifs(c, [d.x1], 0, 'b', d.w),
      ...slab(c, xs, 0, 'b', 'l'),
      ...beak(c, W - c.V * 0.04, c.ch, 1, t),
      ...beak(c, W, 0, -1, t),
    ],
    left: 'diag',
    right: 'open',
  }
}

export const drawUpperOE = (c: Ctx): Drawn => {
  const t = T(c), tm = TM(c)
  const xs = c.w(c.ch * 0.6 + c.V * 1.1) - c.V / 2
  const ry = (c.ch + 2 * c.osC - c.Ht) / 2
  const bowlS = mirror(dLobe(c, 0, xs - c.Vr / 2, -c.osC + c.Ht / 2, c.ch + c.osC - c.Ht / 2, { rx: ry, tt: c.Ht, tb: c.Ht }), xs / 2)
  const W = xs + EWidth(c) * 0.95
  return {
    strokes: [bowlS, stem(c, xs, 0, c.ch), hbar(c, xs, W - c.V * 0.04, c.ch - t / 2, t), hbar(c, xs, W * 0.96, c.ch * 0.5 + tm * 0.1, tm), hbar(c, xs, W, t / 2, t), ...beak(c, W - c.V * 0.04, c.ch, 1, t), ...beak(c, W, 0, -1, t)],
    left: 'round',
    right: 'open',
  }
}

export const drawUpperOslash = (c: Ctx): Drawn => {
  const W = OWidth(c), e = c.V * 0.35
  return { strokes: [...drawUpperO(c).strokes, line(-e * 0.2, -c.osC - e, W + e * 0.2, c.ch + c.osC + e, c.flat(0), c.flat(0), c.H * 0.85)], left: 'round', right: 'round' }
}

export const drawUpperEth = (c: Ctx): Drawn => {
  const d = drawUpperD(c), x0 = c.V / 2, bh = TM(c)
  return { ...d, strokes: [...d.strokes, hbar(c, x0 - c.V / 2 - c.w(c.ch * 0.07), x0 + c.V / 2 + c.w(c.ch * 0.16), c.ch * 0.5 - bh * 0.1, bh)], anchorX: undefined }
}

export const drawUpperThorn = (c: Ctx): Drawn => {
  const W = c.w(c.ch * 0.5 + c.V * 1.32), x0 = c.V / 2, t = TM(c)
  const yb = c.ch * 0.2, yt = c.ch * 0.78
  return {
    strokes: [stem(c, x0, 0, c.ch), dLobe(c, x0, W - c.Vr / 2, yb + t / 2, yt - t / 2, { tt: t, tb: t, rx: (yt - yb) * 0.5 }), ...slab(c, x0, c.ch, 't'), ...slab(c, x0, 0, 'b')],
    left: 'stem',
    right: 'round',
  }
}

export const drawUpperLslash = (c: Ctx): Drawn => {
  const dx = c.w(c.ch * 0.06), x0 = c.V / 2 + dx
  const ym = c.ch * 0.46, e = c.w(c.ch * 0.14) + c.V * 0.4
  const l = moveDrawn(drawUpperL(c), dx, 0)
  return { ...l, strokes: [...l.strokes, line(x0 - e, ym - e * 0.5, x0 + e, ym + e * 0.5, c.flat(), c.flat(), c.H * 0.85)], left: 'open' }
}

export const drawUpperDcroat = drawUpperEth
