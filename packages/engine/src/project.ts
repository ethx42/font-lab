import { type Library, libraryOf } from './libraries'
import { type Home, type Skin, isSkin, skinDef, withSkin } from './skin'
import { type Drawing, type Mix, type Retouch, overBase, withDrawing, withRetouch } from './drawing'
import { add, bounds, type Pt } from './geometry'
import { type Params, PARAM_SPECS, DEFAULT_PARAMS, resolve } from './params'
import { buildGlyph, type Glyph } from './build'
import { type Stroke, expandStroke } from './stroke'
import type { GlyphDef } from './glyphs/types'
import { OWN_NAME, type OwnGlyph, ownDef, ownFea } from './own-glyphs'
import { GLYPHS, CHARSETS, type CharsetId, figureFea } from './glyphs'
import { autoKern, kernGroups, type KernPair } from './kerning'
import { glyphToIR, metricsToIR, cmapOf, type FontIR } from './ir'
import './styles'

export type Axis = { tag: string; name: string; min: number; default: number; max: number }
export type Master = { id: string; name: string; location: Record<string, number>; params: Params }
export type Instance = { name: string; location: Record<string, number>; weightClass: number }

export type NumericParam = { [K in keyof Params]: Params[K] extends number ? K : never }[Exclude<keyof Params, 'species' | 'mix' | 'edge'>]
export const NUMERIC_PARAMS = PARAM_SPECS.filter((s) => s.interpolable).map((s) => s.key as NumericParam)

/** Skeleton nudge: move node `node` of stroke `stroke` by (dx, dy); handles follow. */
export type Nudge = { stroke: number; node: number; dx: number; dy: number }

/** Designer authorship on one glyph. Stored as deltas so every master stays compatible. */
export type GlyphEdit = {
  paramDeltas?: Partial<Record<NumericParam, number>>
  nudges?: Nudge[]
  lsb?: number
  rsb?: number
  note?: string
  /** points moved over the outline the knobs give */
  retouch?: Retouch
  /** the designer's own skeleton or outline, instead of the library's */
  drawing?: Drawing
}

/** What a typeface is for: an experimental one is not judged on how it reads. */
export const INTENTS = ['texto', 'titular', 'experimental'] as const
export type Intent = (typeof INTENTS)[number]

export type Brief = {
  intent?: Intent
  purpose: string
  useCases: string[]
  personality: string[]
  languages: string[]
  references: string
  constraints: string
}

export type Project = {
  id: string
  rev: number
  library?: Library
  meta: {
    family: string
    designer: string
    vendor: string
    version: string
    license: string
    licenseUrl: string
    description: string
  }
  brief: Brief
  axes: Axis[]
  masters: Master[]
  instances: Instance[]
  charset: CharsetId
  glyphEdits: Record<string, GlyphEdit>
  kerning: { auto: boolean; strength: number; manual: Record<string, number> }
  features: { extra: string }
  /** glyphs the designer adds to the library's */
  extra?: OwnGlyph[]
  /** an empty canvas: only what is drawn, or kept from the knobs, belongs to the font */
  blank?: { kept: string[] }
  /** notices the designer wants as they are, each with how bad it was when they said so (see `accepted.ts`) */
  accepted?: Record<string, number>
  /** a finish that dresses every letter, whatever draws it */
  skin?: Skin
  updatedAt: string
}

