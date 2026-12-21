/**
 * Skeleton + knobs → spines in world units (x-height 1000, y-down). All randomness is drawn up front per letter; the
 * knobs only scale lengths and radii, so a small knob change is a small change of shape. Joined ends are pinned to the
 * centre of the stroke they meet, and each exit is bridged into the next letter when it is within reach.
 */
import { type Pt, TAU, angleOf, arcLengths, clamp, lerp, spline } from '../geom'
import { type Rng, stream } from '../rng'
import type { LetterOverride } from '../schema'
import type { Spine } from './field'
import { SKELETONS, type StrokeDef } from './skeletons'
import type { LiquidStyle } from './style'

/** Body half-width in units (the reference's body strokes run ≈ 0.05 of the band height). */
export const BODY = 28
/** Hairline half-width: tips thin to it, then to a point. */
export const HAIR = 3
const STEP = 16
/** amplitude (units) of the smooth warp that keeps copies of a letter from matching */
const WARP = 26
/** how far a joined end looks for its target, and an exit for the next letter (units) */
const JOIN_REACH = 260, BRIDGE_REACH = 480

export type LiquidLetter = {
  index: number
  char: string
  variant: number
  spines: Spine[]
  /** advance after Extensión */
  adv: number
  /** height scale from Ritmo */
  sy: number
  /** x of the letter origin in the word */
  x: number
}

/** Monotone cubic interpolation (Fritsch–Carlson): radius keys never overshoot below a neck. */
const pchip = (xs: number[], ys: number[]) => {
  const n = xs.length
  if (n === 1) return () => ys[0]
  const h = Array.from({ length: n - 1 }, (_, i) => Math.max(1e-9, xs[i + 1] - xs[i]))
  const m = h.map((hi, i) => (ys[i + 1] - ys[i]) / hi)
  const d = ys.map((_, i) => {
    if (i === 0) return m[0]
    if (i === n - 1) return m[n - 2]
    if (m[i - 1] * m[i] <= 0) return 0
    const w1 = 2 * h[i] + h[i - 1], w2 = h[i] + 2 * h[i - 1]
    return (w1 + w2) / (w1 / m[i - 1] + w2 / m[i])
  })
  return (x: number) => {
    let i = 0
    while (i < n - 2 && x > xs[i + 1]) i++
    const t = clamp((x - xs[i]) / h[i], 0, 1), t2 = t * t, t3 = t2 * t
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h[i] * d[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h[i] * d[i + 1]
  }
}

/** Half-width no belly or drop exceeds (soft limit). */
const FAT = 150
/** Key → half-width: keys above 1 swell into bellies and keys below 1 pinch to hairlines as Tensión rises. */
const radius = (key: number, tension: number) => (key < 1 ? BODY * key ** lerp(0.6, 2, tension) : FAT * Math.tanh((BODY * (1 + (key - 1) * lerp(0.7, 3.8, tension))) / FAT) * (BODY / (FAT * Math.tanh(BODY / FAT))) ** Math.max(0, 2 - key))

/** Long pointed tip continuing a stroke: curls (+ = upward flick), tapers to a hairline, then to a point. */
const tail = (from: Pt, heading: number, r0: number, length: number, curl: number, sharp: number): { pts: Pt[]; r: number[] } => {
  const up = -Math.sign(Math.cos(heading) || 1)
  const n = Math.max(3, Math.ceil(length / STEP))
  const pts: Pt[] = [], r: number[] = []
  let p = from
  const hr = Math.min(r0, HAIR)
  for (let i = 1; i <= n; i++) {
    const a = heading + up * curl * ((i - 0.5) / n) ** 1.5, u = i / n
    p = { x: p.x + (Math.cos(a) * length) / n, y: p.y + (Math.sin(a) * length) / n }
    pts.push(p)
    r.push((r0 - hr) * (1 - u) ** sharp + hr * (1 - u) ** 0.25)
  }
  return { pts, r }
}

/** Teardrop weight near a drop end: 1 at the bulb, easing to 0 where the neck begins (t = distance from the end in R). */
const DROP_LEN = 2.9
const tear = (t: number) => (t >= DROP_LEN ? 0 : t <= 0 ? 1 : 0.5 + 0.5 * Math.cos((Math.PI * t) / DROP_LEN))

const smooth = (t: number) => { const u = clamp(t, 0, 1); return u * u * (3 - 2 * u) }

/** Where a joined end lands: point, half-width and direction of the stroke it meets. */
type Pin = { p: Pt; r: number; t?: number }
export type Frame = { x: number; ext: number; sy: number; lean: number; warp: (p: Pt) => Pt }

/** Low-frequency displacement of the letter frame (three seeded plane waves per axis): curves bend, never kink. */
const warpField = (rnd: Rng) => {
  const waves = [0, 1].map(() => Array.from({ length: 3 }, () => ({ kx: rnd.range(-1, 1) * 0.006, ky: rnd.range(-1, 1) * 0.006, ph: rnd() * TAU, a: rnd.range(0.4, 1) })))
  const at = (ws: { kx: number; ky: number; ph: number; a: number }[], p: Pt) => (ws.reduce((s, w) => s + w.a * Math.sin(w.kx * p.x + w.ky * p.y + w.ph), 0) / 3) * WARP
  return (p: Pt) => ({ x: at(waves[0], p), y: at(waves[1], p) })
}

/** Dense spline through control points, with the sample index of each of them. */
const dense = (cps: Pt[]) => {
  const pts = spline(cps, STEP), idx = [0]
  for (let i = 0; i < cps.length - 1; i++) idx.push(idx[i] + Math.max(1, Math.ceil(Math.hypot(cps[i + 1].x - cps[i].x, cps[i + 1].y - cps[i].y) / STEP)))
  return { pts, idx }
}

/** Cap how fast a radius may grow along the stroke: past slope 1 the discs swallow each other and the edge scallops. */
const tame = (pts: Pt[], r: number[]) => {
  const out = [...r]
  const step = (i: number, j: number) => (out[i] = Math.min(out[i], out[j] + 0.8 * Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y)))
  for (let i = 1; i < out.length; i++) step(i, i - 1)
  for (let i = out.length - 2; i >= 0; i--) step(i, i + 1)
  return out
}

