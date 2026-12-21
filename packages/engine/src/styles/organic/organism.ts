import { type Contour, type Pt, bounds, rad } from '../../geometry'
import type { Ctx } from '../../params'
import type { Drawn, Side } from '../../glyphs/types'
import {
  type Line, rnd, sym, prng, mix, sstep, dir, ang, spline, turtle, turns, line, atS, idxAt, valAt, sweep, reversed, wobble, wave,
  pt, add, sub, mul, norm, len, cross, dot,
} from './brush'
import { grownWebs, type WebProbe } from './spiderwebs'

/**
 * The organism: a letter is living tissue. Primary strokes are bone-like spline sweeps (knuckle → waist →
 * knuckle) that run out into long whips; branches grow from them recursively (three levels, flared roots
 * that read as concave membranes, hooked or forked tips); whips end in claws or forks; drips hang from
 * horizontals (bulbs carry an engraved tangle); spider webs span the counters and silk is strung between
 * strokes; tiny symmetric sigils float as accents; engraved striations gather on the fleshy knuckles.
 * Every count is fixed per glyph: params only move points (GROW retracts everything into its stroke).
 */

/** `reach`: whip length factors [upper, lower] (calt alternates them so neighbours interlock); `swash`: factor on whips heading right (word-end swash). */
export type Variant = { seed: number; sym: boolean; reach?: [number, number]; swash?: number }
export const V0: Variant = { seed: 0, sym: false }

export type F = {
  c: Ctx
  v: Variant
  /** stem width */
  W: number
  ch: number
  w: (n: number) => number
  grow: number
  taper: number
  swell: number
  branch: number
  web: number
  drip: number
  hook: number
  engrave: number
  chaos: number
  /** 0 at Regular → 1 at Black: growth thins out as the strokes fatten, so each letter keeps its silhouette */
  crowd: number
  /** spikes, 0 = off: counter field strength and reach, coherent-noise share of the tremor */
  field: number
  reach: number
  noise: number
  /** webs: 'grown' (each counter grows its own, spiderwebs.ts) or 'classic' (the nests' one recipe) */
  grownWebs: number
  /** the glyph's counter field (set by grow when field > 0): flows points out of the counters, weighted per point */
  fx?: (ps: Pt[], wt: (i: number) => number) => Pt[]
}

export const og = (c: Ctx, v: Variant = V0): F => ({
  c, v, W: c.p.weight, ch: c.ch, w: c.w,
  grow: c.p.grow ?? 1,
  taper: c.p.taper ?? 0.6,
  swell: c.p.swell ?? 0.6,
  branch: c.p.branch ?? 0.7,
  web: c.p.web ?? 0.8,
  drip: c.p.drip ?? 0.6,
  hook: c.p.hook ?? 0.6,
  engrave: c.p.engrave ?? 0.5,
  chaos: v.sym ? 0 : c.p.chaos ?? 0.4,
  crowd: sstep(1, 1.66, c.p.weight / 82),
  field: (c.p as Spikes).field ?? 0,
  reach: (c.p as Spikes).fieldReach ?? 0.5,
  noise: (c.p as Spikes).noise ?? 0,
  grownWebs: c.p.webs === 'classic' ? 0 : 1,
})

/** Whip: length (× cap height), section turns (radians, + = counter-clockwise travelling outward), hook scale/sign. */
/** `s`: S-curve, a tight counter-bend (radians) before the whip flips into its turns, with a joint at the flip. */
export type Whip = { len: number; turns: number[]; hook?: number; tip?: 'claw' | 'fork'; s?: number }
/** Branch site on a stroke: u in body fractions (<0 or >1 reach into the whips), side +1 = left of travel. */
export type Site = { u: number; side: 1 | -1; ang?: number; len?: number; lv?: 1 | 2 | 3; tip?: 'hook' | 'fork'; bend?: number; w?: number }
export type Drip = { u: number; len: number; bulb?: number; hair?: boolean; lean?: number }
export type Prim = {
  pts: Pt[]
  /** width multiplier (1 = stem) */
  w?: number
  /** knuckles (junction swellings) in body fractions */
  nodes?: number[]
  ends?: [Whip | null, Whip | null]
  /** grows out of another stroke at that end: flared, membrane-like root */
  root?: [boolean, boolean]
  sites?: Site[]
  drips?: Drip[]
  /** engraved cuts along the body */
  cuts?: number
  n?: number
}
/** Spider web: grows out of a stroke point into an ellipse; `n` radials reach into the walls, `rings` spiral spans. */
export type Nest = { at: [number, number]; c: Pt; r: [number, number]; rot?: number; n?: number; rings?: number }
/** Taut silk strung between two stroke points ([prim, u] each), sagging by a fraction of its span. */
export type Silk = [[number, number], [number, number], number?]
/** Tiny symmetric ornament: 0 eye, 1 thorn cross, 2 trident; s = half size. */
export type Sigil = { c: Pt; s: number; k: 0 | 1 | 2 }
/** Membrane spanning the angle between two strokes: [prim, u0, u1] on each, free edge sagging toward the corner. */
export type Web = { a: [number, number, number]; b: [number, number, number]; sag?: number }
/**
 * Round-5 spikes, all off by default: extra keys on the params, not declared in PARAM_SPECS (only the lab
 * scripts set them). field 0..1: counter field strength; fieldReach 0..1: its reach; noise 0..1: coherent-
 * noise share of the tremor.
 */
export type Spikes = { field?: number; fieldReach?: number; noise?: number }
/** A counter or open aperture to keep clear of growth: ellipse centre, radii (font units), rotation and, for an aperture, the direction it opens toward (degrees). */
export type Counter = { c: Pt; r: [number, number]; rot?: number; open?: number }
export type Spec = {
  body: [number, number]
  prims: Prim[]
  nests?: Nest[]
  webs?: Web[]
  silk?: Silk[]
  sigils?: Sigil[]
  counters?: Counter[]
  left?: Side
  right?: Side
  anchorX?: number
}

/**
 * `junctions`: branch and prong roots. `membranes`: those whose flare is measured outside the parent stroke
 * (a membrane hidden inside the parent does not count). `webs`: corner membranes whose free edge shows outside
 * both strokes, out of `webSpecs` declared.
 * `hairs`: indices of contours never wider than 10 u (taut tertiary threads; exempt from the straightness audit).
 */
