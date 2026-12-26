import { join } from 'node:path'
import { casePartners, isEmptyDrawing, isItalic, isStatic, masterParams, missingChars, owedChars, defsOf, type FontIR, type Project } from '@lab/engine'
import { alone, inBuild, readBuilt, replaceBuild, settleBuild } from './builds'
import { findArial } from './config'
import { writeJson, writeWhole } from './disk'
import { HttpError } from './errors'
import { drawRelease } from './ir'
import type { Store } from './store'
import type { Half } from './trash'
import { WorkerError, type Worker } from './worker'

export type ReleaseFile = { name: string; bytes: number; kind: string; url: string }
export type Release = { rev: number; at: string; files: ReleaseFile[]; css: string; specimenUrl: string; fallback: Fallback; /** characters of the set nobody has drawn, left out of the files (empty canvas) */ missing: string[]; /** the other half of the family, built in the same package */ companion?: { id: string; family: string; rev: number; half: Half } }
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

/** One font per weight: what a skin that breaks the axis leaves. */
export const withoutAxes = (ir: FontIR): FontIR => ({ ...ir, axes: [], supports: undefined })

const releaseProblem = (p: Project): string | null => {
  const owed = owedChars(p), empty = p.blank ? [] : defsOf(p).filter((d) => isEmptyDrawing(p, d.name)).map((d) => d.name)
  if (!p.blank && owed.length) return `Release bloqueado: faltan ${owed.length} letras por dibujar (${owed.slice(0, 30).join(' ')}${owed.length > 30 ? '…' : ''})`
  if (empty.length) return `Release bloqueado: ${empty.length === 1 ? 'esta letra tiene' : 'estas letras tienen'} el dibujo vacío: ${empty.slice(0, 30).join(' ')}. Dibújalas o quita su dibujo.`
  if (p.blank && !defsOf(releasable(p)).some((d) => d.name !== '.notdef' && d.category !== 'space')) return 'Release bloqueado: el lienzo está vacío. Dibuja al menos una letra.'
  return null
}

/** Why an upright and its italic cannot go out as one family. */
const pairProblem = (upright: Project, italic: Project): string | null =>
  !isItalic(italic) ? 'Release bloqueado: la cursiva tiene algún master sin inclinar, y sus archivos se llamarían como los de la redonda. Inclina todos sus masters.'
  : upright.masters.some((m) => masterParams(m).slant > 0) ? 'Release bloqueado: la redonda tiene algún master inclinado, y sus archivos se llamarían como los de la cursiva. Ponlos rectos.'
  : null

/** The one thing Font Bakery cannot forgive an italic that travels without its upright. */
const ALONE = 'Esta cursiva salió sola. El fallo «ital_axis» dice que falta su redonda: los programas enlazan las dos para que el botón de cursiva funcione. Se quita al publicarla junto a su redonda. Hasta entonces el release no está listo.'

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

