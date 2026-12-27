import { clamp, lerp, pt } from '../geometry'
import type { Ctx } from '../params'
import { sk } from '../skeleton'
import type { Stroke } from '../stroke'
import type { Drawn } from './types'
import { sideBearing } from '../build'
import { arch, drawA, drawE, drawO } from './control'
import {
  bowl, bowlFit, diag, diagSpan, dot, dotSize, halfRun, hbar, hookStem, inkBox, line, lobe, moveDrawn, nWidth, oWidth, openBowl, rot180,
  sCurve, slab, stem, terms,
} from './shapes'

export const bWidth = (c: Ctx) => c.w(c.xh * 0.66 + c.V * 1.4)
const JT = 0.6, JB = 0.36
const kS = (c: Ctx) => c.kScale
export const apt = (c: Ctx, closed: number, open: number) => lerp(closed, open, c.p.aperture)

/** i/j dot center height. */
export const iDotY = (c: Ctx) => {
  const d = dotSize(c)
  return Math.max(lerp(c.xh, c.asc, 0.93), c.xh + d + Math.max(c.V * 0.42, 26)) - d / 2
}

const xlobe = (c: Ctx, x0: number, x1: number) => lobe(c, x0, x1, -c.os, c.xh + c.os, c.xh * JT, c.xh * JB)

export const drawB = (c: Ctx): Drawn => {
  const W = bWidth(c), x0 = c.V / 2
  return { strokes: [stem(c, x0, 0, c.asc), xlobe(c, x0, W - c.Vr / 2), ...slab(c, x0, c.asc, 't', 'l')], left: 'stem', right: 'round' }
}

export const drawD = (c: Ctx): Drawn => {
  const W = bWidth(c), x0 = W - c.V / 2
  return {
    strokes: [stem(c, x0, 0, c.asc), xlobe(c, x0, c.Vr / 2), ...slab(c, x0, c.asc, 't', 'l'), ...slab(c, x0, 0, 'b', 'r')],
    left: 'round',
    right: 'stem',
  }
}

export const drawP = (c: Ctx): Drawn => {
  const W = bWidth(c), x0 = c.V / 2
  return {
    strokes: [stem(c, x0, c.dsc, c.xh), xlobe(c, x0, W - c.Vr / 2), ...slab(c, x0, c.xh, 't', 'l'), ...slab(c, x0, c.dsc, 'b')],
    left: 'stem',
    right: 'round',
  }
}

export const drawQ = (c: Ctx): Drawn => {
  const W = bWidth(c), x0 = W - c.V / 2
  return {
    strokes: [stem(c, x0, c.dsc, c.xh), xlobe(c, x0, c.Vr / 2), ...slab(c, x0, c.dsc, 'b')],
    left: 'round',
    right: 'stem',
  }
}

/** Descender hook geometry shared by g, j, y-like tails. */
const descHook = (c: Ctx, x: number, top: number, dir: 1 | -1, span: number) => {
  const yEdge = c.dsc - c.os * 0.5
  const ry = clamp((c.xh * 0.5 + c.dsc) * 0 + (-c.dsc) * 0.42, c.V * 0.9, -c.dsc * 0.7)
  return hookStem(c, x, top, yEdge, dir, Math.max(span, c.V * 0.95), ry, apt(c, 60, 40), { tail: 1.05, tailY: 1.05 })
}

export const drawG = (c: Ctx): Drawn => {
  const W = bWidth(c), x0 = W - c.V / 2
  const span = (x0 - c.Vr / 2) * 0.5
  return {
    strokes: [descHook(c, x0, c.xh, -1, span), xlobe(c, x0, c.Vr / 2), ...slab(c, x0, c.xh, 't', 'r')],
    left: 'round',
    right: 'stem',
  }
}

export const drawH = (c: Ctx): Drawn => {
  const W = nWidth(c), x0 = c.V / 2, x1 = W - c.V / 2
  return {
    strokes: [stem(c, x0, 0, c.asc), arch(c, x0, x1, c.xh + c.os), ...slab(c, x0, c.asc, 't', 'l'), ...slab(c, x0, 0, 'b'), ...slab(c, x1, 0, 'b')],
    left: 'stem',
    right: 'stem',
  }
}

export const drawM = (c: Ctx): Drawn => {
  const W = c.w(c.xh * 1.06 + c.V * 2.05), x0 = c.V / 2, x1 = W - c.V / 2, xm = W / 2
  return {
    strokes: [
      stem(c, x0, 0, c.xh),
      arch(c, x0, xm, c.xh + c.os),
      arch(c, xm, x1, c.xh + c.os),
      ...slab(c, x0, c.xh, 't', 'l'),
      ...slab(c, x0, 0, 'b'),
      ...slab(c, xm, 0, 'b'),
      ...slab(c, x1, 0, 'b'),
    ],
    left: 'stem',
    right: 'stem',
  }
}