export type Stats = { level: number; junctions: number; membranes: number; webs: number; webSpecs: number; maxW: number; minW: number; hairs: number[] }
const newStats = (): Stats => ({ level: 0, junctions: 0, membranes: 0, webs: 0, webSpecs: 0, maxW: 0, minW: Infinity, hairs: [] })

/** Half-width of the finest thread. */
export const THREAD = 1.35

export type Host = { ln: Line; hw: number[]; L: number; hb: number; level: number; s0: number; Lb: number; L1: number }

// ---- primaries ----------------------------------------------------------------------------------

/** Whips leave the block: up to a cap height past the bbox at full growth. */
const REACH = 1.8, S_AT = 0.2, JK = 0.9
const whipPoly = (f: F, p0: Pt, a0: number, wp: Whip, key: string) => {
  const vr = (f.v.reach?.[p0.y > f.ch * 0.55 ? 0 : 1] ?? 1) * (f.v.swash && Math.cos(a0) > 0 ? f.v.swash : 1)
  const L = Math.max(4, wp.len * REACH * vr * f.ch * (0.45 + 0.75 * f.taper) * mix(0.35, 1, f.grow) * mix(1, 0.85, f.crowd) * (1 + 0.22 * f.chaos * sym(key + 'L')))
  const hk = (wp.hook ?? 1) * rad(60 + 60 * f.hook)
  // every section keeps turning (≥ 0.5 rad, and never flatter than a ~430 u radius), so no stretch runs straight
  const kMin = L / (wp.turns.length * 430)
  const ts = wp.turns.map((t, i) => Math.sign(t || 1) * Math.max(0.5, kMin, Math.abs(t)) * (1 + 0.35 * f.chaos * sym(`${key}t${i}`)))
  // S-curve: a short counter-bend first, flipping abruptly (a soft inflection would leave a straight run)
  if (!wp.s) return { poly: turtle(p0, a0, L, turns(L, ts, hk, 0.015), 140), L }
  const main = turns(L * (1 - S_AT), ts, hk, 0.001)
  const c0 = (-Math.sign(ts[0]) * wp.s * (1 + 0.3 * f.chaos * sym(key + 's'))) / (S_AT * L)
  const k = (x: number) => {
    const b = sstep(S_AT - 0.012, S_AT + 0.012, x)
    return (1 - b) * c0 * sstep(0, 0.03, x) + b * main(Math.max(0, (x - S_AT) / (1 - S_AT)))
  }
  return { poly: turtle(p0, a0, L, k, 140), L }
}

/** Knuckle easing: rounded swelling at the joint (zero slope), deep concave waist between joints. */
const knuckle = (x: number) => {
  const t = Math.min(1, Math.max(0, x))
  return (1 - t) ** 4 * (1 + 4 * t)
}
/** Whip taper: leaves the body with zero slope, is half gone by a quarter, then runs as a long thread. */
const saber = (x: number) => (1 - Math.min(1, x)) ** 1.6
const whipTaper = (x: number, k = 8) => (1 + k * x) * Math.exp(-k * x) * (1 - x)
/** Membrane fillet on a branch: hidden inside the parent, it flares where the branch leaves the parent's edge. */
const fillet = (s: number, exit: number, hb: number, k = 1, minL = 0) => {
  const R = hb * 0.9 * k, Lf = Math.max(hb * 3.4 * k, minL), ramp = hb * 1.2
  if (s < exit - ramp) return 0
  if (s < exit) return R * sstep(exit - ramp, exit, s)
  return s < exit + Lf ? R * (1 - (s - exit) / Lf) ** 2.2 : 0
}

/** Distance from p to the parent's centreline (segment-exact), in parent half-widths (> 1 = outside the parent stroke). */
const depthIn = (p: Pt, par: Host) => {
  let best = Infinity
  const P = par.ln.p
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[i], b = P[i + 1], dx = b.x - a.x, dy = b.y - a.y, L2 = dx * dx + dy * dy || 1
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / L2))
    const d = Math.hypot(a.x + dx * t - p.x, a.y + dy * t - p.y) / mix(par.hw[i], par.hw[i + 1], t)
    if (d < best) best = d
  }
  return best
}
/** Arc length where a centreline leaves its parent's outline (measured, so curved and knuckled parents count). */
const exitOf = (ln: Line, par: Host, cap: number) => {
  const i = ln.p.findIndex((p) => depthIn(p, par) > 1.05)
  return i < 0 ? cap : Math.min(cap, ln.s[i])
}
/** Membrane test: at the first sample clearly outside the parent stroke, does the fillet still add ≥ 15 % width? */
const flaredOutside = (ln: Line, fl: number[], hb: number, par: Host) => {
  const i = ln.p.findIndex((p) => depthIn(p, par) > 1.05)
  return i >= 0 && fl[i] >= 0.15 * hb
}
/** A junction counts once the child emerges from its parent; dormant growth folded inside the stroke is none. */
const junction = (st: Stats, ln: Line, fl: number[], hb: number, par: Host, level: number, thin: number) => {
  if (!ln.p.some((p) => depthIn(p, par) > 1.05)) return
  st.junctions++
  st.level = Math.max(st.level, level)
  st.minW = Math.min(st.minW, thin)
  if (flaredOutside(ln, fl, hb, par)) st.membranes++
}

