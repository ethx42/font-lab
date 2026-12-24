import type { Glyph } from './build'
import { pathContours } from './drawing'
import { type Contour, type Pt, type Seg, bounds, contourArea, contoursToSvgPath, cubicAt, deg, flatten, len, mapContour, segAt, skewX, sub } from './geometry'
import type { GlyphCategory } from './glyphs/types'
import type { Params } from './params'
import { type Project, bare, buildMaster, masterParams } from './project'

export type LintId = 'cross' | 'area' | 'metrics' | 'kink' | 'extrema' | 'axis' | 'stem' | 'overshoot'
/** What a type designer would mark on a proof. `detail` is written for the designer. */
export type DrawingLint = {
  id: LintId
  severity: 'error' | 'warn'
  detail: string
  /** where: the contour and the segment that starts at (or is) the culprit, in font units */
  contour?: number
  seg?: number
  at?: Pt
  /** how far off it is: degrees of a kink, units of a handle */
  size?: number
  /** masters it happens on */
  masters?: string[]
}
/** Remarks about how letters agree with each other: an experimental typeface is free to ignore them. */
export const READING_LINTS: ReadonlySet<LintId> = new Set(['stem', 'overshoot'])

type Metrics = Pick<Params, 'xHeight' | 'capHeight' | 'ascender' | 'descender' | 'slant'>
/** The letters of the font a drawing is compared with: n and o, or H and O. */
export type LintRefs = { stem?: Contour[]; round?: Contour[] }

const n0 = (v: number) => String(Math.round(v))
const dirOf = (a: Pt, b: Pt) => sub(b, a)
const angle = (u: Pt, v: Pt) => Math.abs(deg(Math.atan2(u.x * v.y - u.y * v.x, u.x * v.x + u.y * v.y)))
const leaving = (s: Seg): Pt => (s.kind === 'L' ? dirOf(s.p0, s.p1) : [s.c1, s.c2, s.p1].map((q) => dirOf(s.p0, q)).find((d) => len(d) > 0.5) ?? dirOf(s.p0, s.p1))
const arriving = (s: Seg): Pt => (s.kind === 'L' ? dirOf(s.p0, s.p1) : [s.c2, s.c1, s.p0].map((q) => dirOf(q, s.p1)).find((d) => len(d) > 0.5) ?? dirOf(s.p0, s.p1))

/** Ink runs along the horizontal at `y`, with overlapping shapes counted once. */
export const inkAt = (cs: Contour[], y: number): [number, number][] => {
  const hits = cs.flatMap((c) => {
    const ps = flatten(c, 16)
    return ps.flatMap((a, i) => {
      const b = ps[(i + 1) % ps.length]
      return a.y <= y !== b.y <= y ? [{ x: a.x + ((y - a.y) * (b.x - a.x)) / (b.y - a.y), d: b.y > a.y ? 1 : -1 }] : []
    })
  }).sort((a, b) => a.x - b.x)
  const out: [number, number][] = []
  let wind = 0
  hits.forEach((h, i) => {
    if (!wind) out.push([h.x, h.x])
    wind += h.d
    if (!wind || i === hits.length - 1) out[out.length - 1][1] = h.x
  })
  return out.filter(([a, b]) => b - a > 0.5)
}

const SAMPLES = 13
/** Widths of the upright stems (runs that keep their edges over a quarter of the height) and of the round sides at mid height. */
export const stemsOf = (cs: Contour[]): { straight: number[]; round: number[] } => {
  const b = bounds(cs)
  if (!b) return { straight: [], round: [] }
  const rows = Array.from({ length: SAMPLES }, (_, i) => inkAt(cs, b.yMin + ((b.yMax - b.yMin) * (i + 0.5)) / SAMPLES))
  const same = (p: [number, number], q: [number, number], eps: number) => Math.abs(p[0] - q[0]) < eps && Math.abs(p[1] - q[1]) < eps
  const straight: [number, number][] = []
  rows.slice(0, -3).forEach((row, i) => {
    for (const run of row) if ([1, 2, 3].every((k) => rows[i + k].some((r) => same(run, r, 1))) && !straight.some((s) => same(s, run, 1))) straight.push(run)
  })
  // a bowl's side turns around at mid height; a diagonal goes on
  const mid = (SAMPLES - 1) / 2, near = (r: [number, number], k: number) => rows[k].find((q) => same(r, q, 12))
  const sides = rows[mid].filter((r) => {
    const [a, b] = [near(r, mid - 1), near(r, mid + 1)]
    return !straight.some((s) => same(s, r, 1)) && a && b && (a[0] - r[0]) * (b[0] - r[0]) >= 0
  })
  return { straight: straight.map(([a, z]) => z - a), round: sides.map(([a, z]) => z - a) }
}

