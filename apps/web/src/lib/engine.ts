import '@lab/lettering/src/liquid/library'
import {
  GLYPHS, PARAM_SPECS, NUMERIC_PARAMS, resolve, buildGlyph, withNudges, kernFor, glyphDefs, paramsAt, contoursToSvgPath,
  sideBearing, expandStroke, bounds, skewX, glyphCodepoints,
  type Project, type Params, type Glyph, type GlyphDef, type GlyphEdit, type NumericParam, type Ctx, type Pt, type Stroke,
} from '@lab/engine'

/** `ink`: set on glyphs a worker built, whose contours are only rebuilt when read (see `hasInk`) */
export type RGlyph = Glyph & { d: string; ink?: boolean }

/** Whether a glyph has contours, without rebuilding a worker-built glyph's contours to find out. */
export const hasInk = (g: RGlyph | null | undefined) => !!g && (g.ink ?? g.contours.length > 0)

export const paramsKey = (p: Params) => PARAM_SPECS.map((s) => p[s.key]).join('|') + (p.species ? JSON.stringify(p.species) : '')

const defMaps = new Map<string, Map<string, GlyphDef>>()
/** Def by name in the project's library: deco/elastic reuse sans names with their own drawings and categories (charset only filters sans). */
export const glyphDef = (name: string, library: Project['library']): GlyphDef | undefined => {
  const k = `${library ?? 'sans'}:${GLYPHS.length}`
  let m = defMaps.get(k)
  if (!m) defMaps.set(k, (m = new Map((library && library !== 'sans' ? glyphDefs('latin-core', library) : GLYPHS).map((d) => [d.name, d]))))
  return m.get(name)
}

const ctxCache = new Map<string, Ctx>()
const ctxFor = (params: Params, pkey: string) => {
  let c = ctxCache.get(pkey)
  if (!c) {
    if (ctxCache.size > 400) ctxCache.clear()
    c = resolve(params)
    ctxCache.set(pkey, c)
  }
  return c
}

export const applyDeltas = (p: Params, d?: GlyphEdit['paramDeltas']): Params => {
  if (!d) return p
  const out = { ...p }
  for (const [k, v] of Object.entries(d)) out[k as NumericParam] = (out[k as NumericParam] as number) + (v ?? 0)
  return out
}

/** Edit that drives the outline of `def` (own edit, else the composite base's). */
export const outlineEdit = (p: Project, def: GlyphDef) => p.glyphEdits[def.name] ?? p.glyphEdits[def.base ?? '']

// Least recently used glyphs go first once their path data passes the budget: an organic font is about 7 M characters of `d`
// (45 MB with its contours), so the old 30 000-entry cap let every variant and weight ever drawn pile up to gigabytes.
/** Characters of path data the cache may hold; a font worker, whose results live on the main thread, keeps far less. */
export const glyphBudget = { chars: 16e6 }
const glyphCache = new Map<string, RGlyph | null>()
let glyphChars = 0
const weight = (g: RGlyph | null) => 64 + (g?.d.length ?? 0)
const cached = (key: string) => {
  const g = glyphCache.get(key)
  if (g !== undefined) glyphCache.delete(key), glyphCache.set(key, g)
  return g
}
const remember = (key: string, g: RGlyph | null) => {
  const old = glyphCache.get(key)
  if (old !== undefined) glyphChars -= weight(old), glyphCache.delete(key)
  glyphCache.set(key, g)
  glyphChars += weight(g)
  for (const [k, x] of glyphCache) {
    if (glyphChars <= glyphBudget.chars) break
    glyphCache.delete(k)
    glyphChars -= weight(x)
  }
}
const failed = new Set<string>()

const glyphKey = (p: Project, pkey: string, def: GlyphDef) => {
  const e = outlineEdit(p, def)
  const own = p.glyphEdits[def.name]
  return `${p.library ?? 'sans'}#${pkey}#${def.name}#${e ? JSON.stringify(e) : ''}#${own && own !== e ? JSON.stringify(own) : ''}`
}

export const buildOne = (p: Project, params: Params, pkey: string, name: string): RGlyph | null => {
  const def = glyphDef(name, p.library)
  if (!def) return null
  const key = glyphKey(p, pkey, def)
  const hit = cached(key)
  if (hit !== undefined) return hit
  const out = buildFresh(p, params, pkey, def)
  remember(key, out)
  return out
}

