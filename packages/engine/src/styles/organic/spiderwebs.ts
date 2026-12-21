import { type Contour, type Pt, flatten } from '../../geometry'
import { rnd, prng, mix, sstep, dir, line, sweep, blob, pt, add, sub, mul, len, cross, dot, atS, valAt } from './brush'
import type { F, Counter, Host, Spec } from './organism'

/**
 * Grown spider webs (`webs: 'grown'`): each counter grows its own web from the real strokes around it, so no
 * two read as the same recipe. The counter's shape picks the species and the glyph's key the details. Every
 * count depends only on the glyph (never on the master); the geometry moves continuously with every param.
 * - orb (closed counter): hub above the centre, 5–11 spokes at blue-noise angles, 3–6 frame threads moored
 *   in the strokes around it at blue-noise arc-length fractions, a capture spiral with a free zone around the
 *   hub and turns that widen outward;
 * - sector (big open aperture): the same orb with a missing sector facing the opening, the spiral swinging
 *   back and forth, and a sagging frame thread across the opening;
 * - sheet (small closed counter): sagging chords moored across it, tangled by threads strung between chords;
 * - bridge (one sagging thread moored in two strokes), dew (a strand hanging from the stroke above, weighted
 *   by drops), or none.
 * Nothing is built in mid-air: every frame, chord and bridge thread ends sunk into a stroke (`moor`), at every
 * master, so the variable font's blends keep them on the ink too (organic.test.ts asserts it). Growth thickens
 * the threads (GROW 0: invisible hairlines); it never moves a mooring. Orb and sector networks relax as springs
 * (fixed iterations, one gravity for the whole font): taut radials and frame, slack spiral. Age tears a few
 * spiral spans, breaks a spoke and adds a stray thread to another stroke.
 */
const GRAV = pt(0, -1), IT = 40
/** Outline-point budget for one letter's grown webs (ligatures: per letter); about 3 points per cubic. */
export const WEB_POINTS = 1680
/** Threads moor only on strokes at least this thick (half-width), sinking this deep into them. */
const MIN_WALL = 10
const sink = (hw: number) => Math.min(0.6 * hw, Math.max(6, Math.min(12, 0.25 * hw)))
/** How far a mooring keeps from its stroke's real outline (beads, necks and bowed edges included). */
const CLEAR = 5.5
/** Beads swell a stroke and necks pinch it: a mooring sinks below the thinnest stretch within this arc length. */
const NECK = 30
/** A thread meets the stroke it moors in at least this steeply (sine of the angle). */
const GRAZE = 0.35

export type Kind = 'orb' | 'sector' | 'sheet' | 'bridge' | 'dew' | 'none'
/**
 * Where a web holds on (for the anchoring test): `anchors` are the moored ends of its frame, chords or bridge
 * (dew: the one at the top), `ends` other ends that must sit in a stroke (the stray thread), `strand` the
 * hanging dew strand (its mooring must be its highest point).
 */
export type WebProbe = { kind: Kind; counter: number; hub?: Pt; anchors: Pt[]; ends: Pt[]; strand?: Pt[] }
type Design = {
  kind: Kind; J: number; z: number; pw: number; reach: number; lift: number; drift: number; age: number; t0: number
  spokes: number[]; anchors: number[]; insets: number[]; gapSide: number; od: number; gap: number; rot: number
  torn: Set<number>; broken?: [number, number]; stray?: [number, number, number]
  /** sector: the arc of walls seen from the hub (from the skeleton), its frame threads moored over it in order */
  span?: [number, number]
  chords: [number, number, number][]; tangle: number[]; drops: number[]; u0: number; du: number; sag: number; jit: [number, number]
}
type Thread = { pts: Pt[]; n: number; hw: (t: number) => number; g?: number }

const segsOf = (n: number, g = 3) => 2 * Math.ceil((n - 1) / g) + 2
const N_SP = 3
const TAU = 2 * Math.PI
const wrap = (a: number) => ((a % TAU) + TAU) % TAU

/** n values in [0, 1) with circular blue-noise spacing (dart throwing, fixed attempts, then gap filling). */
const disc = (r: () => number, n: number, gap: number) => {
  const us: number[] = []
  for (let a = 0; a < 80 && us.length < n; a++) {
    const u = r()
    if (us.every((v) => Math.min(Math.abs(u - v), 1 - Math.abs(u - v)) >= gap)) us.push(u)
  }
  while (us.length < n) {
    const s = [...us].sort((a, b) => a - b)
    let bi = 0, bg = -1
    s.forEach((v, i) => { const g = ((s[(i + 1) % s.length] ?? v + 1) - v + 1) % 1 || 1; if (g > bg) (bg = g), (bi = i) })
    us.push(((s[bi] ?? 0) + bg / 2) % 1)
  }
  return us.sort((a, b) => a - b)
}