type Face = { ir: FontIR; files: ReleaseFile[] }
/** One stylesheet for the family: the upright and, when it has one, its italic. */
export const fontsCss = (ir: FontIR, files: ReleaseFile[], fb: Fallback, italic?: Face, rel = (f: ReleaseFile) => f.url.split('/build/')[1]) => {
  const fam = cssStr(ir.family)
  const faces = [{ ir, files }, ...(italic ? [italic] : [])].map((f) => facesCss(f, rel)).join('\n\n')
  const fallbackName = cssStr(`${ir.family} Fallback`)
  return `/* ${`${ir.family} ${ir.version}`.replace(/\*\//g, '* /')} — generated by Font Lab */
${faces}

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

const placeOf = (location: Record<string, number>) => JSON.stringify(Object.entries(location).sort(([a], [b]) => (a < b ? -1 : 1)))
/**
 * Without a variable font, masters of one weight (a plain cut and its stencil) would answer to the same name, and only the last would load:
 * the ones after the first go by a family of their own. Told by where they stand (`placeOf`): two masters may share a display name.
 */
export const cutFamilies = (ir: FontIR): Map<string, string> => {
  const first = new Map<string, string>()
  return new Map(ir.masters.map(({ location, weightClass, italic, style }) => {
    const key = `${weightClass} ${!!italic}`, plain = first.get(key)
    if (plain === undefined) first.set(key, style)
    return [placeOf(location), plain === undefined || ir.axes?.length ? ir.family : `${ir.family} ${style.replace(plain, '').trim() || style}`]
  }))
}

const facesCss = ({ ir, files }: Face, rel: (f: ReleaseFile) => string) => {
  const families = cutFamilies(ir)
  const variable = files.find((f) => f.kind === 'variable-woff2')
  const wght = ir.axes?.find((a) => a.tag === 'wght')
  const statics = ir.masters.flatMap((m) => {
    const f = files.find((x) => x.kind === 'woff2' && x.name === `web/${psSlug(ir.family)}-${psSlug(m.style)}.woff2`)
    return f ? [{ f, weight: m.weightClass, style: m.italic ? 'italic' : 'normal', family: families.get(placeOf(m.location)) }] : []
  })
  const face = (src: string, weight: string, style = 'normal', indent = '', family = ir.family) =>
    [`@font-face {`, `  font-family: ${cssStr(family)};`, ...src.split('\n').map((l) => `  ${l}`), `  font-weight: ${weight};`, `  font-style: ${style};`, `  font-display: swap;`, `}`].map((l) => indent + l).join('\n')
  const staticFaces = (indent = '') => statics.map((s) => face(`src: url("${rel(s.f)}") format("woff2");`, String(s.weight), s.style, indent, s.family)).join('\n')
  return variable && wght
    ? [
        `/* Variable: one file for every weight ${wght.min}–${wght.max} */`,
        face(`src: url("${rel(variable)}") format("woff2-variations");\nsrc: url("${rel(variable)}") format("woff2") tech(variations);`, `${wght.min} ${wght.max}`, ir.masters.every((m) => m.italic) ? 'italic' : 'normal'),
        statics.length ? `\n/* Static fallbacks for engines without variable font support */\n@supports not (font-variation-settings: normal) {\n${staticFaces('  ')}\n}` : '',
      ].join('\n')
    : `/* Static styles */\n${staticFaces()}`
}

export const specimenHtml = (p: Project, ir: FontIR, italic?: Project, italicIr = ir) => {
  const fam = cssStr(ir.family)
  const stack = `${fam}, ${cssStr(`${ir.family} Fallback`)}, sans-serif`
  const wght = ir.axes?.find((a) => a.tag === 'wght')
  const chars = Object.keys(ir.cmap).map((u) => String.fromCodePoint(Number(u))).filter((c) => c.trim())
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)
  // a canvas in progress shows its own letters, never a sample half in the fallback font
  const have = new Set(chars), sample = (text: string) => (!p.blank || [...text].every((c) => c === ' ' || have.has(c)) ? text : esc(chars.slice(0, 60).join('')))
  // without an axis only the masters have a file: the weights in between would show a neighbour's
  const cuts = (q: Project) => (!ir.axes?.length ? q.instances.filter((i) => q.masters.some((m) => q.axes.every((a) => m.location[a.tag] === i.location[a.tag]))) : q.instances)
  /** The family of a cut that shares its weight with another; most need none. */
  const own = (q: Project, i: Project['instances'][number]) => { const at = q.masters.find((m) => q.axes.every((a) => m.location[a.tag] === i.location[a.tag])); const family = (at && cutFamilies(q === italic ? italicIr : ir).get(placeOf(at.location))) ?? ir.family; return family === ir.family ? '' : `;font-family:${esc(cssStr(family))}` }
  const rows = (q: Project, style = '') => cuts(q).map((i) => `<div class="row"><span class="tag">${esc(i.name)} ${Number(i.weightClass)}</span><p style="font-weight:${Number(i.weightClass)}${style}${own(q, i)}">${sample('Hamburgefonstiv — Diseño tipográfico')}</p></div>`).join('\n')
  const waterfall = rows(p), slanted = italic ? `\n<section><div class="tag">Cursiva</div>${rows(italic, ';font-style:italic')}</section>` : ''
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
<section><div class="tag">Waterfall</div>${waterfall}</section>${slanted}
<section>${weights.length ? `<div class="tag">Peso</div><div class="weights">${weights.map((w) => `<label><input type="radio" name="w" id="w${w}"${w === checked ? ' checked' : ''}> ${w}</label>`).join('')}</div>` : ''}
<p class="text">${sample('La tipografía es la voz visual del texto: el ritmo de sus formas decide si una página se lee sin esfuerzo. Typography is the visual voice of text: the rhythm of its forms decides whether a page reads without effort. 0123456789')}</p></section>
<section><div class="tag">Fallback match (red = metric-matched Arial/Helvetica)</div><div class="cls"><p>${sample('Hamburgefonstiv nonoHOHO aeiou')}</p><p>${sample('Hamburgefonstiv nonoHOHO aeiou')}</p></div></section>
<section><div class="tag">Glyphs</div><div class="grid">${chars.map((c) => `<span>${esc(c)}</span>`).join('')}</div></section>
</body></html>
`
}