export const newProject = (id: string, family = 'Untitled Sans'): Project => ({
  id,
  rev: 0,
  meta: { family, designer: '', vendor: 'NONE', version: '1.000', license: 'All rights reserved', licenseUrl: '', description: '' },
  brief: { purpose: '', useCases: ['ui'], personality: [], languages: ['es', 'en'], references: '', constraints: '' },
  axes: [{ tag: 'wght', name: 'Weight', min: 300, default: 400, max: 800 }],
  masters: [
    { id: 'light', name: 'Light', location: { wght: 300 }, params: { ...DEFAULT_PARAMS, edge: 'exact', weight: 52, contrast: 0.1, joinThin: 0.7 } },
    { id: 'regular', name: 'Regular', location: { wght: 400 }, params: { ...DEFAULT_PARAMS, edge: 'exact' } },
    { id: 'bold', name: 'Bold', location: { wght: 800 }, params: { ...DEFAULT_PARAMS, edge: 'exact', weight: 158, contrast: 0.2, joinThin: 0.52, width: 1.06 } },
  ],
  instances: [
    { name: 'Light', location: { wght: 300 }, weightClass: 300 },
    { name: 'Regular', location: { wght: 400 }, weightClass: 400 },
    { name: 'Medium', location: { wght: 500 }, weightClass: 500 },
    { name: 'SemiBold', location: { wght: 600 }, weightClass: 600 },
    { name: 'Bold', location: { wght: 700 }, weightClass: 700 },
    { name: 'ExtraBold', location: { wght: 800 }, weightClass: 800 },
  ],
  charset: 'latin-core',
  glyphEdits: {},
  kerning: { auto: true, strength: 1, manual: {} },
  features: { extra: '' },
  updatedAt: new Date().toISOString(),
})

export const glyphDefs = (charset: CharsetId, library: Library = 'sans'): GlyphDef[] => {
  if (library !== 'sans') {
    const lib = libraryOf(library)
    if (!lib) throw new Error(`Unknown glyph library "${library}"`)
    return lib.glyphs()
  }
  const names = new Set(CHARSETS[charset])
  return GLYPHS.filter((g) => names.has(g.name))
}

/** Every glyph this project may hold: its library's and the designer's own. */
export const allDefs = (p: Project): GlyphDef[] => {
  const defs = glyphDefs(p.charset, p.library)
  if (!p.extra?.length) return defs
  const names = new Set(defs.map((d) => d.name))
  return [...defs, ...p.extra.filter((o, i, all) => OWN_NAME.test(o.name) && !names.has(o.name) && all.findIndex((x) => x.name === o.name) === i).map(ownDef)]
}

/** The forms that take their drawing from another letter. */
export const DOTLESS: Record<string, string> = { dotlessi: 'i', dotlessj: 'j' }
/** The glyph whose drawing `name` takes when it has none: its base, or the i and the j without their dots. */
const drawnFrom = (p: Project, name: string) => (p.glyphEdits[name]?.drawing ? name : p.glyphEdits[DOTLESS[name]]?.drawing ? DOTLESS[name] : null)

/** Whether the glyph belongs to the font: on an empty canvas, once it (or its base) is drawn or kept. */
export const isIn = (p: Project, d: GlyphDef): boolean => {
  if (d.name === '.notdef' || d.category === 'space') return true
  if (p.extra?.some((o) => o.name === d.name)) return !!p.glyphEdits[d.name]?.drawing
  if (!p.blank) return true
  const has = (n: string) => p.blank!.kept.includes(n) || !!drawnFrom(p, n)
  return has(d.name) || (!!d.base && has(d.base))
}
/** The glyphs of the font: what is built, kerned and compiled. */
export const defsOf = (p: Project): GlyphDef[] => (p.blank || p.extra?.length ? allDefs(p).filter((d) => isIn(p, d)) : glyphDefs(p.charset, p.library))

/** A place with every axis of the typeface said, and no other: one that it leaves out is at its default. */
export const placeAt = (axes: Project['axes'], at: Record<string, number>): Record<string, number> => Object.fromEntries(axes.map((a) => [a.tag, at[a.tag] ?? a.default]))
/** Whether two places are one point of the design space: an axis that either leaves out is at its default. */
export const sameAt = (axes: Project['axes'], a: Record<string, number>, b: Record<string, number>) => axes.every((x) => (a[x.tag] ?? x.default) === (b[x.tag] ?? x.default))
/** The tag that a place names and is no axis: beside an axis left out, it may be that one, mistyped. */
export const strayTag = (axes: Project['axes'], at: Record<string, number>) => Object.keys(at).find((tag) => !axes.some((a) => a.tag === tag))
/** Whether nobody can say where a place is: it leaves an axis out and names a tag that is none, and that tag may be the axis. */
const mistyped = (axes: Project['axes'], at: Record<string, number>) => axes.some((a) => at[a.tag] === undefined) && strayTag(axes, at) !== undefined
/** Another master at the point where this one stands, which no typeface can have. One that is mistyped stands nowhere, and is refused for that. */
export const masterThere = (p: Project, m: Master) => p.masters.find((o) => o !== m && !mistyped(p.axes, o.location) && sameAt(p.axes, o.location, m.location))