/** Everything about a counter's web that must not change between masters (species and counts), from its key. */
const design = (k: Counter, ch: number, key: string, J0?: number): Design => {
  const r = prng(`${key}|plan`), u = r(), big = k.r[1] >= 0.15 * ch, hole = k.open === undefined
  const od = hole ? 0 : ((k.open ?? 0) * Math.PI) / 180
  let kind: Kind = hole
    ? big ? (u < 0.76 ? 'orb' : u < 0.88 ? 'sheet' : 'none') : u < 0.48 ? 'sheet' : u < 0.68 ? 'dew' : u < 0.84 ? 'bridge' : 'none'
    : big ? (u < 0.5 ? 'sector' : u < 0.68 ? 'dew' : u < 0.82 ? 'bridge' : 'none') : u < 0.26 ? 'bridge' : u < 0.46 ? 'dew' : u < 0.54 ? 'sheet' : 'none'
  // one thread across a closed counter of some size reads as an accident: it grows a small orb instead
  if (hole && kind === 'bridge' && k.r[1] >= 0.1 * ch) kind = 'orb'
  // nothing hangs from an aperture that opens upward: its strand bridges the flanks instead
  if (!hole && kind === 'dew' && Math.sin(od) > 0.3) kind = 'bridge'
  const small = kind === 'orb' && !big
  // a big orb holds on at 4–6 points (three stretch it into a thin triangle)
  const K = small ? 5 + Math.floor(r() * 3) : 5 + Math.floor(r() * 7), M = (kind === 'orb' && !small ? 4 : 3) + Math.floor(r() * 3), Jr = small ? 2 + Math.floor(r() * 2) : 3 + Math.floor(r() * 4), J = J0 ?? Jr
  const rot = r(), z = mix(0.17, 0.3, r()), pw = mix(1.25, 1.65, r()), age = r(), t0 = 0.4 * r()
  // a sector web leaves out the sector facing the opening (an aperture's direction is declared, so the same in
  // every master): spokes and anchors spread over the rest, in order from one edge of the gap to the other
  const gap = kind === 'sector' ? mix(0.32, 0.5, r()) * Math.PI : 0
  const arc = (v: number) => (gap ? wrap(od + gap / 2 + v * (TAU - gap)) : wrap(TAU * (v + rot)))
  const spokes = disc(r, K, 0.62 / K).map(arc), raw = disc(r, M, 0.55 / M)
  // a sector moors its first and last frame threads on the two flanks of the opening
  const anchors = gap ? raw.map((v) => mix(0.04, 0.96, (v - raw[0]) / Math.max(1e-6, raw[M - 1] - raw[0]))) : raw.map((v, m) => (m + 0.36 * ((v * M) % 1) - 0.18) / M)
  const Ks = spokes.length, spans = J * Ks - 1, nT = Math.floor(age * 3.4)
  const torn = new Set(Array.from({ length: nT }, () => 1 + Math.floor(r() * Math.max(1, spans - 2))))
  const broken: [number, number] | undefined = age > 0.5 && J > 2 ? [Math.floor(r() * Ks), 1 + Math.floor(r() * (J - 1))] : undefined
  const stray: [number, number, number] | undefined = rnd(`${key}|stray`) < 0.55 ? [r(), r(), r()] : undefined
  const chords = Array.from({ length: kind === 'sheet' ? 5 + Math.floor(r() * 4) : 0 }, (): [number, number, number] => [r(), 0.3 + 0.35 * r(), 0.04 + 0.08 * r()])
  const drops = kind === 'dew' ? [...new Set(Array.from({ length: 3 + Math.floor(r() * 3) }, () => 1 + Math.floor(r() * 10)))].sort((a, b) => a - b) : []
  const rest = { u0: r(), du: 0.42 + 0.16 * r(), sag: 0.03 + 0.05 * r(), jit: [0.7 * (r() - 0.5), 0.7 * (r() - 0.5)] as [number, number] }
  // the orb's own build (its own stream, so the species and counts above stay as they were): hub height and
  // drift, spiral pitch and reach, and how far each frame corner stands off its wall
  const v = prng(`${key}|var`)
  const lift = mix(0.02, 0.3, v()), drift = mix(-0.12, 0.12, v()), pv = mix(0.95, 2.1, v()), reach = mix(0.72, 0.95, v()), zv = mix(0.12, 0.34, v())
  const insets = anchors.map(() => mix(0.04, 0.32, v())), tangle = [v(), v(), v(), v(), v(), v()]
  return { kind, J, z: mix(z, zv, 0.7), pw: mix(pw, pv, 0.8), reach, lift, drift, age, t0, spokes, anchors, insets, gapSide: gap ? M - 1 : -1, od, gap, rot, torn, broken, stray, chords, tangle, drops, ...rest }
}

/** Outline segments a design costs (so the budget is settled before any geometry, the same in every master). */
/**
 * Attachment disc where a thread is cemented to a stroke: rigid (a disc at every blend too), one contour that
 * winds twice round its middle (out at PLUG, in at 0.8 PLUG), so it stays ink over an engraved cut and over two
 * cuts crossing (a cut is one turn the other way).
 */
const PLUG = 5
const plug = (E: Pt): Contour => {
  const r = [1, 1, 1, 1, 0.8, 0.8, 0.8, 0.8].map((k) => k * PLUG)
  return r.map((r0, i) => {
    const r1 = r[(i + 1) % 8], a = (-i * Math.PI) / 2, b = a - Math.PI / 2, p0 = add(E, mul(dir(a), r0)), p1 = add(E, mul(dir(b), r1))
    return { kind: 'C', p0, c1: add(p0, mul(dir(a - Math.PI / 2), 0.5523 * r0)), c2: add(p1, mul(dir(b + Math.PI / 2), 0.5523 * r1)), p1 }
  })
}
/** Segments a web's threads cost (its attachment discs are left out: the glyph limits still hold). */
const cost = (d: Design) => {
  const Ks = d.spokes.length, M = d.anchors.length
  if (d.kind === 'orb' || d.kind === 'sector') {
    const turns = d.kind === 'sector' ? d.J - 1 : 0, spans = d.J * Ks - 1 - turns, pieces = d.torn.size + 1 + turns
    return Ks * segsOf(13) + segsOf(Ks * N_SP + 1) + 2 * spans + 2 * pieces + M * segsOf(13) + (d.broken ? segsOf(7) : 0) + (d.stray ? segsOf(11) : 0)
  }
  if (d.kind === 'sheet') return d.chords.length * segsOf(11) + 2 * segsOf(17, 4)
  if (d.kind === 'dew') return segsOf(17) + 6 * (d.drops.length + 1)
  return d.kind === 'bridge' ? segsOf(13) : 0
}

// ---- geometry -----------------------------------------------------------------------------------

