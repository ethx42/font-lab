import { type Contour, type Pt, type Seg, pt, add, sub, mul, norm, len, dot, cross, leftNormal } from '../../geometry'

/**
 * Organic brush: a C2 centreline (natural cubic spline or integrated curvature) sampled at a fixed count,
 * swept by a width profile and refitted to a fixed number of cubics per side. Counts never depend on params,
 * so every master shares one topology; only positions move.
 */

// ---- deterministic randomness -------------------------------------------------------------------

const hash = (s: string) => {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  h = Math.imul(h ^ (h >>> 15), 2246822507)
  h = Math.imul(h ^ (h >>> 13), 3266489909)
  return (h ^ (h >>> 16)) >>> 0
}
/** Stable uniform in [0, 1) for a key. */
export const rnd = (key: string) => hash(key) / 4294967296
/** Stable uniform in [-1, 1). */
export const sym = (key: string) => rnd(key) * 2 - 1
export const prng = (key: string) => {
  let a = hash(key)
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const sstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
export const dir = (a: number): Pt => ({ x: Math.cos(a), y: Math.sin(a) })
export const ang = (v: Pt) => Math.atan2(v.y, v.x)

// ---- centrelines --------------------------------------------------------------------------------

/** Natural cubic spline (C2, so G2) through the points, chord-length parameterised, densely sampled. */
export const spline = (ps: Pt[], dense = 14): Pt[] => {
  const n = ps.length
  if (n < 3) return Array.from({ length: dense + 1 }, (_, i) => add(ps[0], mul(sub(ps[n - 1], ps[0]), i / dense)))
  const h = ps.slice(1).map((p, i) => Math.max(1e-3, len(sub(p, ps[i]))))
  const solve = (v: number[]) => {
    // second derivatives M with M0 = Mn-1 = 0 (Thomas algorithm)
    const a = new Array(n).fill(0), b = new Array(n).fill(1), c = new Array(n).fill(0), d = new Array(n).fill(0)
    for (let i = 1; i < n - 1; i++) {
      a[i] = h[i - 1]
      b[i] = 2 * (h[i - 1] + h[i])
      c[i] = h[i]
      d[i] = 6 * ((v[i + 1] - v[i]) / h[i] - (v[i] - v[i - 1]) / h[i - 1])
    }
    for (let i = 1; i < n; i++) {
      const m = a[i] / b[i - 1]
      b[i] -= m * c[i - 1]
      d[i] -= m * d[i - 1]
    }
    const M = new Array(n).fill(0)
    M[n - 1] = d[n - 1] / b[n - 1]
    for (let i = n - 2; i >= 0; i--) M[i] = (d[i] - c[i] * M[i + 1]) / b[i]
    return M
  }
  const xs = ps.map((p) => p.x), ys = ps.map((p) => p.y), Mx = solve(xs), My = solve(ys)
  const out: Pt[] = [ps[0]]
  for (let i = 0; i < n - 1; i++)
    for (let j = 1; j <= dense; j++) {
      const t = (j / dense) * h[i], A = (h[i] - t) / h[i], B = t / h[i]
      const f = (v: number[], M: number[]) => A * v[i] + B * v[i + 1] + ((A ** 3 - A) * M[i] + (B ** 3 - B) * M[i + 1]) * (h[i] ** 2) / 6
      out.push(pt(f(xs, Mx), f(ys, My)))
    }
  return out
}

/** Turtle centreline: start, heading, length, curvature κ(x) over x ∈ [0, 1] (radians per unit length). */
export const turtle = (p0: Pt, a0: number, L: number, k: (x: number) => number, steps = 48): Pt[] => {
  const out = [p0], ds = L / steps
  let a = a0, p = p0
  for (let i = 0; i < steps; i++) {
    const am = a + k((i + 0.5) / steps) * ds * 0.5
    p = add(p, mul(dir(am), ds))
    a += k((i + 0.5) / steps) * ds
    out.push(p)
  }
  return out
}

/** Curvature from a list of section turns (radians), blended so κ stays continuous; `hook` curls the last 20 %, setting in fast (a recurve is an inflection, and a slow one would leave a straight run). */
export const turns = (L: number, ts: number[], hook = 0, ramp = 0.08) => {
  const n = ts.length
  return (x: number) => {
    const f = x * n - 0.5
    const i = Math.max(0, Math.min(n - 1, Math.floor(f))), j = Math.min(n - 1, i + 1)
    const u = sstep(0, 1, f - Math.floor(f))
    const base = (f < 0 ? ts[0] : f > n - 1 ? ts[n - 1] : mix(ts[i], ts[j], u)) * n
    const hk = hook * sstep(0.8, 0.82, x) / 0.19
    return ((base + hk) * sstep(0, ramp, x)) / Math.max(1, L)
  }
}

/** 1D gradient (Perlin) noise: integer-hashed lattice gradients, quintic fade; deterministic in every JS engine. */
const grad1 = (i: number, seed: number) => {
  let h = Math.imul(i ^ seed, 0x27d4eb2d)
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b)
  return (((h ^ (h >>> 13)) >>> 0) / 4294967296) * 2 - 1
}
const noise1 = (x: number, seed: number) => {
  const i = Math.floor(x), t = x - i
  return mix(grad1(i, seed) * t, grad1(i + 1, seed) * (t - 1), t * t * t * (t * (t * 6 - 15) + 10))
}
/** Three octaves (frequency ×2, amplitude ×½), scaled so its RMS matches a unit sine's. */
const NOISE_RMS = 4.5
export const fbm = (x: number, seed = 7) => (noise1(x, seed) + 0.5 * noise1(2 * x, seed + 1013) + 0.25 * noise1(4 * x, seed + 2026)) * NOISE_RMS
/**
 * The tremor wave at phase th. k = 0: a pure sine. k > 0: the sine's phase and amplitude are driven by
 * coherent noise (three octaves, sampled on the same arc-length phase), so the wavelength and the swing
 * wander and nothing repeats, yet the stroke never stops oscillating (pure noise leaves long flat stretches
 * that read as straight runs). The swing only grows (×1 to ×1.4) and the phase drifts within ±0.5 rad, so
 * the curvature never drops below the sine's by much. `v` is where the noise is read: callers pass a position
 * normalised along the stroke, so every master reads the same noise at the same point (the variable font's
 * linear blend of two masters then keeps the tremor instead of averaging two different ones flat).
 */
