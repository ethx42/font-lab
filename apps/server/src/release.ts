import { rm } from 'node:fs/promises'
import { join } from 'node:path'
import { casePartners, isEmptyDrawing, isStatic, missingChars, owedChars, defsOf, type FontIR, type Project } from '@lab/engine'
import { findArial } from './config'
import { HttpError } from './errors'
import { drawIR } from './ir'
import type { Store } from './store'
import type { Worker } from './worker'

export type ReleaseFile = { name: string; bytes: number; kind: string; url: string }
export type Release = { rev: number; at: string; files: ReleaseFile[]; css: string; specimenUrl: string; fallback: Fallback; /** characters of the set nobody has drawn, left out of the files (empty canvas) */ missing: string[] }
type WorkerFile = { name: string; path: string; bytes: number; kind: string }
type FontMetrics = { upm: number; ascent: number; descent: number; lineGap: number; widths: Record<string, number> }
export type Fallback = { local: string[]; sizeAdjust: number; ascentOverride: number; descentOverride: number; lineGapOverride: number; reference: string }

const psSlug = (s: string) => s.replace(/[^\p{L}\p{N}]/gu, '')
/** CSS string literal that is also safe inside an HTML <style> element (`<` `>` `&` become CSS escapes like \3c). */
export const cssStr = (s: string) => JSON.stringify(s).replace(/[<>&]/g, (c) => `\\${c.charCodeAt(0).toString(16)} `)
export const fileUrl = (id: string, name: string) => `/files/${id}/build/${name.split('/').map(encodeURIComponent).join('/')}`

/** English letter frequencies (%) plus word spaces: weights for the average advance width. */
const FREQ: Record<string, number> = {
  ' ': 18, e: 12.02, t: 9.1, a: 8.12, o: 7.68, i: 7.31, n: 6.95, s: 6.28, r: 6.02, h: 5.92, d: 4.32, l: 3.98, u: 2.88, c: 2.71, m: 2.61,
  f: 2.3, y: 2.11, w: 2.09, g: 2.03, p: 1.82, b: 1.49, v: 1.11, k: 0.69, x: 0.17, q: 0.11, j: 0.1, z: 0.07,
}
const CHARS = Object.keys(FREQ).join('')
/** Arial (capsize metrics) when the system font is unavailable; Helvetica shares its advance widths. */
const ARIAL_FALLBACK = { upm: 2048, avg: 904 }

const avgWidth = (m: FontMetrics, chars: string[]) => {
  const total = chars.reduce((s, c) => s + FREQ[c], 0)
  return chars.reduce((s, c) => s + (m.widths[c] ?? 0) * FREQ[c], 0) / total / m.upm
}

/** What a release takes: an empty canvas goes out with the letters it has, and a letter emptied by hand counts as not drawn. */
export const releasable = (p: Project): Project => {
  if (!p.blank) return p
  const empty = Object.keys(p.glyphEdits).filter((n) => isEmptyDrawing(p, n)), gone = new Set(empty)
  return empty.length ? { ...p, blank: { kept: p.blank.kept.filter((n) => !gone.has(n)) }, glyphEdits: Object.fromEntries(Object.entries(p.glyphEdits).filter(([n]) => !gone.has(n))) } : p
}

/** A canvas with one case only answers for the other, as display fonts do: typing "a" gives the A that is drawn. */
export const foldCase = (p: Project, ir: FontIR): FontIR => {
  if (!p.blank) return ir
  const back = (u: number) => { const ch = String.fromCodePoint(u), up = ch.toUpperCase(); return (up === ch ? ch.toLowerCase() : up).codePointAt(0) }
  // only true pairs: ı also goes up to I, but I comes down to i
  const pairs = casePartners(new Set(Object.keys(ir.cmap).map(Number))).filter(([have, lack]) => back(lack) === have)
  return pairs.length ? { ...ir, cmap: { ...ir.cmap, ...Object.fromEntries(pairs.map(([have, lack]) => [lack, ir.cmap[have]])) } } : ir
}

