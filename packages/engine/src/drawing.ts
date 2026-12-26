import { type Contour, type Pt, type Seg, add, bounds, contourArea, contoursToSvgPath, flatten, len, mapContour, near, mul, norm, pt, reverseContour, skewX, sub } from './geometry'
import { type Ctx, type Params, resolve } from './params'
import type { Drawn, GlyphDef } from './glyphs/types'
import { type Wear, endSerif, peak, serifOf } from './glyphs/serif'
import { slab } from './glyphs/shapes'
import { type Cap, type SkNode, type SkSeg, type Stroke, expandStroke, penThickness } from './stroke'
import { sideBearing } from './build'

/** One master's outline: closed SVG path data in font units (y up), in the coordinates seen on screen, and the advance. */
export type OutlineLayer = {
  d: string
  adv: number
  /** slant and spacing knobs when it was drawn: later changes apply as a difference */
  slant?: number
  spacing?: number
}
export const ENDS = ['auto', 'flat', 'round', 'serif', 'serif-l', 'serif-r'] as const
export type StrokeEnd = (typeof ENDS)[number]
/** A skeleton stroke: one SVG subpath (closed with Z), pen multipliers per node, and what each end wears. */
export type DrawnStroke = { d: string; ws?: number[]; ends?: [StrokeEnd, StrokeEnd] }
/** The knobs a skeleton was drawn with: when they change, it follows them. */
export type Frame = Pick<Params, 'xHeight' | 'capHeight' | 'ascender' | 'descender' | 'width' | 'weight' | 'slant' | 'spacing'>
export type Drawing =
  | { kind: 'outline'; masters: Record<string, OutlineLayer> }
  | { kind: 'strokes'; strokes: DrawnStroke[]; ref: Frame; lsb: number; rsb: number }

/** Offsets on the points of the outline the knobs give: [contour, point, dx, dy]. Points run p0, then c1 c2 p1 or p1 per segment. */
export type Retouch = { sig: string; moves: [number, number, number, number][] }

/** Share of each master in what is being drawn. */
export type Mix = Record<string, number>

/** Room for the busiest converted letter (an M of Espina: 86,000 characters). */
export const MAX_PATH = 120_000
const NUM = /[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/gi

type Sub = { start: Pt; segs: Seg[]; closed: boolean }
/** SVG path data → subpaths. Reads M L H V C S Q T Z in both cases; anything else is an error. */
export const parsePath = (d: string): Sub[] => {
  if (d.length > MAX_PATH) throw new Error(`path over ${MAX_PATH} characters`)
  const subs: Sub[] = []
  let cur = pt(0, 0), last: { c: Pt; kind: 'C' | 'Q' } | null = null
  const push = (g: Seg) => {
    const s = subs[subs.length - 1]
    if (!s) throw new Error('a path starts with M')
    s.segs.push(g)
    cur = g.p1
  }
  const junk = d.replace(/[MLHVCSQTZ]/gi, ' ').replace(NUM, ' ').replace(/[\s,]/g, '')
  if (junk) throw new Error(`cannot read "${junk.slice(0, 12)}" in the path (use M L H V C S Q T Z)`)
  for (const [, op, args] of d.matchAll(/([MLHVCSQTZ])([^MLHVCSQTZ]*)/gi)) {
    const n = (args.match(NUM) ?? []).map(Number), rel = op === op.toLowerCase(), k = op.toUpperCase()
    if (n.some((v) => !Number.isFinite(v) || Math.abs(v) > 20_000)) throw new Error('path coordinates must be finite and within ±20000')
    if (k === 'Z') {
      const s = subs[subs.length - 1]
      if (s) {
        if (!near(cur, s.start, 0.005)) s.segs.push({ kind: 'L', p0: cur, p1: s.start })
        s.closed = true
        cur = s.start
      }
      last = null
      continue
    }
    const size = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2 }[k]!
    if (!n.length || n.length % size) throw new Error(`"${op}" takes groups of ${size} numbers`)
    for (let i = 0; i < n.length; i += size) {
      const o = rel ? cur : pt(0, 0), at = (j: number) => pt(n[i + j] + o.x, n[i + j + 1] + o.y), from = cur
      const mirrored = (kind: 'C' | 'Q') => (last?.kind === kind ? pt(2 * from.x - last.c.x, 2 * from.y - last.c.y) : from)
      if (k === 'M' && i === 0) {
        cur = at(0)
        subs.push({ start: cur, segs: [], closed: false })
        last = null
        continue
      }
      if (k === 'C' || k === 'S') {
        const c1 = k === 'C' ? at(0) : mirrored('C'), c2 = at(k === 'C' ? 2 : 0)
        push({ kind: 'C', p0: from, c1, c2, p1: at(k === 'C' ? 4 : 2) })
        last = { c: c2, kind: 'C' }
      } else if (k === 'Q' || k === 'T') {
        const q = k === 'Q' ? at(0) : mirrored('Q'), p1 = at(k === 'Q' ? 2 : 0), third = (a: Pt) => pt(a.x + ((q.x - a.x) * 2) / 3, a.y + ((q.y - a.y) * 2) / 3)
        push({ kind: 'C', p0: from, c1: third(from), c2: third(p1), p1 })
        last = { c: q, kind: 'Q' }
      } else {
        push({ kind: 'L', p0: from, p1: k === 'H' ? pt(n[i] + (rel ? from.x : 0), from.y) : k === 'V' ? pt(from.x, n[i] + (rel ? from.y : 0)) : at(0) })
        last = null
      }
    }
  }
  return subs.filter((s) => s.segs.length)
}