/** Where a contour crosses itself; small loops come from tight joins and fill the same. */
const selfCrossing = (c: Contour): { at: Pt; seg: number } | null => {
  const ps = c.flatMap((s, seg) => (s.kind === 'L' ? [{ p: s.p0, seg }] : Array.from({ length: 10 }, (_, i) => ({ p: segAt(s, i / 10), seg })))), n = ps.length
  const side = (a: Pt, b: Pt, p: Pt) => (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x)
  for (let i = 0; i < n; i++) {
    const a = ps[i].p, b = ps[(i + 1) % n].p
    for (let j = i + 2; j < n; j++) {
      if (!i && j === n - 1) continue
      const p = ps[j].p, q = ps[(j + 1) % n].p
      if (Math.max(p.x, q.x) < Math.min(a.x, b.x) || Math.min(p.x, q.x) > Math.max(a.x, b.x) || Math.max(p.y, q.y) < Math.min(a.y, b.y) || Math.min(p.y, q.y) > Math.max(a.y, b.y)) continue
      const s = side(a, b, p), t = side(a, b, q)
      if (s * t >= 0 || side(p, q, a) * side(p, q, b) >= 0) continue
      const at = { x: p.x + ((q.x - p.x) * s) / (s - t), y: p.y + ((q.y - p.y) * s) / (s - t) }
      const spread = (loop: { p: Pt }[]) => Math.max(...loop.map((v) => Math.hypot(v.p.x - at.x, v.p.y - at.y)))
      if (Math.min(spread(ps.slice(i + 1, j + 1)), spread([...ps.slice(j + 1), ...ps.slice(0, i + 1)])) > 8) return { at, seg: ps[i].seg }
    }
  }
  return null
}

/** Interior extremes of a curve that no point marks: how far they go past its ends, per axis. */
const missedExtrema = (s: Extract<Seg, { kind: 'C' }>, axes: ('x' | 'y')[]) => axes.flatMap((k) => {
  const [a, b, c, d] = [s.p0[k], s.c1[k], s.c2[k], s.p1[k]], qa = d - 3 * c + 3 * b - a, qb = 2 * (c - 2 * b + a), qc = b - a, D = qb * qb - 4 * qa * qc
  const ts = Math.abs(qa) < 1e-9 ? (Math.abs(qb) < 1e-9 ? [] : [-qc / qb]) : D < 0 ? [] : [(-qb + Math.sqrt(D)) / (2 * qa), (-qb - Math.sqrt(D)) / (2 * qa)]
  return ts.filter((t) => t > 0.02 && t < 0.98).map((t) => cubicAt(s.p0, s.c1, s.c2, s.p1, t)).filter((p) => p[k] > Math.max(a, d) + 2 || p[k] < Math.min(a, d) - 2).map((p) => ({ axis: k, p }))
})

