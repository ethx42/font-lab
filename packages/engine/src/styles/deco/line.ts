import { type Contour, type Pt, pt, rad, norm, sub, mapContour } from '../../geometry'
import type { Ctx } from '../../params'
import type { Drawn, Side } from '../../glyphs/types'
import { type Cap, type Stroke, expandStroke, trimStroke } from '../../stroke'
import { sk } from '../../skeleton'
import { dk, disc, pol, flipX } from './kit'
import { ACC0, ACC1, CED } from './solid'
import { DESC } from './punct'

// Sigilo: monoline sacred-geometry capitals. Every glyph is a fixed set of strokes (explicit width t),
// expanded here so marks and spacing work on contours exactly like the solid construction.

/** horizontal / vertical / perpendicular end cuts */
const HC: Cap = { kind: 'flat', angle: 0 }
const VC: Cap = { kind: 'flat', angle: 90 }
const PC: Cap = { kind: 'flat' }
/** an end lying on another stroke's centreline (a junction): with round terminals its cap stays centred there */
type LCap = Cap & { j?: true }
const J = (c: Cap): LCap => ({ ...c, j: true })
const ROUND: Cap = { kind: 'round' }
const KAPPA = 0.5523

type Lk = ReturnType<typeof lk>
const lk = (c: Ctx) => {
  const k = dk(c), t = c.p.weight * 0.4
  return { ...k, t, top: k.H - t / 2, bot: t / 2, dot: t * 1.5 + 34, sbL: (t * 0.6 + 52) * c.p.spacing }
}

/** Round terminals: every free end is pulled in along the stroke so the cap's tip lands on the flat cut line; junctions and ends already moved onto their line stay put. */
const rounded = (l: Lk, s: Stroke, ca: LCap, cb: LCap, fixed: boolean[]): Stroke => {
  const n = s.segs.length, g0 = s.segs[0], gn = s.segs[n - 1]
  const d0 = norm(sub(g0.kind === 'C' ? g0.c1 : s.nodes[1].p, s.nodes[0].p)), d1 = norm(sub(s.nodes[n].p, gn.kind === 'C' ? gn.c2 : s.nodes[n - 1].p))
  const pull = (cap: LCap, d: Pt, keep: boolean) => {
    if (keep || cap.j) return 0
    const sin = cap.kind === 'flat' && cap.angle !== undefined ? Math.abs(Math.cos(rad(cap.angle)) * d.y - Math.sin(rad(cap.angle)) * d.x) : 1
    return l.t / 2 / Math.max(0.3, sin)
  }
  return { ...trimStroke(s, pull(ca, d0, fixed[0]), pull(cb, d1, fixed[1])), start: ROUND, end: ROUND, join: 'round' }
}

const path = (l: Lk, p0: Pt, corner = false) => {
  // round terminals: points on the baseline / cap line move to the stroke centre, so caps touch the lines and shared vertices keep one centre
  const v = (p: Pt) => (l.soft && (p.y === 0 || p.y === l.H) ? pt(p.x, p.y ? l.top : l.bot) : p)
  const q0 = v(p0), fixed = [q0 !== p0, false]
  const o = { w: l.t }, s = sk(q0.x, q0.y, { ...o, corner })
  const join = l.soft ? ('round' as const) : undefined
  const api = {
    L: (p: Pt, corner = false) => {
      const q = v(p)
      fixed[1] = q !== p
      return s.line(q.x, q.y, { ...o, corner }), api
    },
    /** arc around c in n equal pieces (n is fixed per glyph, never derived from params) */
    A: (c: Pt, r: number, a0: number, a1: number, n: number) => {
      Array.from({ length: n }, (_, i) => s.arc(c.x, c.y, r, r, a0 + ((a1 - a0) * i) / n, a0 + ((a1 - a0) * (i + 1)) / n, 1, o))
      fixed[1] = false
      return api
    },
    open: (ca: LCap = PC, cb: LCap = ca) => expandStroke(l.soft ? rounded(l, s.done(), ca, cb, fixed) : s.done(ca, cb), l.c.pen),
    close: () => expandStroke({ ...s.close(), join }, l.c.pen),
    /** close with a quarter circle (the path must end a quarter turn before its start) */
    closeQ: () => expandStroke({ ...s.closeQuad('h', KAPPA), join }, l.c.pen),
  }
  return api
}
const seg = (l: Lk, a: Pt, b: Pt, ca: LCap = PC, cb: LCap = ca) => path(l, a).L(b).open(ca, cb)
const ring = (l: Lk, c: Pt, r: number) => path(l, pt(c.x + r, c.y)).A(c, r, 0, 270, 3).closeQ()
const dotAt = (l: Lk, x: number, y: number, d = l.dot) => disc(pt(x, y), d / 2)
/** how far a diagonal with a horizontal cut overhangs its centreline, beyond t/2 (round terminals meet on the centreline instead) */
const inset = (l: Lk, dx: number, dy: number) => (l.soft ? 0 : l.t / 2 / Math.sin(Math.atan2(Math.abs(dy), Math.abs(dx))) - l.t / 2)
const hw = (l: Lk, dx: number, dy: number) => (l.soft ? l.t / 2 : l.t / 2 / Math.sin(Math.atan2(Math.abs(dy), Math.abs(dx))))
const cs = (...parts: Contour[][]) => parts.flat()
/** half turn around c; winding is preserved, so counters stay counters */
const turn = (cts: Contour[], c: Pt) => cts.map((ct) => mapContour(ct, (q) => pt(2 * c.x - q.x, 2 * c.y - q.y)))

