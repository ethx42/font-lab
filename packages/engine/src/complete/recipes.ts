import { type Contour, type Pt, clamp, cross, lerp, pt, rad } from '../geometry'
import { CWidth, drawUpperC, drawUpperE, drawUpperF, drawUpperG, drawUpperL, drawUpperQ, drawUpperT } from '../glyphs/upper'
import { drawE as drawLowerE } from '../glyphs/control'
import { bWidth, drawC, drawI, drawR } from '../glyphs/lower'
import { OWidth, bowlFit, endOut, inkBox, nWidth, oWidth, serifT, startOut } from '../glyphs/shapes'
import type { Drawn } from '../glyphs/types'
import type { Ctx } from '../params'
import { type Stroke, expandStroke } from '../stroke'
import { type Cut, bend, box, capOf, close, crossings, headingOf, placeOf, sameCut, shift, slice, turn, warp } from './cut'
import type { Letter } from './measure'
import type { Ring, Split } from './parts'
import { inkOf, row, steps } from './scan'

/** One master's parts and knobs (upright: slant comes back at the end). */
export type Kit = { c: Ctx; C: Ctx; /** x-height as drawn */ xh: number; n?: Split; /** the split came from an h: its stem is already an ascender */ tall?: boolean; H?: Split; o?: Ring; O?: Ring; seen: Record<string, Letter>; sides: (name: string) => { lsb: number; rsb: number } }
export type Recipe = { from: ('n' | 'H' | 'o' | 'O')[]; why: string; make: (ks: Kit[], home: number) => Letter[] | string }

const each = (f: (k: Kit) => Letter): Recipe['make'] => (ks) => ks.map(f)
const slabbed = (c: Ctx) => c.p.serif !== 'none'

// ---- stems ----

type Wear = 'both' | 'l' | 'r' | 'none'
const SERIFS: Record<string, [top: Wear, foot: Wear]> = { b: ['l', 'none'], d: ['l', 'r'], p: ['l', 'both'], q: ['none', 'both'], u: ['l', 'r'], L: ['both', 'l'], E: ['l', 'l'], F: ['l', 'both'], T: ['none', 'both'], D: ['l', 'l'] }
/** The stem with only the serifs this letter wears: the others fold onto its edge. */
const dress = (s: Split, name: string, c: Ctx): Contour[] => {
  if (!slabbed(c) || !SERIFS[name]) return s.stem
  const [top, foot] = SERIFS[name], h = s.top
  const fold = (x: number, w: Wear) => (x < s.xl && (w === 'r' || w === 'none') ? s.xl : x > s.xr && (w === 'l' || w === 'none') ? s.xr : x)
  return warp(s.stem, (p) => (p.y < h * 0.3 ? pt(fold(p.x, foot), p.y) : p.y > h * 0.7 ? pt(fold(p.x, top), p.y) : p))
}
/** Lifts the top of the stem (or lowers its foot) and lets the middle stretch. */
const lift = (cs: Contour[], h: number, up: number, down = 0) =>
  bend(cs, (p) => { const t = clamp((p.y / h - 0.3) / 0.35, 0, 1), s = t * t * (3 - 2 * t); return pt(p.x, p.y + up * s + down * (1 - s)) })
/** What the lowercase stem grows or shrinks from the letter it was drawn in. */
const toAsc = (k: Kit) => (k.tall ? 0 : k.c.asc - k.c.xh), toX = (k: Kit) => (k.tall ? k.c.xh - k.c.asc : 0)

// ---- n ----

/** Narrows the counter between two edges; strokes on both sides keep their weight. */
const narrow = (a: number, b: number, k: number) => (p: Pt) => (p.x <= a ? p : pt(p.x < b ? a + (p.x - a) * k : a + (b - a) * k + p.x - b, p.y))
const counterOf = (W: number, stems: number, V: number, n: number) => (W - stems * V) / n

