import { type Box, type Contour, lerp, pt } from '../geometry'
import type { Ctx } from '../params'
import { sk } from '../skeleton'
import type { Stroke } from '../stroke'
import { sideBearing } from '../build'
import type { Drawn, GlyphDef } from './types'
import { commaShape } from './punct'
import { dot, dotSize, hbar, inkBox, line, mirror, ring, rot180, soft } from './shapes'

export type MarkId =
  | 'acute' | 'grave' | 'circumflex' | 'caron' | 'tilde' | 'dieresis' | 'dotaccent' | 'ring' | 'macron' | 'breve' | 'hungarumlaut'
  | 'cedilla' | 'ogonek' | 'commabelow' | 'commaturned' | 'caronvert'
type Part = { strokes: Stroke[]; contours: Contour[] }

const space = (c: Ctx) => Math.max(c.asc - c.xh, c.xh * 0.38)
const metrics = (c: Ctx, cap: boolean) => ({
  mw: lerp(c.H, c.V, 0.75) * (cap ? 0.86 : 0.9),
  gap: cap ? Math.max(c.V * 0.32, c.ch * 0.05) : Math.max(c.V * 0.42, space(c) * 0.2),
  h: cap ? space(c) * 0.42 + c.V * 0.22 : space(c) * 0.6 + c.V * 0.25,
})

const S = (...strokes: Stroke[]): Part => ({ strokes, contours: [] })
const seg = (x0: number, y0: number, w0: number, x1: number, y1: number, w1: number, start: Stroke['start'], end: Stroke['end']): Stroke => ({
  nodes: [{ p: pt(x0, y0), w: w0 }, { p: pt(x1, y1), w: w1 }],
  segs: [{ kind: 'L' }],
  start,
  end,
})

const acute = (c: Ctx, x: number, y0: number, cap: boolean, dxF?: number): Stroke => {
  const m = metrics(c, cap)
  const ht = cap ? m.h * 0.9 : m.h
  const dx = dxF ?? (cap ? m.h * 0.62 : m.h * 0.36 + m.mw * 0.15)
  return seg(x - dx, y0 + m.mw * 0.22, m.mw * 0.55, x + dx, y0 + ht - m.mw * 0.3, m.mw, soft(c), soft(c))
}