const SB: Record<Side, number> = { stem: 1, round: 0.72, diag: 0.32, open: 0.6, none: 0 }
const lout = (l: Lk, contours: Contour[], left: Side, right: Side, o: Partial<Drawn> = {}): Drawn => ({
  strokes: [],
  contours,
  left,
  right,
  lsb: Math.round(l.sbL * SB[left]),
  rsb: Math.round(l.sbL * SB[right]),
  ...o,
})
/** O-sized circle: centreline radius so the ink overshoots both lines */
const R0 = (l: Lk) => l.H / 2 + l.os - l.t / 2
const oCtr = (l: Lk) => pt(R0(l) + l.t / 2, l.H / 2)

// ---- letters ----

/** Λ without a crossbar; the eye at the triangle's incentre keeps it an A. */
export const lineA = (c: Ctx): Drawn => {
  const l = lk(c), W = l.w(l.H * 1.04), apex = pt(W / 2, l.H), s = Math.hypot(W / 2, l.H), rin = ((W / 2) * l.H) / (W / 2 + s)
  return lout(l, cs(seg(l, pt(0, 0), apex, HC), seg(l, apex, pt(W, 0), HC), [dotAt(l, W / 2, rin, l.dot * 0.9)]), 'diag', 'diag')
}

/** Stem with two stacked circles tangent to it and to each other. */
export const lineB = (c: Ctx): Drawn => {
  const l = lk(c), x0 = l.t / 2, tp = l.top + l.os, bt = l.bot - l.os, ru = (tp - bt) * 0.235, rl = (tp - bt) * 0.265
  return lout(l, cs(seg(l, pt(x0, 0), pt(x0, l.H)), ring(l, pt(x0 + ru, tp - ru), ru), ring(l, pt(x0 + rl, bt + rl), rl)), 'stem', 'round')
}

export const lineC = (c: Ctx): Drawn => {
  const l = lk(c), r = R0(l), o = oCtr(l)
  return lout(l, path(l, pol(o, r, 42)).A(o, r, 42, 318, 4).open(PC), 'round', 'open')
}

export const lineD = (c: Ctx): Drawn => {
  const l = lk(c), x0 = l.t / 2, r = (l.H - l.t) / 2, xa = x0 + l.w(l.H * 0.12)
  return lout(l, path(l, pt(x0, l.bot), true).L(pt(x0, l.top), true).L(pt(xa, l.top)).A(pt(xa, l.H / 2), r, 90, -90, 2).close(), 'stem', 'round')
}

export const lineE = (c: Ctx): Drawn => {
  const l = lk(c), x0 = l.t / 2, W = l.w(l.H * 0.6)
  return lout(l, cs(path(l, pt(W, l.top)).L(pt(x0, l.top), true).L(pt(x0, l.bot), true).L(pt(W, l.bot)).open(PC), seg(l, pt(x0, l.H / 2), pt(W * 0.84, l.H / 2), J(PC), PC)), 'stem', 'open')
}

export const lineF = (c: Ctx): Drawn => {
  const l = lk(c), x0 = l.t / 2, W = l.w(l.H * 0.58)
  return lout(l, cs(path(l, pt(W, l.top)).L(pt(x0, l.top), true).L(pt(x0, 0)).open(PC), seg(l, pt(x0, l.H * 0.48), pt(W * 0.82, l.H * 0.48), J(PC), PC)), 'stem', 'open')
}

