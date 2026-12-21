/**
 * What an organic child looks like, measured on its scene at a coarse cell (a fourteenth of a letter's height): its ink, how far
 * growth reaches above and below the letters and how far it spreads past their ends, its tilt, how much of it is web, and its
 * silhouette at tile size. Also how far each letter is swallowed: the share of the ring around its bones that ornament fills.
 */
import type { Pt } from '../geom'
import type { Scene } from '../types'

const THUMB = { w: 64, h: 24 }
const MAX_CELLS = 160_000

export type OrganicGauge = {
  /** ink area over the letters' (letter height² per letter) */
  ink: number
  /** height of the ink (3rd to 97th percentile) over the bones' */
  reach: number
  /** width of the ink (same) over the bones' */
  spread: number
  /** slope of the ornament's mass (y over x, y down) */
  tilt: number
  /** share of the ink that is web, threads and nests */
  web: number
  thumb: Float32Array
  /** per drawn letter: share of the ring around its bones that heavy ornament fills (strokes nearly as thick as its own,
   * membranes, bulbs: thin web and silk leave a letter readable) */
  swallowed: number[]
  /** share of the letters' own boxes that heavy ink fills (their strokes, heavy ornament): near 1 the word is one blot, its
   * counters and gaps shut */
  shut: number
}

const pct = (xs: number[], q: number) => xs[Math.min(xs.length - 1, Math.max(0, Math.round(q * (xs.length - 1))))]