const m: Recipe['make'] = each((k) => {
  const { c, n } = k, s = n!, ratio = clamp(counterOf(c.w(c.xh * 1.06 + c.V * 2.05), 3, c.V, 2) / counterOf(nWidth(c), 2, c.V, 1), 0.7, 1)
  const f = narrow(s.xr, s.gl, ratio), arch = bend(s.rest, f), leg = f(pt(s.gr, 0)).x, dx = leg - s.xr
  return { contours: [...lift(s.stem, s.top, toX(k)), ...arch, ...shift(arch, dx)], advance: leg + dx + s.right }
})
const h: Recipe['make'] = each((k) => ({ contours: [...lift(k.n!.stem, k.n!.top, toAsc(k)), ...k.n!.rest], advance: k.n!.advance }))
const n: Recipe['make'] = each((k) => ({ contours: [...lift(k.n!.stem, k.n!.top, toX(k)), ...k.n!.rest], advance: k.n!.advance }))
const u: Recipe['make'] = each((k) => {
  const { c, n } = k, s = n!, X = s.xl + s.gr, base = lift(s.stem, s.top, toX(k)), top = k.xh
  if (!slabbed(c)) return { contours: turn([...base, ...s.rest], X / 2, top / 2), advance: s.advance }
  // with serifs the turned leg loses its foot and takes the head of the stem; the right stem stands on half a foot
  const leg = warp(s.rest, (p) => (p.x > (s.xr + s.gl) / 2 && p.y < top * 0.3 ? pt(clamp(p.x, s.gl, s.gr), Math.max(p.y, top * 0.2)) : p))
  const thin = (s.gr - s.gl) / (s.xr - s.xl), head = warp(base, (p) => (p.y < top * 0.6 ? pt(clamp(p.x, s.xl, s.xr), top * 0.6 - (top * 0.6 - p.y) * 0.1) : p))
  const left = warp(head, (p) => (p.x > s.xl ? pt(s.xl + (p.x - s.xl) * thin, p.y) : p)), right = shift(dress({ ...s, stem: base, top }, 'u', c), s.gr - s.xr)
  return { contours: [...left, ...turn(leg, X / 2, top / 2), ...right], advance: s.advance }
})
const l: Recipe['make'] = each((k) => ({ contours: lift(k.n!.stem, k.n!.top, toAsc(k)), advance: k.n!.xr + k.n!.right }))
const dotless: Recipe['make'] = each((k) => ({ contours: lift(k.n!.stem, k.n!.top, toX(k)), advance: k.n!.xr + k.n!.right }))
const i: Recipe['make'] = each((k) => {
  const s = k.n!, stem = lift(s.stem, s.top, toX(k)), dot = drawI(k.c).contours!
  return { contours: [...stem, ...shift(dot, (s.xl + s.xr) / 2 - k.c.V / 2)], advance: s.xr + s.right }
})

// ---- cutting strokes across ----

/** Where a line through `at` cuts a contour, nearest to it and on the side asked for. */
const across = (at: Pt, angle: number) => (p: Pt) => cross(pt(Math.cos(rad(angle)), Math.sin(rad(angle))), pt(p.x - at.x, p.y - at.y))
const nearestCut = (c: Contour, side: (p: Pt) => number, at: Pt) =>
  crossings(c, side).map((k) => ({ k, d: Math.hypot(placeOf(c, k).x - at.x, placeOf(c, k).y - at.y) })).sort((a, b) => a.d - b.d)[0]?.k
/** Cut angle a stroke end asks for, as the stroke builder reads it. */
const cutAngle = (s: Stroke, which: 'start' | 'end') => {
  const cap = which === 'start' ? s.start : s.end, d = which === 'start' ? startOut(s) : endOut(s)
  return cap?.kind === 'flat' && cap.angle !== undefined ? cap.angle : (Math.atan2(d.y, d.x) * 180) / Math.PI + 90
}

