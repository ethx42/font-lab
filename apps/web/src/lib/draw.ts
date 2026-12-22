import { DRAWING_LIMITS, type Pt, type Seg, type StrokeEnd, add, bounds, cubicAt, dot, len, lerp, lerpPt, mul, norm, pt, sub } from '@lab/engine'

/** A line the editor can hold: a closed contour, or a skeleton stroke (open or closed) with its pen multipliers and ends. */
export type Path = { segs: Seg[]; closed: boolean; ws?: number[]; ends?: [StrokeEnd, StrokeEnd] }
/** A point on the line and the indexes of its handles; points run p0, then c1 c2 p1 or p1 per segment, like the engine's. */
export type Node = { i: number; p: Pt; in?: number; out?: number }
export type Sel = ReadonlySet<string>

export const keyOf = (path: number, i: number) => `${path}:${i}`
export const parseKey = (k: string) => k.split(':').map(Number) as [number, number]

const infos = new WeakMap<Path, { pts: Pt[]; nodes: Node[]; owner: Map<number, number> }>()
/** Points, nodes, and which node each handle belongs to. */
export const read = (path: Path) => {
  let r = infos.get(path)
  if (r) return r
  const pts: Pt[] = [], nodes: Node[] = path.segs.length ? [{ i: 0, p: path.segs[0].p0 }] : [], owner = new Map<number, number>()
  path.segs.forEach((s, si) => {
    const last = path.closed && si === path.segs.length - 1
    if (!si) pts.push(s.p0)
    if (s.kind === 'C') pts.push(s.c1, s.c2)
    const next: Node = last ? nodes[0] : { i: pts.length, p: s.p1 }
    if (!last) pts.push(s.p1), nodes.push(next)
    if (s.kind === 'C') {
      const c = (last ? pts.length : next.i) - 2
      nodes[si].out = c
      next.in = c + 1
      owner.set(c, si).set(c + 1, last ? 0 : si + 1)
    }
  })
  infos.set(path, (r = { pts, nodes, owner }))
  return r
}

export const withPoints = (path: Path, pts: Pt[]): Path => {
  let k = 0
  const at = (i: number) => pts[i % pts.length]
  const segs = path.segs.map((s): Seg => {
    const g: Seg = s.kind === 'C' ? { kind: 'C', p0: at(k), c1: at(k + 1), c2: at(k + 2), p1: at(k + 3) } : { kind: 'L', p0: at(k), p1: at(k + 1) }
    k += s.kind === 'C' ? 3 : 1
    return g
  })
  return { ...path, segs }
}
export const mapPath = (path: Path, f: (p: Pt) => Pt) => withPoints(path, read(path).pts.map(f))

/** The segments that arrive at a node and leave it. */
export const sides = (path: Path, n: number) => ({
  before: n > 0 ? n - 1 : path.closed ? path.segs.length - 1 : -1,
  after: n < path.segs.length ? n : -1,
})
export const isEnd = (path: Path, n: number) => !path.closed && (n === 0 || n === path.segs.length)

/** Smooth: a curve goes through the node without turning. The knobs' own round joins turn up to 6° and still read as one curve. */
export const isSmoothAt = (path: Path, n: number, turn = 7) => {
  const { before, after } = sides(path, n)
  if (before < 0 || after < 0) return false
  const a = path.segs[before], b = path.segs[after]
  if (a.kind === 'L' && b.kind === 'L') return false
  const u = sub(b.p0, a.kind === 'C' ? a.c2 : a.p0), v = sub(b.kind === 'C' ? b.c1 : b.p1, b.p0), l = len(u) * len(v)
  return l > 1e-6 && dot(u, v) / l > Math.cos((turn * Math.PI) / 180)
}

// ---- moving ------------------------------------------------------------------------------

/** Room for the slant and the margins that a stored point adds to the one on screen. */
const EDGE = 0.9 * DRAWING_LIMITS.coord[1]
/** How far the selected points can go before the edge of what a drawing holds. */
const within = (paths: Path[], sel: Sel, d: Pt): Pt => {
  if (Math.abs(d.x) < 1000 && Math.abs(d.y) < 1000) return d
  const pts = paths.flatMap((p, pi) => read(p).pts.filter((_, i) => sel.has(keyOf(pi, i))))
  const fit = (v: number, at: number[]) => Math.max(Math.min(0, -EDGE - Math.min(...at)), Math.min(Math.max(0, EDGE - Math.max(...at)), v))
  return pts.length ? pt(fit(d.x, pts.map((p) => p.x)), fit(d.y, pts.map((p) => p.y))) : d
}