/** C ring closed down to the equator, with a bar running into the centre. */
export const lineG = (c: Ctx): Drawn => {
  const l = lk(c), r = R0(l), o = oCtr(l)
  return lout(l, cs(path(l, pol(o, r, 45)).A(o, r, 45, 360, 4).open(PC, J(PC)), seg(l, o, pt(o.x + r + l.t / 2, o.y))), 'round', 'round')
}

/** Bowtie: two stems joined by crossing diagonals. */
export const lineH = (c: Ctx): Drawn => {
  const l = lk(c), W = l.w(l.H * 0.8), x0 = l.t / 2, x1 = W - l.t / 2, e = inset(l, x1 - x0, l.H)
  return lout(l, cs(
    seg(l, pt(x0, 0), pt(x0, l.H)), seg(l, pt(x1, 0), pt(x1, l.H)),
    seg(l, pt(x0 + e, 0), pt(x1 - e, l.H), HC), seg(l, pt(x0 + e, l.H), pt(x1 - e, 0), HC),
  ), 'stem', 'stem')
}

/** Leaning I (backslash), shared with L. */
const LEAN = 0.13
export const lineI = (c: Ctx): Drawn => {
  const l = lk(c)
  return lout(l, seg(l, pt(0, l.H), pt(l.H * LEAN, 0), HC), 'stem', 'stem')
}

export const lineJ = (c: Ctx): Drawn => {
  const l = lk(c), r = l.w(l.H * 0.26), cy = r + l.t / 2 - l.os, xj = 2 * r + l.t / 2
  return lout(l, path(l, pt(xj, l.H)).L(pt(xj, cy)).A(pt(xj - r, cy), r, 0, -180, 2).open(PC), 'open', 'stem')
}

export const lineK = (c: Ctx): Drawn => {
  const l = lk(c), W = l.w(l.H * 0.66), x0 = l.t / 2, j = pt(x0, l.H * 0.42)
  return lout(l, cs(seg(l, pt(x0, 0), pt(x0, l.H)), seg(l, j, pt(W, l.H), J(VC), HC), seg(l, j, pt(W, 0), J(VC), HC)), 'stem', 'diag')
}

export const lineL = (c: Ctx): Drawn => {
  const l = lk(c), lean = l.H * LEAN, W = l.w(l.H * 0.56)
  return lout(l, path(l, pt(0, l.H)).L(pt(lean, l.bot), true).L(pt(lean + W, l.bot)).open(HC, PC), 'stem', 'open')
}

export const lineM = (c: Ctx): Drawn => {
  const l = lk(c), W = l.w(l.H * 0.96), x0 = l.t / 2, x1 = W - l.t / 2, m = W / 2, e = inset(l, m - x0, l.H)
  return lout(l, cs(
    seg(l, pt(x0, 0), pt(x0, l.H)), seg(l, pt(x1, 0), pt(x1, l.H)),
    seg(l, pt(x0 + e, l.H), pt(m, 0), HC), seg(l, pt(m, 0), pt(x1 - e, l.H), HC),
  ), 'stem', 'stem')
}

export const lineN = (c: Ctx): Drawn => {
  const l = lk(c), W = l.w(l.H * 0.78), x0 = l.t / 2, x1 = W - l.t / 2, e = inset(l, x1 - x0, l.H)
  return lout(l, cs(seg(l, pt(x0, 0), pt(x0, l.H)), seg(l, pt(x1, 0), pt(x1, l.H)), seg(l, pt(x0 + e, l.H), pt(x1 - e, 0), HC)), 'stem', 'stem')
}

/** Circle crossed by its 60° diameter. */
export const lineO = (c: Ctx): Drawn => {
  const l = lk(c), r = R0(l), o = oCtr(l)
  return lout(l, cs(ring(l, o, r), seg(l, pol(o, r, 240), pol(o, r, 60), J(PC))), 'round', 'round')
}

