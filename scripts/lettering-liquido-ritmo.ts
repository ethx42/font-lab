/**
 * Evaluation sheet of the liquid species, second edition: the default before and after on two words, the Ritmo sweep, the
 * presets in flat black and in Cromo líquido, and how much letters vary inside a word against the reference.
 * Usage: bun scripts/lettering-liquido-ritmo.ts [out.png]
 */
import { join, resolve } from 'node:path'
import { Resvg } from '@resvg/resvg-js'
import { type Composition, type CompositionInput, LIQUID_PRESETS, type LiquidStyleInput, assertSafeSvg, compose, liquidSource, newComposition, parseComposition, renderSvg } from '@lab/lettering'

const REPO = resolve(import.meta.dir, '..')
const out = resolve(process.argv[2] ?? join(REPO, 'propuestas', 'liquido-ritmo.png'))
const MONO = { kind: 'mono', ink: '#0b0b0b', background: '#f6f6f4', grain: 0 } as const
const CHROME = { kind: 'liquid', ink: '#111111', background: '#f2f0eb' } as const

type Shot = { image: string; w: number; h: number; ms: number }
const shoot = (comp: Composition): Shot => {
  const scene = compose(comp, liquidSource()), svg = renderSvg(scene, { finish: comp.finish })
  assertSafeSvg(svg)
  return { image: `data:image/png;base64,${Buffer.from(new Resvg(svg).render().asPng()).toString('base64')}`, w: comp.canvas.width, h: comp.canvas.height, ms: scene.stats.ms }
}
const seeds: Record<string, number> = { nasqa: 3, cactactumba: 558333812, espina: 7, 'font lab': 3, murcielagos: 3 }
const patch = (text: string, ratio: number, finish: object, width = 1600) => ({ seed: seeds[text], source: { kind: 'liquid' }, finish, canvas: { width, height: Math.round(width * ratio), padding: 0.04 } }) as Partial<CompositionInput>
const now = (text: string, ratio: number, liquid: LiquidStyleInput = {}, finish: object = MONO) => shoot(newComposition('hoja', text, { ...patch(text, ratio, finish), liquid }))
// no `liquid` section and no edition: what pieces stored before the second edition still render
const before = (text: string, ratio: number) => shoot(parseComposition({ schemaVersion: 1, name: 'hoja', text, ...patch(text, ratio, MONO) }))

type Cell = { label: string; shot: Shot }
type Row = { title?: string; note?: string; cells: Cell[] }
const SWEEP = [0, 0.5, 1, 1.5, 2]
const rows: Row[] = [
  { title: 'El ajuste por defecto, antes y ahora', cells: [{ label: 'Antes', shot: before('nasqa', 0.42) }, { label: 'Ahora', shot: now('nasqa', 0.42) }] },
  { cells: [{ label: 'Antes', shot: before('cactactumba', 0.27) }, { label: 'Ahora', shot: now('cactactumba', 0.27) }] },
  { cells: ['espina', 'font lab', 'murcielagos'].map((t) => ({ label: `«${t}», ahora`, shot: now(t, 0.46) })) },
  { title: 'Ritmo en cinco pasos', note: 'Misma semilla y mismos ajustes. Hasta 1 la lectura no baja; por encima se paga con lectura.', cells: SWEEP.map((rhythm) => ({ label: rhythm === 1 ? 'Ritmo 1 (por defecto)' : `Ritmo ${rhythm}`, shot: now('nasqa', 0.5, { rhythm }) })) },
  { cells: SWEEP.map((rhythm) => ({ label: '', shot: now('cactactumba', 0.3, { rhythm }) })) },
  { title: 'Por encima de 1, el máximo anterior', note: 'Ritmo y Fusión llegan ahora a 2. Ritmo exagera el contraste entre letras; Fusión derrite las uniones y salva huecos pequeños, no todos.', cells: [{ label: 'Por defecto (Ritmo 1, Fusión 1)', shot: now('cactactumba', 0.27) }, { label: 'Ritmo 2', shot: now('cactactumba', 0.27, { rhythm: 2 }) }] },
  { cells: [{ label: 'Fusión 2', shot: now('cactactumba', 0.27, { fusion: 2 }) }, { label: 'Ritmo 2 y Fusión 2', shot: now('cactactumba', 0.27, { rhythm: 2, fusion: 2 }) }] },
  { title: 'Puntos de partida, en negro plano', cells: LIQUID_PRESETS.slice(0, 3).map((p) => ({ label: p.label, shot: now('nasqa', 0.46, p.style) })) },
  { cells: LIQUID_PRESETS.slice(3).map((p) => ({ label: p.label, shot: now('nasqa', 0.46, p.style) })) },
  { cells: LIQUID_PRESETS.slice(0, 3).map((p) => ({ label: p.label, shot: now('cactactumba', 0.32, p.style) })) },
  { cells: LIQUID_PRESETS.slice(3).map((p) => ({ label: p.label, shot: now('cactactumba', 0.32, p.style) })) },
  { title: 'Los mismos, en Cromo líquido', cells: LIQUID_PRESETS.slice(0, 3).map((p) => ({ label: p.label, shot: now('nasqa', 0.46, p.style, CHROME) })) },
  { cells: LIQUID_PRESETS.slice(3).map((p) => ({ label: p.label, shot: now('nasqa', 0.46, p.style, CHROME) })) },
]

