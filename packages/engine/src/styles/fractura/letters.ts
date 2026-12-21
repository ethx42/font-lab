import type { Contour } from '../../geometry'
import type { Drawn } from '../../glyphs/types'
import { type Fx, type Box, pt, path, loop, seg, hair, facet, arc, ring, stem, stemPts, dia, spur, top, bot, out } from './kit'

export type Draw = (f: Fx) => Drawn

/** Main-stroke bevel masks. */
const all = true
const only = (...ix: number[]) => (i: number) => ix.includes(i)

// ---- lowercase ---------------------------------------------------------------------------

const gapL = (f: Fx) => f.S + f.C
const stemBody = (f: Fx, x0: number, x1: number): [number, number] => [x0 - f.S / 2, x1 + f.S / 2]
/** x-height bowl box (centreline). */
const xbox = (f: Fx, x0 = 0, x1 = gapL(f)): Box => ({ x0, x1, yb: bot(f, -f.os), yt: top(f, f.xh + f.os) })

/** Shoulder: from a stem at height ya up to the broken top-right corner, down to the next stem (with foot). */
const shoulder = (f: Fx, x0: number, x1: number, foot = true, ya = f.xh * 0.6) => {
  const A = pt(x0, ya), C = pt(x1, top(f, f.xh + f.os)), B = pt(x1, f.xh * 0.6)
  const e = spur(f)
  return path(f, [A, ...facet(f, A, C, B, 0.32), B, ...(foot ? [pt(x1, bot(f, 0) + e), pt(x1 + e, bot(f, 0))] : [pt(x1, bot(f, 0))])], only(3))
}

export const n_: Draw = (f) => {
  const xR = gapL(f)
  return out(f, [...stem(f, 0, 0, f.xh), ...shoulder(f, 0, xR)], 'stem', 'stem', { body: stemBody(f, 0, xR) })
}

export const m_: Draw = (f) => {
  const g = f.S + f.C * 0.8
  return out(f, [...stem(f, 0, 0, f.xh), ...shoulder(f, 0, g), ...shoulder(f, g, 2 * g)], 'stem', 'stem', { body: stemBody(f, 0, 2 * g) })
}

export const h_: Draw = (f) => {
  const xR = gapL(f)
  return out(f, [...stem(f, 0, 0, f.asc), ...shoulder(f, 0, xR)], 'stem', 'stem', { body: stemBody(f, 0, xR) })
}

/** u: left stem breaks into a bottom corner and rises (thin) into the right stem. */
const cup = (f: Fx, x0: number, x1: number, head = true) => {
  const e = spur(f)
  const A = pt(x0, f.xh * 0.4), C = pt(x0, bot(f, -f.os)), B = pt(x1, f.xh * 0.4)
  return path(f, [...(head ? [pt(x0 - e, top(f, f.xh)), pt(x0, top(f, f.xh) - e)] : [pt(x0, top(f, f.xh))]), A, ...facet(f, A, C, B, 0.32), B], only(head ? 1 : 0))
}

export const u_: Draw = (f) => {
  const xR = gapL(f)
  return out(f, [...cup(f, 0, xR), ...stem(f, xR, 0, f.xh)], 'stem', 'stem', { body: stemBody(f, 0, xR) })
}

export const i_: Draw = (f) =>
  out(f, [...stem(f, 0, 0, f.xh), ...dia(f, pt(spur(f) * 0.3, f.xh + (f.asc - f.xh) * 0.5), 0.8)], 'stem', 'stem', { body: stemBody(f, 0, 0) })
export const dotlessi_: Draw = (f) => out(f, stem(f, 0, 0, f.xh), 'stem', 'stem', { body: stemBody(f, 0, 0) })

