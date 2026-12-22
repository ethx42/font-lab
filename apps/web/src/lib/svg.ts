import { type Pt, bounds, mapContour, pathContours, pt } from '@lab/engine'
import { type Path, boxOf, mapPath, pathsToSvg } from './draw'

type Matrix = [number, number, number, number, number, number]
const ONE: Matrix = [1, 0, 0, 1, 0, 0]
const times = ([a, b, c, d, e, f]: Matrix, [g, h, i, j, k, l]: Matrix): Matrix => [a * g + c * h, b * g + d * h, a * i + c * j, b * i + d * j, a * k + c * l + e, b * k + d * l + f]
const on = ([a, b, c, d, e, f]: Matrix) => (p: Pt) => pt(a * p.x + c * p.y + e, b * p.x + d * p.y + f)

const nums = (s = '') => (s.match(/[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/gi) ?? []).map(Number)
const matrixOf = (s = '') => [...s.matchAll(/(\w+)\s*\(([^)]*)\)/g)].reduce<Matrix>((m, [, kind, args]) => {
  const n = nums(args), t = ((n[0] ?? 0) * Math.PI) / 180, cos = Math.cos(t), sin = Math.sin(t)
  if (kind === 'matrix' && n.length === 6) return times(m, n as Matrix)
  if (kind === 'translate') return times(m, [1, 0, 0, 1, n[0] ?? 0, n[1] ?? 0])
  if (kind === 'scale') return times(m, [n[0] ?? 1, 0, 0, n[1] ?? n[0] ?? 1, 0, 0])
  if (kind === 'rotate') return times(times(times(m, [1, 0, 0, 1, n[1] ?? 0, n[2] ?? 0]), [cos, sin, -sin, cos, 0, 0]), [1, 0, 0, 1, -(n[1] ?? 0), -(n[2] ?? 0)])
  return m
}, ONE)

