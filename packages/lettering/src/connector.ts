/**
 * Connector solver: for each pair of neighbouring letters in a word, pick the free ends that face each other along
 * the baseline and grow the connection. Low interlock: one tendon bridge with a waist. Higher: two whips that cross
 * mid-gap, overshoot onto the other letter and hook around it (analysis §5: whips of neighbours interlock).
 * A chosen end suppresses that letter's own whip; the connector starts at the same point with the same width.
 */
import { type Blob, type Ribbon, HAIR, membrane, tendril, tremor } from './brush'
import { type Pt, add, angleOf, arcLengths, dist, dot, lerp, norm, perp, mix, resample, scale, sub } from './geom'
import { stream } from './rng'
import type { Style } from './schema'

export type WorldEnd = { id: number; p: Pt; d: Pt; hw: number; synthetic?: boolean }
export type ConnLetter = { index: number; word: number; ends: WorldEnd[]; body: Pt[]; hw: number; center: Pt; key: number }
export type Connection = { from: number; to: number; a: WorldEnd; b: WorldEnd; kind: 'bridge' | 'claws' | 'touch' }

const rad = (d: number) => (d * Math.PI) / 180

const hermite = (p0: Pt, m0: Pt, p1: Pt, m1: Pt, n: number): Pt[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, t2 = t * t, t3 = t2 * t
    const h00 = 2 * t3 - 3 * t2 + 1, h10 = t3 - 2 * t2 + t, h01 = -2 * t3 + 3 * t2, h11 = t3 - t2
    return { x: h00 * p0.x + h10 * m0.x + h01 * p1.x + h11 * m1.x, y: h00 * p0.y + h10 * m0.y + h01 * p1.y + h11 * m1.y }
  })

/** Choose the facing pair of ends (or body anchors when a letter has none that face). */
export const pickEnds = (L: ConnLetter, R: ConnLetter, used: Set<string>, size: number): [WorldEnd, WorldEnd] => {
  const T = norm(sub(R.center, L.center))
  let best: [WorldEnd, WorldEnd] | undefined
  let bestCost = 4.2
  // exits sit on the right of the left letter, entries on the left of the right one; both should face the gap
  const side = (p: Pt, c: Pt) => Math.max(-1, Math.min(1, dot(sub(p, c), T) / (0.45 * size)))
  for (const a of L.ends) {
    if (used.has(`${L.index}:${a.id}`)) continue
    const fa = dot(a.d, T), sa = side(a.p, L.center)
    if (fa < -0.35 || sa < -0.2) continue
    for (const b of R.ends) {
      if (used.has(`${R.index}:${b.id}`)) continue
      const fb = dot(b.d, scale(T, -1)), sb = -side(b.p, R.center)
      if (fb < -0.35 || sb < -0.2) continue
      const cost = dist(a.p, b.p) / size + 0.7 * (1 - fa) + 0.7 * (1 - fb) + 0.8 * (1 - sa) + 0.8 * (1 - sb)
      if (cost < bestCost) (bestCost = cost), (best = [a, b])
    }
  }
  if (best) return best
  const far = (pts: Pt[], s: number) => pts.reduce((m, p) => (dot(p, T) * s > dot(m, T) * s ? p : m), pts[0])
  return [
    { id: -1, p: far(L.body, 1), d: T, hw: L.hw * 0.55, synthetic: true },
    { id: -1, p: far(R.body, -1), d: scale(T, -1), hw: R.hw * 0.55, synthetic: true },
  ]
}

/** Width along a polyline: from w0 at the start to a hair at the end. */
const taperAlong = (pts: Pt[], w0: number, power = 1.3) => {
  const L = arcLengths(pts)
  const total = L[L.length - 1] || 1
  return L.map((s) => HAIR + (w0 - HAIR) * Math.pow(1 - s / total, power))
}

