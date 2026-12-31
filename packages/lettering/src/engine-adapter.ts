/**
 * The only file that imports @lab/engine (the font engine is being rebuilt in parallel; breakage lands here).
 * - fontSource: glyph outlines of any project at any design location, with terminal anchors for connectors.
 * - sansSkeleton: centerlines of the parametric sans, so the organic source can draw any character it was not hand-authored for.
 * - the Criadero's core (litters, generic over the genome).
 */
import { DEFAULT_PARAMS, GLYPHS, buildWithParams, defaultMaster, defsOf, glyphCodepoints, paramsAt, resolve, type Contour, type Project, type Stroke } from '@lab/engine'
import { type Outline, type Pt, flattenOutline, nearestOn } from './geom'
import type { Bone, Skel } from './organic/skeletons'
import { XH } from './organic/skeletons'
import type { End, LetterPlan, LetterSource } from './types'

export type { PlaceNote, Project } from '@lab/engine'
export { LITTER, breedLitter, type Breed, type Level, type Locks } from '@lab/engine'

const toOutline = (c: Contour): Outline => ({
  start: { x: c[0].p0.x, y: -c[0].p0.y },
  segs: c.map((s) => (s.kind === 'L' ? { kind: 'L' as const, p1: { x: s.p1.x, y: -s.p1.y } } : { kind: 'C' as const, c1: { x: s.c1.x, y: -s.c1.y }, c2: { x: s.c2.x, y: -s.c2.y }, p1: { x: s.p1.x, y: -s.p1.y } })),
})

/** Ink-side terminal: the extreme point of the outline toward `side` inside a horizontal band (y-down). */
const terminal = (polys: Pt[][], side: 1 | -1, y0: number, y1: number): Pt | undefined => {
  let best: Pt | undefined
  for (const poly of polys) for (const p of poly) if (p.y >= y0 && p.y <= y1 && (!best || p.x * side > best.x * side)) best = p
  return best
}

/** The letters the typeface has, drawn and of its own included; the set comes first, so an own glyph never takes a character over. */
const byCharOf = (project: Project) => {
  const defs = defsOf(project), byChar = new Map<string, string>()
  for (const d of defs) for (const u of glyphCodepoints(d)) if (!byChar.has(String.fromCodePoint(u))) byChar.set(String.fromCodePoint(u), d.name)
  return { byChar, names: new Set(defs.map((d) => d.name)) }
}

/** The alternates a project draws of a character, by their glyph suffix (`ss01` for A.ss01); null when it lacks the character. */
export const fontForms = (project: Project, char: string): string[] | null => {
  const { byChar, names } = byCharOf(project), base = byChar.get(char)
  return base ? [...names].filter((n) => n.startsWith(`${base}.`)).map((n) => n.slice(base.length + 1)) : null
}

export const fontSource = (project: Project, location?: Record<string, number>): LetterSource => {
  const loc = location ?? defaultMaster(project).location
  const params = paramsAt(project, loc)
  const { byChar, names } = byCharOf(project)
  const cache = new Map<string, ReturnType<typeof buildWithParams>[number] | null>()
  const glyph = (name: string) => {
    if (!cache.has(name)) cache.set(name, buildWithParams(project, params, new Set([name]))[0] ?? null)
    return cache.get(name)!
  }
  const xh = params.xHeight
  const stem = resolve(params).V
  const space = byChar.get(' ') ? glyph(byChar.get(' ')!)?.advance : undefined
  return {
    kind: 'font',
    spaceAdvance: space ?? 260,
    plan: (ctx): LetterPlan | null => {
      const base = byChar.get(ctx.char), alt = `${base}.${ctx.override?.form}`, name = names.has(alt) ? alt : base
      const g = name ? glyph(name) : null
      if (!g || !g.contours.length) return null
      const outlines = g.contours.map(toOutline)
      const polys = outlines.map((o) => flattenOutline(o, 8))
      const hw = Math.max(6, stem * 0.3)
      const ends: End[] = []
      const exit = terminal(polys, 1, -xh * 0.3, 2)
      const entry = terminal(polys, -1, -xh * 0.3, 2)
      if (exit) ends.push({ id: 0, p: { x: exit.x - hw * 0.6, y: exit.y - hw * 0.6 }, d: { x: 0.94, y: 0.34 }, hw })
      if (entry) ends.push({ id: 1, p: { x: entry.x + hw * 0.6, y: entry.y - hw * 0.6 }, d: { x: -0.94, y: 0.34 }, hw })
      return {
        char: ctx.char,
        advance: g.advance,
        ascent: Math.max(xh, -Math.min(...polys.flat().map((p) => p.y))),
        descent: Math.max(0, ...polys.flat().map((p) => p.y)),
        ends,
        body: polys.flatMap((p) => p.filter((_, i) => i % 4 === 0)),
        hw,
        build: () => ({ ribbons: [], blobs: [], fills: [outlines] }),
      }
    },
  }
}