/** What only whoever placed the points can fix. */
const pointLints = (cs: Contour[], slanted: boolean): DrawingLint[] => cs.flatMap((c, contour) => {
  const out: DrawingLint[] = [], crossing = selfCrossing(c)
  if (crossing) out.push({ id: 'cross', severity: 'error', contour, ...crossing, detail: `El contorno ${contour} se cruza a sí mismo en ${n0(crossing.at.x)},${n0(crossing.at.y)}.` })
  if (Math.abs(contourArea(c)) < 1) out.push({ id: 'area', severity: 'error', contour, seg: 0, at: c[0].p0, detail: `El contorno ${contour} no encierra nada.` })
  c.forEach((s, seg) => {
    const before = c[(seg - 1 + c.length) % c.length], turn = angle(arriving(before), leaving(s))
    if ((before.kind === 'C' || s.kind === 'C') && turn > 3.5 && turn < 14)
      out.push({ id: 'kink', severity: 'warn', contour, seg, at: s.p0, size: turn, detail: `Unión casi suave en ${n0(s.p0.x)},${n0(s.p0.y)}: se quiebra ${turn.toFixed(1)}°.` })
    if (s.kind === 'C')
      for (const { axis, p } of missedExtrema(s, slanted ? ['y'] : ['x', 'y']))
        out.push({ id: 'extrema', severity: 'warn', contour, seg, at: p, detail: `Falta un punto en el extremo ${axis === 'x' ? 'horizontal' : 'vertical'} de la curva, en ${n0(p.x)},${n0(p.y)}.` })
    const limbs: [Pt, Pt, number][] = s.kind === 'L' ? [[s.p0, s.p1, 0.02]] : [[s.p0, s.c1, 0.06], [s.p1, s.c2, 0.06]]
    for (const [from, to, slope] of limbs) {
      const d = dirOf(from, to), [dx, dy] = [Math.abs(d.x), Math.abs(d.y)], l = len(d)
      if (l < 20 || (dx > dy ? dy < 1.5 || dy / l > slope : slanted || dx < 1.5 || dx / l > slope)) continue
      out.push({ id: 'axis', severity: 'warn', contour, seg, at: to, size: Math.min(dx, dy), detail: `${s.kind === 'L' ? 'Recta' : 'Manejador'} casi ${dx > dy ? 'horizontal' : 'vertical'} hacia ${n0(to.x)},${n0(to.y)}: se desvía ${Math.min(dx, dy).toFixed(1)}.` })
    }
  })
  return out
})

/** How a shape ends at the top or the bottom: on a curve, on a flat side or in a point. */
const endOf = (cs: Contour[], y: number, up: boolean): 'round' | 'flat' | 'point' => {
  const near = (p: Pt) => Math.abs(p.y - y) < 1
  const segs = cs.flat()
  if (segs.some((s) => s.kind === 'L' && near(s.p0) && near(s.p1) && Math.abs(s.p1.x - s.p0.x) > 8)) return 'flat'
  return segs.some((s) => s.kind === 'C' && [0, 0.5, 1].some((t) => near(segAt(s, t))) && [[s.p0, s.c1], [s.p1, s.c2]].some(([p, h]) => near(p) && Math.abs(h.y - p.y) < 1.5 && Math.abs(h.x - p.x) > 4 && (up ? h.y <= y + 1 : h.y >= y - 1))) ? 'round' : 'point'
}

const agreementLints = (cs: Contour[], q: Metrics, category: GlyphCategory, refs: LintRefs): DrawingLint[] => {
  if (!(['lower', 'upper', 'figure'] as GlyphCategory[]).includes(category)) return []
  const b = bounds(cs)!, out: DrawingLint[] = [], small = category === 'lower', names = small ? ['n', 'o'] : ['H', 'O']
  const up = q.slant ? (k: Contour[]) => k.map((c) => mapContour(c, skewX(-q.slant))) : (k: Contour[]) => k
  const mine = stemsOf(up(cs)), stem = refs.stem && stemsOf(up(refs.stem)).straight[0], round = refs.round && Math.max(0, ...stemsOf(up(refs.round)).round)
  const compare = (widths: number[], ref: number | undefined, what: string, letter: string) => {
    const odd = ref ? widths.filter((w) => w < ref * 2 && w > ref * 0.3 && Math.abs(w - ref) > Math.max(5, ref * 0.15)) : []
    if (odd.length) out.push({ id: 'stem', severity: 'warn', detail: `${what} de ${[...new Set(odd.map(n0))].join(' y ')}; en la ${letter} mide ${n0(ref!)}.` })
  }
  compare(mine.straight, stem, 'Asta', names[0])
  compare(mine.round, round || undefined, 'Lado curvo', names[1])
  const box = refs.round && bounds(refs.round)
  const line = (y: number, at: number, name: string, curve: number | undefined, isTop: boolean) => {
    if (Math.abs(y - at) > 30) return false
    const end = endOf(cs, y, isTop)
    if (end === 'flat' && Math.abs(y - at) > 1.5) out.push({ id: 'overshoot', severity: 'warn', detail: `El extremo recto queda en ${n0(y)}; ${name} está en ${n0(at)}.` })
    if (end === 'round' && curve !== undefined && Math.abs(y - curve) > 4) out.push({ id: 'overshoot', severity: 'warn', detail: `La curva llega a ${n0(y)}; la ${names[1]} llega a ${n0(curve)}.` })
    return true
  }
  line(b.yMin, 0, 'la línea de base', box?.yMin, false)
  if (small) line(b.yMax, q.xHeight, 'la altura de x', box?.yMax, true) || line(b.yMax, q.ascender, 'la ascendente', undefined, true)
  else line(b.yMax, q.capHeight, 'la altura de mayúsculas', box?.yMax, true)
  return out
}