type MoveOpts = { alt?: boolean; loose?: Sel; axis?: boolean }
/** The longer of the two directions only. */
export const onAxis = (d: Pt): Pt => (Math.abs(d.x) >= Math.abs(d.y) ? pt(d.x, 0) : pt(0, d.y))

/** `v` turned by the angle from `a` to `b`: a node keeps the turn it had, exact or not. */
const turnedLike = (v: Pt, a: Pt, b: Pt): Pt => {
  const p = norm(a), q = norm(b), cos = dot(p, q), sin = p.x * q.y - p.y * q.x
  return len(p) && len(q) ? pt(v.x * cos - v.y * sin, v.x * sin + v.y * cos) : v
}

const movePath = (path: Path, pi: number, sel: Sel, d: Pt, { alt, loose, axis }: MoveOpts): Path => {
  const { pts, nodes, owner } = read(path), picked = (i?: number) => i !== undefined && sel.has(keyOf(pi, i))
  if (!pts.some((_, i) => picked(i))) return path
  const to = pts.slice(), done = new Set<number>()
  for (const n of nodes) if (picked(n.i)) for (const i of [n.i, n.in, n.out]) if (i !== undefined) (to[i] = add(pts[i], d)), done.add(i)
  const joined = (n: number) => !alt && !loose?.has(keyOf(pi, nodes[n].i)) && isSmoothAt(path, n)
  for (const [i, n] of owner) {
    if (!picked(i) || done.has(i)) continue
    const node = nodes[n], arm = sub(add(pts[i], d), node.p), other = i === node.in ? node.out : node.in
    to[i] = add(node.p, axis ? onAxis(arm) : arm)
    if (!joined(n) || picked(other)) continue
    if (other !== undefined) to[other] = add(node.p, turnedLike(sub(pts[other], node.p), sub(pts[i], node.p), sub(to[i], node.p)))
    else {
      // a straight side sets the direction: the handle only grows or shrinks along it
      const line = norm(sub(pts[i], node.p))
      to[i] = add(node.p, mul(line, Math.max(0, dot(sub(to[i], node.p), line))))
    }
  }
  // a straight side that turned takes the curve's handle with it
  nodes.forEach((node, n) => {
    if ((node.in === undefined) === (node.out === undefined) || !joined(n)) return
    const { before, after } = sides(path, n), h = (node.in ?? node.out)!
    const far = node.in === undefined ? nodes[before] : nodes[(after + 1) % nodes.length]
    if (picked(node.i) === picked(far.i) || picked(h)) return
    to[h] = add(to[node.i], turnedLike(sub(pts[h], node.p), sub(node.p, pts[far.i]), sub(to[node.i], to[far.i])))
  })
  return withPoints(path, to)
}
/** Move the selected points; nodes take their handles along, and smooth nodes stay smooth (`alt` or a loosened node breaks them). */
export const move = (paths: Path[], sel: Sel, d: Pt, o: MoveOpts = {}) => { const by = within(paths, sel, d); return paths.map((p, i) => movePath(p, i, sel, by, o)) }

/** Pull a segment: a line moves whole, a curve passes under the pointer keeping its smooth ends smooth. */
export const pull = (paths: Path[], pi: number, si: number, t: number, d: Pt, loose?: Sel): Path[] => {
  const path = paths[pi], s = path.segs[si], { nodes } = read(path), b = (si + 1) % nodes.length
  if (s.kind === 'L') return move(paths, new Set([keyOf(pi, nodes[si].i), keyOf(pi, nodes[b].i)]), d, { loose })
  const u = Math.min(0.85, Math.max(0.15, t)), k1 = 3 * (1 - u) ** 2 * u, k2 = 3 * (1 - u) * u * u, q = k1 * k1 + k2 * k2
  const along = (n: number, from: Pt, h: Pt, v: Pt) => {
    if (loose?.has(keyOf(pi, nodes[n].i)) || !isSmoothAt(path, n)) return add(h, v)
    const dir = norm(sub(h, from))
    return add(from, mul(dir, Math.max(1, len(sub(h, from)) + dot(v, dir))))
  }
  const seg: Seg = { ...s, c1: along(si, s.p0, s.c1, mul(d, k1 / q)), c2: along(b, s.p1, s.c2, mul(d, k2 / q)) }
  return paths.map((p, i) => (i === pi ? { ...p, segs: p.segs.map((x, j) => (j === si ? seg : x)) } : p))
}