export const wave = (th: number, k = 0, v = th / (2 * Math.PI)) => {
  if (!k) return Math.sin(th)
  return Math.sin(th + k * 0.5 * Math.tanh(0.8 * fbm(0.4 * v, 11))) * (1 + k * 0.2 * (1 + Math.tanh(0.8 * fbm(0.9 * v, 29))))
}

/** Living tremor: a small lateral wave along a dense polyline (fading in and out over `fade` units), so no run stays straight. */
export const wobble = (poly: Pt[], amp: number, lambda: number, phase: number, fade = 40, env?: (s: number, L: number) => number, noise = 0): Pt[] => {
  const m = poly.length
  if (m < 3 || amp <= 0) return poly
  const cum = [0]
  for (let i = 1; i < m; i++) cum.push(cum[i - 1] + len(sub(poly[i], poly[i - 1])))
  const L = cum[m - 1]
  return poly.map((p, i) => {
    const t = norm(sub(poly[Math.min(m - 1, i + 1)], poly[Math.max(0, i - 1)]))
    const a = amp * (env ? env(cum[i], L) : sstep(0, fade, cum[i]) * sstep(0, fade, L - cum[i])) * wave((cum[i] / lambda) * Math.PI * 2 + phase, noise, phase + (6 * cum[i]) / L)
    return add(p, mul(leftNormal(t), a))
  })
}

export type Line = { p: Pt[]; t: Pt[]; n: Pt[]; k: number[]; s: number[]; L: number }

/**
 * Resample a dense polyline to exactly n points. Spacing is even in a measure that adds `bend` units of
 * length per radian of turning, so hooks and curls get more samples (n itself never changes).
 */
/**
 * Resample a polyline to n points spaced by arc length (plus bend weight). Optional anchors [polyIndex, sampleIndex]
 * pin vertices to fixed samples, so every master samples whip and body alike and their blends stay aligned.
 */