/** How much thicker than at its crown the arch may get before it is already the leg. */
const SWELL = 1.4, OPEN = 1.25
const r: Recipe['make'] = (ks, home) => {
  const J = ks.map((k) => k.n!.rest[0])
  const armAt = (z: number, t: number) => {
    const k = ks[z], s = k.n!, x = lerp(s.xr, s.gl, t), [o, i] = crossings(J[z], (p) => p.x - x).filter((q) => placeOf(J[z], q).y > k.xh * 0.5).sort((u, v) => placeOf(J[z], v).y - placeOf(J[z], u).y)
    return o && i ? { o, i, x, O: placeOf(J[z], o), I: placeOf(J[z], i) } : null
  }
  const wants = ks.map((k) => (inkOf(expandStroke(drawR(k.c).strokes[1], k.c.pen)).box.xMax - k.c.V) / (nWidth(k.c) - 2 * k.c.V))
  // as far as the ink of the library's arm goes, but not into the turn where the arch swells to become the leg
  const reach = Math.min(...ks.map((_, z) => {
    const at = steps(0.3, clamp(wants[z], 0.31, 0.92), 32).flatMap((t) => { const q = armAt(z, t); return q ? [{ t, y: q.O.y, thick: q.O.y - q.I.y }] : [] }), crown = at.reduce((u, v) => (v.y > u.y + 0.01 ? v : u), at[0])
    return at.filter((q) => q.t <= crown?.t || q.thick < crown.thick * SWELL).at(-1)?.t ?? 0
  }))
  const plan = ks.map((k, z) => {
    const q = armAt(z, reach)
    if (!q) return null
    const a = headingOf(J[z], q.o), b = headingOf(J[z], q.i), d = pt(a.x - b.x, a.y - b.y), square = (Math.atan2(d.y, d.x) * 180) / Math.PI + 90
    return { at: pt(q.x, (q.O.y + q.I.y) / 2), half: (q.O.y - q.I.y) / 2, angle: k.c.p.terminal === 'round' ? square : lerp(square, 90, k.c.p.terminalCut) }
  })
  if (plan.some((q) => !q)) return 'el hombro no llega a donde termina la r'
  if (plan.some((q, z) => q!.half * 2 < ks[z].c.V * 0.22)) return 'el arco arranca demasiado fino para terminar una r'
  const line = (z: number) => across(plan[z]!.at, plan[z]!.angle), find = (up: 1 | -1) => nearestCut(J[home], line(home), pt(plan[home]!.at.x, plan[home]!.at.y + up * plan[home]!.half))
  const a = find(1), b = find(-1)
  if (!a || !b || a.seg === b.seg) return 'el hombro no se deja cortar'
  const out: Letter[] = []
  for (const [z, k] of ks.entries()) {
    const s = k.n!, [o, i] = z === home ? [a, b] : [sameCut(J[z], a, line(z), k.c.xh * 0.12), sameCut(J[z], b, line(z), k.c.xh * 0.12)]
    if (!o || !i) return 'el hombro cambia de estructura entre pesos'
    // what is left of the arch before the leg, from its inner edge around the join to its outer one
    const arm = [...slice(J[z], i, o), ...capOf(placeOf(J[z], o), placeOf(J[z], i), k.c.p.terminal === 'round')]
    // a tight arch gives a short arm: it opens sideways, which keeps its thickness
    const wider = clamp(wants[z] / reach, 1, OPEN), contours = [...lift(s.stem, s.top, toX(k)), ...bend([arm], (p) => pt(p.x > s.xr ? s.xr + (p.x - s.xr) * wider : p.x, p.y))]
    out.push({ contours, advance: inkOf(contours).box.xMax + k.sides('r').rsb })
  }
  return out
}

// ---- o ----

/** Scales one half of the ring so its edges reach the stem where the arch of the n does: the join gets thin, the other half stays as drawn. */
const lean = (o: Ring, side: 1 | -1, reach: number, yo: number, yi: number, xh: number, V: number) => {
  const { xMin, xMax } = o.out.box, cx = (xMin + xMax) / 2
  const far = (k: Ring['out'], y: number) => { const s = row(k, y); return s.length ? (side < 0 ? cx - s[0][0] : s[s.length - 1][1] - cx) : 0 }
  const mean = (k: Ring['out'], y: number) => { const a = far(k, clamp(y, k.box.yMin + 2, k.box.yMax - 2)), b = far(k, clamp(xh - y, k.box.yMin + 2, k.box.yMax - 2)); return (a + b) / 2 }
  const edge = (side < 0 ? cx - xMin : xMax - cx), inner = side < 0 ? cx - o.in.box.xMin : o.in.box.xMax - cx
  const so = clamp(reach / Math.max(1, mean(o.out, yo)), (reach + V * 0.12) / edge, (reach + V * 0.8) / edge), si = clamp(reach / Math.max(1, mean(o.in, yi)), (reach + V * 0.02) / inner, (reach + V * 0.45) / inner)
  const half = (k: number) => (p: Pt) => (Math.sign(p.x - cx) === side ? pt(cx + (p.x - cx) * k, p.y) : p)
  return si * inner > so * edge - 4 ? null : [...warp([o.outer], half(so)), ...warp([o.inner], half(si))]
}
const bowled = (name: 'b' | 'd' | 'p' | 'q'): Recipe['make'] => (ks) => {
  const right = name === 'b' || name === 'p', deep = name === 'p' || name === 'q'
  const out: Letter[] = []
  for (const k of ks) {
    const { c, n, o } = k, s = n!, ring = o!, V = s.xr - s.xl, W = (ring.out.box.xMax - ring.out.box.xMin) * (bWidth(c) / oWidth(c)), half = (ring.out.box.xMax - ring.out.box.xMin) / 2
    const bowl = lean(ring, right ? -1 : 1, W - half - V, s.yo, s.yi, k.xh, V)
    if (!bowl) return 'el arranque de la n no cabe en el anillo de la o'
    const own = dress(s, name, c), stem = deep ? lift(own, s.top, toX(k), c.dsc) : lift(own, s.top, toAsc(k))
    const x0 = right ? s.xl : ring.left, dStem = right ? 0 : ring.left + W - V - s.xl, dBowl = right ? x0 + W - ring.out.box.xMax : 0
    out.push({ contours: [...shift(stem, dStem), ...shift(bowl, dBowl)], advance: right ? x0 + W + ring.right : ring.left + W + s.right })
  }
  return out
}

