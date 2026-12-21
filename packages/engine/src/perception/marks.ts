import { type PerceptFont, OUTLIER_Z, median, robustZ, round } from './font'
import { distanceSq, gridFor, rasterize } from './raster'

/**
 * Mark stability across weights: an accent should keep its shape as the family gets heavier, only thicker. For every
 * accented letter, each piece of its mark (the composite's ink away from its base letter) on the default master is
 * grown by exact dilation to the heavier master's area and centred on its counterpart, piece by piece (the dots of a
 * dieresis may drift apart without changing shape). Two numbers per mark: IoU (1 = the same shape, only bolder) and
 * fill, how much more of its convex hull the heavier mark fills than thickening alone would (+ = filling in).
 * Flags, judged per mark type so that one type's habits (dots drifting apart, cedillas curling) don't leak into another:
 * - a type whose pieces merge or split between the weights (dots that touch);
 * - a type whose median fill is at least MIN_FILL (a zigzag tilde turning into a blob, a ring whose hole closes);
 * - a mark whose IoU is a robust-z outlier (≤ −OUTLIER_Z) within a type of at least MIN_TYPE marks and at least
 *   MIN_DROP below the type's median (the z alone fires on the sub-pixel noise of identical dots).
 * MIN_FILL was set after measuring every project: benign marks fill at most +0.03 (rasterization noise), the
 * Sigilo tilde +0.09; the a-priori 0.10 missed it.
 */
export const MARK_SCALE = 0.2
export const MIN_TYPE = 3
export const MIN_DROP = 0.1
export const MIN_FILL = 0.05

const MARK_NAMES: Record<string, string> = {
  '\u0300': 'grave', '\u0301': 'acute', '\u0302': 'circumflex', '\u0303': 'tilde', '\u0304': 'macron', '\u0306': 'breve', '\u0307': 'dot',
  '\u0308': 'dieresis', '\u030a': 'ring', '\u030b': 'hungarumlaut', '\u030c': 'caron', '\u0326': 'commaaccent', '\u0327': 'cedilla', '\u0328': 'ogonek',
}
const DOTLESS: Record<string, string> = { i: 'ı', j: 'ȷ' }

type Mask = { type: string; px: number[][] }

/** The mark of an accented character: pixels inked in the composite more than 2 px from its base letter's ink (same cell, same origin). */
export const markOf = (font: PerceptFont, ch: string): Mask | null => {
  const [base, ...marks] = [...ch.normalize('NFD')]
  if (!marks.length || marks.some((m) => !/\p{M}/u.test(m))) return null
  const G = font.byChar.get(ch), B = font.byChar.get(font.byChar.has(DOTLESS[base] ?? '') ? DOTLESS[base] : base)
  if (!G?.contours.length || !B) return null
  // a composite may widen its cell and shift the base (ì over ı): find the base where it overlaps the composite most
  const reach = Math.abs(G.advance - B.advance) + 10
  const grid = gridFor(Math.min(G.xMin, B.xMin - reach), Math.max(G.xMax, B.xMax + reach), Math.min(G.yMin, B.yMin), Math.max(G.yMax, B.yMax), MARK_SCALE, 1)
  const g = rasterize(G.contours, grid)
  const step = 1 / MARK_SCALE
  const shifts = Array.from({ length: 2 * Math.ceil(reach / step) + 1 }, (_, i) => (i - Math.ceil(reach / step)) * step)
  const overlap = (b: Float32Array) => b.reduce((a, v, i) => a + Math.min(v, g[i]), 0)
  const b = B.contours.length ? shifts.map((dx) => rasterize(B.contours, grid, dx)).reduce((best, r) => (overlap(r) > overlap(best) ? r : best)) : new Float32Array(g.length)
  // clear of the base by 2 px: a composite whose base is drawn a hair differently leaves slivers along its stems
  const near = distanceSq(Uint8Array.from(b, (v) => (v >= 0.5 ? 1 : 0)), grid.w, grid.h)
  const px: number[][] = []
  for (let i = 0; i < g.length; i++) if (g[i] >= 0.5 && near[i] > 4) px.push([i % grid.w, Math.floor(i / grid.w)])
  return px.length ? { type: marks.map((m) => MARK_NAMES[m] ?? `u${m.codePointAt(0)!.toString(16)}`).join('+'), px } : null
}

const centroid = (px: number[][]) => [px.reduce((a, p) => a + p[0], 0) / px.length, px.reduce((a, p) => a + p[1], 0) / px.length]