export const placed = (xs: unknown): boolean => Array.isArray(xs) && xs.every((x) => x?.location && typeof x.location === 'object')
/** Whether there are places of masters to read: what nobody has checked yet may have none. */
export const hasPlaces = (p: Project) => Array.isArray(p.axes) && p.axes.every(Boolean) && placed(p.masters)
/**
 * The typeface with the places of its masters and instances whole: an axis that one leaves out is written, at its default, so that a default moved later moves nobody.
 * Every way in for a typeface calls it (see AGENTS.md). It only adds, and with nothing to add it gives back the same object.
 * Left as it is, for the door to refuse (`projectProblem`), is what the default may not be meant for: a place that names a tag that is no axis, and a master that would stand where another does.
 * It also reads what nobody has checked yet: what has no places in it stays as it came.
 */
export const wholePlaces = (p: Project): Project => {
  if (!hasPlaces(p)) return p
  const fill = <T extends Master | Instance>(xs: T[], unsure?: (x: T) => unknown): T[] => {
    const all = xs.map((x) => {
      const left = p.axes.filter((a) => x.location[a.tag] === undefined)
      return !left.length || mistyped(p.axes, x.location) || unsure?.(x) ? x : { ...x, location: { ...x.location, ...placeAt(left, {}) } }
    })
    return all.some((x, i) => x !== xs[i]) ? all : xs
  }
  // two instances may stand at one point: they are names for it
  const masters = fill(p.masters, (m) => masterThere(p, m)), instances = placed(p.instances) ? fill(p.instances) : p.instances
  return masters === p.masters && instances === p.instances ? p : { ...p, masters, instances }
}

export const defaultMaster = (p: Project) => {
  const def = Object.fromEntries(p.axes.map((a) => [a.tag, a.default]))
  return p.masters.find((m) => p.axes.every((a) => m.location[a.tag] === def[a.tag])) ?? p.masters[0]
}

/** Params of a master with any key it predates filled from the defaults. */
export const masterParams = (m: Master): Params => ({ ...DEFAULT_PARAMS, ...m.params })

/** Most design axes a project may have: bounds the 2^axes corner search of the master grid. */
export const MAX_AXES = 4

/** Multilinear blend when masters sit on every corner of the location's cell; null otherwise. */
const gridParams = (p: Project, location: Record<string, number>): Params | null => {
  if (p.axes.length > MAX_AXES || 2 ** p.axes.length > p.masters.length) return null
  const cell = p.axes.map((a) => {
    const vs = [...new Set(p.masters.map((m) => m.location[a.tag]))].sort((x, y) => x - y)
    const v = Math.min(Math.max(location[a.tag] ?? a.default, vs[0]), vs[vs.length - 1])
    const i = Math.max(0, vs.findIndex((x, k) => k < vs.length - 1 && v <= vs[k + 1]))
    const lo = vs[i], hi = vs[Math.min(i + 1, vs.length - 1)]
    return { tag: a.tag, lo, hi, t: hi === lo ? 0 : (v - lo) / (hi - lo) }
  })
  const corners = Array.from({ length: 2 ** cell.length }, (_, bits) => {
    const loc = Object.fromEntries(cell.map((c, k) => [c.tag, bits & (1 << k) ? c.hi : c.lo]))
    const w = cell.reduce((acc, c, k) => acc * (bits & (1 << k) ? c.t : 1 - c.t), 1)
    return { w, m: p.masters.find((m) => cell.every((c) => m.location[c.tag] === loc[c.tag])) }
  })
  if (corners.some((c) => !c.m)) return null
  const out = masterParams(defaultMaster(p))
  for (const k of NUMERIC_PARAMS) out[k] = corners.reduce((acc, c) => acc + c.w * masterParams(c.m!)[k], 0)
  return out
}