export const organicGauge = (scene: Scene): OrganicGauge => {
  const heights = scene.letters.map((l) => l.box.y1 - l.box.y0).filter((h) => h > 0).sort((a, b) => a - b)
  const H = heights.length ? pct(heights, 0.5) : scene.height / 4
  const b = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity }
  const grow = (p: Pt, r = 0) => ((b.x0 = Math.min(b.x0, p.x - r)), (b.y0 = Math.min(b.y0, p.y - r)), (b.x1 = Math.max(b.x1, p.x + r)), (b.y1 = Math.max(b.y1, p.y + r)))
  for (const r of scene.ribbons) r.pts.forEach((p, i) => grow(p, r.hw[i]))
  for (const bl of scene.blobs) bl.poly.forEach((p) => grow(p))
  if (!(b.x1 > b.x0)) return { ink: 1e-3, reach: 1, spread: 1, tilt: 0, web: 0, thumb: new Float32Array(THUMB.w * THUMB.h), swallowed: [], shut: 0 }
  let cell = H / 14
  while (((b.x1 - b.x0) / cell + 3) * ((b.y1 - b.y0) / cell + 3) > MAX_CELLS) cell *= 1.25
  const W = Math.ceil((b.x1 - b.x0) / cell) + 3, Hc = Math.ceil((b.y1 - b.y0) / cell) + 3, ox = b.x0 - cell, oy = b.y0 - cell
  // per cell: the letter whose bones cover it (+1), and whether ornament, heavy ornament or web covers it
  const bone = new Int16Array(W * Hc), orn = new Uint8Array(W * Hc), heavy = new Uint8Array(W * Hc), web = new Uint8Array(W * Hc)
  const boneHw = scene.ribbons.filter((r) => r.kind === 'bone').flatMap((r) => r.hw).sort((a, c) => a - c), thick = 0.45 * (boneHw.length ? pct(boneHw, 0.5) : 0)
  const disc = (into: (i: number) => void, p: Pt, r: number) => {
    const cx = (p.x - ox) / cell, cy = (p.y - oy) / cell, rc = r / cell
    for (let y = Math.max(0, Math.floor(cy - rc)); y <= Math.min(Hc - 1, Math.floor(cy + rc)); y++)
      for (let x = Math.max(0, Math.floor(cx - rc)); x <= Math.min(W - 1, Math.floor(cx + rc)); x++) into(y * W + x)
  }
  // a stroke: each point's disc, with the gaps between far apart points filled
  const stroke = (pts: Pt[], hw: number[], into: (i: number, w: number) => void) => {
    for (let i = 0; i < pts.length; i++) {
      const at = (k: number) => into(k, hw[i])
      disc(at, pts[i], hw[i])
      if (i) {
        const a = pts[i - 1], d = Math.hypot(pts[i].x - a.x, pts[i].y - a.y), n = Math.floor(d / cell)
        for (let k = 1; k <= n; k++) disc(at, { x: a.x + ((pts[i].x - a.x) * k) / (n + 1), y: a.y + ((pts[i].y - a.y) * k) / (n + 1) }, hw[i])
      }
    }
  }
  const poly = (pts: Pt[], into: (i: number) => void) => {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
    for (const p of pts) (x0 = Math.min(x0, p.x)), (y0 = Math.min(y0, p.y)), (x1 = Math.max(x1, p.x)), (y1 = Math.max(y1, p.y))
    const c0 = Math.floor((x0 - ox) / cell), c1 = Math.floor((x1 - ox) / cell), r0 = Math.floor((y0 - oy) / cell), r1 = Math.floor((y1 - oy) / cell)
    if (c0 === c1 && r0 === r1) return into(r0 * W + c0)
    for (let y = r0; y <= r1; y++) for (let x = c0; x <= c1; x++) {
      const px = ox + (x + 0.5) * cell, py = oy + (y + 0.5) * cell
      let inside = false
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const a = pts[i], c = pts[j]
        if (a.y > py !== c.y > py && px < ((c.x - a.x) * (py - a.y)) / (c.y - a.y) + a.x) inside = !inside
      }
      if (inside) into(y * W + x)
    }
  }
  for (const r of scene.ribbons) {
    if (r.kind === 'bone') stroke(r.pts, r.hw, (i) => (bone[i] = r.letter + 1))
    else if (r.web || r.kind === 'thread' || r.kind === 'nest') stroke(r.pts, r.hw, (i) => ((orn[i] = 1), (web[i] = 1)))
    else stroke(r.pts, r.hw, (i, w) => ((orn[i] = 1), w >= thick && (heavy[i] = 1)))
  }
  for (const bl of scene.blobs) poly(bl.poly, bl.kind === 'dot' ? (i) => (bone[i] = bl.letter + 1) : bl.web ? (i) => ((orn[i] = 1), (web[i] = 1)) : (i) => ((orn[i] = 1), (heavy[i] = 1)))

  const xs: number[] = [], ys: number[] = []
  let ink = 0, webs = 0, ornN = 0, mx = 0, my = 0
  const bb = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity }
  for (let y = 0; y < Hc; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x
    if (bone[i]) (bb.x0 = Math.min(bb.x0, x)), (bb.y0 = Math.min(bb.y0, y)), (bb.x1 = Math.max(bb.x1, x)), (bb.y1 = Math.max(bb.y1, y))
    if (!bone[i] && !orn[i]) continue
    ink++
    xs.push(x), ys.push(y)
    if (web[i]) webs++
    if (orn[i] && !bone[i]) (ornN++, (mx += x), (my += y))
  }
  if (!(bb.x1 >= bb.x0)) (bb.x0 = 0), (bb.y0 = 0), (bb.x1 = W - 1), (bb.y1 = Hc - 1)
  mx /= ornN || 1
  my /= ornN || 1
  let sxx = 0, sxy = 0
  for (let y = 0; y < Hc; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x
    if (orn[i] && !bone[i]) (sxx += (x - mx) ** 2), (sxy += (x - mx) * (y - my))
  }
  xs.sort((a, c) => a - c)
  ys.sort((a, c) => a - c)
  const bw = bb.x1 - bb.x0 + 1, bh = bb.y1 - bb.y0 + 1

  // silhouette at tile size, over the bones' box widened by a letter each way
  const thumb = new Float32Array(THUMB.w * THUMB.h), tx0 = bb.x0 - 14, ty0 = bb.y0 - 14, tw = bw + 28, th = bh + 28
  for (let y = Math.max(0, ty0); y < Math.min(Hc, ty0 + th); y++) for (let x = Math.max(0, tx0); x < Math.min(W, tx0 + tw); x++) {
    const i = y * W + x
    if (bone[i] || orn[i]) thumb[Math.floor(((y - ty0) / th) * THUMB.h) * THUMB.w + Math.floor(((x - tx0) / tw) * THUMB.w)] += 1
  }
  const per = (tw / THUMB.w) * (th / THUMB.h)
  for (let i = 0; i < thumb.length; i++) thumb[i] /= per

  // the ring around each letter's bones (one or two cells out) and how much of it ornament fills
  const ring = new Map<number, { n: number; full: number }>()
  for (let y = 0; y < Hc; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x
    if (bone[i]) continue
    let near = 0
    for (let dy = -2; dy <= 2 && !near; dy++) for (let dx = -2; dx <= 2 && !near; dx++) {
      const yy = y + dy, xx = x + dx
      if (yy >= 0 && yy < Hc && xx >= 0 && xx < W && bone[yy * W + xx]) near = bone[yy * W + xx]
    }
    if (!near) continue
    const r = ring.get(near) ?? { n: 0, full: 0 }
    r.n++
    if (heavy[i]) r.full++
    ring.set(near, r)
  }
  // the letters' boxes, a cell in from each side (their own outline is ink by definition)
  let inBox = 0, inked = 0
  for (const l of scene.letters) {
    const x0 = Math.ceil((l.box.x0 - ox) / cell) + 1, x1 = Math.floor((l.box.x1 - ox) / cell) - 1, y0 = Math.ceil((l.box.y0 - oy) / cell) + 1, y1 = Math.floor((l.box.y1 - oy) / cell) - 1
    for (let y = Math.max(0, y0); y <= Math.min(Hc - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(W - 1, x1); x++) {
      inBox++
      if (bone[y * W + x] || heavy[y * W + x]) inked++
    }
  }
  const letters = Math.max(1, scene.letters.length)
  return {
    shut: inked / Math.max(1, inBox),
    ink: Math.max(1e-3, (ink * cell * cell) / (H * H * letters)),
    reach: (pct(ys, 0.97) - pct(ys, 0.03) + 1) / bh,
    spread: (pct(xs, 0.97) - pct(xs, 0.03) + 1) / bw,
    tilt: sxx ? sxy / sxx : 0,
    web: webs / Math.max(1, ink),
    thumb,
    swallowed: [...ring.values()].map((r) => r.full / Math.max(1, r.n)),
  }
}