const buildPrim = (f: F, P: Prim, key: string): Host & { contour: Contour } => {
  const body = spline(P.pts)
  const m = body.length
  const a0 = ang(sub(body[0], body[1])), a1 = ang(sub(body[m - 1], body[m - 2]))
  const w0 = P.ends?.[0] ? whipPoly(f, body[0], a0, P.ends[0], key + 'w0') : null
  const w1 = P.ends?.[1] ? whipPoly(f, body[m - 1], a1, P.ends[1], key + 'w1') : null
  const plen = (ps: Pt[]) => ps.slice(1).reduce((s, q, i) => s + len(sub(q, ps[i])), 0)
  const Lw0 = w0 ? w0.L : 0, Lw1 = w1 ? w1.L : 0, Lb = plen(body)
  // the body trembles (tendon-like); the tremor runs on across each junction and dies out along the whip root,
  // so the seam never reads as a straight run, while the rest of the whip keeps its pure curvature
  // lengths in stroke widths (factor 1 at wght 400), so a Black stroke trembles and bends as much as a Regular one
  // with coherent noise the tremor runs on along the whips too (fading toward the tips), so long whips lose their mechanical arc
  const sW = f.W / 82, TF = 30 * sW, TF0 = TF + 0.6 * f.noise * Lw0, TF1 = TF + 0.6 * f.noise * Lw1
  const env = (s: number, L: number) =>
    Math.min(w0 ? sstep(Lw0 - TF0, Lw0, s) : sstep(0, 30, s), w1 ? 1 - sstep(Lw0 + Lb, Lw0 + Lb + TF1, s) : sstep(0, 30, L - s))
  const lam = mix(85, 110, rnd(key + 'wl'))
  const dense = wobble([...(w0 ? w0.poly.slice().reverse() : []), ...(w0 ? body.slice(1) : body), ...(w1 ? w1.poly.slice(1) : [])], (5 + 3 * f.chaos) * Math.sqrt(sW), lam, rnd(key + 'wp') * 6.3 - (Lw0 / lam) * Math.PI * 2, 30, env, f.noise)
  // whips and body keep fixed shares of the samples, so a sample sits at the same place on the stroke in every master
  const n = P.n ?? 181, nw = Math.round(n * 0.22), i0 = w0 ? w0.poly.length - 1 : 0
  const ln = line(dense, n, 8, [...(w0 ? [[i0, nw] as [number, number]] : []), ...(w1 ? [[i0 + m - 1, n - 1 - nw] as [number, number]] : [])])
  const hb = (f.W / 2) * (P.w ?? 1)
  const sw = 1.25 + 0.5 * f.swell, waist = 0.78 - 0.3 * f.swell, minor = mix(waist, sw, 0.32)
  // long spans get minor knuckles (tendon-like), so no edge runs straight
  const major = [0, ...(P.nodes ?? []), 1], majorV = [P.ends?.[0] ? JK * sw : 0.85, ...(P.nodes ?? []).map(() => sw), P.ends?.[1] ? JK * sw : 0.85]
  const knots: number[] = [], vals: number[] = []
  major.forEach((u, i) => {
    knots.push(u)
    vals.push(majorV[i])
    if (i === major.length - 1) return
    const span = (major[i + 1] - u) * Lb, k = Math.max(0, Math.round(span / 120) - 1)
    for (let j = 1; j <= k; j++) {
      knots.push(u + ((major[i + 1] - u) * (j + 0.12 * sym(`${key}mn${i}${j}`))) / (k + 1))
      vals.push(minor * (1 + 0.1 * sym(`${key}mv${i}${j}`)))
    }
  })
  const bodyF = (u: number) => {
    let i = 0
    while (i < knots.length - 2 && u > knots[i + 1]) i++
    const x = (u - knots[i]) / Math.max(1e-6, knots[i + 1] - knots[i])
    return waist + (vals[i] - waist) * knuckle(x) + (vals[i + 1] - waist) * knuckle(1 - x)
  }
  const scale = ln.L / Math.max(1e-6, Lw0 + Lb + Lw1)
  const s0 = Lw0 * scale, s1 = (Lw0 + Lb) * scale
  const hE0 = hb * bodyF(0), hE1 = hb * bodyF(1)
  const fl = (P.root ?? [false, false]).map((r) => (r ? 1 : 0))
  const exit = f.W * 0.62
  const hw = ln.s.map((s) => {
    let h: number
    // a joint swells where the whip reverses its bend (the S inflection), so the flip never reads as a straight run
    const joint = (d: number, Lw: number, wp?: Whip | null) => (wp?.s ? 1 + 0.5 * Math.exp(-(((d - S_AT * Lw) / (0.035 * Lw)) ** 2)) : 1)
    // saber taper: nearly linear (no shoulder), so the width never cancels the whip's bend on either edge
    if (s < s0) h = THREAD + (hE0 - THREAD) * saber((s0 - s) / s0) * joint(s0 - s, s0, P.ends?.[0])
    else if (s > s1) h = THREAD + (hE1 - THREAD) * saber((s - s1) / (ln.L - s1)) * joint(s - s1, ln.L - s1, P.ends?.[1])
    else h = hb * bodyF((s - s0) / Math.max(1e-6, s1 - s0))
    if (fl[0]) h += fillet(s - s0, exit, hb, 0.9)
    if (fl[1]) h += fillet(s1 - s, exit, hb, 0.9)
    return h
  })
  return { ln, hw, L: ln.L, hb, level: 0, s0, Lb: s1 - s0, L1: ln.L - s1, contour: sweep(ln, hw, 4) }
}

/** Body fraction (or whip reach beyond 0/1) → arc length on a primary. */
const sOf = (h: Host, u: number) => (u < 0 ? h.s0 * (1 + u) : u > 1 ? h.s0 + h.Lb + (u - 1) * h.L1 : h.s0 + u * h.Lb)

// ---- counter field ------------------------------------------------------------------------------

/**
 * Counter field (spike A): growth flows out of the glyph's counters and open apertures. Each counter is an
 * ellipse; inside its reach (1 + 1.5·reach radii) a point is pushed along the ellipse normal with a smooth
 * falloff, integrated in FIELD_STEPS fixed Euler steps, then the displacement is smoothed along the limb.
 * Points only move (never appear, vanish or reorder), the push is continuous in every param, and it fades out
 * at the ellipse centre where the normal is undefined.
 */