const outlined = new WeakMap<Project['glyphEdits'], boolean>()
/** Whether some glyph keeps one outline per master (then params carry the masters' mix). */
export const hasOutlines = (p: Project) => {
  let yes = outlined.get(p.glyphEdits)
  if (yes === undefined) outlined.set(p.glyphEdits, (yes = Object.values(p.glyphEdits).some((e) => e.drawing?.kind === 'outline')))
  return yes
}

/** Share of each master at a location, as the variable font will blend them (same cells as `paramsAt`). */
export const mixAt = (p: Project, location: Record<string, number>): Mix => {
  if (!p.axes.length || p.masters.length === 1) return { [p.masters[0].id]: 1 }
  const ends = (tag: string, d: number) => {
    const vs = [...new Set(p.masters.map((m) => m.location[tag]))].sort((x, y) => x - y)
    const v = Math.min(Math.max(location[tag] ?? d, vs[0]), vs[vs.length - 1])
    const i = Math.max(0, vs.findIndex((x, k) => k < vs.length - 1 && v <= vs[k + 1])), lo = vs[i], hi = vs[Math.min(i + 1, vs.length - 1)]
    return { tag, lo, hi, t: hi === lo ? 0 : (v - lo) / (hi - lo) }
  }
  const blend = (cell: ReturnType<typeof ends>[]) => {
    const out: Mix = {}
    for (let bits = 0; bits < 2 ** cell.length; bits++) {
      const w = cell.reduce((a, c, k) => a * (bits & (1 << k) ? c.t : 1 - c.t), 1)
      const m = p.masters.find((x) => cell.every((c, k) => x.location[c.tag] === (bits & (1 << k) ? c.hi : c.lo)))
      if (!m) return null
      if (w) out[m.id] = (out[m.id] ?? 0) + w
    }
    return out
  }
  const grid = p.axes.length > 1 && p.axes.length <= MAX_AXES && 2 ** p.axes.length <= p.masters.length ? blend(p.axes.map((a) => ends(a.tag, a.default))) : null
  return grid ?? blend([ends(p.axes[0].tag, p.axes[0].default)])!
}

/** Params with the heights the library sets by itself. */
const standing = (p: Project, q: Params): Params => { const own = libraryOf(p.library)?.heights; return own ? { ...q, ...own(q) } : q }

/** A master's params as the builders take them. */
export const paramsOf = (p: Project, m: Master): Params => { const q = standing(p, masterParams(m)); return hasOutlines(p) && !m.params.mix ? { ...q, mix: { [m.id]: 1 } } : q }

/** Params at a location, with the masters' mix when some outline needs it. */
export const paramsAt = (p: Project, location: Record<string, number>): Params => { const q = standing(p, knobsAt(p, location)); return hasOutlines(p) ? { ...q, mix: mixAt(p, location) } : q }

/** Piecewise-linear interpolation of params along the first axis (masters sorted by location); multilinear over a master grid for several axes. */
const knobsAt = (p: Project, location: Record<string, number>): Params => {
  const axis = p.axes[0]
  if (!axis || p.masters.length === 1) return masterParams(p.masters[0])
  if (p.axes.length > 1) {
    const grid = gridParams(p, location)
    if (grid) return grid
  }
  const sorted = [...p.masters].sort((a, b) => a.location[axis.tag] - b.location[axis.tag])
  const v = Math.min(Math.max(location[axis.tag] ?? axis.default, sorted[0].location[axis.tag]), sorted[sorted.length - 1].location[axis.tag])
  const i = Math.max(0, sorted.findIndex((m, k) => k < sorted.length - 1 && v <= sorted[k + 1].location[axis.tag]))
  const a = sorted[i], b = sorted[Math.min(i + 1, sorted.length - 1)]
  const span = b.location[axis.tag] - a.location[axis.tag]
  const t = span ? (v - a.location[axis.tag]) / span : 0
  const pa = masterParams(a), pb = masterParams(b)
  const out = { ...pa }
  for (const k of NUMERIC_PARAMS) out[k] = pa[k] + (pb[k] - pa[k]) * t
  return out
}