type StrokeOpts = { a?: Pin; b?: Pin; tails?: [number, number] }
/** Expand one skeleton stroke into a spine. Pinned ends move to their pin and stay thinner than what they meet. */
export const strokeSpine = (def: StrokeDef, f: Frame, st: LiquidStyle, { a, b, tails = [1, 1] }: StrokeOpts = {}): Spine => {
  const cut = !!def.cut
  const place = ([x, y]: [number, number]): Pt => {
    const j = f.warp({ x, y })
    const yy = (y + j.y) * f.sy
    return { x: f.x + (x + j.x) * f.ext - yy * f.lean, y: yy }
  }
  const cps = def.keys.map(([x, y]) => place([x, y]))
  const rs = def.keys.map(([, , r]) => (cut ? radius(r * lerp(0.6, 1.25, st.tension), 0.5) : radius(r, st.tension)))
  const n = cps.length
  if (def.closed) {
    const ring = dense([cps[n - 2], cps[n - 1], ...cps, cps[0], cps[1]])
    const i0 = ring.idx[2], i1 = ring.idx[n + 2]
    const pts = ring.pts.slice(i0, i1 + 1), L = arcLengths(pts)
    const r = pchip([...cps.map((_, i) => L[ring.idx[i + 2] - i0]), L[L.length - 1]], [...rs, rs[0]])
    return { pts, r: L.map((s) => Math.max(HAIR, r(s))), cut, body: [0, pts.length - 1] }
  }
  if (a) (cps[0] = a.p), (rs[0] = Math.min(rs[0], a.r * 0.75))
  if (b) (cps[n - 1] = b.p), (rs[n - 1] = Math.min(rs[n - 1], b.r * 0.75))
  let { pts, idx } = dense(cps)
  const L = arcLengths(pts), total = L[L.length - 1]
  const base = pchip(idx.map((i) => L[i]), rs)
  let r = L.map((s) => Math.max(cut ? 0 : HAIR, base(s)))
  // drops: the end key is the bulb; a neck pinches just behind it, deeper with Tensión
  const drop = (end: 'a' | 'b') => {
    const R = end === 'a' ? rs[0] : rs[n - 1]
    r = r.map((v, i) => {
      const t = (end === 'a' ? L[i] : total - L[i]) / R
      const neck = v * (1 - lerp(0.2, 0.55, st.tension) * Math.exp(-(((t - DROP_LEN) / 1.4) ** 2)))
      return neck + (R - neck) * tear(t) ** 0.8
    })
  }
  if (def.a === 'drop') drop('a')
  if (def.b === 'drop') drop('b')
  const sharp = lerp(0.8, 1.7, st.tips), len = lerp(0.35, 1.6, st.tips) * 1000 * (def.spur ? lerp(0.5, 1.2, st.tips) : 1)
  // webs: a joined end flares into a concave triangle just outside the stroke it meets
  const across = (pin: Pin, i: number, j: number) => (pin.t === undefined ? 1 : Math.sin(angleOf({ x: pts[j].x - pts[i].x, y: pts[j].y - pts[i].y }) - pin.t) ** 2)
  const wa = a ? across(a, 0, Math.min(4, pts.length - 1)) : 0, wb = b ? across(b, pts.length - 1, Math.max(0, pts.length - 5)) : 0
  const flare = (d: number, R: number) => {
    const W = Math.min(BODY * 2.4, R) * lerp(0.25, 1.1, st.tension), up = R * 1.1, down = 260 * lerp(0.6, 1.2, st.tension)
    return W * (d < up ? smooth(d / up) : Math.max(0, 1 - (d - up) / down) ** 2.4)
  }
  if (!cut && (a || b)) r = r.map((v, i) => v + (a ? wa * flare(L[i], a.r) : 0) + (b ? wb * flare(total - L[i], b.r) : 0))
  let i0 = 0, i1 = pts.length - 1
  if (def.a === 'tail' && !a) {
    const t = tail(pts[0], angleOf({ x: pts[0].x - pts[1].x, y: pts[0].y - pts[1].y }), r[0], (def.la ?? 0.2) * len * tails[0], def.ca ?? 0.8, sharp)
    pts = [...t.pts.reverse(), ...pts]
    r = [...t.r.reverse(), ...r]
    i0 += t.pts.length
    i1 += t.pts.length
  }
  if (def.b === 'tail' && !b) {
    const m = pts.length
    const t = tail(pts[m - 1], angleOf({ x: pts[m - 1].x - pts[m - 2].x, y: pts[m - 1].y - pts[m - 2].y }), r[m - 1], (def.lb ?? 0.2) * len * tails[1], def.cb ?? 0.8, sharp)
    pts = [...pts, ...t.pts]
    r = [...r, ...t.r]
  }
  return { pts, r: cut ? r : tame(pts, r), cut, ...(def.spur || cut ? {} : { body: [i0, i1] as [number, number] }) }
}

