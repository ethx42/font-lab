/**
 * Organic Criadero, before and after, on one of the designer's «naswa» pieces: the litter the old genome (the growth network's
 * weights alone) bred at Media and Más, the one the new genome (what the designer rolls by hand) breeds from the same piece, and
 * one child large next to its parent. Tiles are the quick render the Criadero shows, framed as it frames them.
 * Usage: bun scripts/lettering-criadero-organico.ts [out.png]
 */
import { join, resolve } from 'node:path'
import { Resvg } from '@resvg/resvg-js'
import { breedLitter, type Breed, type Level } from '@lab/engine'
import {
  type Composition, type Genome, type OrganicGenome, type Scene, assertSafeSvg, compose, organicBreed, organicChanges, organicChild, organicGenomeBreed, organicRoot, organicSource, organicTile, parseComposition,
  renderSvg, rootGenome, tileComposition,
} from '@lab/lettering'

const REPO = resolve(import.meta.dir, '..')
const out = resolve(process.argv[2] ?? join(REPO, 'propuestas', 'criadero-organico.png'))
// the designer's piece as it stood (projects/espina/lettering/history/naswa/217.json)
const piece = parseComposition({
  schemaVersion: 1, name: 'naswa', text: 'cactactumba', seed: 558333812, source: { kind: 'organic' },
  layout: { path: { kind: 'line' }, tracking: -0.285, lead: 1, case: 'upper', mirror: false },
  style: { grow: 1, interlock: 1, symmetry: 0.74, chaos: 0.4, weight: 0.085, whip: 1, swell: 0.35, web: 1, drip: 0, hook: 0.65, sigils: 3, field: 0, reach: 0.33, silk: 1, noise: 1, cppn: 0 },
  letters: [null, { seed: 514121785, variant: 2, grow: 1 }, { seed: 1062782132, variant: 3 }],
  finish: { kind: 'mono', intensity: 0, ink: '#eef0f2', background: '#000000', grain: 0.5, texture: 'hatch' }, canvas: { width: 1600, height: 1000, padding: 0.055 },
})
const AB = Number(process.env.AB ?? 4)

type Box = { x0: number; y0: number; x1: number; y1: number }
type Pt = { x: number; y: number }
type Shot = { image: string; frame: Box; pins: [Pt, Pt] }
const RASTER = 1100
const shoot = (c: Composition): Shot => {
  const scene: Scene = compose(c, organicSource(), { fast: true }), svg = renderSvg(scene, { finish: c.finish, fast: true })
  assertSafeSvg(svg)
  const b = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity }
  const grow = (p: Pt, r = 0) => ((b.x0 = Math.min(b.x0, p.x - r)), (b.y0 = Math.min(b.y0, p.y - r)), (b.x1 = Math.max(b.x1, p.x + r)), (b.y1 = Math.max(b.y1, p.y + r)))
  for (const r of scene.ribbons) r.pts.forEach((p, i) => grow(p, r.hw[i]))
  for (const bl of scene.blobs) bl.poly.forEach((p) => grow(p))
  const m = 0.06 * Math.max(b.x1 - b.x0, b.y1 - b.y0), at = (i: number) => scene.letters.at(i)?.center ?? { x: 0, y: 0 }
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: RASTER } }).render().asPng()
  return {
    image: `data:image/png;base64,${Buffer.from(png).toString('base64')}`,
    frame: { x0: Math.max(0, b.x0 - m), y0: Math.max(0, b.y0 - m), x1: Math.min(c.canvas.width, b.x1 + m), y1: Math.min(c.canvas.height, b.y1 + m) },
    pins: [at(0), at(-1)],
  }
}
/** The part of `s` to show: `box` given where the parent's tile is, mapped onto this one by the pins (as the Criadero does). */
const view = (s: Shot, parent: Shot, box: Box): Box => {
  const size = ([a, b]: [Pt, Pt]) => Math.hypot(b.x - a.x, b.y - a.y), k = size(parent.pins) / Math.max(1, size(s.pins)), [a, b] = [s.pins[0], parent.pins[0]]
  return { x0: a.x + (box.x0 - b.x) / k, y0: a.y + (box.y0 - b.y) / k, x1: a.x + (box.x1 - b.x) / k, y1: a.y + (box.y1 - b.y) / k }
}
const esc = (s: string) => s.replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`)
const txt = (x: number, y: number, s: string, size: number, fill = '#e9e7e2', extra = '') => `<text x="${x}" y="${y}" font-family="Helvetica" font-size="${size}" fill="${fill}" ${extra}>${esc(s)}</text>`
const tile = (s: Shot, v: Box, x: number, y: number, w: number, h: number, label: string, bg = piece.finish.background) => {
  const sc = RASTER / piece.canvas.width
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${bg}" stroke="#3a3b3f"/>` +
    `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${v.x0 * sc} ${v.y0 * sc} ${(v.x1 - v.x0) * sc} ${(v.y1 - v.y0) * sc}" preserveAspectRatio="xMidYMid meet"><image width="${RASTER}" height="${(RASTER * piece.canvas.height) / piece.canvas.width}" href="${s.image}"/></svg>` +
    txt(x + 8, y + 20, label, 15, '#e0703a')
}