/** A mark positioned at anchor x over (or under) a base whose relevant edge is yBase. */
export const markPart = (c: Ctx, id: MarkId, x: number, yBase: number, cap: boolean): Part => {
  const m = metrics(c, cap)
  const y0 = yBase + m.gap + (yBase > 0 ? c.os * 0.5 : 0)
  switch (id) {
    case 'acute':
      return S(acute(c, x, y0, cap))
    case 'grave':
      return S(mirror(acute(c, x, y0, cap), x))
    case 'hungarumlaut': {
      const sep = m.mw * 0.55 + c.w(c.xh * 0.07)
      const dx = cap ? m.h * 0.42 : m.h * 0.26 + m.mw * 0.1
      return S(acute(c, x - sep, y0, cap, dx), acute(c, x + sep, y0, cap, dx))
    }
    case 'circumflex':
    case 'caron': {
      const cw = cap ? m.h * 1.15 + m.mw * 0.3 : m.h * 0.75 + m.mw * 0.3
      const ht = cap ? m.h * 0.82 : m.h * 0.88
      const t = m.mw * 0.84, tl = t * lerp(1, c.H / c.V, 0.5)
      const [ya, yb] = id === 'circumflex' ? [y0, y0 + ht] : [y0 + ht, y0]
      return S(line(x - cw, ya, x, yb, c.flat(0), c.flat(0), tl), line(x, yb, x + cw, ya, c.flat(0), c.flat(0), t))
    }
    case 'tilde': {
      const tw = cap ? m.h * 1.1 + m.mw * 0.2 : m.h * 0.8 + m.mw * 0.25
      const tt = Math.min(m.mw * 0.8, m.h * 0.42)
      const th = Math.max(cap ? m.h * 0.5 : m.h * 0.56, tt * 1.9)
      const L = pt(x - tw, y0 + tt / 2 + (th - tt) * 0.12), H1 = pt(x - tw * 0.4, y0 + th - tt / 2)
      const T1 = pt(x + tw * 0.4, y0 + tt / 2), R = pt(x + tw, y0 + th - tt / 2 - (th - tt) * 0.12)
      const tH = tt * lerp(1, c.H / c.V, 0.6)
      return S(
        sk(L.x, L.y, { w: tt })
          .curve(pt(L.x + tw * 0.1, L.y + (H1.y - L.y) * 0.6), pt(H1.x - tw * 0.3, H1.y), H1.x, H1.y, { w: tH })
          .curve(pt(H1.x + tw * 0.42, H1.y), pt(T1.x - tw * 0.42, T1.y), T1.x, T1.y, { w: tH })
          .curve(pt(T1.x + tw * 0.3, T1.y), pt(R.x - tw * 0.1, R.y - (R.y - T1.y) * 0.6), R.x, R.y, { w: tt })
          .done(soft(c), soft(c)),
      )
    }
    case 'dieresis': {
      const dd = dotSize(c) * (cap ? 0.86 : 0.92)
      const sep = dd * 0.5 + c.w(c.xh * 0.07) + c.V * 0.12
      return { strokes: [], contours: [dot(c, x - sep, y0 + dd / 2, dd), dot(c, x + sep, y0 + dd / 2, dd)] }
    }
    case 'dotaccent': {
      const dd = dotSize(c) * (cap ? 0.86 : 0.92)
      return { strokes: [], contours: [dot(c, x, y0 + dd / 2, dd)] }
    }
    case 'ring': {
      const R = cap ? m.h * 0.52 : m.h * 0.5
      const t = Math.min(m.mw * 0.72, R * 0.55)
      return S(ring(c, x, y0 + R, R, R, t, t * 0.9))
    }
    case 'macron': {
      const L = cap ? m.h * 1.2 + m.mw * 0.2 : m.h * 0.8 + m.mw * 0.2
      const tm = m.mw * 0.72
      return S(hbar(c, x - L, x + L, y0 + tm / 2 + (cap ? 0 : m.h * 0.15), tm, soft(c), soft(c)))
    }
    case 'breve': {
      const bw = cap ? m.h * 0.95 : m.h * 0.72 + m.mw * 0.1
      const bh = cap ? m.h * 0.62 : m.h * 0.7
      const tb = Math.min(m.mw * 0.8, bw * 0.55)
      const rx = bw - tb / 2, ry = bh - tb / 2, cy = y0 + bh, k = c.kScale
      return S(
        sk(x - rx, cy, { w: tb })
          .arc(x, cy, rx, ry, 180, 225, k, { w: tb * 0.95 })
          .arc(x, cy, rx, ry, 225, 270, k, { w: tb * lerp(1, c.H / c.V, 0.7) })
          .arc(x, cy, rx, ry, 270, 315, k, { w: tb * 0.95 })
          .arc(x, cy, rx, ry, 315, 360, k, { w: tb })
          .done(c.flat(0), c.flat(0)),
      )
    }
    case 'cedilla': {
      const mb = metrics(c, false)
      const r = c.w(c.xh * 0.085) + c.V * 0.3
      const nh = Math.max(c.V * 0.22, -c.dsc * 0.1)
      const tn = mb.mw * 0.58, tcu = Math.min(mb.mw * 0.6, r * 0.75)
      const B = pt(x, -nh), C = pt(x + r * 0.95, -nh - r * 0.8), D = pt(x - r * 0.95, -nh - r * 1.7)
      return S(
        sk(x, c.Ht * 0.5, { w: tn })
          .line(B.x, B.y, { w: tn, corner: true })
          .curve(pt(B.x + r * 0.6, B.y), pt(C.x, C.y + r * 0.42), C.x, C.y, { w: tcu })
          .curve(pt(C.x, C.y - r * 0.5), pt(D.x + r * 0.75, D.y), D.x, D.y, { w: tcu * 0.6 })
          .done(c.flat(0), soft(c)),
      )
    }
    case 'ogonek': {
      const mb = metrics(c, false)
      const r = c.w(c.xh * 0.1) + c.V * 0.36
      const A = pt(x, c.Ht * 0.45), B = pt(x - r * 0.72, -r * 0.95), C = pt(x + r * 0.4, -r * 1.95)
      return S(
        sk(A.x, A.y, { w: mb.mw * 0.78 })
          .curve(pt(A.x - r * 0.18, A.y - r * 0.5), pt(B.x, B.y + r * 0.55), B.x, B.y, { w: Math.min(mb.mw * 0.8, r * 0.8) })
          .curve(pt(B.x, B.y - r * 0.55), pt(C.x - r * 0.55, C.y - r * 0.02), C.x, C.y, { w: mb.mw * 0.32 })
          .done(c.flat(), soft(c)),
      )
    }
    case 'commabelow': {
      const d = dotSize(c) * 0.74
      const g = Math.max(c.V * 0.3, 26)
      return S(commaShape(c, x + d * 0.16, -g, d, Math.max(-c.dsc * 0.78 - g, d * 1.3)))
    }
    case 'commaturned': {
      const d = dotSize(c) * 0.74
      const q = commaShape(c, x, 0, d, space(c) * 0.75)
      const len = -q.nodes[1].p.y + (c.p.terminal === 'round' ? d / 2 : 0)
      const yb = y0, yt = y0 + len
      return S(rot180({ ...q, nodes: q.nodes.map((n) => ({ ...n, p: pt(n.p.x, n.p.y + yt) })) }, x - d * 0.2, (yb + yt) / 2))
    }
    case 'caronvert': {
      const d = dotSize(c) * 0.86
      return S(commaShape(c, x + d * 0.5, yBase, d, Math.max((c.asc - c.xh) * 0.95, d * 1.3)))
    }
  }
}

