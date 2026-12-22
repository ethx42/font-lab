import { type Library, outerLibrary } from './libraries'
import { add, type Pt } from './geometry'
import { type Params, PARAM_SPECS, DEFAULT_PARAMS, resolve } from './params'
import { buildGlyph, type Glyph } from './build'
import type { Stroke } from './stroke'
import type { GlyphDef } from './glyphs/types'
import { GLYPHS, CHARSETS, type CharsetId, figureFea } from './glyphs'
import { autoKern, kernGroups, type KernPair } from './kerning'
import { glyphToIR, cmapOf, type FontIR } from './ir'
import { DECO_GLYPHS } from './styles/deco'
import { ELASTIC_GLYPHS, elasticFeatures, inkMetrics } from './styles/elastic'
import { FRACTURA_GLYPHS, fracturaFea } from './styles/fractura'
import { ORGANIC_GLYPHS, organicFea } from './styles/organic'

export type Axis = { tag: string; name: string; min: number; default: number; max: number }
export type Master = { id: string; name: string; location: Record<string, number>; params: Params }
export type Instance = { name: string; location: Record<string, number>; weightClass: number }

export type NumericParam = { [K in keyof Params]: Params[K] extends number ? K : never }[Exclude<keyof Params, 'species'>]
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
}

export type Brief = {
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
  updatedAt: string
}

export const newProject = (id: string, family = 'Untitled Sans'): Project => ({
  id,
  rev: 0,
  meta: { family, designer: '', vendor: 'NONE', version: '1.000', license: 'All rights reserved', licenseUrl: '', description: '' },
  brief: { purpose: '', useCases: ['ui'], personality: [], languages: ['es', 'en'], references: '', constraints: '' },
  axes: [{ tag: 'wght', name: 'Weight', min: 300, default: 400, max: 800 }],
  masters: [
    { id: 'light', name: 'Light', location: { wght: 300 }, params: { ...DEFAULT_PARAMS, weight: 52, contrast: 0.1, joinThin: 0.7 } },
    { id: 'regular', name: 'Regular', location: { wght: 400 }, params: { ...DEFAULT_PARAMS } },
    { id: 'bold', name: 'Bold', location: { wght: 800 }, params: { ...DEFAULT_PARAMS, weight: 158, contrast: 0.2, joinThin: 0.52, width: 1.06 } },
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
  if (library === 'deco') return DECO_GLYPHS
  if (library === 'elastic') return ELASTIC_GLYPHS
  if (library === 'fractura') return FRACTURA_GLYPHS
  if (library === 'organic') return ORGANIC_GLYPHS
  if (library !== 'sans') {
    const outer = outerLibrary(library)
    if (!outer) throw new Error(`Unknown glyph library "${library}"`)
    return outer.glyphs()
  }
  const names = new Set(CHARSETS[charset])
  return GLYPHS.filter((g) => names.has(g.name))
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

/** Piecewise-linear interpolation of params along the first axis (masters sorted by location); multilinear over a master grid for several axes. */
export const paramsAt = (p: Project, location: Record<string, number>): Params => {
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

const applyDeltas = (p: Params, d?: GlyphEdit['paramDeltas']): Params => {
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
    return { kind: 'C' as const, c1: add(g.c1, delta(i)), c2: add(g.c2, delta(j)) }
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

/** Build every glyph of the project's charset for one set of master params. */
export const buildWithParams = (p: Project, params: Params, only?: Set<string>): Glyph[] => {
  const base = resolve(params)
  return glyphDefs(p.charset, p.library)
    .filter((d) => !only || only.has(d.name))
    .map((def) => {
      const e = p.glyphEdits[def.name] ?? p.glyphEdits[def.base ?? '']
      const ctx = e?.paramDeltas ? resolve(applyDeltas(params, e.paramDeltas)) : base
      const own = p.glyphEdits[def.name]
      return buildGlyph(withNudges(def, e?.nudges), ctx, { lsbDelta: own?.lsb, rsbDelta: own?.rsb })
    })
}

export const buildMaster = (p: Project, m: Master) => buildWithParams(p, masterParams(m))

const pairRank = (k: KernPair) => +k.left.startsWith('@') + +k.right.startsWith('@')

/** Glyph–glyph exceptions first, then glyph–class, then class–class (first matching subtable wins in GPOS). */
export const sortPairs = (ks: KernPair[]) => [...ks].sort((a, b) => pairRank(a) - pairRank(b))

/** Auto class kerning plus manual deltas; a manual glyph pair becomes an exception = its classes' value + delta. */
export const kernFor = (p: Project, glyphs: Glyph[], params: Params): KernPair[] => {
  const defs = glyphDefs(p.charset, p.library)
  const groups = kernGroups(defs)
  const auto = p.kerning.auto ? autoKern(glyphs, defs, params, p.kerning.strength) : []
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

/** Full production IR: every master, kerning per master over a shared pair set. */
export const projectToIR = (p: Project): FontIR => {
  const built = p.masters.map((m) => ({ m, glyphs: buildMaster(p, m) }))
  const kerns = built.map(({ m, glyphs }) => kernFor(p, glyphs, m.params))
  const keys = new Set(sortPairs(kerns.flat()).map((k) => `${k.left} ${k.right}`))
  const defs = glyphDefs(p.charset, p.library)
  const groupMembers = kernGroups(defs)
  const dm = defaultMaster(p)
  const sortedMasters = [...built].sort((a, b) => a.m.location[p.axes[0]?.tag ?? 'wght'] - b.m.location[p.axes[0]?.tag ?? 'wght'])
  // the elastic library ignores the sans ascender/descender params: take its line from the ink like cubiertaIR
  const vertical = p.library === 'elastic' ? inkMetrics((built.find((b) => b.m.id === dm.id) ?? built[0]).glyphs) : { ascender: dm.params.ascender, descender: dm.params.descender }
  return {
    family: p.meta.family,
    version: p.meta.version,
    designer: p.meta.designer,
    vendor: p.meta.vendor,
    license: p.meta.license,
    licenseUrl: p.meta.licenseUrl,
    description: p.meta.description,
    upm: 1000,
    // fractura is slanted by design (no roman to pair with): upright metadata, the lean lives in the outlines
    slant: p.library === 'fractura' ? 0 : dm.params.slant,
    metrics: { ...vertical, xHeight: Math.round(dm.params.xHeight), capHeight: Math.round(dm.params.capHeight), stem: Math.round(dm.params.weight) },
    glyphOrder: glyphOrder(built[0].glyphs),
    cmap: cmapOf(built[0].glyphs),
    kernClasses: groupMembers,
    features: [p.library === 'elastic' ? elasticFeatures(resolve(dm.params)) : '', p.library === 'fractura' ? fracturaFea() : '', p.library === 'organic' ? organicFea() : '', figureFea(defs), p.features.extra].filter(Boolean).join('\n') || undefined,
    axes: p.axes,
    instances: p.instances.map((i) => ({ name: i.name, location: i.location })),
    masters: sortedMasters.map(({ m, glyphs }) => {
      const idx = built.findIndex((b) => b.m.id === m.id)
      const kmap = new Map(kerns[idx].map((k) => [`${k.left} ${k.right}`, k.value]))
      const inst = p.instances.find((i) => p.axes.every((a) => i.location[a.tag] === m.location[a.tag]))
      return {
        name: m.name,
        style: inst?.name ?? m.name,
        weightClass: inst?.weightClass ?? m.location.wght ?? 400,
        location: m.location,
        italic: p.library !== 'fractura' && m.params.slant > 0,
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
