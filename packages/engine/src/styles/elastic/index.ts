import { registerLibrary } from '../../libraries'
import { ORGANIC_ONLY, ROMAN_ONLY, type Ctx } from '../../params'
import { bounds, mapContour } from '../../geometry'
import { expandStroke, type Pen } from '../../stroke'
import type { Glyph } from '../../build'
import type { Drawn, GlyphCategory, GlyphDef, Has, Side } from '../../glyphs/types'
import { type FontIR, type IRMaster, glyphToIR } from '../../ir'
import { type CubiertaParams, type Location, CUBIERTA_AXES, CUBIERTA_DEFAULTS, atLocation, fromCtx } from './params'
import { type Out, type SB, bearing, frame } from './kit'
import { LETTERS } from './letters'
import { SYMBOLS, markStrokes } from './symbols'
import { ACCENTED, ALTS, SKY, altName, cubiertaFea, layout, lc, type JoinValues } from './features'

export * from './params'
export { layout, cubiertaFea, SKY, JOIN, nextState, group } from './features'

type Spacer = { space: number }
type CDef = { name: string; unicode: number | null; category: GlyphCategory; draw: (p: CubiertaParams) => Out | Spacer }

const cp = (ch: string | null) => (ch === null ? null : ch.codePointAt(0)!)

/** A skyline letter in height state `alt` (accents ride that alternate's roof). */
const skyLetter = (name: string, p: CubiertaParams, alt: number): Out => {
  const acc = ACCENTED.find((a) => a[0] === name)
  const L = LETTERS[acc ? acc[2] : name]
  const o = L.draw(frame(p, L.w, alt, L.roof))
  return acc ? { ...o, strokes: [...o.strokes, ...markStrokes(acc[3], o)] } : o
}

const space = (p: CubiertaParams): Spacer => ({ space: Math.round((0.16 + 0.16 * p.width) * p.height * p.spacing) })

const charOf = (n: string) => ACCENTED.find((a) => a[0] === n)?.[1] ?? n

/** Every glyph: base letters (both cases), the three height alternates, figures, punctuation. */
export const CUBIERTA_DEFS: CDef[] = [
  { name: '.notdef', unicode: null, category: 'symbol', draw: (p) => SYMBOLS['.notdef'].draw(frame(p, 400, 0, 'flat')) },
  { name: 'space', unicode: 0x20, category: 'space', draw: space },
  { name: 'nbspace', unicode: 0xa0, category: 'space', draw: space },
  ...SKY.flatMap((n): CDef[] => {
    const cat: GlyphCategory = n.length > 1 ? 'accented' : 'upper'
    return [
      { name: n, unicode: cp(charOf(n)), category: cat, draw: (p) => skyLetter(n, p, 0) },
      { name: lc(n), unicode: cp(charOf(n).toLowerCase()), category: cat, draw: (p) => skyLetter(n, p, 0) },
    ]
  }),
  ...ALTS.flatMap((k) => SKY.map((n): CDef => ({ name: altName(n, k), unicode: null, category: 'upper', draw: (p) => skyLetter(n, p, k) }))),
  ...Object.entries(SYMBOLS)
    .filter(([n]) => n !== '.notdef')
    .map(([n, s]): CDef => ({ name: n, unicode: cp(s.ch), category: s.ch && /\d/.test(s.ch) ? 'figure' : 'punct', draw: (p) => s.draw(frame(p, s.w, 0, s.flat ? 'flat' : (s.roof ?? 'full'))) })),
]

const isSpacer = (o: Out | Spacer): o is Spacer => 'space' in o

export const joinValues = (p: CubiertaParams): JoinValues => {
  const stem = bearing(p, 'stem'), open = bearing(p, 'open')
  return { stem: 2 * stem + p.stroke, touch: stem + open + Math.round(p.stroke / 2) }
}

/** Build one glyph: ink box placed at lsb (stems land exactly on the bearings, which ss01 relies on). */
const buildOne = (d: CDef, p: CubiertaParams): Glyph => {
  const o = d.draw(p)
  if (isSpacer(o)) return { name: d.name, unicode: d.unicode, category: d.category, advance: o.space, lsb: 0, rsb: 0, contours: [], xMin: 0, xMax: 0, yMin: 0, yMax: 0, anchorX: o.space / 2 }
  const pen: Pen = { V: p.stroke, H: p.stroke, stress: 0 }
  const lsb = bearing(p, o.left), rsb = bearing(p, o.right)
  const contours = [...o.strokes.flatMap((s) => expandStroke(s, pen)), ...(o.contours ?? [])].map((c) => mapContour(c, (q) => ({ x: q.x + lsb, y: q.y })))
  const b = bounds(contours) ?? { xMin: 0, xMax: 0, yMin: 0, yMax: 0 }
  return { name: d.name, unicode: d.unicode, category: d.category, advance: Math.round(lsb + o.width + rsb), lsb, rsb, contours, ...b, anchorX: lsb + o.f.xm }
}

export const cubiertaGlyphs = (p: CubiertaParams = CUBIERTA_DEFAULTS, only?: Set<string>) =>
  CUBIERTA_DEFS.filter((d) => !only || only.has(d.name)).map((d) => buildOne(d, p))

/** Proof layout with real advances (same rules as the font's calt/ss01). */
export const setText = (text: string, p: CubiertaParams, opts: { calt?: boolean; ss01?: boolean } = {}) => {
  const glyphs = new Map(cubiertaGlyphs(p).map((g) => [g.name, g]))
  const cmap = new Map([...glyphs.values()].filter((g) => g.unicode !== null).map((g) => [g.unicode!, g.name]))
  const placed = layout(text, cmap, (n) => glyphs.get(n)!.advance, joinValues(p), opts)
  const last = placed.at(-1)
  return { placed, glyphs, width: last ? last.x + glyphs.get(last.name)!.advance : 0 }
}

