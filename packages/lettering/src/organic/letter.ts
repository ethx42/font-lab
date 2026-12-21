/**
 * One unique organic letter from a skeleton and a seed (analysis-espina §2–§4): warped G2 bones with
 * node → waist → whip profiles, three levels of branches with membranes, hooks and forks, cobwebs strung across the
 * counters (a sparse tangle at the focal ones), drips and stalactites. Every random value is drawn up front from the letter's own stream, so sliders
 * only scale lengths and widths and `grow` makes elements emerge (smoothstep per element) instead of popping.
 */
import { type Blob, type Ribbon, HAIR, boneProfile, circle, membrane, teardrop, tendril, tremor } from '../brush'
import { type Pt, add, angleOf, arcLengths, clamp, cross, dir, dist, lerp, mix, nearestOn, norm, perp, pointAt, scale, smoothstep, spline, sub, tangents, TAU } from '../geom'
import { type Field, type Zone, graceful, repel } from '../field'
import { fbm2 } from '../noise'
import { type Rng, stream } from '../rng'
import type { Style } from '../schema'
import type { End, Gene, LetterGeometry, LetterPlan, PlanCtx } from '../types'
import { type Bone, type Counter, type Skel, XH } from './skeletons'
import { type Species, readCounter, spin } from './silk'
import { cobweb, nest } from './webs'

const rad = (d: number) => (d * Math.PI) / 180
/** Element emergence: born at its own threshold u, fully grown 0.22 later. */
const emerge = (u: number, drive: number, lo = 0, span = 0.75) => smoothstep(lo + u * span, lo + u * span + 0.22, drive)

type BoneG = { pts: Pt[]; hw: number[]; L: number; bone: Bone; closed: boolean }

// fbm2 RMS is 0.23 against the 3-wave sum's 0.5; 0.0018 per unit puts its features at the waves' 800–2000 u wavelengths
const WARP_GAIN = 2.2, WARP_FREQ = 0.0018

/** Low-frequency bend of the bone control points: three plane waves, or 2-octave gradient noise with `noise` (spike B). */
const warpField = (rng: Rng, amp: number, noise = 0) => {
  const waves = Array.from({ length: 3 }, () => ({ kx: rng.range(0.003, 0.008) * rng.sign(), ky: rng.range(0.003, 0.008) * rng.sign(), ph: rng.range(0, TAU), ax: rng.tri(), ay: rng.tri() }))
  const lean = rng.tri() * 0.05
  if (noise > 0) {
    const seed = rng.int(0, 1 << 30)
    return (p: Pt): Pt => {
      let sx = 0, sy = 0
      for (const w of waves) {
        const s = Math.sin(p.x * w.kx + p.y * w.ky + w.ph)
        sx += s * w.ax
        sy += s * w.ay
      }
      const nx = WARP_GAIN * fbm2(p.x * WARP_FREQ, p.y * WARP_FREQ, seed), ny = WARP_GAIN * fbm2(p.x * WARP_FREQ, p.y * WARP_FREQ, seed + 7)
      return { x: p.x - p.y * lean + lerp(sx, nx, noise) * amp, y: p.y + lerp(sy, ny, noise) * amp * 0.7 }
    }
  }
  return (p: Pt): Pt => {
    let dx = -p.y * lean, dy = 0
    for (const w of waves) {
      const s = Math.sin(p.x * w.kx + p.y * w.ky + w.ph)
      dx += s * w.ax * amp
      dy += s * w.ay * amp * 0.7
    }
    return { x: p.x + dx, y: p.y + dy }
  }
}

const profAt = (prof: number[], u: number) => {
  const x = clamp(u, 0, 1) * (prof.length - 1)
  const i = Math.min(prof.length - 2, Math.floor(x))
  return lerp(prof[i], prof[i + 1], x - i)
}