const FIELD_STEPS = 8, SMOOTH_PASSES = 16
const counterField = (f: F, cs: Counter[]) => {
  const R = 1 + 1.5 * f.reach
  const ks = cs.map((k) => ({ ...k, co: Math.cos(rad(k.rot ?? 0)), si: Math.sin(rad(k.rot ?? 0)), m: (1.2 * f.field * Math.min(k.r[0], k.r[1])) / FIELD_STEPS }))
  const push = (p: Pt) => {
    let x = 0, y = 0
    for (const k of ks) {
      const dx = p.x - k.c.x, dy = p.y - k.c.y
      const qx = (k.co * dx + k.si * dy) / k.r[0], qy = (-k.si * dx + k.co * dy) / k.r[1], d = Math.hypot(qx, qy)
      if (d >= R) continue
      const nx = qx / k.r[0], ny = qy / k.r[1], gx = k.co * nx - k.si * ny, gy = k.si * nx + k.co * ny, gl = Math.hypot(gx, gy) || 1
      const m = k.m * (1 - (d / R) ** 2) ** 2 * sstep(0, 0.2, d)
      x += (gx / gl) * m
      y += (gy / gl) * m
    }
    return { x, y }
  }
  return (ps: Pt[], wt: (i: number) => number) => {
    let D = ps.map((p0, i) => {
      const w = wt(i)
      let p = p0
      if (w > 0) for (let s = 0; s < FIELD_STEPS; s++) {
        const d = push(p)
        p = { x: p.x + d.x * w, y: p.y + d.y * w }
      }
      return sub(p, p0)
    })
    // the displacement varies slowly along the limb (fixed binomial passes), so the flow bends it, never folds it
    for (let k = 0; k < SMOOTH_PASSES; k++) D = D.map((d, i) => (i === 0 || i === D.length - 1 ? d : mul(add(add(D[i - 1], mul(d, 2)), D[i + 1]), 0.25)))
    return ps.map((p, i) => add(p, D[i]))
  }
}
/** Field weight along a limb: 0 inside its parent stroke (the root stays attached), easing to 1 past it. */
const rooted = (ps: Pt[], hp: number) => {
  const cum = [0]
  for (let i = 1; i < ps.length; i++) cum.push(cum[i - 1] + len(sub(ps[i], ps[i - 1])))
  return (i: number) => sstep(hp, hp + 60, cum[i])
}

// ---- branches -----------------------------------------------------------------------------------

const LEVEL_N = [31, 21, 16, 13]
/** Fit group per level: samples per cubic (the point budget; hairs keep enough segments to wave). */
const LEVEL_G = [3, 4, 5, 3]

const branch = (f: F, out: Contour[], st: Stats, par: Host, s: number, site: Site, level: number, key: string) => {
  const fr = atS(par.ln, s), hp = valAt(par.hw, fr.f)
  const angle = (site.ang ?? mix(28, 52, rnd(key + 'a'))) + 10 * f.chaos * sym(key + 'ja')
  const a0 = ang(fr.t) + site.side * rad(angle)
  const Lfull = site.len !== undefined ? site.len * f.ch : (par.L - par.s0) * (level === 3 ? mix(0.75, 1.05, rnd(key + 'l')) : mix(0.62, 0.8, rnd(key + 'l')))
  const gf = (level === 1 ? mix(0.3, 1, f.grow) : level === 2 ? mix(0.03, 1, f.grow) * (0.55 + 0.45 * f.branch) : mix(0.02, 1, f.grow) * (0.4 + 0.6 * f.branch)) * mix(1, level === 1 ? 0.8 : 0.6, f.crowd)
  // a root always buds past its parent's edge, however fat the parent (GROW 0 = dormant buds)
  const L = Math.max(level === 1 ? (hp * 1.25) / Math.max(0.35, Math.sin(rad(angle))) : 0, hp * 0.9 + Lfull * gf * (1 + 0.25 * f.chaos * sym(key + 'jl')))
  // the third level is hair: a near-thread tendril that waves
  // a lone thorn (lv 1) is a slim cone; growing branches start fleshy
  const thorn = level === 1 && site.lv === 1
  const hb = level === 3 ? Math.max(THREAD * 1.3, Math.min(hp * 0.5, THREAD * 2.6)) : Math.min(hp, par.hb * 1.15) * (site.w ?? (thorn ? mix(0.28, 0.34, rnd(key + 'w')) : level === 1 ? mix(0.45, 0.6, rnd(key + 'w')) : mix(0.34, 0.46, rnd(key + 'w'))))
  const b = site.side * (site.bend ?? mix(0.45, 1.0, rnd(key + 'b'))) * (1 + 0.4 * f.chaos * sym(key + 'jb'))
  const tip = site.tip ?? (level === 2 && rnd(key + 'tip') < 0.16 ? 'fork' : 'hook')
  const hs = rnd(key + 'hs') < 0.6 ? site.side : -site.side
  const hookA = hs * rad(60 + 60 * f.hook) * (tip === 'fork' ? 0.35 : 1)
  const tsec = level === 3 ? [b * 0.8, b * 0.6, b * 1.0] : [b * 0.55, b * 0.65, b * 0.9]
  const raw = turtle(fr.p, a0, L, turns(L, tsec, hookA), 40)
  // the field bends the limb's path; the tremor goes on after, so the field's squeeze never flattens it
  const path = f.fx ? f.fx(raw, rooted(raw, hp)) : raw
  const ln = line(wobble(path, [3.6, 2, 1.4][level - 1] * (1 + f.chaos), [mix(70, 95, rnd(key + 'wl')), mix(55, 75, rnd(key + 'wl')), mix(45, 60, rnd(key + 'wl'))][level - 1], rnd(key + 'wp') * 6.3, hp + 10, undefined, f.noise), LEVEL_N[level - 1], 10)
  const exit = exitOf(ln, par, 0.95 * ln.L), step = ln.L / (ln.p.length - 1)
  const fl = ln.s.map((sv) => fillet(sv, exit, hb, thorn ? 0.8 : level === 1 ? 1 : 0.7, 3 * step))
  // limbs taper as cones (no shoulder, so the width never cancels their bend); hairs and thorns keep a soft taper
  const hw = ln.s.map((sv, i) => {
    const x = Math.max(0, (sv - exit) / Math.max(1, ln.L - exit))
    return THREAD + (hb - THREAD) * (level === 3 || thorn ? whipTaper(x, 1.5) : saber(x)) + fl[i]
  })
  // hair: the tendril itself stays under 10 u wide (its junction membrane aside)
  if (Math.max(...hw.map((h, i) => h - fl[i])) < 5) st.hairs.push(out.length)
  out.push(sweep(ln, hw, LEVEL_G[level - 1]))
  junction(st, ln, fl, hb, par, level, 2 * THREAD)
  const me: Host = { ln, hw, L: ln.L, hb, level, s0: 0, Lb: ln.L, L1: 0 }
  const maxLv = site.lv ?? 3
  if (level < maxLv) {
    const kids: [number, 1 | -1][] = level === 1
      ? [[0.3 + 0.06 * sym(key + 'k0'), (rnd(key + 'ks') < 0.5 ? -site.side : site.side) as 1 | -1], [0.56 + 0.06 * sym(key + 'k1'), (rnd(key + 'ks') < 0.5 ? site.side : -site.side) as 1 | -1]]
      : [[0.45 + 0.1 * sym(key + 'k0'), -site.side as 1 | -1]]
    kids.forEach(([u, side], i) => branch(f, out, st, me, u * ln.L, { u, side }, level + 1, `${key}.${i}`))
  }
  if (tip === 'fork')
    for (const sd of [1, -1] as const) {
      const hq = valAt(hw, atS(ln, 0.8 * ln.L).f)
      prong(f, out, st, me, 0.8 * ln.L, 1, sd, hq + L * 0.3 * mix(0.6, 1, rnd(`${key}fl${sd}`)), mix(18, 32, rnd(`${key}f${sd}`)), [0.3, 0.5], 30 + 40 * f.hook, 0.75)
    }
}