/** A ring of another width, standing where it stood: both edges come in by the same amount, so the sides keep their weight and the curves theirs. */
const slim = (o: Ring, W: number): Ring => {
  const d = (spread(o) - W) / 2, squeeze = (k: Ring['out']) => { const m = (k.box.xMin + k.box.xMax) / 2, h = (k.box.xMax - k.box.xMin) / 2; return (p: Pt) => pt(m - d + ((p.x - m) * (h - d)) / h, p.y) }
  const [outer] = warp([o.outer], squeeze(o.out)), [inner] = warp([o.inner], squeeze(o.in))
  return { ...o, outer, inner, out: inkOf([outer]), in: inkOf([inner]), ink: inkOf([outer, inner]) }
}
const spread = (r: Ring) => r.out.box.xMax - r.out.box.xMin
type End = { at: Pt; angle: number; round: boolean }
/** Opens rings between two ends given on the library's bowl, matching their place on the drawn one. */
const open = (rings: Ring[], ends: { upper: End; lower: End }[], home: number): Contour[] | string => {
  const mid = (r: Ring, dir: Pt) => { const o = r.out.box, i = r.in.box, cx = (o.xMin + o.xMax) / 2, cy = (o.yMin + o.yMax) / 2; return pt(cx + dir.x * (dir.x > 0 ? (o.xMax + i.xMax) / 2 - cx : cx - (o.xMin + i.xMin) / 2), cy + dir.y * (dir.y > 0 ? (o.yMax + i.yMax) / 2 - cy : cy - (o.yMin + i.yMin) / 2)) }
  const cutsOf = (z: number, e: End, like?: [Cut, Cut]): [Cut, Cut] | null => {
    // the same segments on every weight: the end slides along the ring until both edges fall in them
    for (const slide of like ? [0, 2, -2, 4, -4, 7, -7, 10, -10, 14, -14] : [0]) {
      const t = rad(slide), dir = pt(e.at.x * Math.cos(t) - e.at.y * Math.sin(t), e.at.x * Math.sin(t) + e.at.y * Math.cos(t)), at = mid(rings[z], dir), line = across(at, e.angle)
      const pick = (c: Contour, k?: Cut) => (k ? sameCut(c, k, line, 0.5) : nearestCut(c, line, at)), o = pick(rings[z].outer, like?.[0]), i = pick(rings[z].inner, like?.[1])
      if (o && i) return [o, i]
    }
    return null
  }
  const plan = { upper: cutsOf(home, ends[home].upper), lower: cutsOf(home, ends[home].lower) }
  if (!plan.upper || !plan.lower) return 'los remates no caen sobre el anillo'
  const out: Contour[] = []
  for (const [z, r] of rings.entries()) {
    const up = cutsOf(z, ends[z].upper, plan.upper), lo = cutsOf(z, ends[z].lower, plan.lower)
    if (!up || !lo) return 'los remates caen en tramos distintos en cada peso'
    const O = r.outer, I = r.inner
    out.push([...slice(O, lo[0], up[0]), ...capOf(placeOf(O, up[0]), placeOf(I, up[1]), ends[z].upper.round), ...slice(I, up[1], lo[1]), ...capOf(placeOf(I, lo[1]), placeOf(O, lo[0]), ends[z].lower.round)])
  }
  return out
}
/** A stroke end as a direction on its bowl. */
const endOn = (s: Stroke, which: 'start' | 'end', W: number, yb: number, yt: number, c: Ctx): End => {
  const b = bowlFit(c, 0, W, yb, yt), p = s.nodes[which === 'start' ? 0 : s.segs.length].p, cap = which === 'start' ? s.start : s.end
  return { at: pt((p.x - b.cx) / b.rx, (p.y - b.cy) / b.ry), angle: cutAngle(s, which), round: cap?.kind === 'round' }
}
/** A height on the right side of a ring, cut level. */
const level = (r: Ring, y: number): End => { const cy = (r.out.box.yMin + r.out.box.yMax) / 2, v = clamp((y - cy) / ((r.out.box.yMax + r.in.box.yMax) / 2 - cy), -0.9, 0.9); return { at: pt(Math.sqrt(1 - v * v), v), angle: 0, round: false } }
/** Middle of the right stroke of a ring. */
const rightMid = (r: Ring) => (r.out.box.xMax + r.in.box.xMax) / 2, leftMid = (r: Ring) => (r.out.box.xMin + r.in.box.xMin) / 2