/** Bones → warped, bowed, densely sampled ribbons with their primary width profile. */
const shapeBones = (sk: Skel, rng: Rng, style: Style) => {
  const warp = warpField(rng.fork('warp'), 8 + 24 * style.chaos, style.noise)
  const hwBase = (style.weight * 1000) / 2
  return sk.bones.map((bone, bi): BoneG => {
    const r = rng.fork('bone', bi)
    const ctrl = bone.pts.map(warp)
    let pts = bone.dense ? ctrl : spline(ctrl, 5)
    const closed = !!bone.closed
    const L0 = arcLengths(pts)
    const total = L0[L0.length - 1]
    if (!closed && !bone.dense) {
      // a bow on every bone: nothing stays straight (analysis §8: no straight run over 10 % of the cap height)
      const bow = (r.tri() * 0.6 + r.sign() * 0.4) * (6 + 22 * style.chaos)
      // long bones also get an S waist, so stems read as whipcord rather than rule
      const waist = total > 480 ? r.sign() * total * (0.02 + 0.03 * style.chaos) : 0
      const t = tangents(pts)
      pts = pts.map((p, i) => add(p, scale(perp(t[i]), Math.sin((Math.PI * L0[i]) / total) * bow + Math.sin((TAU * L0[i]) / total) * waist)))
      // a living tremor at the Espina font's scale breaks what the bow leaves straight (inflections, long stems)
      pts = tremor(pts, 2.4 + 1.3 * style.chaos, r.range(64, 84), r() * TAU, 15, undefined, style.noise)
    }
    const hw0 = hwBase * (bone.w ?? 1) * (1 + r.tri() * 0.08 * style.chaos)
    const L = arcLengths(pts)
    const t = tangents(pts)
    const hw = pts.map((_, i) => {
      const u = L[i] / L[L.length - 1]
      // bowls are two crescent blades: thick across the (slanted) stress, pinched to hairline-ish at the joins
      if (closed) return hw0 * (0.26 + 0.92 * Math.abs(t[i].y * 0.94 + t[i].x * 0.34) ** 1.6) * (1 + 0.12 * Math.sin(u * TAU * 2 + r() * TAU) * style.chaos)
      if (bone.prof) return hw0 * profAt(bone.prof, u)
      return hw0 * boneProfile(u, L[L.length - 1], hw0, { joinA: bone.a === 'join', joinB: bone.b === 'join', swell: style.swell, waist: lerp(0.6, 0.36, style.swell), tip: lerp(0.5, 0.26, style.swell) })
    })
    return { pts, hw, L: L[L.length - 1], bone, closed }
  })
}

type TipKind = 'hook' | 'fork' | 'thread' | 'needle'

type BranchSpec = {
  u: number; side: 1 | -1; fwd: 1 | -1; angle: number; len: number; wf: number; curl: number; accel: number
  tip: TipKind; hook: number; birth: number; thorn: boolean; prongs: number[]; notch: number
  kids: BranchSpec[]
}

const branchSpec = (r: Rng, level: number, style: Style, thorn: boolean, side?: 1 | -1): BranchSpec => {
  const s = side ?? r.sign()
  const kids = level < 2 && !thorn ? Array.from({ length: r.int(1, 2) }, () => branchSpec(r, level + 1, style, false)) : []
  const tipRoll = r()
  return {
    u: level === 0 ? 0 : r.range(0.32, 0.78),
    side: s,
    fwd: r.sign(),
    angle: rad(r.range(25, 55)),
    len: thorn ? r.range(0.08, 0.17) : level === 0 ? r.range(0.34, 0.62) : r.range(0.55, 0.72),
    wf: r.range(0.45, 0.6),
    curl: s * r.range(0.6, 1.9) * (0.6 + style.chaos * 0.8),
    accel: r.range(1.5, 2.5),
    tip: thorn ? (tipRoll < 0.3 ? 'hook' : 'needle') : tipRoll < 0.45 ? 'hook' : tipRoll < 0.72 ? 'fork' : 'thread',
    hook: s * rad(r.range(60, 120)),
    birth: r(),
    thorn,
    prongs: Array.from({ length: r.int(2, 3) }, () => r.range(-1, 1)),
    notch: r.range(2, 4),
    kids,
  }
}

type Out = { ribbons: Ribbon[]; blobs: Blob[]; tips: Pt[] }

const inside = (pts: Pt[], holes: Counter[], lim = 1) => pts.some((p) => holes.some((h) => ((p.x - h.c.x) / h.rx) ** 2 + ((p.y - h.c.y) / h.ry) ** 2 < lim))
/** Like `inside`, but chords count too: points pushed to both sides of a counter would still bridge it. */
const crosses = (pts: Pt[], holes: Counter[], lim: number) => inside(pts, holes, lim) || pts.some((p, i) => i > 0 && inside([mix(pts[i - 1], p, 0.5)], holes, lim))

