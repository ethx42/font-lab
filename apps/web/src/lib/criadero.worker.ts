/// <reference lib="webworker" />
// Criadero work off the main thread: tiles of the liquid species and of the organic brush (a tenth of a second or more for a
// long word), and the organic candidates, each a quick render measured.
import { candidate, type Candidate, type LitterSpec, type Project } from '@lab/engine'
import { compose, fontSource, hash, liquidSource, organicGenomeBreed, organicSource, renderSvg, type Composition, type OrganicGenome, type Scene } from '@lab/lettering'

export type TileJob =
  | { id: number; job: 'liquid'; comp: Composition; caption: { key: string; project: Project } | null }
  | { id: number; job: 'organic'; comp: Composition }
  | { id: number; job: 'measure'; piece: Composition; spec: LitterSpec<OrganicGenome>; ids: number[] }
type Pt = { x: number; y: number }

const fonts = new Map<string, ReturnType<typeof fontSource>>()
const captionFont = (c: NonNullable<Extract<TileJob, { job: 'liquid' }>['caption']>) => {
  if (!fonts.has(c.key)) {
    if (fonts.size > 3) fonts.delete(fonts.keys().next().value!)
    fonts.set(c.key, fontSource(c.project))
  }
  return fonts.get(c.key)!
}
/** One breed per piece: it keeps the looks it measured, the parents' among them. */
const breeds = new Map<number, ReturnType<typeof organicGenomeBreed>>()
const breedOf = (piece: Composition) => {
  const k = hash(JSON.stringify(piece))
  if (!breeds.has(k)) {
    if (breeds.size > 3) breeds.delete(breeds.keys().next().value!)
    breeds.set(k, organicGenomeBreed(piece))
  }
  return breeds.get(k)!
}

/** Where the ink is, with a little air (inside the canvas, when `inside`). */
const frameOf = (points: (each: (p: Pt, r?: number) => void) => void, comp: Composition, inside = false) => {
  const b = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity }
  points((p, r = 0) => ((b.x0 = Math.min(b.x0, p.x - r)), (b.y0 = Math.min(b.y0, p.y - r)), (b.x1 = Math.max(b.x1, p.x + r)), (b.y1 = Math.max(b.y1, p.y + r))))
  if (!(b.x0 < b.x1)) return { x0: 0, y0: 0, x1: comp.canvas.width, y1: comp.canvas.height }
  const m = 0.06 * Math.max(b.x1 - b.x0, b.y1 - b.y0), { width: w, height: h } = comp.canvas
  return inside ? { x0: Math.max(0, b.x0 - m), y0: Math.max(0, b.y0 - m), x1: Math.min(w, b.x1 + m), y1: Math.min(h, b.y1 + m) } : { x0: b.x0 - m, y0: b.y0 - m, x1: b.x1 + m, y1: b.y1 + m }
}

const organicTile = (comp: Composition) => {
  const scene: Scene = compose(comp, organicSource(), { fast: true }), at = (i: number) => scene.letters.at(i)?.center ?? { x: 0, y: 0 }
  const frame = frameOf((grow) => {
    for (const r of scene.ribbons) r.pts.forEach((p, i) => grow(p, r.hw[i]))
    for (const bl of scene.blobs) bl.poly.forEach((p) => grow(p))
  }, comp, true)
  return { svg: renderSvg(scene, { finish: comp.finish, fast: true, title: comp.text }), frame, pins: [at(0), at(-1)] }
}

const liquidTile = (comp: Composition, caption: Extract<TileJob, { job: 'liquid' }>['caption']) => {
  const scene = compose(comp, liquidSource(caption ? captionFont(caption) : undefined), { fast: true })
  const frame = frameOf((grow) => {
    scene.fills.forEach((f) => f.outlines.forEach((o) => (grow(o.start), o.segs.forEach((s) => grow(s.p1)))))
    scene.blobs.forEach((bl) => bl.poly.forEach((p) => grow(p)))
  }, comp)
  return { svg: renderSvg(scene, { finish: comp.finish, fast: true, title: comp.text }), frame }
}

self.onmessage = ({ data }: MessageEvent<TileJob>) => {
  const { id } = data
  try {
    if (data.job === 'measure') {
      const breed = breedOf(data.piece), candidates: Candidate<OrganicGenome>[] = data.ids.map((i) => candidate(breed, data.spec, i))
      return self.postMessage({ id, candidates })
    }
    self.postMessage({ id, ...(data.job === 'organic' ? organicTile(data.comp) : liquidTile(data.comp, data.caption)) })
  } catch (e) {
    self.postMessage({ id, error: e instanceof Error ? e.message : String(e) })
  }
}