// ---- composites ----

export type Place = { mark: MarkId; x?: (b: Box, c: Ctx, ax: number) => number; y?: (c: Ctx) => number; cap?: boolean }
const BELOW: MarkId[] = ['cedilla', 'ogonek', 'commabelow']

/** Every accent of a letter stands on the same drawing of it. Only for the exact stroke, whose edges are worth sharing. */
const bases = new WeakMap<Ctx, Map<object, Drawn>>()
const drawnBase = (base: { draw: (c: Ctx) => Drawn }, c: Ctx) => {
  if (c.pen.edge !== 'exact') return base.draw(c)
  const seen = bases.get(c) ?? new Map<object, Drawn>(), d = seen.get(base) ?? base.draw(c)
  bases.set(c, seen.set(base, d))
  return d
}

/** Base + marks; keeps the base's advance (bearings measured from the composite ink) unless `grow`. */
export const composite = (name: string, unicode: number, base: GlyphDef, places: Place[], grow = false): GlyphDef => ({
  name,
  unicode,
  category: 'accented',
  base: base.name,
  kl: base.kl,
  kr: grow ? undefined : base.kr,
  draw: (c: Ctx): Drawn => {
    const d = drawnBase(base, c)
    const b = inkBox(c, d)
    const sans = c.p.serif !== 'slab' ? d : base.draw({ ...c, p: { ...c.p, serif: 'none' } })
    const ab = sans === d ? b : inkBox(c, sans)
    const ax = sans.anchorX ?? (ab.xMin + ab.xMax) / 2
    const upper = base.category === 'upper'
    const parts = places.map((pl) => {
      const below = BELOW.includes(pl.mark)
      const yBase = pl.y?.(c) ?? (below ? 0 : upper ? c.ch : c.xh)
      return markPart(c, pl.mark, pl.x?.(ab, c, ax) ?? ax, yBase, pl.cap ?? (upper && !below))
    })
    const out: Drawn = { ...d, strokes: [...d.strokes, ...parts.flatMap((p) => p.strokes)], contours: [...(d.contours ?? []), ...parts.flatMap((p) => p.contours)] }
    const ob = inkBox(c, out)
    const lsb = (d.lsb ?? sideBearing(c, d.left, base.category)) - (b.xMin - ob.xMin)
    const rsb = grow ? sideBearing(c, 'diag', base.category) : (d.rsb ?? sideBearing(c, d.right, base.category)) - (ob.xMax - b.xMax)
    return { ...out, lsb, rsb }
  },
})

/** Spacing (standalone) mark glyph. */
export const spacingMark = (id: MarkId) => (c: Ctx): Drawn => {
  const p = markPart(c, id, 0, BELOW.includes(id) ? 0 : c.xh, false)
  return { strokes: p.strokes, contours: p.contours, left: 'diag', right: 'diag' }
}
