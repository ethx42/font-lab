/**
 * Reaction-diffusion striae against the current hatch on the hero (experiment 3, naturaleza-para-todas-las-familias.md
 * §9): Plata and Grabado, the whole piece, then 1:1 and 2× crops of a thick stem and a junction.
 * Usage: bun scripts/lettering-rd.ts [out.png]
 */
import { join, resolve } from 'node:path'
import { Resvg } from '@resvg/resvg-js'
import { assertSafeSvg, compose, newComposition, organicSource, renderPdf, renderSvg } from '@lab/lettering'
import { PIECES } from './lettering'

const REPO = resolve(import.meta.dir, '..')
const out = resolve(process.argv[2] ?? join(REPO, 'propuestas', 'lettering-rd.png'))
const HERO = PIECES[0]
const COL = 760
/** crop windows on the 2400 × 1400 hero: the n stem, the a/s junction and bowls (1:1), and its centre (2×) */
const ONE = { x: 820, y: 380, w: 760, h: 500 }
const TWO = { x: 860, y: 420, w: 380, h: 250 }

const variant = (kind: 'silver' | 'engrave', texture: 'hatch' | 'rd') => {
  const comp = newComposition(HERO.name, HERO.text, { ...HERO.patch, finish: { ...HERO.patch.finish, kind, texture } })
  const scene = compose(comp, organicSource())
  const t0 = performance.now()
  const svg = renderSvg(scene, { finish: comp.finish, title: HERO.text })
  const ms = performance.now() - t0
  assertSafeSvg(svg)
  const t1 = performance.now()
  const pdf = renderPdf(scene, { finish: comp.finish, title: HERO.text })
  const pdfMs = performance.now() - t1
  // one raster at 2× (resvg's lighting filter panics on a cropped viewBox), cropped as a bitmap in the sheet
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: comp.canvas.width * 2 } }).render().asPng()
  return { svg, ms, pdfKb: pdf.length / 1024, pdfMs, png, w: comp.canvas.width, h: comp.canvas.height }
}

const v = {
  silverHatch: variant('silver', 'hatch'),
  silverRd: variant('silver', 'rd'),
  engraveHatch: variant('engrave', 'hatch'),
  engraveRd: variant('engrave', 'rd'),
}
type Box = { x: number; y: number; w: number; h: number }
const FULL = { x: 0, y: 0, w: 2400, h: 1400 }
const label = (name: string, x: typeof v.silverRd) => `${name} · SVG ${(x.svg.length / 1024).toFixed(0)} KB in ${(x.ms / 1000).toFixed(1)} s · PDF ${x.pdfKb.toFixed(0)} KB`
const rows: [string, typeof v.silverRd, string, typeof v.silverRd, Box][] = [
  [label('Plata, current hatch', v.silverHatch), v.silverHatch, label('Plata, reaction-diffusion', v.silverRd), v.silverRd, FULL],
  ['Plata hatch, 1:1', v.silverHatch, 'Plata RD, 1:1', v.silverRd, ONE],
  ['Plata hatch, 2×', v.silverHatch, 'Plata RD, 2×', v.silverRd, TWO],
  [label('Grabado, current cuts', v.engraveHatch), v.engraveHatch, label('Grabado, reaction-diffusion', v.engraveRd), v.engraveRd, ONE],
  ['Grabado cuts, 2×', v.engraveHatch, 'Grabado RD, 2×', v.engraveRd, TWO],
]
const gap = 10, cap = 30, head = 50, W = 2 * COL + 3 * gap
let y = head
const esc = (s: string) => s.replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`)
const href = new Map(Object.values(v).map((x) => [x, `data:image/png;base64,${Buffer.from(x.png).toString('base64')}`]))
/** the window `b` (canvas px) of a variant's 2× raster, scaled to the column */
const img = (x: number, yy: number, h: number, a: typeof v.silverRd, b: Box) =>
  `<svg x="${x}" y="${yy}" width="${COL}" height="${h}" viewBox="${b.x} ${b.y} ${b.w} ${b.h}"><image width="${a.w}" height="${a.h}" href="${href.get(a)}"/></svg>`
const txt = (x: number, yy: number, s: string, size = 15, fill = '#cfd3d6') => `<text x="${x}" y="${yy}" fill="${fill}" font-family="Helvetica" font-size="${size}">${esc(s)}</text>`
const body = rows.map(([la, a, lb, b, box]) => {
  const h = Math.round((COL * box.h) / box.w)
  const s = txt(gap + 4, y + 20, la) + txt(2 * gap + COL + 4, y + 20, lb) + img(gap, y + cap, h, a, box) + img(2 * gap + COL, y + cap, h, b, box)
  y += cap + h + gap
  return s
}).join('')
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${y}"><rect width="${W}" height="${y}" fill="#111"/>${txt(gap + 4, 34, 'Striations: current hatch (left) vs Gray-Scott reaction-diffusion with anisotropic activator diffusion along the strokes (right), hero 2400 × 1400', 20, '#fff')}${body}</svg>`
await Bun.write(out, new Resvg(svg, { fitTo: { mode: 'width', value: W }, font: { loadSystemFonts: true } }).render().asPng())
for (const [k, x] of Object.entries(v)) console.log(`${k}: svg ${(x.svg.length / 1024).toFixed(0)} KB in ${Math.round(x.ms)} ms, pdf ${x.pdfKb.toFixed(0)} KB in ${Math.round(x.pdfMs)} ms`)
console.log(`→ ${out}`)
