/**
 * Evaluation sheet of the finish «Cromo líquido» (material only): the organic nasqa without ornament at low, default and
 * high Fusión, a font word at its heaviest master with letters touching, the three environments, and 1:1 crops of a
 * join and a terminal.
 * Usage: bun scripts/lettering-cromo-liquido.ts [out.png]
 */
import { join, resolve } from 'node:path'
import { Resvg } from '@resvg/resvg-js'
import { type Composition, type Finish, assertSafeSvg, compose, fontSource, newComposition, organicSource, renderSvg } from '@lab/lettering'
import { PIECES } from './lettering'

const REPO = resolve(import.meta.dir, '..')
const out = resolve(process.argv[2] ?? join(REPO, 'propuestas', 'cromo-liquido.png'))
const HERO = PIECES[0]
const canvas = { width: 2400, height: 1400, padding: 0.08 }
const finish = { kind: 'liquid', ink: '#111111', background: '#f2f0eb' } as const
const demo = await Bun.file(join(REPO, 'projects/demo/project.json')).json()

const organic = newComposition('organico', 'nasqa', {
  ...HERO.patch,
  style: { ...HERO.patch.style, grow: 0, web: 0, sigils: 0, drip: 0, silk: 0, whip: 0, hook: 0, weight: 0.16, swell: 0.7, chaos: 0.35, interlock: 0.3 },
  layout: { ...HERO.patch.layout, tracking: 0.06 },
  canvas,
  finish,
})
const font = newComposition('fuente', 'nasqa', { source: { kind: 'font', project: 'demo', location: { wght: 800 } }, layout: { path: { kind: 'line' }, tracking: -0.09 }, style: { interlock: 0 }, canvas, finish })
const scenes = new Map([[organic, compose(organic, organicSource())], [font, compose(font, fontSource(demo, { wght: 800 }))]])

type Box = { x: number; y: number; w: number; h: number }
const ORGANIC = { x: 0, y: 120, w: 2400, h: 1200 }, WORD = { x: 60, y: 360, w: 2280, h: 680 }
const shot = (comp: Composition, patch: Partial<Finish> = {}) => {
  const svg = renderSvg(scenes.get(comp)!, { finish: { ...comp.finish, ...patch } })
  assertSafeSvg(svg)
  return `data:image/png;base64,${Buffer.from(new Resvg(svg, { fitTo: { mode: 'width', value: canvas.width } }).render().asPng()).toString('base64')}`
}

const W = 2400, gap = 24, cap = 52, head = 96
type Cell = [label: string, image: string, box: Box]
const base = { organic: shot(organic), font: shot(font) }
const D = organic.finish
const rows: Cell[][] = [
  [['Orgánico sin ornamento, peso 0.16 · Fusión 0', shot(organic, { fusion: 0 }), ORGANIC], [`Fusión ${D.fusion} (por defecto)`, base.organic, ORGANIC], ['Fusión 1', shot(organic, { fusion: 1 }), ORGANIC]],
  [[`Lab Sans, peso 800, tracking −0.09 · Fusión ${D.fusion}, Inflado ${D.inflate}, Horizonte, 2 tonos`, base.font, WORD]],
  [['Fusión 1', shot(font, { fusion: 1 }), WORD], ['Inflado 0.9, 3 tonos', shot(font, { inflate: 0.9, tones: 3 }), WORD]],
  [['Entorno: Estudio', shot(font, { env: 'studio' }), WORD], ['Entorno: Ventanas', shot(font, { env: 'strips' }), WORD]],
  [['Unión s–q, 1:1', base.font, { x: 1180, y: 540, w: 768, h: 416 }], ['Terminal de la s, 1:1', base.font, { x: 1000, y: 400, w: 768, h: 416 }], ['Unión orgánica s–q, 1:1', base.organic, { x: 1230, y: 330, w: 768, h: 416 }]],
]
const esc = (s: string) => s.replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`)
const txt = (x: number, y: number, s: string, size: number) => `<text x="${x}" y="${y}" fill="#111" font-family="Helvetica" font-size="${size}">${esc(s)}</text>`
let y = head
const body = rows.map((row) => {
  const w = (W - gap * (row.length + 1)) / row.length
  const h = Math.max(...row.map(([, , b]) => (w * b.h) / b.w))
  const cells = row.map(([label, image, b], i) => {
    const x = gap + i * (w + gap)
    return `${txt(x, y + 36, label, 26)}<svg x="${x}" y="${y + cap}" width="${w}" height="${h}" viewBox="${b.x} ${b.y} ${b.w} ${b.h}"><image width="${canvas.width}" height="${canvas.height}" href="${image}"/></svg>`
  })
  y += cap + h + gap
  return cells.join('')
}).join('')
const sheet = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${y}"><rect width="${W}" height="${y}" fill="#dcdad4"/>${txt(gap, 62, 'Cromo líquido · el material (las letras líquidas son otro paso)', 40)}${body}</svg>`
await Bun.write(out, new Resvg(sheet, { fitTo: { mode: 'width', value: W }, font: { loadSystemFonts: true } }).render().asPng())
console.log(`→ ${out}`)