/** A stroke edge (one offset side of a host segment) with the centreline and half-widths behind it. */
type Wall = { a: Pt; b: Pt; c0: Pt; c1: Pt; w0: number; w1: number }
/** The edges of the strokes thick enough to moor on, near a point (both offset sides of every host). */
const wallsNear = (hosts: Pick<Host, 'ln' | 'hw'>[], C: Pt, R: number) => {
  const es: Wall[] = []
  for (const h of hosts)
    for (const sd of [1, -1])
      for (let i = 1; i < h.ln.p.length; i++) {
        if (Math.min(h.hw[i - 1], h.hw[i]) < MIN_WALL) continue
        const a = add(h.ln.p[i - 1], mul(h.ln.n[i - 1], sd * h.hw[i - 1])), b = add(h.ln.p[i], mul(h.ln.n[i], sd * h.hw[i]))
        if (Math.min(len(sub(a, C)), len(sub(b, C))) < R) es.push({ a, b, c0: h.ln.p[i - 1], c1: h.ln.p[i], w0: h.hw[i - 1], w1: h.hw[i] })
      }
  return es
}
/**
 * A stroke as the webs see it: its skeleton (where a thread chooses its mooring: skeleton and counters scale
 * together between masters, so it chooses the same body sample in every master), its centreline samples and
 * real outline (where the mooring sinks in), and the samples of its body.
 */
type Bone = Pick<Host, 'ln' | 'hw' | 's0' | 'Lb'> & { out: Pt[]; P: Pt[]; cum: number[]; b0: number; b1: number; thick: boolean }
/** The strokes a counter's webs see, and the zones their moorings keep out of. */
type Bones = Bone[] & { zones?: Zone[]; ink?: Ink[] }
/**
 * Where a big drip's engraved tangle may hang at any GROW (from the skeleton and the cap height, so the same in
 * every master): a tangle sweeping over a mooring between masters would cut it out of the ink.
 */
type Zone = { a: Pt; b: Pt; r: number }
const segDist = (p: Pt, a: Pt, b: Pt) => {
  const ab = sub(b, a), l2 = dot(ab, ab), t = l2 > 0 ? Math.min(1, Math.max(0, dot(sub(p, a), ab) / l2)) : 0
  return len(sub(add(a, mul(ab, t)), p))
}
const along = (P: Pt[], u: number) => {
  const cum = [0]
  P.slice(1).forEach((q, i) => cum.push(cum[i] + len(sub(q, P[i]))))
  const s = u * cum[cum.length - 1]
  let i = 0
  while (i < P.length - 2 && cum[i + 1] < s) i++
  return add(P[i], mul(sub(P[i + 1], P[i]), Math.min(1, Math.max(0, (s - cum[i]) / (cum[i + 1] - cum[i] || 1)))))
}
const dripZones = (f: F, spec: Spec): Zone[] => {
  const cx = (spec.body[0] + spec.body[1]) / 2
  const zs = spec.prims.flatMap((P) => (P.drips ?? []).filter((d) => !d.hair && (d.bulb ?? 1) >= 1.2).map((d): Zone => {
    const a = along(P.pts, d.u)
    return { a, b: add(a, mul(dir(-Math.PI / 2 + (d.lean ?? 0)), (d.len + 0.1) * f.ch)), r: 0.06 * f.ch * (d.bulb ?? 1) + 12 }
  }))
  return f.v.sym ? [...zs, ...zs.map((z) => ({ a: pt(2 * cx - z.a.x, z.a.y), b: pt(2 * cx - z.b.x, z.b.y), r: z.r }))] : zs
}
const bone = (h: Host & { contour: Contour }, P: Pt[]): Bone => {
  const body = h.ln.s.flatMap((sv, i) => (sv >= h.s0 - 1e-6 && sv <= h.s0 + h.Lb + 1e-6 ? [i] : []))
  const cum = [0]
  P.slice(1).forEach((q, i) => cum.push(cum[i] + len(sub(q, P[i]))))
  const b0 = body[0], b1 = body[body.length - 1]
  return { ln: h.ln, hw: h.hw, s0: h.s0, Lb: h.Lb, out: flatten(h.contour, 4), P, cum, b0, b1, thick: Math.max(...h.hw.slice(b0, b1 + 1)) >= MIN_WALL }
}
/** The ss01 glyph is half grown and reflected: its webs see the reflected strokes too. */
const mirrored = (bs: Bone[], cx: number): Bone[] => {
  const m = (p: Pt) => pt(2 * cx - p.x, p.y)
  return bs.map((b) => ({ ...b, out: b.out.map(m), P: b.P.map(m), ln: { ...b.ln, p: b.ln.p.map(m), n: b.ln.n.map((n) => pt(-n.x, n.y)) } }))
}
/** Distance from p to a closed polyline. */
const toEdge = (P: Pt[], p: Pt) => {
  let best = Infinity
  P.forEach((a, i) => {
    const ab = sub(P[(i + 1) % P.length], a), l2 = dot(ab, ab), t = l2 > 0 ? Math.min(1, Math.max(0, dot(sub(p, a), ab) / l2)) : 0
    best = Math.min(best, len(sub(add(a, mul(ab, t)), p)))
  })
  return best
}
/**
 * From centreline point c toward side nn: W on the stroke's real edge (its outline, not the model's half-width)
 * and E sunk below it and its necks (`deep`: no deeper than that share of the half-width), eased toward the
 * stroke's middle (three fixed steps) until it keeps CLEAR from the whole outline.
 */