const curl = (name: 'c' | 'C'): Recipe['make'] => (ks, home) => {
  const cap = name === 'C', base = (k: Kit) => (cap ? k.O! : k.o!), ctx = (k: Kit) => (cap ? k.C : k.c)
  const W = (c: Ctx) => (cap ? CWidth(c) : oWidth(c) * 0.9), full = (c: Ctx) => (cap ? OWidth(c) : oWidth(c)), over = (c: Ctx): [number, number] => (cap ? [-c.osC, c.ch + c.osC] : [-c.os, c.xh + c.os])
  const rings = ks.map((k) => slim(base(k), spread(base(k)) * (W(ctx(k)) / full(ctx(k)))))
  const ends = ks.map((k) => { const c = ctx(k), s = (cap ? drawUpperC(c) : drawC(c)).strokes[0], [yb, yt] = over(c); return { upper: endOn(s, 'start', W(c), yb, yt, c), lower: endOn(s, 'end', W(c), yb, yt, c) } })
  const cs = open(rings, ends, home)
  return typeof cs === 'string' ? cs : ks.map((k, z) => ({ contours: [cs[z]], advance: inkOf([cs[z]]).box.xMax + k.sides(name).rsb }))
}
const e: Recipe['make'] = (ks, home) => {
  const W = (c: Ctx) => oWidth(c) * 0.97, rings = ks.map((k) => slim(k.o!, spread(k.o!) * 0.97)), drawn = ks.map((k) => drawLowerE(k.c).strokes)
  const bars = drawn.map(([, bar]) => ({ y: bar.nodes[0].p.y, t: bar.nodes[0].w! }))
  const cs = open(rings, ks.map((k, z) => ({ upper: level(rings[z], bars[z].y - bars[z].t / 2), lower: endOn(drawn[z][0], 'end', W(k.c), -k.c.os, k.c.xh + k.c.os, k.c) })), home)
  return typeof cs === 'string' ? cs : ks.map((k, z) => ({ contours: [cs[z], box(leftMid(rings[z]), bars[z].y - bars[z].t / 2, rightMid(rings[z]), bars[z].y + bars[z].t / 2)], advance: rings[z].out.box.xMax + k.sides('e').rsb }))
}
const G: Recipe['make'] = (ks, home) => {
  const W = (c: Ctx) => c.w(c.ch * 0.72 + c.V * 1.25), rings = ks.map((k) => slim(k.O!, spread(k.O!) * (W(k.C) / OWidth(k.C)))), drawn = ks.map((k) => drawUpperG(k.C).strokes)
  const bars = drawn.map(([, bar]) => ({ y: bar.nodes[0].p.y, t: bar.nodes[0].w! })), cs = open(rings, ks.map((k, z) => ({ upper: endOn(drawn[z][0], 'start', W(k.C), -k.C.osC, k.C.ch + k.C.osC, k.C), lower: level(rings[z], bars[z].y + bars[z].t / 2) })), home)
  return typeof cs === 'string' ? cs : ks.map((k, z) => {
    const r = rings[z], cx = (r.out.box.xMin + r.out.box.xMax) / 2, x0 = cx + (rightMid(r) - cx) * 0.08
    return { contours: [cs[z], box(x0, bars[z].y - bars[z].t / 2, rightMid(r), bars[z].y + bars[z].t / 2)], advance: r.out.box.xMax + k.sides('G').rsb }
  })
}
const strokes = (list: Stroke[], c: Ctx) => list.flatMap((s) => expandStroke(s, c.pen))
const Q: Recipe['make'] = each((k) => {
  const d = drawUpperQ(k.C), tail = strokes(d.strokes.slice(-1), k.C), O = k.O!, ink = inkBox(k.C, { ...d, strokes: d.strokes.slice(0, -1) }), contours = [O.outer, O.inner, ...shift(tail, O.out.box.xMax - ink.xMax)]
  return { contours, advance: O.advance + Math.max(0, (inkOf(contours).box.xMax - O.out.box.xMax) * 0.35) }
})
/** Stem of the H and right half of the O, its flat tops running into the stem. */
const D: Recipe['make'] = (ks, home) => {
  const apex = (c: Contour, box: Ring['out']['box'], top: boolean) => {
    const y = top ? box.yMax : box.yMin, seg = c.map((g, i) => ({ i, d: Math.abs(g.p0.y - y) })).sort((u, v) => u.d - v.d)[0]
    return seg.d < 1.5 ? { seg: seg.i, t: 0 } : null
  }
  const at = ks.map(({ O }) => [apex(O!.outer, O!.out.box, true), apex(O!.outer, O!.out.box, false), apex(O!.inner, O!.in.box, false), apex(O!.inner, O!.in.box, true)])
  if (at.some((a) => a.some((v, j) => !v || v.seg !== at[home][j]!.seg))) return 'la O no tiene un punto en lo más alto y lo más bajo'
  const out: Letter[] = []
  for (const [z, k] of ks.entries()) {
    const c = k.C, s = k.H!, O = k.O!, V = s.xr - s.xl, [a, b, d, e] = at[z] as Cut[], W = c.w(c.ch * 0.6 + c.V * 1.35), x = s.xl + W - O.out.box.xMax
    const { yMin, yMax } = O.out.box, flat = (cs: Contour[]) => warp(cs, (p) => pt(p.x + x, ((p.y - yMin) * s.top) / (yMax - yMin))), [outer, inner] = flat([O.outer, O.inner])
    const run = slice(outer, a, b), back = slice(inner, d, e), mid = (s.xl + s.xr) / 2
    if (Math.min(run[0].p0.x, back[0].p0.x, back[back.length - 1].p1.x) < s.xr + V * 0.1) return 'la O es demasiado ancha para prestar su mitad'
    const last = run[run.length - 1].p1, first = back[0].p0, end = back[back.length - 1].p1
    const lobe: Contour = close([...run, { kind: 'L', p0: last, p1: pt(mid, last.y) }, { kind: 'L', p0: pt(mid, last.y), p1: pt(mid, first.y) }, { kind: 'L', p0: pt(mid, first.y), p1: first }, ...back], pt(mid, end.y), pt(mid, run[0].p0.y))
    out.push({ contours: [...dress(s, 'D', c), lobe], advance: s.xl + W + O.right })
  }
  return out
}

