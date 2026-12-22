import { Resvg } from '@resvg/resvg-js'
import { buildWithParams, contoursToSvgPath, glyphDefs, glyphCodepoints, kernFor, paramsAt, type Glyph, type KernPair, type Params, type Project } from '@lab/engine'
import { findArial } from './config'
import type { Location } from './preview'

export type RenderRow = { label?: string; location?: Location; params?: Params }
export type RenderOpts = { text?: string; size?: number; rows: RenderRow[]; maxWidth?: number; labels?: boolean }

/** Output caps (px): a 4000×4000 PNG is the most one render may allocate. */
const MAX_WIDTH = 4000
const MAX_HEIGHT = 4000

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)

/** Pair value with feature-file precedence: glyph-glyph, glyph-class, class-glyph, class-class. */
const kernLookup = (p: Project, pairs: KernPair[]) => {
  const map = new Map(pairs.map((k) => [`${k.left} ${k.right}`, k.value]))
  const defs = new Map(glyphDefs(p.charset, p.library).map((d) => [d.name, d]))
  return (l: string, r: string) => {
    const L = [l, defs.get(l)?.kr && `@KR_${defs.get(l)!.kr}`].filter(Boolean)
    const R = [r, defs.get(r)?.kl && `@KL_${defs.get(r)!.kl}`].filter(Boolean)
    for (const a of L) for (const b of R) {
      const v = map.get(`${a} ${b}`)
      if (v !== undefined) return v
    }
    return 0
  }
}

/** Default specimen text: control strings, keeping lines the charset can mostly draw. */
export const defaultText = (p: Project) => {
  const have = new Set(glyphDefs(p.charset, p.library).flatMap((d) => glyphCodepoints(d).map((u) => String.fromCodePoint(u))))
  const lines = ['nnonoHOHanoe', 'HHOHOO nnonoo', 'Hamburgefonstiv', 'The quick brown fox jumps', 'Diseño tipográfico 0123']
    .map((l) => ({ full: [...l].length, kept: [...l].filter((ch) => have.has(ch)).join('') }))
    .filter(({ full, kept }) => [...kept].length >= 0.8 * full)
    .map(({ kept }) => kept)
  return lines.length ? lines.join('\n') : [...have].filter((c) => c.trim()).join('')
}

const layoutLine = (line: string, byChar: Map<string, Glyph>, notdef: Glyph | undefined, kern: (l: string, r: string) => number) => {
  let x = 0
  let prev: Glyph | undefined
  const placed: { g: Glyph; x: number }[] = []
  for (const ch of line) {
    const g = byChar.get(ch) ?? notdef
    if (!g) continue
    if (prev) x += kern(prev.name, g.name)
    placed.push({ g, x })
    x += g.advance
    prev = g
  }
  return { placed, width: x }
}

/** Render text through the engine (no compile step) to SVG; one block per row (instance or param set). */
export const renderSvg = (p: Project, opts: RenderOpts) => {
  const text = (opts.text || defaultText(p)).split('\n').slice(0, 12)
  // automatic kerning is measured on the whole font; without it only the letters of the text are drawn
  const chars = new Set(text.join(''))
  const only = p.kerning.auto ? undefined : new Set(['.notdef', ...glyphDefs(p.charset, p.library).filter((d) => glyphCodepoints(d).some((u) => chars.has(String.fromCodePoint(u)))).map((d) => d.name)])
  const rows = opts.rows.map((row) => {
    const params = row.params ?? paramsAt(p, row.location ?? {})
    const glyphs = buildWithParams(p, params, only)
    const kern = kernLookup(p, kernFor(p, glyphs, params))
    const byChar = new Map(glyphs.flatMap((g) => glyphCodepoints(g).map((u) => [String.fromCodePoint(u), g] as const)))
    const notdef = glyphs.find((g) => g.name === '.notdef')
    return { row, lines: text.map((l) => layoutLine(l, byChar, notdef, kern)) }
  })
  const pad = 32
  const labelH = opts.labels === false ? 0 : 22
  const natural = Math.max(1, ...rows.flatMap((r) => r.lines.map((l) => l.width)))
  const maxWidth = Math.min(opts.maxWidth ?? 1600, MAX_WIDTH)
  // the em size fits the width and the total height of every row's lines
  const fitHeight = (MAX_HEIGHT - pad * 2 - rows.length * labelH) / (rows.length * (text.length * 1.25 + 0.2))
  const size = Math.max(1, Math.min(opts.size ?? 96, ((maxWidth - pad * 2) / natural) * 1000, fitHeight))
  const s = size / 1000
  const lineH = size * 1.25
  const width = Math.ceil(Math.min(maxWidth, natural * s + pad * 2))
  let y = pad
  const blocks = rows.map(({ row, lines }) => {
    const label = labelH && row.label ? `<text x="${pad}" y="${y + 14}" font-size="13" fill="#888" font-family="Arial, Helvetica, sans-serif">${esc(row.label)}</text>` : ''
    y += labelH && row.label ? labelH : 0
    const body = lines.map((l) => {
      y += lineH
      const base = y - size * 0.25
      const paths = l.placed.map(({ g, x }) => `<path transform="translate(${Math.round(x)} 0)" d="${contoursToSvgPath(g.contours)}"/>`).join('')
      return `<g transform="translate(${pad} ${base.toFixed(1)}) scale(${s} ${-s})">${paths}</g>`
    })
    y += size * 0.2
    return label + body.join('')
  })
  const height = Math.min(MAX_HEIGHT, Math.ceil(y + pad))
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="100%" height="100%" fill="#fff"/><g fill="#111">${blocks.join('')}</g></svg>`
}

export const renderPng = async (p: Project, opts: RenderOpts): Promise<Uint8Array<ArrayBuffer>> => {
  const arial = await findArial()
  const font = arial ? { loadSystemFonts: false, fontFiles: [arial], defaultFontFamily: 'Arial' } : { loadSystemFonts: true }
  return new Uint8Array(new Resvg(renderSvg(p, opts), { font }).render().asPng())
}