const sunk = (out: Pt[], c: Pt, nn: Pt, hw0: number, neck: number, ink: Ink[]) => {
  const hw = rayOut(out, c, nn, 2 * hw0), back = rayOut(out, c, mul(nn, -1), 2 * hw0), mid = (hw - back) / 2, nk = Math.min(hw, neck)
  let lam = Math.max(mid, nk - sink(nk))
  for (let it = 0; it < 3; it++) lam = Math.max(mid, lam - Math.max(0, CLEAR - toEdge(out, add(c, mul(nn, lam)))))
  // the glyph's other ink may open a hole beside it (a twisted junction lobe): further in, a step at a time
  for (let it = 0; it < 6 && lam > mid && !solid(ink, add(c, mul(nn, lam))); it++) lam = Math.max(mid, lam - 2.5)
  return { W: add(c, mul(nn, hw)), E: add(c, mul(nn, lam)) }
}
/** The glyph's ink so far (flattened, with bounds), to tell whether a disc around a mooring is all ink. */
type Ink = { pts: Pt[]; x0: number; x1: number; y0: number; y1: number }
/** (a reflected glyph's reflection included: mirrored and reversed, so it keeps its winding) */
const inkOf = (cs: Contour[], cx?: number): Ink[] => {
  const ps = cs.map((c) => flatten(c, 6))
  return [...ps, ...(cx === undefined ? [] : ps.map((pl) => pl.map((p) => pt(2 * cx - p.x, p.y)).reverse()))].map((pts) => {
    const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y)
    return { pts, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }
  })
}
const wind = (ink: Ink[], p: Pt) => {
  let w = 0
  for (const { pts, x1, y0, y1 } of ink) {
    if (p.y < y0 || p.y > y1 || p.x > x1) continue
    for (let i = 0, n = pts.length; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % n], s = cross(sub(b, a), sub(p, a))
      if (a.y <= p.y) { if (b.y > p.y && s > 0) w++ }
      else if (b.y <= p.y && s < 0) w--
    }
  }
  return w
}
const solid = (ink: Ink[], E: Pt) => Array.from({ length: 12 }, (_, k) => add(E, mul(dir((k * TAU) / 12), CLEAR))).every((q) => wind(ink, q) !== 0)
/** Where a ray from O first crosses the closed polyline P (or cap). */
const rayOut = (P: Pt[], O: Pt, d: Pt, cap: number) => {
  let best = cap
  P.forEach((a, i) => {
    const e = sub(P[(i + 1) % P.length], a), den = cross(d, e)
    if (Math.abs(den) < 1e-9) return
    const ao = sub(a, O), t = cross(ao, e) / den, u = cross(ao, d) / den
    if (t > 0 && t < best && u >= 0 && u <= 1) best = t
  })
  return best
}
const cast = (es: Wall[], O: Pt, d: Pt, cap: number) => {
  let best: { t: number; w?: Wall; u: number } = { t: cap, u: 0 }
  for (const w of es) {
    const e = sub(w.b, w.a), den = cross(d, e)
    if (Math.abs(den) < 1e-9) continue
    const ao = sub(w.a, O), t = cross(ao, e) / den, u = cross(ao, d) / den
    if (t > 0 && t < best.t && u >= 0 && u <= 1) best = { t, w, u }
  }
  return best
}
/** Distance to the inner wall along angle a, averaged over a narrow fan (softens rays grazing a stroke end). */
const wallAt = (es: Wall[], O: Pt, a: number, cap: number) => Math.max(6, (cast(es, O, dir(a - 0.05), cap).t + cast(es, O, dir(a), cap).t + cast(es, O, dir(a + 0.05), cap).t) / 3)
/** Rays from O all round: where each meets a stroke's skeleton (or the cap), and whether it did. */
const boneFan = (bs: Bone[], O: Pt, cap: number, n: number) =>
  Array.from({ length: n }, (_, i) => {
    const d = dir((TAU * i) / n)
    let t = cap, ok = false
    for (const b of bs)
      b.P.slice(1).forEach((q, k) => {
        const e = sub(q, b.P[k]), den = cross(d, e)
        if (Math.abs(den) < 1e-9) return
        const ao = sub(b.P[k], O), tt = cross(ao, e) / den, u = cross(ao, d) / den
        if (tt > 0 && tt < t && u >= 0 && u <= 1) (t = tt), (ok = true)
      })
    return { p: add(O, mul(d, t)), ok }
  })
const centroid = (ps: Pt[]) => mul(ps.reduce((s, p) => add(s, p), pt(0, 0)), 1 / Math.max(1, ps.length))
/**
 * A thread cast from O along angle a moors where it first crosses a stroke's skeleton: at the body sample there
 * (W on the stroke's edge facing O, E sunk into it), the same sample in every master, so the variable font's
 * blends keep it on the ink.
 */
const moor = (bs: Bones, O: Pt, a: number, cap: number, hang = false) => {
  const zs = bs.zones ?? []
  for (let j = 0; j <= 126; j++) {
    // a ray that finds no stroke (or only grazes one) turns a little at a time, alternating sides, until one does
    const d = dir(a + (j % 2 ? 1 : -1) * Math.ceil(j / 2) * 0.05)
    let best: { t: number; b: Bone; f: number } | undefined
    for (const b of bs) {
      if (!b.thick) continue
      b.P.slice(1).forEach((q, k) => {
        const e = sub(q, b.P[k]), den = cross(d, e)
        if (Math.abs(den) < GRAZE * len(e)) return
        const ao = sub(b.P[k], O), t = cross(ao, e) / den, u = cross(ao, d) / den
        if (t > 0 && t < (best?.t ?? 2 * cap) && u >= 0 && u <= 1) best = { t, b, f: (b.cum[k] + u * len(e)) / b.cum[b.cum.length - 1] }
      })
    }
    if (!best || zs.some((z) => segDist(add(O, mul(d, best!.t)), z.a, z.b) < z.r)) continue
    const { b, f } = best, i = Math.round(mix(b.b0, b.b1, f)), c = b.ln.p[i], n = b.ln.n[i]
    const neck = Math.min(...b.hw.filter((_, q) => Math.abs(b.ln.s[q] - b.ln.s[i]) <= NECK))
    // a hanging strand leaves its stroke straight down
    return sunk(b.out, c, hang ? pt(0, -1) : mul(n, dot(sub(O, c), n) < 0 ? -1 : 1), b.hw[i], neck, bs.ink ?? [])
  }
  const W = add(O, mul(dir(a), cap))
  return { W, E: W }
}
/**
 * A counter's real centre: the centroid of the stroke centrelines seen from the declared centre when they close
 * all round it (an opening would pull it off toward the strokes), else the declared centre (an aperture's, a
 * little inside it).
 */
