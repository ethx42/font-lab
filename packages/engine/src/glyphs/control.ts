import { lerp, pt } from '../geometry'
import type { Ctx } from '../params'
import { fitted, sk, thinned } from '../skeleton'
import type { Drawn } from './types'
import { giving,
  bowl, bowlFit, halves, line, nWidth, oWidth, HWidth, OWidth, quarter, slab, solveT, strokeFromCubics, subCub, type Cub,
} from './shapes'

/** n-arch: from a thin join inside the left stem, over the shoulder, down the right stem. */
export const arch = (c: Ctx, x0: number, x1: number, top: number, opts: { joinY?: number; shoulderY?: number; bottom?: number } = {}) => {
  const jy = opts.joinY ?? c.xh * 0.6
  const ry = opts.shoulderY ?? c.xh * 0.57
  const yt = top - c.Ht / 2
  const xs = lerp(x0, x1, 0.53)
  return sk(x0, jy, { w: c.H * c.p.joinThin })
    .curve(pt(x0 + (xs - x0) * 0.1, jy + (yt - jy) * 0.62), pt(xs - (xs - x0) * c.k * 0.95, yt), xs, yt)
    .curve(pt(xs + (x1 - xs) * c.k, yt), pt(x1, ry + (yt - ry) * c.k), x1, ry)
    .line(x1, opts.bottom ?? 0)
    .done(c.flat(), c.flat(0))
}

export const drawN = (c: Ctx): Drawn => {
  const W = nWidth(c), x0 = c.V / 2, x1 = W - c.V / 2
  return {
    strokes: [line(x0, 0, x0, c.xh, c.flat(0), c.flat(0)), arch(c, x0, x1, c.xh + c.os), ...slab(c, x0, c.xh, 't', 'l'), ...slab(c, x0, 0, 'b'), ...slab(c, x1, 0, 'b')],
    left: 'stem',
    right: 'stem',
  }
}

export const drawO = (c: Ctx): Drawn => {
  const W = oWidth(c)
  const b = bowlFit(c, 0, W, -c.os, c.xh + c.os)
  return { strokes: [bowl(c, b.cx, b.cy, b.rx, b.ry)], left: 'round', right: 'round' }
}

export const drawUpperO = (c: Ctx): Drawn => {
  const W = OWidth(c)
  const b = bowlFit(c, 0, W, -c.osC, c.ch + c.osC)
  return { strokes: [bowl(c, b.cx, b.cy, b.rx, b.ry)], left: 'round', right: 'round' }
}

export const drawH = (c: Ctx): Drawn => {
  const W = HWidth(c), x0 = c.V / 2, x1 = W - c.V / 2
  const barY = c.ch * 0.5 + c.H * 0.1
  return {
    strokes: [
      line(x0, 0, x0, c.ch, c.flat(0), c.flat(0)),
      line(x1, 0, x1, c.ch, c.flat(0), c.flat(0)),
      line(x0, barY, x1, barY, c.flat(), c.flat(), c.H * 0.94),
      ...[x0, x1].flatMap((x) => [...slab(c, x, c.ch, 't'), ...slab(c, x, 0, 'b')]),
    ],
    left: 'stem',
    right: 'stem',
  }
}

/** Terminal parameter along the closing quadrant: higher aperture ends earlier. */
const apertureT = (c: Ctx, open: number, closed: number) => lerp(closed, open, c.p.aperture)

export const drawE = (c: Ctx): Drawn => {
  const W = oWidth(c) * 0.97
  const b = bowlFit(c, 0, W, -c.os, c.xh + c.os)
  const bh = c.H * 0.9
  const barY = c.xh * 0.5 + bh * 0.25
  const yStart = barY - bh / 2
  const q0 = quarter(b.cx, b.cy, b.rx, b.ry, 0, c.k)
  const tS = yStart > b.cy ? solveT(q0, (p) => p.y, yStart) : 0
  const q3 = quarter(b.cx, b.cy, b.rx, b.ry, 3, c.k)
  const tEnd = apertureT(c, 0.42, 0.78)
  const cubs: Cub[] = [
    ...halves([subCub(q0, tS, 1)]),
    ...halves([quarter(b.cx, b.cy, b.rx, b.ry, 1, c.k), quarter(b.cx, b.cy, b.rx, b.ry, 2, c.k)]),
    ...halves([subCub(q3, 0, tEnd)]),
  ]
  const last = cubs[cubs.length - 1]
  const endDir = { x: last[3].x - last[2].x, y: last[3].y - last[2].y }
  const startX = cubs[0][0].x
  const bowlStroke = strokeFromCubics(cubs, {
    start: c.flat(0),
    end: c.term(endDir.x, endDir.y),
    node: (i) => (i === 0 ? { ws: c.p.roundComp } : i === 4 ? { ws: c.p.roundComp } : {}),
  })
  const bar = line(b.cx - b.rx, barY, startX + c.Vr / 2, barY, c.flat(), c.flat(90), bh)
  return { strokes: [bowlStroke, bar], left: 'round', right: 'round' }
}

