/**
 * Organic brush: a ribbon is a dense G2 centerline plus a half-width per vertex. Its outline offsets both sides along
 * smoothed normals, clamps each side to the local radius of curvature (no tip self-intersections) and closes with
 * round caps where the ribbon is still thick, needle points where it has tapered to a hair.
 * Kept free of letter knowledge so the Espina font can share it.
 */
import { type Pt, add, angleOf, arcLengths, clamp, cross, dir, dist, lerp, mix, norm, perp, polyArea, scale, smoothstep, sub, tangents, TAU } from './geom'
import { fbm1, seedOf } from './noise'

export type Level = 0 | 1 | 2 | 3
export type RibbonKind = 'bone' | 'whip' | 'branch' | 'thorn' | 'thread' | 'nest' | 'drip' | 'connector' | 'sigil' | 'ring'
/**
 * `web`: a web or nest strung in its letter's counter (the counter field leaves it alone); `silk`: the species of the
 * grown web it belongs to; `phase` (0..1, CPPN on): the lateral phase of its hatch, in place of one keyed on its index
 */
export type Ribbon = { pts: Pt[]; hw: number[]; level: Level; kind: RibbonKind; letter: number; web?: boolean; silk?: string; phase?: number }
export type BlobKind = 'membrane' | 'bulb' | 'dot'
/** `web`: dew on a grown web */
export type Blob = { poly: Pt[]; level: Level; kind: BlobKind; letter: number; web?: boolean }

// how far the noise bends the tremor's wavelength: 2-octave fbm1 (RMS 0.21) → ±25 % RMS, clamped to −20…+35 %
// (longer waves lengthen the straight runs near their inflections, so they get the narrower side)
const NOISE_MOD = 1.2

/**
 * Noise-driven tremor (spike B): 2-octave gradient noise on arc length bends the local wavelength, and the amplitude
 * follows wavelength² so the curvature stays the sine's. Pure noise as the displacement failed both ways: its fine
 * octaves fold the offset of thick strokes, its flat stretches leave straight runs past 10 % of the cap.
 */
const noiseWave = (L: number[], lambda: number, phase: number, noise: number) => {
  const seed = seedOf(phase), k0 = TAU / lambda
  let ph = phase
  return L.map((s, i) => {
    const m = clamp(NOISE_MOD * fbm1(s / (1.5 * lambda), seed, 2), -0.2, 0.35) * noise
    if (i) ph += k0 * (1 + m) * (s - L[i - 1])
    return Math.sin(ph) / (1 + m) ** 2
  })
}

/**
 * Living tremor: a small lateral wave that fades in and out at the ends, so no stroke edge runs ruler-straight (§8; the
 * Espina font's brush uses the same device). `noise` lets coherent noise vary its wavelength and amplitude along the
 * stroke (spike B): same points, no period for the eye to catch; the phase seeds the noise.
 */
export const tremor = (pts: Pt[], amp: number, lambda: number, phase: number, fade = 40, hw?: number[], noise = 0): Pt[] => {
  if (pts.length < 3 || amp <= 0) return pts
  const L = arcLengths(pts), total = L[L.length - 1], t = tangents(pts)
  const wave = noise > 0 ? noiseWave(L, lambda, phase, noise) : null
  // with widths given, the tremor fades out as the stroke thins: hairlines stay clean S-curves (and are exempt anyway)
  return pts.map((p, i) => add(p, scale(perp(t[i]), amp * (hw ? lerp(0.7, 1, smoothstep(2, 5.5, hw[i])) : 1) * smoothstep(0, fade, L[i]) * smoothstep(0, fade, total - L[i]) * (wave ? wave[i] : Math.sin((TAU * L[i]) / lambda + phase)))))
}

/** Half-width of a hairline at em 1000 (2–4 units across, analysis §2). */
export const HAIR = 1.3

const smoothDirs = (pts: Pt[], radius: number) => {
  const t = tangents(pts)
  if (radius < 1) return t
  return t.map((_, i) => {
    let x = 0, y = 0
    for (let k = -radius; k <= radius; k++) {
      const v = t[clamp(i + k, 0, t.length - 1)]
      const w = radius + 1 - Math.abs(k)
      x += v.x * w
      y += v.y * w
    }
    return norm({ x, y })
  })
}