const jStroke = (f: Fx) => {
  const e = spur(f)
  const A = pt(0, f.dsc * 0.35), C = pt(0, bot(f, f.dsc)), B = pt(-f.C * 0.75, bot(f, f.dsc) + e * 0.7)
  return path(f, [pt(-e, top(f, f.xh)), pt(0, top(f, f.xh) - e), A, ...facet(f, A, C, B, 0.4), B], only(1))
}
export const j_: Draw = (f) => out(f, [...jStroke(f), ...dia(f, pt(spur(f) * 0.3, f.xh + (f.asc - f.xh) * 0.5), 0.8)], 'diag', 'stem', { body: [null, f.S / 2] })
export const dotlessj_: Draw = (f) => out(f, jStroke(f), 'diag', 'stem', { body: [null, f.S / 2] })

export const l_: Draw = (f) => out(f, stem(f, 0, 0, f.asc), 'stem', 'stem', { body: stemBody(f, 0, 0) })

export const o_: Draw = (f) => out(f, loop(f, ring(f, xbox(f)), only(0, 5, 6, 11)), 'round', 'round')

/** Top-right flag of c/e/s: a thick down-right cut. */
const flag = (f: Fx, x: number, y: number) => {
  const e = spur(f)
  return [pt(x + e * 0.15, y - e * 1.05), pt(x - e * 0.85, y)]
}

export const c_: Draw = (f) => {
  const b = xbox(f, 0, gapL(f) * 0.92), e = spur(f)
  const [p0, p1] = flag(f, b.x1, b.yt)
  const pts = arc(f, { ...b, xm: (b.x0 + p1.x) / 2 }, 'T', 'B', false)
  return out(f, path(f, [p0, p1, ...pts, pt(b.x1 - e * 0.2, b.yb + e * 0.35)], only(4, 5)), 'round', 'open')
}

export const e_: Draw = (f) => {
  const b = xbox(f, 0, gapL(f) * 0.95), e = spur(f)
  const ye = f.xh * 0.52
  const up = arc(f, { ...b, ym: ye }, 'B', 'R', true)
  return out(f, path(f, [pt(b.x1 - e * 0.2, b.yb + e * 0.35), ...up, pt(b.x0 + f.S * 0.3, f.xh * 0.44)], only(3, 4)), 'round', 'open')
}

/** a: n-like top arm into the right stem; lower bowl breaks back into the stem. */
export const a_: Draw = (f) => {
  const xR = gapL(f) * 0.96, e = spur(f)
  const A = pt(0, f.xh * 0.7), C = pt(xR, top(f, f.xh + f.os)), B = pt(xR, f.xh * 0.6)
  const arm = path(f, [pt(-e * 0.7, f.xh * 0.7 + e * 0.75), A, ...facet(f, A, C, B, 0.32), B, pt(xR, bot(f, 0) + e), pt(xR + e, bot(f, 0))], only(4))
  const b: Box = { x0: 0, x1: xR, yb: bot(f, -f.os), yt: f.xh * 0.56, ym: f.xh * 0.34 }
  const bowl = path(f, [pt(xR, f.xh * 0.56), pt(0, f.xh * 0.42), ...arc(f, b, 'L', 'B', false).slice(1), pt(xR, f.xh * 0.14)], only(1))
  return out(f, [...arm, ...bowl], 'round', 'stem', { body: [-f.S / 2, xR + f.S / 2] })
}

/** b / p: stem with a bowl on the right. */
const rightBowl = (f: Fx, xR: number) => {
  const b = xbox(f, 0, xR)
  const A = pt(0, f.xh * 0.62)
  return path(f, [A, ...facet(f, A, pt(xR, b.yt), pt(xR, (b.yt + b.yb) / 2), 0.32), ...arc(f, b, 'R', 'B', true), pt(0, bot(f, 0))], only(2, 3))
}
export const b_: Draw = (f) => {
  const xR = gapL(f)
  return out(f, [...path(f, stemPts(f, 0, 0, f.asc, true, false), only(1)), ...rightBowl(f, xR)], 'stem', 'round', { body: [-f.S / 2, xR + f.S / 2] })
}
export const p_: Draw = (f) => {
  const xR = gapL(f)
  return out(f, [...path(f, stemPts(f, 0, f.dsc, f.xh, true, false), only(1)), ...rightBowl(f, xR)], 'stem', 'round', { body: [-f.S / 2, xR + f.S / 2] })
}

