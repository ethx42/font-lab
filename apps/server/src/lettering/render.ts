import { deflateSync } from 'node:zlib'
import { BudgetError, assertSafeSvg, compose, fontSource, organicSource, renderPdf, renderSvg, type Composition, type LetterSource } from '@lab/lettering'
import { HttpError } from '../errors'
import type { Store } from '../store'
import { rasterize, rasterWidth } from './raster'

export type Format = 'svg' | 'png' | 'pdf'

/** Font sources are cached per project rev and location (glyphs build lazily inside). */
const fonts = new Map<string, LetterSource>()
const sourceFor = async (store: Store, comp: Composition): Promise<LetterSource> => {
  if (comp.source.kind === 'organic') return organicSource()
  const p = await store.get(comp.source.project)
  const key = `${p.id}@${p.rev}@${JSON.stringify(comp.source.location ?? null)}`
  if (!fonts.has(key)) {
    if (fonts.size >= 8) fonts.delete(fonts.keys().next().value!)
    fonts.set(key, fontSource(p, comp.source.location))
  }
  return fonts.get(key)!
}

/** Compose; the point budget (BudgetError) maps to 422. */
const toScene = async (store: Store, comp: Composition) => {
  const source = await sourceFor(store, comp)
  try {
    return compose(comp, source)
  } catch (e) {
    if (e instanceof BudgetError) throw new HttpError(422, e.message)
    throw e
  }
}

/** Compose + render to sanitized SVG. */
export const toSvg = async (store: Store, comp: Composition, fast = false) => {
  const scene = await toScene(store, comp)
  const svg = renderSvg(scene, { finish: comp.finish, fast, title: comp.text })
  assertSafeSvg(svg)
  return { svg, scene }
}

/** SVG and vector PDF are built in-process; PNG goes through the resvg subprocess. PDF ignores `width` (vector). */
export const renderComposition = async (store: Store, comp: Composition, opts: { format: Format; width?: number; fast?: boolean }) => {
  if (opts.format === 'pdf') {
    const scene = await toScene(store, comp)
    return { bytes: renderPdf(scene, { finish: comp.finish, title: comp.text, deflate: (b) => deflateSync(b) }), type: 'application/pdf', scene }
  }
  const { svg, scene } = await toSvg(store, comp, opts.fast && opts.format === 'svg')
  if (opts.format === 'svg') return { bytes: new TextEncoder().encode(svg), type: 'image/svg+xml', scene }
  return { bytes: await rasterize(svg, rasterWidth(comp.canvas, opts.width)), type: 'image/png', scene }
}

/** Per-letter boxes for hit-testing in the dashboard (canvas px). */
export const letterBoxes = (scene: Awaited<ReturnType<typeof toSvg>>['scene']) =>
  scene.letters.map((l) => ({ index: l.index, char: l.char, quad: l.quad.map((p) => [Math.round(p.x * 10) / 10, Math.round(p.y * 10) / 10]) }))