/** Prong out of a host at arc length fs, heading along (fwd) its tangent and splaying to side sd. */
const prong = (f: F, out: Contour[], st: Stats, h: Host, fs: number, fwd: 1 | -1, sd: 1 | -1, Lp: number, spread: number, ts: number[], hookDeg: number, pw: number) => {
  const ff = atS(h.ln, fs), hq = valAt(h.hw, ff.f)
  const aa = ang(mul(ff.t, fwd)) + sd * rad(spread)
  // a prong always clears its host's edge, however short the host has grown (GROW 0 keeps its buds)
  const L = Math.max(Lp, (hq * 2.4) / Math.max(0.35, Math.sin(rad(spread))))
  const pl = line(turtle(ff.p, aa, L, turns(L, ts.map((t) => sd * t), sd * rad(hookDeg), 0.01), 48), LEVEL_N[3], 8)
  const ph = Math.max(THREAD * 1.2, hq * pw), pexit = exitOf(pl, h, 0.6 * pl.L), pstep = pl.L / (pl.p.length - 1)
  const pfl = pl.s.map((sv) => fillet(sv, pexit, ph, 0.6, 3 * pstep))
  const phw = pl.s.map((sv, i) => THREAD + (ph - THREAD) * saber(Math.max(0, sv - pexit) / Math.max(1, pl.L - pexit)) + pfl[i])
  out.push(sweep(pl, phw, LEVEL_G[3]))
  junction(st, pl, pfl, ph, h, h.level + 1, 2 * THREAD)
}

/** Whip tips: a claw (two sharply recurved talons) or a fork, splitting late in the whip. */
const whipTips = (f: F, out: Contour[], st: Stats, h: Host, P: Prim, key: string) =>
  ([0, 1] as const).forEach((e) => {
    const wp = P.ends?.[e]
    if (!wp?.tip) return
    const claw = wp.tip === 'claw', Lw = e === 0 ? h.s0 : h.L1
    const fs = e === 0 ? h.s0 * 0.45 : h.s0 + h.Lb + h.L1 * 0.55
    for (const sd of [1, -1] as const)
      prong(f, out, st, h, fs, e === 0 ? -1 : 1, sd, Lw * (claw ? 0.2 : 0.22) * mix(0.8, 1.15, rnd(`${key}t${e}${sd}`)), claw ? 30 : 22, claw ? [1.0, 1.7] : [0.6, 0.9], claw ? 120 : 50, 1)
  })

// ---- drips --------------------------------------------------------------------------------------

const dripFrom = (f: F, out: Contour[], par: Host, s: number, d: Drip, key: string) => {
  const fr = atS(par.ln, s), hp = valAt(par.hw, fr.f)
  const L = hp + d.len * f.ch * (0.3 + 0.7 * f.drip) * mix(0.2, 1, f.grow)
  const a0 = -Math.PI / 2 + (d.lean ?? 0) + 0.12 * f.chaos * sym(key + 'a')
  if (d.hair) {
    const z = 0.9 * (1 + 0.4 * f.chaos * sym(key + 'z'))
    const raw = turtle(fr.p, a0, L, turns(L, [z, -z * 1.6, z * 1.8, -z * 1.6, z], 0.5))
    const ln = line(f.fx ? f.fx(raw, rooted(raw, hp)) : raw, 25, 8)
    out.push(sweep(ln, ln.s.map((sv) => (sv < hp ? THREAD + 6 * (1 - sv / hp) : THREAD + 1.2 * (1 - sv / ln.L))), 4))
    return
  }
  const sway = 0.25 + 0.2 * rnd(key + 'b')
  const raw = turtle(fr.p, a0, L, turns(L, [sway, -sway * 1.6, sway], 0))
  const ln = line(wobble(f.fx ? f.fx(raw, rooted(raw, hp)) : raw, 2.5 * (1 + f.chaos), 70, rnd(key + 'p') * 6.3, hp, undefined, f.noise), 25, 8)
  const hs = f.W * 0.09, rb = Math.max(4, (d.bulb ?? 1) * f.W * 0.36 * (0.4 + 0.6 * f.drip) * mix(0.35, 1, f.grow))
  const yb = Math.max(0.2, 1 - (2 * rb) / ln.L)
  const Lf = hp + hs * 4
  out.push(sweep(ln, ln.s.map((sv) => {
    const x = sv / ln.L
    const stalk = hs * (1 - 0.45 * x) + (sv < Lf ? (hp * 0.8) * (1 - sv / Lf) ** 2.4 : 0)
    const y = (x - yb) / (1 - yb)
    const bulb = y > 0 ? rb * Math.sqrt(Math.max(0, 1 - (2 * y - 1) ** 2)) ** 0.8 : 0
    return Math.max(THREAD, (stalk ** 4 + bulb ** 4) ** 0.25)
  }), 3))
  // big bulbs carry an engraved tangle (counter-clockwise, so it reads as black line inside the ink)
  if ((d.bulb ?? 1) >= 1.2) {
    const bc = atS(ln, ln.L * (yb + (1 - yb) / 2)).p
    for (const th of unitNest(key + 'b', 3)) {
      const l2 = line(th.map((q) => add(bc, mul(q, rb * 0.55))), 17, 4)
      out.push(reversed(sweep(l2, l2.s.map(() => Math.max(0.1, rb * 0.028)), 4)))
    }
  }
}

// ---- nests --------------------------------------------------------------------------------------