/** d / q / g: bowl on the left breaking into a right stem. */
const leftBowl = (f: Fx, xR: number) => {
  const b = xbox(f, 0, xR)
  return path(f, [pt(xR, b.yt), ...arc(f, b, 'T', 'R', false).slice(0), pt(xR, f.xh * 0.3)], only(3, 4))
}
export const d_: Draw = (f) => {
  const xR = gapL(f)
  return out(f, [...leftBowl(f, xR), ...stem(f, xR, 0, f.asc)], 'round', 'stem', { body: [-f.S / 2, xR + f.S / 2] })
}
export const q_: Draw = (f) => {
  const xR = gapL(f)
  return out(f, [...leftBowl(f, xR), ...path(f, stemPts(f, xR, f.dsc, f.xh, true, false), only(1))], 'round', 'stem', { body: [-f.S / 2, xR + f.S / 2] })
}
export const g_: Draw = (f) => {
  const xR = gapL(f), e = spur(f)
  const A = pt(xR, f.dsc * 0.3), C = pt(xR, bot(f, f.dsc)), B = pt(-e * 0.3, bot(f, f.dsc) + e * 0.6)
  const tail = path(f, [pt(xR - e, top(f, f.xh)), pt(xR, top(f, f.xh) - e), A, ...facet(f, A, C, B, 0.4), B], only(1))
  return out(f, [...leftBowl(f, xR), ...tail], 'round', 'stem', { body: [-f.S / 2, xR + f.S / 2] })
}

/** f / t crossbar at x-height. */
const crossbar = (f: Fx, x0: number, x1: number, y = top(f, f.xh)) => seg(f, pt(x0, y - f.S * 0.08), pt(x1, y + f.S * 0.08))

export const f_: Draw = (f) => {
  const e = spur(f), yt = top(f, f.asc)
  const A = pt(f.C * 0.55, yt), C = pt(0, yt), B = pt(0, f.asc * 0.7)
  const body = path(f, [pt(f.C * 0.55 + e * 0.95, yt - e * 1.05), A, ...facet(f, A, C, B, 0.45), B, pt(0, bot(f, 0) + e), pt(e, bot(f, 0))], only(4))
  return out(f, [...body, ...crossbar(f, -f.S * 0.75, f.C * 0.6)], 'open', 'open')
}

export const t_: Draw = (f) => {
  const e = spur(f), yt = f.xh + (f.asc - f.xh) * 0.42
  const A = pt(0, f.xh * 0.35), C = pt(0, bot(f, -f.os)), B = pt(f.C * 0.7, bot(f, 0) + e * 0.6)
  const body = path(f, [pt(0, top(f, yt)), A, ...facet(f, A, C, B, 0.45), B, pt(f.C * 0.7 + e * 0.2, bot(f, 0) + e * 1.5)], only(0))
  return out(f, [...body, ...crossbar(f, -f.S * 0.75, f.C * 0.62)], 'open', 'open')
}

export const r_: Draw = (f) => {
  const e = spur(f), yt = top(f, f.xh + f.os)
  const arm = path(f, [pt(0, f.xh * 0.62), pt(f.C * 0.5, yt), pt(f.C * 0.5 + e * 0.9, yt - e * 1.0)])
  return out(f, [...stem(f, 0, 0, f.xh), ...arm], 'stem', 'open', { body: [-f.S / 2, null] })
}

export const s_: Draw = (f) => {
  const w = f.C * 0.8 + f.S * 0.45, e = spur(f)
  const yt = top(f, f.xh + f.os), yb = bot(f, -f.os)
  const [p0, p1] = flag(f, w, yt)
  const U = pt(0, f.xh * 0.6), D = pt(w, f.xh * 0.4)
  const TL = facet(f, pt(p1.x, yt), pt(0, yt), U, 0.5)
  const BR = facet(f, D, pt(w, yb), pt(w * 0.35, yb), 0.5)
  return out(f, path(f, [p0, p1, ...TL, U, D, ...BR, pt(w * 0.35, yb), pt(-e * 0.15, yb + e * 1.0)], only(5)), 'open', 'open')
}