let arialMetrics: Promise<FontMetrics | undefined> | undefined

/** What a release died of and the way out. The compiler tells the system's errors by their number. */
const causeOf = (e: unknown, id: string) => {
  const code = (e as { code?: string }).code ?? { 1: 'EPERM', 13: 'EACCES', 28: 'ENOSPC', 30: 'EROFS' }[/\[Errno (\d+)\]/.exec(String(e))?.[1] ?? '']
  return code === 'ENOSPC' ? 'el disco está lleno. Libera espacio y vuelve a intentarlo.'
  : ['EACCES', 'EPERM', 'EROFS'].includes(code ?? '') ? `el laboratorio no tiene permiso para escribir en la carpeta de esta tipografía («${id}», dentro de la carpeta de proyectos). Da permiso de escritura a esa carpeta y vuelve a intentarlo.`
  : `${e instanceof WorkerError ? 'el compilador falló' : 'el laboratorio falló'}. Vuelve a intentarlo; si se repite, deshaz el último cambio.`
}

export type Work = 'release' | 'qa'
const STOPPED: Record<Work, string> = {
  qa: 'Se detuvo el QA antes de terminar: no hay resultado nuevo. Puedes repetirlo cuando quieras.',
  release: 'Se detuvo el release antes de terminar: no se cambió ningún archivo. Puedes repetirlo cuando quieras.',
}

/** Work that can be stopped until its result takes its place. `place` puts something there, or throws if it was stopped before; after the `last` one it is too late. */
type Job = { signal: AbortSignal; end: () => void; place: (change: () => Promise<void>, last: boolean) => Promise<void>; late?: boolean; placing?: Promise<void>; /** a QA whose own release is in place */ made?: boolean }