const bowlP = (l: Lk) => {
  const r = (l.H - l.t) * 0.29
  return { r, o: pt(l.t / 2 + r, l.top + l.os - r) }
}
export const lineP = (c: Ctx): Drawn => {
  const l = lk(c), { r, o } = bowlP(l)
  return lout(l, cs(seg(l, pt(l.t / 2, 0), pt(l.t / 2, l.H)), ring(l, o, r)), 'stem', 'round')
}
/** R: the leg is a ray from the bowl's centre through its rim to the baseline. */
export const lineR = (c: Ctx): Drawn => {
  const l = lk(c), { r, o } = bowlP(l)
  return lout(l, cs(seg(l, pt(l.t / 2, 0), pt(l.t / 2, l.H)), ring(l, o, r), seg(l, o, pt(o.x + r * 1.1, 0), PC, HC)), 'stem', 'diag')
}
/** Q: the same ray from the centre, at 45°. */
export const lineQ = (c: Ctx): Drawn => {
  const l = lk(c), r = R0(l), o = oCtr(l)
  return lout(l, cs(ring(l, o, r), seg(l, o, pt(o.x + o.y, 0), PC, HC)), 'round', 'round')
}

/** S: two equal circles, one stroke reversing at their tangent point. */
const sGeo = (l: Lk) => {
  const tp = l.top + l.os, bt = l.bot - l.os, r = (tp - bt) / 4, cx = r + l.t / 2
  return { r, cx, cu: pt(cx, tp - r), cl: pt(cx, bt + r) }
}
const sStroke = (l: Lk) => {
  const { r, cu, cl } = sGeo(l)
  return path(l, pol(cu, r, 25)).A(cu, r, 25, 270, 3).A(cl, r, 90, -155, 3).open(PC)
}
export const lineS = (c: Ctx): Drawn => {
  const l = lk(c)
  return lout(l, sStroke(l), 'round', 'round')
}

export const lineT = (c: Ctx): Drawn => {
  const l = lk(c), W = l.w(l.H * 0.7)
  return lout(l, cs(seg(l, pt(0, l.top), pt(W, l.top)), seg(l, pt(W / 2, l.H), pt(W / 2, 0))), 'open', 'open')
}

export const lineU = (c: Ctx): Drawn => {
  const l = lk(c), r = l.w(l.H * 0.32), x0 = l.t / 2, cy = r + l.t / 2 - l.os
  return lout(l, path(l, pt(x0, l.H)).L(pt(x0, cy)).A(pt(x0 + r, cy), r, 180, 360, 2).L(pt(x0 + 2 * r, l.H)).open(PC), 'stem', 'stem')
}

export const lineV = (c: Ctx): Drawn => {
  const l = lk(c), W = l.w(l.H * 0.92)
  return lout(l, cs(seg(l, pt(0, l.H), pt(W / 2, 0), HC), seg(l, pt(W / 2, 0), pt(W, l.H), HC)), 'diag', 'diag')
}

/** W: two interlaced V's whose inner arms cross. */
export const lineW = (c: Ctx): Drawn => {
  const l = lk(c), W = l.w(l.H * 1.24), a = W * 0.26, d = W * 0.74
  return lout(l, cs(
    seg(l, pt(0, l.H), pt(a, 0), HC), seg(l, pt(a, 0), pt(W * 0.6, l.H), HC),
    seg(l, pt(W * 0.4, l.H), pt(d, 0), HC), seg(l, pt(d, 0), pt(W, l.H), HC),
  ), 'diag', 'diag')
}

/** X: hourglass, the diagonals closed by top and bottom bars. */
export const lineX = (c: Ctx): Drawn => {
  const l = lk(c), W = l.w(l.H * 0.74), h = hw(l, W, l.H)
  return lout(l, cs(
    seg(l, pt(h, 0), pt(W - h, l.H), HC), seg(l, pt(h, l.H), pt(W - h, 0), HC),
    seg(l, pt(0, l.top), pt(W, l.top)), seg(l, pt(0, l.bot), pt(W, l.bot)),
  ), 'open', 'open')
}

export const lineY = (c: Ctx): Drawn => {
  const l = lk(c), W = l.w(l.H * 0.8), j = pt(W / 2, l.H * 0.44)
  return lout(l, cs(seg(l, pt(0, l.H), j, HC, J(HC)), seg(l, pt(W, l.H), j, HC, J(HC)), seg(l, j, pt(W / 2, 0), J(PC), PC)), 'diag', 'diag')
}