const nestMemo = new Map<string, Pt[][]>()
/** Unit-disc tangles (param-free, cached): smooth random walks that keep turning back inside the disc. */
const unitNest = (key: string, n: number) => {
  const k = `${key}|${n}`
  const hit = nestMemo.get(k)
  if (hit) return hit
  const threads = Array.from({ length: n }, (_, j) => {
    const r = prng(`${k}|${j}`)
    const a = r() * Math.PI * 2
    let p = mul(dir(a), 0.98 + r() * 0.08)
    let h = a + Math.PI + (r() - 0.5) * 1.3
    const Lt = 4 + r() * 3.5, steps = 160, ds = Lt / steps
    const A1 = (r() < 0.5 ? -1 : 1) * (1.4 + r() * 1.2), A2 = (r() - 0.5) * 3, w1 = 0.6 + r() * 1.2, w2 = 2 + r() * 3, f1 = r() * 6.3, f2 = r() * 6.3
    const pts = [p]
    for (let i = 0; i < steps; i++) {
      const s = i * ds, rr = len(p)
      const toC = rr > 1e-6 ? mul(p, -1 / rr) : pt(0, 0)
      const k = A1 * Math.sin(w1 * s + f1) + A2 * Math.sin(w2 * s + f2) + 9 * cross(dir(h), toC) * sstep(0.8, 1.15, rr)
      h += k * ds
      p = add(p, mul(dir(h), ds))
      pts.push(p)
    }
    return pts
  })
  nestMemo.set(k, threads)
  return threads
}

/**
 * Spider web in a counter: radials from the hub run past the walls (their ends hide in the strokes), spiral
 * spans hang between neighbouring radials sagging toward the hub, and a small tangle sits at the focal point.
 */
const nestOf = (f: F, out: Contour[], hosts: Host[], ns: Nest, key: string) => {
  const host = hosts[ns.at[0]]
  const anchor = atS(host.ln, sOf(host, ns.at[1])).p
  const C = add(anchor, mul(sub(ns.c, anchor), mix(0.06, 1, f.grow)))
  const rs = mix(0.035, 1, f.grow) * mix(1, 0.8, f.crowd)
  const rx = ns.r[0] * rs * 1.45, ry = ns.r[1] * rs * 1.45, cr = Math.cos(rad(ns.rot ?? 0)), sr = Math.sin(rad(ns.rot ?? 0))
  const map = (q: Pt) => add(C, pt(q.x * rx * cr - q.y * ry * sr, q.x * rx * sr + q.y * ry * cr))
  const reveal = mix(0.15, 1, f.web), K = ns.n ?? 7, R = ns.rings ?? 3, r = prng(key)
  const phase = r() * Math.PI * 2
  const angs = Array.from({ length: K }, (_, k) => phase + ((k + 0.4 * (r() - 0.5)) / K) * Math.PI * 2)
  angs.forEach((a) => {
    const reach = 1.3 + 0.25 * r(), bend = (r() - 0.5) * 0.1
    const pts = Array.from({ length: 9 }, (_, i) => add(mul(dir(a), 0.05 + ((reach - 0.05) * i) / 8), mul(dir(a + Math.PI / 2), bend * Math.sin((Math.PI * i) / 8))))
    const ln = line(pts.map(map), 13, 2)
    out.push(sweep(ln, ln.s.map((sv) => 0.9 + 0.55 * (sv / ln.L)), 3))
  })
  for (let j = 0; j < R; j++) {
    const rho = angs.map(() => (0.28 + (0.66 * (j + 0.5)) / R) * (1 + 0.12 * (r() - 0.5)))
    const pts: Pt[] = []
    for (let k = 0; k < K; k++) {
      const a0 = angs[k], a1 = k === K - 1 ? angs[0] + Math.PI * 2 : angs[k + 1]
      const P0 = mul(dir(a0), rho[k]), P1 = mul(dir(a1), rho[(k + 1) % K]), M = mul(add(P0, P1), 0.44)
      for (let i = k === 0 ? 0 : 1; i <= 5; i++) {
        const t = i / 5
        pts.push(add(add(mul(P0, (1 - t) ** 2), mul(M, 2 * t * (1 - t))), mul(P1, t * t)))
      }
    }
    const m = Math.max(2, Math.round((pts.length - 1) * reveal) + 1)
    const ln = line(pts.slice(0, m).map(map), 6 * K + 1, 2)
    out.push(sweep(ln, ln.s.map(() => 0.8), 3))
  }
  for (const th of unitNest(key + 't', 5)) {
    const m = Math.max(2, Math.round((th.length - 1) * reveal) + 1)
    const ln = line(th.slice(0, m).map((q) => map(mul(q, 0.24))), 19, 4)
    out.push(sweep(ln, ln.s.map((sv) => 0.75 + 0.9 * (1 - sv / ln.L) ** 1.4), 3))
  }
}

/** Silk strung between two stroke points; at GROW 0 it reels back into the first stroke. */
const silkOf = (f: F, out: Contour[], hosts: Host[], [a, b, sag = 0.12]: Silk) => {
  const at = ([i, u]: [number, number]) => atS(hosts[i].ln, sOf(hosts[i], u)).p
  const A = at(a), B = add(A, mul(sub(at(b), A), mix(0.04, 1, f.grow)))
  const down = pt(0, -sag * len(sub(B, A)) * mix(0.4, 1, f.web))
  const c1 = add(add(A, mul(sub(B, A), 1 / 3)), down), c2 = add(add(A, mul(sub(B, A), 2 / 3)), down)
  const pts = Array.from({ length: 13 }, (_, i) => {
    const t = i / 12, u = 1 - t
    return add(add(mul(A, u ** 3), mul(c1, 3 * u * u * t)), add(mul(c2, 3 * u * t * t), mul(B, t ** 3)))
  })
  const ln = line(pts, 13, 2)
  out.push(sweep(ln, ln.s.map(() => 0.9), 3))
}