export const applyDeltas = (p: Params, d?: GlyphEdit['paramDeltas']): Params => {
  if (!d) return p
  const out = { ...p }
  for (const [k, v] of Object.entries(d)) out[k as NumericParam] = (out[k as NumericParam] as number) + (v ?? 0)
  return out
}

const nudgeStroke = (s: Stroke, nudges: Nudge[]): Stroke => {
  if (!nudges.length) return s
  const delta = (i: number): Pt => nudges.filter((n) => n.node === i).reduce((acc, n) => ({ x: acc.x + n.dx, y: acc.y + n.dy }), { x: 0, y: 0 })
  const nodes = s.nodes.map((n, i) => ({ ...n, p: add(n.p, delta(i)) }))
  const segs = s.segs.map((g, i) => {
    if (g.kind === 'L') return g
    const j = (i + 1) % s.nodes.length
    return { ...g, c1: add(g.c1, delta(i)), c2: add(g.c2, delta(j)) }
  })
  return { ...s, nodes, segs }
}

export const withNudges = (def: GlyphDef, nudges?: Nudge[]): GlyphDef =>
  !nudges?.length
    ? def
    : {
        ...def,
        draw: (c) => {
          const d = def.draw(c)
          return { ...d, strokes: d.strokes.map((s, si) => nudgeStroke(s, nudges.filter((n) => n.stroke === si))) }
        },
      }

/** The body of an i or a j without its dot, told once for the whole family: every master drops the same strokes and contours. `on` draws the letter as one master has it. */
const dotless = (dr: GlyphDef, on: (m: Master) => GlyphDef, p: Project): GlyphDef => {
  const home = defaultMaster(p)
  const read = (m: Master) => {
    const c = resolve(paramsOf(p, m)), d = on(m).draw(c), boxes = [...d.strokes.map((s) => bounds(expandStroke(s, c.pen))), ...(d.contours ?? []).map((k) => bounds([k]))]
    const up = boxes.filter((b) => b !== null).sort((x, y) => x.yMin - y.yMin)
    const gap = up.filter((b, i) => i && b.yMin > Math.max(...up.slice(0, i).map((x) => x.yMax)) && b.yMin > c.xh * 0.8).at(-1)?.yMin
    return { c, d, boxes, gap }
  }
  // the dot floats over the last gap, on the first master where there is one; if it always touches its stem, its height tells
  const all = [home, ...p.masters.filter((m) => m !== home)].map(read), { c, d, boxes, gap } = all.find((r) => r.gap !== undefined) ?? all[0]
  const starts = [...d.strokes.map((s) => Math.min(...s.nodes.map((n) => n.p.y))), ...(d.contours ?? []).map((k) => Math.min(...k.map((g) => g.p0.y)))]
  const body = boxes.map((b, i) => !b || (gap === undefined ? starts[i] < c.xh * 1.04 : b.yMin < gap)), n = d.strokes.length
  return { ...dr, draw: (x) => { const y = dr.draw(x); return { ...y, strokes: y.strokes.filter((_, i) => body[i]), contours: y.contours?.filter((_, i) => body[n + i]) } } }
}

/** The project without its skin: what is edited, measured, kerned and kept as geometry. */
export const bare = (p: Project): Project => {
  if (!p.skin) return p
  const { skin: _, ...rest } = p
  return rest
}
/** Whether its weights cannot interpolate, because the skin draws each one its own way: the release has one font per master. */
export const isStatic = (p: Project) => !!p.skin && isSkin(p.skin.id) && !!skinDef(p.skin.id).static

