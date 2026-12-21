import { type Pt, pt, rad } from './geometry'
import type { Cap, SkNode, SkSeg, Stroke } from './stroke'

type NodeOpts = Omit<SkNode, 'p'>

export type Sk = {
  line: (x: number, y: number, o?: NodeOpts) => Sk
  curve: (c1: Pt, c2: Pt, x: number, y: number, o?: NodeOpts) => Sk
  /** Quarter (super)ellipse to (x,y); `axis` = direction of the start tangent. */
  quad: (x: number, y: number, axis: 'h' | 'v', k: number, o?: NodeOpts) => Sk
  /** Elliptical arc around (cx,cy) from current point's angle a0 to a1 (degrees, ≤ 90° span), radii rx, ry. */
  arc: (cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, kScale: number, o?: NodeOpts) => Sk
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