const ROWS = 14
/**
 * Ink extent of a letter at ROWS heights of the x-height zone, from stroke bodies only (tails, spurs and dots may cross
 * neighbours). Points off a height still count, set back 2 units per unit of distance: defined everywhere and
 * continuous, so a knob never makes the spacing jump.
 */
const profile = (spines: Spine[], side: 1 | -1) =>
  Array.from({ length: ROWS }, (_, j) => {
    const y = -(1000 * (j + 0.5)) / ROWS
    let best = -Infinity
    for (const s of spines) if (s.body) for (let i = s.body[0]; i <= s.body[1]; i++) best = Math.max(best, side * s.pts[i].x + s.r[i] - 2 * Math.max(0, Math.abs(s.pts[i].y - y) - s.r[i]))
    return side * best
  })
/** Horizontal gap between two letters where they come closest (mean of the three tightest heights). */
const gapBetween = (a: Spine[], b: Spine[]) => {
  const ra = profile(a, 1), lb = profile(b, -1)
  return lb.map((x, j) => x - ra[j]).sort((x, y) => x - y).slice(0, 3).reduce((s, g) => s + g / 3, 0)
}

type Near = Pin & { d: number }
/** Nearest centreline point of some strokes; on the stroke itself only beyond `skip` units of arc from that end. */
const nearest = (p: Pt, spines: Spine[], self = -1, end: 'a' | 'b' = 'a', skip = 380): Near => {
  let best: Near = { p, r: 0, d: Infinity }
  spines.forEach((s, m) => {
    if (s.cut) return
    const L = m === self ? arcLengths(s.pts) : null
    s.pts.forEach((q, i) => {
      if (L && (end === 'a' ? L[i] : L[L.length - 1] - L[i]) < skip) return
      const d = Math.hypot(q.x - p.x, q.y - p.y)
      if (d < best.d) best = { p: q, r: s.r[i], d, t: angleOf({ x: s.pts[Math.min(i + 1, s.pts.length - 1)].x - s.pts[Math.max(0, i - 1)].x, y: s.pts[Math.min(i + 1, s.pts.length - 1)].y - s.pts[Math.max(0, i - 1)].y }) }
    })
  })
  return best
}

