import { type Pt, cubicAt, lerpPt, pt, rad, smooth } from './geometry'
import type { Cap, SkNode, SkSeg, Stroke } from './stroke'

type NodeOpts = Omit<SkNode, 'p'>
/** How square a round is: a number stretches the handles of each arc, good for whole quarters only; `k` tells the quarter that every arc, however short, is cut from. */
export type Roundness = number | { k: number; /** the pen that goes along it */ V: number; H: number; stress: number }

/** What is left of the inner edge where the pen fits worst along a quarter: 1 on a straight, 0 where it stops, less where it runs back and the counter ends in a point. */
const STEPS = 32
const room = (rx: number, ry: number, k: number, { V, H, stress }: Exclude<Roundness, number>) => {
  const cos = Math.cos(rad(stress)), sin = Math.sin(rad(stress))
  let least = 1
  for (let i = 0; i <= STEPS; i++) {
    const t = i / STEPS, u = 1 - t
    const dx = 3 * rx * (2 * u * t * (k - 1) - t * t * k), dy = 3 * ry * (u * u * k + 2 * u * t * (1 - k)), ex = 6 * rx * (u * (k - 1) + t * (1 - 2 * k)), ey = 6 * ry * (u * (1 - 2 * k) + t * (k - 1))
    const l2 = dx * dx + dy * dy, bend = Math.abs(dx * ey - dy * ex) / (l2 * Math.sqrt(l2)), one = (dy * cos - dx * sin) ** 2 / l2, other = (dy * cos + dx * sin) ** 2 / l2
    // both ways the pen can lean, so that the four quarters of a round letter stay alike
    least = Math.min(least, 1 - (bend * (H + (V - H) * (2 - 3 * one))) / 2, 1 - (bend * (H + (V - H) * (2 - 3 * other))) / 2)
  }
  return least
}

/** letters of one master share their arcs */
const known = new WeakMap<Exclude<Roundness, number>, Map<string, number>>()
/** A quarter keeps its squareness while the pen fits; as the room runs out it goes to the one that leaves the most, as far as that gains any. */
const ROOM = 0.5, SPAN = 0.7, GAIN = 0.2
export const fitted = (r: Exclude<Roundness, number>, rx: number, ry: number) => {
  const seen = known.get(r) ?? new Map<string, number>(), key = `${rx} ${ry}`, k = seen.get(key) ?? fitting(r, rx, ry)
  known.set(r, seen.set(key, k))
  return k
}
const fitting = (r: Exclude<Roundness, number>, rx: number, ry: number) => {
  const now = room(rx, ry, r.k, r)
  if (now >= ROOM) return r.k
  // every squareness counts by the room it leaves: picking the first would jump from one to another as good
  const tries = Array.from({ length: 25 }, (_, i) => { const k = 0.45 + i * 0.02; return { k, left: room(rx, ry, k, r) } }), most = Math.max(...tries.map((x) => x.left))
  const [sum, all] = tries.reduce(([s, a], { k, left }) => { const w = Math.exp((left - most) * 60); return [s + w, a + w * k] }, [0, 0]), best = all / sum
  return r.k + (best - r.k) * smooth((ROOM - now) / SPAN) * smooth((room(rx, ry, best, r) - now) / GAIN)
}

/** How much of its pen a closed counter takes where it is tightest, so that it stays round: all of it while it fits, never under four fifths. */
const OPEN = 0.12, THINNEST = 0.8
export const thinned = (r: Exclude<Roundness, number>, rx: number, ry: number) => {
  const takes = 1 - room(rx, ry, fitted(r, rx, ry), r), over = Math.max(0, 1 - (1 - OPEN) / Math.max(1e-6, takes)), most = 1 - THINNEST
  return 1 - most * Math.tanh(over / most)
}

/** The part of a quarter of a superellipse between two angles of the same quadrant. */
const cutArc = (cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, k: number): [Pt, Pt, Pt, Pt] => {
  const base = Math.floor(Math.min(a0, a1) / 90 + 1e-9) * 90, on = (a: number, l = 1) => pt(Math.round(Math.cos(rad(a)) * 1e12) / 1e12 * l, Math.round(Math.sin(rad(a)) * 1e12) / 1e12 * l), p = on(base), q = on(base + 90)
  const whole: [Pt, Pt, Pt, Pt] = [p, pt(p.x + q.x * k, p.y + q.y * k), pt(q.x + p.x * k, q.y + p.y * k), q]
  const at = (a: number) => {
    const u = a - base
    if (u < 1e-6 || u > 90 - 1e-6) return u < 45 ? 0 : 1
    let lo = 0, hi = 1
    for (let i = 0; i < 45; i++) { const m = (lo + hi) / 2, o = cubicAt(...whole, m); Math.atan2(o.x * q.x + o.y * q.y, o.x * p.x + o.y * p.y) < rad(u) ? (lo = m) : (hi = m) }
    return (lo + hi) / 2
  }
  const s = at(a0), e = at(a1), bloom = (u: number, v: number, w: number) => { const f = (a: Pt, b: Pt, t: number) => lerpPt(a, b, t), [a, b, c, d] = whole, x = f(a, b, u), y = f(b, c, u), z = f(c, d, u); return f(f(x, y, v), f(y, z, v), w) }
  return [bloom(s, s, s), bloom(s, s, e), bloom(s, e, e), bloom(e, e, e)].map((o) => pt(cx + rx * o.x, cy + ry * o.y)) as [Pt, Pt, Pt, Pt]
}