const releaseProblem = (p: Project): string | null => {
  const owed = owedChars(p), empty = p.blank ? [] : defsOf(p).filter((d) => isEmptyDrawing(p, d.name)).map((d) => d.name)
  if (!p.blank && owed.length) return `Release bloqueado: faltan ${owed.length} letras por dibujar (${owed.slice(0, 30).join(' ')}${owed.length > 30 ? '…' : ''})`
  if (empty.length) return `Release bloqueado: ${empty.length === 1 ? 'esta letra tiene' : 'estas letras tienen'} el dibujo vacío: ${empty.slice(0, 30).join(' ')}. Dibújalas o quita su dibujo.`
  if (p.blank && !defsOf(releasable(p)).some((d) => d.name !== '.notdef' && d.category !== 'space')) return 'Release bloqueado: el lienzo está vacío. Dibuja al menos una letra.'
  return null
}

const pct = (v: number) => Math.round(v * 10000) / 100

/** size-adjust + ascent/descent/line-gap overrides that make Arial/Helvetica occupy the same box as the font. */
export const computeFallback = (font: FontMetrics, arial?: FontMetrics): Fallback => {
  const chars = Object.keys(font.widths).filter((c) => !arial || c in arial.widths)
  const ratio = arial ? avgWidth(font, chars) / avgWidth(arial, chars) : avgWidth(font, chars) / (ARIAL_FALLBACK.avg / ARIAL_FALLBACK.upm)
  const sizeAdjust = Number.isFinite(ratio) && ratio > 0 ? ratio : 1
  return {
    local: ['Arial', 'ArialMT', 'Helvetica', 'Helvetica Neue'],
    reference: arial ? 'Arial (system)' : 'Arial (capsize metrics)',
    sizeAdjust: pct(sizeAdjust),
    ascentOverride: pct(font.ascent / font.upm / sizeAdjust),
    descentOverride: pct(Math.abs(font.descent) / font.upm / sizeAdjust),
    lineGapOverride: pct(font.lineGap / font.upm / sizeAdjust),
  }
}

export const fontsCss = (ir: FontIR, files: ReleaseFile[], fb: Fallback, rel = (f: ReleaseFile) => f.url.split('/build/')[1]) => {
  const fam = cssStr(ir.family)
  const variable = files.find((f) => f.kind === 'variable-woff2')
  const wght = ir.axes?.find((a) => a.tag === 'wght')
  const statics = ir.masters.flatMap((m) => {
    const f = files.find((x) => x.kind === 'woff2' && x.name === `web/${psSlug(ir.family)}-${psSlug(m.style)}.woff2`)
    return f ? [{ f, weight: m.weightClass, style: m.italic ? 'italic' : 'normal' }] : []
  })
  const face = (src: string, weight: string, style = 'normal', indent = '') =>
    [`@font-face {`, `  font-family: ${fam};`, ...src.split('\n').map((l) => `  ${l}`), `  font-weight: ${weight};`, `  font-style: ${style};`, `  font-display: swap;`, `}`].map((l) => indent + l).join('\n')
  const staticFaces = (indent = '') => statics.map((s) => face(`src: url("${rel(s.f)}") format("woff2");`, String(s.weight), s.style, indent)).join('\n')
  const primary = variable && wght
    ? [
        `/* Variable: one file for every weight ${wght.min}–${wght.max} */`,
        face(`src: url("${rel(variable)}") format("woff2-variations");\nsrc: url("${rel(variable)}") format("woff2") tech(variations);`, `${wght.min} ${wght.max}`),
        statics.length ? `\n/* Static fallbacks for engines without variable font support */\n@supports not (font-variation-settings: normal) {\n${staticFaces('  ')}\n}` : '',
      ].join('\n')
    : `/* Static styles */\n${staticFaces()}`
  const fallbackName = cssStr(`${ir.family} Fallback`)
  return `/* ${`${ir.family} ${ir.version}`.replace(/\*\//g, '* /')} — generated by Font Lab */
${primary}

/* Metric-matched fallback (${fb.reference}): keeps line boxes and text width stable while the web font loads (no CLS) */
@font-face {
  font-family: ${fallbackName};
  src: ${fb.local.map((l) => `local(${JSON.stringify(l)})`).join(', ')};
  size-adjust: ${fb.sizeAdjust}%;
  ascent-override: ${fb.ascentOverride}%;
  descent-override: ${fb.descentOverride}%;
  line-gap-override: ${fb.lineGapOverride}%;
}

:root {
  --font-${psSlug(ir.family).toLowerCase()}: ${fam}, ${fallbackName}, system-ui, sans-serif;
}
`
}