export const lineZ = (c: Ctx): Drawn => {
  const l = lk(c), W = l.w(l.H * 0.72), h = hw(l, W, l.H)
  return lout(l, cs(seg(l, pt(0, l.top), pt(W, l.top)), seg(l, pt(W - h, l.H), pt(h, 0), HC), seg(l, pt(0, l.bot), pt(W, l.bot))), 'open', 'open')
}

// ---- marks (fixed band ACC0–ACC1, cedilla to CED) ----

/** every Sigilo mark tops out here in every master, so win metrics never move */
const ACC_TOP = ACC0 + 145
export const lAcute = (c: Ctx, cx: number, dir: 1 | -1 = 1): Contour[] => {
  const l = lk(c), h = 130, y0 = ACC_TOP - h
  return seg(l, pt(cx - (dir * h) / 2, y0), pt(cx + (dir * h) / 2, y0 + h), HC)
}
export const lDieresis = (c: Ctx, cx: number): Contour[] => {
  const l = lk(c), d = Math.min(l.dot, 100), gap = Math.max(d * 1.5, 120), y = (ACC0 + ACC1) / 2
  return [dotAt(l, cx - gap / 2, y, d), dotAt(l, cx + gap / 2, y, d)]
}
/** Ñ tilde: ╱╲╱ zigzag of 45° strokes. */
export const lTilde = (c: Ctx, cx: number): Contour[] => {
  const l = lk(c), m = l.t * Math.SQRT1_2, u = Math.min(70, ACC_TOP - ACC0 - 2 * m), y0 = ACC_TOP - u - m
  return path(l, pt(cx - 1.5 * u, y0)).L(pt(cx - 0.5 * u, y0 + u), true).L(pt(cx + 0.5 * u, y0), true).L(pt(cx + 1.5 * u, y0 + u)).open(HC)
}
export const lCedilla = (c: Ctx, cx: number): Contour[] => {
  const l = lk(c), knee = -60
  return path(l, pt(cx, l.t / 2)).L(pt(cx, knee), true).L(pt(cx + (CED - knee), CED)).open(PC, HC)
}

// ---- figures (tabular) ----

const fw = (l: Lk) => l.w(l.H * 0.56)
const lfig = (l: Lk, contours: Contour[]): Drawn => ({ strokes: [], contours, left: 'round', right: 'round', advance: Math.round(fw(l) + 2 * l.sbL * 0.85), center: true })