const centre = (ss: Bones, k: Counter, d: Design, cap: number) => {
  const B0 = boneFan(ss, k.c, cap, 36), hits = B0.filter((b) => b.ok).map((b) => b.p), B = hits.length >= 3 ? hits : B0.map((b) => b.p)
  const open = k.open !== undefined, C0 = open ? add(k.c, mul(dir(d.od), -0.3 * k.r[1])) : k.c
  return { B, Cr: add(C0, mul(sub(centroid(B), C0), open ? 0 : (hits.length / B0.length) ** 6)) }
}
const sagged = (a: Pt, b: Pt, sag: number, n: number) =>
  Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return add(add(a, mul(sub(b, a), t)), mul(GRAV, sag * len(sub(b, a)) * 4 * t * (1 - t))) })
/** Nearest crossing of the ray from H at angle a with the closed polygon P (falls back to the wall distance). */
const onPoly = (P: Pt[], H: Pt, a: number, fallback: number) => {
  const d = dir(a)
  let best = Infinity
  P.forEach((A, i) => {
    const e = sub(P[(i + 1) % P.length], A), den = cross(d, e)
    if (Math.abs(den) < 1e-9) return
    const ao = sub(A, H), t = cross(ao, e) / den, u = cross(ao, d) / den
    if (t > 0 && t < best && u >= -1e-6 && u <= 1 + 1e-6) best = t
  })
  return add(H, mul(d, Number.isFinite(best) ? best : fallback))
}

/** Position-based springs: fixed iterations of gravity then constraint projection (inverse masses, 0 = pinned). */
type Net = { p: Pt[]; w: number[]; e: [number, number, number][] }
const relax = (net: Net, g: number) => {
  for (let it = 0; it < IT; it++) {
    net.p = net.p.map((p, i) => (net.w[i] ? add(p, mul(GRAV, g)) : p))
    for (const [i, j, rest] of net.e) {
      const wi = net.w[i], wj = net.w[j], d = sub(net.p[j], net.p[i]), l = len(d)
      if (wi + wj === 0 || l < 1e-9) continue
      const c = (l - rest) / l / (wi + wj)
      net.p[i] = add(net.p[i], mul(d, c * wi))
      net.p[j] = sub(net.p[j], mul(d, c * wj))
    }
  }
}

type Built = { ts: Thread[]; probe: Omit<WebProbe, 'kind' | 'counter'> }