const CACHE_CHARS = 8e6
const parsed = new Map<string, Contour[]>()
let parsedChars = 0
/** Closed contours of a path, cached by its text (callers never mutate them). */
export const pathContours = (d: string): Contour[] => {
  let c = parsed.get(d)
  if (!c) {
    if ((parsedChars += d.length + 64) > CACHE_CHARS) parsed.clear(), (parsedChars = d.length + 64)
    parsed.set(d, (c = parsePath(d).map(({ start, segs, closed }) => {
      const end = segs[segs.length - 1].p1
      return closed || near(end, start, 0.005) ? segs : [...segs, { kind: 'L' as const, p0: end, p1: start }]
    })))
  }
  return c
}

export const contourPoints = (c: Contour): Pt[] => c.flatMap((s, i) => [...(i ? [] : [s.p0]), ...(s.kind === 'C' ? [s.c1, s.c2] : []), ...(i === c.length - 1 ? [] : [s.p1])])
/** Contour and segment types: two drawings with the same signature interpolate. */
export const signature = (cs: Contour[]) => cs.map((c) => c.map((s) => s.kind).join('')).join('|')

/** Rebuild contours of the same structure with every point passed through `f(contour, point index, point)`. */
export const mapPoints = (cs: Contour[], f: (c: number, i: number, p: Pt) => Pt): Contour[] =>
  cs.map((c, ci) => {
    const pts = contourPoints(c).map((p, i) => f(ci, i, p))
    let k = 0
    return c.map((s, si): Seg => {
      const p0 = pts[k]
      const next = (o: number) => pts[(k + o) % pts.length]
      const g: Seg = s.kind === 'C' ? { kind: 'C', p0, c1: next(1), c2: next(2), p1: si === c.length - 1 ? pts[0] : next(3) } : { kind: 'L', p0, p1: si === c.length - 1 ? pts[0] : next(1) }
      k += s.kind === 'C' ? 3 : 1
      return g
    })
  })

const inside = (p: Pt, poly: Pt[]) => poly.reduce((odd, a, i) => {
  const b = poly[(i + 1) % poly.length]
  return a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x ? !odd : odd
}, false)
/** Which contours to reverse so shapes are solid and what they hold is a hole (outer clockwise, y up). Read it from one master and apply it to all. */
export const misturned = (cs: Contour[]): boolean[] => {
  const polys = cs.map((c) => flatten(c, 8))
  return cs.map((c, i) => {
    const depth = polys.filter((q, j) => j !== i && polys[i].every((p) => inside(p, q))).length
    return depth % 2 === 0 ? contourArea(c) > 0 : contourArea(c) < 0
  })
}
export const turned = (cs: Contour[], flip: boolean[]) => cs.map((c, i) => (flip[i] ? reverseContour(c) : c))

/** The drawing with clean paths and holes that cut: what tools store when a path comes from outside the editor. */
export const tidyOutline = (dr: Extract<Drawing, { kind: 'outline' }>): Drawing => {
  const layers = Object.entries(dr.masters), flip = layers.length ? misturned(pathContours(layers[0][1].d)) : []
  return { ...dr, masters: Object.fromEntries(layers.map(([id, l]) => [id, { ...l, d: contoursToSvgPath(turned(pathContours(l.d), flip)) }])) }
}