export const k_: Draw = (f) => {
  const e = spur(f), xR = f.C * 0.85, yt = top(f, f.xh + f.os)
  const arm = path(f, [pt(0, f.xh * 0.38), pt(xR * 0.85, yt), pt(xR * 0.85 + e * 0.9, yt - e)])
  const leg = path(f, [pt(f.S * 0.3, f.xh * 0.5), pt(xR, bot(f, 0) + e), pt(xR + e, bot(f, 0))], only(0))
  return out(f, [...stem(f, 0, 0, f.asc), ...arm, ...leg], 'stem', 'diag', { body: [-f.S / 2, xR + f.S / 2] })
}

/** v / w / y: a stem breaking into a bottom vertex and a rising right stroke. */
const vee = (f: Fx, x0: number, x1: number, head = true) => {
  const e = spur(f), yt = top(f, f.xh)
  const xm = x0 + (x1 - x0) * 0.58
  return [
    ...path(f, [...(head ? [pt(x0 - e, yt), pt(x0, yt - e)] : [pt(x0, yt)]), pt(x0, f.xh * 0.4), pt(xm, bot(f, -f.os))], only(head ? 1 : 0)),
    ...path(f, [pt(xm, bot(f, -f.os)), pt(x1, f.xh * 0.5), pt(x1, yt - e * 0.6), pt(x1 - e * 0.9, yt + e * 0.15)]),
  ]
}
export const v_: Draw = (f) => {
  const xR = gapL(f) * 0.95
  return out(f, vee(f, 0, xR), 'stem', 'diag', { body: stemBody(f, 0, xR) })
}
export const w_: Draw = (f) => {
  const g = f.S + f.C * 0.78
  return out(f, [...vee(f, 0, g), ...vee(f, g, 2 * g, false)], 'stem', 'diag', { body: stemBody(f, 0, 2 * g) })
}
export const y_: Draw = (f) => {
  const xR = gapL(f), e = spur(f)
  const A = pt(xR, f.dsc * 0.3), C = pt(xR, bot(f, f.dsc)), B = pt(-e * 0.3, bot(f, f.dsc) + e * 0.6)
  const tail = path(f, [pt(xR - e, top(f, f.xh)), pt(xR, top(f, f.xh) - e), A, ...facet(f, A, C, B, 0.4), B], only(1))
  return out(f, [...cup(f, 0, xR), ...tail], 'stem', 'stem', { body: stemBody(f, 0, xR) })
}

export const x_: Draw = (f) => {
  const xR = gapL(f) * 0.95, e = spur(f), yt = top(f, f.xh), yb = bot(f, 0)
  const thick = path(f, [pt(-e, yt), pt(0, yt - e), pt(xR, yb + e), pt(xR + e, yb)], only(1))
  const P0 = pt(xR - f.S * 0.05, yt + f.ny * 0.45), P1 = pt(f.S * 0.05, yb - f.ny * 0.45)
  const thin = [...hair(f, P0, P1, f.hair * 1.5), ...dia(f, P0, 0.36), ...dia(f, P1, 0.36)]
  return out(f, [...thick, ...thin], 'diag', 'diag')
}

export const z_: Draw = (f) => {
  const w = gapL(f) * 0.92, e = spur(f), yt = top(f, f.xh), yb = bot(f, 0)
  const bars = [...path(f, [pt(-e * 0.6, yt - e * 0.7), pt(0, yt), pt(w, yt + f.S * 0.08)]), ...path(f, [pt(0, yb), pt(w, yb - f.S * 0.08), pt(w + e * 0.6, yb + e * 0.7)])]
  return out(f, [...bars, ...hair(f, pt(w + f.S * 0.15, yt + f.S * 0.05), pt(-f.S * 0.15, yb - f.S * 0.05), f.S * 0.62)], 'open', 'open')
}

// ---- capitals -----------------------------------------------------------------------------