// ---- structure ---------------------------------------------------------------------------

export const insertNode = (path: Path, si: number, t: number): Path => {
  const s = path.segs[si], ws = path.ws && path.ws.length ? [...path.ws.slice(0, si + 1), +lerp(path.ws[si] ?? 1, path.ws[(si + 1) % read(path).nodes.length] ?? 1, t).toFixed(3), ...path.ws.slice(si + 1)] : undefined
  const halves = ((): [Seg, Seg] => {
    if (s.kind === 'L') { const m = lerpPt(s.p0, s.p1, t); return [{ kind: 'L', p0: s.p0, p1: m }, { kind: 'L', p0: m, p1: s.p1 }] }
    const a = lerpPt(s.p0, s.c1, t), b = lerpPt(s.c1, s.c2, t), c = lerpPt(s.c2, s.p1, t), x = lerpPt(a, b, t), y = lerpPt(b, c, t), m = lerpPt(x, y, t)
    return [{ kind: 'C', p0: s.p0, c1: a, c2: x, p1: m }, { kind: 'C', p0: m, c1: y, c2: c, p1: s.p1 }]
  })()
  return { ...path, segs: path.segs.flatMap((x, i) => (i === si ? halves : [x])), ...(ws && { ws }) }
}

/** One segment for two: the outer handles grow back to what a cut at that node would have left (inserting and removing is a round trip). */
const joinSegs = (a: Seg, b: Seg): Seg => {
  if (a.kind === 'L' && b.kind === 'L') return { kind: 'L', p0: a.p0, p1: b.p1 }
  const la = a.kind === 'C' && b.kind === 'C' ? len(sub(a.p1, a.c2)) : len(sub(a.p1, a.p0)), lb = a.kind === 'C' && b.kind === 'C' ? len(sub(b.c1, b.p0)) : len(sub(b.p1, b.p0))
  const t = Math.min(0.8, Math.max(0.2, la + lb > 1e-6 ? la / (la + lb) : 0.5))
  const grow = (from: Pt, h: Pt, k: number) => add(from, mul(sub(h, from), 1 / k))
  return { kind: 'C', p0: a.p0, c1: a.kind === 'C' ? grow(a.p0, a.c1, t) : lerpPt(a.p0, a.p1, 0.5), c2: b.kind === 'C' ? grow(b.p1, b.c2, 1 - t) : lerpPt(b.p1, b.p0, 0.5), p1: b.p1 }
}
/** Without that node; null when what is left is no longer a path. */
export const removeNode = (path: Path, n: number): Path | null => {
  if (path.segs.length <= (path.closed ? 2 : 1)) return null
  const { before, after } = sides(path, n), ws = path.ws && { ws: path.ws.filter((_, i) => i !== n) }
  if (before < 0) return { ...path, ...ws, segs: path.segs.slice(1) }
  if (after < 0) return { ...path, ...ws, segs: path.segs.slice(0, -1) }
  const seg = joinSegs(path.segs[before], path.segs[after])
  return { ...path, ...ws, segs: n === 0 ? [seg, ...path.segs.slice(1, -1)] : path.segs.flatMap((s, i) => (i === before ? [seg] : i === after ? [] : [s])) }
}
/** Remove the selected nodes (a selected handle alone straightens nothing: it is left alone). */
export const removeSelected = (paths: Path[], sel: Sel): Path[] => paths.flatMap((path, pi) => {
  const gone = read(path).nodes.flatMap((n, k) => (sel.has(keyOf(pi, n.i)) ? [k] : []))
  if (!gone.length) return [path]
  if (gone.length === read(path).nodes.length) return []
  const left = gone.reverse().reduce<Path | null>((p, k) => p && removeNode(p, k), path)
  return left ? [left] : []
})