/** Why a drawing cannot be stored in a project with these masters; null when it can. */
export const drawingProblem = (dr: Drawing, masters: string[]): string | null => {
  try {
    if (dr.kind === 'strokes') {
      const bad = dr.strokes.findIndex((s) => parsePath(s.d).length !== 1)
      return !dr.strokes.length ? 'a stroke drawing needs at least one stroke' : bad >= 0 ? `stroke ${bad} must be exactly one subpath` : null
    }
    const missing = masters.filter((m) => !dr.masters[m]), unknown = Object.keys(dr.masters).filter((m) => !masters.includes(m))
    if (missing.length || unknown.length) return `an outline needs one layer per master (${masters.join(', ')})${missing.length ? `; missing ${missing.join(', ')}` : ''}${unknown.length ? `; unknown ${unknown.join(', ')}` : ''}`
    const sigs = masters.map((m) => signature(pathContours(dr.masters[m].d))), odd = sigs.findIndex((s) => s !== sigs[0])
    return odd > 0 ? `masters "${masters[0]}" and "${masters[odd]}" differ in structure, so weights cannot interpolate: ${sigs[0]} vs ${sigs[odd]}` : null
  } catch (e) {
    return e instanceof Error ? e.message : String(e)
  }
}

// ---- drawing → what the glyph builder takes ----------------------------------------------

const outlineDraw = (dr: Extract<Drawing, { kind: 'outline' }>, mix: Mix, home: string) => (c: Ctx): Drawn => {
  const own = Object.entries(mix).filter(([id, w]) => w && dr.masters[id])
  const first = dr.masters[home] ?? Object.values(dr.masters)[0]
  const parts = (own.length ? own.map(([id, w]) => ({ l: dr.masters[id], w })) : [{ l: first, w: 1 }]).map(({ l, w }) => {
    const up = l.slant ? skewX(-l.slant) : null, cs = pathContours(l.d)
    return { w, adv: l.adv, cs: up ? cs.map((x) => mapContour(x, up)) : cs, air: l.spacing ? c.p.spacing / l.spacing : 1 }
  })
  const total = parts.reduce((s, p) => s + p.w, 0), sum = (f: (p: (typeof parts)[number]) => number) => parts.reduce((s, p) => s + (f(p) * p.w) / total, 0)
  const pts = parts.length > 1 ? parts.map((p) => p.cs.map(contourPoints)) : []
  const contours = parts.length > 1 ? mapPoints(parts[0].cs, (ci, i) => parts.reduce((a, p, k) => pt(a.x + (pts[k][ci][i].x * p.w) / total, a.y + (pts[k][ci][i].y * p.w) / total), pt(0, 0))) : parts[0].cs
  const b = bounds(contours), adv = sum((p) => p.adv), air = sum((p) => p.air)
  return b ? { strokes: [], contours, left: 'none', right: 'none', lsb: b.xMin * air, rsb: (adv - b.xMax) * air } : { strokes: [], contours: [], left: 'none', right: 'none', advance: Math.round(adv) }
}

/** Heights move zone by zone; widths by the width knob, plus the room heavier stems need. */
const follow = (ref: Frame, p: Params, x0: number, x1: number) => {
  const zones = (f: Frame) => [f.descender, 0, f.xHeight, Math.max(f.xHeight + 1, f.capHeight), Math.max(f.xHeight + 2, f.capHeight + 1, f.ascender)]
  const a = zones(ref), b = zones(p), span = x1 - x0
  const y = (v: number) => {
    const i = Math.max(0, Math.min(3, a.findIndex((z, k) => k < 4 && v <= a[k + 1]) < 0 ? 3 : a.findIndex((z, k) => k < 4 && v <= a[k + 1])))
    return b[i] + ((v - a[i]) * (b[i + 1] - b[i])) / (a[i + 1] - a[i])
  }
  const room = 0.4 * (p.weight - ref.weight) * Math.min(1, span / (ref.xHeight * 0.4))
  const k = (p.width / ref.width) * (span > 1 ? 1 + room / span : 1)
  return (q: Pt): Pt => (Object.keys(ref).every((key) => ref[key as keyof Frame] === p[key as keyof Frame]) ? q : { x: x0 + (q.x - x0) * k, y: y(q.y) })
}

export const frameOf = (p: Params): Frame => ({ xHeight: p.xHeight, capHeight: p.capHeight, ascender: p.ascender, descender: p.descender, width: p.width, weight: p.weight, slant: p.slant, spacing: p.spacing })