const orbWeb = (f: F, d: Design, hosts: Bone[], es: Wall[], ss: Bones, k: Counter, cap: number): Built => {
  const zones = ss.zones
  // the hub is raised above the counter's centre and drifted aside (by the counter's declared size, the same
  // in every master)
  const { B, Cr } = centre(ss, k, d, cap), ext = B.reduce((s, p) => s + len(sub(p, Cr)), 0) / B.length
  const H0 = add(Cr, pt(d.drift * k.r[0], d.lift * k.r[1]))
  // frame threads moor in the strokes around the hub: an orb's all round it (never two more than ~170° apart),
  // a sector's over the walls the hub sees, from one flank of the opening to the other
  const ms = d.anchors.map((v) => moor(ss, H0, d.span ? mix(d.span[0], d.span[1], v) : TAU * (d.rot + v), cap)), A = ms.map((m) => m.W)
  const Ks = d.spokes.length, M = A.length, J = d.J
  // nodes: 0 hub, then per spoke k: hub-ring node, J spiral nodes; then M frame vertices, M anchors (pinned)
  const iS = (k: number, j: number) => 1 + k * (J + 1) + 1 + j, iHr = (k: number) => 1 + k * (J + 1), iF = (m: number) => 1 + Ks * (J + 1) + m, iA = (m: number) => iF(M) + m
  const F0 = A.map((a, m) => add(a, mul(sub(H0, a), d.insets[m])))
  const R0 = d.spokes.map((a) => onPoly(F0, H0, a, 0.8 * wallAt(es, H0, a, cap)))
  const order: [number, number][] = []
  for (let j = 0; j < J; j++)
    for (let q = 0; q < Ks; q++) order.push([d.kind === 'sector' && j % 2 ? Ks - 1 - q : q, j])
  const rho = (k: number, j: number) => {
    const t = order.findIndex(([a, b]) => a === k && b === j) / Ks
    return d.z + (d.reach - d.z) * (t / J) ** d.pw
  }
  const p: Pt[] = [H0]
  const zh = 0.4 * d.z
  d.spokes.forEach((_, k) => {
    p.push(add(H0, mul(sub(R0[k], H0), zh)))
    for (let j = 0; j < J; j++) p.push(add(H0, mul(sub(R0[k], H0), rho(k, j))))
  })
  p.push(...F0, ...A)
  const w = p.map((_, i) => (i >= iA(0) ? 0 : 1))
  const e: [number, number, number][] = []
  const tie = (i: number, j: number, k: number) => e.push([i, j, k * len(sub(p[j], p[i]))])
  const brokenUpTo = (k: number) => (d.broken && d.broken[0] === k ? d.broken[1] : -1)
  d.spokes.forEach((_, k) => {
    const chain = [0, iHr(k), ...Array.from({ length: J }, (_, j) => iS(k, j))]
    chain.slice(1).forEach((b, q) => { if (brokenUpTo(k) < 0 || q >= brokenUpTo(k) + 2) tie(chain[q], b, 0.96) })
  })
  for (let k = 0; k < Ks; k++) if (d.kind === 'orb' || k < Ks - 1) tie(iHr(k), iHr((k + 1) % Ks), 1)
  order.slice(1).forEach(([k, j], q) => { if (!d.torn.has(q)) tie(iS(order[q][0], order[q][1]), iS(k, j), 1.0) })
  for (let m = 0; m < M; m++) {
    tie(iF(m), iF((m + 1) % M), m === d.gapSide ? 1.04 : 0.97)
    tie(iF(m), iA(m), 0.92)
  }
  // the spokes' outer ends slide on the frame, along their own angle from the (moving) hub
  const net: Net = { p, w, e }
  let R = R0
  const ends = () => (R = d.spokes.map((a, k) => onPoly(F0.map((_, m) => net.p[iF(m)]), net.p[0], a, len(sub(R0[k], H0)))))
  const outer: [number, number, number][] = d.spokes.map((_, k) => [iS(k, J - 1), -1 - k, 0.96 * len(sub(R0[k], p[iS(k, J - 1)]))])
  const g = 0.006 * ext
  for (let it = 0; it < IT; it++) {
    net.p = net.p.map((q, i) => (net.w[i] ? add(q, mul(GRAV, g)) : q))
    ends()
    for (const [i, j, rest] of [...outer, ...net.e]) {
      const qi = net.p[i], qj = j < 0 ? R[-1 - j] : net.p[j], wi = net.w[i], wj = j < 0 ? 0 : net.w[j], dd = sub(qj, qi), l = len(dd)
      if (wi + wj === 0 || l < 1e-9) continue
      const c = (l - rest) / l / (wi + wj)
      net.p[i] = add(qi, mul(dd, c * wi))
      if (j >= 0) net.p[j] = sub(qj, mul(dd, c * wj))
    }
  }
  ends()
  const P = net.p, ts: Thread[] = [], sgs = 0.035 + 0.05 * d.age
  // radials (a broken one keeps only its outer part, and its inner stub hangs from the hub)
  d.spokes.forEach((_, k) => {
    const from = brokenUpTo(k) < 0 ? 0 : brokenUpTo(k) + 2
    // (outward all the way: a spiral turn relaxed past the frame would fold the radial back on itself)
    const ax = sub(R[k], P[0]), L2 = Math.max(1e-9, dot(ax, ax))
    let last = -Infinity
    const chain = [P[0], P[iHr(k)], ...Array.from({ length: J }, (_, j) => P[iS(k, j)]), R[k]].slice(from).filter((q, i, cs) => {
      const t = dot(sub(q, P[0]), ax) / L2
      if (i < cs.length - 1 && (t <= last || t >= 0.97)) return false
      last = t
      return true
    })
    ts.push({ pts: [...chain, add(R[k], mul(sub(R[k], P[0]), 4 / Math.max(1, len(sub(R[k], P[0])))))], n: 13, hw: (t) => 0.85 + 0.45 * t })
  })
  if (d.broken) {
    const k = d.broken[0], L = len(sub(P[iS(k, 0)], P[0]))
    const stub: Net = { p: [0, 1, 2, 3].map((i) => add(P[0], mul(dir(d.spokes[k]), (L * 0.6 * i) / 3))), w: [0, 1, 1, 1], e: [[0, 1, L * 0.2], [1, 2, L * 0.2], [2, 3, L * 0.2]] }
    relax(stub, 0.04 * L)
    ts.push({ pts: stub.p, n: 7, hw: (t) => 0.9 - 0.2 * t })
  }
  // hub ring and the capture spiral (sagging spans), split where it is torn, revealed with the web param
  const hub: Pt[] = []
  const hk = d.kind === 'orb' ? Ks : Ks - 1
  for (let k = 0; k < hk; k++) hub.push(...sagged(P[iHr(k)], P[iHr((k + 1) % Ks)], 0.02, N_SP).slice(0, -1))
  ts.push({ pts: [...hub, P[iHr(hk % Ks)]], n: hk * N_SP + 1, hw: () => 0.75 })
  const reveal = mix(0.15, 1, sstep(0, 0.7, f.web))
  let piece: Pt[] = [P[iS(order[0][0], order[0][1])]], spans = 0
  const flush = () => {
    if (spans) {
      const m = Math.max(2, Math.round((piece.length - 1) * reveal) + 1)
      ts.push({ pts: piece.slice(0, m), n: spans * N_SP + 1, hw: () => 0.72 })
    }
  }
  order.slice(1).forEach(([k, j], q) => {
    const a = P[iS(order[q][0], order[q][1])], b = P[iS(k, j)]
    // (a sector's spiral turns back at its walls: it breaks there, along the spoke, so no thread folds on itself)
    if (d.torn.has(q) || order[q][0] === k) {
      flush()
      piece = [b]
      spans = 0
    } else {
      piece.push(...sagged(a, b, sgs, N_SP).slice(1))
      spans++
    }
  })
  flush()
  // frame, a thread per side so none folds over a sharp corner (the gap side sags like a bridge), each spun on
  // from its mooring sunk into a stroke
  ms.forEach((mo, m) => {
    const side = sagged(P[iF(m)], P[iF((m + 1) % M)], m === d.gapSide ? 0.06 : 0.008, 9), anchor = len(sub(mo.W, mo.E)) + len(sub(P[iF(m)], mo.W))
    const tq = anchor / (anchor + side.slice(1).reduce((L, q, i) => L + len(sub(q, side[i])), 0))
    ts.push({ pts: [mo.E, mo.W, ...side], n: 13, hw: (t) => mix(1.3, 1.05, sstep(tq - 0.04, tq + 0.04, t)) })
  })
  // a stray thread from the frame, sunk into another stroke
  const ends2: Pt[] = []
  const thick = hosts.filter((h) => h.thick)
  if (d.stray && thick.length) {
    const h = thick[Math.floor(d.stray[1] * thick.length)], a = P[iF(Math.floor(d.stray[0] * M))]
    // at a body sample (whips and body keep fixed shares of the samples, so it is the same one in every master),
    // clear of the drips' tangles
    const u0 = mix(0.15, 0.85, d.stray[2]), us = [u0, ...[0.35, -0.35, 0.2, -0.2].map((du) => 0.15 + ((((u0 + du - 0.15) % 0.7) + 0.7) % 0.7))]
    const u = us.find((v) => !(zones ?? []).some((z) => segDist(along(h.P, v), z.a, z.b) < z.r)) ?? u0
    // on the side of the stroke that faces the hub, judged on the skeleton (so the same side in every master)
    const i = Math.round(mix(h.b0, h.b1, u)), c = h.ln.p[i], n = h.ln.n[i], hw = h.hw[i], sp = along(h.P, u), tg = sub(along(h.P, Math.min(1, u + 0.02)), along(h.P, Math.max(0, u - 0.02)))
    const { E } = sunk(h.out, c, mul(n, Math.sign(cross(tg, sub(H0, sp))) * Math.sign(cross(tg, n)) || 1), hw, hw, ss.ink ?? [])
    ts.push({ pts: sagged(a, E, 0.05, 12), n: 11, hw: () => 0.75 })
    ends2.push(E)
  }
  return { ts, probe: { hub: P[0], anchors: ms.map((m) => m.E), ends: ends2 } }
}