// ---- H ----

/** Whether the stem is whole where an arm meets it, at its head and at its foot: a pointed end leaves a step. */
const carries = (k: Kit, head: boolean, foot: boolean) => {
  const s = k.H!, ink = inkOf(s.stem), V = s.xr - s.xl, t = k.C.H, full = (y: number) => row(ink, y).some(([a, b]) => a < s.xl + V * 0.12 && b > s.xr - V * 0.12)
  return (!head || (full(s.top - t * 0.2) && full(s.top - t))) && (!foot || (full(t * 0.2) && full(t)))
}
/** The library's letter with the drawn stem in place of its own: arms, thickness and widths come from the knobs. */
const graft = (name: string, draw: (c: Ctx) => Drawn, stemAt: number): Recipe['make'] => (ks) => ks.some((k) => !carries(k, name !== 'L', name !== 'F' && name !== 'T')) ? 'los extremos del asta no dan para apoyar un brazo' : ks.map((k) => {
  const c = k.C, s = k.H!, d = draw(c), x = d.strokes[stemAt].nodes[0].p.x, t = serifT(c)
  // the library's own serifs go with its stem
  const slabs = (q: Stroke) => { const [p, z] = q.nodes; return slabbed(c) && q.nodes.length === 2 && p.p.y === z.p.y && Math.min(p.p.x, z.p.x) < x - c.V / 2 - 1 && Math.abs(q.nodes[0].w! - t) < 0.01 && (Math.abs(p.p.y - t / 2) < 0.01 || (name !== 'T' && Math.abs(p.p.y - c.ch + t / 2) < 0.01)) }
  // the arms follow the height the H was drawn at, whatever the knob reaches
  const arms = warp(strokes(d.strokes.filter((q, i) => i !== stemAt && !slabs(q)), c), (p) => pt(p.x, p.y + (s.top - c.ch) * clamp((p.y / c.ch - 0.2) / 0.6, 0, 1))), own = dress(s, name, c), mid = (s.xl + s.xr) / 2
  const dx = name === 'T' ? k.sides('T').lsb - inkOf([...arms, ...shift(own, x - mid)]).box.xMin : mid - x, all = [...shift(own, dx + x - mid), ...shift(arms, dx)]
  return { contours: all, advance: inkOf(all).box.xMax + k.sides(name).rsb }
})
const I: Recipe['make'] = each((k) => ({ contours: k.H!.stem, advance: k.H!.xr + k.H!.left }))

