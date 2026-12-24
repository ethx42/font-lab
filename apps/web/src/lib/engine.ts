import '@lab/lettering/src/libraries'
import {
  GLYPHS, PARAM_SPECS, NUMERIC_PARAMS, resolve, buildGlyph, projectDef, allDefs, isIn, kernFor, paramsAt, contoursToSvgPath,
  sideBearing, contoursOf, bounds, skewX, glyphCodepoints, bare, defaultMaster, fullSkin, isSkin, isStatic,
  type Project, type Params, type Glyph, type GlyphDef, type GlyphEdit, type NumericParam, type Ctx, type Pt, type Stroke, type Box, type Drawn,
} from '@lab/engine'

/** `ink`: set on glyphs a worker built, whose contours are only rebuilt when read (see `hasInk`) */
export type RGlyph = Glyph & { d: string; ink?: boolean }

/** Whether a glyph has contours, without rebuilding a worker-built glyph's contours to find out. */
export const hasInk = (g: RGlyph | null | undefined) => !!g && (g.ink ?? g.contours.length > 0)

const MIX = '~mix'
const mixKey = (p: Params) => (p.mix ? MIX + Object.entries(p.mix).sort(([a], [b]) => (a < b ? -1 : 1)).map(([id, w]) => `${id}:${w}`).join() : '')
/** Params as text, the masters' mix last: only outlines drawn per master depend on it. */
export const paramsKey = (p: Params) => PARAM_SPECS.map((s) => p[s.key]).join('|') + (p.species ? JSON.stringify(p.species) : '') + mixKey(p)
const knobsKey = (pkey: string) => { const i = pkey.lastIndexOf(MIX); return i < 0 ? pkey : pkey.slice(0, i) }

/** 53-bit content hash (cyrb53): the same text gives the same key here and in a worker. */
const digest = (s: string) => {
  let a = 0xdeadbeef, b = 0x41c6ce57
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i)
    a = Math.imul(a ^ c, 2654435761)
    b = Math.imul(b ^ c, 1597334677)
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909)
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909)
  return `${s.length.toString(36)}.${(4294967296 * (2097151 & b) + (a >>> 0)).toString(36)}`
}
/** One value per object, computed the first time it is asked for: edits and projects are never mutated. */
const once = <K extends object, V>(f: (k: K) => V) => {
  const seen = new WeakMap<K, V>()
  return (k: K): V => {
    let v = seen.get(k)
    if (v === undefined) seen.set(k, (v = f(k)))
    return v
  }
}

/** The project without its skin, one object per project: what the editor draws on, and what kerns. The same project when it wears none. */
export const bareOf = once(bare)
/** Which skin, and what its decisions lean on: one that keeps its structure takes them on the default weight. */
const skinKey = once((p: Project) => (p.skin ? JSON.stringify([fullSkin(p.skin), isStatic(p) ? 0 : paramsKey(defaultMaster(p).params)]) : ''))
const dresses = (p: Project, def: GlyphDef) => !!p.skin && def.category !== 'space' && def.name !== '.notdef'

/** What an edit changes in the drawing, as a short key (its note does not count). */
export const editKey = once(({ note: _, ...e }: GlyphEdit) => { const s = JSON.stringify(e); return s === '{}' ? '' : s.length > 80 ? digest(s) : s })
const editsKey = once((ge: Project['glyphEdits']) => digest(Object.entries(ge).map(([n, e]) => `${n}=${editKey(e)}`).join('|')))
/** Which glyphs the font has: the designer's own and, on an empty canvas, the ones kept. */
const setKey = once((o: NonNullable<Project['extra']> | NonNullable<Project['blank']>) => JSON.stringify(o))

