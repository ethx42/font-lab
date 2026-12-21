import type { Glyph } from '../build'
import { glyphCodepoints, type GlyphDef } from '../glyphs/types'
import type { KernPair } from '../kerning'
import { type Grid, gridFor, rasterize, rasterizeInto } from './raster'

/** A built master as the simulated reader sees it: outlines, character map, kerning and its vertical bands. */
export type PerceptFont = {
  glyphs: Glyph[]
  byName: Map<string, Glyph>
  /** character (code point or alias) → glyph */
  byChar: Map<string, Glyph>
  /** glyph name → its base glyph (composites, from the glyph defs) */
  baseOf: Map<string, string>
  kern: (left: string, right: string) => number
  /** ink-derived bands [bottom, top] in units: lowercase body and capital body */
  xBand: [number, number]
  capBand: [number, number]
  /** vertical ink extent of the letters and figures (frame for silhouettes) */
  inkY: [number, number]
}

/** Feature-file precedence: glyph–glyph, glyph–class, class–glyph, class–class (as the specimen renderer resolves it). */
export const kernPairLookup = (pairs: KernPair[], defs: GlyphDef[] = []) => {
  const map = new Map(pairs.map((k) => [`${k.left} ${k.right}`, k.value]))
  const byName = new Map(defs.map((d) => [d.name, d]))
  return (l: string, r: string) => {
    const kl = byName.get(l)?.kr, kr = byName.get(r)?.kl
    const L = kl ? [l, `@KR_${kl}`] : [l]
    const R = kr ? [r, `@KL_${kr}`] : [r]
    for (const a of L) for (const b of R) {
      const v = map.get(`${a} ${b}`)
      if (v !== undefined) return v
    }
    return 0
  }
}

const inked = (g?: Glyph): g is Glyph => !!g && g.contours.length > 0 && Number.isFinite(g.xMin) && Number.isFinite(g.yMax)

/**
 * Most common top among a group of letters (flat-topped letters share it) when at least a quarter of them
 * agree within ±15 units; null when they don't (grown or irregular families).
 */
export const modalTop = (gs: Glyph[]): number | null => {
  const tops = gs.filter(inked).map((g) => g.yMax)
  const bins = new Map<number, number>()
  for (const t of tops) bins.set(Math.round(t / 10), (bins.get(Math.round(t / 10)) ?? 0) + 1)
  let best = 0, at = 0
  for (const b of [...bins.keys()].sort((a, c) => a - c)) {
    const n = (bins.get(b - 1) ?? 0) + (bins.get(b) ?? 0) + (bins.get(b + 1) ?? 0)
    if (n > best) (best = n), (at = b)
  }
  return best < Math.max(3, tops.length / 4) ? null : Math.round(median(tops.filter((t) => Math.abs(t / 10 - at) <= 1.5)))
}

const near = (a: number | null, b: number, tol: number): a is number => a !== null && Math.abs(a - b) <= tol * b

/** `xHeight` / `capHeight`: the declared bodies (master params), used when the ink does not agree on one. */
export const perceptFont = (glyphs: Glyph[], opts: { kern?: KernPair[]; defs?: GlyphDef[]; xHeight?: number; capHeight?: number } = {}): PerceptFont => {
  const byName = new Map(glyphs.map((g) => [g.name, g]))
  const byChar = new Map<string, Glyph>()
  for (const g of glyphs) for (const u of glyphCodepoints(g)) if (!byChar.has(String.fromCodePoint(u))) byChar.set(String.fromCodePoint(u), g)
  // a glyph's own code point wins over another glyph's alias
  for (const g of glyphs) if (g.unicode !== null) byChar.set(String.fromCodePoint(g.unicode), g)
  const baseOf = new Map((opts.defs ?? []).filter((d) => d.base).map((d) => [d.name, d.base!]))
  const group = (re: RegExp) => [...new Set([...byChar.entries()].filter(([ch]) => re.test(ch)).map(([, g]) => g))]
  // bodies from the ink when it agrees with the declared value (±15 %); lowercase as tall as the caps is unicase
  const caps = group(/^[A-Z]$/), lower = group(/^[a-z]$/)
  const declaredCap = opts.capHeight ?? 700
  const inkCap = modalTop(caps), inkX = modalTop(lower)
  const capTop = near(inkCap, declaredCap, 0.15) ? inkCap : declaredCap
  const unicase = lower.length > 0 && lower.every((g) => caps.includes(g))
  const xTop = unicase ? capTop : near(inkX, opts.xHeight ?? capTop, 0.15) || near(inkX, capTop, 0.03) ? inkX! : opts.xHeight ?? capTop
  const letters = [...byChar.entries()].filter(([ch, g]) => /[\p{L}\p{N}]/u.test(ch) && inked(g)).map(([, g]) => g)
  const inkY: [number, number] = letters.length ? [Math.min(...letters.map((g) => g.yMin)), Math.max(...letters.map((g) => g.yMax))] : [-250, 1000]
  return {
    glyphs,
    byName,
    byChar,
    baseOf,
    kern: opts.kern ? kernPairLookup(opts.kern, opts.defs) : () => 0,
    xBand: [0, xTop],
    capBand: [0, capTop],
    inkY,
  }
}

