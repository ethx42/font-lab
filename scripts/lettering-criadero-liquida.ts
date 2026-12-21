/**
 * Criadero of the liquid species on one piece: three generations with the picks marked, and the same parent bred at Menos,
 * Media and Más. Tiles are the full render of the piece's own finish, cropped to the ink.
 * Usage: bun scripts/lettering-criadero-liquida.ts [out.png]
 */
import { join, resolve } from 'node:path'
import { Resvg } from '@resvg/resvg-js'
import { breedLitter, poolSize, type Level } from '@lab/engine'
import { type Composition, type LiquidGenome, assertSafeSvg, compose, liquidBreed, liquidChild, liquidRoot, liquidSource, newComposition, renderSvg } from '@lab/lettering'

const REPO = resolve(import.meta.dir, '..')
const out = resolve(process.argv[2] ?? join(REPO, 'propuestas', 'criadero-liquida.png'))
// the piece as the designer left it (Equilibrada, Cromo líquido), its pinned letters from an older word included
const piece = newComposition('pieza', 'cocteutwins', {
  seed: 203654429, source: { kind: 'liquid' }, layout: { case: 'upper', tracking: -0.285 }, canvas: { width: 1600, height: 1000, padding: 0.055 },
  liquid: { edition: 2, tension: 0.35, tips: 0.6, lean: 0.3, extend: 1.3, entries: 0.55, fusion: 1, overlap: 0.3, rhythm: 1 },
  letters: [null, { seed: 514121785, variant: 2, grow: 1 }, { seed: 1062782132, variant: 3 }, null, { seed: 838164690, variant: 2 }],
  finish: { kind: 'liquid', intensity: 0, ink: '#111111', background: '#f2f0eb', grain: 1, texture: 'hatch', fusion: 0.4, inflate: 0, env: 'strips', tones: 2, blacks: 0, dryness: 0, variation: 1 },
})
const PICKS = (process.env.PICKS ?? '7;3,6;2').split(';').map((p) => p.split(',').map(Number))

const breed = liquidBreed(piece)
const litterOf = (parents: LiquidGenome[], generation: number, level: Level) => {
  const spec = { parents, generation, seed: 1, level }
  return { ...breedLitter(breed, spec), drawn: poolSize(breed, spec) - 1 }
}

type Shot = { image: string; frame: { x: number; y: number; w: number; h: number } }
const shoot = (c: Composition): Shot => {
  const scene = compose(c, liquidSource()), svg = renderSvg(scene, { finish: c.finish })
  assertSafeSvg(svg)
  const b = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity }
  for (const f of scene.fills) for (const o of f.outlines) for (const p of [o.start, ...o.segs.map((s) => s.p1)]) (b.x0 = Math.min(b.x0, p.x)), (b.y0 = Math.min(b.y0, p.y)), (b.x1 = Math.max(b.x1, p.x)), (b.y1 = Math.max(b.y1, p.y))
  const m = 0.05 * (b.x1 - b.x0)
  // raster of the whole canvas, cropped by a nested viewBox (a root viewBox that crops a filtered render can abort resvg)
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: 1200 } }).render().asPng()
  return { image: `data:image/png;base64,${Buffer.from(png).toString('base64')}`, frame: { x: b.x0 - m, y: b.y0 - m, w: b.x1 - b.x0 + 2 * m, h: b.y1 - b.y0 + 2 * m } }
}