export type Sk = {
  line: (x: number, y: number, o?: NodeOpts) => Sk
  curve: (c1: Pt, c2: Pt, x: number, y: number, o?: NodeOpts) => Sk
  /** Quarter (super)ellipse to (x,y); `axis` = direction of the start tangent. */
  quad: (x: number, y: number, axis: 'h' | 'v', k: number, o?: NodeOpts) => Sk
  /** Elliptical arc around (cx,cy) from current point's angle a0 to a1 (degrees, ≤ 90° span), radii rx, ry. */
  arc: (cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, kScale: Roundness, o?: NodeOpts) => Sk
  /** Quarter back to the first node and close. */
  closeQuad: (axis: 'h' | 'v', k: number) => Stroke
  close: () => Stroke
  done: (start?: Cap, end?: Cap) => Stroke
  last: () => Pt
}

export const sk = (x: number, y: number, o: NodeOpts = {}): Sk => {
  const nodes: SkNode[] = [{ p: pt(x, y), ...o }]
  const segs: SkSeg[] = []
  const cur = () => nodes[nodes.length - 1].p
  const quadCtrl = (a: Pt, b: Pt, axis: 'h' | 'v', k: number) => {
    const dx = b.x - a.x, dy = b.y - a.y
    return axis === 'h'
      ? { c1: pt(a.x + dx * k, a.y), c2: pt(b.x, b.y - dy * k) }
      : { c1: pt(a.x, a.y + dy * k), c2: pt(b.x - dx * k, b.y) }
  }
  const api: Sk = {
    line: (x2, y2, no = {}) => {
      segs.push({ kind: 'L' })
      nodes.push({ p: pt(x2, y2), ...no })
      return api
    },
    curve: (c1, c2, x2, y2, no = {}) => {
      segs.push({ kind: 'C', c1, c2 })
      nodes.push({ p: pt(x2, y2), ...no })
      return api
    },
    quad: (x2, y2, axis, k, no = {}) => {
      const { c1, c2 } = quadCtrl(cur(), pt(x2, y2), axis, k)
      return api.curve(c1, c2, x2, y2, no)
    },
    arc: (cx, cy, rx, ry, a0, a1, kScale, no = {}) => {
      if (typeof kScale !== 'number') {
        const [p, c1, c2, q] = cutArc(cx, cy, rx, ry, a0, a1, fitted(kScale, rx, ry))
        // a stroke that begins with the arc begins on it
        if (nodes.length === 1) nodes[0].p = p
        return api.curve(c1, c2, q.x, q.y, no)
      }
      const t0 = rad(a0), t1 = rad(a1)
      const h = (4 / 3) * Math.tan((t1 - t0) / 4) * kScale
      const p0 = pt(cx + rx * Math.cos(t0), cy + ry * Math.sin(t0))
      const p1 = pt(cx + rx * Math.cos(t1), cy + ry * Math.sin(t1))
      const c1 = pt(p0.x - h * rx * Math.sin(t0), p0.y + h * ry * Math.cos(t0))
      const c2 = pt(p1.x + h * rx * Math.sin(t1), p1.y - h * ry * Math.cos(t1))
      return api.curve(c1, c2, p1.x, p1.y, no)
    },
    closeQuad: (axis, k) => {
      const { c1, c2 } = quadCtrl(cur(), nodes[0].p, axis, k)
      segs.push({ kind: 'C', c1, c2 })
      return { nodes, segs, closed: true }
    },
    close: () => {
      segs.push({ kind: 'L' })
      return { nodes, segs, closed: true }
    },
    done: (start, end) => ({ nodes, segs, start, end }),
    last: cur,
  }
  return api
}

/** Point on an ellipse at angle a (degrees). */
export const onEllipse = (cx: number, cy: number, rx: number, ry: number, a: number): Pt =>
  pt(cx + rx * Math.cos(rad(a)), cy + ry * Math.sin(rad(a)))