const buildFresh = (p: Project, params: Params, pkey: string, def: GlyphDef): RGlyph | null => {
  const { name } = def
  const e = outlineEdit(p, def)
  const own = p.glyphEdits[def.name]
  let out: RGlyph | null = null
  try {
    const ctx = e?.paramDeltas ? resolve(applyDeltas(params, e.paramDeltas)) : ctxFor(params, pkey)
    const g = buildGlyph(withNudges(def, e?.nudges), ctx, { lsbDelta: own?.lsb, rsbDelta: own?.rsb })
    out = { ...g, d: contoursToSvgPath(g.contours) }
  } catch (err) {
    if (!failed.has(name)) console.warn(`[font-lab] glyph ${name} failed to build`, err)
    failed.add(name)
  }
  return out
}

export type FontView = {
  id: string
  project: Project
  params: Params
  pkey: string
  glyph: (name: string) => RGlyph | null
  /** true when `glyph(name)` costs nothing: already built for these params */
  built: (name: string) => boolean
  /** char → glyph name for the project's charset */
  cmap: Map<string, string>
  names: string[]
  kern: (left: string, right: string) => number
  metrics: { asc: number; desc: number; xh: number; cap: number }
}

const cmapCache = new Map<string, { cmap: Map<string, string>; names: string[] }>()
const cmapFor = (charset: Project['charset'], library: Project['library'] = 'sans') => {
  const k = `${charset}:${library}:${GLYPHS.length}`
  let c = cmapCache.get(k)
  if (!c) {
    const ds = glyphDefs(charset, library)
    c = { cmap: new Map(ds.flatMap((d) => glyphCodepoints(d).map((u) => [String.fromCodePoint(u), d.name] as const))), names: ds.map((d) => d.name) }
    cmapCache.set(k, c)
  }
  return c
}

type KernTable = { map: Map<string, number>; kr: Map<string, string>; kl: Map<string, string> }
const kernCache = new Map<string, KernTable>()
let lastKern: { editsKey: string; table: KernTable } | null = null
/** While a slider is being dragged we reuse the last kerning table instead of recomputing auto-kerning on every frame. */
export const dragState = { active: false }

const kernEdits = (p: Project) => `${p.library ?? 'sans'}|${p.charset}|${p.kerning.auto}|${p.kerning.strength}|${JSON.stringify(p.glyphEdits)}`
const kernKey = (p: Project, pkey: string) => `${pkey}|${kernEdits(p)}`
const keepKern = (key: string, table: KernTable) => {
  if (kernCache.size > 60) kernCache.delete(kernCache.keys().next().value!)
  kernCache.set(key, table)
}

const kernTable = (p: Project, params: Params, pkey: string, view: FontView): KernTable => {
  const editsKey = kernEdits(p)
  const key = `${pkey}|${editsKey}`
  const hit = kernCache.get(key)
  if (hit) return hit
  if (dragState.active && lastKern?.editsKey === editsKey) return lastKern.table
  const ds = glyphDefs(p.charset, p.library)
  const kr = new Map(ds.filter((d) => d.kr).map((d) => [d.name, d.kr!]))
  const kl = new Map(ds.filter((d) => d.kl).map((d) => [d.name, d.kl!]))
  let map = new Map<string, number>()
  // without auto kerning (and manual pairs applied by the view) the table is empty: never build the whole font for it
  if (p.kerning.auto) try {
    const glyphs = view.names.map((n) => view.glyph(n)).filter((g): g is RGlyph => !!g)
    const pairs = kernFor({ ...p, kerning: { ...p.kerning, manual: {} } }, glyphs, params)
    map = new Map(pairs.map((k) => [`${k.left} ${k.right}`, k.value]))
  } catch (err) {
    console.warn('[font-lab] auto kerning failed', err)
  }
  const table = { map, kr, kl }
  keepKern(key, table)
  lastKern = { editsKey, table }
  return table
}

/** Auto value with OpenType-like precedence (glyph pair > mixed > class pair). */
export const autoKernValue = (t: KernTable, l: string, r: string) => {
  const kl = t.kl.get(r), kr = t.kr.get(l)
  const m = t.map
  return m.get(`${l} ${r}`) ?? (kr ? m.get(`@KR_${kr} ${r}`) : undefined) ?? (kl ? m.get(`${l} @KL_${kl}`) : undefined) ?? (kr && kl ? m.get(`@KR_${kr} @KL_${kl}`) : undefined) ?? 0
}