/** A hair bent by the field, or null when the field cannot bend it gracefully out of the counters (a hair is dropped). */
const bendHair = (pts: Pt[], f: Field, keep: Counter[], anchor: number) => {
  const moved = repel(pts, f, { anchor })
  return graceful(pts, moved) && !crosses(moved.slice(2), keep, 0.85) ? moved : null
}

/**
 * Grow one branch (and its children) from a parent ribbon at fraction u. `fld`: the counter field bends it (and later its
 * kids, threads and prongs) out of the counters. `keep`: counters it must not cross: when the field is off, or cannot
 * clear one, it turns to the other side or is dropped.
 */
const growBranch = (out: Out, parent: { pts: Pt[]; hw: number[]; L: number[] }, spec: BranchSpec, level: 1 | 2 | 3, style: Style, drive: number, letter: number, sizeRef: number, r: Rng, keep: Counter[] = [], turned = false, fld?: Field, gene?: Gene) => {
  const at = pointAt(parent.pts, parent.L, spec.u)
  // CPPN: the density field moves this branch's birth threshold, the curl field biases its curl (both continuous)
  const g = gene?.(at.p)
  const f = emerge(spec.birth, g ? clamp(drive + 0.4 * g[0], 0, 1) : drive, spec.thorn ? -0.15 : level === 1 ? 0.05 : 0.2, spec.thorn ? 0.5 : 0.7)
  if (f < 0.04) return
  const hwP = parent.hw[at.i] ?? parent.hw[parent.hw.length - 1]
  const base = scale(at.d, spec.fwd)
  const heading = angleOf(base) + spec.side * spec.angle
  const length = spec.len * (level === 1 ? sizeRef : parent.L[parent.L.length - 1]) * f * lerp(0.7, 1.25, style.grow)
  if (length < 6) return
  const hw0 = Math.max(HAIR * 1.6, hwP * spec.wf * (0.45 + 0.55 * f))
  const hook = spec.tip === 'hook' ? spec.hook * lerp(0.35, 1.3, style.hook) : spec.tip === 'needle' ? spec.hook * 0.15 : 0
  const cut = spec.tip === 'fork' ? 0.78 : 1
  const t = tendril({ start: at.p, heading, length: length * cut, hw0, hw1: spec.tip === 'fork' ? hw0 * 0.28 : HAIR, curl: (g ? spec.curl + 1.2 * g[1] : spec.curl) * cut, accel: spec.accel, hook, taper: spec.thorn ? 0.9 : 1.3 })
  const wobble = (pts: Pt[]) => (spec.thorn ? pts : tremor(pts, [2.4, 1.6, 1.1][level - 1] * (1 + style.chaos), [70, 58, 46][level - 1] * (0.9 + 0.2 * spec.birth), spec.birth * TAU, 20, t.hw, style.noise))
  const flip = () => !turned && growBranch(out, parent, { ...spec, side: (-spec.side) as 1 | -1, curl: -spec.curl, hook: -spec.hook }, level, style, drive, letter, sizeRef, r, keep, true, fld, gene)
  if (fld) {
    // field, then the tremor: the other order lets the field iron the tremor flat against the rims (straight runs)
    const moved = repel(t.pts, fld, { anchor: Math.max(10, hw0 * 2) })
    if (!graceful(t.pts, moved) || crosses(moved.slice(2), keep, 0.85)) return void flip()
    t.pts = wobble(moved)
  } else {
    if (keep.length && inside(t.pts.slice(2), keep)) return void flip()
    t.pts = wobble(t.pts)
  }
  out.ribbons.push({ ...t, level: spec.thorn ? 1 : level, kind: spec.thorn ? 'thorn' : 'branch', letter })
  // the bat-wing membrane fills the acute crotch; a small fillet rounds the obtuse side
  const bdir = dir(heading)
  const notch = hw0 * spec.notch
  const edge = scale(perp(base), spec.side * hwP * 0.85)
  out.blobs.push({ poly: membrane(at.p, base, bdir, hwP * 0.6 + notch * 1.2, hwP + notch * 1.4, 0.34, edge), level: 1, kind: 'membrane', letter })
  out.blobs.push({ poly: membrane(at.p, scale(base, -1), bdir, hwP * 0.4 + notch * 0.5, hwP + notch * 0.6, 0.45, edge), level: 1, kind: 'membrane', letter })
  const end = t.pts[t.pts.length - 1]
  const endDir = norm(sub(end, t.pts[t.pts.length - 2]))
  if (spec.tip === 'fork') {
    // 2–3 fine prongs splaying from the fork point
    spec.prongs.forEach((k, pi) => {
      const ph = angleOf(endDir) + k * rad(34)
      const pr = tendril({ start: end, heading: ph, length: length * 0.34 * (0.8 + 0.2 * pi), hw0: hw0 * 0.3, curl: k * 1.1, hook: spec.side * rad(70) * style.hook })
      const bp = fld ? bendHair(pr.pts, fld, keep, 6) : pr.pts
      if (!bp) return
      pr.pts = tremor(bp, 2, 40, k * 5, 10, pr.hw, style.noise)
      out.ribbons.push({ ...pr, level: 2, kind: 'branch', letter })
      out.tips.push(pr.pts[pr.pts.length - 1])
    })
  } else out.tips.push(end)
  if (spec.tip === 'thread' || level === 3) {
    const th = tendril({ start: end, heading: angleOf(endDir), length: length * r.range(0.55, 0.7), hw0: HAIR, hw1: HAIR * 0.6, wave: r.tri() * 0.9, waveFreq: 2.5, curl: spec.side * 0.8 })
    const tp = fld ? bendHair(th.pts, fld, keep, 4) : th.pts
    if (tp) {
      out.ribbons.push({ ...th, pts: tp, level: 3, kind: 'thread', letter })
      out.tips.push(tp[tp.length - 1])
    }
  }
  if (level < 3) {
    const child = { pts: t.pts, hw: t.hw, L: arcLengths(t.pts) }
    for (const k of spec.kids) growBranch(out, child, k, (level + 1) as 2 | 3, style, drive, letter, sizeRef, r, level === 1 || fld ? keep : [], false, fld, gene)
  }
}

