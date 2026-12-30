import {
  type Contour, type DrawnStroke, type Drawing, type GlyphEdit, type Master, type OutlineLayer, type Params, type Project, type Pt, type Stroke, type StrokeEnd,
  DRAWING_LIMITS as L, bounds, contoursOf, contoursToSvgPath, emptyOutline, frameOf, misturned, outlineOf, paramsOf, parsePath, pathContours, penThickness, timesOf, pt, resolve, signature, skewX, sub, add, norm, len, withDrawing,
} from '@lab/engine'
import { type Path, mapPath, pathToSvg, read, reversed } from './draw'
import { clampTo } from './limits'
import { applyDeltas, bareOf, buildOne, glyphDef, glyphSet, knobsProject, paramsKey, stageOf, type Stage } from './engine'

/** How free a letter is: each grade keeps fewer decisions for the knobs. */
export type Grade = 'perillas' | 'retoque' | 'trazo' | 'contorno'
export const gradeOf = (e?: GlyphEdit): Grade => (e?.drawing ? (e.drawing.kind === 'outline' ? 'contorno' : 'trazo') : e?.retouch ? 'retoque' : 'perillas')

/** Whose layer an outline edit writes, and the params the designer is looking at. */
export type Where = { master: string | 'all'; params: Params }
/** A change to the paths on screen. On an outline it runs once per master, so it may only depend on their structure. */
export type Op = (paths: Path[], master: string) => Path[]

const closed = (cs: Contour[]): Path[] => cs.map((segs) => ({ segs, closed: true }))
const contours = (ps: Path[]) => ps.map((p) => p.segs)
/** The letter's edit; an accent without one starts from what it takes from its base, or the first change of its own would drop it. */
const editOf = (p: Project, name: string): GlyphEdit => {
  const own = p.glyphEdits[name], base = own ? undefined : p.glyphEdits[glyphDef(name, p)?.base ?? '']
  return own ?? pure({ paramDeltas: base?.paramDeltas, nudges: base?.nudges })
}
const pure = <T extends object>(o: T) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T
const place = (p: Project, name: string, e: GlyphEdit): Project => ({ ...p, glyphEdits: { ...p.glyphEdits, [name]: e } })
const paramsFor = (p: Project, name: string, m: Master) => applyDeltas(paramsOf(p, m), p.glyphEdits[name]?.paramDeltas)

/** Whether two places are one point of the design space: an axis that either leaves out is at its default. */
export const sameAt = (axes: Project['axes'], a: Record<string, number>, b: Record<string, number>) => axes.every((x) => (a[x.tag] ?? x.default) === (b[x.tag] ?? x.default))
export const masterAt = (p: Project, loc: Record<string, number>) => p.masters.find((m) => sameAt(p.axes, m.location, loc))
export const nearestMaster = (p: Project, loc: Record<string, number>) => {
  const far = (m: Master) => Math.hypot(...p.axes.map((a) => ((m.location[a.tag] ?? a.default) - (loc[a.tag] ?? a.default)) / (a.max - a.min || 1)))
  return p.masters.reduce((b, m) => (far(m) < far(b) ? m : b))
}

// ---- outline of its own ------------------------------------------------------------------

