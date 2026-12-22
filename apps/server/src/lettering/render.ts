import { deflateSync } from 'node:zlib'
import { BudgetError, assertSafeSvg, compose, fontSource, isMaterial, renderPdf, renderSvg, speciesOf, type Composition, type LetterSource } from '@lab/lettering'
import { HttpError } from '../errors'
import type { Store } from '../store'
import { RASTER, rasterize, rasterWidth } from './raster'

export type Format = 'svg' | 'png' | 'pdf'
const TYPES: Record<Format, string> = { svg: 'image/svg+xml', png: 'image/png', pdf: 'application/pdf' }

/** Font sources are cached per saved revision and location (glyphs build lazily inside). */
const fonts = new Map<string, LetterSource>()
const fontFor = async (store: Store, project: string, location?: Record<string, number>): Promise<LetterSource> => {
  const p = await store.get(project)
  const key = `${p.id}@${p.rev}@${p.updatedAt}@${JSON.stringify(location ?? null)}`
  if (!fonts.has(key)) {
    if (fonts.size >= 8) fonts.delete(fonts.keys().next().value!)
    fonts.set(key, fontSource(p, location))
  }
  return fonts.get(key)!
}
const sourceFor = async (store: Store, comp: Composition): Promise<LetterSource> => {
  const species = speciesOf(comp)
  return species.source(comp, await Promise.all(species.needs(comp).map((f) => fontFor(store, f.project, f.location))))
}

/** Compose; the point budget (BudgetError) maps to 422. */
const toScene = async (store: Store, comp: Composition, fast = false) => {
  const source = await sourceFor(store, comp)
  try {
    return compose(comp, source, { fast })
  } catch (e) {
    if (e instanceof BudgetError) throw new HttpError(422, e.message)
    throw e
  }
}

/** Compose + render to sanitized SVG. */
export const toSvg = async (store: Store, comp: Composition, fast = false) => {
  const scene = await toScene(store, comp, fast)
  const svg = renderSvg(scene, { finish: comp.finish, fast, title: comp.text })
  assertSafeSvg(svg)
  return { svg, scene }
}

/** SVG and vector PDF of the other finishes are built in-process; PNG goes through the resvg subprocess. PDF ignores `width` (vector). */
export const renderComposition = async (store: Store, comp: Composition, opts: { format: Format; width?: number; fast?: boolean; signal?: AbortSignal }) => {
  // Plata and Cromo: one shaded picture in every format, at print size inside SVG and PDF
  if (isMaterial(comp.finish) && !opts.fast) {
    const scene = await toScene(store, comp), { format } = opts
    const bytes = await rasterize(JSON.stringify({ scene, finish: comp.finish, format, title: comp.text }), rasterWidth(comp.canvas, format === 'png' ? opts.width : RASTER.maxSide), opts.signal)
    if (format === 'svg') assertSafeSvg(new TextDecoder().decode(bytes), { picture: true })
    return { bytes, type: TYPES[format], scene }
  }
  if (opts.format === 'pdf') {
    const scene = await toScene(store, comp)
    return { bytes: renderPdf(scene, { finish: comp.finish, title: comp.text, deflate: (b) => deflateSync(b) }), type: 'application/pdf', scene }
  }
  const { svg, scene } = await toSvg(store, comp, opts.fast && opts.format === 'svg')
  if (opts.format === 'svg') return { bytes: new TextEncoder().encode(svg), type: 'image/svg+xml', scene }
  return { bytes: await rasterize(svg, rasterWidth(comp.canvas, opts.width), opts.signal), type: 'image/png', scene }
}

/** Per-letter boxes for hit-testing in the dashboard (canvas px). */
export const letterBoxes = (scene: Awaited<ReturnType<typeof toSvg>>['scene']) =>
  scene.letters.map((l) => ({ index: l.index, char: l.char, quad: l.quad.map((p) => [Math.round(p.x * 10) / 10, Math.round(p.y * 10) / 10]) }))