/** Pixel area over convex-hull area (pixel corners): 1 for a dot or a wedge, low for a thin zigzag or an open ring. */
const solidity = (px: number[][]) => {
  const rows = new Map<number, [number, number]>()
  for (const [x, y] of px) {
    const r = rows.get(y)
    rows.set(y, r ? [Math.min(r[0], x), Math.max(r[1], x)] : [x, x])
  }
  const pts = [...rows].flatMap(([y, [l, r]]) => [[l, y], [l, y + 1], [r + 1, y], [r + 1, y + 1]]).sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const cross = (o: number[], a: number[], b: number[]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  const half = (ps: number[][]) => ps.reduce<number[][]>((h, p) => {
    while (h.length >= 2 && cross(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop()
    return [...h, p]
  }, [])
  const hull = [...half(pts).slice(0, -1), ...half([...pts].reverse()).slice(0, -1)]
  const area = Math.abs(hull.reduce((a, p, i) => a + p[0] * hull[(i + 1) % hull.length][1] - hull[(i + 1) % hull.length][0] * p[1], 0)) / 2
  return area ? px.length / area : 1
}

/**
 * The lighter shape grown (exact Euclidean dilation) to the heavier one's area, centroids aligned: their IoU, and how
 * much more of its hull the heavier shape fills than mere thickening would (`fill`, solidity difference; + = filling in).
 */
const grownIoU = (a: number[][], b: number[][]) => {
  const [S, L] = a.length <= b.length ? [a, b] : [b, a]
  const pad = Math.ceil(Math.sqrt(L.length)) + 2
  const xs = S.map((p) => p[0]), ys = S.map((p) => p[1])
  const x0 = Math.min(...xs) - pad, y0 = Math.min(...ys) - pad
  const w = Math.max(...xs) - x0 + pad + 1, h = Math.max(...ys) - y0 + pad + 1
  const on = new Uint8Array(w * h)
  for (const [x, y] of S) on[(y - y0) * w + x - x0] = 1
  const d = distanceSq(on, w, h)
  const cut = [...d].sort((p, q) => p - q)[Math.min(d.length, L.length) - 1]
  const grown: number[][] = []
  for (let i = 0; i < d.length; i++) if (d[i] <= cut) grown.push([(i % w) + x0, Math.floor(i / w) + y0])
  const [gx, gy] = centroid(grown), [lx, ly] = centroid(L)
  const dx = Math.round(gx - lx), dy = Math.round(gy - ly)
  const key = (x: number, y: number) => x * 100003 + y
  const set = new Set(grown.map(([x, y]) => key(x, y)))
  const inter = L.reduce((n, [x, y]) => n + (set.has(key(x + dx, y + dy)) ? 1 : 0), 0)
  return { iou: inter / (grown.length + L.length - inter), fill: (a.length <= b.length ? 1 : -1) * (solidity(L) - solidity(grown)) }
}

/** 8-connected pieces of a mark (the dots of a dieresis), specks under MIN_PIECE px dropped, left to right. */
const MIN_PIECE = 4
const pieces = (px: number[][]) => {
  const key = (x: number, y: number) => x * 100003 + y
  const left = new Map(px.map((p) => [key(p[0], p[1]), p]))
  const out: number[][][] = []
  for (const p of px) {
    if (!left.has(key(p[0], p[1]))) continue
    const comp: number[][] = [], stack = [p]
    left.delete(key(p[0], p[1]))
    while (stack.length) {
      const [x, y] = stack.pop()!
      comp.push([x, y])
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const k = key(x + dx, y + dy), q = left.get(k)
        if (q) left.delete(k), stack.push(q)
      }
    }
    if (comp.length >= MIN_PIECE) out.push(comp)
  }
  return out.sort((a, b) => centroid(a)[0] - centroid(b)[0] || centroid(a)[1] - centroid(b)[1])
}

/**
 * Shape kept from one weight to another: piece by piece (dots of a dieresis may drift apart without changing shape),
 * the area-weighted IoU of each piece against its counterpart; 0 when the pieces merge or split.
 */
export const markIoU = (a: number[][], b: number[][]) => {
  const pa = pieces(a), pb = pieces(b)
  if (!pa.length || pa.length !== pb.length) return { iou: 0, fill: 0, pieces: [pa.length, pb.length] }
  const weight = pa.map((p, i) => p.length + pb[i].length), total = weight.reduce((s, v) => s + v, 0)
  const per = pa.map((p, i) => grownIoU(p, pb[i]))
  return { iou: per.reduce((s, r, i) => s + r.iou * weight[i], 0) / total, fill: per.reduce((s, r, i) => s + r.fill * weight[i], 0) / total, pieces: [pa.length, pb.length] }
}

/** Marks of `light` (the default master) against each heavier master. */
export const markStability = (light: PerceptFont, heavier: { id: string; font: PerceptFont }[]) => {
  const chars = [...light.byChar.keys()].filter((ch) => /\p{L}/u.test(ch)).sort()
  return heavier.map(({ id, font }) => {
    const rows = chars.flatMap((ch) => {
      const a = markOf(light, ch), b = markOf(font, ch)
      if (!a || !b || a.type !== b.type) return []
      const m = markIoU(a.px, b.px)
      return [{ char: ch, type: a.type, ...m, area: b.px.length / a.px.length }]
    })
    const types = [...new Set(rows.map((r) => r.type))].sort()
    const judged = types.flatMap((t) => {
      const rs = rows.filter((r) => r.type === t)
      const med = median(rs.map((r) => r.iou))
      const z = rs.length >= MIN_TYPE ? robustZ(rs.map((r) => r.iou)) : rs.map(() => null)
      return rs.map((r, i) => ({ char: r.char, type: t, iou: round(r.iou), fill: round(r.fill), pieces: r.pieces, area: round(r.area, 2), typeMedian: round(med), z: z[i] === null ? null : round(z[i]!, 2) }))
    })
    const typeRows = types.map((t) => {
      const rs = judged.filter((r) => r.type === t)
      const fill = round(median(rs.map((r) => r.fill)))
      const merged = rs.some((r) => r.pieces[0] !== r.pieces[1])
      return { type: t, n: rs.length, iou: rs[0].typeMedian, fill, merged, filled: !merged && fill >= MIN_FILL }
    })
    const flagged = new Set(typeRows.filter((t) => t.merged || t.filled).map((t) => t.type))
    return {
      master: id,
      types: typeRows,
      marks: judged.sort((a, b) => a.iou - b.iou),
      outliers: judged.filter((r) => flagged.has(r.type) || (r.z !== null && r.z <= -OUTLIER_Z && r.typeMedian - r.iou >= MIN_DROP)).map((r) => r.char).sort(),
    }
  })
}