export const line = (poly: Pt[], n: number, bend = 0, anchors: [number, number][] = []): Line => {
  const m = poly.length
  const seg = poly.slice(1).map((q, i) => len(sub(q, poly[i])))
  const turn = poly.map((_, i) => (i === 0 || i === m - 1 ? 0 : Math.abs(Math.atan2(cross(sub(poly[i], poly[i - 1]), sub(poly[i + 1], poly[i])), dot(sub(poly[i], poly[i - 1]), sub(poly[i + 1], poly[i]))))))
  const cum = [0]
  for (let i = 0; i < m - 1; i++) cum.push(cum[i] + seg[i] + bend * (turn[i] + turn[i + 1]) * 0.5)
  const M = Math.max(1e-6, cum[m - 1])
  const pins: [number, number][] = [[0, 0], ...anchors.map(([pi, si]): [number, number] => [si, cum[pi]]), [n - 1, M]]
  const p: Pt[] = []
  let j = 0
  for (let i = 0, q = 0; i < n; i++) {
    while (q < pins.length - 2 && pins[q + 1][0] <= i) q++
    const [i0, s0] = pins[q], [i1, s1] = pins[q + 1]
    const s = i1 > i0 ? s0 + ((i - i0) / (i1 - i0)) * (s1 - s0) : s0
    while (j < m - 2 && cum[j + 1] < s) j++
    const d = cum[j + 1] - cum[j], f = d > 1e-9 ? (s - cum[j]) / d : 0
    p.push(add(poly[j], mul(sub(poly[j + 1], poly[j]), Math.min(1, Math.max(0, f)))))
  }
  const s = [0]
  for (let i = 1; i < n; i++) s.push(s[i - 1] + len(sub(p[i], p[i - 1])))
  const t = p.map((_, i) => norm(sub(p[Math.min(n - 1, i + 1)], p[Math.max(0, i - 1)])))
  const k0 = p.map((_, i) => (i === 0 || i === n - 1 ? 0 : cross(t[i - 1], t[i + 1]) / Math.max(1e-6, s[i + 1] - s[i - 1])))
  const k = k0.map((v, i) => (i === 0 || i === n - 1 ? v : (k0[i - 1] + 2 * v + k0[i + 1]) / 4))
  k[0] = k[1]
  k[n - 1] = k[n - 2]
  return { p, t, n: t.map(leftNormal), k, s, L: s[n - 1] }
}

/** Fractional sample index at arc length s. */
export const idxAt = (ln: Line, s: number) => {
  const S = ln.s, n = S.length, x = Math.min(ln.L, Math.max(0, s))
  let lo = 0, hi = n - 1
  while (hi - lo > 1) {
    const md = (lo + hi) >> 1
    if (S[md] <= x) lo = md
    else hi = md
  }
  const d = S[hi] - S[lo]
  return lo + (d > 1e-9 ? (x - S[lo]) / d : 0)
}
/** Point, tangent and normal at arc length s. */
export const atS = (ln: Line, s: number) => {
  const f = idxAt(ln, s), n = ln.p.length, i = Math.min(n - 2, Math.floor(f)), r = f - i
  const p = add(ln.p[i], mul(sub(ln.p[i + 1], ln.p[i]), r))
  const t = norm(add(mul(ln.t[i], 1 - r), mul(ln.t[i + 1], r)))
  return { p, t, n: leftNormal(t), f }
}
export const valAt = (vs: number[], f: number) => {
  const n = vs.length, i = Math.min(n - 2, Math.max(0, Math.floor(f)))
  return mix(vs[i], vs[i + 1], Math.min(1, Math.max(0, f - i)))
}

// ---- fitting ------------------------------------------------------------------------------------

