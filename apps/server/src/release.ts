import { join } from 'node:path'
import { casePartners, isEmptyDrawing, isItalic, isStatic, masterParams, missingChars, owedChars, placesProblem, sameAt, sayPlace, defsOf, type FontIR, type Project } from '@lab/engine'
import { intact, sayBlock, withEarlier, type Block, type Broken, type Earlier } from '@lab/lettering'
import { alone, inBuild, readBuilt, replaceBuild, settleBuild, unlessBegun, type Leave } from './builds'
import { findArial } from './config'
import { changed, writeJson, writeWhole } from './disk'
import type { What } from '@lab/lettering'
import { HttpError, diskCause, diskCode } from './errors'
import { markOf } from './history'
import { drawRelease } from './ir'
import type { Bus } from './events'
import type { Store } from './store'
import type { Half } from './trash'
import { WorkerError, brokenBy, WorkerLost, type Failed, type Worker } from './worker'

export type ReleaseFile = { name: string; bytes: number; kind: string; url: string }
export type Release = { rev: number; /** of the document it was built from: its number alone does not name one */ mark: string; at: string; files: ReleaseFile[]; css: string; specimenUrl: string; fallback: Fallback; /** characters of the set nobody has drawn, left out of the files (empty canvas) */ missing: string[]; /** the other half of the family, built in the same package */ companion?: { id: string; family: string; rev: number; mark: string; half: Half } }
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

const releaseProblem = (p: Project): Block | null => {
  // first: a place nobody knows would reach the compiler as the default, or stop it with no word
  const unplaced = placesProblem(p)
  if (unplaced) return unplaced
  const owed = owedChars(p), empty = p.blank ? [] : defsOf(p).filter((d) => isEmptyDrawing(p, d.name)).map((d) => d.name)
  if (!p.blank && owed.length) return { code: 'letters-missing', data: { letters: owed } }
  if (empty.length) return { code: 'drawings-empty', data: { glyphs: empty } }
  if (p.blank && !defsOf(releasable(p)).some((d) => d.name !== '.notdef' && d.category !== 'space')) return { code: 'canvas-empty', data: {} }
  return null
}

/** Why an upright and its italic cannot go out as one family. */
const pairProblem = (upright: Project, italic: Project): Block | null =>
  !isItalic(italic) ? { code: 'italic-upright', data: {} }
  : upright.masters.some((m) => masterParams(m).slant > 0) ? { code: 'upright-slanted', data: {} }
  : null

/** The same, with more to say. */
const adding = (block: Block, more: { half?: Half; earlier?: Earlier }) => ({ ...block, data: { ...block.data, ...more } }) as Block

/** What stops it once it has begun. */
class Stopped extends Error { constructor(readonly block: Block) { super(block.code) } }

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

/**
 * Without a variable font, masters of one weight (a plain cut and its stencil) would answer to the same name, and only the last would load:
 * the ones after the first go by a family of their own. One for each master, in their order: two may share a display name, or a place.
 */
export const cutFamilies = (ir: FontIR): string[] => {
  const first = new Map<string, string>()
  return ir.masters.map(({ weightClass, italic, style }) => {
    const key = `${weightClass} ${!!italic}`, plain = first.get(key)
    if (plain === undefined) first.set(key, style)
    return plain === undefined || ir.axes?.length ? ir.family : `${ir.family} ${style.replace(plain, '').trim() || style}`
  })
}