export const setSeg = (path: Path, si: number, kind: 'L' | 'C'): Path => ({
  ...path,
  segs: path.segs.map((s, i) => (i !== si || s.kind === kind ? s : kind === 'L' ? { kind, p0: s.p0, p1: s.p1 } : { kind, p0: s.p0, c1: lerpPt(s.p0, s.p1, 1 / 3), c2: lerpPt(s.p0, s.p1, 2 / 3), p1: s.p1 })),
})
/** Make the line go smoothly through a node: straight sides become curves unless one of them already sets the direction. */
export const smooth = (path: Path, n: number): Path => {
  const { before, after } = sides(path, n)
  if (before < 0 || after < 0) return path
  const straight = path.segs[before].kind === 'L' && path.segs[after].kind === 'L'
  const q = straight ? setSeg(setSeg(path, before, 'C'), after, 'C') : path, a = q.segs[before], b = q.segs[after], p = b.p0
  const { nodes, pts } = read(q), node = nodes[n], to = pts.slice()
  const u = norm(sub(p, a.kind === 'C' ? a.c2 : a.p0)), v = norm(sub(b.kind === 'C' ? b.c1 : b.p1, p))
  const dir = a.kind === 'L' ? u : b.kind === 'L' ? v : norm(add(u, v)), way = len(dir) ? dir : norm(sub(b.p1, a.p0))
  if (node.in !== undefined) to[node.in] = sub(p, mul(way, Math.max(10, len(sub(pts[node.in], p)))))
  if (node.out !== undefined) to[node.out] = add(p, mul(way, Math.max(10, len(sub(pts[node.out], p)))))
  return withPoints(q, to)
}

export const reversed = (path: Path): Path => ({
  ...path,
  segs: path.segs.slice().reverse().map((s): Seg => (s.kind === 'L' ? { kind: 'L', p0: s.p1, p1: s.p0 } : { kind: 'C', p0: s.p1, c1: s.c2, c2: s.c1, p1: s.p0 })),
  ...(path.ws && { ws: path.closed ? [path.ws[0], ...path.ws.slice(1).reverse()] : path.ws.slice().reverse() }),
  ...(path.ends && { ends: [path.ends[1], path.ends[0]] as [StrokeEnd, StrokeEnd] }),
})

export const boxOf = (paths: Path[]) => bounds(paths.map((p) => p.segs))
/** Mirror the chosen paths about their shared centre. Contours turn round so that ink stays ink. */
export const flip = (paths: Path[], which: ReadonlySet<number>, way: 'h' | 'v', turn: boolean): Path[] => {
  const b = boxOf(paths.filter((_, i) => which.has(i)))
  if (!b) return paths
  const f = (p: Pt) => (way === 'h' ? pt(b.xMin + b.xMax - p.x, p.y) : pt(p.x, b.yMin + b.yMax - p.y))
  return paths.map((p, i) => (!which.has(i) ? p : turn ? reversed(mapPath(p, f)) : mapPath(p, f)))
}

/** The paths with some selected point, and every node of a path. */
export const pathsIn = (sel: Sel) => new Set([...sel].map((k) => parseKey(k)[0]))
export const wholePath = (paths: Path[], pi: number) => read(paths[pi]).nodes.map((n) => keyOf(pi, n.i))
export const everyNode = (paths: Path[]) => paths.flatMap((_, pi) => wholePath(paths, pi))
/** Selected nodes as [path, node number]. */
export const nodesIn = (paths: Path[], sel: Sel) => paths.flatMap((p, pi) => read(p).nodes.flatMap((n, k) => (sel.has(keyOf(pi, n.i)) ? [[pi, k] as const] : [])))
/** Segments with both ends selected. */
export const segsIn = (paths: Path[], sel: Sel) => paths.flatMap((p, pi) => {
  const { nodes } = read(p)
  return p.segs.flatMap((_, si) => (sel.has(keyOf(pi, nodes[si].i)) && sel.has(keyOf(pi, nodes[(si + 1) % nodes.length].i)) ? [[pi, si] as const] : []))
})

/** Nearest place on the lines to `q`. */
export const nearestOn = (paths: Path[], q: Pt) => {
  let best = { path: -1, seg: -1, t: 0, dist: Infinity, p: q }
  paths.forEach((path, pi) => path.segs.forEach((s, seg) => {
    const on = (t: number) => (s.kind === 'L' ? lerpPt(s.p0, s.p1, t) : cubicAt(s.p0, s.c1, s.c2, s.p1, t)), far = (t: number) => len(sub(on(t), q))
    let t = 0, d = far(0)
    const lead = (x: number) => { const v = far(x); if (v < d) (d = v), (t = x) }
    for (let i = 1; i <= 16; i++) lead(i / 16)
    for (let h = 1 / 32; h > 1e-3; h /= 2) { const c = t; lead(Math.max(0, c - h)); lead(Math.min(1, c + h)) }
    if (d < best.dist) best = { path: pi, seg, t, dist: d, p: on(t) }
  }))
  return best
}

// ---- snapping ----------------------------------------------------------------------------