const W = 2400, gap = 22, COLS = 3, TW = (W - gap * (COLS + 1)) / COLS, esc = (s: string) => s.replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`)
const txt = (x: number, y: number, s: string, size: number, extra = '') => `<text x="${x}" y="${y}" font-family="Helvetica" font-size="${size}" ${extra.includes('fill') ? '' : 'fill="#111"'} ${extra}>${esc(s)}</text>`
const SOFT = 'fill="#5c5c58"', CYAN = '#0a84c6'
let y = 90
const head = (title: string, note?: string) => {
  const s = txt(gap, y + 50, title, 36) + (note ? txt(gap, y + 84, note, 23, SOFT) : '')
  y += note ? 104 : 70
  return s
}
const tile = (shot: Shot, x: number, top: number, w: number, label: string, mark?: string) => {
  const h = w / 4.2, k = Math.min(w / shot.frame.w, h / shot.frame.h), iw = shot.frame.w * k, ih = shot.frame.h * k
  const img = `<svg x="${x + (w - iw) / 2}" y="${top + 34 + (h - ih) / 2}" width="${iw}" height="${ih}" viewBox="${shot.frame.x} ${shot.frame.y} ${shot.frame.w} ${shot.frame.h}"><image width="${piece.canvas.width}" height="${piece.canvas.height}" href="${shot.image}"/></svg>`
  const box = `<rect x="${x}" y="${top + 26}" width="${w}" height="${h + 16}" fill="${piece.finish.background}" ${mark ? `stroke="${CYAN}" stroke-width="5"` : ''}/>`
  const badge = mark ? `<rect x="${x + w - 128}" y="${top + 2}" width="128" height="30" rx="15" fill="${CYAN}"/>${txt(x + w - 64, top + 24, mark, 20, 'fill="#fff" text-anchor="middle" font-weight="bold"')}` : ''
  return `${txt(x, top + 20, label, 21, SOFT)}${box}${img}${badge}`
}
const grid = (cells: { shot: Shot; label: string; mark?: string }[]) => {
  const rows = Math.ceil(cells.length / COLS), h = TW / 4.2 + 60
  const s = cells.map((c, i) => tile(c.shot, gap + (i % COLS) * (TW + gap), y + Math.floor(i / COLS) * h, TW, c.label, c.mark)).join('')
  y += rows * h + 10
  return s
}

const parts: string[] = []
let parents = [liquidRoot(piece)]
const LEVEL: Level[] = ['media', 'media', 'menos']
const NAMES: Record<Level, string> = { menos: 'Menos', media: 'Media', mas: 'Más' }
for (let gen = 0; gen < 3; gen++) {
  const { children, rejected, drawn } = litterOf(parents, gen, LEVEL[gen]), picks = PICKS[gen]
  const from = gen === 0 ? 'de la pieza actual' : PICKS[gen - 1].length > 1 ? `cruce de las dos elegidas en G${gen - 1}` : `de la elegida en G${gen - 1}`
  const lost = rejected.reduce((s, r) => s + r.count, 0)
  parts.push(head(`Generación ${gen}: ${from}, variación ${NAMES[LEVEL[gen]]}`, `${picks.length > 1 ? `Elegidas: ${picks.map((p) => `#${p}`).join(' y ')}, para cruzarlas` : `Elegida: #${picks[0]}`}. El guardián descartó ${lost} de ${drawn} candidatas por leerse peor o tener letras tapadas.`))
  parts.push(grid(children.map((k, i) => ({ shot: shoot(liquidChild(piece, k.genome)), label: i === 0 ? (gen ? (parents.length > 1 ? `#1 · padre A` : '#1 · padre') : '#1 · la pieza') : `#${i + 1}`, mark: picks.includes(i + 1) ? (picks.length > 1 ? `elegida ${'AB'[picks.indexOf(i + 1)]}` : 'elegida') : undefined }))))
  parents = picks.map((p) => children[p - 1].genome)
}
parts.push(head('Menos, Media y Más desde la misma pieza', 'Cinco crías de cada camada, en el orden en que salen: Menos afina, Media cambia de carácter, Más se aleja. La semilla de la palabra solo cambia en Media y Más.'))
for (const level of ['menos', 'media', 'mas'] as Level[]) {
  const { children } = litterOf([liquidRoot(piece)], 0, level)
  const row = [{ shot: shoot(piece), label: `${NAMES[level]} · la pieza` }, ...children.slice(1, 6).map((k, i) => ({ shot: shoot(liquidChild(piece, k.genome)), label: `${NAMES[level]} · #${i + 2}` }))]
  parts.push(grid(row))
}
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${Math.ceil(y)}"><rect width="100%" height="100%" fill="#ffffff"/>${txt(gap, 62, 'Criadero de la especie Líquida', 48)}${parts.join('')}</svg>`
await Bun.write(out, new Resvg(svg, { font: { loadSystemFonts: true }, fitTo: { mode: 'width', value: 1800 } }).render().asPng())
console.log(out)