const otherWeb = (d: Design, es: Wall[], ss: Bones, k: Counter, cap: number, key: string, g: number): Built => {
  const { Cr } = centre(ss, k, d, cap)
  if (d.kind === 'sheet') {
    // chords moored across the counter, then two threads strung between chords and tangled
    const cs = d.chords.map(([u, du, sag]) => {
      const a = moor(ss, Cr, TAU * u, cap), b = moor(ss, Cr, TAU * (u + du), cap)
      return { a, b, mid: sagged(a.W, b.W, sag, 10) }
    })
    const ts: Thread[] = cs.map(({ a, b, mid }) => ({ pts: [a.E, ...mid, b.E], n: 11, hw: () => 0.75 }))
    const nc = cs.length, tg = d.tangle
    for (const i of [0, 1]) {
      const P1 = cs[(i * 2) % nc].mid[1 + Math.floor(tg[3 * i] * 9)], P2 = cs[(i * 2 + 1 + Math.floor(tg[3 * i + 1] * (nc - 1))) % nc].mid[1 + Math.floor(tg[3 * i + 2] * 9)]
      const L = len(sub(P2, P1)), nrm = mul(pt(-(P2.y - P1.y), P2.x - P1.x), 1 / Math.max(L, 1e-6)), ph = tg[3 * i] * 6.3
      const pts = sagged(P1, P2, 0.12, 24).map((q, s) => add(q, mul(nrm, 0.09 * L * Math.sin((Math.PI * s) / 24) * Math.sin(ph + (s / 24) * 9.5))))
      ts.push({ pts, n: 17, hw: (t) => 0.7 + 0.5 * (1 - t), g: 4 })
    }
    return { ts, probe: { anchors: cs.flatMap(({ a, b }) => [a.E, b.E]), ends: [] } }
  }
  // across a closed counter: two points of its wall; across an aperture: its two flanks, seen from a little inside it
  const hole = k.open === undefined, O = hole ? Cr : add(k.c, mul(dir(d.od), -0.3 * k.r[1]))
  if (d.kind === 'bridge') {
    const [a, b] = (hole ? [TAU * d.u0, TAU * (d.u0 + d.du)] : [d.od + Math.PI / 2 + d.jit[0], d.od - Math.PI / 2 + d.jit[1]]).map((t) => moor(ss, O, t, cap))
    return { ts: [{ pts: [a.E, ...sagged(a.W, b.W, d.sag, 12), b.E], n: 13, hw: () => 0.95 }], probe: { anchors: [a.E, b.E], ends: [] } }
  }
  // dew: a strand moored in the stroke above, hanging free, swaying a little, weighted by drops (the last at its tip)
  const top = moor(ss, O, Math.PI / 2 + 0.5 * d.jit[0], cap, true), down = cast(es, O, dir(-Math.PI / 2), cap).t
  const Ls = mix(0.35, 0.7, d.u0) * (len(sub(top.W, O)) + down), sway = 0.5 * d.jit[1]
  const nodes = Array.from({ length: 12 }, (_, i) => { const t = i / 11; return add(top.W, pt(sway * Ls * t * t * (1.5 - t), -Ls * t)) })
  const ts: Thread[] = [{ pts: [top.E, ...nodes], n: 17, hw: () => 0.7 }]
  ;[...d.drops, 11].forEach((i, q) => {
    const rr = mix(4.5, 9, rnd(`${key}|dr${q}`)) * mix(0.3, 1, g), c = add(nodes[i], pt(0, -rr * 0.7))
    ts.push({ pts: Array.from({ length: 6 }, (_, s) => add(c, mul(dir(-s * (Math.PI / 3) + 0.3), rr))), n: -1, hw: () => 0 })
  })
  return { ts, probe: { anchors: [top.E], ends: [], strand: nodes } }
}

/**
 * A stroke through a counter's centre (zero's slash) splits it in two lunes; the web grows in the one above the
 * stroke (from the skeleton, so the same in every master).
 */
const lune = (k: Counter, spec: Spec): Counter => {
  let best = { d: Infinity, t: pt(1, 0) }
  for (const P of spec.prims)
    P.pts.slice(1).forEach((b, i) => {
      const a = P.pts[i], ab = sub(b, a), l2 = dot(ab, ab), u = l2 > 0 ? Math.min(1, Math.max(0, dot(sub(k.c, a), ab) / l2)) : 0, dd = len(sub(add(a, mul(ab, u)), k.c))
      if (dd < best.d && l2 > 0) best = { d: dd, t: mul(ab, 1 / Math.sqrt(l2)) }
    })
  if (best.d > 0.3 * Math.min(...k.r)) return k
  const n0 = pt(-best.t.y, best.t.x), n = n0.y < -1e-6 || (Math.abs(n0.y) <= 1e-6 && n0.x < 0) ? mul(n0, -1) : n0
  const rE = 1 / Math.hypot(n.x / k.r[0], n.y / k.r[1])
  return { c: add(k.c, mul(n, 0.5 * rE)), r: [0.42 * rE, 0.42 * rE] }
}
/** The skeleton's body segments the webs may moor on (no accents; a reflected glyph's reflection included). */
type Seg2 = [Pt, Pt]
const skeleton = (f: F, spec: Spec): Seg2[] => {
  const cx = (spec.body[0] + spec.body[1]) / 2
  const segs = spec.prims.filter((P) => !P.pts.every((p) => p.y > 1.12 * f.ch)).flatMap((P) => P.pts.slice(1).map((b, i): Seg2 => [P.pts[i], b]))
  return f.v.sym ? [...segs, ...segs.map(([a, b]): Seg2 => [pt(2 * cx - a.x, a.y), pt(2 * cx - b.x, b.y)])] : segs
}
const hits = (segs: Seg2[], O: Pt, a: number, reach: number) => {
  const d = dir(a)
  return segs.some(([p, q]) => {
    const e = sub(q, p), den = cross(d, e)
    if (Math.abs(den) < 1e-9) return false
    const ao = sub(p, O), t = cross(ao, e) / den, u = cross(ao, d) / den
    return t > 0 && t < reach && u >= 0 && u <= 1
  })
}
/**
 * Settles what a design can hold on to, from the skeleton (so the same in every master): a dew strand needs a
 * stroke above to hang from (else it bridges), and a sector spreads its frame over the walls its hub sees,
 * from one flank of the real opening to the other.
 */