type WhipSpec = { len: number; off: number; wave: number; freq: number; hookSign: 1 | -1; hook: number; fork: boolean; prongs: number[]; ext: number; fuzz: { u: number; len: number; side: 1 | -1; wave: number }[] }

export const organicPlan = (sk: Skel, ctx: PlanCtx, sizeRef = XH): LetterPlan => {
  const { style, index: letter, gene } = ctx
  const rng = stream(ctx.seed, 'organic', ctx.index, ctx.char, ctx.override?.seed ?? 0)
  const bones = shapeBones(sk, rng.fork('bones'), style)
  const hwBase = (style.weight * 1000) / 2
  const drive = style.grow

  // ends and their whips (drawn whether or not a connector takes the end, so topology never shifts)
  const ends: End[] = []
  const whips: { end: End; spec: WhipSpec; bone: Bone; lenMul: number; ha: number; ca?: 1 | -1; curl?: number; wave?: number }[] = []
  const exclusive = new Set<number>()
  bones.forEach((b, bi) => {
    if (b.closed) return
    ;(['a', 'b'] as const).forEach((side) => {
      if (b.bone[side] !== 'free') return
      const wr = rng.fork('whip', bi, side)
      const n = b.pts.length
      const p = side === 'a' ? b.pts[0] : b.pts[n - 1]
      const q = side === 'a' ? b.pts[Math.min(3, n - 1)] : b.pts[Math.max(0, n - 4)]
      const end: End = { id: ends.length + exclusive.size, p, d: norm(sub(p, q)), hw: side === 'a' ? b.hw[0] : b.hw[n - 1] }
      if ((side === 'a' ? b.bone.xa : b.bone.xb)) exclusive.add(end.id)
      else ends.push(end)
      whips.push({
        end,
        bone: b.bone,
        lenMul: (side === 'a' ? b.bone.la : b.bone.lb) ?? 1,
        ha: (side === 'a' ? b.bone.ha : b.bone.hb) ?? 0,
        ca: side === 'a' ? b.bone.ca : b.bone.cb,
        curl: side === 'a' ? b.bone.ka : b.bone.kb,
        wave: side === 'a' ? b.bone.wa : b.bone.wb,
        spec: {
          len: wr.range(5.5, 11), off: wr.tri() * 8, wave: wr.sign() * wr.range(0.4, 0.8), freq: wr.range(1.6, 2.4), hookSign: wr.sign(), hook: wr.range(100, 170),
          fork: wr.chance(0.38), prongs: [wr.range(-1, -0.4), wr.range(0.4, 1), wr.range(-0.25, 0.25)], ext: wr.range(0.35, 0.8),
          fuzz: Array.from({ length: wr.int(0, 1) }, () => ({ u: wr.range(0.55, 0.95), len: wr.range(40, 150), side: wr.sign(), wave: wr.tri() })),
        },
      })
    })
  })

  const geo: Out = { ribbons: [], blobs: [], tips: [] }
  bones.forEach((b) => geo.ribbons.push({ pts: b.pts, hw: b.hw, level: 0, kind: 'bone', letter }))
  bones.forEach((b, bi) => {
    if (b.closed) return
    ;(['a', 'b'] as const).forEach((side) => {
      if (b.bone[side] !== 'join') return
      const n = b.pts.length
      const j = side === 'a' ? b.pts[0] : b.pts[n - 1]
      const inward = norm(sub(side === 'a' ? b.pts[Math.min(6, n - 1)] : b.pts[Math.max(0, n - 7)], j))
      const hwB = side === 'a' ? b.hw[Math.min(6, n - 1)] : b.hw[Math.max(0, n - 7)]
      const host = bones.map((o, oi) => ({ o, oi, near: oi === bi ? undefined : nearestOn(o.pts, j) })).filter((x) => x.near).sort((x, y) => x.near!.d - y.near!.d)[0]
      if (!host || host.near!.d > host.o.hw[host.near!.i] * 2.5) return
      const td = tangents(host.o.pts)[host.near!.i]
      const hwH = host.o.hw[host.near!.i]
      for (const s of [1, -1]) {
        const pd = scale(td, s)
        const lift = scale(perp(pd), (cross(pd, inward) > 0 ? 1 : -1) * hwH * 0.8)
        geo.blobs.push({ poly: membrane(j, pd, inward, hwH * 0.5 + hwB * 2.2, hwH + hwB * 2.4, 0.4, lift), level: 1, kind: 'membrane', letter })
      }
    })
  })

  // counter field (off at 0): every counter (the s: its counters and apertures) is a zone; with it on, `keep` guards
  // all of them as the fallback, otherwise only the s's apertures, flip-or-drop
  const zones: Zone[] = style.field > 0 ? (sk.open?.length ? sk.open : sk.counters).map((z) => ({ ...z, own: sk.counters.findIndex((c) => c.c.x === z.c.x && c.c.y === z.c.y) })) : []
  const fld: Field | undefined = zones.length ? { zones, strength: style.field, reach: Math.max(0.05, style.reach) } : undefined
  const keep: Counter[] = fld ? zones : sk.open ?? []

  // secondary + tertiary branches (topology per seed; grow scales and gives birth)
  bones.forEach((b, bi) => {
    const br = rng.fork('branches', bi)
    const n1 = clamp(Math.round((b.L / 150) * br.range(0.75, 1.3) * (b.bone.br ?? 1)), 1, 6)
    const parent = { pts: b.pts, hw: b.hw, L: arcLengths(b.pts) }
    for (let k = 0; k < n1; k++) {
      const spec = branchSpec(br, 0, style, br.chance(0.2))
      spec.u = lerp(0.12, 0.88, (k + br.range(0.15, 0.85)) / n1)
      // grow toward a free end when there is one
      if (!b.closed && b.bone.a !== b.bone.b) spec.fwd = br.chance(0.72) === (b.bone.b === 'free') ? 1 : -1
      const mirror = br.chance(style.symmetry)
      // with the CPPN on, each branch grows from its own substream: one born or dropped does not re-roll the next ones
      growBranch(geo, parent, spec, 1, style, drive, letter, sizeRef, gene ? br.fork('grow', k) : br, keep, false, fld, gene)
      if (mirror) growBranch(geo, parent, { ...spec, side: (-spec.side) as 1 | -1, curl: -spec.curl, hook: -spec.hook, birth: spec.birth * 0.9 }, 1, style, drive, letter, sizeRef, gene ? br.fork('grow', k, 'mirror') : br, keep, false, fld, gene)
    }
  })

  // cobwebs across the counters, anchored on the stroke edges facing them; a tangle only at the focal hubs
  const nr = rng.fork('nests')
  const edgeAnchors = (c: Pt) =>
    geo.ribbons.filter((r) => (r.kind === 'bone' || r.kind === 'branch') && r.level <= 1).flatMap((r) => {
      const t = tangents(r.pts)
      return r.pts.filter((_, i) => i % 3 === 0).map((p, j) => {
        const i = j * 3, n = perp(t[i])
        return add(p, scale(n, (n.x * (c.x - p.x) + n.y * (c.y - p.y) > 0 ? 1 : -1) * r.hw[i] * 0.85))
      })
    })
  const webDrive = style.grow * 0.55 + style.web * 0.75 - 0.15
  let spun: Species | undefined
  sk.counters.forEach((c, ci) => {
    const cr = nr.fork(ci)
    const focal = cr() < 0.2 + 0.3 * style.web
    const from = geo.ribbons.length
    if (webDrive > 0.2 && style.silk > 0) {
      // grown webs: the counter's real contour picks the species (an empty counter is one of them); each web gets its
      // own age around `silk`
      const sr = cr.fork('silk')
      spun = spin(geo, c, readCounter(c, geo.ribbons.filter((r) => r.kind === 'bone')), sr, letter, style.web, clamp(style.silk + sr.tri() * 0.25, 0, 1), fld, ci, spun, gene?.(c.c)[2])
    } else if (webDrive > 0.2 && cr() < 0.5 + 0.35 * style.web) {
      const hub = cobweb(geo.ribbons, c.c, c.rx, c.ry, edgeAnchors(c.c), cr.fork('web'), letter, style.web)
      if (focal) nest(geo.ribbons, hub, c.rx * 0.45, c.ry * 0.45, cr.fork('tangle'), webDrive, letter, Math.round(lerp(3, 9, style.web)))
    }
    // the field keeps a recipe web and nest out of the letter's other counters and apertures (grown webs do it as they
    // relax); spoke anchors stay on the stroke
    for (let k = from; k < geo.ribbons.length; k++) {
      const w = geo.ribbons[k]
      w.web = true
      if (fld && style.silk === 0) w.pts = repel(w.pts, fld, { skip: ci, weight: (_, i) => (w.pts.length === 2 && i === 1 ? 0 : 1) })
    }
  })

  // drips and stalactites under the horizontal runs
  const dr = rng.fork('drips')
  bones.forEach((b, bi) => {
    const r = dr.fork(bi)
    const t = tangents(b.pts)
    const L = arcLengths(b.pts)
    const cands = b.pts.map((_, i) => i).filter((i) => Math.abs(t[i].x) > 0.8 && L[i] / b.L > 0.15 && L[i] / b.L < 0.85)
    const want = r(), pick = r(), len = r.range(60, 210), bulb = r.range(11, 24), wob = r.tri(), birth = r(), hairs = r.int(2, 5)
    const hairSeeds = Array.from({ length: hairs }, () => ({ o: r.tri(), len: r.range(30, 150), w: r.tri() }))
    if (!cands.length || want > style.drip * 0.9) return
    const i = cands[Math.floor(pick * cands.length)]
    const f = emerge(birth, gene ? clamp(drive + 0.4 * gene(b.pts[i])[0], 0, 1) : drive, 0.1, 0.6)
    if (f < 0.05) return
    const top = add(b.pts[i], { x: 0, y: b.hw[i] * 0.7 })
    const ped = tendril({ start: top, heading: rad(90 + wob * 10), length: len * f, hw0: Math.max(HAIR * 2, b.hw[i] * 0.3), hw1: HAIR * 1.6, wave: wob * 0.2 })
    ped.pts = tremor(ped.pts, 3, 40, wob * 3, 10, ped.hw, style.noise)
    geo.ribbons.push({ ...ped, level: 2, kind: 'drip', letter })
    const tip = ped.pts[ped.pts.length - 1]
    geo.blobs.push({ poly: teardrop(sub(tip, { x: 0, y: bulb * 1.2 }), add(tip, { x: 0, y: bulb * 2 * f }), bulb * f), level: 1, kind: 'bulb', letter })
    hairSeeds.forEach((h, hi) => {
      const j = cands[Math.min(cands.length - 1, Math.max(0, Math.floor((pick + h.o * 0.2) * cands.length)))]
      if (j === i && hi === 0) return
      const s = tendril({ start: add(b.pts[j], { x: 0, y: b.hw[j] * 0.6 }), heading: rad(90 + h.w * 14), length: h.len * f, hw0: HAIR * 1.3, hw1: HAIR * 0.5, wave: h.w * 0.4, waveFreq: 3 })
      geo.ribbons.push({ ...s, level: 3, kind: 'thread', letter })
    })
  })

  for (const d of sk.dots ?? []) geo.blobs.push({ poly: circle(d.c, d.r * (style.weight / 0.12) ** 0.5, 20), level: 0, kind: 'dot', letter })

  const body = bones.flatMap((b) => b.pts.filter((_, i) => i % 6 === 0))
  const ys = bones.flatMap((b) => b.pts.map((p) => p.y))
  return {
    char: ctx.char,
    advance: sk.adv,
    ascent: Math.max(XH, -Math.min(...ys)),
    descent: Math.max(0, Math.max(...ys)),
    ends,
    body,
    hw: hwBase,
    zones: sk.open?.length ? sk.open : sk.counters,
    build: (consumed): LetterGeometry => {
      const ribbons = [...geo.ribbons]
      for (const w of whips) {
        if (consumed.has(w.end.id)) continue
        const s = w.spec
        const L = 2 * hwBase * s.len * lerp(0.4, 1.5, style.whip) * w.lenMul
        const sign = w.ca ?? s.hookSign
        const heading = angleOf(w.end.d) + rad(w.ha + s.off * style.chaos)
        const cut = s.fork ? 0.82 : 1
        const curl = w.curl ?? sign * 0.55
        const t = tendril({ start: w.end.p, heading, length: L * cut, hw0: w.end.hw, hw1: s.fork ? w.end.hw * 0.1 : HAIR, wave: w.wave ?? s.wave, waveFreq: s.freq, curl: gene ? curl + 0.8 * gene(w.end.p)[1] : curl, accel: 1.4, hook: s.fork ? 0 : sign * rad(s.hook) * lerp(0.35, 1.4, style.hook), taper: 1.8, step: 5 })
        t.pts = tremor(t.pts, 2.4 + 1.2 * style.chaos, 50 + 8 * s.freq, s.off, 10, t.hw, style.noise)
        ribbons.push({ ...t, level: 0, kind: 'whip', letter })
        const tl = arcLengths(t.pts)
        const e = t.pts[t.pts.length - 1], ed = norm(sub(e, t.pts[t.pts.length - 2]))
        if (s.fork)
          // a recurved claw: prongs splay, then curl back
          s.prongs.forEach((k) => {
            const pr = tendril({ start: e, heading: angleOf(ed) + k * rad(34), length: L * 0.24, hw0: w.end.hw * 0.1, curl: k * 1.2, hook: sign * rad(80) * style.hook, taper: 1.6 })
            const bp = fld ? bendHair(pr.pts, fld, keep, 6) : pr.pts
            if (bp) ribbons.push({ ...pr, pts: tremor(bp, 2, 40, k * 5, 10, pr.hw, style.noise), level: 2, kind: 'branch', letter })
          })
        else {
          // the hairline runs on past the claw, well beyond the letter's block
          const ex = tendril({ start: e, heading: angleOf(ed), length: L * s.ext * lerp(0.5, 1.2, style.whip), hw0: HAIR * 1.1, hw1: HAIR * 0.45, curl: -sign * 0.5, wave: s.wave * 0.3, waveFreq: 1.2 })
          const xp = fld ? bendHair(ex.pts, fld, keep, 4) : ex.pts
          if (xp) ribbons.push({ ...ex, pts: xp, level: 3, kind: 'thread', letter })
        }
        for (const fz of s.fuzz) {
          const at = pointAt(t.pts, tl, fz.u)
          const fl = fz.len * smoothstep(0.1, 0.6, style.grow)
          if (fl < 8) continue
          const h = tendril({ start: at.p, heading: angleOf(at.d) + fz.side * rad(35), length: fl, hw0: HAIR, hw1: HAIR * 0.5, wave: fz.wave, waveFreq: 3, curl: fz.side * 0.6 })
          const hp = fld ? bendHair(h.pts, fld, keep, 4) : h.pts
          if (hp) ribbons.push({ ...h, pts: hp, level: 3, kind: 'thread', letter })
        }
      }
      // CPPN: each stroke's hatch phase from the field at its middle
      const phased = (r: Ribbon): Ribbon => (gene && r.phase === undefined ? { ...r, phase: 0.5 + 0.5 * gene(r.pts[r.pts.length >> 1])[3] } : r)
      return { ribbons: gene ? ribbons.map(phased) : ribbons, blobs: geo.blobs, fills: [] }
    },
  }
}
