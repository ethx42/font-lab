/**
 * Evaluation sheet of the finish «Cromo líquido» on the liquid letters new pieces start from: the clean print (Negros,
 * Sequedad and Variación at 0, what older pieces keep) against the look of new pieces on two words, a sweep of Sequedad,
 * the same finish on three weights of letter, and 1:1 crops.
 * Usage: bun scripts/lettering-cromo-liquido.ts [out.png]
 */
import { join, resolve } from 'node:path'
import { Resvg } from '@resvg/resvg-js'
import { type Composition, type Finish, LIQUID_PRINT, assertSafeSvg, compose, liquidSource, newComposition, renderSvg } from '@lab/lettering'
import { LIQUID_PRESETS } from '../packages/lettering/src/liquid/style'

const REPO = resolve(import.meta.dir, '..')
const out = resolve(process.argv[2] ?? join(REPO, 'propuestas', 'cromo-liquido.png'))
const W = 2400
const word = (text: string, height: number, preset = 'equilibrada') => {
  const comp = newComposition('hoja', text, {
    seed: 3,
    source: { kind: 'liquid' },
    liquid: LIQUID_PRESETS.find((p) => p.id === preset)!.style,
    canvas: { width: W, height, padding: 0.05 },
    finish: { kind: 'liquid', ink: '#111111', background: '#f2f0eb' },
  })
  return { comp, scene: compose(comp, liquidSource()) }
}
const nasqa = word('nasqa', 900), cacta = word('cactactumba', 620)
const weights = [['hilo', 'Hilo'], ['equilibrada', 'Equilibrada'], ['mercurio', 'Mercurio']].map(([id, label]) => ({ label, nasqa: word('nasqa', 1000, id), cacta: word('cactactumba', 700, id) }))
type Word = { comp: Composition; scene: ReturnType<typeof compose> }
type Box = { x: number; y: number; w: number; h: number }
type Cell = { label: string; word: Word; image: string; box: Box }

const CLEAN = { blacks: 0, dryness: 0, variation: 0 }
const shots = new Map<string, string>()
const cell = (label: string, w: Word, patch: Partial<Finish> = {}, box: Partial<Box> = {}): Cell => {
  const svg = renderSvg(w.scene, { finish: { ...w.comp.finish, ...patch } })
  assertSafeSvg(svg)
  if (!shots.has(svg)) shots.set(svg, `data:image/png;base64,${Buffer.from(new Resvg(svg).render().asPng()).toString('base64')}`)
  return { label, word: w, image: shots.get(svg)!, box: { x: 0, y: 0, w: W, h: w.comp.canvas.height, ...box } }
}
const look = `Negros ${LIQUID_PRINT.blacks}, Sequedad ${LIQUID_PRINT.dryness}, Variación ${LIQUID_PRINT.variation}`
const MID = { x: 640, y: 100, w: 620, h: 440 }
const rows: Cell[][] = [
  [cell('«nasqa» · antes (los tres mandos en 0)', nasqa, CLEAN), cell(`«nasqa» · ahora (${look})`, nasqa)],
  [cell('«cactactumba» · antes', cacta, CLEAN)],
  [cell(`«cactactumba» · ahora (${look})`, cacta)],
  [0, 0.25, 0.5, 1].map((dryness) => cell(`Sequedad ${dryness}`, cacta, { dryness }, MID)),
  weights.map((w) => cell(`Mismo acabado, letra «${w.label}»`, w.nasqa)),
  weights.map((w) => cell(`«${w.label}»`, w.cacta)),
  [cell('Detalle 1:1 · «nasqa»', nasqa, {}, { x: 960, y: 20, w: 780, h: 600 }), cell('Detalle 1:1 · «nasqa»', nasqa, {}, { x: 1560, y: 60, w: 780, h: 600 }), cell('Detalle 1:1 · «cactactumba»', cacta, {}, { x: 700, y: 10, w: 780, h: 600 })],
]
const gap = 24, cap = 52
const esc = (s: string) => s.replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`)
const txt = (x: number, y: number, s: string, size: number) => `<text x="${x}" y="${y}" fill="#111" font-family="Helvetica" font-size="${size}">${esc(s)}</text>`
let y = 96
const body = rows.map((row) => {
  const w = (W - gap * (row.length + 1)) / row.length
  const h = Math.max(...row.map(({ box: b }) => (w * b.h) / b.w))
  const cells = row.map(({ label, word: { comp }, image, box: b }, i) => {
    const x = gap + i * (w + gap)
    return `${txt(x, y + 36, label, 26)}<svg x="${x}" y="${y + cap}" width="${w}" height="${(w * b.h) / b.w}" viewBox="${b.x} ${b.y} ${b.w} ${b.h}"><image width="${W}" height="${comp.canvas.height}" href="${image}"/></svg>`
  })
  y += cap + h + gap
  return cells.join('')
}).join('')
const sheet = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${y}"><rect width="${W}" height="${y}" fill="#dcdad4"/>${txt(gap, 62, 'Cromo líquido · negros macizos, borde seco y variación a lo largo de la palabra', 40)}${body}</svg>`
await Bun.write(out, new Resvg(sheet, { font: { loadSystemFonts: true } }).render().asPng())
console.log(`→ ${out}`)