/** A layer as it is seen now, in the terms a layer is stored in: today's slant and spacing, without the glyph's own margin deltas. */
const seenLayer = (p: Project, name: string, m: Master, l: OutlineLayer): { layer: OutlineLayer; paths: Path[]; back: number } => {
  const q = paramsFor(p, name, m), e = p.glyphEdits[name], back = e?.lsb ?? 0
  const same = (l.slant ?? 0) === q.slant && (l.spacing ?? q.spacing) === q.spacing
  const st = same ? null : stageOf(p, paramsOf(p, m), name)
  const lean = skewX(q.slant), cs = st ? contoursOf(st.d, st.c).map((segs) => mapPath({ segs, closed: true }, (v) => lean({ x: v.x + st.dx - back, y: v.y }))) : closed(pathContours(l.d))
  const adv = st ? Math.round(st.left + st.right + st.box.xMax - st.box.xMin) - back - (e?.rsb ?? 0) : l.adv
  return { layer: pure({ d: l.d, adv, slant: q.slant || undefined, spacing: q.spacing }), paths: back ? cs.map((c) => mapPath(c, (v) => pt(v.x + back, v.y))) : cs, back }
}
type Outline = Extract<Drawing, { kind: 'outline' }>
const editOutline = (p: Project, name: string, o: Outline, only: string | 'all', op: Op): Outline => ({
  ...o,
  masters: Object.fromEntries(Object.entries(o.masters).map(([id, l]) => {
    const m = p.masters.find((x) => x.id === id)
    if (!m || (only !== 'all' && only !== id)) return [id, l]
    const { layer, paths, back } = seenLayer(p, name, m, l), out = op(paths, id)
    return [id, { ...layer, d: contoursToSvgPath(contours(back ? out.map((c) => mapPath(c, (v) => pt(v.x - back, v.y))) : out)) }]
  })),
})

// ---- skeleton of its own -----------------------------------------------------------------

type Strokes = Extract<Drawing, { kind: 'strokes' }>
const toPath = (s: DrawnStroke): Path => { const [q] = parsePath(s.d); return pure({ segs: q.segs, closed: q.closed, ws: s.ws, ends: s.ends }) }
const toStroke = (p: Path): DrawnStroke => pure({ d: pathToSvg(p), ws: p.ws?.some((w) => w !== 1) ? p.ws : undefined, ends: !p.closed && p.ends?.some((e) => e !== 'auto') ? p.ends : undefined })

/** From where a skeleton is stored to where it is seen, and back. The engine follows heights zone by zone and widths by one factor:
 * a probe laid on the zones of the frame it was drawn in says where each one is now. */
const strokeFrame = (p: Project, params: Params, name: string, dr: Strokes) => {
  const st = stageOf(p, params, name), def = glyphDef(name, p)
  if (!st || !def) return null
  const xs = dr.strokes.flatMap((s) => { const [q] = parsePath(s.d); return [q.start.x, ...q.segs.map((g) => g.p1.x)] })
  const x0 = Math.min(...xs), x1 = Math.max(...xs), { ref } = dr
  const ys = [ref.descender, 0, ref.xHeight, Math.max(ref.xHeight + 1, ref.capHeight), Math.max(ref.xHeight + 2, ref.capHeight + 1, ref.ascender)]
  const probe: DrawnStroke = { d: `M${x1} 0L${x0} 0${ys.map((y) => `L${x0} ${y}`).join('')}` }
  const at = withDrawing(def, { ...dr, strokes: [...dr.strokes, probe] }, {}, '').draw(st.c).strokes.at(-1)!.nodes.map((n) => n.p), Y = at.slice(2).map((q) => q.y)
  const k = x1 - x0 > 1e-6 ? (at[0].x - at[1].x) / (x1 - x0) : st.c.p.width / ref.width
  const through = (a: number[], b: number[], v: number) => { const i = Math.max(0, a.slice(1, -1).filter((z) => v > z).length); return b[i] + ((v - a[i]) * (b[i + 1] - b[i])) / (a[i + 1] - a[i]) }
  const lean = skewX(st.c.p.slant), stand = skewX(-st.c.p.slant), wasLean = skewX(ref.slant), wasStand = skewX(-ref.slant)
  return {
    st, k, x0,
    toView: (v: Pt) => { const q = wasStand(v); return lean({ x: x0 + (q.x - x0) * k + st.dx, y: through(ys, Y, q.y) }) },
    toStored: (v: Pt) => { const q = stand(v); return wasLean({ x: x0 + (q.x - st.dx - x0) / k, y: through(Y, ys, q.y) }) },
  }
}

