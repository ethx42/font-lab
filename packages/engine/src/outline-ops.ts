import { type Contour, type Pt, type Seg, contoursToSvgPath, cubicAt, lerpPt, mapContour, pt, reverseContour } from './geometry'
import { type Drawing, type OutlineLayer, contourPoints, mapPoints, misturned, pathContours, signature } from './drawing'
import { type Project, bare, buildMaster, paramsOf } from './project'

export type Outline = Extract<Drawing, { kind: 'outline' }>

/** What the glyph looks like now under its skin, as an outline of its own: one layer per master, compatible from the start. */
export const outlineOf = (p: Project, name: string): Outline => ({
  kind: 'outline',
  masters: Object.fromEntries(p.masters.map((m): [string, OutlineLayer] => {
    const g = buildMaster(bare(p), m, new Set([name]))[0], own = p.glyphEdits[name], deltas = own?.paramDeltas
    // the slant and spacing it was drawn with, its own deltas included: they stay in the edit too
    const q = { slant: paramsOf(p, m).slant + (deltas?.slant ?? 0), spacing: paramsOf(p, m).spacing + (deltas?.spacing ?? 0) }
    // the sidebearing deltas stay in the edit: the layer keeps the drawing before them
    const back = (own?.lsb ?? 0)
    const contours = (g?.contours ?? []).map((c) => mapContour(c, (v) => ({ x: v.x - back, y: v.y })))
    return [m.id, { d: contoursToSvgPath(contours), adv: g ? g.advance - back - (own?.rsb ?? 0) : 600, ...(q.slant && { slant: q.slant }), spacing: q.spacing }]
  })),
})
/** An outline with nothing in it, ready to be drawn on. */
export const emptyOutline = (p: Project, adv = 600): Outline => ({
  kind: 'outline',
  masters: Object.fromEntries(p.masters.map((m) => [m.id, { d: '', adv, ...(m.params.slant && { slant: m.params.slant }), spacing: paramsOf(p, m).spacing }])),
})

/** The same change of structure on every master: weights cannot stop interpolating. */
export const onEvery = (o: Outline, f: (cs: Contour[], id: string) => Contour[]): Outline => ({
  ...o,
  masters: Object.fromEntries(Object.entries(o.masters).map(([id, l]) => [id, { ...l, d: contoursToSvgPath(f(pathContours(l.d), id)) }])),
})
const at = <T>(xs: T[], i: number, f: (x: T) => T[]) => xs.flatMap((x, k) => (k === i ? f(x) : [x]))

/** Where the points of segment `si` start in the contour's point list. */
export const pointIndex = (c: Contour, si: number) => c.slice(0, si).reduce((n, s) => n + (s.kind === 'C' ? 3 : 1), 0)
/** The segment and role of a point: 0 = on the curve (start of the segment), 1 and 2 = its handles. */
export const pointRole = (c: Contour, i: number): { seg: number; role: 0 | 1 | 2 } => {
  let k = 0
  for (const [seg, s] of c.entries()) {
    const n = s.kind === 'C' ? 3 : 1
    if (i < k + n) return { seg, role: (i - k) as 0 | 1 | 2 }
    k += n
  }
  return { seg: 0, role: 0 }
}

const cut = (s: Seg, t: number): [Seg, Seg] => {
  if (s.kind === 'L') {
    const m = lerpPt(s.p0, s.p1, t)
    return [{ kind: 'L', p0: s.p0, p1: m }, { kind: 'L', p0: m, p1: s.p1 }]
  }
  const a = lerpPt(s.p0, s.c1, t), b = lerpPt(s.c1, s.c2, t), c = lerpPt(s.c2, s.p1, t), d = lerpPt(a, b, t), e = lerpPt(b, c, t), m = lerpPt(d, e, t)
  return [{ kind: 'C', p0: s.p0, c1: a, c2: d, p1: m }, { kind: 'C', p0: m, c1: e, c2: c, p1: s.p1 }]
}
export const insertPoint = (o: Outline, ci: number, si: number, t: number) => onEvery(o, (cs) => at(cs, ci, (c) => [at(c, si, (s) => cut(s, t))]))

/** Remove the on-curve point where segment `si` starts; its neighbours keep their outer handles. A contour left with fewer than two segments goes. */
export const removePoint = (o: Outline, ci: number, si: number) =>
  onEvery(o, (cs) => at(cs, ci, (c) => {
    if (c.length <= 2) return []
    const a = c[(si - 1 + c.length) % c.length], b = c[si]
    const joined: Seg = a.kind === 'L' && b.kind === 'L' ? { kind: 'L', p0: a.p0, p1: b.p1 } : { kind: 'C', p0: a.p0, c1: a.kind === 'C' ? grown(a.p0, a.c1) : lerpPt(a.p0, a.p1, 0.5), c2: b.kind === 'C' ? grown(b.p1, b.c2) : lerpPt(b.p1, b.p0, 0.5), p1: b.p1 }
    return [si === 0 ? [...c.slice(1, -1), joined] : [...c.slice(0, si - 1), joined, ...c.slice(si + 1)]]
  }))