const settle = (d: Design, k: Counter, segs: Seg2[]): Design => {
  const reach = 3.4 * Math.max(...k.r), open = k.open !== undefined, O = open ? add(k.c, mul(dir(d.od), -0.3 * k.r[1])) : k.c
  if (d.kind === 'dew' && ![-0.45, 0, 0.45].some((da) => hits(segs, O, Math.PI / 2 + da, reach))) return { ...d, kind: 'bridge' }
  if (d.kind !== 'sector') return d
  const H = add(O, pt(d.drift * k.r[0], d.lift * k.r[1])), n = 120, at = (i: number) => d.od + (TAU * i) / n
  const hit = Array.from({ length: n }, (_, i) => hits(segs, H, at(i), reach))
  // the longest run of rays that meet nothing is the opening
  let best = { s: 0, L: 0 }
  for (let i = 0; i < n; i++) {
    if (hit[i] || !hit[(i + n - 1) % n]) continue
    let L = 0
    while (L < n && !hit[(i + L) % n]) L++
    if (L > best.L) best = { s: i, L }
  }
  if (!best.L) return { ...d, span: [d.od + d.gap / 2, d.od + TAU - d.gap / 2] }
  const a0 = at(best.s + best.L), a1 = at(best.s - 1 + n), m = Math.min(0.12, 0.15 * (a1 - a0))
  // walls round less than about half the hub cannot frame a sector: it takes a single strand instead
  if (a1 - a0 < (185 * Math.PI) / 180) return settle({ ...d, kind: 'dew' }, k, segs)
  return { ...d, span: [a0 + m, a1 - m] }
}
/** The counters webs grow in (a crossed one moves into its upper lune). */
const webCounters = (spec: Spec) => (spec.counters ?? []).map((k) => (k.open === undefined ? lune(k, spec) : k))

/** The designs of a glyph's webs, one per counter, settled within the point budget. */
const plans = (f: F, spec: Spec, key: string, letters: number) => {
  const cs = webCounters(spec), segs = skeleton(f, spec)
  const made = (j: number, J?: number) => settle(design(cs[j], f.ch, `${key}|w${j}`, J), cs[j], segs)
  const ds = cs.map((_, j) => made(j))
  const budget = (WEB_POINTS / 3) * letters
  // over budget: fewer spiral turns first, then a lighter species
  for (let guard = 0; guard < 40 && ds.reduce((s, d) => s + cost(d), 0) > budget; guard++) {
    const j = ds.reduce((b, d, i) => (cost(d) > cost(ds[b]) ? i : b), 0), d = ds[j]
    ds[j] = (d.kind === 'orb' || d.kind === 'sector') && d.J > 2 ? made(j, d.J - 1) : { ...d, kind: d.kind === 'orb' ? 'sheet' : d.kind === 'sheet' || d.kind === 'sector' ? 'bridge' : 'none', chords: d.kind === 'orb' ? [[0, 0.5, 0.06], [0.3, 0.45, 0.08], [0.6, 0.4, 0.05], [0.8, 0.5, 0.07], [0.15, 0.35, 0.09]] : d.chords }
  }
  return ds
}
/** What each counter of a glyph grows (lab reports and contact sheets). */
export const webKinds = (f: F, spec: Spec, key: string, letters = 1) => plans(f, spec, key, letters).map((d) => d.kind)

/** All the grown webs of a glyph, within the point budget; returns where each holds on. */
export const grownWebs = (f: F, out: Contour[], hosts: Host[], spec: Spec, key: string, letters = 1): WebProbe[] => {
  // webs moor in the letter's strokes, never in an accent above it
  const cs = webCounters(spec), cx = (spec.body[0] + spec.body[1]) / 2
  const own = hosts.flatMap((h, i) => (spec.prims[i].pts.every((p) => p.y > 1.12 * f.ch) ? [] : [bone(h as Host & { contour: Contour }, spec.prims[i].pts)]))
  const seen: Bones = Object.assign(f.v.sym ? [...own, ...mirrored(own, cx)] : own, { zones: dripZones(f, spec), ink: inkOf(out, f.v.sym ? cx : undefined) })
  const probes: WebProbe[] = []
  plans(f, spec, key, letters).forEach((d, j) => {
    if (d.kind === 'none') return
    const k = cs[j], cap = 1.7 * Math.max(k.r[0], k.r[1]), es = wallsNear(seen, k.c, cap * 1.5), ss = seen
    // each web thickens on its own stretch of the GROW axis (a hairline at GROW 0); its moorings never move
    const g = mix(0.1, 1, sstep(d.t0, d.t0 + 0.55, f.grow))
    const { ts, probe } = d.kind === 'orb' || d.kind === 'sector' ? orbWeb(f, d, own, es, ss, k, cap) : otherWeb(d, es, ss, k, cap, `${key}|w${j}`, g)
    for (const t of ts) {
      if (t.n < 0) {
        out.push(blob(t.pts))
        continue
      }
      const ln = line(t.pts, t.n, 2)
      out.push(sweep(ln, ln.s.map((sv) => g * t.hw(sv / Math.max(1e-6, ln.L))), t.g ?? 3))
    }
    // each mooring is cemented with a disc, so it holds on ink even over an engraved cut
    for (const E of [...probe.anchors, ...probe.ends]) out.push(plug(E))
    probes.push({ kind: d.kind, counter: j, ...probe })
  })
  return probes
}