const n2 = (v: number) => Math.round(v * 100) / 100
/** Strokes laid as they are seen, with the margins that put them there. */
const newStrokes = (p: Project, params: Params, name: string, paths: Path[], adv: number): Strokes | null => {
  const q = applyDeltas(params, p.glyphEdits[name]?.paramDeltas), e = p.glyphEdits[name] ?? {}
  const dr: Strokes = { kind: 'strokes', strokes: paths.map(toStroke), ref: frameOf(q), lsb: 0, rsb: 0 }, st = stageOf(place(p, name, { ...e, retouch: undefined, drawing: dr }), params, name)
  return st && { ...dr, lsb: n2(st.box.xMin - (e.lsb ?? 0)), rsb: n2(adv - st.box.xMax - (e.rsb ?? 0)) }
}

const editStrokes = (p: Project, params: Params, name: string, dr: Strokes, op: Op, master: string): Strokes | undefined => {
  const f = strokeFrame(p, params, name, dr)
  if (!f) return dr
  const stored = dr.strokes.map(toPath), seen = stored.map((q) => mapPath(q, f.toView)), out = op(seen, master)
  if (!out.length) return undefined
  // a point that stays where it was keeps its stored place to the last decimal
  const kept = new Map(seen.flatMap((q, i) => read(q).pts.map((v, j) => [v, read(stored[i]).pts[j]] as const)))
  const strokes = out.map((q) => (seen.includes(q) ? dr.strokes[seen.indexOf(q)] : toStroke(mapPath(q, (v) => kept.get(v) ?? f.toStored(v)))))
  const e = p.glyphEdits[name], next = { ...dr, strokes }, now = stageOf(place(p, name, { ...e, drawing: next }), params, name)
  if (!now) return next
  // the paper stays still: margins take up what the ink's edges moved
  const { st, k, x0 } = f, air = dr.lsb ? st.d.lsb! / dr.lsb : dr.rsb ? st.d.rsb! / dr.rsb : 1
  const x0b = Math.min(...out.flatMap((_, i) => read(toPath(strokes[i])).nodes.map((n) => n.p.x))), dx = st.dx - (x0b - x0) * (1 - k)
  const adv = st.left + st.right + st.box.xMax - st.box.xMin
  return { ...next, lsb: n2((now.box.xMin + dx - (e?.lsb ?? 0)) / (air || 1)), rsb: n2((adv - now.box.xMax - dx - (e?.rsb ?? 0)) / (air || 1)) }
}

// ---- retouch -----------------------------------------------------------------------------

/** The letter under the skin: what the hand edits. */
export const built = (p: Project, params: Params, name: string) => buildOne(bareOf(p), params, paramsKey(params), name)

/** Points moved over the knobs' outline, kept as offsets before margin and slant: they hold on every weight. */
const editRetouch = (p: Project, params: Params, name: string, op: Op, master: string): GlyphEdit => {
  const e = editOf(p, name), g = built(p, params, name)
  if (!g) return e
  const seen = closed(g.contours), sig = signature(g.contours), tan = Math.tan((applyDeltas(params, e.paramDeltas).slant * Math.PI) / 180)
  const by = new Map((e.retouch?.sig === sig ? e.retouch.moves : []).map(([c, i, x, y]) => [`${c}:${i}`, [c, i, x, y] as [number, number, number, number]]))
  op(seen, master).forEach((q, c) => q !== seen[c] && read(q).pts.forEach((v, i) => {
    const d = sub(v, read(seen[c]).pts[i]), k = `${c}:${i}`, was = by.get(k)
    if (d.x || d.y) by.set(k, [c, i, n2((was?.[2] ?? 0) + d.x - d.y * tan), n2((was?.[3] ?? 0) + d.y)])
  }))
  const moves = [...by.values()].filter(([, , x, y]) => x || y)
  return { ...e, retouch: moves.length ? { sig, moves } : undefined }
}
/** A retouch waits while the outline under it has another structure. */
export const isPaused = (p: Project, params: Params, name: string) => {
  const r = p.glyphEdits[name]?.retouch, g = r && !p.glyphEdits[name].drawing ? built(p, params, name) : null
  return !!r && !!g && signature(g.contours) !== r.sig
}