export type Placed = { g: Glyph; x: number }

/** Lay out a string (characters through the cmap; unknown characters are skipped). */
export const layoutText = (font: PerceptFont, text: string, kerned = true) => {
  const placed: Placed[] = []
  let x = 0
  let prev: Glyph | undefined
  for (const ch of text) {
    const g = font.byChar.get(ch)
    if (!g) continue
    if (prev && kerned) x += font.kern(prev.name, g.name)
    placed.push({ g, x })
    x += g.advance
    prev = g
  }
  return { placed, width: x }
}

/** Horizontal ink extent of a run, advance boxes included. */
export const runExtent = (placed: Placed[], width: number): [number, number] => [
  Math.min(0, ...placed.filter((p) => inked(p.g)).map((p) => p.x + p.g.xMin)),
  Math.max(width, ...placed.filter((p) => inked(p.g)).map((p) => p.x + p.g.xMax)),
]

/** Coverage of a laid-out run: every glyph keeps its own winding, overlaps between neighbours clamp to 1. */
export const renderPlaced = (placed: Placed[], grid: Grid) => {
  const out = new Float32Array(grid.w * grid.h)
  for (const p of placed) if (inked(p.g)) rasterizeInto(out, p.g.contours, grid, p.x)
  return out
}

export const isInked = inked

// ---- small deterministic statistics ----

export const median = (xs: number[]) => {
  if (!xs.length) return 0
  const s = [...xs].sort((a, b) => a - b)
  const m = s.length >> 1
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

export const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0)

export const variance = (xs: number[]) => {
  const m = mean(xs)
  return xs.length ? xs.reduce((a, b) => a + (b - m) * (b - m), 0) / xs.length : 0
}

/**
 * Robust z-scores (Iglewicz–Hoaglin): (x − median) / (1.4826·MAD). The MAD is floored at 2 % of |median|
 * so a group of near-identical values (acute = grave accents) does not turn every difference into an outlier.
 */
export const robustZ = (xs: number[]) => {
  const m = median(xs)
  const mad = Math.max(median(xs.map((x) => Math.abs(x - m))), Math.abs(m) * 0.02, 1e-9)
  return xs.map((x) => (x - m) / (1.4826 * mad))
}

/** |z| at which a value is an outlier (Iglewicz & Hoaglin 1993). */
export const OUTLIER_Z = 3.5

export const round = (v: number, d = 4) => {
  const f = 10 ** d
  return Math.round(v * f) / f
}

/** FNV-1a over the outlines quantized to 1/100 unit: identifies exactly what was measured (names optional). */
export const outlineHash = (glyphs: Glyph[], named = true) => {
  let h = 0x811c9dc5
  const mix = (v: number) => {
    const q = Math.round(v * 100) | 0
    for (let k = 0; k < 4; k++) {
      h ^= (q >>> (k * 8)) & 255
      h = Math.imul(h, 0x01000193)
    }
  }
  for (const g of glyphs) {
    if (named) for (const ch of g.name) mix(ch.charCodeAt(0))
    mix(g.advance)
    for (const c of g.contours) for (const s of c) {
      mix(s.p0.x), mix(s.p0.y), mix(s.p1.x), mix(s.p1.y)
      if (s.kind === 'C') mix(s.c1.x), mix(s.c1.y), mix(s.c2.x), mix(s.c2.y)
    }
  }
  return (h >>> 0).toString(16).padStart(8, '0')
}