/** Signed curvature per vertex (turning angle / mean edge length). */
const curvature = (pts: Pt[]) =>
  pts.map((p, i) => {
    if (i === 0 || i === pts.length - 1) return 0
    const a = sub(p, pts[i - 1]), b = sub(pts[i + 1], p)
    const la = Math.hypot(a.x, a.y), lb = Math.hypot(b.x, b.y)
    if (la < 1e-9 || lb < 1e-9) return 0
    const turn = Math.atan2(cross(a, b), a.x * b.x + a.y * b.y)
    return turn / ((la + lb) / 2)
  })

const cap = (c: Pt, from: Pt, r: number, out: Pt[], steps = 7) => {
  const a0 = angleOf(sub(from, c))
  for (let k = 1; k < steps; k++) out.push(add(c, scale(dir(a0 - (Math.PI * k) / steps), r)))
}

/** Closed outline polygon of a ribbon, always wound the same way (positive area in y-down), so unions fill under nonzero. */
export const ribbonOutline = (r: { pts: Pt[]; hw: number[] }): Pt[] => {
  const { pts, hw } = r
  const n = pts.length
  if (n < 2) return []
  const t = smoothDirs(pts, n > 8 ? 2 : 0)
  const k = curvature(pts)
  // smooth curvature a little so the clamp does not kink
  const ks = k.map((_, i) => (k[Math.max(0, i - 1)] + 2 * k[i] + k[Math.min(n - 1, i + 1)]) / 4)
  const left: Pt[] = [], right: Pt[] = []
  for (let i = 0; i < n; i++) {
    const nrm = perp(t[i])
    const lim = Math.abs(ks[i]) > 1e-9 ? 0.92 / Math.abs(ks[i]) : Infinity
    // positive curvature turns toward +perp: that side is the inner one
    const wl = ks[i] > 0 ? Math.min(hw[i], lim) : hw[i]
    const wr = ks[i] < 0 ? Math.min(hw[i], lim) : hw[i]
    left.push(add(pts[i], scale(nrm, wl)))
    right.push(sub(pts[i], scale(nrm, wr)))
  }
  const poly: Pt[] = [...left]
  if (hw[n - 1] > HAIR * 1.5) cap(pts[n - 1], left[n - 1], hw[n - 1], poly)
  else poly.push(add(pts[n - 1], scale(t[n - 1], hw[n - 1])))
  for (let i = n - 1; i >= 0; i--) poly.push(right[i])
  if (hw[0] > HAIR * 1.5) cap(pts[0], right[0], hw[0], poly)
  else poly.push(sub(pts[0], scale(t[0], hw[0])))
  return polyArea(poly) < 0 ? poly.reverse() : poly
}

/** Inset copy of a ribbon (same centerline, width × k): the layers of the silver height field and the engraved cuts. */
export const insetRibbon = (r: Ribbon, k: number): Ribbon => ({ ...r, hw: r.hw.map((w) => w * k) })

/** Offset polyline at a fraction of the half-width (−1..1), for striations along the stroke. */
export const offsetLine = (r: { pts: Pt[]; hw: number[] }, f: number): Pt[] => {
  const t = smoothDirs(r.pts, 2)
  return r.pts.map((p, i) => add(p, scale(perp(t[i]), r.hw[i] * f)))
}

/**
 * A tendril: integrate a heading from `start`. The turn grows with the arc length (`curl` · u^accel), so branches
 * curve away more and more (analysis §4); `hook` adds a final curl in the last ~18 % (60–120° claws).
 */
export const tendril = (o: {
  start: Pt
  heading: number
  length: number
  hw0: number
  hw1?: number
  curl?: number
  accel?: number
  wave?: number
  waveFreq?: number
  hook?: number
  step?: number
  taper?: number
}): { pts: Pt[]; hw: number[] } => {
  const L = Math.max(1, o.length)
  const step = o.step ?? clamp(L / 40, 2, 10)
  const n = Math.max(3, Math.ceil(L / step))
  const pts: Pt[] = [o.start]
  const hw: number[] = [o.hw0]
  const end = o.hw1 ?? HAIR
  let p = o.start
  for (let i = 1; i <= n; i++) {
    const u = i / n
    const h =
      o.heading +
      (o.curl ?? 0) * Math.pow(u, o.accel ?? 1.8) +
      (o.wave ?? 0) * Math.sin(u * Math.PI * (o.waveFreq ?? 2)) +
      (o.hook ?? 0) * smoothstep(0.8, 1, u) ** 1.4
    p = add(p, scale(dir(h), L / n))
    pts.push(p)
    hw.push(end + (o.hw0 - end) * Math.pow(1 - u, o.taper ?? 1.35))
  }
  return { pts, hw }
}