export const drawU = (c: Ctx): Drawn => {
  const W = nWidth(c), x0 = c.V / 2, x1 = W - c.V / 2
  return {
    strokes: [stem(c, x1, 0, c.xh), rot180(arch(c, x0, x1, c.xh + c.os), W / 2, c.xh / 2), ...slab(c, x0, c.xh, 't', 'l'), ...slab(c, x1, c.xh, 't', 'l'), ...slab(c, x1, 0, 'b', 'r')],
    left: 'stem',
    right: 'stem',
  }
}

export const drawDotlessI = (c: Ctx): Drawn => {
  const x0 = c.V / 2
  return { strokes: [stem(c, x0, 0, c.xh), ...slab(c, x0, c.xh, 't', 'l'), ...slab(c, x0, 0, 'b')], left: 'stem', right: 'stem' }
}

export const drawI = (c: Ctx): Drawn => ({ ...drawDotlessI(c), contours: [dot(c, c.V / 2, iDotY(c))] })

const jStem = (c: Ctx) => {
  const x0 = c.V / 2
  return descHook(c, x0, c.xh, -1, c.w(c.xh * 0.16) + c.V * 0.3)
}
export const drawDotlessJ = (c: Ctx): Drawn => ({ strokes: [jStem(c), ...slab(c, c.V / 2, c.xh, 't', 'l')], left: 'open', right: 'stem', anchorX: c.V / 2 })
export const drawJ = (c: Ctx): Drawn => ({ ...drawDotlessJ(c), contours: [dot(c, c.V / 2, iDotY(c))] })

export const drawL = (c: Ctx): Drawn => {
  const x0 = c.V / 2
  return { strokes: [stem(c, x0, 0, c.asc), ...slab(c, x0, c.asc, 't', 'l'), ...slab(c, x0, 0, 'b')], left: 'stem', right: 'stem' }
}

export const drawR = (c: Ctx): Drawn => {
  const x0 = c.V / 2
  const top = c.xh + c.os - c.Ht / 2
  const jy = c.xh * JT
  const xT = x0 + c.w(c.xh * 0.34) + c.V * 0.5
  const xs = lerp(x0, xT, 0.56)
  const yT = top - c.xh * 0.07 - c.V * 0.12
  const arm = sk(x0, jy, { w: c.H * c.p.joinThin })
    .curve(pt(x0 + (xs - x0) * 0.1, jy + (top - jy) * 0.62), pt(xs - (xs - x0) * c.k * 0.95, top), xs, top)
    .curve(pt(xs + (xT - xs) * 0.5, top), pt(xT - (xT - xs) * 0.12, yT + (top - yT) * 0.5), xT, yT)
    .done(c.flat())
  return {
    strokes: [stem(c, x0, 0, c.xh), terms(c, arm, 'end'), ...slab(c, x0, c.xh, 't', 'l'), ...slab(c, x0, 0, 'b', 'both', c.V, 1.15)],
    left: 'stem',
    right: 'open',
  }
}

export const drawC = (c: Ctx): Drawn => {
  const W = oWidth(c) * 0.9
  return { strokes: [openBowl(c, 0, W, -c.os, c.xh + c.os, apt(c, 0.22, 0.46), 1 - apt(c, 0.2, 0.44))], left: 'round', right: 'open' }
}

export const sWidth = (c: Ctx) => nWidth(c) * 0.86
export const drawS = (c: Ctx): Drawn => ({
  strokes: [sCurve(c, 0, sWidth(c), -c.os, c.xh + c.os, apt(c, 18, 44), 180 + apt(c, 22, 50))],
  left: 'round',
  right: 'round',
})

export const drawF = (c: Ctx): Drawn => {
  const x0 = c.V / 2 + c.w(c.xh * 0.17)
  const rx = c.w(c.xh * 0.17) + c.V * 0.55
  const ry = clamp(rx * 1.05, c.V, (c.asc - c.xh) * 0.95)
  const bh = c.Ht * 0.92
  const hook = hookStem(c, x0, 0, c.asc + c.os, 1, rx, ry, apt(c, 50, 62), { tail: 1, tailY: 0.95 })
  const barR = x0 + c.V / 2 + c.w(c.xh * 0.19)
  const d: Drawn = {
    strokes: [hook, hbar(c, x0 - c.V / 2 - c.w(c.xh * 0.17), barR, c.xh - bh / 2, bh), ...slab(c, x0, 0, 'b', 'both', c.V, 1.2)],
    left: 'open',
    right: 'none',
    anchorX: x0,
  }
  const overhang = Math.max(0, inkBox(c, d).xMax - barR)
  return { ...d, rsb: Math.round(sideBearing(c, 'diag', 'lower') - overhang * 0.55) }
}