export const makeFont = (id: string, p: Project, params: Params): FontView => {
  const pkey = paramsKey(params)
  const { cmap, names } = cmapFor(p.charset, p.library)
  let table: KernTable | null = null
  const memo = new Map<string, RGlyph | null>()
  const kmemo = new Map<string, number>()
  const view: FontView = {
    id,
    project: p,
    params,
    pkey,
    cmap,
    names,
    glyph: (n) => {
      let g = memo.get(n)
      if (g === undefined) memo.set(n, (g = buildOne(p, params, pkey, n)))
      return g
    },
    built: (n) => {
      const def = glyphDef(n, p.library)
      return memo.has(n) || !def || glyphCache.has(glyphKey(p, pkey, def))
    },
    kern: (l, r) => {
      const k = `${l} ${r}`
      let v = kmemo.get(k)
      if (v === undefined) {
        table ??= kernTable(p, params, pkey, view)
        const kr = table.kr.get(l), kl = table.kl.get(r)
        // like kernFor: a manual class pair shifts its class value, a manual glyph pair adds on top of that
        const classDelta = kr && kl ? p.kerning.manual[`@KR_${kr} @KL_${kl}`] ?? 0 : 0
        kmemo.set(k, (v = autoKernValue(table, l, r) + classDelta + (p.kerning.manual[k] ?? 0)))
      }
      return v
    },
    metrics: { asc: params.ascender, desc: params.descender, xh: params.xHeight, cap: params.capHeight },
  }
  return view
}

export const fontAt = (id: string, p: Project, location: Record<string, number>) => makeFont(id, p, paramsAt(p, location))

// ---------- off-thread warming ----------

/** What a view of `text` reads from the caches, under the caches' own keys: built in a worker, adopted here. Outlines travel as
 * path data; contours, which no text view reads, are rebuilt on first access. */
export type Warm = { glyphs: [string, Omit<RGlyph, 'contours'> | null][]; kern: [string, [string, number][], [string, string][], [string, string][]] | null }

/** Identity of everything a warm job builds. */
export const warmKey = (font: FontView, text: string) => `${kernKey(font.project, font.pkey)}#${text}`

/** Worker side: builds the text's glyphs and, with auto kerning, the font's kerning table. */
export const warmData = (p: Project, params: Params, text: string): Warm => {
  const f = makeFont('warm', p, params)
  const glyphs = glyphNamesIn(f, text).flatMap((n): Warm['glyphs'] => {
    const def = glyphDef(n, p.library)
    const g = f.glyph(n)
    if (!def) return []
    if (!g) return [[glyphKey(p, f.pkey, def), null]]
    const { contours, ...rest } = g
    return [[glyphKey(p, f.pkey, def), { ...rest, ink: contours.length > 0 }]]
  })
  const t = p.kerning.auto ? kernTable(p, params, f.pkey, f) : null
  return { glyphs, kern: t && [kernKey(p, f.pkey), [...t.map], [...t.kr], [...t.kl]] }
}

/** Main side: the worker's glyphs and table join the caches, so the view then renders synchronously from them. */
export const adoptWarm = (p: Project, params: Params, w: Warm) => {
  const pkey = paramsKey(params)
  for (const [key, g] of w.glyphs) {
    if (glyphCache.has(key)) continue
    const def = g && glyphDef(g.name, p.library)
    if (!g || !def) {
      remember(key, null)
      continue
    }
    let contours: RGlyph['contours'] | undefined
    remember(key, Object.defineProperty({ ...g }, 'contours', { enumerable: true, get: () => (contours ??= buildFresh(p, params, pkey, def)?.contours ?? []) }) as RGlyph)
  }
  if (w.kern && !kernCache.has(w.kern[0])) keepKern(w.kern[0], { map: new Map(w.kern[1]), kr: new Map(w.kern[2]), kl: new Map(w.kern[3]) })
}

/** True when rendering `text` with this view only reads the caches. */
export const isWarm = (font: FontView, text: string) => {
  const { project: p, pkey } = font
  if (p.kerning.auto && !kernCache.has(kernKey(p, pkey))) return false
  return glyphNamesIn(font, text).every((n) => {
    const def = glyphDef(n, p.library)
    return !def || glyphCache.has(glyphKey(p, pkey, def))
  })
}

// ---------- text layout ----------

export type Placed = { name: string; char: string; x: number; adv: number; missing: boolean; index: number }
export type Missing = 'box' | 'hide'
const MISSING_ADV = 520

/** Split into glyph tokens: characters, plus `/glyphname` escapes (RoboFont/Fontra convention). */
export const tokenize = (text: string): string[] => {
  const out: string[] = []
  const re = /\/([A-Za-z0-9._-]+)\s?|[\s\S]/gu
  for (const m of text.matchAll(re)) out.push(m[1] ? `/${m[1]}` : m[0])
  return out
}

const nameOf = (font: FontView, tok: string) => (tok.startsWith('/') && tok.length > 1 ? (glyphDef(tok.slice(1), font.project.library) ? tok.slice(1) : null) : font.cmap.get(tok) ?? null)