const LEVEL: Record<Level, string> = { menos: 'Menos', media: 'Media', mas: 'Más' }
const blocks: { title: string; level: Level; shots: Shot[]; looks: number[][] }[] = []
const ours = organicGenomeBreed(piece)
const lookOf = (c: Composition) => Array.from(ours.describe!(organicRoot(c)))
const dist = (a: number[], b: number[]) => Math.hypot(...a.map((v, i) => v - b[i]))
const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[xs.length >> 1] ?? 0
let abKid: OrganicGenome | null = null
for (const [title, breed, root, comp] of [
  ['Antes: las crías solo cambian la red que orienta el crecimiento', organicBreed as Breed<unknown>, rootGenome(piece) as unknown, (g: unknown) => tileComposition(piece, g as Genome)],
  ['Ahora: lo que tiras a mano (mandos, semilla, espejo, letras)', ours as Breed<unknown>, organicRoot(piece) as unknown, (g: unknown) => organicTile(piece, g as OrganicGenome)],
] as const) {
  for (const level of ['media', 'mas'] as Level[]) {
    const kids = breedLitter(breed, { parents: [root], generation: 0, seed: 1, level }).children.map((k) => comp(k.genome))
    blocks.push({ title: `${title} · ${LEVEL[level]}`, level, shots: kids.map(shoot), looks: kids.map(lookOf) })
    if (breed === ours && level === 'media') abKid = breedLitter(breed, { parents: [root], generation: 0, seed: 1, level }).children[AB - 1].genome as OrganicGenome
  }
}

const W = 2400, gap = 18, BW = (W - 3 * gap) / 2, TW = (BW - 2 * gap) / 3, TH = TW * 0.62, head = 64
const blockH = head + 3 * TH + 3 * gap + 28
let body = '', y = 110
body += txt(gap, 46, `Criadero orgánico, antes y después: «${piece.text}» (pieza de naswa, revisión 217), generación 0 de la misma pieza`, 30, '#e9e7e2', 'font-weight="bold"')
body += txt(gap, 80, 'Cada camada: la pieza (1) y ocho crías, en la vista rápida que enseña el Criadero, encuadradas sobre la pieza. La distancia se mide en diferencias visibles (1 = empieza a notarse).', 18, '#a8a6a0')
blocks.forEach((b, i) => {
  const x = gap + (i % 2) * (BW + gap), y0 = y + Math.floor(i / 2) * (blockH + gap)
  const parent = b.shots[0], toParent = median(b.looks.slice(1).map((l) => dist(l, b.looks[0])))
  const sister = median(b.looks.map((l, k) => Math.min(...b.looks.filter((_, j) => j !== k).map((m) => dist(l, m)))))
  body += txt(x, y0 + 26, b.title, 21, '#e9e7e2', 'font-weight="bold"')
  body += txt(x, y0 + 52, `${b.shots.length - 1} crías · distancia mediana a la pieza ${toParent.toFixed(1)} · a la hermana más cercana ${sister.toFixed(1)}`, 16, '#a8a6a0')
  // the old first tile was the piece with the network switched on, not the piece
  const first = i < 2 ? '1 · la pieza con la red encendida, no la pieza' : '1 · la pieza'
  b.shots.forEach((s, k) => (body += tile(s, view(s, parent, parent.frame), x + (k % 3) * (TW + gap), y0 + head + Math.floor(k / 3) * (TH + gap), TW, TH, k ? `#${k + 1}` : first)))
})
y += 2 * (blockH + gap) + 10
// one child large next to its parent: the union of both frames, one scale
const kid = abKid!, [pShot, kShot] = [shoot(organicTile(piece, organicRoot(piece))), shoot(organicTile(piece, kid))]
const kidInParent = { x0: 0, y0: 0, x1: 0, y1: 0 }
{
  const size = ([a, b]: [Pt, Pt]) => Math.hypot(b.x - a.x, b.y - a.y), k = size(pShot.pins) / Math.max(1, size(kShot.pins)), [a, b] = [kShot.pins[0], pShot.pins[0]], f = kShot.frame
  Object.assign(kidInParent, { x0: b.x + (f.x0 - a.x) * k, y0: b.y + (f.y0 - a.y) * k, x1: b.x + (f.x1 - a.x) * k, y1: b.y + (f.y1 - a.y) * k })
}
const both: Box = { x0: Math.min(pShot.frame.x0, kidInParent.x0), y0: Math.min(pShot.frame.y0, kidInParent.y0), x1: Math.max(pShot.frame.x1, kidInParent.x1), y1: Math.max(pShot.frame.y1, kidInParent.y1) }
const AW = (W - 3 * gap) / 2, AH = AW * ((both.y1 - both.y0) / (both.x1 - both.x0))
body += txt(gap, y + 26, `Ampliada (espacio, o la lupa de una cría): la #${AB} de «Ahora · Media» junto a su padre, a la misma escala`, 21, '#e9e7e2', 'font-weight="bold"')
body += txt(gap, y + 52, organicChanges(piece, kid).join(' '), 16, '#a8a6a0')
body += tile(pShot, view(pShot, pShot, both), gap, y + 70, AW, AH, 'Actual')
body += tile(kShot, view(kShot, pShot, both), 2 * gap + AW, y + 70, AW, AH, `#${AB}`)
y += 70 + AH + gap
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${Math.round(y)}" viewBox="0 0 ${W} ${Math.round(y)}"><rect width="100%" height="100%" fill="#17181a"/>${body}</svg>`
await Bun.write(out, new Resvg(svg, { font: { loadSystemFonts: true }, fitTo: { mode: 'width', value: 1800 } }).render().asPng())
const merged = organicChild(piece, kid)
console.log(out, '| A/B:', organicChanges(piece, kid).join(' '), '| texto y acabado intactos:', merged.text === piece.text && merged.finish === piece.finish)