/** A drawn stroke with what its ends wear: slab serifs are strokes too, book serifs are contours. */
const strokeOf = (s: DrawnStroke, c: Ctx, f: (p: Pt) => Pt): { strokes: Stroke[]; contours: Contour[] } => {
  const [{ start, segs, closed }] = parsePath(s.d)
  const list = closed && near(segs[segs.length - 1].p0, start, 0.005) ? segs.slice(0, -1) : segs
  const dirs = list.map((g) => ({ a: norm(sub(g.kind === 'C' && len(sub(g.c1, g.p0)) > 0.5 ? g.c1 : g.p1, g.p0)), b: norm(sub(g.p1, g.kind === 'C' && len(sub(g.p1, g.c2)) > 0.5 ? g.c2 : g.p0)) }))
  const n = list.length, on = [start, ...list.slice(0, closed ? -1 : undefined).map((g) => g.p1)]
  const nodes = on.map((p, i): SkNode => {
    const before = i > 0 ? dirs[i - 1].b : closed ? dirs[n - 1].b : null, after = i < n ? dirs[i].a : null
    const corner = !!before && !!after && before.x * after.x + before.y * after.y < 0.985
    return { p: f(p), ...(s.ws?.[i] !== undefined && s.ws[i] !== 1 && { ws: s.ws[i] }), ...(corner && { corner }) }
  })
  const sk: SkSeg[] = list.map((g) => (g.kind === 'L' ? { kind: 'L' } : { kind: 'C', c1: f(g.c1), c2: f(g.c2) }))
  const book = c.p.serif === 'bracket', smooth = book && !nodes.some((q) => q.corner) && { smooth: true }
  if (closed) return { strokes: [{ nodes, segs: sk, closed: true, turn: contourArea(list) > 0 ? 1 : -1, ...smooth }], contours: [] }
  const [from, to] = s.ends ?? ['auto', 'auto']
  const cap = (e: StrokeEnd, d: Pt): Cap => (e === 'round' ? { kind: 'round' } : e === 'flat' ? c.flat() : e === 'auto' ? c.term(d.x, d.y) : c.flat(0))
  const serif = (e: StrokeEnd, p: Pt, out: Pt) => (e.startsWith('serif') ? slab(c, p.x, p.y, out.y < 0 ? 'b' : 't', e === 'serif-l' ? 'l' : e === 'serif-r' ? 'r' : 'both') : [])
  const line: Stroke = { nodes, segs: sk, turn: 1, start: cap(from, dirs[0].a), end: cap(to, dirs[n - 1].b), ...smooth }
  if (!book) return { strokes: [line, ...serif(from, nodes[0].p, { x: -dirs[0].a.x, y: -dirs[0].a.y }), ...serif(to, nodes[n].p, dirs[n - 1].b)], contours: [] }
  const contours = [from, to].flatMap((e, i) => {
    if (!e.startsWith('serif')) return []
    // a book serif stands on the stroke as it is before leaning
    const g = sk[i * (n - 1)], at = i * n, { p, ws = 1 } = nodes[at], out = norm(sub(p, g.kind === 'C' ? (i ? g.c2 : g.c1) : nodes[i ? n - 1 : 1].p))
    const top = out.y > 0, w = (penThickness(c.pen, out) * ws) / Math.max(0.5, Math.abs(out.y)), flag = top && e === 'serif-l'
    const wear: Wear = flag ? { flag: 0.92 } : { ...(e !== 'serif-r' && { l: 1 }), ...(e !== 'serif-l' && { r: 1 }) }
    // the stroke stays under the slope of an oblique head
    if (flag) nodes[at] = { ...nodes[at], p: sub(p, mul(out, serifOf(c).slope * w * 0.7 + 1)) }
    return [endSerif(c, p.x, flag ? peak(c, p.y, w) : p.y, top ? 't' : 'b', wear, w, Math.abs(out.y) > 0.3 ? out.x / out.y : 0)]
  })
  return { strokes: [line], contours }
}

const strokesDraw = (dr: Extract<Drawing, { kind: 'strokes' }>) => (c: Ctx): Drawn => {
  const xs = dr.strokes.flatMap((s) => parsePath(s.d).flatMap((q) => [q.start.x, ...q.segs.map((g) => g.p1.x)]))
  const up = dr.ref.slant ? skewX(-dr.ref.slant) : (p: Pt) => p, go = follow(dr.ref, c.p, Math.min(...xs), Math.max(...xs))
  const air = sideBearing(c, 'stem', 'lower') / Math.max(1, sideBearing(resolve({ ...c.p, ...dr.ref }), 'stem', 'lower'))
  const parts = dr.strokes.map((s) => strokeOf(s, c, (p) => go(up(p))))
  return { strokes: parts.flatMap((q) => q.strokes), contours: parts.flatMap((q) => q.contours), left: 'none', right: 'none', lsb: dr.lsb * air, rsb: dr.rsb * air }
}

