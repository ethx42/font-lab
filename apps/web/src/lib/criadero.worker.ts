/// <reference lib="webworker" />
// Draws Criadero tiles of the liquid species off the main thread (each takes about a tenth of a second for a long word).
import type { Project } from '@lab/engine'
import { compose, fontSource, liquidSource, renderSvg, type Composition } from '@lab/lettering'

export type TileJob = { id: number; comp: Composition; caption: { key: string; project: Project } | null }
const fonts = new Map<string, ReturnType<typeof fontSource>>()
const captionFont = (c: NonNullable<TileJob['caption']>) => {
  if (!fonts.has(c.key)) {
    if (fonts.size > 3) fonts.delete(fonts.keys().next().value!)
    fonts.set(c.key, fontSource(c.project))
  }
  return fonts.get(c.key)!
}

self.onmessage = ({ data: { id, comp, caption } }: MessageEvent<TileJob>) => {
  try {
    const scene = compose(comp, liquidSource(caption ? captionFont(caption) : undefined), { fast: true })
    const b = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity }
    const grow = (p: { x: number; y: number }) => ((b.x0 = Math.min(b.x0, p.x)), (b.y0 = Math.min(b.y0, p.y)), (b.x1 = Math.max(b.x1, p.x)), (b.y1 = Math.max(b.y1, p.y)))
    scene.fills.forEach((f) => f.outlines.forEach((o) => (grow(o.start), o.segs.forEach((s) => grow(s.p1)))))
    scene.blobs.forEach((bl) => bl.poly.forEach(grow))
    const m = 0.06 * Math.max(b.x1 - b.x0, b.y1 - b.y0)
    const frame = b.x0 < b.x1 ? { x0: b.x0 - m, y0: b.y0 - m, x1: b.x1 + m, y1: b.y1 + m } : { x0: 0, y0: 0, x1: comp.canvas.width, y1: comp.canvas.height }
    self.postMessage({ id, svg: renderSvg(scene, { finish: comp.finish, fast: true, title: comp.text }), frame })
  } catch (e) {
    self.postMessage({ id, error: e instanceof Error ? e.message : String(e) })
  }
}