const gapC = (f: Fx) => f.S + f.w(f.ch * 0.42)
const cbox = (f: Fx, x0 = 0, x1 = gapC(f)): Box => ({ x0, x1, yb: bot(f, -f.os * 1.4), yt: top(f, f.ch + f.os * 1.4) })
const capBody = (f: Fx, x0: number, x1: number): [number, number] => [x0 - f.S / 2, x1 + f.S / 2]
/** Authorial capital mark: a hairline fin off the left stem, like a splinter of the broken pen. */
const fin = (f: Fx, x: number) => hair(f, pt(x, f.ch * 0.58), pt(x - f.C * 0.42, f.ch * 0.45), f.hair * 1.1)
const cap = (f: Fx, cs: Contour[], left: 'stem' | 'round' | 'diag' | 'open', right: 'stem' | 'round' | 'diag' | 'open', body?: [number | null, number | null]) => out(f, cs, left, right, { body, cap: true })

export const A_: Draw = (f) => {
  const xR = gapC(f), e = spur(f), yt = top(f, f.ch)
  const apex = pt(xR * 0.62, yt)
  const leg = path(f, [pt(-e, bot(f, 0)), pt(0, bot(f, 0) + e * 0.6), apex, pt(xR, yt - e * 1.1), pt(xR, bot(f, 0) + e), pt(xR + e, bot(f, 0))], only(1, 3))
  return cap(f, [...leg, ...hair(f, pt(xR * 0.12, f.ch * 0.36), pt(xR, f.ch * 0.4))], 'diag', 'stem', [null, xR + f.S / 2])
}

export const B_: Draw = (f) => {
  const xR = gapC(f) * 0.95, yt = top(f, f.ch), yb = bot(f, 0), ym = f.ch * 0.54
  const up = path(f, [pt(0, yt), ...facet(f, pt(0, yt), pt(xR * 0.88, yt), pt(xR * 0.88, (yt + ym) / 2), 0.4), pt(xR * 0.88, (yt + ym) / 2), pt(xR * 0.55, ym), pt(0, ym)])
  const lo = path(f, [pt(xR * 0.55, ym), ...facet(f, pt(xR * 0.55, ym), pt(xR, ym), pt(xR, (ym + yb) / 2), 0.45), pt(xR, (ym + yb) / 2), ...facet(f, pt(xR, (ym + yb) / 2), pt(xR, yb), pt(xR / 2, yb), 0.5), pt(xR / 2, yb), pt(0, yb)], only(2, 3))
  return cap(f, [...stem(f, 0, 0, f.ch, true, false), ...up, ...lo, ...fin(f, 0)], 'stem', 'round', capBody(f, 0, xR))
}

const cLike = (f: Fx, x1: number) => {
  const b = cbox(f, 0, x1), e = spur(f)
  const [p0, p1] = flag(f, b.x1, b.yt)
  return { b, e, pts: [p0, p1, ...arc(f, { ...b, xm: (b.x0 + p1.x) / 2 }, 'T', 'B', false)] }
}
export const C_: Draw = (f) => {
  const { b, e, pts } = cLike(f, gapC(f))
  return cap(f, path(f, [...pts, pt(b.x1 - e * 0.1, b.yb + e * 0.45)], only(4, 5)), 'round', 'open')
}
export const E_: Draw = (f) => {
  const { b, e, pts } = cLike(f, gapC(f) * 0.95)
  return cap(f, [...path(f, [...pts, pt(b.x1 - e * 0.1, b.yb + e * 0.45)], only(4, 5)), ...seg(f, pt(f.S * 0.2, f.ch * 0.5), pt(b.x1 * 0.75, f.ch * 0.53)), ...dia(f, pt(b.x1 * 0.8, f.ch * 0.53), 0.45)], 'round', 'open')
}
export const G_: Draw = (f) => {
  const x1 = gapC(f), b = cbox(f, 0, x1), e = spur(f)
  const [p0, p1] = flag(f, x1, b.yt)
  const body = path(f, [p0, p1, ...arc(f, { ...b, xm: p1.x / 2, ym: f.ch * 0.42 }, 'T', 'R', false), pt(x1, f.ch * 0.5)], only(4, 5, 10))
  return cap(f, [...body, ...seg(f, pt(x1 * 0.45, f.ch * 0.48), pt(x1 + e * 0.3, f.ch * 0.5))], 'round', 'stem')
}

