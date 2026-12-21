/**
 * Evaluation sheet of the liquid letter species («Líquida»): flat-black silhouettes at three settings, a second word,
 * a–z, 1:1 joins and terminals, then the same words in Cromo líquido, and the baseline the species starts from (the
 * lab's heaviest masters with letters overlapping, and the organic brush without ornament).
 * Usage: bun scripts/lettering-liquido.ts [out.png]
 */
import { join, resolve } from 'node:path'
import { Resvg } from '@resvg/resvg-js'
import { type Composition, type CompositionInput, type LetterSource, type LiquidStyleInput, type Scene, assertSafeSvg, compose, fontSource, liquidSource, newComposition, organicSource, renderSvg } from '@lab/lettering'

const REPO = resolve(import.meta.dir, '..')
const out = resolve(process.argv[2] ?? join(REPO, 'propuestas', 'liquido-formas.png'))
const project = (id: string) => Bun.file(join(REPO, 'projects', id, 'project.json')).json()
const demo = await project('demo'), cubierta = await project('cubierta')
const MONO = { kind: 'mono', ink: '#0b0b0b', background: '#f6f6f4', grain: 0 } as const
const CHROME = { kind: 'liquid', ink: '#111111', background: '#f2f0eb', fusion: 0 } as const

const SETTINGS: Record<'ligera' | 'contenida' | 'media' | 'extrema', LiquidStyleInput> = {
  ligera: { tension: 0.35, overlap: 0.45 },
  contenida: { tension: 0.35, tips: 0.35, lean: 0.16, extend: 1.15, entries: 0.3, fusion: 0.3, overlap: 0.25, rhythm: 0.2 },
  media: {},
  extrema: { tension: 1, tips: 1, lean: 0.42, extend: 1.5, entries: 0.9, fusion: 0.9, overlap: 0.55, rhythm: 0.7 },
}

type Shot = { image: string; w: number; h: number; ms: number; scene: Scene }
const shoot = (text: string, patch: Partial<CompositionInput>, source: LetterSource): Shot => {
  const comp: Composition = newComposition('liquido', text, { canvas: { width: 2400, height: 1000, padding: 0.05 }, finish: MONO, ...patch } as Partial<CompositionInput>)
  const t0 = performance.now(), scene = compose(comp, source), ms = Math.round(performance.now() - t0)
  const svg = renderSvg(scene, { finish: comp.finish })
  assertSafeSvg(svg)
  return { image: `data:image/png;base64,${Buffer.from(new Resvg(svg).render().asPng()).toString('base64')}`, w: comp.canvas.width, h: comp.canvas.height, ms, scene }
}
const liquid = (text: string, seed: number, knobs: LiquidStyleInput, finish: object = MONO, height = 1000) =>
  shoot(text, { seed, source: { kind: 'liquid' }, liquid: knobs, finish, canvas: { width: 2400, height, padding: 0.05 } } as Partial<CompositionInput>, liquidSource(knobs.caption ? fontSource(demo) : undefined))

const caption = {}
const media = liquid('nasqa', 3, { ...SETTINGS.media, caption }, MONO, 1120)
const ligera = liquid('nasqa', 3, SETTINGS.ligera), contenida = liquid('nasqa', 3, SETTINGS.contenida), extrema = liquid('nasqa', 3, SETTINGS.extrema)
const espina = liquid('espina', 7, {}), lab = liquid('font lab', 5, { overlap: 0.35 })
const az = ['abcdefghi', 'jklmnopqr', 'stuvwxyz'].map((t) => liquid([...t].join(' '), 3, { entries: 0, rhythm: 0, tips: 0.4 }, MONO, 420))
const chrome = {
  media: liquid('nasqa', 3, { ...SETTINGS.media, caption }, CHROME, 1120),
  ligera: liquid('nasqa', 3, SETTINGS.ligera, CHROME),
  contenida: liquid('nasqa', 3, SETTINGS.contenida, CHROME),
  extrema: liquid('nasqa', 3, SETTINGS.extrema, CHROME),
  espina: liquid('espina', 7, {}, CHROME),
  lab: liquid('font lab', 5, { overlap: 0.35 }, CHROME),
}
const font = (p: { id: string }, tracking: number) => shoot('nasqa', { source: { kind: 'font', project: p.id, location: { wght: 800 } }, layout: { path: { kind: 'line' }, tracking }, style: { interlock: 0 } } as Partial<CompositionInput>, fontSource(p as never, { wght: 800 }))
const bases = {
  cubierta: font(cubierta, -0.32),
  demo: font(demo, -0.3),
  organic: shoot('nasqa', { seed: 3, layout: { path: { kind: 'line' }, tracking: -0.05 }, style: { grow: 0, web: 0, sigils: 0, drip: 0, whip: 0, hook: 0, weight: 0.18, swell: 0.8, interlock: 0.3 } } as Partial<CompositionInput>, organicSource()),
}