/** What a book roman builds from the drawn letters. The other recipes lean on the sans's arms and ends, and its own knobs draw those better. */
export const BOOK = new Set(['n', 'm', 'h', 'u', 'i', 'dotlessi', 'l', 'I'])

export const RECIPES: Record<string, Recipe> = {
  n: { from: ['n'], why: 'asta y arco de la h', make: n },
  m: { from: ['n'], why: 'dos arcos de la n, con la contraforma algo más estrecha', make: m },
  h: { from: ['n'], why: 'la n con el asta hasta la ascendente', make: h },
  u: { from: ['n'], why: 'la n de cabeza', make: u },
  r: { from: ['n'], why: 'asta y arranque del arco de la n', make: r },
  i: { from: ['n'], why: 'asta de la n; el punto sale de las perillas', make: i },
  dotlessi: { from: ['n'], why: 'asta de la n', make: dotless },
  l: { from: ['n'], why: 'asta de la n hasta la ascendente', make: l },
  b: { from: ['o', 'n'], why: 'anillo de la o y asta de la n, con su mismo arranque', make: bowled('b') },
  d: { from: ['o', 'n'], why: 'anillo de la o y asta de la n, con su mismo arranque', make: bowled('d') },
  p: { from: ['o', 'n'], why: 'anillo de la o y asta de la n, con su mismo arranque', make: bowled('p') },
  q: { from: ['o', 'n'], why: 'anillo de la o y asta de la n, con su mismo arranque', make: bowled('q') },
  c: { from: ['o'], why: 'la o abierta con los remates de las perillas', make: curl('c') },
  e: { from: ['o'], why: 'la o abierta, con barra de las perillas', make: e },
  I: { from: ['H'], why: 'asta de la H', make: I },
  L: { from: ['H'], why: 'asta de la H; el brazo sale de las perillas', make: graft('L', drawUpperL, 0) },
  E: { from: ['H'], why: 'asta de la H; los brazos salen de las perillas', make: graft('E', drawUpperE, 0) },
  F: { from: ['H'], why: 'asta de la H; los brazos salen de las perillas', make: graft('F', drawUpperF, 0) },
  T: { from: ['H'], why: 'asta de la H; el brazo sale de las perillas', make: graft('T', drawUpperT, 1) },
  C: { from: ['O'], why: 'la O abierta con los remates de las perillas', make: curl('C') },
  G: { from: ['O'], why: 'la O abierta, con el espolón de las perillas', make: G },
  Q: { from: ['O'], why: 'la O con la cola de las perillas', make: Q },
  D: { from: ['H', 'O'], why: 'asta de la H y media O', make: D },
}