/** Sigil: tiny mirror-symmetric emblem built from tapered strokes and dots; grows from nothing with GROW. */
const sigilOf = (f: F, out: Contour[], { c, s: s0, k }: Sigil) => {
  const s = s0 * mix(0.04, 1, f.grow), hw0 = Math.max(0.5, 0.045 * s + 0.5)
  const P = ([x, y]: [number, number]) => add(c, pt(x * s, y * s))
  const stroke = (ps: [number, number][], w = 1) => {
    const ln = line(spline(ps.map(P), 10), 17, 2)
    out.push(sweep(ln, ln.s.map((sv) => hw0 * w * (0.3 + 0.7 * Math.sin((Math.PI * sv) / ln.L))), 4))
  }
  const dot = (x: number, y: number, r: number) => {
    const ln = line([P([x - 0.02, y]), P([x, y + 0.001]), P([x + 0.02, y])], 5, 0)
    out.push(sweep(ln, ln.s.map(() => Math.max(0.4, r * s)), 2))
  }
  if (k === 0) {
    stroke([[-1, 0], [-0.5, 0.34], [0, 0.44], [0.5, 0.34], [1, 0]])
    stroke([[1, 0], [0.5, -0.34], [0, -0.44], [-0.5, -0.34], [-1, 0]])
    dot(0, 0, 0.15)
    stroke([[0, 0.62], [0.05, 1], [0, 1.4]], 0.9)
    stroke([[0, -0.62], [-0.05, -1], [0, -1.4]], 0.9)
  } else if (k === 1) {
    stroke([[0, -1.45], [0.06, -0.5], [-0.06, 0.5], [0, 1.45]], 1.3)
    stroke([[-1, 0], [-0.4, 0.06], [0.4, -0.06], [1, 0]])
    for (const [x, y] of [[-0.55, 0.55], [0.55, 0.55], [-0.55, -0.55], [0.55, -0.55]] as const) dot(x, y, 0.09)
  } else {
    stroke([[0, -1.3], [0.05, -0.3], [0, 0.7]], 1.25)
    stroke([[0, -0.3], [0.5, -0.12], [0.78, 0.4], [0.6, 0.95]])
    stroke([[0, -0.3], [-0.5, -0.12], [-0.78, 0.4], [-0.6, 0.95]])
    dot(0, 1.05, 0.12)
    stroke([[-0.48, -0.92], [0, -0.84], [0.48, -0.92]], 0.8)
  }
}

// ---- membranes and cuts -------------------------------------------------------------------------

/** Absolute distance from p to a host's centreline (segment-exact). */
const distTo = (p: Pt, h: Host) => {
  let best = Infinity
  for (let i = 0; i < h.ln.p.length - 1; i++) {
    const a = h.ln.p[i], b = h.ln.p[i + 1], dx = b.x - a.x, dy = b.y - a.y, L2 = dx * dx + dy * dy || 1
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / L2))
    best = Math.min(best, Math.hypot(a.x + dx * t - p.x, a.y + dy * t - p.y))
  }
  return best
}

/**
 * Web: a concave membrane in the corner where two strokes meet. Both arms start from one shared junction
 * point (each host's u0 is refined to where it comes closest to the other), so the outline never bow-ties;
 * its winding is fixed by the corner's own triangle, the same in every master.
 */
const webOf = (f: F, out: Contour[], st: Stats, hosts: Host[], w: Web) => {
  const g = mix(0.3, 1, f.grow)
  const ptAt = (h: Host, u: number) => atS(h.ln, sOf(h, u)).p
  const refine = ([i, u0]: [number, number, number], other: Host) => {
    let best = u0, bd = Infinity
    for (let k = -12; k <= 12; k++) {
      // stay on the body: whips retract with GROW, so a web anchored there would collapse
      const u = Math.min(1, Math.max(0, u0 + k * 0.0125)), d = distTo(ptAt(hosts[i], u), other)
      if (d < bd) [best, bd] = [u, d]
    }
    return best
  }
  const ua = refine(w.a, hosts[w.b[0]]), ub = refine(w.b, hosts[w.a[0]])
  const J = mul(add(ptAt(hosts[w.a[0]], ua), ptAt(hosts[w.b[0]], ub)), 0.5)
  // arms reach just far enough past the stroke edges for the membrane to show in the corner (short where the
  // corner is open, longer where fleshy strokes would swallow it), and the sag relaxes (never below 0.25, so
  // the free edge stays concave) until it clears both strokes
  const arm = ([i, u0, u1]: [number, number, number], us: number, k: number) => {
    const ue = Math.min(1, Math.max(0, us + (u1 - u0) * k))
    return [ptAt(hosts[i], mix(us, ue, 0.5)), ptAt(hosts[i], ue)]
  }
  let A1 = J, A2 = J, B1 = J, B2 = J, sag = w.sag ?? 0.75
  // the free edge's control points (pulled out of the counters when the field is on)
  const ctl = (sg: number) => {
    const q = [add(A2, mul(sub(J, A2), sg)), add(B2, mul(sub(J, B2), sg))]
    return f.fx ? f.fx(q, () => 1) : q
  }
  const edgeAt = (sg: number) => { const [q1, q2] = ctl(sg); return mul(add(add(A2, B2), mul(add(q1, q2), 3)), 1 / 8) }
  const shows = (sg: number) => depthIn(edgeAt(sg), hosts[w.a[0]]) > 1.15 && depthIn(edgeAt(sg), hosts[w.b[0]]) > 1.15
  // an arm may not wrap around a curling host: the free edge must stay clear of both arms' first halves
  const hits = (p: Pt, q: Pt, a: Pt, b: Pt) => Math.sign(cross(sub(q, p), sub(a, p))) * Math.sign(cross(sub(q, p), sub(b, p))) < 0 && Math.sign(cross(sub(b, a), sub(p, a))) * Math.sign(cross(sub(b, a), sub(q, a))) < 0
  const simple = () => !hits(A2, B2, J, A1) && !hits(A2, B2, J, B1) && Math.sign(cross(sub(A1, J), sub(B1, J))) === Math.sign(cross(sub(A2, J), sub(B2, J)))
  for (const [n, k] of [0.36, 0.5, 0.7, 0.9, 1.2, 1.5, 1.8, 2.1, 2.4, 2.8, 3.2, 3.6, 4.2, 4.8].filter((k) => k >= 1.2 * g - 1e-9).entries()) {
    const prev = [A1, A2, B1, B2, sag] as const
    ;[A1, A2] = arm(w.a, ua, k)
    ;[B1, B2] = arm(w.b, ub, k)
    if (n && !simple()) {
      ;[A1, A2, B1, B2, sag] = prev
      break
    }
    sag = w.sag ?? 0.75
    while (sag > 0.12 && !shows(sag)) sag -= 0.04
    if (shows(sag)) break
  }
  const [c1, c2] = ctl(sag)
  const seg = (p0: Pt, p1: Pt, q0: Pt, q1: Pt) => ({ kind: 'C' as const, p0, c1: q0, c2: q1, p1 })
  const via = (a: Pt, m: Pt, b: Pt) => [seg(a, m, add(a, mul(sub(m, a), 0.66)), add(m, mul(sub(a, m), 0.33))), seg(m, b, add(m, mul(sub(b, m), 0.33)), add(b, mul(sub(m, b), 0.66)))]
  const c: Contour = [...via(J, A1, A2), seg(A2, B2, c1, c2), ...via(B2, B1, J)]
  // orientation from the short-arm triangle, which every master shares (the reach k may differ between them)
  const dA = sub(ptAt(hosts[w.a[0]], Math.min(1, Math.max(0, ua + (w.a[2] - w.a[1]) * 0.3))), J), dB = sub(ptAt(hosts[w.b[0]], Math.min(1, Math.max(0, ub + (w.b[2] - w.b[1]) * 0.3))), J)
  out.push(cross(dA, dB) > 0 ? reversed(c) : c)
  st.webSpecs++
  if (depthIn(edgeAt(sag), hosts[w.a[0]]) > 1 && depthIn(edgeAt(sag), hosts[w.b[0]]) > 1) st.webs++
}