type Cell = { label: string; shot: Shot; box?: [x: number, y: number, w: number, h: number] }
type Row = { title?: string; cells: Cell[] }
const rows: Row[] = [
  { title: 'Siluetas en negro plano', cells: [{ label: 'Media (por defecto), con pie', shot: media }] },
  { cells: [{ label: 'Ligera (Tensión 0.35, Solape 0.45)', shot: ligera }, { label: 'Contenida', shot: contenida }, { label: 'Extrema', shot: extrema }] },
  { cells: [{ label: '«espina», media', shot: espina }, { label: '«font lab», media con Solape 0.35', shot: lab }] },
  { title: 'Detalle 1:1 de la media', cells: [{ label: 'Uniones a–s', shot: media, box: [900, 380, 768, 424] }, { label: 'Gota y espolones de la q', shot: media, box: [1380, 430, 768, 424] }, { label: 'Entrada y remate de la n', shot: media, box: [30, 340, 768, 424] }] },
  { title: 'Alfabeto a–z', cells: [{ label: 'a–i', shot: az[0] }] },
  { cells: [{ label: 'j–r', shot: az[1] }] },
  { cells: [{ label: 's–z', shot: az[2] }] },
  { title: 'Las mismas palabras en Cromo líquido', cells: [{ label: 'Media, con pie', shot: chrome.media }] },
  { cells: [{ label: 'Ligera', shot: chrome.ligera }, { label: 'Contenida', shot: chrome.contenida }, { label: 'Extrema', shot: chrome.extrema }] },
  { cells: [{ label: '«espina»', shot: chrome.espina }, { label: '«font lab»', shot: chrome.lab }] },
  { title: 'Punto de partida, sin la especie', cells: [{ label: 'Cubierta 800, tracking −0.32', shot: bases.cubierta }, { label: 'Lab Sans 800, tracking −0.30', shot: bases.demo }, { label: 'Pincel orgánico sin ornamento, peso 0.18 (ampliado)', shot: bases.organic, box: [560, 60, 1300, 542] }] },
]
const W = 2400, gap = 24, esc = (s: string) => s.replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`)
const txt = (x: number, y: number, s: string, size: number) => `<text x="${x}" y="${y}" fill="#111" font-family="Helvetica" font-size="${size}">${esc(s)}</text>`
let y = 96
const body = rows.map(({ title, cells }) => {
  let head = ''
  if (title) (head = txt(gap, y + 52, title, 38)), (y += 72)
  const w = (W - gap * (cells.length + 1)) / cells.length
  const size = (c: Cell) => (w * (c.box ? c.box[3] / c.box[2] : c.shot.h / c.shot.w))
  const h = Math.max(...cells.map(size))
  const drawn = cells.map((c, i) => {
    const x = gap + i * (w + gap), [bx, by, bw, bh] = c.box ?? [0, 0, c.shot.w, c.shot.h]
    return `${txt(x, y + 34, c.label, 24)}<svg x="${x}" y="${y + 48}" width="${w}" height="${size(c)}" viewBox="${bx} ${by} ${bw} ${bh}"><image width="${c.shot.w}" height="${c.shot.h}" href="${c.shot.image}"/></svg>`
  })
  y += 48 + h + gap
  return head + drawn.join('')
}).join('')
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${Math.ceil(y)}"><rect width="100%" height="100%" fill="#ffffff"/>${txt(gap, 66, 'Especie Líquida: formas y composición', 50)}${body}</svg>`
await Bun.write(out, new Resvg(svg, { font: { loadSystemFonts: true } }).render().asPng())
console.log(out)
console.table(Object.fromEntries(Object.entries({ media, ligera, contenida, extrema, espina, lab, ...bases }).map(([k, s]) => [k, { ms: s.ms, points: s.scene.stats.points }])))