export const specimenHtml = (p: Project, ir: FontIR) => {
  const fam = cssStr(ir.family)
  const stack = `${fam}, ${cssStr(`${ir.family} Fallback`)}, sans-serif`
  const wght = ir.axes?.find((a) => a.tag === 'wght')
  const chars = Object.keys(ir.cmap).map((u) => String.fromCodePoint(Number(u))).filter((c) => c.trim())
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)
  // a canvas in progress shows its own letters, never a sample half in the fallback font
  const have = new Set(chars), sample = (text: string) => (!p.blank || [...text].every((c) => c === ' ' || have.has(c)) ? text : esc(chars.slice(0, 60).join('')))
  // without an axis only the masters have a file: the weights in between would show a neighbour's
  const cuts = isStatic(p) ? p.instances.filter((i) => p.masters.some((m) => p.axes.every((a) => m.location[a.tag] === i.location[a.tag]))) : p.instances
  const waterfall = cuts.map((i) => `<div class="row"><span class="tag">${esc(i.name)} ${Number(i.weightClass)}</span><p style="font-weight:${Number(i.weightClass)}">${sample('Hamburgefonstiv — Diseño tipográfico')}</p></div>`).join('\n')
  // weight picker in CSS only (radios + :has): /files serves this page with script-src 'none'
  const weights = wght ? [...new Set(p.instances.map((i) => Math.round(Number(i.weightClass))).filter(Number.isFinite))].sort((a, b) => a - b) : []
  const checked = weights.includes(400) ? 400 : weights[0]
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(ir.family)} — specimen</title>
<link rel="stylesheet" href="fonts.css">
<style>
  body { margin: 0; padding: 48px; font: 15px/1.5 system-ui, sans-serif; color: #111; background: #fafaf8 }
  h1 { font-family: ${stack}; font-size: 96px; font-weight: 400; margin: 0 0 8px; line-height: 1 }
  .meta, .tag { color: #888; font-size: 12px; letter-spacing: .04em; text-transform: uppercase }
  section { margin: 48px 0; border-top: 1px solid #ddd; padding-top: 16px }
  .row { display: grid; grid-template-columns: 160px 1fr; align-items: baseline }
  .row p, .text, .grid, .cls p { font-family: ${stack}; margin: 0 }
  .row p { font-size: 40px }
  .text { font-size: 20px; max-width: 64ch; font-weight: 400 }
  .weights label { margin-right: 12px; font-size: 13px }
  ${weights.map((w) => `body:has(#w${w}:checked) .text { font-weight: ${w} }`).join('\n  ')}
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(64px, 1fr)); font-size: 36px; text-align: center }
  .grid span { border: 1px solid #eee; padding: 8px 0 }
  .cls { position: relative; font-size: 28px; height: 3em }
  .cls p { position: absolute; inset: 0 }
  .cls p + p { font-family: ${cssStr(`${ir.family} Fallback`)}, sans-serif; color: rgba(220, 40, 40, .55) }
</style></head>
<body>
<h1>${esc(ir.family)}</h1>
<div class="meta">v${esc(ir.version)} · ${esc(p.meta.designer || 'Font Lab')} · ${chars.length} glyphs · rev ${p.rev}</div>
<section><div class="tag">Waterfall</div>${waterfall}</section>
<section>${weights.length ? `<div class="tag">Peso</div><div class="weights">${weights.map((w) => `<label><input type="radio" name="w" id="w${w}"${w === checked ? ' checked' : ''}> ${w}</label>`).join('')}</div>` : ''}
<p class="text">${sample('La tipografía es la voz visual del texto: el ritmo de sus formas decide si una página se lee sin esfuerzo. Typography is the visual voice of text: the rhythm of its forms decides whether a page reads without effort. 0123456789')}</p></section>
<section><div class="tag">Fallback match (red = metric-matched Arial/Helvetica)</div><div class="cls"><p>${sample('Hamburgefonstiv nonoHOHO aeiou')}</p><p>${sample('Hamburgefonstiv nonoHOHO aeiou')}</p></div></section>
<section><div class="tag">Glyphs</div><div class="grid">${chars.map((c) => `<span>${esc(c)}</span>`).join('')}</div></section>
</body></html>
`
}

let arialMetrics: Promise<FontMetrics | undefined> | undefined

/** Build every release binary, then CSS + specimen, into projects/<id>/build (serialized per project). */
export const createReleaser = (store: Store, worker: Worker) => {
  const running = new Map<string, Promise<unknown>>()
  const metrics = async (path: string) => (await worker.request<{ fonts: FontMetrics[] }>('metrics', { paths: [path], chars: CHARS })).fonts[0]

  const build = async (p: Project): Promise<Release> => {
    const why = releaseProblem(p)
    if (why) throw new HttpError(409, why)
    const outDir = join(store.dir(p.id), 'build')
    await rm(outDir, { recursive: true, force: true })
    const ir = foldCase(p, await drawIR(releasable(p)))
    const { files: raw } = await worker.request<{ files: WorkerFile[] }>('build_release', { ir, outDir, subsets: true })
    const files: ReleaseFile[] = raw.map(({ name, bytes, kind }) => ({ name, bytes, kind, url: fileUrl(p.id, name) }))
    const regular = raw.find((f) => f.kind === 'ttf' && f.name.endsWith('-Regular.ttf')) ?? raw.find((f) => f.kind === 'ttf')
    if (!regular) throw new HttpError(500, 'release produced no static TTF')
    arialMetrics ??= findArial().then((a) => (a ? metrics(a) : undefined)).catch(() => undefined)
    const fallback = computeFallback(await metrics(regular.path), await arialMetrics)
    const css = fontsCss(ir, files, fallback)
    const extra = [
      { name: 'fonts.css', data: css, kind: 'css' },
      { name: 'specimen.html', data: specimenHtml(p, ir), kind: 'html' },
    ]
    for (const e of extra) {
      await Bun.write(join(outDir, e.name), e.data)
      files.push({ name: e.name, bytes: Buffer.byteLength(e.data), kind: e.kind, url: fileUrl(p.id, e.name) })
    }
    const release: Release = { rev: p.rev, at: new Date().toISOString(), files, css, specimenUrl: fileUrl(p.id, 'specimen.html'), fallback, missing: p.blank ? missingChars(p) : [] }
    await Bun.write(join(outDir, 'release.json'), JSON.stringify({ ...release, paths: raw.map((f) => f.path) }, null, 2))
    return release
  }

  const serial = <T>(id: string, fn: () => Promise<T>): Promise<T> => {
    const run = (running.get(id) ?? Promise.resolve()).catch(() => {}).then(fn)
    running.set(id, run)
    return run
  }

  const release = (p: Project) => store.using(p.id, () => serial(p.id, () => build(p)), true)

  /** OTS on every release binary (what browsers sanitize is the WOFF2) + Font Bakery on the TTFs (static/ and variable/ are separate families). */
  const qa = (p: Project) => store.using(p.id, async () => {
    const file = Bun.file(join(store.dir(p.id), 'build', 'release.json'))
    if (!(await file.exists())) await release(p)
    return serial(p.id, async () => {
      const manifest: Release & { paths: string[] } = await file.json()
      const result = await worker.request<{ ots: unknown[]; fontbakery: unknown[] }>('qa', {
        paths: manifest.paths.filter((x) => x.endsWith('.ttf')),
        otsPaths: manifest.paths.filter((x) => /\.(ttf|woff2)$/.test(x)),
      })
      const out = { rev: manifest.rev, ...result }
      await Bun.write(join(store.dir(p.id), 'build', 'qa.json'), JSON.stringify(out, null, 2))
      return out
    })
  }, true)

  return { release, qa }
}

export type Releaser = ReturnType<typeof createReleaser>