/** The library's def, nudged, retouched or redrawn by the designer; accents follow their base. `live` keeps skeletons as strokes for the skin. */
const bareDef = (p: Project, def: GlyphDef, mix: Mix, live = false): GlyphDef => {
  const own = p.glyphEdits[def.name], e = own ?? p.glyphEdits[def.base ?? '']
  const knobs = withNudges(def, e?.nudges), from = drawnFrom(p, def.name)
  const redrawn = (d: GlyphDef, name: string) => {
    const as = (x: Mix) => withDrawing(d, p.glyphEdits[name].drawing, x, defaultMaster(p).id)
    return name === d.name ? as(mix) : dotless(as(mix), (m) => as({ [m.id]: 1 }), p)
  }
  if (from) return withRetouch(redrawn(knobs, from), own?.retouch, live)
  const base = def.base ? p.glyphEdits[def.base] : undefined, baseFrom = def.base ? drawnFrom(p, def.base) : null
  // a stylistic alternate or a swash is another design: the letter redrawn leaves it alone
  const alternate = !p.blank && /\.(ss\d\d|swsh)$/.test(def.name)
  const plain = !alternate && (base?.retouch || baseFrom) ? glyphDefs(p.charset, p.library).find((d) => d.name === def.base) : undefined
  if (!plain) return withRetouch(knobs, own?.retouch, live)
  const stem = withNudges(plain, base?.nudges), over = withRetouch(baseFrom ? redrawn(stem, baseFrom) : stem, base?.retouch, live)
  // a proportional figure is its base's drawing with its own sides
  const sides = (c: Parameters<GlyphDef['draw']>[0]) => { const d = over.draw(c), k = def.draw(c); return { strokes: d.strokes, contours: d.contours, left: k.left, right: k.right, lsb: k.lsb, rsb: k.rsb } }
  return withRetouch(def.feature ? { ...def, draw: sides } : overBase(knobs, withNudges(plain, e?.nudges), over, live), own?.retouch, live)
}

const deltasOf = (p: Project, name: string, base?: string) => (p.glyphEdits[name] ?? p.glyphEdits[base ?? ''])?.paramDeltas

/** Whether a skin that grows from skeletons has one to grow from in this letter; without it, it dresses the outline, retouches included. */
export const hasSkeleton = (p: Project, name: string) => {
  const def = defsOf(p).find((d) => d.name === name), m = defaultMaster(p)
  return !!def && bareDef(bare(p), def, { [m.id]: 1 }, true).draw(resolve(masterParams(m))).strokes.length > 0
}
/** Letters whose point retouches do not show under this skin: it grows from their skeleton. */
export const hiddenRetouches = (p: Project, id: string) =>
  skinDef(id).on === 'strokes' ? Object.entries(p.glyphEdits).filter(([n, e]) => e.retouch?.moves.length && hasSkeleton(p, n)).map(([n]) => n) : []
/** Whether this skin would take the variable font away. */
export const splitsWeights = (p: Project, id: string) => !!skinDef(id).static && p.masters.length > 1 && p.axes.length > 0

/** The def as this project draws it: the designer's letter and, last, the skin. */
export const projectDef = (p: Project, def: GlyphDef, mix: Mix = {}): GlyphDef => {
  if (!p.skin || def.category === 'space' || def.name === '.notdef') return bareDef(p, def, mix)
  const live = skinDef(p.skin.id).on === 'strokes', dm = defaultMaster(p)
  let home: Home | undefined
  return withSkin(bareDef(p, def, mix, live), p.skin, () => {
    const ctx = home?.ctx ?? resolve(applyDeltas(masterParams(dm), deltasOf(p, def.name, def.base)))
    return (home ??= { drawn: bareDef(p, def, { [dm.id]: 1 }, live).draw(ctx), ctx })
  }, () => bareDef(p, def, mix))
}