/** Build every release binary, then CSS + specimen, into projects/<id>/build (serialized per project). */
export const createReleaser = (store: Store, worker: Worker) => {
  const running = new Map<string, Promise<unknown>>()
  const metrics = async (path: string, signal?: AbortSignal) => (await worker.request<{ fonts: FontMetrics[] }>('metrics', { paths: [path], chars: CHARS }, undefined, signal, !!signal)).fonts[0]
  /** What can be stopped, by kind and project. */
  const going = new Map<string, Set<Job>>()
  /** What a stop leaves, told from the release that is there. */
  const stoppedBy = async (kind: Work, id: string, made = false) => {
    const release = await current(id), rev = release?.rev
    const then = !release ? '' : made ? ` El release que hizo antes de comprobarlo (rev ${rev}) sí quedó.` : kind === 'release' ? ` El release anterior (rev ${rev}) sigue intacto.` : ''
    return { stopped: true as const, error: `${STOPPED[kind]}${then}`, release }
  }
  const stoppable = async <T>(kind: Work, id: string, fn: (job: Job) => Promise<T>): Promise<T> => {
    const ends = new AbortController(), { signal } = ends, key = `${kind}/${id}`, all = going.get(key) ?? new Set()
    const mine: Job = {
      signal, end: () => ends.abort(),
      place: async (change, last) => {
        signal.throwIfAborted()
        mine.late = last
        mine.placing = change().then(() => void (mine.made ||= !last))
        await mine.placing
      },
    }
    going.set(key, all.add(mine))
    try {
      return await fn(mine)
    } catch (e) {
      if (!signal.aborted) throw e
      const { error, ...rest } = await stoppedBy(kind, id, mine.made)
      throw new HttpError(409, error, rest)
    } finally {
      all.delete(mine)
      if (!all.size) going.delete(key)
    }
  }
  /** Ends the work and the processes it has. `stopped` false: there was none, or its result is already taking its place, and whoever waits for it gets it. */
  const stop = async (kind: Work, id: string) => {
    const all = [...(going.get(`${kind}/${id}`) ?? [])], ended = all.filter((job) => !job.late)
    ended.forEach((job) => job.end())
    if (!all.length || ended.length < all.length) return { stopped: false as const }
    // the release a QA makes first may be taking its place
    await Promise.allSettled(ended.map((job) => job.placing))
    return stoppedBy(kind, id, ended.some((job) => job.made))
  }

  const manifestOf = async (id: string): Promise<(Release & { paths: string[] }) | undefined> => {
    const bytes = await readBuilt(store.dir(id), 'release.json')
    return bytes && JSON.parse(new TextDecoder().decode(bytes))
  }
  /** The release there is, as it was answered when it was made. */
  const current = async (id: string): Promise<Release | undefined> => {
    const { paths: _, ...release } = (await manifestOf(id).catch(() => undefined)) ?? {}
    return 'rev' in release ? (release as Release) : undefined
  }

  /** Both halves of a family go out together, whichever is asked for: `mate` is the other one. */
  const build = async (p: Project, mate: { project: Project; half: Half } | undefined, { signal, place }: Job, last: boolean): Promise<Release> => {
    const lead = mate?.half === 'upright' ? mate.project : p, italic = !mate ? undefined : mate.half === 'italic' ? mate.project : p
    const why = releaseProblem(p) ?? (mate && releaseProblem(mate.project)?.replace('Release bloqueado:', `Release bloqueado por la ${mate.half === 'italic' ? 'cursiva' : 'redonda'}:`)) ?? (italic && pairProblem(lead, italic))
    if (why) throw new HttpError(409, why)
    try {
      signal.throwIfAborted()
      return (await replaceBuild(store.dir(p.id), (outDir) => fill(p, lead, italic, mate, outDir, signal), (change) => place(change, last))).release
    } catch (e) {
      if (signal.aborted) throw e
      const old = await manifestOf(p.id).catch(() => null), kept = typeof old?.rev === 'number' ? ` El release anterior (rev ${old.rev}) sigue intacto.` : ''
      if (e instanceof HttpError) throw new HttpError(e.status, `${e.message}${kept}`, e.extra)
      console.error(e)
      throw new HttpError(500, `El release no se terminó: ${causeOf(e, p.id)}${kept}`)
    }
  }

  const fill = async (p: Project, lead: Project, italic: Project | undefined, mate: { project: Project; half: Half } | undefined, outDir: string, signal: AbortSignal) => {
    const irOf = async (q: Project) => foldCase(q, await drawRelease(releasable(q), signal))
    const make = async (ir: FontIR, sibling?: FontIR) => {
      const { files } = await worker.request<{ files: WorkerFile[] }>('build_release', { ir, sibling, outDir, subsets: true }, undefined, signal, true)
      return { ir, raw: files, files: files.map(({ name, bytes, kind }): ReleaseFile => ({ name, bytes, kind, url: fileUrl(p.id, name) })) }
    }
    // the family is the upright's: its name, version and license
    // a family is variable whole or not at all: a skin that breaks the axis of one half leaves both with one font per weight
    const fixed = isStatic(lead) || (!!italic && isStatic(italic)), still = (x: FontIR) => (fixed ? withoutAxes(x) : x)
    const ir = still(await irOf(lead)), leaning = italic && still(await irOf({ ...italic, meta: lead.meta }))
    const main = await make(ir, leaning), second = leaning && (await make(leaning, ir))
    const files = [...main.files, ...(second?.files ?? [])], raw = [...main.raw, ...(second?.raw ?? [])]
    const regular = main.raw.find((f) => f.kind === 'ttf' && /-(Regular|Italic)\.ttf$/.test(f.name)) ?? main.raw.find((f) => f.kind === 'ttf')
    if (!regular) throw new HttpError(500, 'release produced no static TTF')
    arialMetrics ??= findArial().then((a) => (a ? metrics(a) : undefined)).catch(() => undefined)
    const fallback = computeFallback(await metrics(regular.path, signal), await arialMetrics)
    const css = fontsCss(ir, main.files, fallback, second)
    const extra = [
      { name: 'fonts.css', data: css, kind: 'css' },
      { name: 'specimen.html', data: specimenHtml(lead, ir, italic, leaning), kind: 'html' },
    ]
    for (const e of extra) {
      await writeWhole(join(outDir, e.name), e.data, true)
      files.push({ name: e.name, bytes: Buffer.byteLength(e.data), kind: e.kind, url: fileUrl(p.id, e.name) })
    }
    const missing = p.blank || mate?.project.blank ? [...new Set([p, ...(mate ? [mate.project] : [])].flatMap((q) => (q.blank ? missingChars(q) : [])))] : []
    const release: Release = {
      rev: p.rev, at: new Date().toISOString(), files, css, specimenUrl: fileUrl(p.id, 'specimen.html'), fallback, missing,
      ...(mate && { companion: { id: mate.project.id, family: mate.project.meta.family, rev: mate.project.rev, half: mate.half } }),
    }
    // where the files will be, not where they are being made
    await writeJson(join(outDir, 'release.json'), { ...release, paths: raw.map((f) => join(store.dir(p.id), 'build', f.name)) }, true)
    return { release, files }
  }

  const serial = <T>(id: string, fn: () => Promise<T>): Promise<T> => {
    const run = (running.get(id) ?? Promise.resolve()).catch(() => {}).then(fn)
    running.set(id, run)
    return run
  }

  const releaseOf = async (p: Project, job: Job, last: boolean): Promise<Release> => {
    const mate = await store.companion(p.id), run = () => store.using(p.id, () => serial(p.id, () => build(p, mate ?? undefined, job, last)), true)
    return mate ? store.using(mate.project.id, run, true) : run()
  }
  const release = (p: Project) => stoppable('release', p.id, (job) => releaseOf(p, job, true))

  /** OTS on every release binary (what browsers sanitize is the WOFF2) + Font Bakery on the TTFs (static/ and variable/ are separate families). */
  const qa = (p: Project) => stoppable('qa', p.id, (job) => store.using(p.id, async () => {
    const last = await manifestOf(p.id).catch(() => undefined)
    const mate = (await store.companion(p.id))?.project
    // an older design, or one that left half of the family out, does not answer for this one
    if (last?.rev !== p.rev || last.companion?.id !== mate?.id || last.companion?.rev !== mate?.rev) await releaseOf(p, job, false)
    return serial(p.id, () => alone(store.dir(p.id), async () => {
      job.signal.throwIfAborted()
      await inBuild(store.dir(p.id), async () => {})
      const manifest = (await manifestOf(p.id))!
      const result = await worker.request<{ ots: unknown[]; fontbakery: { issues?: { id: string; status: string }[] }[] }>('qa', {
        paths: manifest.paths.filter((x) => x.endsWith('.ttf')),
        otsPaths: manifest.paths.filter((x) => /\.(ttf|woff2)$/.test(x)),
      }, undefined, job.signal, true)
      const alone = !manifest.companion && isItalic(p) && result.fontbakery.some((g) => g.issues?.some((i) => i.status === 'FAIL' && i.id.endsWith('ital_axis')))
      const out = { rev: manifest.rev, companion: manifest.companion, ...(alone && { note: ALONE }), ...result }
      await inBuild(store.dir(p.id), (build) => job.place(() => writeJson(join(build, 'qa.json'), out), true))
      return out
    }))
  }, true))

  /** Puts right what a cut release left behind. */
  const settle = async () => {
    for (const { id } of await store.list()) await store.using(id, () => settleBuild(store.dir(id))).catch((e) => console.warn(`[font-lab] release of ${id}: ${e}`))
  }

  return { release, qa, stop, current, settle }
}

export type Releaser = ReturnType<typeof createReleaser>