export const drawT = (c: Ctx): Drawn => {
  const x0 = c.V / 2 + c.w(c.xh * 0.15)
  const rx = c.w(c.xh * 0.12) + c.V * 0.55
  const ry = clamp(rx * 1.05, c.V * 0.95, c.xh * 0.4)
  const bh = c.Ht * 0.92
  const yTop = c.xh + (c.asc - c.xh) * 0.42
  const hook = hookStem(c, x0, yTop, -c.os, 1, rx, ry, apt(c, 50, 64), { tail: 1.05, tailY: 1 })
  return {
    strokes: [hook, hbar(c, x0 - c.V / 2 - c.w(c.xh * 0.15), x0 + c.V / 2 + c.w(c.xh * 0.17), c.xh - bh / 2, bh)],
    left: 'diag',
    right: 'diag',
    anchorX: x0,
  }
}

export const drawK = (c: Ctx): Drawn => {
  const W = c.w(c.xh * 0.52 + c.V * 1.45), x0 = c.V / 2
  const yj = c.xh * 0.3
  const bx = x0 + c.V * 0.25
  const top = diagSpan(c, W - c.V * 0.06, c.xh, bx, yj, 1, false, 0.95)
  const ax = top.x0, ay = c.xh
  const arm: Stroke = { nodes: [{ p: pt(ax, ay), w: top.w }, { p: pt(bx, yj), w: top.w * 0.85 }], segs: [{ kind: 'L' }], start: c.flat(0), end: c.flat(90) }
  const u = 0.42
  const sx = lerp(bx, ax, u), sy = lerp(yj, ay, u)
  const armAng = (Math.atan2(ay - yj, ax - bx) * 180) / Math.PI
  const legX = W - halfRun(diag(c, sx, sy, W, 0).nodes[0].w!, W - sx, sy)
  const leg = { ...diag(c, sx, sy, legX, 0), start: c.flat(armAng) }
  return {
    strokes: [stem(c, x0, 0, c.asc), arm, leg, ...slab(c, x0, c.asc, 't', 'l'), ...slab(c, x0, 0, 'b'), ...slab(c, ax, c.xh, 't', 'both', top.w * 0.9, 0.8), ...slab(c, legX, 0, 'b', 'both', c.V, 0.8)],
    left: 'stem',
    right: 'diag',
  }
}

export const vWidth = (c: Ctx) => c.w(c.xh * 0.62 + c.V * 1.42)
/** Two diagonals meeting at a flat vertex at y = 0 (v, and the upper part of y). */
const vee = (c: Ctx, W: number, top: number, vx: number, ws = 1) => {
  const a = c.V * 0.1
  const l = diagSpan(c, 0, top, vx + a, 0, -1, false, ws)
  const r = diagSpan(c, W, top, vx - a, 0, 1, false, ws)
  return { l, r }
}

export const drawV = (c: Ctx): Drawn => {
  const W = vWidth(c)
  const { l, r } = vee(c, W, c.xh, W / 2)
  return {
    strokes: [{ ...l.stroke, nodes: [l.stroke.nodes[0], l.stroke.nodes[1]] }, r.stroke, ...slab(c, l.x0, c.xh, 't', 'both', l.w, 0.8), ...slab(c, r.x0, c.xh, 't', 'both', r.w, 0.8)],
    left: 'diag',
    right: 'diag',
  }
}

export const drawW = (c: Ctx): Drawn => {
  const W = c.w(c.xh * 0.98 + c.V * 2.15)
  const a = c.V * 0.08
  const x2 = W * 0.29, x4 = W * 0.71, xm = W / 2
  const s1 = diagSpan(c, 0, c.xh, x2 - a, 0, -1)
  const s4 = diagSpan(c, W, c.xh, x4 + a, 0, 1)
  const s2 = diag(c, x2 + a, 0, xm - a * 0.5, c.xh, 0.86)
  const s3 = diag(c, x4 - a, 0, xm + a * 0.5, c.xh, 0.86)
  return {
    strokes: [s1.stroke, s2, s3, s4.stroke, ...slab(c, s1.x0, c.xh, 't', 'both', s1.w, 0.7), ...slab(c, s4.x0, c.xh, 't', 'both', s4.w, 0.7)],
    left: 'diag',
    right: 'diag',
  }
}