/** Entry swash of the first letter: from its lowest left stroke, a hairline sweeping left along the baseline and flicking up. */
const entrySwash = (spines: Spine[], st: LiquidStyle, h: number): Spine | null => {
  let best: Pin | undefined
  for (const s of spines)
    if (!s.cut)
      s.pts.forEach((p, i) => {
        if (p.y < -260 * h || p.y > 60 || s.r[i] < BODY * 0.5) return
        if (!best || p.x < best.p.x) best = { p, r: s.r[i] }
      })
  if (!best || st.entries <= 0) return null
  const r0 = Math.min(best.r, BODY * 1.1)
  const t = tail(best.p, Math.PI - 0.22, r0, st.entries * 950, 1.15, lerp(1, 1.8, st.tips))
  return { pts: [best.p, ...t.pts], r: [r0, ...t.r] }
}

/** Skeleton variant for the n-th occurrence of a character (an override wins), so repeated letters differ. */
const variantOf = (char: string, occurrence: number, seedPick: number, ov: LetterOverride | null) => {
  const n = SKELETONS[char].length
  return ov?.variant !== undefined ? ov.variant % n : (seedPick + occurrence) % n
}

export type LiquidWord = { letters: LiquidLetter[]; missing: string[] }

/** Lay the word out as a band: each letter's skeleton placed after the previous one, slid back by Solape. */
export const layoutWord = (chars: { char: string; index: number }[], seed: number, st: LiquidStyle, overrides: (LetterOverride | null)[] = []): LiquidWord => {
  const seen = new Map<string, number>()
  const missing: string[] = []
  const plans: (LiquidLetter & { defs: StrokeDef[]; frame: Frame; pins: StrokeOpts[]; dy: number; gapBefore: boolean })[] = []
  let x = 0, gap = false
  // Solape: target gap between stroke bodies where two letters come closest (negative = they overlap)
  const target = lerp(150, -520, st.overlap) * st.extend
  for (const { char, index } of chars) {
    const ch = char.toLowerCase()
    if (!SKELETONS[ch]) {
      if (/\s/u.test(char)) (x += 520 * st.extend), (gap = true)
      else missing.push(char)
      continue
    }
    const ov = overrides[index] ?? null
    const rnd = stream(ov?.seed ?? seed, 'liquid', index, ch)
    // one draw per character, so the n-th copy steps to the next variant; a rerolled letter draws its own
    const pick = stream(ov?.seed ?? seed, 'liquid-variant', ch).int(0, 5), height = rnd.range(-1, 0.75), wide = rnd.tri(), warp = warpField(rnd)
    const occ = seen.get(ch) ?? 0
    seen.set(ch, occ + 1)
    const variant = variantOf(ch, occ, pick, ov)
    const skel = SKELETONS[ch][variant]
    const sc = ov?.scale ?? 1
    const sy = (1 + st.rhythm * 0.3 * height) * sc
    const ext = st.extend * (1 + st.rhythm * 0.1 * wide) * sc
    const frame: Frame = { x, ext, sy, lean: st.lean, warp }
    const dy = (ov?.dy ?? 0) * 1000
    // joins: a first pass finds what each joined end meets, a second one runs the stroke into it
    const raw = skel.strokes.map((def) => strokeSpine(def, frame, st))
    const pins = skel.strokes.map((def, k): StrokeOpts => {
      const pin = (end: 'a' | 'b') => {
        if (def[end] !== 'join' || def.cut) return undefined
        const s = raw[k]
        const hit = nearest(end === 'a' ? s.pts[0] : s.pts[s.pts.length - 1], raw, k, end)
        return hit.d < JOIN_REACH ? hit : undefined
      }
      return { a: pin('a'), b: pin('b') }
    })
    const spines = skel.strokes.map((def, k) => pins[k].a || pins[k].b ? strokeSpine(def, frame, st, pins[k]) : raw[k])
    const prev = plans[plans.length - 1]
    const g = prev && !gap ? gapBetween(prev.spines, spines) : null
    if (g !== null) {
      // two blades side by side (il, ll, it) keep their stems and flames apart
      const dx = (skel.blade && SKELETONS[prev.char][prev.variant].blade && target < 0 ? target * 0.3 : target) - g
      slide({ frame, spines, pins }, dx)
    }
    plans.push({ index, char: ch, variant, spines, adv: skel.adv * ext, sy, x: frame.x, defs: skel.strokes, frame, pins, dy, gapBefore: gap })
    gap = false
    x = frame.x + skel.adv * ext
  }
  // a letter's own offset comes after the spacing, so its neighbours stay put
  for (const l of plans) {
    const dx = (overrides[l.index]?.dx ?? 0) * 1000
    if (dx) (l.x += dx), slide(l, dx)
    l.spines = l.spines.map((s) => shift(s, l.dy))
  }
  // exits: a letter's outgoing tail becomes a pinched bridge into the next letter; the last one keeps a longer tail
  plans.forEach((l, i) => {
    const next = plans[i + 1]
    const k = l.defs.reduce((best, def, j) => (def.b === 'tail' && !def.spur && !def.cut && (best < 0 || lastKey(def)[0] > lastKey(l.defs[best])[0]) ? j : best), -1)
    if (k < 0) return
    if (next && !next.gapBefore) {
      const e = endOf(l, k), p = { x: e.x, y: e.y + l.dy }
      const hit = nearest(p, next.spines)
      if (hit.d < BRIDGE_REACH && hit.p.x > p.x - 120) l.spines[k] = shift(strokeSpine({ ...l.defs[k], b: 'join' }, l.frame, st, { a: l.pins[k].a, b: { ...hit, p: { x: hit.p.x, y: hit.p.y - l.dy } } }), l.dy)
    } else if (!next) l.spines[k] = shift(strokeSpine(l.defs[k], l.frame, st, { a: l.pins[k].a, tails: [1, 1 + st.entries * 1.1] }), l.dy)
  })
  const first = plans[0]
  const swash = first && entrySwash(first.spines, st, first.sy)
  if (swash) first.spines.push(swash)
  return { letters: plans.map(({ index, char, variant, spines, adv, sy, x }) => ({ index, char, variant, spines, adv, sy, x })), missing }
}

const slide = (l: { frame: Frame; spines: Spine[]; pins: StrokeOpts[] }, dx: number) => {
  l.frame.x += dx
  for (const s of l.spines) s.pts = s.pts.map((p) => ({ x: p.x + dx, y: p.y }))
  for (const p of l.pins) for (const e of [p.a, p.b]) if (e) e.p = { x: e.p.x + dx, y: e.p.y }
}
const shift = (s: Spine, dy: number): Spine => (dy ? { ...s, pts: s.pts.map((p) => ({ x: p.x, y: p.y + dy })) } : s)

const lastKey = (def: StrokeDef) => def.keys[def.keys.length - 1]

/** End point of a stroke's body before its outgoing tail (letter frame, before the tail is added). */
const endOf = (l: { defs: StrokeDef[]; frame: Frame }, k: number): Pt => {
  const [x, y] = lastKey(l.defs[k])
  const j = l.frame.warp({ x, y }), yy = (y + j.y) * l.frame.sy
  return { x: l.frame.x + (x + j.x) * l.frame.ext - yy * l.frame.lean, y: yy }
}