export const drawA = (c: Ctx): Drawn => {
  const W = nWidth(c) * 0.96
  const x1 = W - c.V / 2
  // stem + hook
  const yR = c.xh * 0.56
  const xs = W * 0.47
  const xl = c.Vr / 2 + W * 0.05
  const yl = c.xh * 0.6, ws = giving(c, [xs - xl, c.xh + c.os - c.Ht / 2 - yl]), top = c.xh + c.os - (c.Ht * ws) / 2
  const kh = typeof c.kScale === 'number' ? c.k : fitted(c.kScale, xs - xl, top - yl)
  const hook: Cub = [pt(xs, top), pt(xs - (xs - xl) * kh, top), pt(xl, yl + (top - yl) * kh), pt(xl, yl)]
  const tEnd = apertureT(c, 0.5, 0.82)
  const shoulder: Cub = [pt(x1, yR), pt(x1, yR + (top - yR) * c.k), pt(xs + (x1 - xs) * c.k, top), pt(xs, top)]
  const hookPart = subCub(hook, 0, tEnd)
  const endDir = { x: hookPart[3].x - hookPart[2].x, y: hookPart[3].y - hookPart[2].y }
  const stemHook = strokeFromCubics(
    [[pt(x1, 0), pt(x1, yR / 3), pt(x1, (2 * yR) / 3), pt(x1, yR)], shoulder, hookPart],
    { start: c.flat(0), end: c.term(endDir.x, endDir.y), node: (i) => (i === 2 && ws < 1 ? { ws } : {}) },
  )
  // bowl
  const yBt = c.xh * 0.54
  const yBb = -c.os + c.Ht / 2
  const yBc = (yBt + yBb) / 2, x0 = c.Vr / 2, fit = typeof c.kScale === 'number' ? undefined : c.kScale
  // as in a closed bowl: the quarters are as square as the pen asks, and a pen that still does not fit gives way inside
  const side = fit ? Math.min(thinned(fit, x1 - c.V * 0.3 - x0, yBt - yBc), thinned(fit, (x1 - x0) * 0.47, yBt - yBc)) : 1, xb = x0 * side
  const sx = x1 - c.V * 0.3, xBB = lerp(xb, x1, 0.47), k = (rx: number) => (fit ? fitted(fit, rx, yBt - yBc) : c.k), kt = k(sx - xb), kb = k(xBB - xb)
  // the bowl always climbs into the stem: a heavy pen on a low letter would have it arrive from above and turn back
  const yJ = fit ? Math.max(yBc * 0.55, lerp(yBb, yBc, 0.2)) : yBc * 0.55
  const bowlStroke = strokeFromCubics(
    [
      [pt(sx, yBt), pt(sx - (sx - xb) * kt, yBt), pt(xb, yBc + (yBt - yBc) * kt), pt(xb, yBc)],
      [pt(xb, yBc), pt(xb, yBc - (yBc - yBb) * kb), pt(xBB - (xBB - xb) * kb, yBb), pt(xBB, yBb)],
      [pt(xBB, yBb), pt(xBB + (x1 - xBB) * c.k * 0.9, yBb), pt(x1, yJ - (yJ - yBb) * c.k * 0.6), pt(x1, yJ)],
    ],
    {
      start: c.flat(),
      end: c.flat(),
      node: (i) => (i === 0 ? { w: c.H * 0.92 } : i === 1 ? { ws: c.p.roundComp * side } : i === 3 ? { w: c.H * c.p.joinThin } : {}),
    },
  )
  return { strokes: [stemHook, bowlStroke, ...slab(c, x1, 0, 'b', 'r')], left: 'round', right: 'stem' }
}

export const drawNotdef = (c: Ctx): Drawn => {
  const W = c.w(c.ch * 0.62), t = Math.max(30, c.H * 0.6)
  const st = sk(0, 0).line(W, 0).line(W, c.ch).line(0, c.ch).close()
  const ring = { ...st, nodes: st.nodes.map((n) => ({ ...n, corner: true, w: t })) }
  return { strokes: [ring], left: 'stem', right: 'stem' }
}

export const drawSpace = (c: Ctx): Drawn => ({ strokes: [], left: 'none', right: 'none', advance: Math.round(c.w(c.xh * 0.46) * c.p.spacing) })