/**
 * Spread of each measure across the letters of a word, divided by the reference's (one word of nine letters): 1 = varies as
 * much. Mean of seeds 1–16 at the default, measured on silhouettes cut into letters; method in analisis-liquido.md.
 */
const MEASURES = ['Altura', 'Anchura', 'Inclinación', 'Masa', 'Grosor máximo', 'Ojo', 'Desplazamiento']
const VARIATION: Record<string, { before: number[]; now: number[] }> = {
  nasqa: { before: [0.78, 0.43, 0.51, 0.29, 0.3, 0.56, 0.67], now: [1.13, 0.95, 0.98, 0.9, 0.64, 0.7, 1] },
  cactactumba: { before: [0.96, 1.34, 0.51, 0.61, 0.54, 0.87, 0.83], now: [1.51, 1.35, 0.92, 1.21, 0.99, 0.88, 1.02] },
}

const W = 2400, gap = 24, esc = (s: string) => s.replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`)
const txt = (x: number, y: number, s: string, size: number, extra = '') => `<text x="${x}" y="${y}" font-family="Helvetica" font-size="${size}" ${extra.includes('fill') ? '' : 'fill="#111"'} ${extra}>${esc(s)}</text>`
const SOFT = 'fill="#5c5c58"'
let y = 96
const head = (title: string, note?: string) => {
  const s = txt(gap, y + 58, title, 38) + (note ? txt(gap, y + 92, note, 24, SOFT) : '')
  y += note ? 108 : 76
  return s
}
const body = rows.map(({ title, note, cells }) => {
  const top = title ? head(title, note) : ''
  const w = (W - gap * (cells.length + 1)) / cells.length, cap = cells.some((c) => c.label) ? 44 : 8
  const drawn = cells.map(({ label, shot }, i) => {
    const x = gap + i * (w + gap)
    return `${label && txt(x, y + 32, label, 24)}<image x="${x}" y="${y + cap}" width="${w}" height="${(w * shot.h) / shot.w}" href="${shot.image}"/>`
  })
  y += cap + Math.max(...cells.map(({ shot }) => (w * shot.h) / shot.w)) + gap
  return top + drawn.join('')
}).join('')

/** One dot per measure on a single axis indexed to the reference: hollow = before, solid = now. */
const chart = () => {
  const top = head('Cuánto varían las letras dentro de la palabra', 'Dispersión de cada medida entre letras, con la referencia como 1. Media de 16 semillas.')
  const names = Object.keys(VARIATION), left = 230, pw = (W - gap * 3) / 2 - left - 40, MAX = 2, step = 52
  const y0 = y + 96
  const panels = names.map((name, q) => {
    const x0 = gap + q * (left + pw + 40 + gap) + left, X = (v: number) => x0 + (Math.min(v, MAX) / MAX) * pw, bottom = y0 + MEASURES.length * step
    const grid = [0, 0.5, 1.5, 2].map((v) => `<path d="M${X(v)} ${y0 - 14}V${bottom - 14}" stroke="#d9d8d2" stroke-width="1.5"/>${txt(X(v), bottom + 16, String(v), 22, `${SOFT} text-anchor="middle"`)}`).join('')
    const one = `<path d="M${X(1)} ${y0 - 14}V${bottom - 14}" stroke="#111" stroke-width="2.5"/>${txt(X(1), bottom + 16, '1 = referencia', 22, 'text-anchor="middle"')}`
    const marks = MEASURES.map((m, i) => {
      const yy = y0 + i * step + 12, a = VARIATION[name].before[i], b = VARIATION[name].now[i]
      return `${txt(x0 - 20, yy + 8, m, 24, 'text-anchor="end"')}<path d="M${X(a)} ${yy}H${X(b)}" stroke="#a9a8a2" stroke-width="3"/><circle cx="${X(a)}" cy="${yy}" r="9" fill="#fff" stroke="#5c5c58" stroke-width="3"/><circle cx="${X(b)}" cy="${yy}" r="11" fill="#111" stroke="#fff" stroke-width="2"/>`
    }).join('')
    return `${txt(x0, y + 36, `«${name}»`, 28)}${grid}${one}${marks}`
  }).join('')
  const lx = W - gap - 420, legend = `<circle cx="${lx}" cy="${y + 28}" r="9" fill="#fff" stroke="#5c5c58" stroke-width="3"/>${txt(lx + 20, y + 36, 'antes', 24)}<circle cx="${lx + 140}" cy="${y + 28}" r="11" fill="#111"/>${txt(lx + 162, y + 36, 'ahora', 24)}<path d="M${lx + 270} ${y + 14}V${y + 42}" stroke="#111" stroke-width="2.5"/>${txt(lx + 284, y + 36, 'referencia', 24)}`
  y = y0 + MEASURES.length * step + 50
  return top + legend + panels
}
const variation = chart()
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${Math.ceil(y)}"><rect width="100%" height="100%" fill="#ffffff"/>${txt(gap, 66, 'Especie Líquida: ritmo y variación', 50)}${body}${variation}</svg>`
await Bun.write(out, new Resvg(svg, { font: { loadSystemFonts: true } }).render().asPng())
console.log(out, `${W}x${Math.ceil(y)}`)