/** Vertical metrics from the ink: descender just below the deepest glyph (Q tail, comma), ascender up to the tallest skyline glyph, span ≥ 1.2 em. */
export const inkMetrics = (gs: Glyph[]) => {
  const descender = -Math.ceil(Math.max(...gs.map((g) => -g.yMin)) * 1.6)
  return { ascender: Math.max(Math.ceil(Math.max(...gs.map((g) => g.yMax))), 1200 + descender), descender }
}

const grid = () => {
  const vals = CUBIERTA_AXES.map((a) => [a.min, a.default, a.max])
  return vals[0].flatMap((w) => vals[1].flatMap((h) => vals[2].map((r): Location => ({ wdth: w, HGHT: h, ROOF: r }))))
}

const DEFAULT_LOC: Location = Object.fromEntries(CUBIERTA_AXES.map((a) => [a.tag, a.default]))
const isDefault = (l: Location) => CUBIERTA_AXES.every((a) => l[a.tag] === a.default)

/** Named instances: Regular first, then one single-word style per axis end (STAT takes the first word). */
const INSTANCES: { name: string; location: Location }[] = [
  { name: 'Regular', location: DEFAULT_LOC },
  { name: 'Condensed', location: { ...DEFAULT_LOC, wdth: 50 } },
  { name: 'Extended', location: { ...DEFAULT_LOC, wdth: 200 } },
  { name: 'Low', location: { ...DEFAULT_LOC, HGHT: 480 } },
  { name: 'Tall', location: { ...DEFAULT_LOC, HGHT: 1000 } },
  { name: 'Flat', location: { ...DEFAULT_LOC, ROOF: 0 } },
  { name: 'Steep', location: { ...DEFAULT_LOC, ROOF: 100 } },
]

/** Production IR: a single Regular master, or the full wdth × HGHT × ROOF grid (27 masters) for the variable font. */
export const cubiertaIR = (opts: { variable: boolean; base?: CubiertaParams; family?: string } = { variable: false }): FontIR => {
  const base = opts.base ?? CUBIERTA_DEFAULTS
  const locs = opts.variable ? grid() : [DEFAULT_LOC]
  const masters = locs.map((loc): IRMaster => {
    const glyphs = cubiertaGlyphs(atLocation(loc, base))
    return {
      name: isDefault(loc) ? 'Regular' : `W${loc.wdth} H${loc.HGHT} R${loc.ROOF}`,
      style: isDefault(loc) ? 'Regular' : `W${loc.wdth} H${loc.HGHT} R${loc.ROOF}`,
      weightClass: 400,
      location: loc,
      glyphs: Object.fromEntries(glyphs.map((g) => [g.name, glyphToIR(g)])),
    }
  })
  const def = cubiertaGlyphs(base)
  const { ascender, descender } = inkMetrics(def)
  return {
    family: opts.family ?? 'Cubierta',
    version: '1.000',
    designer: 'Font Lab',
    vendor: 'NONE',
    license: 'All rights reserved',
    description: 'Cubierta: monoline elastic display type. Roofs, a shared floor line and a calt skyline.',
    upm: 1000,
    slant: 0,
    metrics: { ascender, descender, xHeight: base.height, capHeight: base.height, stem: base.stroke },
    glyphOrder: def.map((g) => g.name),
    cmap: Object.fromEntries(def.filter((g) => g.unicode !== null).map((g) => [String(g.unicode), g.name])),
    masters,
    features: cubiertaFea(joinValues(base)),
    ...(opts.variable ? { axes: CUBIERTA_AXES, instances: INSTANCES } : {}),
  }
}

// ---- bridge for the project library ----

const side = (k: SB): Side => (typeof k === 'number' ? 'none' : k === 'punct' ? 'open' : k)

/** Engine glyph defs: draw from the global Ctx (weight → stroke, width, cap height). Nodes carry explicit widths, so the sans pen never applies. */
export const ELASTIC_GLYPHS: GlyphDef[] = CUBIERTA_DEFS.map((d) => ({
  name: d.name,
  unicode: d.unicode,
  category: d.category,
  draw: (c: Ctx): Drawn => {
    const p = fromCtx(c)
    const o = d.draw(p)
    if (isSpacer(o)) return { strokes: [], left: 'none', right: 'none', advance: o.space }
    return { strokes: o.strokes, contours: o.contours, left: side(o.left), right: side(o.right), lsb: bearing(p, o.left), rsb: bearing(p, o.right), anchorX: o.f.xm }
  },
}))

/** calt + ss01 for a project using the elastic library (paste into features.extra). */
export const elasticFeatures = (c: Ctx, has?: Has) => cubiertaFea(joinValues(fromCtx(c)), has)

registerLibrary('elastic', {
  glyphs: () => ELASTIC_GLYPHS,
  ignores: ['ascender', 'descender', 'contrast', 'stress', 'squareness', 'aperture', 'overshoot', 'joinThin', 'roundComp', 'terminal', 'terminalCut', 'serif', 'serifLength', 'serifWeight', 'construction', 'cutWidth', 'stencil', 'fracture', ...ORGANIC_ONLY, ...ROMAN_ONLY],
  line: inkMetrics,
  features: elasticFeatures,
  partial: true,
})