/** Engraved striations: fibre-like cuts that gather on the fleshy knuckles (or run mid-stroke without nodes). */
const cutsOf = (f: F, out: Contour[], h: Host, P: Prim, key: string) => {
  const n = P.cuts ?? 0, nodes = (P.nodes ?? []).filter((u) => u > 0.12 && u < 0.88)
  for (let j = 0; j < n; j++) {
    const off = n === 1 ? 0 : mix(-0.46, 0.46, j / (n - 1))
    const node = nodes.length ? nodes[j % nodes.length] : null
    const mid = node ?? mix(0.3, 0.7, rnd(`${key}c${j}m`)), half = node !== null ? mix(0.09, 0.17, rnd(`${key}c${j}h`)) : mix(0.15, 0.32, rnd(`${key}c${j}h`))
    const ua = Math.max(0.04, mid - half), ub = Math.min(0.96, mid + half)
    // fibre-like: the cut waves gently across the stroke instead of copying its axis
    const ph = rnd(`${key}c${j}p`) * 6.3, cyc = ((ub - ua) * h.Lb) / mix(90, 120, rnd(`${key}c${j}y`))
    const poly = Array.from({ length: 49 }, (_, i) => {
      const t = i / 48, fr = atS(h.ln, sOf(h, mix(ua, ub, t)))
      const o = off * 0.74 + 0.48 * wave(ph + t * cyc * Math.PI * 2, f.noise, ph + 4 * t) * (1 - 0.5 * Math.abs(off)) / (1 + 0.4 * f.noise)
      return add(fr.p, mul(fr.n, o * valAt(h.hw, fr.f) * 0.85))
    })
    const ln = line(poly, 25)
    const hw = ln.s.map((sv, i) => {
      const x = sv / ln.L, fr = atS(h.ln, sOf(h, mix(ua, ub, x)))
      return 0.12 + (0.3 + 2.2 * f.engrave) * Math.min(1, valAt(h.hw, fr.f) / 34) * Math.sin(Math.PI * x) ** 0.7 * (i === 0 || i === 24 ? 0 : 1)
    })
    out.push(reversed(sweep(ln, hw, 4)))
  }
}

// ---- assembly -----------------------------------------------------------------------------------

export type Parts = Record<'prims' | 'growth' | 'webs' | 'nests' | 'sigils' | 'cuts', [number, number]>
export const grow = (f: F, name: string, spec: Spec, stats: Stats = newStats()): { contours: Contour[]; stats: Stats; parts: Parts; moorings: WebProbe[] } => {
  const key = `${name}|${f.v.seed}`
  if (f.field > 0 && spec.counters?.length) f = { ...f, fx: counterField(f, spec.counters) }
  const out: Contour[] = []
  const hosts = spec.prims.map((P, i) => buildPrim(f, P, `${key}|p${i}`))
  hosts.forEach((h, i) => {
    out.push(h.contour)
    stats.maxW = Math.max(stats.maxW, 2 * Math.max(...h.hw))
    stats.minW = Math.min(stats.minW, 2 * Math.min(...h.hw))
  })
  const mark: number[] = [out.length]
  hosts.forEach((h, i) => {
    const P = spec.prims[i]
    ;(P.sites ?? []).forEach((s, j) => branch(f, out, stats, h, sOf(h, s.u), s, 1, `${key}|p${i}|s${j}`))
    ;(P.drips ?? []).forEach((d, j) => dripFrom(f, out, h, sOf(h, d.u), d, `${key}|p${i}|d${j}`))
    whipTips(f, out, stats, h, P, `${key}|p${i}`)
  })
  mark.push(out.length)
  ;(spec.webs ?? []).forEach((w) => webOf(f, out, stats, hosts, w))
  mark.push(out.length)
  const moorings = f.grownWebs ? grownWebs(f, out, hosts, spec, key, name.split('_').length) : []
  if (!f.grownWebs) (spec.nests ?? []).forEach((ns, j) => nestOf(f, out, hosts, ns, `${key}|n${j}`))
  ;(spec.silk ?? []).forEach((sk) => silkOf(f, out, hosts, sk))
  mark.push(out.length)
  ;(spec.sigils ?? []).forEach((sg) => sigilOf(f, out, sg))
  mark.push(out.length)
  hosts.forEach((h, i) => cutsOf(f, out, h, spec.prims[i], `${key}|p${i}`))
  const parts: Parts = { prims: [0, mark[0]], growth: [mark[0], mark[1]], webs: [mark[1], mark[2]], nests: [mark[2], mark[3]], sigils: [mark[3], mark[4]], cuts: [mark[4], out.length] }
  return { contours: out, stats, parts, moorings }
}

/** Sidebearing around the skeleton body; whips and branches overhang the neighbours on purpose. */
export const sb = (f: F) => Math.round((f.W * 0.45 + 46) * f.c.p.spacing)

export const draw = (f: F, name: string, spec: Spec, post: (cs: Contour[]) => Contour[] = (cs) => cs): Drawn => {
  const contours = post(grow(f, name, spec).contours)
  const bx = bounds(contours)!
  const [x0, x1] = spec.body
  return {
    strokes: [], contours, left: spec.left ?? 'stem', right: spec.right ?? 'stem',
    lsb: Math.round(sb(f) - (x0 - bx.xMin)),
    rsb: Math.round(sb(f) - (bx.xMax - x1)),
    anchorX: spec.anchorX ?? (x0 + x1) / 2,
  }
}

export { pt, add, sub, mul, norm, mix }