// ---- grades ------------------------------------------------------------------------------

/** The width the knobs would give a letter: where a drawing from nothing starts. */
const widthOf = (p: Project, params: Params, name: string) => built(knobsProject(p, name), params, name)?.advance || 600
/** An outline with nothing in it yet. What is drawn first is the same on every weight, so it takes one width: the one in view. */
const toEmpty = (p: Project, name: string, seen?: Params): GlyphEdit => {
  const blank = emptyOutline(p)
  return { ...toKnobs(p.glyphEdits[name]), drawing: { ...blank, masters: Object.fromEntries(p.masters.map((m) => [m.id, { ...blank.masters[m.id], adv: widthOf(p, seen ?? paramsOf(p, m), name) }])) } }
}
/** The letter as it looks now, as an outline per master. */
export const toOutline = (p: Project, name: string): GlyphEdit => {
  if (!glyphSet(p).has.has(name)) return toEmpty(p, name)
  const { retouch: _, ...e } = p.glyphEdits[name] ?? {}
  return { ...e, drawing: outlineOf(p, name) }
}

const heading = (q: Path, n: number) => {
  const a = q.segs[q.closed ? (n - 1 + q.segs.length) % q.segs.length : n - 1], b = q.segs[n % (q.closed ? q.segs.length : Infinity)]
  const into = a && norm(a.kind === 'C' && len(sub(a.p1, a.c2)) > 0.5 ? sub(a.p1, a.c2) : sub(a.p1, a.p0)), out = b && norm(b.kind === 'C' && len(sub(b.c1, b.p0)) > 0.5 ? sub(b.c1, b.p0) : sub(b.p1, b.p0))
  const sum = add(into ?? out, out ?? into)
  return len(sum) > 1e-6 ? norm(sum) : (out ?? into)
}
/** What the pen gives at a node of a skeleton seen at `slant`, and which way its edge lies. */
export const penAt = (params: Params, q: Path, n: number) => {
  const c = resolve(params), t = heading(mapPath(q, skewX(-params.slant)), n), side = skewX(params.slant)({ x: -t.y, y: t.x })
  return { thick: penThickness(c.pen, t), side }
}

/** The knobs' skeleton as strokes of its own, or null when the library draws this letter without one. */
export const toStrokes = (p: Project, params: Params, name: string): GlyphEdit | null => {
  const { retouch: _, drawing: __, ...e } = editOf(p, name), st = glyphDef(name, p) ? stageOf(knobsProject(p, name), params, name) : null
  if (!st?.d.strokes.length) return null
  const { c } = st, lean = skewX(c.p.slant), T = (v: Pt) => lean({ x: v.x + st.dx, y: v.y })
  const paths = st.d.strokes.map((s): Path => {
    const on = s.nodes.map((n) => n.p)
    const q: Path = { closed: !!s.closed, segs: s.segs.map((g, i) => ({ ...g, p0: on[i], p1: on[(i + 1) % on.length] })) }
    const ws = s.nodes.map((n, i) => Math.round(((n.w ?? 0) ? (n.w! * (n.ws ?? 1)) / penThickness(c.pen, heading(q, i)) : timesOf(s, i, c.pen)) * 1000) / 1000)
    const end = (cap: Stroke['start'], i: number): StrokeEnd => {
      const h = heading(q, i), auto = c.term(h.x, h.y)
      if (cap?.kind === 'round') return auto.kind === 'round' ? 'auto' : 'round'
      if (cap?.angle === undefined) return 'flat'
      return auto.kind === 'flat' && Math.abs(auto.angle! - cap.angle) < 1 ? 'auto' : Math.abs(cap.angle) < 1 && c.p.serif === 'none' ? 'serif' : 'auto'
    }
    return { ...mapPath(q, T), ws, ...(!s.closed && { ends: [end(s.start, 0), end(s.end, on.length - 1)] as [StrokeEnd, StrokeEnd] }) }
  })
  // dots are ready-made contours: a short stroke as thick as the dot
  const dots = (st.d.contours ?? []).flatMap((k): Path[] => {
    const b = bounds([k])
    if (!b) return []
    const w = b.xMax - b.xMin, h = b.yMax - b.yMin, tall = h >= w, round = k.some((g) => g.kind === 'C'), wide = Math.min(w, h), cut = round ? wide / 2 - 0.5 : 0, x = (b.xMin + b.xMax) / 2, y = (b.yMin + b.yMax) / 2
    const [p0, p1] = tall ? [pt(x, b.yMin + cut), pt(x, b.yMax - cut)] : [pt(b.xMin + cut, y), pt(b.xMax - cut, y)], ws = Math.round((wide / penThickness(c.pen, sub(p1, p0))) * 1000) / 1000
    return [{ ...mapPath({ closed: false, segs: [{ kind: 'L', p0, p1 }] }, T), ws: [ws, ws], ends: round ? ['round', 'round'] : ['flat', 'flat'] }]
  })
  const drawing = newStrokes(p, params, name, [...paths, ...dots], st.left + st.right + st.box.xMax - st.box.xMin)
  return drawing && { ...e, drawing }
}