export const contoursOf = (d: Drawn, c: Ctx): Contour[] => [...d.strokes.flatMap((s) => expandStroke(s, c.pen)), ...(d.contours ?? [])]

/** The def drawn by the designer instead of by its library. */
export const withDrawing = (def: GlyphDef, dr: Drawing | undefined, mix: Mix, home: string): GlyphDef =>
  dr ? { ...def, draw: dr.kind === 'outline' ? outlineDraw(dr, mix, home) : strokesDraw(dr) } : def

/** Moved points over whatever outline comes out; asleep while its structure is another one. `live` keeps the skeleton, when there is one, for a skin that dresses it. */
export const withRetouch = (def: GlyphDef, r?: Retouch, live = false): GlyphDef =>
  !r?.moves.length ? def : {
    ...def,
    draw: (c) => {
      const d = def.draw(c)
      if (live && d.strokes.length) return d
      const cs = contoursOf(d, c)
      if (signature(cs) !== r.sig) return d
      const by = new Map(r.moves.map(([ci, i, dx, dy]) => [`${ci}:${i}`, pt(dx, dy)]))
      return { ...d, strokes: [], contours: mapPoints(cs, (ci, i, p) => { const m = by.get(`${ci}:${i}`); return m ? add(p, m) : p }) }
    },
  }

const moveStroke = (s: Stroke, f: (p: Pt) => Pt): Stroke => ({ ...s, nodes: s.nodes.map((n) => ({ ...n, p: f(n.p) })), segs: s.segs.map((g) => (g.kind === 'L' ? g : { ...g, c1: f(g.c1), c2: f(g.c2) })) })

/** An accented glyph over a redrawn base: the library's marks, moved to where the new base stands. */
export const overBase = (def: GlyphDef, knobs: GlyphDef, base: GlyphDef, live = false): GlyphDef => ({
  ...def,
  draw: (c) => {
    const full = def.draw(c), k = knobs.draw(c), b = base.draw(c), trim = (cs: Contour[]) => def.trim?.(cs, c) ?? cs, bc = trim(contoursOf(b, c))
    const markStrokes = full.strokes.slice(k.strokes.length), markContours = (full.contours ?? []).slice(k.contours?.length ?? 0)
    const marks: Contour[] = [...markStrokes.flatMap((s) => expandStroke(s, c.pen)), ...markContours]
    const kb = bounds(trim(contoursOf(k, c))), bb = bounds(bc)
    if (!kb || !bb) return full
    const dx = (bb.xMin + bb.xMax - kb.xMin - kb.xMax) / 2, dy = bb.yMax - kb.yMax
    const shift = (m: Contour) => { const box = bounds([m])!, above = box.yMin + box.yMax > kb.yMin + kb.yMax, x = box.xMin >= kb.xMax ? bb.xMax - kb.xMax : dx; return (p: Pt) => ({ x: p.x + x, y: p.y + (above ? dy : 0) }) }
    const moved = marks.map((m) => mapContour(m, shift(m)))
    // its own sides, as far from the base as the library sets them, plus whatever the new base gains or loses
    const contours = [...bc, ...moved], ob = bounds(contours)!, fb = bounds(contoursOf(full, c))!
    const side = (d: Drawn, k: 'lsb' | 'rsb', cat: GlyphDef['category']) => d[k] ?? sideBearing(c, k === 'lsb' ? d.left : d.right, cat)
    const lsb = side(full, 'lsb', def.category) + (kb.xMin - fb.xMin) + side(b, 'lsb', knobs.category) - side(k, 'lsb', knobs.category) - (bb.xMin - ob.xMin)
    const rsb = side(full, 'rsb', def.category) + (fb.xMax - kb.xMax) + side(b, 'rsb', knobs.category) - side(k, 'rsb', knobs.category) - (ob.xMax - bb.xMax)
    if (live && b.strokes.length) return { strokes: [...b.strokes, ...markStrokes.map((s) => moveStroke(s, shift(expandStroke(s, c.pen)[0])))], contours: [...(b.contours ?? []), ...markContours.map((m) => mapContour(m, shift(m)))], left: b.left, right: b.right, lsb, rsb }
    return { strokes: [], contours, left: b.left, right: b.right, lsb, rsb }
  },
})