const grown = (p: Pt, h: Pt): Pt => pt(p.x + (h.x - p.x) * 1.6, p.y + (h.y - p.y) * 1.6)

export const setSegment = (o: Outline, ci: number, si: number, kind: 'L' | 'C') =>
  onEvery(o, (cs) => at(cs, ci, (c) => [at(c, si, (s) => [kind === s.kind ? s : kind === 'L' ? { kind: 'L', p0: s.p0, p1: s.p1 } : { kind: 'C', p0: s.p0, c1: lerpPt(s.p0, s.p1, 1 / 3), c2: lerpPt(s.p0, s.p1, 2 / 3), p1: s.p1 }])]))

export const removeContours = (o: Outline, which: number[]) => onEvery(o, (cs) => cs.filter((_, i) => !which.includes(i)))
export const turnContours = (o: Outline, which: number[]) => onEvery(o, (cs) => cs.map((c, i) => (which.includes(i) ? reverseContour(c) : c)))
/** Add contours to every master, turned so a shape inside another one cuts a hole. */
export const addContours = (o: Outline, more: Contour[], perMaster?: Record<string, Contour[]>) => {
  const [first] = Object.values(o.masters), before = pathContours(first.d), flip = misturned([...before, ...more]).slice(before.length)
  return onEvery(o, (cs, id) => [...cs, ...(perMaster?.[id] ?? more).map((c, i) => (flip[i] ? reverseContour(c) : c))])
}

/** Move points (by "contour:point") in one master, or by the same amount in all. */
export const movePoints = (o: Outline, master: string | 'all', delta: (ci: number, i: number, p: Pt) => Pt | null): Outline => ({
  ...o,
  masters: Object.fromEntries(Object.entries(o.masters).map(([id, l]) => {
    if (master !== 'all' && id !== master) return [id, l]
    return [id, { ...l, d: contoursToSvgPath(mapPoints(pathContours(l.d), (ci, i, p) => { const v = delta(ci, i, p); return v ? pt(p.x + v.x, p.y + v.y) : p })) }]
  })),
})
export const setLayer = (o: Outline, id: string, patch: Partial<OutlineLayer>): Outline => ({ ...o, masters: { ...o.masters, [id]: { ...o.masters[id], ...patch } } })

/** Smooth when both handles of an on-curve point sit on one line through it. */
export const isSmooth = (c: Contour, si: number) => {
  const a = c[(si - 1 + c.length) % c.length], b = c[si], p = b.p0
  const h0 = a.kind === 'C' ? a.c2 : a.p0, h1 = b.kind === 'C' ? b.c1 : b.p1
  const u = pt(p.x - h0.x, p.y - h0.y), v = pt(h1.x - p.x, h1.y - p.y), n = Math.hypot(u.x, u.y) * Math.hypot(v.x, v.y)
  return (a.kind === 'C' || b.kind === 'C') && n > 1e-6 && (u.x * v.x + u.y * v.y) / n > 0.9995
}

/** Nearest place on the outline to `q`: contour, segment and parameter. */
export const nearest = (cs: Contour[], q: Pt) => {
  let best = { contour: -1, seg: -1, t: 0, dist: Infinity, p: q }
  cs.forEach((c, contour) => c.forEach((s, seg) => {
    const on = (t: number) => (s.kind === 'L' ? lerpPt(s.p0, s.p1, t) : cubicAt(s.p0, s.c1, s.c2, s.p1, t)), far = (t: number) => { const p = on(t); return Math.hypot(p.x - q.x, p.y - q.y) }
    let t = 0
    for (let i = 1; i <= 16; i++) if (far(i / 16) < far(t)) t = i / 16
    for (let h = 1 / 32; h > 1e-4; h /= 2) t = [Math.max(0, t - h), t, Math.min(1, t + h)].reduce((a, b) => (far(b) < far(a) ? b : a))
    const dist = far(t)
    if (dist < best.dist) best = { contour, seg, t, dist, p: on(t) }
  }))
  return best
}

/** The knob outline a retouch sits on, with its signature. */
export const retouchBase = (cs: Contour[]) => ({ sig: signature(cs), points: cs.map(contourPoints) })