/** Remarks on one outline as drawn on one master. `points: false` for shapes whose points the engine places. */
export const lintContours = (cs: Contour[], q: Metrics, category: GlyphCategory, refs: LintRefs = {}, points = true): DrawingLint[] => {
  const b = bounds(cs)
  if (!b) return []
  const top = Math.max(q.ascender, q.capHeight), out = points ? pointLints(cs, !!q.slant) : []
  if (category !== 'accented' && (b.yMax > top + 100 || b.yMin < q.descender - 100))
    out.push({ id: 'metrics', severity: 'warn', detail: `El dibujo va de ${n0(b.yMin)} a ${n0(b.yMax)} y la línea de ${n0(q.descender)} a ${n0(top)}: puede recortarse.` })
  return [...out, ...agreementLints(cs, q, category, refs)]
}

const REFS = ['n', 'o', 'H', 'O']
/** Remarks on a drawn glyph across its masters: what the drawing brought. `built` spares building the font again. */
export const lintGlyph = (dressed: Project, name: string, built?: { master: { id: string }; glyphs: Glyph[] }[]): DrawingLint[] => {
  const p = bare(dressed), { drawing, ...rest } = p.glyphEdits[name] ?? {}, found = new Map<string, DrawingLint>(), points = drawing?.kind !== 'strokes'
  const knobs: Project = { ...p, blank: undefined, glyphEdits: { ...p.glyphEdits, [name]: { ...rest, retouch: undefined } } }
  // an alternate is compared with its letter, a ligature with its parts (which moved sideways)
  const kin = new Set(p.extra?.some((o) => o.name === name) ? name.split('.')[0].split('_') : [name]), joined = kin.size > 1
  for (const m of p.masters) {
    const glyphs = built?.find((b) => b.master.id === m.id)?.glyphs ?? buildMaster(p, m, new Set([name, ...REFS]))
    const of = (n: string) => glyphs.find((g) => g.name === n), g = of(name)
    if (!g) continue
    const [stem, round] = (g.category === 'lower' ? ['n', 'o'] : ['H', 'O']).map((r) => (r === name ? undefined : of(r)?.contours))
    // what the knobs' own outline already has, at that very point or by the very same amount, is the library's, not the drawing's
    const before = drawing || rest.retouch ? buildMaster(knobs, m, kin).flatMap((k) => lintContours(pathContours(contoursToSvgPath(k.contours)), masterParams(m), g.category, { stem, round })) : []
    const inherited = (l: DrawingLint) => before.some((k) => k.id === l.id && (!l.at || !k.at ? k.detail === l.detail : Math.abs(k.at.y - l.at!.y) < 1 && (joined || Math.abs(k.at.x - l.at!.x) < 1) && (l.size ?? 0) <= (k.size ?? 0) + 0.5))
    for (const l of lintContours(g.contours, masterParams(m), g.category, { stem, round }, points)) {
      if (inherited(l)) continue
      const key = l.contour === undefined ? `${l.id}:${l.detail.split(' ')[0]}` : `${l.id}:${l.contour}:${l.seg}`, seen = found.get(key)
      seen ? seen.masters!.includes(m.id) || seen.masters!.push(m.id) : found.set(key, { ...l, masters: [m.id] })
    }
  }
  const all = [...found.values()].filter((l) => p.brief.intent !== 'experimental' || !READING_LINTS.has(l.id))
  return all.sort((a, b) => +(a.severity === 'warn') - +(b.severity === 'warn'))
}