// ---- sans skeletons -------------------------------------------------------------------------

const sansCtx = resolve({ ...DEFAULT_PARAMS })
const sansByChar = new Map<string, (typeof GLYPHS)[number]>()
for (const d of GLYPHS) for (const u of glyphCodepoints(d)) if (!sansByChar.has(String.fromCodePoint(u))) sansByChar.set(String.fromCodePoint(u), d)

const sampleStroke = (s: Stroke, k: number): Pt[] => {
  const nodes = s.nodes.map((n) => ({ x: n.p.x * k, y: -n.p.y * k }))
  const out: Pt[] = [nodes[0]]
  s.segs.forEach((seg, i) => {
    const a = nodes[i], b = nodes[(i + 1) % nodes.length]
    const steps = seg.kind === 'L' ? Math.max(2, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 12)) : 16
    for (let j = 1; j <= steps; j++) {
      const t = j / steps, m = 1 - t
      if (seg.kind === 'L') out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })
      else {
        const c1 = { x: seg.c1.x * k, y: -seg.c1.y * k }, c2 = { x: seg.c2.x * k, y: -seg.c2.y * k }
        out.push({ x: m * m * m * a.x + 3 * m * m * t * c1.x + 3 * m * t * t * c2.x + t * t * t * b.x, y: m * m * m * a.y + 3 * m * m * t * c1.y + 3 * m * t * t * c2.y + t * t * t * b.y })
      }
    }
  })
  return out
}

const skelCache = new Map<string, Skel | null>()

/** Organic skeleton derived from the sans: strokes become bones, ends touching another stroke become joins. */
export const sansSkeleton = (ch: string): Skel | null => {
  if (skelCache.has(ch)) return skelCache.get(ch)!
  const def = sansByChar.get(ch)
  let out: Skel | null = null
  if (def) {
    try {
      const d = def.draw(sansCtx)
      const k = XH / sansCtx.xh
      const lines = d.strokes.map((s) => ({ pts: sampleStroke(s, k), closed: !!s.closed }))
      const pts = lines.flatMap((l) => l.pts)
      if (pts.length) {
        const x0 = Math.min(...pts.map((p) => p.x)), x1 = Math.max(...pts.map((p) => p.x))
        const pad = 46
        const shift = (p: Pt) => ({ x: p.x - x0 + pad, y: p.y })
        const reach = sansCtx.V * k * 0.75
        const touches = (p: Pt, self: number) => lines.some((l, j) => j !== self && nearestOn(l.pts, p).d < reach)
        const bones: Bone[] = lines.map((l, i) => ({
          pts: l.pts.map(shift),
          dense: true,
          closed: l.closed,
          a: l.closed ? 'join' : touches(l.pts[0], i) ? 'join' : 'free',
          b: l.closed ? 'join' : touches(l.pts[l.pts.length - 1], i) ? 'join' : 'free',
        }))
        const dots = (d.contours ?? []).map((c) => {
          const poly = flattenOutline(toOutline(c), 6).map((p) => ({ x: p.x * k, y: p.y * k }))
          const cx = poly.reduce((s, p) => s + p.x, 0) / poly.length, cy = poly.reduce((s, p) => s + p.y, 0) / poly.length
          const r = Math.max(...poly.map((p) => Math.hypot(p.x - cx, p.y - cy)))
          return { c: shift({ x: cx, y: cy }), r }
        })
        const counters = lines.filter((l) => l.closed).map((l) => {
          const xs = l.pts.map((p) => shift(p).x), ys = l.pts.map((p) => p.y)
          const [a, b, c, e] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
          return { c: { x: (a + b) / 2, y: (c + e) / 2 }, rx: (b - a) * 0.32, ry: (e - c) * 0.32 }
        })
        out = { adv: x1 - x0 + pad * 2, bones, counters, dots }
      }
    } catch {
      out = null
    }
  }
  skelCache.set(ch, out)
  return out
}