/**
 * Concave membrane in the crotch between a parent and a branch leaving it at `j` (analysis §3): a curved triangle
 * from a point on the parent to a point on the branch, its free edge pulled toward the junction.
 */
export const membrane = (j: Pt, parentDir: Pt, branchDir: Pt, a: number, b: number, sag = 0.38, lift: Pt = { x: 0, y: 0 }): Pt[] => {
  // `lift` moves the parent-side corner out to the parent's edge, so the web shows beyond a thick stroke
  const P1 = add(add(j, scale(parentDir, a)), lift)
  const B1 = add(j, scale(branchDir, b))
  const mid = mix(P1, B1, 0.5)
  const C = mix(mid, j, sag)
  const poly: Pt[] = [j, P1]
  for (let i = 1; i < 10; i++) {
    const t = i / 10, m = 1 - t
    poly.push({ x: m * m * P1.x + 2 * m * t * C.x + t * t * B1.x, y: m * m * P1.y + 2 * m * t * C.y + t * t * B1.y })
  }
  poly.push(B1)
  return polyArea(poly) < 0 ? poly.reverse() : poly
}

/** Teardrop hanging from `top` (point up), radius r at the bottom. */
export const teardrop = (top: Pt, bottom: Pt, r: number, steps = 28): Pt[] => {
  const d = norm(sub(bottom, top))
  const nrm = perp(d)
  const L = dist(top, bottom)
  const c = sub(bottom, scale(d, r))
  const poly: Pt[] = [top]
  // right flank from the tip to the bulb's widest point, then around the bottom
  for (let i = 1; i <= 6; i++) {
    const t = i / 6
    const along = lerp(0, L - r, t)
    const w = r * Math.sin((t * Math.PI) / 2) ** 1.6
    poly.push(add(add(top, scale(d, along)), scale(nrm, w)))
  }
  for (let i = 1; i < steps; i++) {
    const a = angleOf(nrm) + (Math.PI * i) / steps
    poly.push(add(c, scale(dir(a), r)))
  }
  for (let i = 6; i >= 1; i--) {
    const t = i / 6
    const along = lerp(0, L - r, t)
    const w = r * Math.sin((t * Math.PI) / 2) ** 1.6
    poly.push(sub(add(top, scale(d, along)), scale(nrm, w)))
  }
  return polyArea(poly) < 0 ? poly.reverse() : poly
}

export const circle = (c: Pt, r: number, steps = 18): Pt[] => Array.from({ length: steps }, (_, i) => add(c, scale(dir((TAU * i) / steps), r)))

/**
 * Blade profile multiplier along a bone (u ∈ [0, 1]): node → waist → node between two joins; a free end keeps
 * tapering toward its whip (node → waist → point), and a bone free at both ends is a leaf (belly → points).
 * `swell` scales the nodes at joined ends, `waist` is the thinnest middle, `tip` the width a free end hands its whip.
 */
export const boneProfile = (u: number, Lb: number, hw0: number, o: { joinA: boolean; joinB: boolean; swell: number; waist: number; tip?: number }) => {
  const x = clamp(u, 0, 1)
  const s = Math.max(0, Math.sin(Math.PI * x))
  const tip = o.tip ?? 1
  const r = Math.max(hw0 * 2.4, 1)
  const node = (d: number) => Math.exp(-((d / r) ** 2))
  const k = lerp(1.15, 1.65, o.swell) - 1
  const base =
    o.joinA && o.joinB ? 1 - (1 - o.waist) * s ** 1.4
    : o.joinA ? 1 - (1 - tip) * x ** 1.15 - (1 - o.waist) * 0.35 * s
    : o.joinB ? 1 - (1 - tip) * (1 - x) ** 1.15 - (1 - o.waist) * 0.35 * s
    : tip + (1 - tip) * s ** 0.7
  return base + (o.joinA ? k * node(x * Lb) : 0) + (o.joinB ? k * node((1 - x) * Lb) : 0)
}