/** Build every glyph of the project for one set of master params. */
export const buildWithParams = (p: Project, params: Params, only?: Set<string>): Glyph[] => {
  const base = resolve(params)
  return defsOf(p)
    .filter((d) => !only || only.has(d.name))
    .map((def) => {
      const e = p.glyphEdits[def.name] ?? p.glyphEdits[def.base ?? '']
      const ctx = e?.paramDeltas ? resolve(applyDeltas(params, e.paramDeltas)) : base
      const own = p.glyphEdits[def.name]
      return buildGlyph(projectDef(p, def, params.mix), ctx, { lsbDelta: own?.lsb, rsbDelta: own?.rsb })
    })
}

export const buildMaster = (p: Project, m: Master, only?: Set<string>) => buildWithParams(p, paramsOf(p, m), only)

const pairRank = (k: KernPair) => +k.left.startsWith('@') + +k.right.startsWith('@')

/** Glyph–glyph exceptions first, then glyph–class, then class–class (first matching subtable wins in GPOS). */
export const sortPairs = (ks: KernPair[]) => [...ks].sort((a, b) => pairRank(a) - pairRank(b))

/** Auto class kerning plus manual deltas; a manual glyph pair becomes an exception = its classes' value + delta. */
export const kernFor = (p: Project, glyphs: Glyph[], params: Params): KernPair[] => {
  const defs = defsOf(p)
  const groups = kernGroups(defs)
  // ornaments do not kern: the pairs are those of the letters under the skin
  const own = p.masters.find((m) => m.params === params), body = p.skin && p.kerning.auto ? buildWithParams(bare(p), own ? paramsOf(p, own) : params) : glyphs
  const auto = p.kerning.auto ? autoKern(body, defs, params, p.kerning.strength) : []
  const map = new Map(auto.map((k) => [`${k.left} ${k.right}`, k]))
  const classOf = new Map(Object.entries(groups).flatMap(([cls, gs]) => gs.map((g) => [`${cls.slice(0, 2)}:${g}`, `@${cls}`] as const)))
  const names = new Set(defs.map((d) => d.name))
  const known = (n: string) => (n.startsWith('@') ? n.slice(1) in groups : names.has(n))
  const manual = sortPairs(
    Object.entries(p.kerning.manual).map(([key, value]) => {
      const [left, right] = key.split(' ')
      return { left, right, value }
    }),
  ).reverse()
  // glyph–class entries expand to glyph pairs: a single-glyph class subtable would shadow that glyph's other class kerns
  const members = (n: string) => (n.startsWith('@') ? groups[n.slice(1)] : [n])
  for (const { left, right, value } of manual) {
    if (!known(left) || !known(right)) continue
    const mixed = left.startsWith('@') !== right.startsWith('@')
    for (const l of mixed ? members(left) : [left])
      for (const r of mixed ? members(right) : [right]) {
        const cls = `${classOf.get(`KR:${l}`) ?? l} ${classOf.get(`KL:${r}`) ?? r}`
        map.set(`${l} ${r}`, { left: l, right: r, value: (map.get(cls)?.value ?? 0) + value })
      }
  }
  return sortPairs([...map.values()])
}

const glyphOrder = (glyphs: Glyph[]) => {
  const names = glyphs.map((g) => g.name)
  return ['.notdef', ...names.filter((n) => n !== '.notdef')]
}

/** A style's name when it leans: Regular → Italic, Bold → Bold Italic. */
export const styleName = (name: string, italic: boolean) => (!italic || /\bitalic$/i.test(name) ? name : name === 'Regular' ? 'Italic' : `${name} Italic`)

/** The feature code of a font but its kerning. The project's own goes last: the compiler tells its lines from the end. */
export const featureCode = (p: Project, defs = defsOf(p)): string => {
  const names = new Set(defs.map((d) => d.name))
  return [libraryOf(p.library)?.features?.(resolve(defaultMaster(p).params), (n) => names.has(n)) ?? '', figureFea(defs), p.extra?.length ? ownFea([...names]) : '', p.features.extra].filter(Boolean).join('\n')
}

