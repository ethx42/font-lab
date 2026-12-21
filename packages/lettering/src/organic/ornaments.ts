/** Composition-level ornaments (analysis §4): bilateral micro-sigils floating in the negative space, and the drop under the last letter. */
import { type Blob, type Ribbon, HAIR, circle, tendril, tremor } from '../brush'
import { type Box, type Pt, P, add, angleOf, norm, perp, scale, smoothstep, spline, sub } from '../geom'
import type { Rng } from '../rng'

const rad = (d: number) => (d * Math.PI) / 180
const mirrorX = (cx: number) => (p: Pt): Pt => ({ x: 2 * cx - p.x, y: p.y })

/** A small symmetric rune: a tapered stem, 1–3 mirrored pairs of hooked strokes, mirrored dots. */
export const sigil = (c: Pt, size: number, r: Rng): { ribbons: Ribbon[]; blobs: Blob[] } => {
  const ribbons: Ribbon[] = []
  const blobs: Blob[] = []
  const hw = size * r.range(0.035, 0.055)
  const stem = spline([P(c.x, c.y - size * 0.55), P(c.x + size * 0.02 * r.tri(), c.y), P(c.x, c.y + size * 0.5)], 3)
  ribbons.push({ pts: stem, hw: stem.map((_, i) => HAIR + hw * Math.max(0, Math.sin((Math.PI * i) / (stem.length - 1))) ** 0.7), level: 1, kind: 'sigil', letter: -1 })
  const pairs = r.int(1, 3)
  const mirror = mirrorX(c.x)
  for (let k = 0; k < pairs; k++) {
    const y = c.y + size * r.range(-0.4, 0.35)
    const h = rad(r.range(-60, 40))
    const t = tendril({ start: P(c.x, y), heading: h, length: size * r.range(0.25, 0.5), hw0: hw * 0.8, curl: r.range(-1.6, 1.6), hook: rad(r.range(40, 110)) * r.sign() })
    ribbons.push({ ...t, level: 1, kind: 'sigil', letter: -1 }, { pts: t.pts.map(mirror), hw: t.hw, level: 1, kind: 'sigil', letter: -1 })
  }
  const dy = size * r.range(-0.3, 0.3), dx = size * r.range(0.18, 0.4)
  blobs.push({ poly: circle(P(c.x - dx, c.y + dy), hw * 1.3, 12), level: 1, kind: 'dot', letter: -1 }, { poly: circle(P(c.x + dx, c.y + dy), hw * 1.3, 12), level: 1, kind: 'dot', letter: -1 })
  blobs.push({ poly: circle(P(c.x, c.y - size * 0.72), hw * 1.1, 12), level: 1, kind: 'dot', letter: -1 })
  return { ribbons, blobs }
}

/** Sigils in the negative space: one cluster at the top-left; in emblem mode (high symmetry) mirrored pairs around the axis. */
export const placeSigils = (box: Box, count: number, size: number, symmetry: number, r: Rng) => {
  const out: { ribbons: Ribbon[]; blobs: Blob[] } = { ribbons: [], blobs: [] }
  const cx = (box.x0 + box.x1) / 2
  const emblem = symmetry > 0.66
  for (let k = 0; k < count; k++) {
    const sr = r.fork('sigil', k)
    const s = size * sr.range(0.7, 1.15)
    if (emblem) {
      // pairs are exact mirror twins about the axis; an odd one out crowns the axis
      if (k % 2) continue
      const pairIdx = k / 2, pr = r.fork('sigil-pair', pairIdx), ps = size * pr.range(0.7, 1.15)
      const spread = k + 1 < count ? (box.x1 - box.x0) * (0.18 + 0.16 * pairIdx) : 0
      const g = sigil(P(cx - spread, box.y0 - ps * (0.7 + 0.5 * (pairIdx % 2))), ps, pr)
      out.ribbons.push(...g.ribbons)
      out.blobs.push(...g.blobs)
      if (!spread) continue
      const mx = (q: Pt) => P(2 * cx - q.x, q.y)
      out.ribbons.push(...g.ribbons.map((rb) => ({ ...rb, pts: rb.pts.map(mx).reverse(), hw: rb.hw.slice().reverse() })))
      out.blobs.push(...g.blobs.map((bl) => ({ ...bl, poly: bl.poly.map(mx).reverse() })))
      continue
    }
    const at = P(box.x0 + size * sr.range(-0.2, 1.4) + k * size * 0.9, box.y0 - size * sr.range(0.2, 0.9))
    const g = sigil(at, s, sr)
    out.ribbons.push(...g.ribbons)
    out.blobs.push(...g.blobs)
  }
  return out
}

/**
 * Drop hanging under the last letter: a tapering stalk, then a small filled teardrop. The neck bends to one side under
 * tension and one flank is fuller than the other, so it reads as a drop of matter, not a geometric ellipse.
 */
export const hangingDrop = (anchor: Pt, size: number, r: Rng, noise = 0): { ribbons: Ribbon[]; blobs: Blob[] } => {
  const R = size * r.range(0.07, 0.095)
  const stalk = tendril({ start: anchor, heading: rad(90 + r.tri() * 14), length: size * r.range(0.25, 0.42), hw0: size * 0.022, hw1: R * 0.16, wave: r.sign() * r.range(0.2, 0.4), waveFreq: 2 })
  stalk.pts = tremor(stalk.pts, 2.5, 44, r() * 6.3, 10, undefined, noise)
  const top = stalk.pts[stalk.pts.length - 1]
  const d = norm(sub(top, stalk.pts[Math.max(0, stalk.pts.length - 4)]))
  const lean = r.sign() * r.range(0.5, 0.9), skew = -Math.sign(lean) * r.range(0.12, 0.25)
  const len = R * 3.3, n = 24
  const centre = (t: number) => add(add(top, scale(d, len * t)), scale(perp(d), lean * R * t * t))
  // neck → swelling body → round bottom (the last 30 % is a quarter circle of radius R)
  const w = (t: number) => (t < 0.7 ? R * (0.16 + 0.84 * smoothstep(0.1, 0.7, t) ** 1.5) : R * Math.sqrt(Math.max(0, 1 - ((t - 0.7) / 0.3) ** 2)))
  const side = (s: 1 | -1) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n
      const tg = norm(sub(centre(Math.min(1, t + 0.01)), centre(Math.max(0, t - 0.01))))
      return add(centre(t), scale(perp(tg), s * w(t) * (1 + s * skew)))
    })
  return {
    ribbons: [{ ...stalk, level: 1, kind: 'drip', letter: -1 }],
    blobs: [{ poly: [...side(1), ...side(-1).reverse()], level: 1, kind: 'bulb', letter: -1 }],
  }
}