const facesCss = ({ ir, files }: Face, rel: (f: ReleaseFile) => string) => {
  const families = cutFamilies(ir)
  const variable = files.find((f) => f.kind === 'variable-woff2')
  const wght = ir.axes?.find((a) => a.tag === 'wght')
  const statics = ir.masters.flatMap((m, i) => {
    const f = files.find((x) => x.kind === 'woff2' && x.name === `web/${psSlug(ir.family)}-${psSlug(m.style)}.woff2`)
    return f ? [{ f, weight: m.weightClass, style: m.italic ? 'italic' : 'normal', family: families[i] }] : []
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
  const cuts = (q: Project) => (!ir.axes?.length ? q.instances.filter((i) => q.masters.some((m) => sameAt(q.axes, m.location, i.location))) : q.instances)
  /** The family of a cut that shares its weight with another; most need none. */
  const own = (q: Project, i: Project['instances'][number]) => { const x = q === italic ? italicIr : ir, family = cutFamilies(x)[x.masters.findIndex((m) => sameAt(q.axes, m.location, i.location))] ?? ir.family; return family === ir.family ? '' : `;font-family:${esc(cssStr(family))}` }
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

/** What a release died of and the way out. */
const causeOf = (e: unknown, root: string, id: string) =>
  diskCause(e, root, id) ?? `${e instanceof WorkerError ? 'el compilador falló' : 'el laboratorio falló'}. Vuelve a intentarlo; si se repite, deshaz el último cambio.`
const codeFor = (e: unknown, root: string, id: string): What => (diskCause(e, root, id) ? diskCode(e) : { code: 'work-failed', again: e instanceof WorkerLost })

/** Names of checks that an answer quotes. */
const MOST = 5
export type Work = 'release' | 'qa'
/** What a stop, and whoever waited for the work, are told. */
const STOPPED: Record<Work, string> = {
  release: 'Se detuvo el release antes de terminar: no se cambió ningún archivo. Puedes repetirlo cuando quieras.',
  qa: 'Se detuvo el QA antes de terminar: no hay resultado nuevo. Puedes repetirlo cuando quieras.',
}
const NAMED: Record<Work, string> = { qa: 'El QA', release: 'El release' }
const brokeOf = (kind: Work) => `${NAMED[kind]} no se terminó: el laboratorio falló. Vuelve a intentarlo; si se repite, el motivo está en el registro del servidor.`
const LATE: Record<Work, string> = {
  release: 'La orden de detenerlo llegó tarde: el release se terminó.',
  qa: 'La orden de detenerlo llegó tarde: el QA se terminó.',
}
/** `made`: the release a QA made first, which is in its place. */
type Job = { signal: AbortSignal; made?: Release }
/** How the last one of a kind ended, whoever asked for it. `ms`: what it took. Without `key`, the release that a QA made. */
type Last = { key?: string; how: End['how']; message?: string; at: string; ms?: number }
/** `message` of one that failed: only when it was asked to end and could not be. */
type End = { how: 'done' } | { how: 'failed'; message?: string } | { how: 'stopped'; message: string; release?: Release }
/** Works whose end is remembered, for a stop that arrives after it. */
const REMEMBERED = 100

/** `wait`, or the reason of the signal if it comes first. */
const orStop = <T>(signal: AbortSignal, wait: Promise<T>) => new Promise<T>((resolve, reject) => {
  if (signal.aborted) reject(signal.reason)
  signal.addEventListener('abort', () => reject(signal.reason), { once: true })
  wait.then(resolve, reject)
})
const earlierOf = (old?: { rev?: number } | null): Earlier | undefined => (typeof old?.rev === 'number' ? { rev: old.rev } : undefined)

/** Build every release binary, then CSS + specimen, into projects/<id>/build (serialized per project). `problemOf`: what is wrong with the features of a project. */
export const createReleaser = (store: Store, worker: Worker, bus?: Bus, problemOf?: (p: Project) => Promise<Broken | null>) => {
  const running = new Map<string, Promise<unknown>>()
  const metrics = async (path: string, signal?: AbortSignal) => (await worker.request<{ fonts: FontMetrics[] }>('metrics', { paths: [path], chars: CHARS }, undefined, signal, !!signal)).fonts[0]

  /** What was asked with a name, by kind, project and name: at work, or among the last to end. */
  const asked = new Map<string, { end: () => void; over?: End; ended: Promise<End> }>()
  /** Every one at work, whether it was asked with a name or not: `key` is what stops it. */
  const working = new Set<{ kind: Work; id: string; key: string; at: string; end: () => void }>()
  /** The last to end of each kind and project, since this lab started. */
  const lasts = new Map<string, Last>(), lastOf = (kind: Work, id: string) => `${kind}/${id}`
  /** One more with each thing that `tell` would say otherwise. */
  let changes = 0
  const news = (id: string) => (changes++, bus?.emit('work:changed', { id }))
  // another may be born with its name
  bus?.subscribe(({ event, data }) => { if (event === 'project:deleted') for (const kind of ['release', 'qa'] as const) lasts.delete(lastOf(kind, (data as { id: string }).id)) })
  const nameOf = (kind: Work, id: string, key: string) => `${kind}/${id}/${key}`

  /** Work that whoever asked for it can stop by its `key` until its result takes its place. It is over when its processes and its locks are free. */
  const stoppable = async <T>(kind: Work, id: string, name: string | undefined, work: (job: Job) => Promise<T>): Promise<T> => {
    const key = name || crypto.randomUUID(), ends = new AbortController(), job: Job = { signal: ends.signal }, { promise, resolve } = Promise.withResolvers<End>()
    const mine: { end: () => void; over?: End; ended: Promise<End> } = { end: () => ends.abort(), ended: promise }, t0 = performance.now(), one = { kind, id, key, at: new Date().toISOString(), end: mine.end }
    const end = (over: End, message?: string) => {
      resolve((mine.over = over))
      working.delete(one)
      lasts.set(lastOf(kind, id), { key, how: over.how, message, at: new Date().toISOString(), ms: Math.round(performance.now() - t0) })
      news(id)
    }
    asked.set(nameOf(kind, id, key), mine)
    for (const [name, { over }] of asked) if (asked.size <= REMEMBERED) break; else if (over) asked.delete(name)
    working.add(one)
    news(id)
    try {
      const out = await work(job)
      end({ how: 'done' })
      return out
    } catch (e) {
      // any other error is its own, even if the stop came meanwhile
      if (!ends.signal.aborted || e !== ends.signal.reason) throw end({ how: 'failed', message: e instanceof HttpError && e.extra.unended ? e.message : undefined }, e instanceof HttpError ? e.message : brokeOf(kind)), e
      const release = await current(id), left = job.made ? ` El release que hizo antes de comprobarlo (rev ${job.made.rev}) sí quedó.` : kind === 'release' ? intact(earlierOf(release)) : ''
      const message = `${STOPPED[kind]}${left}`
      end({ how: 'stopped', message, release }, message)
      throw new HttpError(409, message, { stopped: true, release, ...(kind === 'qa' && (await keptOf(id))) })
    }
  }

  /** Asks the work of that `key` to end, and answers at once: false when there is none, or not yet. */
  const order = async (kind: Work, id: string, key: string) => {
    const job = asked.get(nameOf(kind, id, key))
    if (!job) await store.get(id)
    job?.end()
    return !!job
  }

  /** Stops the work asked with that `key`, and no other, and answers once it is over with what really happened: its result may have been taking its place. */
  const stop = async (kind: Work, id: string, key: string) => {
    await order(kind, id, key)
    const over = await asked.get(nameOf(kind, id, key))?.ended
    if (over?.how === 'stopped') return { stopped: true, message: over.message, release: over.release }
    const message = !over ? 'No hay nada que detener: ese trabajo no está en marcha en este laboratorio.' : over.how === 'done' ? LATE[kind] : over.message ?? 'No hizo falta detenerlo: falló por su cuenta. Su propio aviso dice por qué.'
    return { stopped: false, message, release: await current(id) }
  }

  /** The release there is, as it was answered when it was made. */
  const current = async (id: string): Promise<Release | undefined> => {
    const found = await manifestOf(id).catch(() => undefined)
    if (!found) return
    const { paths: _, ...release } = found
    return release
  }

  /** What is at work in a typeface, how the last of each kind ended, and what there is of each: all of one moment. */
  const tell = async (id: string) => {
    for (;;) {
      const was = changes, [release, qa] = await Promise.all([current(id), resultOf(id)])
      if (was !== changes) continue
      const of = (kind: Work) => ({ running: [...working].filter((w) => w.kind === kind && w.id === id).map(({ key, at }) => ({ key, at })), last: lasts.get(lastOf(kind, id)) })
      return { release: { ...of('release'), result: release }, qa: { ...of('qa'), result: qa } }
    }
  }
  /** What the last whole QA found. `earlier`: the files it checked have been replaced since, by others that nobody has checked even if they are of the same document. */
  const savedOf = async (id: string) => {
    const bytes = await readBuilt(store.dir(id), 'qa.json')
    try { return bytes && JSON.parse(new TextDecoder().decode(bytes)) } catch { return undefined }
  }
  /** Without a release it is of files that are gone, such as those of the name a typeface had before the trash. */
  const resultOf = async (id: string) => {
    const [checked, release] = await Promise.all([savedOf(id).catch(() => undefined), manifestOf(id).catch(() => undefined)])
    return checked && !release ? { ...checked, earlier: true } : checked
  }

  /** The result there is after a QA that gave none, which is of an earlier one: whoever still shows one can tell whether it is this, and of which document. `earlier`: not of the files there are, either. */
  const keptOf = (id: string): Promise<{ kept?: { rev: number; mark: string; earlier?: true } }> => resultOf(id).then((x) => (x ? { kept: { rev: x.rev, mark: x.mark, ...(x.earlier && { earlier: true as const }) } } : {}))

  /** What a stop leaves under way still writes in the folder, so whoever deletes the typeface waits for it. */
  const leaveOf = (id: string, signal: AbortSignal): Leave => ({ signal, later: (run) => void store.using(id, () => run).catch(() => {}) })

  const manifestOf = async (id: string): Promise<(Release & { paths: string[] }) | undefined> => {
    const bytes = await readBuilt(store.dir(id), 'release.json')
    return bytes && JSON.parse(new TextDecoder().decode(bytes))
  }

  /**
   * Both halves of a family go out together, whichever is asked for: `mate` is the other one.
   * What is released is the document as it was read when it was asked for. Another may take its place meanwhile, and nobody who draws waits for a release: this one still goes in, whole, and says which it is by its mark.
   */
  const build = async (p: Project, mate: { project: Project; half: Half } | undefined, { signal }: Job): Promise<Release> => {
    const lead = mate?.half === 'upright' ? mate.project : p, italic = !mate ? undefined : mate.half === 'italic' ? mate.project : p
    const ofMate = () => { const block = mate && releaseProblem(mate.project); return block && adding(block, { half: mate.half }) }
    const before = async () => earlierOf(await manifestOf(p.id).catch(() => null)), why = releaseProblem(p) ?? ofMate() ?? (italic && pairProblem(lead, italic))
    if (why) {
      const earlier = await before(), block = earlier ? adding(why, { earlier }) : why
      throw new HttpError(409, sayBlock(block, sayPlace), block)
    }
    try {
      return (await replaceBuild(store.dir(p.id), (outDir, write) => fill(p, lead, italic, mate, outDir, write, signal), (run) => store.under(p.id, run), leaveOf(p.id, signal))).release
    } catch (e) {
      if (signal.aborted && e === signal.reason) throw e
      const earlier = await before()
      if (e instanceof Stopped) {
        const block = earlier ? adding(e.block, { earlier }) : e.block
        throw new HttpError(409, sayBlock(block, sayPlace), block)
      }
      if (e instanceof HttpError) throw e.saying(withEarlier(e.message, earlier))
      console.error(e)
      throw new HttpError(500, `El release no se terminó: ${causeOf(e, store.root, p.id)}${intact(earlier)}`, codeFor(e, store.root, p.id))
    }
  }

  const fill = async (p: Project, lead: Project, italic: Project | undefined, mate: { project: Project; half: Half } | undefined, outDir: string, write: (call: () => Promise<void>) => Promise<void>, signal: AbortSignal) => {
    // the list of failures stays with whoever is mending them: one that may not be read is not lost without a word, and that is said before any work
    const checked = await orStop(signal, savedOf(p.id))
    const irOf = async (q: Project) => foldCase(q, await drawRelease(releasable(q), signal))
    const make = async (q: Project, ir: FontIR, sibling?: FontIR) => {
      const { files } = await worker.request<{ files: WorkerFile[] }>('build_release', { ir, sibling, outDir, subsets: true }, undefined, signal, true).catch(async (e) => {
        // stopped meanwhile: `e` says whether its process ended
        if (signal.aborted) throw e
        const broken = await orStop(signal, brokenBy(e, 'build_release', q, problemOf))
        throw broken ? new Stopped({ code: 'features-broken', data: { ...broken, ...(mate && q.id !== p.id && { half: mate.half }) } }) : e
      })
      return { ir, raw: files, files: files.map(({ name, bytes, kind }): ReleaseFile => ({ name, bytes, kind, url: fileUrl(p.id, name) })) }
    }
    // the family is the upright's: its name, version and license
    // a family is variable whole or not at all: a skin that breaks the axis of one half leaves both with one font per weight
    const fixed = isStatic(lead) || (!!italic && isStatic(italic)), still = (x: FontIR): FontIR => (fixed ? { ...x, axes: [], supports: undefined } : x)
    const ir = still(await irOf(lead)), leaning = italic && still(await irOf({ ...italic, meta: lead.meta }))
    const main = await make(lead, ir, leaning), second = leaning && (await make(italic!, leaning, ir))
    const files = [...main.files, ...(second?.files ?? [])], raw = [...main.raw, ...(second?.raw ?? [])]
    const regular = main.raw.find((f) => f.kind === 'ttf' && /-(Regular|Italic)\.ttf$/.test(f.name)) ?? main.raw.find((f) => f.kind === 'ttf')
    if (!regular) throw new WorkerError('release produced no static TTF')
    arialMetrics ??= findArial().then((a) => (a ? metrics(a) : undefined)).catch(() => undefined)
    const fallback = computeFallback(await metrics(regular.path, signal), await orStop(signal, arialMetrics))
    const css = fontsCss(ir, main.files, fallback, second)
    const extra = [
      { name: 'fonts.css', data: css, kind: 'css' },
      { name: 'specimen.html', data: specimenHtml(lead, ir, italic, leaning), kind: 'html' },
    ]
    for (const e of extra) {
      await write(() => writeWhole(join(outDir, e.name), e.data, true, true))
      files.push({ name: e.name, bytes: Buffer.byteLength(e.data), kind: e.kind, url: fileUrl(p.id, e.name) })
    }
    const missing = p.blank || mate?.project.blank ? [...new Set([p, ...(mate ? [mate.project] : [])].flatMap((q) => (q.blank ? missingChars(q) : [])))] : []
    const release: Release = {
      rev: p.rev, mark: markOf(p), at: new Date().toISOString(), files, css, specimenUrl: fileUrl(p.id, 'specimen.html'), fallback, missing,
      ...(mate && { companion: { id: mate.project.id, family: mate.project.meta.family, rev: mate.project.rev, mark: markOf(mate.project), half: mate.half } }),
    }
    // where the files will be, not where they are being made
    await write(() => writeJson(join(outDir, 'release.json'), { ...release, paths: raw.map((f) => join(store.dir(p.id), 'build', f.name)) }, true, true))
    if (checked) await write(() => writeJson(join(outDir, 'qa.json'), { ...checked, earlier: true }, true, true))
    return { release, files }
  }

  /** One stopped before its turn does not wait for it. */
  const serial = <T>(id: string, signal: AbortSignal, fn: () => Promise<T>) => unlessBegun(signal, (begin) => {
    const run = (running.get(id) ?? Promise.resolve()).catch(() => {}).then(() => begin(fn))
    running.set(id, run)
    return run
  })
  /** `store.using`, which looks whether the typeface is there before it begins. */
  const using = <T>(id: string, signal: AbortSignal, fn: () => Promise<T>) => unlessBegun(signal, (begin) => store.using(id, () => begin(fn), true))

  const releaseOf = async (p: Project, job: Job): Promise<Release> => {
    const mate = await orStop(job.signal, store.companion(p.id)), run = () => using(p.id, job.signal, () => serial(p.id, job.signal, () => build(p, mate ?? undefined, job)))
    return mate ? using(mate.project.id, job.signal, run) : run()
  }
  /** Of a document, or of the one that a typeface has now. `key`: the name to stop it by. */
  const release = (what: Project | string, key?: string) => stoppable('release', typeof what === 'string' ? what : what.id, key, async (job) => releaseOf(typeof what === 'string' ? await orStop(job.signal, store.get(what)) : what, job))

  /** OTS on every release binary (what browsers sanitize is the WOFF2) + Font Bakery on the TTFs (static/ and variable/ are separate families). */
  const qa = (what: Project | string, key?: string) => stoppable('qa', typeof what === 'string' ? what : what.id, key, async (job) => check(typeof what === 'string' ? await orStop(job.signal, store.get(what)) : what, job))
  const check = (p: Project, job: Job) => checking(p, job).catch(async (e) => {
    if (job.signal.aborted && e === job.signal.reason) throw e
    const kept = await keptOf(p.id)
    if (e instanceof HttpError) throw e.saying(e.message, { ...e.extra, ...kept })
    console.error(e)
    // a release that went wrong before has said so: here the worker was checking, and the font may have nothing to do with it
    const undone = e instanceof WorkerError && `no se pudieron hacer todas las comprobaciones${e.unable ? ` (${new Intl.ListFormat('es').format(e.unable.length > MOST ? [...e.unable.slice(0, MOST), `${e.unable.length - MOST} más`] : e.unable)})` : ''}, así que no hay resultado nuevo. Vuelve a intentarlo; si se repite, el motivo está en el registro del servidor.`
    const cause = diskCause(e, store.root, p.id) ?? (undone || causeOf(e, store.root, p.id))
    throw new HttpError(500, `El QA no se terminó: ${cause}`, codeFor(e, store.root, p.id), kept)
  })
  const checking = (p: Project, job: Job) => using(p.id, job.signal, async () => {
    const last = await orStop(job.signal, manifestOf(p.id).catch(() => undefined))
    const mate = (await orStop(job.signal, store.companion(p.id)))?.project, leave = leaveOf(p.id, job.signal)
    // another document, with the same number or not, or one that left half of the family out, does not answer for this one
    if (last?.mark !== markOf(p) || last.companion?.mark !== (mate && markOf(mate))) {
      job.made = await releaseOf(p, job)
      lasts.set(lastOf('release', p.id), { how: 'done', at: job.made.at })
      news(p.id)
    }
    return serial(p.id, job.signal, () => alone(store.dir(p.id), async () => {
      await inBuild(store.dir(p.id), async () => {}, leave)
      const manifest = (await orStop(job.signal, manifestOf(p.id)))!
      const { disk: refused, ...result } = await worker.request<{ ots: { pass?: boolean; unable?: boolean }[]; fontbakery: { issues?: { id: string; status: string }[]; error?: string }[]; unable?: string[]; disk?: Failed }>('qa', {
        paths: manifest.paths.filter((x) => x.endsWith('.ttf')),
        otsPaths: manifest.paths.filter((x) => /\.(ttf|woff2)$/.test(x)),
      }, undefined, job.signal, true)
      // a pass takes every check, and a FAIL only itself. With neither there is no verdict, and the one before stays,
      // as it does when it was the disk that refused the lab: with room there is a whole one
      const fails = result.ots.some((o) => !o.pass && !o.unable) || result.fontbakery.some((g) => !g.error && g.issues?.some((i) => ['FAIL', 'FATAL'].includes(i.status)))
      const undone = result.unable?.length && new WorkerError(result.unable.join(', '), JSON.stringify(result, null, 1), refused, result.unable)
      if (undone && (!fails || refused)) throw undone
      const single = !manifest.companion && isItalic(p) && result.fontbakery.some((g) => g.issues?.some((i) => i.status === 'FAIL' && i.id.endsWith('ital_axis')))
      const out = { rev: manifest.rev, mark: manifest.mark, at: new Date().toISOString(), companion: manifest.companion, ...(single && { note: ALONE }), ...result }
      await inBuild(store.dir(p.id), (build) => writeJson(join(build, 'qa.json'), out), leave).catch((e) => {
        const cause = diskCause(e, store.root, p.id)
        // its minutes of work are done, and are not to be done twice by themselves
        changed()
        throw cause ? new HttpError(500, `El QA se terminó, pero su resultado no se guardó: ${cause}`, diskCode(e)) : e
      })
      return out
    }, leave))
  })

  /** Puts right what a cut release left behind. */
  const settle = async () => {
    for (const { id } of await store.list()) await store.using(id, () => settleBuild(store.dir(id), (run) => store.under(id, run))).catch((e) => console.warn(`[font-lab] release of ${id}: ${e}`))
  }

  return { release, qa, order, stop, tell, /** every one there is, as when each is asked to stop */ stopAll: () => working.forEach(({ end }) => end()), settle }
}

export type Releaser = ReturnType<typeof createReleaser>