export const D_: Draw = (f) => {
  const xR = gapC(f) * 1.05, b = cbox(f, 0, xR)
  const bowl = path(f, [pt(0, b.yt), ...arc(f, { ...b, xm: xR * 0.45 }, 'T', 'B', true, { T: 0.6, R: 0.5 }), pt(0, b.yb)], only(3, 4))
  return cap(f, [...stem(f, 0, 0, f.ch, true, false), ...bowl, ...fin(f, 0)], 'stem', 'round', capBody(f, 0, xR))
}

export const F_: Draw = (f) => {
  const xR = gapC(f) * 0.9, yt = top(f, f.ch), e = spur(f)
  return cap(f, [...stem(f, 0, 0, f.ch), ...path(f, [pt(0, yt), pt(xR, yt + f.S * 0.1), pt(xR + e * 0.7, yt - e * 0.8)]), ...seg(f, pt(0, f.ch * 0.5), pt(xR * 0.72, f.ch * 0.53)), ...fin(f, 0)], 'stem', 'open', [-f.S / 2, null])
}

export const H_: Draw = (f) => {
  const xR = gapC(f)
  return cap(f, [...stem(f, 0, 0, f.ch), ...stem(f, xR, 0, f.ch), ...hair(f, pt(0, f.ch * 0.48), pt(xR, f.ch * 0.54), f.hair * 1.6), ...fin(f, 0)], 'stem', 'stem', capBody(f, 0, xR))
}

export const I_: Draw = (f) => cap(f, [...stem(f, 0, 0, f.ch), ...fin(f, 0)], 'stem', 'stem', capBody(f, 0, 0))

export const J_: Draw = (f) => {
  const e = spur(f)
  const A = pt(0, f.ch * 0.1), C = pt(0, bot(f, f.dsc * 0.45)), B = pt(-f.C * 0.8, bot(f, f.dsc * 0.45) + e * 0.6)
  return cap(f, [...path(f, [pt(-e, top(f, f.ch)), pt(0, top(f, f.ch) - e), A, ...facet(f, A, C, B, 0.4), B], only(1))], 'diag', 'stem', [null, f.S / 2])
}

export const K_: Draw = (f) => {
  const xR = gapC(f) * 0.92, e = spur(f), yt = top(f, f.ch)
  const arm = path(f, [pt(0, f.ch * 0.42), pt(xR * 0.85, yt), pt(xR * 0.85 + e * 0.9, yt - e)])
  const leg = path(f, [pt(f.S * 0.3, f.ch * 0.5), pt(xR, bot(f, 0) + e), pt(xR + e, bot(f, 0))], only(0))
  return cap(f, [...stem(f, 0, 0, f.ch), ...arm, ...leg, ...fin(f, 0)], 'stem', 'diag', capBody(f, 0, xR))
}

export const L_: Draw = (f) => {
  const xR = gapC(f) * 0.85, e = spur(f), yb = bot(f, 0)
  return cap(f, [...path(f, stemPts(f, 0, 0, f.ch, true, false), only(1)), ...path(f, [pt(0, yb), pt(xR, yb - f.S * 0.08), pt(xR + e * 0.6, yb + e * 1.1)]), ...fin(f, 0)], 'stem', 'open', [-f.S / 2, null])
}