export type GlyphSet = { defs: Map<string, GlyphDef>; names: string[]; cmap: Map<string, string>; has: Set<string> }
const libSets = new Map<string, GlyphDef[]>()
const defsFor = (p: Project) => {
  const k = `${p.charset}:${p.library ?? 'sans'}:${GLYPHS.length}:${p.extra ? setKey(p.extra) : ''}`
  let d = libSets.get(k)
  if (!d) {
    if (libSets.size > 40) libSets.clear()
    libSets.set(k, (d = allDefs(p)))
  }
  return d
}
const byName = once((ds: GlyphDef[]) => new Map(ds.map((d) => [d.name, d])))
const namesOf = once((ds: GlyphDef[]) => ds.map((d) => d.name))
const fullMap = once((ds: GlyphDef[]) => new Map(ds.flatMap((d) => glyphCodepoints(d).map((u) => [String.fromCodePoint(u), d.name] as const))))
const presentOf = once((p: Project): Pick<GlyphSet, 'cmap' | 'has'> => {
  const ds = defsFor(p)
  if (!p.blank && !p.extra?.length) return { has: new Set(namesOf(ds)), cmap: fullMap(ds) }
  const has = new Set(ds.filter((d) => isIn(p, d)).map((d) => d.name))
  return { has, cmap: new Map([...fullMap(ds)].filter(([, n]) => has.has(n))) }
})
const everyGlyph = once((ds: GlyphDef[]) => ({ has: new Set(namesOf(ds)), cmap: fullMap(ds) }))
/** The glyphs of a project: every def it may hold, and which ones its font has (`has`, `cmap`). */
export const glyphSet = (p: Project): GlyphSet => {
  const ds = defsFor(p), here = p.blank || p.extra?.length ? presentOf(p) : everyGlyph(ds)
  return { defs: byName(ds), names: namesOf(ds), ...here }
}
/** Def by name in the project: its library's (deco/elastic reuse sans names with their own drawings) or the designer's own. */
export const glyphDef = (name: string, p: Project): GlyphDef | undefined => byName(defsFor(p)).get(name)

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

const DOTLESS: Record<string, string> = { dotlessi: 'i', dotlessj: 'j' }
/** The glyphs whose edits reach the drawing of `def`: itself, its base, and the i or j either takes its body from. */
const sources = (def: GlyphDef) => [def.name, DOTLESS[def.name], def.base, DOTLESS[def.base ?? '']]
const glyphKey = (p: Project, pkey: string, def: GlyphDef) => {
  const es = sources(def).map((n) => (n ? p.glyphEdits[n] : undefined)), own = p.extra?.find((o) => o.name === def.name)
  // only an outline reads the masters' mix: the rest of the font keeps its keys when the first one is drawn
  const params = es.some((e) => e?.drawing?.kind === 'outline') ? pkey : knobsKey(pkey)
  return `${p.library ?? 'sans'}#${params}#${def.name}${own ? `:${own.unicode}:${own.category}` : ''}#${es.map((e) => (e ? editKey(e) : '')).join('#')}${dresses(p, def) ? `#${skinKey(p)}` : ''}`
}

export const buildOne = (p: Project, params: Params, pkey: string, name: string): RGlyph | null => {
  const def = glyphDef(name, p)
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
    const g = buildGlyph(projectDef(p, def, params.mix), ctx, { lsbDelta: own?.lsb, rsbDelta: own?.rsb })
    out = { ...g, d: contoursToSvgPath(g.contours) }
  } catch (err) {
    if (!failed.has(name)) console.warn(`[font-lab] glyph ${name} failed to build`, err)
    failed.add(name)
  }
  return out
}

/** The project with only what these letters are built from: what travels to a worker. */
export const only = (p: Project, names: string[]): Project => {
  const from = new Set(names.flatMap((n) => { const def = glyphDef(n, p); return def ? sources(def) : [] }))
  return { ...p, kerning: { auto: false, strength: 1, manual: {} }, glyphEdits: Object.fromEntries(Object.entries(p.glyphEdits).filter(([n]) => from.has(n))) }
}