/** One cubic from S[a] to S[b] with fixed end tangents, handle lengths by least squares (Schneider's step). */
const fitSeg = (S: Pt[], a: number, b: number, t1: Pt, t2: Pt): Seg => {
  const P0 = S[a], P3 = S[b], chord = len(sub(P3, P0))
  let a1 = chord / 3, a2 = chord / 3
  if (b - a > 1 && chord > 1e-6) {
    const u = [0]
    for (let i = a + 1; i <= b; i++) u.push(u[u.length - 1] + len(sub(S[i], S[i - 1])))
    const tot = u[u.length - 1] || 1
    let c00 = 0, c01 = 0, c11 = 0, x0 = 0, x1 = 0
    for (let i = 1; i < u.length - 1; i++) {
      const t = u[i] / tot, m = 1 - t
      const b0 = m * m * m, b1 = 3 * t * m * m, b2 = 3 * t * t * m, b3 = t * t * t
      const A1 = mul(t1, b1), A2 = mul(t2, b2)
      const tmp = sub(S[a + i], add(mul(P0, b0 + b1), mul(P3, b2 + b3)))
      c00 += dot(A1, A1); c01 += dot(A1, A2); c11 += dot(A2, A2)
      x0 += dot(tmp, A1); x1 += dot(tmp, A2)
    }
    const det = c00 * c11 - c01 * c01
    if (Math.abs(det) > 1e-9) {
      const s1 = (x0 * c11 - x1 * c01) / det, s2 = (c00 * x1 - c01 * x0) / det
      if (s1 > chord * 0.05 && s2 > chord * 0.05 && s1 < chord && s2 < chord) [a1, a2] = [s1, s2]
    }
  }
  return { kind: 'C', p0: P0, c1: add(P0, mul(t1, a1)), c2: add(P3, mul(t2, a2)), p1: P3 }
}

const tangentAt = (S: Pt[], i: number) => norm(sub(S[Math.min(S.length - 1, i + 1)], S[Math.max(0, i - 1)]))

/** Fixed-topology fit: one cubic every g samples (S.length − 1 must be divisible by g). */
export const fitSide = (S: Pt[], g: number): Seg[] => {
  const out: Seg[] = []
  for (let a = 0; a < S.length - 1; a += g) {
    const b = Math.min(S.length - 1, a + g)
    out.push(fitSeg(S, a, b, tangentAt(S, a), mul(tangentAt(S, b), -1)))
  }
  return out
}

/**
 * Minimum bow: wherever a side runs within ~1 u of a chord for BOW_RUN u or more (a straight run in the making),
 * the fit knot nearest its middle swells by BOW with both of its handles (tangent directions kept), or, when the
 * run lies inside one long cubic, both handles of that cubic swell. Only positions move, never the segment count.
 */
const BOW = 3.2, BOW_RUN = 32, BOW_TOL = 1.6
const bow = (ss: Seg[], side: 1 | -1): Seg[] => {
  const out = ss.slice()
  for (let pass = 0; pass < 6; pass++) {
    const pts: Pt[] = [], seg: number[] = []
    out.forEach((sg, i) => {
      for (let k = i ? 1 : 0; k <= 8; k++) {
        pts.push(sg.kind === 'C' ? cubicPt(sg, k / 8) : add(sg.p0, mul(sub(sg.p1, sg.p0), k / 8)))
        seg.push(i + k / 8)
      }
    })
    const knots = new Map<number, Pt>()
    for (let i = 0; i < pts.length - 1; ) {
      let j = i + 1
      for (; j < pts.length; j++) {
        const d = sub(pts[j], pts[i]), L = len(d)
        if (L < 1e-6) continue
        let ok = true
        for (let k = i + 1; k < j && ok; k++) ok = Math.abs(cross(d, sub(pts[k], pts[i]))) / L <= BOW_TOL
        if (!ok) break
      }
      if (len(sub(pts[j - 1], pts[i])) >= BOW_RUN) {
        // swell the knot further to whichever side it already leans (outward when it sits on the chord)
        const mid = (seg[i] + seg[j - 1]) / 2, knot = Math.round(mid), d = norm(sub(pts[j - 1], pts[i]))
        const leanAt = (q: Pt) => {
          const lean = cross(d, sub(q, pts[i]))
          return mul(leftNormal(d), (Math.abs(lean) > 0.2 ? Math.sign(lean) : side) * BOW)
        }
        if (knot > 0 && knot < out.length && Math.abs(knot - mid) < 0.3) knots.set(knot, leanAt(out[knot].p0))
        else {
          // the run lies inside one long cubic: bow the cubic itself (both handles)
          const k = Math.min(out.length - 1, Math.floor(mid)), sg = out[k]
          if (sg.kind === 'C') {
            const push = mul(leanAt(cubicPt(sg, 0.5)), 4 / 3)
            out[k] = { ...sg, c1: add(sg.c1, push), c2: add(sg.c2, push) }
          }
        }
      }
      i = Math.max(i + 1, j - 1)
    }
    if (!knots.size) break
    for (const [k, push] of knots) {
      const a = out[k - 1], b = out[k]
      if (a.kind !== 'C' || b.kind !== 'C') continue
      const knot = add(a.p1, push)
      out[k - 1] = { ...a, c2: add(a.c2, push), p1: knot }
      out[k] = { ...b, p0: knot, c1: add(b.c1, push) }
    }
  }
  return out
}
const cubicPt = (s: Seg & { kind: 'C' }, t: number): Pt => {
  const u = 1 - t
  return add(add(mul(s.p0, u * u * u), mul(s.c1, 3 * u * u * t)), add(mul(s.c2, 3 * u * t * t), mul(s.p1, t * t * t)))
}