/** 0: a stadium with a full diagonal (never confused with the O's diameter). */
export const line0 = (c: Ctx): Drawn => {
  const l = lk(c), FW = fw(l), r = FW / 2 - l.t / 2, cx = FW / 2, yb = r + l.t / 2 - l.os, yt = l.H - yb
  const st = path(l, pt(cx + r, yb)).L(pt(cx + r, yt)).A(pt(cx, yt), r, 0, 180, 2).L(pt(cx - r, yb)).A(pt(cx, yb), r, 180, 270, 1).closeQ()
  return lfig(l, cs(st, seg(l, pt(cx - r, yb), pt(cx + r, yt), J(PC))))
}
export const line1 = (c: Ctx): Drawn => {
  const l = lk(c), FW = fw(l), x1 = FW * 0.6, a = FW * 0.42
  return lfig(l, cs(seg(l, pt(x1, l.H), pt(x1, 0)), seg(l, pt(x1 - a, l.H - a), pt(x1, l.H), PC, HC)))
}
export const line2 = (c: Ctx): Drawn => {
  const l = lk(c), FW = fw(l), r = FW / 2 - l.t / 2, o = pt(FW / 2, l.top + l.os - r), e = pol(o, r, -40)
  const dir = pt(Math.sin(rad(-40)), -Math.cos(rad(-40))), end = pt(e.x + (dir.x * e.y) / -dir.y, 0)
  return lfig(l, cs(path(l, pol(o, r, 160)).A(o, r, 160, -40, 3).L(end).open(PC, HC), seg(l, pt(0, l.bot), pt(FW, l.bot))))
}
export const line3 = (c: Ctx): Drawn => {
  const l = lk(c), FW = fw(l), tp = l.top + l.os, bt = l.bot - l.os, ru = (tp - bt) * 0.23, rl = (tp - bt) * 0.27, xr = FW - l.t / 2
  const cu = pt(xr - ru, tp - ru), cl = pt(xr - rl, bt + rl), ym = tp - 2 * ru
  return lfig(l, cs(path(l, pol(cu, ru, 150)).A(cu, ru, 150, -90, 3).open(PC, J(PC)), path(l, pt(cl.x, ym)).A(cl, rl, 90, -150, 3).open(J(PC), PC), seg(l, pt(FW * 0.3, ym), pt(cu.x, ym), PC, J(PC))))
}
export const line4 = (c: Ctx): Drawn => {
  const l = lk(c), FW = fw(l), xs = FW * 0.72, yb = l.H * 0.3
  return lfig(l, cs(seg(l, pt(xs, l.H), pt(l.t / 2, yb), HC, J(HC)), seg(l, pt(0, yb), pt(FW, yb)), seg(l, pt(xs, l.H), pt(xs, 0))))
}
export const line5 = (c: Ctx): Drawn => {
  const l = lk(c), FW = fw(l), r = (FW - l.t) / 2, o = pt(FW / 2, r + l.t / 2 - l.os), j = pol(o, r, 140)
  return lfig(l, cs(seg(l, pt(j.x - l.t / 2, l.top), pt(FW * 0.96, l.top)), seg(l, pt(j.x, l.H), pt(j.x, j.y - l.t * 0.3)), path(l, j).A(o, r, 140, -150, 4).open(J(PC), PC)))
}
/** 6: a circle with a straight spine leaving its rim on the tangent (9 is the same, turned). */
const sixParts = (l: Lk): Contour[] => {
  const FW = fw(l), r = (FW - l.t) / 2, o = pt(FW / 2, r + l.t / 2 - l.os), p = pol(o, r, 165), d = pt(Math.sin(rad(165)), -Math.cos(rad(165)))
  return cs(ring(l, o, r), seg(l, p, pt(p.x + (d.x * (l.H - p.y)) / d.y, l.H), J(PC), HC))
}
export const line6 = (c: Ctx): Drawn => lfig(lk(c), sixParts(lk(c)))
export const line9 = (c: Ctx): Drawn => {
  const l = lk(c)
  return lfig(l, turn(sixParts(l), pt(fw(l) / 2, l.H / 2)))
}
export const line7 = (c: Ctx): Drawn => {
  const l = lk(c), FW = fw(l), h = hw(l, FW * 0.78, l.H)
  return lfig(l, cs(seg(l, pt(0, l.top), pt(FW, l.top)), seg(l, pt(FW - h, l.H), pt(FW * 0.22, 0), HC)))
}
export const line8 = (c: Ctx): Drawn => {
  const l = lk(c), FW = fw(l), tp = l.top + l.os, bt = l.bot - l.os, ru = (tp - bt) * 0.235, rl = (tp - bt) * 0.265
  return lfig(l, cs(ring(l, pt(FW / 2, tp - ru), ru), ring(l, pt(FW / 2, bt + rl), rl)))
}

// ---- punctuation ----

const pout = (l: Lk, contours: Contour[], f = 0.7) => lout(l, contours, 'none', 'none', { lsb: Math.round(l.sbL * f), rsb: Math.round(l.sbL * f) })
/** dot with a tail falling to y1 */
const hook = (l: Lk, x: number, y: number, y1: number) => cs([dotAt(l, x, y)], seg(l, pt(x + l.dot * 0.22, y), pt(x - l.dot * 0.22, y1), J(PC), HC))

export const lPeriod = (c: Ctx) => pout(lk(c), [dotAt(lk(c), lk(c).dot / 2, lk(c).dot / 2)])
export const lComma = (c: Ctx) => {
  const l = lk(c)
  return pout(l, hook(l, l.dot / 2, l.dot / 2, DESC))
}
export const lColon = (c: Ctx) => {
  const l = lk(c), d = l.dot
  return pout(l, [dotAt(l, d / 2, d / 2), dotAt(l, d / 2, l.H * 0.5)])
}
export const lSemicolon = (c: Ctx) => {
  const l = lk(c), d = l.dot
  return pout(l, [...hook(l, d / 2, d / 2, DESC), dotAt(l, d / 2, l.H * 0.5)])
}
export const lEllipsis = (c: Ctx) => {
  const l = lk(c), d = l.dot
  return pout(l, [0, 1, 2].map((i) => dotAt(l, d / 2 + i * d * 2, d / 2)))
}
export const lPeriodCentered = (c: Ctx) => {
  const l = lk(c)
  return pout(l, [dotAt(l, l.dot / 2, l.H * 0.45)])
}