/** Full production IR: every master, kerning per master over a shared pair set. `drawn`: the masters, when somebody already drew them. */
export const projectToIR = (p: Project, drawn?: Glyph[][]): FontIR => {
  // `at`: where it stands, with every axis said. Its order, its weight and the place the compiler gets are all read from here
  const built = p.masters.map((m, i) => ({ m, at: { ...m.location, ...placeAt(p.axes, m.location) }, glyphs: drawn?.[i] ?? buildMaster(p, m) }))
  const kerns = built.map(({ m, glyphs }) => kernFor(p, glyphs, m.params))
  const keys = new Set(sortPairs(kerns.flat()).map((k) => `${k.left} ${k.right}`))
  const defs = defsOf(p)
  const groupMembers = kernGroups(defs)
  const dm = defaultMaster(p), home = paramsOf(p, dm)
  const lib = libraryOf(p.library), leans = (q: Params) => !lib?.upright && q.slant > 0
  const sortedMasters = [...built].sort((a, b) => a.at[p.axes[0]?.tag ?? 'wght'] - b.at[p.axes[0]?.tag ?? 'wght'])
  const vertical = lib?.line ? lib.line((built.find((b) => b.m.id === dm.id) ?? built[0]).glyphs) : { ascender: home.ascender, descender: home.descender }
  return {
    family: p.meta.family,
    version: p.meta.version,
    designer: p.meta.designer,
    vendor: p.meta.vendor,
    license: p.meta.license,
    licenseUrl: p.meta.licenseUrl,
    description: p.meta.description,
    upm: 1000,
    slant: lib?.upright ? 0 : dm.params.slant,
    metrics: metricsToIR({ ...vertical, xHeight: dm.params.xHeight, capHeight: home.capHeight, stem: dm.params.weight }),
    glyphOrder: glyphOrder(built[0].glyphs),
    cmap: cmapOf(built[0].glyphs),
    kernClasses: groupMembers,
    features: featureCode(p, defs) || undefined,
    axes: isStatic(p) ? [] : p.axes,
    instances: p.instances.map((i) => ({ name: styleName(i.name, leans(knobsAt(p, i.location))), location: placeAt(p.axes, i.location) })),
    masters: sortedMasters.map(({ m, at, glyphs }) => {
      const idx = built.findIndex((b) => b.m.id === m.id)
      const kmap = new Map(kerns[idx].map((k) => [`${k.left} ${k.right}`, k.value]))
      const inst = p.instances.find((i) => sameAt(p.axes, i.location, m.location))
      return {
        name: m.name,
        style: styleName(inst?.name ?? m.name, leans(m.params)),
        weightClass: Math.round(inst?.weightClass ?? at.wght ?? 400),
        location: p.axes.length ? placeAt(p.axes, at) : at,
        italic: leans(m.params),
        glyphs: Object.fromEntries(glyphs.map((g) => [g.name, glyphToIR(g)])),
        kerning: [...keys].map((key) => {
          const [l, r] = key.split(' ')
          return [l, r, kmap.get(key) ?? 0] as [string, string, number]
        }),
      }
    }),
  }
}

/** Single-master IR at an arbitrary design location (live preview of any instance). */
export const previewIR = (p: Project, location: Record<string, number>, name = 'Preview'): FontIR => {
  const params = paramsAt(p, location)
  const glyphs = buildWithParams(p, params)
  const full = projectToIR({ ...p, masters: [{ id: 'preview', name, location, params }], instances: [{ name: 'Regular', location, weightClass: 400 }] })
  return { ...full, family: `${p.meta.family} ${name}`, axes: undefined, instances: undefined, masters: [{ ...full.masters[0], glyphs: Object.fromEntries(glyphs.map((g) => [g.name, glyphToIR(g)])) }] }
}