const capShoulder = (f: Fx, x0: number, x1: number) => {
  const A = pt(x0, f.ch * 0.66), C = pt(x1, top(f, f.ch + f.os)), B = pt(x1, f.ch * 0.66), e = spur(f)
  return path(f, [A, ...facet(f, A, C, B, 0.3), B, pt(x1, bot(f, 0) + e), pt(x1 + e, bot(f, 0))], only(3))
}
export const M_: Draw = (f) => {
  const g = f.S + f.w(f.ch * 0.3)
  return cap(f, [...stem(f, 0, 0, f.ch), ...capShoulder(f, 0, g), ...capShoulder(f, g, 2 * g), ...fin(f, 0)], 'stem', 'stem', capBody(f, 0, 2 * g))
}
export const N_: Draw = (f) => {
  const xR = gapC(f), e = spur(f), yt = top(f, f.ch), yb = bot(f, 0)
  const diag = path(f, [pt(0, yt - e), pt(xR, yb + e * 1.6)], all)
  const right = path(f, [pt(xR, f.ch * 0.25), pt(xR, yt - e * 0.6), pt(xR - e * 0.9, yt + e * 0.15)], only(0))
  return cap(f, [...stem(f, 0, 0, f.ch), ...diag, ...right, ...fin(f, 0)], 'stem', 'stem', capBody(f, 0, xR))
}

export const O_: Draw = (f) => cap(f, loop(f, ring(f, cbox(f, 0, gapC(f) * 1.04)), only(0, 5, 6, 11)), 'round', 'round')
export const Q_: Draw = (f) => {
  const xR = gapC(f) * 1.04, e = spur(f)
  return cap(f, [...loop(f, ring(f, cbox(f, 0, xR)), only(0, 5, 6, 11)), ...path(f, [pt(xR * 0.5, f.ch * 0.18), pt(xR + e * 0.6, bot(f, f.dsc * 0.3)), pt(xR + e * 1.6, bot(f, f.dsc * 0.3) + e * 0.4)], only(0))], 'round', 'round')
}

const upperBowl = (f: Fx, xR: number, ym: number) => {
  const yt = top(f, f.ch)
  return path(f, [pt(0, yt), ...facet(f, pt(0, yt), pt(xR, yt), pt(xR, (yt + ym) / 2), 0.45), pt(xR, (yt + ym) / 2), ...facet(f, pt(xR, (yt + ym) / 2), pt(xR, ym), pt(xR / 2, ym), 0.5), pt(xR / 2, ym), pt(0, ym)], only(2, 3))
}
export const P_: Draw = (f) => {
  const xR = gapC(f) * 0.95
  return cap(f, [...stem(f, 0, 0, f.ch), ...upperBowl(f, xR, f.ch * 0.42), ...fin(f, 0)], 'stem', 'round', capBody(f, 0, xR))
}
export const R_: Draw = (f) => {
  const xR = gapC(f) * 0.95, e = spur(f)
  const leg = path(f, [pt(xR * 0.45, f.ch * 0.44), pt(xR, bot(f, 0) + e), pt(xR + e, bot(f, 0))], only(0))
  return cap(f, [...stem(f, 0, 0, f.ch), ...upperBowl(f, xR, f.ch * 0.44), ...leg, ...fin(f, 0)], 'stem', 'diag', capBody(f, 0, xR))
}

export const S_: Draw = (f) => {
  const w = f.w(f.ch * 0.42) + f.S * 0.5, e = spur(f)
  const yt = top(f, f.ch + f.os), yb = bot(f, -f.os)
  const [p0, p1] = flag(f, w, yt)
  const U = pt(0, f.ch * 0.66), D = pt(w, f.ch * 0.34)
  const TL = facet(f, pt(p1.x, yt), pt(0, yt), U, 0.5)
  const BR = facet(f, D, pt(w, yb), pt(w * 0.35, yb), 0.5)
  return cap(f, path(f, [p0, p1, ...TL, U, D, ...BR, pt(w * 0.35, yb), pt(-e * 0.15, yb + e * 1.0)], only(5)), 'open', 'open')
}

export const T_: Draw = (f) => {
  const w = gapC(f) * 1.1, e = spur(f), yt = top(f, f.ch), xm = w * 0.45
  const bar = path(f, [pt(-e * 0.7, yt - e * 0.8), pt(0, yt), pt(w, yt + f.S * 0.1), pt(w + e * 0.7, yt - e * 0.8)])
  return cap(f, [...bar, ...stem(f, xm, 0, f.ch * 0.94, false)], 'open', 'open')
}