export const toKnobs = ({ drawing: _, retouch: __, ...e }: GlyphEdit = {}): GlyphEdit => e

/** Nothing left of a letter that only exists by its drawing: it is undrawn again. */
const settle = (p: Project, name: string, e: GlyphEdit): GlyphEdit =>
  e.drawing?.kind === 'outline' && (p.blank || p.extra?.some((o) => o.name === name)) && Object.values(e.drawing.masters).every((l) => !l.d) ? toKnobs(e) : e

// ---- editing -----------------------------------------------------------------------------

/** The letter's lines as they are seen: what every edit starts from. */
export const pathsOf = (p: Project, params: Params, name: string): Path[] => {
  const dr = p.glyphEdits[name]?.drawing
  if (dr?.kind === 'strokes') { const f = strokeFrame(p, params, name, dr); return f ? dr.strokes.map((s) => mapPath(toPath(s), f.toView)) : [] }
  return glyphSet(p).has.has(name) ? closed(built(p, params, name)?.contours ?? []) : []
}

/** The letter after `op`. Moving points writes the master in hand (or all); `structural` changes run on every master, and make an
 * outline of a letter that still followed its knobs. */
export const edited = (p: Project, name: string, where: Where, op: Op, structural = false): GlyphEdit => {
  const e = p.glyphEdits[name] ?? {}, dr = e.drawing
  if (dr?.kind === 'strokes') return { ...e, drawing: editStrokes(p, where.params, name, dr, op, where.master) }
  if (dr) return settle(p, name, { ...e, drawing: editOutline(p, name, dr, structural ? 'all' : where.master, op) })
  if (!structural) return editRetouch(p, where.params, name, op, where.master)
  return edited(place(p, name, toOutline(p, name)), name, where, op, true)
}

/** Skeleton strokes as each master's pen would ink them. */
const inked = (p: Project, name: string, params: Params, paths: Path[]) => (id: string): Path[] => {
  const m = p.masters.find((x) => x.id === id) ?? p.masters[0], c = resolve(paramsFor(p, name, m)), def = glyphDef(name, p)!
  const d = withDrawing(def, { kind: 'strokes', strokes: paths.map(toStroke), ref: frameOf(applyDeltas(params, p.glyphEdits[name]?.paramDeltas)), lsb: 0, rsb: 0 }, {}, '').draw(c)
  return closed(contoursOf(d, c)).map((q) => mapPath(q, skewX(c.p.slant)))
}