const exclamParts = (l: Lk) => {
  const d = l.dot, x = d / 2
  return cs(seg(l, pt(x, l.H), pt(x, d + Math.max(d * 0.5, 40))), [dotAt(l, x, d / 2)])
}
export const lExclam = (c: Ctx) => pout(lk(c), exclamParts(lk(c)), 0.85)
export const lExclamDown = (c: Ctx) => {
  const l = lk(c)
  return pout(l, turn(exclamParts(l), pt(l.dot / 2, l.H / 2)), 0.85)
}
const questionParts = (l: Lk) => {
  const rq = l.H * 0.24, o = pt(rq + l.t / 2, l.top - rq), yb = o.y - rq, d = l.dot
  return cs(path(l, pol(o, rq, 165)).A(o, rq, 165, -90, 3).open(PC, J(PC)), seg(l, pt(o.x, yb + l.t / 2), pt(o.x, d + Math.max(d * 0.5, 40))), [dotAt(l, o.x, d / 2)])
}
export const lQuestion = (c: Ctx) => pout(lk(c), questionParts(lk(c)), 0.8)
export const lQuestionDown = (c: Ctx) => {
  const l = lk(c)
  return pout(l, turn(questionParts(l), pt(l.H * 0.24, l.H / 2)), 0.8)
}

const tickGap = (l: Lk) => Math.max(l.t * 2, 56)
export const lQuoteSingle = (c: Ctx) => {
  const l = lk(c)
  return pout(l, seg(l, pt(l.t / 2, l.H), pt(l.t / 2, l.H * 0.7)))
}
export const lQuoteDbl = (c: Ctx) => {
  const l = lk(c), x = l.t / 2, g = tickGap(l)
  return pout(l, cs(seg(l, pt(x, l.H), pt(x, l.H * 0.7)), seg(l, pt(x + g, l.H), pt(x + g, l.H * 0.7))))
}
const curly = (l: Lk, n: 1 | 2, turned: boolean) => {
  const d = l.dot, step = d * 1.6, y = l.H - d / 2, y1 = l.H * 0.62
  const cts = Array.from({ length: n }, (_, i) => hook(l, d / 2 + i * step, y, y1)).flat()
  return pout(l, turned ? turn(cts, pt((d + (n - 1) * step) / 2, (l.H + y1) / 2)) : cts)
}
export const lQuoteLeft = (c: Ctx) => curly(lk(c), 1, true)
export const lQuoteRight = (c: Ctx) => curly(lk(c), 1, false)
export const lQuoteDblLeft = (c: Ctx) => curly(lk(c), 2, true)
export const lQuoteDblRight = (c: Ctx) => curly(lk(c), 2, false)

const chevron = (l: Lk, x: number) => {
  const h = l.H * 0.18, yc = l.H * 0.44
  return path(l, pt(x, yc + h)).L(pt(x + h, yc), true).L(pt(x, yc - h)).open(HC)
}
const guill = (l: Lk, n: 1 | 2, right: boolean) => {
  const step = l.H * 0.15 + l.t * 1.6
  const cts = Array.from({ length: n }, (_, i) => chevron(l, i * step)).flat()
  return pout(l, right ? cts : flipX(cts, 0), 0.55)
}
export const lGuilsingleRight = (c: Ctx) => guill(lk(c), 1, true)
export const lGuilsingleLeft = (c: Ctx) => guill(lk(c), 1, false)
export const lGuillemetRight = (c: Ctx) => guill(lk(c), 2, true)
export const lGuillemetLeft = (c: Ctx) => guill(lk(c), 2, false)

const dash = (l: Lk, w: number) => seg(l, pt(0, l.H * 0.44), pt(w, l.H * 0.44))
export const lHyphen = (c: Ctx) => pout(lk(c), dash(lk(c), lk(c).H * 0.34), 0.55)
export const lEndash = (c: Ctx) => pout(lk(c), dash(lk(c), lk(c).H * 0.6), 0.35)
export const lEmdash = (c: Ctx) => pout(lk(c), dash(lk(c), 1000 - lk(c).sbL * 0.4), 0.2)

const parenL = (l: Lk) => {
  const top = l.H + 95, bot = -95, half = 36, rp = (top - bot) / 2 / Math.sin(rad(half)), o = pt(rp + l.t / 2, (top + bot) / 2)
  return path(l, pol(o, rp, 180 - half)).A(o, rp, 180 - half, 180 + half, 1).open(HC)
}
export const lParenLeft = (c: Ctx) => pout(lk(c), parenL(lk(c)), 0.6)
export const lParenRight = (c: Ctx) => pout(lk(c), flipX(parenL(lk(c)), 0), 0.6)