export const U_: Draw = (f) => {
  const xR = gapC(f), e = spur(f)
  const A = pt(0, f.ch * 0.35), C = pt(0, bot(f, -f.os)), B = pt(xR, f.ch * 0.35)
  const left = path(f, [pt(-e, top(f, f.ch)), pt(0, top(f, f.ch) - e), A, ...facet(f, A, C, B, 0.3), B], only(1))
  return cap(f, [...left, ...stem(f, xR, 0, f.ch), ...fin(f, 0)], 'stem', 'stem', capBody(f, 0, xR))
}

const capVee = (f: Fx, x0: number, x1: number, head = true) => {
  const e = spur(f), yt = top(f, f.ch), xm = x0 + (x1 - x0) * 0.58
  return [
    ...path(f, [...(head ? [pt(x0 - e, yt), pt(x0, yt - e)] : [pt(x0, yt)]), pt(x0, f.ch * 0.38), pt(xm, bot(f, -f.os))], only(head ? 1 : 0)),
    ...path(f, [pt(xm, bot(f, -f.os)), pt(x1, f.ch * 0.5), pt(x1, yt - e * 0.6), pt(x1 - e * 0.9, yt + e * 0.15)]),
  ]
}
export const V_: Draw = (f) => {
  const xR = gapC(f)
  return cap(f, [...capVee(f, 0, xR), ...fin(f, 0)], 'stem', 'diag', capBody(f, 0, xR))
}
export const W_: Draw = (f) => {
  const g = f.S + f.w(f.ch * 0.34)
  return cap(f, [...capVee(f, 0, g), ...capVee(f, g, 2 * g, false), ...fin(f, 0)], 'stem', 'diag', capBody(f, 0, 2 * g))
}
export const X_: Draw = (f) => {
  const xR = gapC(f), e = spur(f), yt = top(f, f.ch), yb = bot(f, 0)
  const thick = path(f, [pt(-e, yt), pt(0, yt - e), pt(xR, yb + e), pt(xR + e, yb)], only(1))
  const thin = [...hair(f, pt(xR - f.S * 0.1, yt + f.ny * 0.7), pt(f.S * 0.1, yb - f.ny * 0.7)), ...dia(f, pt(xR, yt + f.ny * 0.2), 0.42), ...dia(f, pt(0, yb - f.ny * 0.2), 0.42)]
  return cap(f, [...thick, ...thin], 'diag', 'diag')
}
export const Y_: Draw = (f) => {
  const xR = gapC(f), e = spur(f), yt = top(f, f.ch)
  const A = pt(0, f.ch * 0.62), C = pt(0, f.ch * 0.36), B = pt(xR, f.ch * 0.5)
  const left = path(f, [pt(-e, yt), pt(0, yt - e), A, ...facet(f, A, C, B, 0.4), B], only(1))
  const right = path(f, [pt(xR - e, yt), pt(xR, yt - e), pt(xR, f.dsc * 0.2), ...facet(f, pt(xR, f.dsc * 0.2), pt(xR, bot(f, f.dsc * 0.7)), pt(0, bot(f, f.dsc * 0.7)), 0.4), pt(-e * 0.3, bot(f, f.dsc * 0.7) + e * 0.6)], only(1))
  return cap(f, [...left, ...right], 'stem', 'stem', capBody(f, 0, xR))
}
export const Z_: Draw = (f) => {
  const w = gapC(f), e = spur(f), yt = top(f, f.ch), yb = bot(f, 0)
  const bars = [...path(f, [pt(-e * 0.6, yt - e * 0.7), pt(0, yt), pt(w, yt + f.S * 0.08)]), ...path(f, [pt(0, yb), pt(w, yb - f.S * 0.08), pt(w + e * 0.6, yb + e * 0.7)])]
  return cap(f, [...bars, ...hair(f, pt(w + f.S * 0.15, yt + f.S * 0.05), pt(-f.S * 0.15, yb - f.S * 0.05), f.S * 0.66), ...hair(f, pt(w * 0.12, f.ch * 0.47), pt(w * 0.88, f.ch * 0.53), f.hair * 1.5)], 'open', 'open')
}