/** The letter with more lines. Strokes go to a skeleton if the letter has one (or nothing yet) and are inked otherwise; contours always make an outline. */
export const withPaths = (p: Project, name: string, where: Where, kind: 'trazo' | 'contorno', more: Path[] | ((master: string) => Path[]), fresh = false): GlyphEdit => {
  const e = p.glyphEdits[name] ?? {}, empty = fresh || !glyphSet(p).has.has(name) || (e.drawing?.kind === 'outline' && Object.values(e.drawing.masters).every((l) => !l.d))
  const per = typeof more === 'function' ? more : () => more
  if (kind === 'trazo') {
    const lines = per(where.master)
    if (e.drawing?.kind === 'strokes') return edited(p, name, where, (ps) => [...ps, ...lines], true)
    if (empty) {
      const drawing = newStrokes(place(p, name, toKnobs(e)), where.params, name, lines, widthOf(p, where.params, name))
      return drawing ? { ...toKnobs(e), drawing } : e
    }
    return withPaths(p, name, where, 'contorno', inked(p, name, where.params, lines))
  }
  const start = e.drawing?.kind === 'outline' ? e : empty ? toEmpty(p, name, where.params) : toOutline(p, name), q = place(p, name, start)
  const home = p.masters.find((m) => m.id === where.master) ?? p.masters[0], before = contours(pathsOf(q, paramsOf(q, home), name))
  const turn = misturned([...before, ...contours(per(home.id))]).slice(before.length)
  return edited(q, name, where, (ps, id) => [...ps, ...per(id).map((c, i) => (turn[i] ? reversed(c) : c))], true)
}
/** How much a margin or the advance can still change: no letter is narrower than nothing, and margins have an end. */
export const marginRoom = (p: Project, name: string, where: Where, side: 'left' | 'right' | 'advance'): [number, number] => {
  const e = p.glyphEdits[name] ?? {}, dr = e.drawing
  if (dr?.kind === 'outline') { const advs = Object.entries(dr.masters).flatMap(([id, l]) => (where.master === 'all' || where.master === id ? [l.adv] : [])); return [L.advance[0] - Math.min(...advs), L.advance[1] - Math.max(...advs)] }
  const now = (side === 'left' ? (dr ?? e).lsb : (dr ?? e).rsb) ?? 0, adv = built(p, where.params, name)?.advance ?? 0
  return [Math.min(0, Math.max(L.side[0] - now, -adv)), Math.max(0, L.side[1] - now)]
}
/** Set the advance or a margin of a drawn letter; moving the left one carries the ink. */
export const withMargin = (p: Project, name: string, where: Where, side: 'left' | 'right' | 'advance', want: number): GlyphEdit => {
  const e = p.glyphEdits[name] ?? {}, dr = e.drawing, by = clampTo(marginRoom(p, name, where, side), want)
  if (dr?.kind === 'strokes') {
    const st: Stage | null = stageOf(p, where.params, name), air = st && dr.lsb ? st.d.lsb! / dr.lsb : 1
    return { ...e, drawing: side === 'left' ? { ...dr, lsb: clampTo(L.side, n2(dr.lsb + by / air)) } : { ...dr, rsb: clampTo(L.side, n2(dr.rsb + by / air)) } }
  }
  if (!dr) return side === 'left' ? { ...e, lsb: Math.round((e.lsb ?? 0) + by) } : { ...e, rsb: Math.round((e.rsb ?? 0) + by) }
  const moved = side === 'left' ? editOutline(p, name, dr, where.master, (ps) => ps.map((q) => mapPath(q, (v) => pt(v.x + by, v.y)))) : editOutline(p, name, dr, where.master, (ps) => ps)
  return { ...e, drawing: { ...moved, masters: Object.fromEntries(Object.entries(moved.masters).map(([id, l]) => [id, where.master === 'all' || where.master === id ? { ...l, adv: Math.round(l.adv + by) } : l])) } }
}