const claw = (from: WorldEnd, toward: Pt, T: Pt, side: number, D: number, interlock: number, hookAmt: number, r: () => number, noise = 0) => {
  const over = lerp(0.18, 0.62, interlock) * D
  const lift = lerp(0.16, 0.4, interlock) * D * (0.85 + 0.3 * r())
  const target = add(add(toward, scale(T, over)), scale(perp(T), side * lift))
  const body = hermite(from.p, scale(from.d, D * 0.9), target, scale(T, D * 0.7), Math.max(12, Math.round(D / 8)))
  const end = body[body.length - 1]
  // the hook turns back toward the baseline, around the other letter's stroke
  const hook = tendril({ start: end, heading: angleOf(T), length: D * lerp(0.25, 0.5, interlock), hw0: 1, curl: -side * rad(hookAmt), accel: 1.4 })
  const pts = alive([...body, ...hook.pts.slice(1)], side * D * 0.07, r() * 6.3, noise)
  return { pts, hw: taperAlong(pts, from.hw, 1.25) }
}

/** A bow over the whole connection plus the brush's living tremor: a bridge never reads as a ruled line (§8). */
const alive = (raw: Pt[], bow: number, phase: number, noise = 0) => {
  // hermite samples are even in t, not in length: resample so the tremor can bend every long segment, then relax
  // the kink a claw can have where it leaves a letter end at an angle
  let pts = resample(raw, 6)
  for (let it = 0; it < 6; it++) pts = pts.map((p, i) => (i === 0 || i === pts.length - 1 ? p : mix(p, mix(pts[i - 1], pts[i + 1], 0.5), 0.5)))
  const L = arcLengths(pts)
  return tremor(tremor(pts, bow, 2 * L[L.length - 1], 0, 30), 4, 62, phase, 20, undefined, noise)
}

export const connect = (letters: ConnLetter[], style: Style, seed: number, size: number) => {
  const ribbons: Ribbon[] = []
  const blobs: Blob[] = []
  const consumed = new Map<number, Set<number>>()
  const connections: Connection[] = []
  const used = new Set<string>()
  for (let k = 0; k + 1 < letters.length; k++) {
    const L = letters[k], R = letters[k + 1]
    if (L.word !== R.word) continue
    const [a, b] = pickEnds(L, R, used, size)
    const D = dist(a.p, b.p)
    const r = stream(seed, 'connector', L.index, R.index, L.key, R.key)
    const side = r.sign(), hookAmt = r.range(110, 210) * lerp(0.5, 1.1, style.hook), bend = r.tri()
    if (!a.synthetic) used.add(`${L.index}:${a.id}`), (consumed.get(L.index) ?? consumed.set(L.index, new Set()).get(L.index)!).add(a.id)
    if (!b.synthetic) used.add(`${R.index}:${b.id}`), (consumed.get(R.index) ?? consumed.set(R.index, new Set()).get(R.index)!).add(b.id)
    if (D < (a.hw + b.hw) * 0.7) {
      connections.push({ from: L.index, to: R.index, a, b, kind: 'touch' })
      continue
    }
    const T = norm(sub(b.p, a.p))
    if (style.interlock < 1 / 3) {
      const n = Math.max(10, Math.round(D / 8))
      const sag = scale(perp(T), bend * D * 0.25)
      const pts = alive(hermite(a.p, add(scale(a.d, D * 1.1), sag), b.p, add(scale(b.d, -D * 1.1), sag), n), side * D * 0.05, r() * 6.3, style.noise)
      const hw = pts.map((_, i) => {
        const u = i / (pts.length - 1)
        return Math.max(HAIR * 2, lerp(a.hw, b.hw, u) * (1 - (0.62 - style.interlock) * Math.pow(Math.max(0, Math.sin(Math.PI * u)), 1.2)))
      })
      ribbons.push({ pts, hw, level: 0, kind: 'connector', letter: -1 })
      for (const [e, d] of [[a, a.d], [b, b.d]] as const)
        blobs.push({ poly: membrane(e.p, scale(perp(d), side), d, e.hw * 2.2, e.hw * 2.6, 0.45), level: 1, kind: 'membrane', letter: -1 })
      connections.push({ from: L.index, to: R.index, a, b, kind: 'bridge' })
      continue
    }
    const ca = claw(a, b.p, T, side, D, style.interlock, hookAmt, r, style.noise)
    const cb = claw(b, a.p, scale(T, -1), -side, D, style.interlock, hookAmt * 0.85, r, style.noise)
    ribbons.push({ ...ca, level: 0, kind: 'connector', letter: -1 }, { ...cb, level: 0, kind: 'connector', letter: -1 })
    connections.push({ from: L.index, to: R.index, a, b, kind: 'claws' })
  }
  return { ribbons, blobs, consumed, connections }
}