/** Places worth stopping at along one axis; `from` is the point it comes from, for the guide. */
export type Stop = { v: number; from?: Pt }
export type Stops = { x: Stop[]; y: Stop[] }
export type Guide = { axis: 'x' | 'y'; v: number; from?: Pt }
const closest = (stops: Stop[], v: number, tol: number) => stops.reduce<Stop | null>((b, s) => (Math.abs(s.v - v) <= Math.min(tol, b ? Math.abs(b.v - v) - 1e-6 : tol) ? s : b), null)
export const snap = (q: Pt, stops: Stops, tol: number): { p: Pt; guides: Guide[] } => {
  const x = closest(stops.x, q.x, tol), y = closest(stops.y, q.y, tol)
  return { p: pt(x ? x.v : q.x, y ? y.v : q.y), guides: [...(x ? [{ axis: 'x' as const, ...x }] : []), ...(y ? [{ axis: 'y' as const, ...y }] : [])] }
}
/** Stops at the lines given and at every node that is not moving (first the lines: they win ties). */
export const stopsOf = (paths: Path[], moving: Sel, xs: number[], ys: number[]): Stops => {
  const still = paths.flatMap((p, pi) => read(p).nodes.filter((n) => !moving.has(keyOf(pi, n.i))).map((n) => n.p))
  return { x: [...xs.map((v) => ({ v })), ...still.map((p) => ({ v: p.x, from: p }))], y: [...ys.map((v) => ({ v })), ...still.map((p) => ({ v: p.y, from: p }))] }
}

// ---- pen and shapes ----------------------------------------------------------------------

export type PenNode = { p: Pt; in?: Pt; out?: Pt }
const penSeg = (a: PenNode, b: PenNode): Seg =>
  a.out || b.in ? { kind: 'C', p0: a.p, c1: a.out ?? lerpPt(a.p, b.in!, 1 / 3), c2: b.in ?? lerpPt(b.p, a.out!, 1 / 3), p1: b.p } : { kind: 'L', p0: a.p, p1: b.p }
export const penPath = (nodes: PenNode[], closed: boolean): Path | null => {
  const segs = nodes.slice(1).map((b, i) => penSeg(nodes[i], b))
  if (!segs.length) return null
  return { segs: closed ? [...segs, penSeg(nodes[nodes.length - 1], nodes[0])] : segs, closed }
}
/** A path as the pen left it, to go on drawing it. */
export const penNodes = (path: Path): PenNode[] => {
  const { nodes, pts } = read(path)
  return nodes.map((n) => ({ p: n.p, ...(n.in !== undefined && { in: pts[n.in] }), ...(n.out !== undefined && { out: pts[n.out] }) }))
}

const loop = (nodes: PenNode[]) => penPath(nodes, true)!
export const rectangle = (a: Pt, b: Pt) => loop([a, pt(a.x, b.y), b, pt(b.x, a.y)].map((p) => ({ p })))
const K = 0.5523
export const ellipse = (a: Pt, b: Pt) => {
  const cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2, rx = Math.abs(b.x - a.x) / 2, ry = Math.abs(b.y - a.y) / 2
  const at = (x: number, y: number, dx: number, dy: number): PenNode => ({ p: pt(x, y), in: pt(x - dx, y - dy), out: pt(x + dx, y + dy) })
  return loop([at(cx - rx, cy, 0, ry * K), at(cx, cy + ry, rx * K, 0), at(cx + rx, cy, 0, -ry * K), at(cx, cy - ry, -rx * K, 0)])
}
/** The corner opposite `a`: a square with `even`; from the centre, both corners move. */
export const corners = (a: Pt, b: Pt, even: boolean, centre: boolean): [Pt, Pt] => {
  const d = sub(b, a), side = Math.max(Math.abs(d.x), Math.abs(d.y)), v = even ? pt(Math.sign(d.x || 1) * side, Math.sign(d.y || 1) * side) : d
  return [centre ? sub(a, v) : a, add(a, v)]
}

const n2 = (v: number) => Math.round(v * 100) / 100
export const pathToSvg = (path: Path) => path.segs.length
  ? `M${n2(path.segs[0].p0.x)} ${n2(path.segs[0].p0.y)}${path.segs.map((s) => (s.kind === 'L' ? `L${n2(s.p1.x)} ${n2(s.p1.y)}` : `C${n2(s.c1.x)} ${n2(s.c1.y)} ${n2(s.c2.x)} ${n2(s.c2.y)} ${n2(s.p1.x)} ${n2(s.p1.y)}`)).join('')}${path.closed ? 'Z' : ''}`
  : ''
export const pathsToSvg = (paths: Path[]) => paths.map(pathToSvg).join('')