export const lSlash = (c: Ctx) => {
  const l = lk(c), run = (l.H + 120) * 0.42
  return pout(l, seg(l, pt(0, -60), pt(run, l.H + 60), HC), 0.25)
}

/** &: a small circle over a larger one, crossed by the leg from upper left to the baseline. */
export const lAmpersand = (c: Ctx): Drawn => {
  const l = lk(c), H = l.H, rl = H * 0.29, cl = pt(rl + l.t / 2 + H * 0.04, rl + l.t / 2 - l.os), ru = H * 0.17, cu = pt(cl.x - rl * 0.28, l.top + l.os - ru)
  return lout(l, cs(ring(l, cu, ru), ring(l, cl, rl), seg(l, pol(cu, ru, 200), pt(cl.x + rl * 1.3, 0), J(PC), HC)), 'round', 'diag')
}

export const lAt = (c: Ctx): Drawn => {
  const l = lk(c), R = l.H * 0.5 + 30, o = pt(R + l.t / 2, l.H * 0.42), r = R * 0.4
  return lout(l, cs(path(l, pol(o, R, -20)).A(o, R, -20, 300, 4).open(PC), ring(l, o, r), seg(l, pt(o.x + r, o.y + r), pt(o.x + r, o.y - r))), 'round', 'round')
}

export const lNumbersign = (c: Ctx): Drawn => {
  const l = lk(c), H = l.H, W = l.w(H * 0.62), sl = H * 0.16
  return lout(l, cs(
    seg(l, pt(W * 0.3 - sl / 2, 0), pt(W * 0.3 + sl / 2, H), HC), seg(l, pt(W * 0.7 - sl / 2, 0), pt(W * 0.7 + sl / 2, H), HC),
    seg(l, pt(0, H * 0.32), pt(W, H * 0.32)), seg(l, pt(0, H * 0.66), pt(W, H * 0.66)),
  ), 'open', 'open')
}

export const lPercent = (c: Ctx): Drawn => {
  const l = lk(c), H = l.H, r = H * 0.16, W = l.w(H * 0.74)
  return lout(l, cs(ring(l, pt(r + l.t / 2, H - r - l.t / 2), r), seg(l, pt(W * 0.15, 0), pt(W * 0.85, H), HC), ring(l, pt(W - r - l.t / 2, r + l.t / 2), r)), 'round', 'round')
}

export const lEuro = (c: Ctx): Drawn => {
  const l = lk(c), r = R0(l), o = pt(r + l.t / 2 + l.H * 0.1, l.H / 2), x1 = o.x + r * 0.15
  return lout(l, cs(path(l, pol(o, r, 42)).A(o, r, 42, 318, 4).open(PC), seg(l, pt(0, l.H * 0.58), pt(x1, l.H * 0.58)), seg(l, pt(0, l.H * 0.42), pt(x1, l.H * 0.42))), 'open', 'open')
}

/** $: the S pierced by one vertical. */
export const lDollar = (c: Ctx): Drawn => {
  const l = lk(c), { cx } = sGeo(l)
  return lout(l, cs(sStroke(l), seg(l, pt(cx, -100), pt(cx, l.H + 100))), 'round', 'round')
}

const ordBar = (l: Lk, x0: number, x1: number, y0: number) => seg(l, pt(x0, y0 - Math.max(44, l.t * 1.6)), pt(x1, y0 - Math.max(44, l.t * 1.6)))
export const lOrdFeminine = (c: Ctx) => {
  const l = lk(c), h = l.H * 0.5, y0 = l.H * 0.45, W = h * 1.04, ap = pt(W / 2, y0 + h - (l.soft ? l.t / 2 : 0))
  return pout(l, cs(seg(l, pt(0, y0), ap, HC, J(HC)), seg(l, ap, pt(W, y0), J(HC), HC), ordBar(l, 0, W, y0)), 0.55)
}
export const lOrdMasculine = (c: Ctx) => {
  const l = lk(c), h = l.H * 0.5, y0 = l.H * 0.45, r = h / 2 - l.t / 2
  return pout(l, cs(ring(l, pt(h / 2, y0 + h / 2), r), ordBar(l, 0, h, y0)), 0.55)
}