export const revSegs = (ss: Seg[]): Seg[] =>
  ss.slice().reverse().map((s) => (s.kind === 'L' ? { kind: 'L', p0: s.p1, p1: s.p0 } : { kind: 'C', p0: s.p1, c1: s.c2, c2: s.c1, p1: s.p0 }))

// ---- sweep --------------------------------------------------------------------------------------

/**
 * Sweep a line by half-widths (left/right may differ). The inner side of a tight curve is clamped to the
 * radius of curvature so the offset never loops. Caps are single round cubics. Clockwise (TrueType outer).
 */
export const sweep = (ln: Line, hw: number[], g: number, hwR: number[] = hw): Contour => {
  const n = ln.p.length
  const clampL = hw.map((h, i) => (ln.k[i] > 0 ? Math.min(h, 0.82 / ln.k[i]) : h))
  const clampR = hwR.map((h, i) => (ln.k[i] < 0 ? Math.min(h, 0.82 / -ln.k[i]) : h))
  const smooth = (v: number[]) => v.map((x, i) => (i === 0 || i === n - 1 ? x : Math.min(x, (v[i - 1] + 2 * x + v[i + 1]) / 4)))
  const hl = smooth(clampL), hr = smooth(clampR)
  const Lp = ln.p.map((p, i) => add(p, mul(ln.n[i], hl[i])))
  const Rp = ln.p.map((p, i) => sub(p, mul(ln.n[i], hr[i])))
  // straight-run guard only on fleshy strokes: silk, web strands and hairs are taut by nature
  const fleshy = hw.filter((h) => h > 5).length > hw.length / 3
  const left = fleshy ? bow(fitSide(Lp, g), 1) : fitSide(Lp, g), right = revSegs(fleshy ? bow(fitSide(Rp, g), -1) : fitSide(Rp, g))
  const te = ln.t[n - 1], ts = ln.t[0], K = 4 / 3
  const capEnd: Seg = { kind: 'C', p0: Lp[n - 1], c1: add(Lp[n - 1], mul(te, hl[n - 1] * K)), c2: add(Rp[n - 1], mul(te, hr[n - 1] * K)), p1: Rp[n - 1] }
  const capStart: Seg = { kind: 'C', p0: Rp[0], c1: sub(Rp[0], mul(ts, hr[0] * K)), c2: sub(Lp[0], mul(ts, hl[0] * K)), p1: Lp[0] }
  return [...left, capEnd, ...right, capStart]
}

/** Reverse a contour (counter-clockwise: a cut). */
export const reversed = (c: Contour): Contour => revSegs(c)

/** Closed smooth blob through points (Catmull–Rom closed), as many cubics as points. Points given clockwise. */
export const blob = (ps: Pt[]): Contour => {
  const n = ps.length
  return ps.map((p0, i) => {
    const pm = ps[(i - 1 + n) % n], p1 = ps[(i + 1) % n], p2 = ps[(i + 2) % n]
    return { kind: 'C', p0, c1: add(p0, mul(sub(p1, pm), 1 / 6)), c2: sub(p1, mul(sub(p2, p0), 1 / 6)), p1 } as Seg
  })
}

export { pt, add, sub, mul, norm, len, dot, cross, leftNormal }
