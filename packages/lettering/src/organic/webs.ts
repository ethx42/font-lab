/** Hairline webs (analysis §4): taut cobwebs strung across counters, and the sparse tangles at their focal hubs. */
import { type Ribbon, HAIR } from '../brush'
import { type Pt, add, angleOf, dir, dist, lerp, scale, smoothstep, sub, TAU } from '../geom'
import type { Rng } from '../rng'

/** A tangle of hairline random walks inside an ellipse (analysis §4 "nidos"). */
export const nest = (out: Ribbon[], c: Pt, rx: number, ry: number, r: Rng, drive: number, letter: number, count: number) => {
  for (let k = 0; k < count; k++) {
    const fr = r.fork('fil', k)
    const birth = fr()
    const f = smoothstep(birth * 0.8, birth * 0.8 + 0.2, drive)
    const a0 = fr.range(0, TAU), rr = Math.sqrt(fr()) * 0.4
    let p = add(c, { x: Math.cos(a0) * rx * rr, y: Math.sin(a0) * ry * rr })
    let h = fr.range(0, TAU)
    const steps = Math.round(fr.range(16, 44) * f)
    if (steps < 4) continue
    const stepLen = Math.max(2.5, (rx + ry) * 0.024)
    const w1 = fr.range(0.8, 2.4), w2 = fr.range(1.2, 3), ph = fr.range(0, TAU), turn = fr.range(0.3, 0.8) * fr.sign()
    const pts: Pt[] = [p]
    for (let i = 1; i < steps; i++) {
      h += turn * Math.sin(i / w1 + ph) * 0.6 + Math.sin(i / w2) * 0.25
      const q = { x: (p.x - c.x) / rx, y: (p.y - c.y) / ry }
      if (q.x * q.x + q.y * q.y > 0.2) {
        const toC = angleOf(sub(c, p))
        h += Math.atan2(Math.sin(toC - h), Math.cos(toC - h)) * 0.45
      }
      p = add(p, scale(dir(h), stepLen))
      pts.push(p)
    }
    const wmax = HAIR * fr.range(0.35, 0.9)
    out.push({ pts, hw: pts.map((_, i) => 0.35 + wmax * Math.max(0, Math.sin((Math.PI * i) / (pts.length - 1))) ** 0.6), level: 3, kind: 'nest', letter })
  }
}

/**
 * Orb web across a counter, as in the reference: taut and radial, sparse. Straight spokes from a hub to anchors on the
 * stroke edges around it, then 3–5 concentric capture rings whose segments between neighbouring spokes are shallow
 * catenaries sagging toward the hub. Open counters only find anchors on their closed sides, so their orb stays partial
 * (no ring bridges a gap wider than ~110°). Returns the hub.
 */
export const cobweb = (out: Ribbon[], c: Pt, rx: number, ry: number, anchors: Pt[], r: Rng, letter: number, web: number) => {
  const lo = Math.min(rx, ry) * 0.45, hi = Math.max(rx, ry) * 1.7
  const hub = add(c, { x: r.tri() * rx * 0.2, y: r.tri() * ry * 0.2 })
  const near = anchors.filter((p) => {
    const d = dist(p, hub)
    return d > lo && d < hi
  })
  if (near.length < 4) return hub
  const ang = (p: Pt) => angleOf(sub(p, hub))
  const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
  const k = Math.round(lerp(5, 8, web)), a0 = r.range(0, TAU)
  // one spoke per sector, to the anchor closest to the sector's direction
  const spokes = Array.from({ length: k }, (_, i) => {
    const th = a0 + (TAU * (i + r.tri() * 0.25)) / k
    let best: Pt | null = null, bd = Math.PI / k
    for (const p of near) {
      const da = Math.abs(wrap(ang(p) - th))
      if (da < bd) (best = p), (bd = da)
    }
    return best
  }).filter((p): p is Pt => !!p).sort((a, b) => ang(a) - ang(b))
  if (spokes.length < 3) return hub
  for (const p of spokes) out.push({ pts: [hub, p], hw: [HAIR * 0.5, HAIR * 0.5], level: 3, kind: 'thread', letter })
  const rings = Math.round(lerp(3, 5, web))
  for (let q = 1; q <= rings; q++) {
    const f = (q / (rings + 0.7)) * r.range(0.96, 1.04)
    let run: Pt[] = []
    const flush = () => {
      if (run.length > 1) out.push({ pts: run, hw: run.map(() => HAIR * 0.38), level: 3, kind: 'thread', letter })
      run = []
    }
    for (let i = 0; i < spokes.length; i++) {
      const p = spokes[i], nx = spokes[(i + 1) % spokes.length]
      const gap = ang(nx) - ang(p) + (i === spokes.length - 1 ? TAU : 0)
      if (gap > 1.92) {
        flush()
        continue
      }
      const a = add(hub, scale(sub(p, hub), f)), b = add(hub, scale(sub(nx, hub), f))
      const toHub = sub(hub, scale(add(a, b), 0.5))
      const seg = Array.from({ length: 7 }, (_, j) => {
        const t = j / 6
        return add(add(a, scale(sub(b, a), t)), scale(toHub, 0.64 * t * (1 - t)))
      })
      run.push(...(run.length ? seg.slice(1) : seg))
    }
    flush()
  }
  return hub
}