export const drawX = (c: Ctx): Drawn => {
  const W = c.w(c.xh * 0.56 + c.V * 1.4), d = W * 0.035
  const a = diagSpan(c, d, c.xh, W, 0, -1)
  const b = diagSpan(c, W - d, c.xh, 0, 0, 1)
  return {
    strokes: [a.stroke, b.stroke, ...slab(c, a.x0, c.xh, 't', 'both', a.w, 0.6), ...slab(c, b.x0, c.xh, 't', 'both', b.w, 0.6), ...slab(c, a.x1, 0, 'b', 'both', a.w, 0.6), ...slab(c, b.x1, 0, 'b', 'both', b.w, 0.6)],
    left: 'diag',
    right: 'diag',
  }
}

export const drawY = (c: Ctx): Drawn => {
  const W = vWidth(c)
  const vx = W / 2 + c.V * 0.12
  const { l, r } = vee(c, W, c.xh, vx)
  // right arm continues straight into the descender, then turns left into the tail
  const xr = r.x0, xb = r.x1
  const xAt = (y: number) => xr + ((xb - xr) * (c.xh - y)) / c.xh
  const bot = c.dsc + c.Ht / 2 - c.os * 0.5
  // the tail starts high enough for the pen to turn
  const yq = c.pen.edge === 'exact' ? Math.max(c.dsc * 0.3, bot + c.V) : c.dsc * 0.3
  const xq = xAt(yq)
  const xt = xq - c.w(c.xh * 0.22) - c.V * 0.75
  const dx = xAt(yq - 1) - xq
  const h = yq - bot
  const tail = sk(xr, c.xh, { w: r.w })
    .line(xq, yq, { w: r.w })
    .curve(pt(xq + dx * h * 0.6, yq - h * 0.6), pt(xt + (xq - xt) * 0.5, bot), xt, bot)
    .done(c.flat(0))
  return {
    strokes: [l.stroke, terms(c, tail, 'end'), ...slab(c, l.x0, c.xh, 't', 'both', l.w, 0.8), ...slab(c, r.x0, c.xh, 't', 'both', r.w, 0.8)],
    left: 'diag',
    right: 'diag',
    anchorX: W / 2,
  }
}

export const drawZ = (c: Ctx): Drawn => {
  const W = c.w(c.xh * 0.5 + c.V * 1.12)
  const bh = c.Ht * 0.95
  const d = diagSpan(c, W - c.V * 0.04, c.xh - bh * 0.5, c.V * 0.04, bh * 0.5, 1, true)
  return {
    strokes: [hbar(c, c.V * 0.12, W - c.V * 0.04, c.xh - bh / 2, bh), d.stroke, hbar(c, 0, W, bh / 2, bh)],
    left: 'open',
    right: 'open',
  }
}

// ---- extended lowercase ----

export const drawGermandbls = (c: Ctx): Drawn => {
  const W0 = c.w(c.xh * 0.6 + c.V * 1.45), W = c.pen.edge === 'exact' ? Math.max(W0, c.V * 3.3) : W0, x0 = c.V / 2
  const top = c.asc + c.os - c.Ht / 2
  // the waist goes down with the weight, in proportion, so that the upper counter stays open and the weights blend
  const yw = c.pen.edge === 'exact' ? c.xh * 0.92 - c.V * 0.25 : c.xh * 0.9 + c.V * 0.2
  const xr1 = W - c.Vr / 2 - W * 0.1
  const rxU = (xr1 - x0) / 2, cxU = x0 + rxU
  const ryU = (top - yw) * 0.5, cyU = top - ryU
  const xw = x0 + c.V * 0.35
  const xr2 = W - c.Vr / 2
  const bot = -c.os + c.Ht / 2
  const xl2 = x0 + c.V * 0.75
  const cxL = (xl2 + xr2) / 2, rxL = (xr2 - xl2) / 2
  const yl = yw
  const cyL = (yl + bot) / 2 - c.xh * 0.02, ryL = cyL - bot
  const upper = sk(x0, 0)
    .line(x0, cyU)
    .arc(cxU, cyU, rxU, ryU, 180, 90, kS(c))
    .arc(cxU, cyU, rxU, ryU, 90, 0, kS(c), { ws: c.p.roundComp })
    .curve(pt(xr1, cyU - ryU * c.k), pt(xw + (xr1 - xw) * 0.45, yw), xw, yw, { w: c.Ht * 0.9 })
    .done(c.flat(0), c.flat(90))
  const xs = xw + c.V * 0.1, xa = lerp(xs, xr2, 0.45)
  const lowerS = sk(xs, yl, { w: c.Ht * 0.9 })
    .line(xa, yl)
    .curve(pt(xa + (xr2 - xa) * c.k, yl), pt(xr2, cyL + (yl - cyL) * c.k), xr2, cyL, { ws: c.p.roundComp })
    .arc(cxL, cyL, rxL, ryL, 0, -90, kS(c))
    .arc(cxL, cyL, rxL, ryL, 270, 270 - apt(c, 52, 34), kS(c))
    .done(c.flat(90))
  return { strokes: [upper, terms(c, lowerS, 'end'), ...slab(c, x0, 0, 'b', 'l')], left: 'stem', right: 'round' }
}

