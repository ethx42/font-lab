import { type Box, type Contour, type Pt, flatten } from '../geometry'

/** Ink of a letter as polygons: what every measure reads, whether its contours overlap or are one. */
export type Ink = { polys: Pt[][]; box: Box }
export type Span = [number, number]

export const inkOf = (cs: Contour[]): Ink => {
  const polys = cs.map((c) => flatten(c, 10)), pts = polys.flat()
  return { polys, box: pts.reduce<Box>((b, p) => ({ xMin: Math.min(b.xMin, p.x), yMin: Math.min(b.yMin, p.y), xMax: Math.max(b.xMax, p.x), yMax: Math.max(b.yMax, p.y) }), { xMin: Infinity, yMin: Infinity, xMax: -Infinity, yMax: -Infinity }) }
}

const cross = (polys: Pt[][], at: number, along: 'x' | 'y', over: 'x' | 'y'): Span[] => {
  const hits: [number, number][] = []
  for (const poly of polys) for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length]
    if (a[over] > at !== b[over] > at) hits.push([a[along] + ((b[along] - a[along]) * (at - a[over])) / (b[over] - a[over]), b[over] > a[over] ? 1 : -1])
  }
  hits.sort((a, b) => a[0] - b[0])
  const out: Span[] = []
  let wind = 0, from = 0
  for (const [v, d] of hits) {
    if (!wind) from = v
    wind += d
    if (wind) continue
    const last = out[out.length - 1]
    if (last && from - last[1] < 0.5) last[1] = v
    else if (v - from > 0.5) out.push([from, v])
  }
  return out
}
/** Stretches of ink on the horizontal line y, left to right. */
export const row = (k: Ink, y: number) => cross(k.polys, y + 0.013, 'x', 'y')
/** Stretches of ink on the vertical line x, bottom to top. */
export const column = (k: Ink, x: number) => cross(k.polys, x + 0.013, 'y', 'x')

export const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); return s.length ? (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2 : NaN }
export const wide = ([a, b]: Span) => b - a
export const steps = (a: number, b: number, n: number) => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1))