export const layoutLine = (font: FontView, text: string, opts: { tracking?: number; kerning?: boolean; missing?: Missing } = {}) => {
  const { tracking = 0, kerning = true, missing = 'box' } = opts
  const items: Placed[] = []
  let x = 0
  let prev: string | null = null
  tokenize(text).forEach((tok, index) => {
    if (tok === '\n') return
    const name = nameOf(font, tok)
    const g = name ? font.glyph(name) : null
    if (!g) {
      prev = null
      if (tok === ' ') {
        items.push({ name: 'space', char: tok, x, adv: 250, missing: false, index })
        x += 250 + tracking
        return
      }
      if (missing === 'hide') return
      items.push({ name: '', char: tok, x, adv: MISSING_ADV, missing: true, index })
      x += MISSING_ADV + tracking
      return
    }
    if (kerning && prev) x += font.kern(prev, g.name)
    items.push({ name: g.name, char: tok, x, adv: g.advance, missing: false, index })
    x += g.advance + tracking
    prev = g.name
  })
  return { items, width: Math.max(0, x - tracking) }
}

/** Greedy line breaking in font units (words measured once; no kerning across spaces). */
export const layoutParagraph = (font: FontView, text: string, maxUnits: number, opts: { tracking?: number; kerning?: boolean; missing?: Missing } = {}) => {
  const lines: ReturnType<typeof layoutLine>[] = []
  const space = (font.glyph('space')?.advance ?? 250) + (opts.tracking ?? 0)
  for (const para of text.split('\n')) {
    const words = para.split(' ')
    const widths = words.map((w) => layoutLine(font, w, opts).width + (opts.tracking ?? 0))
    let start = 0
    let acc = 0
    words.forEach((_, i) => {
      const add = (i > start ? space : 0) + widths[i]
      if (i > start && acc + add > maxUnits) {
        lines.push(layoutLine(font, words.slice(start, i).join(' '), opts))
        start = i
        acc = widths[i]
      } else acc += add
    })
    lines.push(layoutLine(font, words.slice(start).join(' '), opts))
  }
  return lines
}

export const glyphNamesIn = (font: FontView, text: string) => {
  const s = new Set<string>()
  for (const tok of tokenize(text)) {
    const n = nameOf(font, tok)
    if (n) s.add(n)
  }
  return [...s]
}

export const drawnChars = (font: FontView) => [...font.cmap.entries()].filter(([, n]) => hasInk(font.glyph(n))).map(([c]) => c)

// ---------- skeleton overlay (Glyph mode) ----------

export type SkeletonView = { strokes: { nodes: Pt[]; corner: boolean[]; closed: boolean; path: string }[]; dx: number; slant: number }

/** Mirrors buildGlyph's x-shift and slant so skeleton nodes can be drawn over the final outline. */
export const skeletonOf = (p: Project, params: Params, name: string): SkeletonView | null => {
  const def = glyphDef(name, p.library)
  if (!def) return null
  try {
    const e = outlineEdit(p, def)
    const own = p.glyphEdits[def.name]
    const c = resolve(applyDeltas(params, e?.paramDeltas))
    const d = withNudges(def, e?.nudges).draw(c)
    const raw = [...d.strokes.flatMap((s) => expandStroke(s, c.pen)), ...(d.contours ?? [])]
    const b = bounds(raw)
    if (!b) return { strokes: [], dx: 0, slant: params.slant }
    const lsb = (d.lsb ?? sideBearing(c, d.left, def.category)) + (own?.lsb ?? 0)
    // centred glyphs keep their cell; sidebearing deltas only shift the ink (same as the engine build)
    const dx = d.advance !== undefined && d.center ? (d.advance - (b.xMax - b.xMin)) / 2 - b.xMin + ((own?.lsb ?? 0) - (own?.rsb ?? 0)) / 2 : lsb - b.xMin
    const sk = skewX(params.slant)
    const T = (q: Pt) => sk({ x: q.x + dx, y: q.y })
    return {
      dx,
      slant: params.slant,
      strokes: d.strokes.map((s: Stroke) => {
        const nodes = s.nodes.map((n) => T(n.p))
        const segs = s.segs.map((g, i) => {
          const b2 = nodes[(i + 1) % nodes.length]
          if (g.kind === 'L') return `L${b2.x} ${b2.y}`
          const c1 = T(g.c1), c2 = T(g.c2)
          return `C${c1.x} ${c1.y} ${c2.x} ${c2.y} ${b2.x} ${b2.y}`
        })
        return { nodes, corner: s.nodes.map((n) => !!n.corner), closed: !!s.closed, path: `M${nodes[0].x} ${nodes[0].y}${segs.join('')}${s.closed ? 'Z' : ''}` }
      }),
    }
  } catch {
    return null
  }
}

export { NUMERIC_PARAMS, PARAM_SPECS }