/** One elliptical arc as cubics (SVG implementation notes, F.6). */
const arc = (p: Pt, rx0: number, ry0: number, turn: number, large: boolean, sweep: boolean, q: Pt): string => {
  if (!rx0 || !ry0) return `L${q.x} ${q.y}`
  const f = (turn * Math.PI) / 180, cos = Math.cos(f), sin = Math.sin(f), mx = (p.x - q.x) / 2, my = (p.y - q.y) / 2, x = cos * mx + sin * my, y = cos * my - sin * mx
  const grow = Math.sqrt(Math.max(1, (x / rx0) ** 2 + (y / ry0) ** 2)), rx = Math.abs(rx0) * grow, ry = Math.abs(ry0) * grow
  const k = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, (rx * ry) ** 2 / ((rx * y) ** 2 + (ry * x) ** 2 || 1) - 1)), cx = (k * rx * y) / ry, cy = (-k * ry * x) / rx
  const a = Math.atan2((y - cy) / ry, (x - cx) / rx), b = Math.atan2((-y - cy) / ry, (-x - cx) / rx), span = sweep ? (b - a + 4 * Math.PI) % (2 * Math.PI) : -((a - b + 4 * Math.PI) % (2 * Math.PI))
  const n = Math.max(1, Math.ceil(Math.abs(span) / (Math.PI / 2) - 1e-6)), step = span / n, h = (4 / 3) * Math.tan(step / 4)
  const at = (u: number, v: number) => `${cos * rx * u - sin * ry * v + cos * cx - sin * cy + (p.x + q.x) / 2} ${sin * rx * u + cos * ry * v + sin * cx + cos * cy + (p.y + q.y) / 2}`
  return Array.from({ length: n }, (_, i) => {
    const s = a + i * step, e = s + step, [c0, s0, c1, s1] = [Math.cos(s), Math.sin(s), Math.cos(e), Math.sin(e)]
    return `C${at(c0 - h * s0, s0 + h * c0)} ${at(c1 + h * s1, s1 - h * c1)} ${i === n - 1 ? `${q.x} ${q.y}` : at(c1, s1)}`
  }).join('')
}
/** The same path with its arcs as cubics: the engine reads every command but A. */
export const withoutArcs = (d: string): string => {
  if (!/a/i.test(d)) return d
  let cur = pt(0, 0), start = cur
  return [...d.matchAll(/([MLHVCSQTAZ])([^MLHVCSQTAZ]*)/gi)].map(([all, op, args]) => {
    const k = op.toUpperCase(), from = () => (op === k ? pt(0, 0) : cur)
    if (k === 'A') {
      // flags may be glued to what follows: "0 01.5.5"
      return [...args.matchAll(/([\d.e+-]+?)[\s,]+([\d.e+-]+?)[\s,]+([\d.e+-]+?)[\s,]+([01])[\s,]*([01])[\s,]*([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)[\s,]*([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)[\s,]*/gi)].map((m) => {
        const o = from(), q = pt(+m[6] + o.x, +m[7] + o.y), out = arc(cur, +m[1], +m[2], +m[3], m[4] === '1', m[5] === '1', q)
        cur = q
        return out
      }).join('')
    }
    const n = nums(args)
    if (k === 'Z') cur = start
    else if (k === 'H') for (const v of n) cur = pt(v + from().x, cur.y)
    else if (k === 'V') for (const v of n) cur = pt(cur.x, v + from().y)
    else {
      const size = { M: 2, L: 2, T: 2, S: 4, Q: 4, C: 6 }[k]!
      for (let i = 0; i + size <= n.length; i += size) {
        const o = from()
        cur = pt(n[i + size - 2] + o.x, n[i + size - 1] + o.y)
        if (k === 'M' && !i) start = cur
      }
    }
    return all
  }).join('')
}

const shapePath = (tag: string, a: Record<string, string>): string => {
  const n = (k: string) => parseFloat(a[k] ?? '0') || 0
  if (tag === 'path') return a.d ?? ''
  if (tag === 'rect') return n('width') && n('height') ? `M${n('x')} ${n('y')}h${n('width')}v${n('height')}h${-n('width')}z` : ''
  if (tag === 'polygon' || tag === 'polyline') return a.points ? `M${a.points}Z` : ''
  if (tag !== 'circle' && tag !== 'ellipse') return ''
  const rx = n(tag === 'circle' ? 'r' : 'rx'), ry = n(tag === 'circle' ? 'r' : 'ry')
  return rx && ry ? `M${n('cx') - rx} ${n('cy')}A${rx} ${ry} 0 1 1 ${n('cx') + rx} ${n('cy')}A${rx} ${ry} 0 1 1 ${n('cx') - rx} ${n('cy')}Z` : ''
}
const UNSEEN = new Set(['defs', 'clippath', 'mask', 'symbol', 'pattern', 'marker'])
/** Every filled shape of an SVG document, with the transforms it stands under. */
const shapesOf = (svg: string) => {
  const out: { d: string; m: Matrix }[] = [], stack: { m: Matrix; hidden: boolean }[] = [{ m: ONE, hidden: false }]
  for (const [, end, name, rest, alone] of svg.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<(\/?)([a-z][\w:]*)((?:"[^"]*"|'[^']*'|[^>"'])*?)(\/?)>/gi)) {
    const tag = name.toLowerCase().replace(/^svg:/, '')
    if (end) { if (stack.length > 1) stack.pop(); continue }
    const a = Object.fromEntries([...rest.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map((m) => [m[1], m[2] ?? m[3]])), top = stack[stack.length - 1]
    const m = times(top.m, matrixOf(a.transform)), hidden = top.hidden || UNSEEN.has(tag), d = hidden ? '' : shapePath(tag, a)
    if (d) out.push({ d, m })
    if (!alone) stack.push({ m, hidden })
  }
  return out
}

const MARK = 'data-font-lab'
/** Contours written in a text from the clipboard, in font units with the y up; null when it holds none. What looks like screen
 * coordinates is turned over, stood on the baseline and scaled to the cap height. */
export const readSvg = (text: string, cap: number, left: number): { paths: Path[]; fitted: boolean } | null => {
  const markup = /<svg[\s>]|<path[\s>]/i.test(text)
  if (!markup && !/^\s*m[\s\d.+-]/i.test(text)) return null
  const shapes = markup ? shapesOf(text) : [{ d: text.trim(), m: ONE }]
  const cs = shapes.flatMap(({ d, m }) => pathContours(withoutArcs(d)).map((c) => mapContour(c, on(m)))), b = bounds(cs)
  if (!b || b.yMax - b.yMin < 1e-6) return null
  const paths = cs.map((segs): Path => ({ segs, closed: true })), h = b.yMax - b.yMin
  if (markup && text.includes(MARK)) return { paths: paths.map((p) => mapPath(p, (v) => pt(v.x, 0 - v.y))), fitted: false }
  if (!markup && h > 150 && b.yMin > -500 && b.yMin < 100 && b.yMax < 1300) return { paths, fitted: false }
  const k = cap / h
  return { paths: paths.map((p) => mapPath(p, (v) => pt(left + (v.x - b.xMin) * k, (b.yMax - v.y) * k))), fitted: true }
}
/** The paths as an SVG any drawing program opens. */
export const writeSvg = (paths: Path[]) => {
  const b = boxOf(paths)
  if (!b) return ''
  const w = Math.ceil(b.xMax - b.xMin), h = Math.ceil(b.yMax - b.yMin)
  return `<svg xmlns="http://www.w3.org/2000/svg" ${MARK}="1" width="${w}" height="${h}" viewBox="${Math.floor(b.xMin)} ${Math.floor(-b.yMax)} ${w} ${h}"><path d="${pathsToSvg(paths.map((p) => mapPath(p, (v) => pt(v.x, 0 - v.y))))}"/></svg>`
}