/** The project with `name` as the knobs draw it: no drawing or retouch of its own, nor of the letters it takes from, nor a skin. */
export const knobsProject = (dressed: Project, name: string): Project => {
  const p = bareOf(dressed), def = glyphDef(name, p), touched = def ? sources(def).filter((n): n is string => !!n && !!(p.glyphEdits[n]?.drawing || p.glyphEdits[n]?.retouch)) : []
  if (!touched.length) return p.blank ? { ...p, blank: undefined } : p
  const plain = touched.map((n) => { const { drawing: _, retouch: __, ...e } = p.glyphEdits[n]; return [n, e] as const })
  return { ...p, blank: undefined, glyphEdits: { ...p.glyphEdits, ...Object.fromEntries(plain) } }
}

export type FontView = {
  id: string
  project: Project
  params: Params
  pkey: string
  /** null also when the font does not have it (an empty canvas). Under a skin it may be a stand-in for a moment: see `dresser` */
  glyph: (name: string) => RGlyph | null
  /** whether `glyph(name)` is the letter as it goes out; asks for it when it is not */
  ready: (name: string) => boolean
  /** the letter as it goes out if it is already built, asking nobody */
  dressed: (name: string) => RGlyph | null
  /** the glyph as the knobs draw it, in the font or not: the guide to draw over */
  guide: (name: string) => RGlyph | null
  has: (name: string) => boolean
  /** true when `glyph(name)` costs nothing: already built for these params */
  built: (name: string) => boolean
  /** char → glyph name, for the glyphs the font has */
  cmap: Map<string, string>
  /** every glyph the project may hold, in the font or not */
  names: string[]
  kern: (left: string, right: string) => number
  metrics: { asc: number; desc: number; xh: number; cap: number }
}

type KernTable = { map: Map<string, number>; kr: Map<string, string>; kl: Map<string, string> }
const kernCache = new Map<string, KernTable>()
/** The last table each kind of font drew with. */
const lastKern = new Map<string, KernTable>()
/** While a gesture lasts, text keeps the last kerning table: auto kerning takes the whole font, and no frame waits for it. */
export const dragState = { active: false }

const kernFamily = (p: Project) => `${p.id}|${p.library ?? 'sans'}|${p.charset}|${p.kerning.auto}|${p.kerning.strength}`
const kernEdits = once((p: Project) => `${kernFamily(p)}|${p.extra ? setKey(p.extra) : ''}|${p.blank ? setKey(p.blank) : ''}|${editsKey(p.glyphEdits)}`)
const kernKey = (p: Project, pkey: string) => `${pkey}|${kernEdits(p)}`
/** Identity of everything the project's font is compiled from, at no cost once asked: safe in a store selector. */
export const shapeKey = once(({ rev: _rev, updatedAt: _at, brief: _brief, accepted: _accepted, glyphEdits, masters, ...rest }: Project) => digest(JSON.stringify([masters, rest, editsKey(glyphEdits)])))
/** Identity of how the letters look: a new name, licence or named weight does not change it. */
export const lettersKey = once(({ meta: _meta, features: _features, instances: _instances, ...p }: Project) => shapeKey(p as Project))
const keepKern = (key: string, table: KernTable) => {
  if (kernCache.size > 60) kernCache.delete(kernCache.keys().next().value!)
  kernCache.set(key, table)
}

const kernTable = (p: Project, params: Params, pkey: string, view: FontView): KernTable => {
  const key = kernKey(p, pkey), family = `${view.id}|${kernFamily(p)}`
  const hit = kernCache.get(key) ?? (dragState.active ? lastKern.get(family) : undefined)
  if (hit) return lastKern.set(family, hit), hit
  const ds = [...glyphSet(p).defs.values()].filter((d) => view.has(d.name))
  const kr = new Map(ds.filter((d) => d.kr).map((d) => [d.name, d.kr!]))
  const kl = new Map(ds.filter((d) => d.kl).map((d) => [d.name, d.kl!]))
  let map = new Map<string, number>()
  // without auto kerning (and manual pairs applied by the view) the table is empty: never build the whole font for it
  if (p.kerning.auto) try {
    const glyphs = ds.map((d) => view.glyph(d.name)).filter((g): g is RGlyph => !!g)
    const pairs = kernFor({ ...p, kerning: { ...p.kerning, manual: {} } }, glyphs, params)
    map = new Map(pairs.map((k) => [`${k.left} ${k.right}`, k.value]))
  } catch (err) {
    console.warn('[font-lab] auto kerning failed', err)
  }
  const table = { map, kr, kl }
  keepKern(key, table)
  if (lastKern.size > 40) lastKern.clear()
  lastKern.set(family, table)
  return table
}