const narrow = (c: Ctx, f: number): Ctx => ({ ...c, w: (n) => c.w(n) * f })

export const drawAe = (c: Ctx): Drawn => {
  const ca = narrow(c, 0.86), ce = narrow(c, 0.92)
  const a = drawA(ca)
  const xs = nWidth(ca) * 0.96 - c.V / 2
  const e = moveDrawn(drawE(ce), xs - c.Vr / 2, 0)
  return { strokes: [...a.strokes, ...e.strokes], left: 'round', right: 'round' }
}

export const drawOe = (c: Ctx): Drawn => {
  const co = narrow(c, 0.88), ce = narrow(c, 0.92)
  const o = drawO(co)
  const e = moveDrawn(drawE(ce), oWidth(co) - c.Vr, 0)
  return { strokes: [...o.strokes, ...e.strokes], left: 'round', right: 'round' }
}

export const drawOslash = (c: Ctx): Drawn => {
  const W = oWidth(c), e = c.V * 0.3
  const t = c.H * 0.85
  return { strokes: [...drawO(c).strokes, line(-e * 0.3, -c.os - e, W + e * 0.3, c.xh + c.os + e, c.flat(0), c.flat(0), t)], left: 'round', right: 'round' }
}

export const drawEth = (c: Ctx): Drawn => {
  const W = oWidth(c) * 0.98
  const yt = c.xh * 1.04 + c.os
  const b = bowlFit(c, 0, W, -c.os, yt)
  const xr = b.cx + b.rx
  const top = c.asc - c.Ht / 2
  const xe = b.cx - b.rx * 0.3
  const arm = sk(xr, b.cy, { ws: 0.95 })
    .curve(pt(xr, b.cy + (yt - b.cy) * 1.1), pt(xr - b.rx * 0.2, top - (top - yt) * 0.2), xe, top, { ws: 0.85 })
    .done(c.flat(0))
  const by = lerp(yt, top, 0.42), bx = lerp(xe, xr, 0.72)
  const t = c.H * 0.75, e = b.rx * 0.48
  return {
    strokes: [bowl(c, b.cx, b.cy, b.rx, b.ry), terms(c, arm, 'end'), line(bx - e, by - e * 0.5, bx + e, by + e * 0.5, c.flat(), c.flat(), t)],
    left: 'round',
    right: 'round',
  }
}

export const drawThorn = (c: Ctx): Drawn => {
  const W = bWidth(c), x0 = c.V / 2
  return {
    strokes: [stem(c, x0, c.dsc, c.asc), xlobe(c, x0, W - c.Vr / 2), ...slab(c, x0, c.asc, 't', 'l'), ...slab(c, x0, c.dsc, 'b')],
    left: 'stem',
    right: 'round',
  }
}

export const drawLslash = (c: Ctx): Drawn => {
  const x0 = c.V / 2 + c.w(c.xh * 0.12)
  const ym = lerp(c.xh * 0.5, c.asc * 0.55, 0.5)
  const e = c.w(c.xh * 0.17) + c.V * 0.5
  return {
    strokes: [stem(c, x0, 0, c.asc), line(x0 - e, ym - e * 0.45, x0 + e, ym + e * 0.45, c.flat(), c.flat(), c.H * 0.85), ...slab(c, x0, c.asc, 't', 'l'), ...slab(c, x0, 0, 'b')],
    left: 'open',
    right: 'open',
  }
}

export const drawDcroat = (c: Ctx): Drawn => {
  const d = drawD(c)
  const W = bWidth(c), x0 = W - c.V / 2
  const bh = c.Ht * 0.9
  const y = lerp(c.xh, c.asc, 0.5) + bh / 2
  return { ...d, strokes: [...d.strokes, hbar(c, x0 - c.V / 2 - c.w(c.xh * 0.2), x0 + c.V / 2 + c.w(c.xh * 0.08), y - bh / 2, bh)] }
}