/** Auto value with OpenType-like precedence (glyph pair > mixed > class pair). */
export const autoKernValue = (t: KernTable, l: string, r: string) => {
  const kl = t.kl.get(r), kr = t.kr.get(l)
  const m = t.map
  return m.get(`${l} ${r}`) ?? (kr ? m.get(`@KR_${kr} ${r}`) : undefined) ?? (kl ? m.get(`${l} @KL_${kl}`) : undefined) ?? (kr && kl ? m.get(`@KR_${kr} @KL_${kl}`) : undefined) ?? 0
}

/** Dressing a letter takes up to a frame: on the main thread someone else does it (lib/dress). `ask` queues it and returns what it
 * looked like last, if it ever did; the bare letter stands in otherwise. `done`: that is all there will be. `saw`: a
 * dressed letter was shown. Workers and tests, which set none, dress in place. */
export const dresser: { ask?: (font: FontView, name: string, key: string) => { g?: RGlyph; done: boolean }; saw?: (font: FontView, name: string, g: RGlyph) => void } = {}
/** A glyph already built under this key. */
export const keptGlyph = (key: string) => glyphCache.get(key)

export const makeFont = (id: string, given: Project, params: Params): FontView => {
  const p = given.skin && !isSkin(given.skin.id) ? bareOf(given) : given, body = bareOf(p)
  const pkey = paramsKey(params)
  /** The key of a letter that has to be dressed elsewhere and is not here yet. */
  const lacks = (n: string) => {
    const def = p.skin && dresser.ask && has.has(n) ? glyphDef(n, p) : undefined, key = def && dresses(p, def) ? glyphKey(p, pkey, def) : ''
    return key && !glyphCache.has(key) ? key : ''
  }
  const { cmap, names, has } = glyphSet(p)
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
      if (g !== undefined) return g
      const key = lacks(n)
      if (key) return dresser.ask!(view, n, key).g ?? buildOne(body, params, pkey, n)
      memo.set(n, (g = has.has(n) ? buildOne(p, params, pkey, n) : null))
      if (p.skin && g) dresser.saw?.(view, n, g)
      return g
    },
    ready: (n) => {
      const key = memo.has(n) ? '' : lacks(n)
      return !key || dresser.ask!(view, n, key).done
    },
    dressed: (n) => { const def = glyphDef(n, p); return (def && glyphCache.get(glyphKey(p, pkey, def))) ?? null },
    guide: (n) => buildOne(knobsProject(p, n), params, pkey, n),
    has: (n) => has.has(n),
    built: (n) => {
      const def = glyphDef(n, p)
      return memo.has(n) || !has.has(n) || !def || glyphCache.has(glyphKey(p, pkey, def)) || (!!p.skin && !!dresser.ask && glyphCache.has(glyphKey(body, pkey, def)))
    },
    kern: (l, r) => {
      const k = `${l} ${r}`
      let v = kmemo.get(k)
      if (v === undefined) {
        // ornaments do not kern: one table serves the letters under any skin
        table ??= kernTable(body, params, pkey, body === p ? view : makeFont(id, body, params))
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
export const warmKey = ({ project: p, pkey }: FontView, text: string) => `${kernKey(bareOf(p), pkey)}#${skinKey(p)}#${text}`

/** Worker side: builds the text's glyphs and, with auto kerning, the font's kerning table. */
export const warmData = (p: Project, params: Params, text: string): Warm => {
  const f = makeFont('warm', p, params)
  const glyphs = glyphNamesIn(f, text).flatMap((n): Warm['glyphs'] => {
    const def = glyphDef(n, p)
    const g = f.glyph(n)
    if (!def) return []
    if (!g) return [[glyphKey(p, f.pkey, def), null]]
    const { contours, ...rest } = g
    return [[glyphKey(p, f.pkey, def), { ...rest, ink: contours.length > 0 }]]
  })
  const body = bareOf(p), t = p.kerning.auto ? kernTable(body, params, f.pkey, body === p ? f : makeFont('warm', body, params)) : null
  return { glyphs, kern: t && [kernKey(body, f.pkey), [...t.map], [...t.kr], [...t.kl]] }
}

/** Main side: the worker's glyphs and table join the caches, so the view then renders synchronously from them. */
export const adoptWarm = (p: Project, params: Params, w: Warm) => {
  const pkey = paramsKey(params)
  for (const [key, g] of w.glyphs) {
    if (glyphCache.has(key)) continue
    const def = g && glyphDef(g.name, p)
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
  if (p.kerning.auto && !kernCache.has(kernKey(bareOf(p), pkey)) && !(dragState.active && lastKern.has(`${font.id}|${kernFamily(p)}`))) return false
  return glyphNamesIn(font, text).every((n) => {
    const def = glyphDef(n, p)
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

const nameOf = (font: FontView, tok: string) => (tok.startsWith('/') && tok.length > 1 ? (font.has(tok.slice(1)) ? tok.slice(1) : null) : font.cmap.get(tok) ?? null)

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

// ---------- what the Glyph mode draws over the outline ----------

/** The glyph before it is shifted to its margin and slanted: what it draws, its ink box and that shift. */
export type Stage = { d: Drawn; c: Ctx; box: Box; dx: number; left: number; right: number }
/** Mirrors buildGlyph's x-shift, so what the editor shows can be taken back to where it is stored. `left` and `right` are the margins. */
export const stageOf = (dressed: Project, params: Params, name: string): Stage | null => {
  const p = bareOf(dressed), def = glyphDef(name, p)
  if (!def) return null
  const e = outlineEdit(p, def), own = p.glyphEdits[def.name], c = resolve(applyDeltas(params, e?.paramDeltas))
  const d = projectDef(p, def, params.mix).draw(c), box = bounds(contoursOf(d, c))
  if (!box) return null
  const lsb = (d.lsb ?? sideBearing(c, d.left, def.category)) + (own?.lsb ?? 0), w = box.xMax - box.xMin
  // centred glyphs keep their cell; sidebearing deltas only shift the ink (same as the engine build)
  const dx = d.advance !== undefined && d.center ? (d.advance - w) / 2 - box.xMin + ((own?.lsb ?? 0) - (own?.rsb ?? 0)) / 2 : lsb - box.xMin
  return { d, c, box, dx, left: box.xMin + dx, right: d.advance !== undefined ? d.advance - box.xMax - dx : (d.rsb ?? sideBearing(c, d.right, def.category)) + (own?.rsb ?? 0) }
}

export type SkeletonView = { nodes: Pt[]; corner: boolean[]; path: string }[]
/** The library's skeleton as it lies under the outline. */
export const skeletonOf = (p: Project, params: Params, name: string): SkeletonView => {
  try {
    const st = stageOf(p, params, name)
    if (!st) return []
    const lean = skewX(st.c.p.slant), T = (q: Pt) => lean({ x: q.x + st.dx, y: q.y })
    return st.d.strokes.map((s: Stroke) => {
      const nodes = s.nodes.map((n) => T(n.p))
      const segs = s.segs.map((g, i) => {
        const b = nodes[(i + 1) % nodes.length]
        if (g.kind === 'L') return `L${b.x} ${b.y}`
        const c1 = T(g.c1), c2 = T(g.c2)
        return `C${c1.x} ${c1.y} ${c2.x} ${c2.y} ${b.x} ${b.y}`
      })
      return { nodes, corner: s.nodes.map((n) => !!n.corner), path: `M${nodes[0].x} ${nodes[0].y}${segs.join('')}${s.closed ? 'Z' : ''}` }
    })
  } catch {
    return []
  }
}

export { NUMERIC_PARAMS, PARAM_SPECS }
