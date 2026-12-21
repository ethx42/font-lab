// The simulated reader (Fase 1, «el ojo»): colour, confusion, perceived white and counters of a project.
// bun scripts/perception.ts <projectId> [--no-png]
// → out/perception/<id>.json and propuestas/percepcion-<id>.png (default master plus the heaviest one)
import { deflateSync } from 'node:zlib'
import { mkdir } from 'node:fs/promises'
import { Resvg } from '@resvg/resvg-js'
import {
  type Project, type PerceptFont, type Perception, buildForChecks, defaultMaster, fontForMaster, heaviestMaster, perceive, measureBody, markStability, MIN_FILL,
  runMap, silhouette, layoutText, gridFor, rasterize, COLOUR_SAMPLE, CLOSED, OUTLIER_Z, VIEWINGS, eyeSigma, WHITE_DEPTH, UNRELIABLE_NOISE,
} from '@lab/engine'

const ROOT = `${import.meta.dir}/..`
const id = process.argv[2]
if (!id) throw new Error('usage: bun scripts/perception.ts <projectId> [--no-png]')
const p: Project = await Bun.file(`${ROOT}/projects/${id}/project.json`).json()

const dm = defaultMaster(p), hm = heaviestMaster(p)
const masters = hm.id === dm.id ? [dm] : [dm, hm]
const built = buildForChecks({ ...p, masters })
const runs = built.map((b) => {
  const font = fontForMaster(p, b)
  const t = performance.now()
  const result = perceive(font, { white: { body: measureBody(p) } })
  return { b, font, result, ms: Math.round(performance.now() - t), role: b.master.id === dm.id ? 'default' : 'heaviest' }
})

// marks across weights: default master against the heaviest one
// (not for organic families: their ornament grows and branches with the weight by design)
const marks = runs.length > 1 && !measureBody(p) ? markStability(runs[0].font, [{ id: runs[1].b.master.id, font: runs[1].font }])[0] : null

const report = {
  project: p.id,
  family: p.meta.family,
  library: p.library ?? 'sans',
  rev: p.rev,
  masters: runs.map(({ b, result, ms, role }) => ({ id: b.master.id, name: b.master.name, role, weight: b.master.params.weight, ms, ...result })),
  marks,
}
await mkdir(`${ROOT}/out/perception`, { recursive: true })
await Bun.write(`${ROOT}/out/perception/${id}.json`, JSON.stringify(report, null, 1))
console.log('wrote', `out/perception/${id}.json`, runs.map((r) => `${r.b.master.name} ${r.ms} ms`).join(', '))

if (process.argv.includes('--no-png')) process.exit(0)

// ---------- PNG (raster buffers drawn as embedded images, labels as SVG text) ----------

const CRC = new Uint32Array(256).map((_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
const crc = (b: Uint8Array) => {
  let c = 0xffffffff
  for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
const chunk = (type: string, data: Uint8Array) => {
  const out = new Uint8Array(12 + data.length)
  const dv = new DataView(out.buffer)
  dv.setUint32(0, data.length)
  out.set(new TextEncoder().encode(type), 4)
  out.set(data, 8)
  dv.setUint32(8 + data.length, crc(out.subarray(4, 8 + data.length)))
  return out
}
type Img = { w: number; h: number; rgb: Uint8Array }
const encode = ({ w, h, rgb }: Img) => {
  const raw = new Uint8Array(h * (w * 3 + 1))
  for (let y = 0; y < h; y++) raw.set(rgb.subarray(y * w * 3, (y + 1) * w * 3), y * (w * 3 + 1) + 1)
  const ihdr = new Uint8Array(13)
  new DataView(ihdr.buffer).setUint32(0, w)
  new DataView(ihdr.buffer).setUint32(4, h)
  ihdr.set([8, 2, 0, 0, 0], 8)
  const parts = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', new Uint8Array())]
  return Buffer.concat(parts)
}
const image = (img: Img, x: number, y: number, scale = 1) =>
  `<image x="${x}" y="${y}" width="${img.w * scale}" height="${img.h * scale}" image-rendering="optimizeSpeed" href="data:image/png;base64,${encode(img).toString('base64')}"/>`
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)
const text = (x: number, y: number, s: string, size = 13, fill = '#222', weight = 400) =>
  `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${fill}" font-family="Helvetica, Arial, sans-serif">${esc(s)}</text>`
const pct = (v: number) => `${v >= 0 ? '+' : '−'}${Math.abs(Math.round(v * 100))} %`
const mix = (a: number[], b: number[], t: number) => a.map((v, i) => Math.round(v + (b[i] - v) * Math.min(1, Math.max(0, t))))
const BLUE = [40, 110, 220], RED = [215, 50, 40], WHITE = [255, 255, 255], INK = [25, 25, 25]

/** Grey image of a coverage buffer. */
const grey = (data: Float32Array, w: number, h: number): Img => {
  const rgb = new Uint8Array(w * h * 3)
  for (let i = 0; i < w * h; i++) rgb.fill(Math.round(255 * (1 - Math.min(1, data[i]))), i * 3, i * 3 + 3)
  return { w, h, rgb }
}

/**
 * The sample line with each glyph's cell tinted by its perceived density (reading PSF, inside its band)
 * against the median of its case in the line: blue lighter, red darker, full colour at ±25 %.
 */
const heatmap = (font: PerceptFont, line: string) => {
  const m = runMap(font, line, 12, 30)
  const { w, h, x0, y1, scale } = m.grid
  const chars = [...line].filter((ch) => font.byChar.has(ch))
  const cols = (a: number, b: number) => [Math.max(0, Math.round((a - x0) * scale)), Math.min(w, Math.round((b - x0) * scale))]
  const cells = m.cells.map(([a, b], i) => {
    const ch = chars[i]
    const kind = /\p{Ll}/u.test(ch) ? 'lower' : /[\p{Lu}\p{N}]/u.test(ch) ? 'upper' : null
    const top = kind === 'lower' ? font.xBand[1] : font.capBand[1]
    const [c0, c1] = cols(a, b)
    const r0 = Math.round((y1 - top) * scale), r1 = Math.round(y1 * scale)
    let sum = 0
    for (let r = r0; r < r1; r++) for (let c = c0; c < c1; c++) sum += m.read[r * w + c]
    return { kind, c0, c1, d: c1 > c0 ? sum / ((c1 - c0) * (r1 - r0)) : 0 }
  })
  const med = (k: string) => {
    const ds = cells.filter((c) => c.kind === k).map((c) => c.d).sort((a, b) => a - b)
    return ds[ds.length >> 1] || 1
  }
  const ref = { lower: med('lower'), upper: med('upper') }
  const tint = new Float32Array(w)
  const hue = new Int8Array(w)
  for (const c of cells) {
    if (!c.kind) continue
    const dev = c.d / ref[c.kind as 'lower' | 'upper'] - 1
    for (let x = c.c0; x < c.c1; x++) (tint[x] = Math.min(1, Math.abs(dev) / 0.25)), (hue[x] = dev < 0 ? -1 : 1)
  }
  const rgb = new Uint8Array(w * h * 3)
  for (let i = 0; i < w * h; i++) {
    const x = i % w
    const bg = mix(WHITE, hue[x] < 0 ? BLUE : RED, tint[x] * 0.55)
    rgb.set(mix(bg, INK, m.read[i]), i * 3)
  }
  return { w, h, rgb }
}

/** A pair as laid out (raw spacing when `kerned` is false) with its measured white tinted. */
const whiteTile = (font: PerceptFont, a: string, b: string, rows: { y: number; x0: number; x1: number }[], dev: number, kerned: boolean, ppem = 70) => {
  const { placed, width } = layoutText(font, a + b, kerned)
  const scale = ppem / 1000
  const [y0, y1] = [Math.max(font.inkY[0], -250), Math.min(font.inkY[1], font.capBand[1] + 250)]
  const grid = gridFor(Math.min(0, ...placed.map((q) => q.x + q.g.xMin)), Math.max(width, ...placed.map((q) => q.x + q.g.xMax)), y0, y1, scale, 3)
  const cov = new Float32Array(grid.w * grid.h)
  for (const q of placed) {
    const one = rasterize(q.g.contours, grid, q.x)
    for (let i = 0; i < cov.length; i++) cov[i] = Math.min(1, cov[i] + one[i])
  }
  const tint = new Float32Array(grid.w * grid.h)
  for (const r of rows) {
    const row = Math.floor((grid.y1 - r.y) * scale)
    if (row < 0 || row >= grid.h) continue
    for (let c = Math.max(0, Math.round((r.x0 - grid.x0) * scale)); c < Math.min(grid.w, Math.round((r.x1 - grid.x0) * scale)); c++) tint[row * grid.w + c] = 1
  }
  const rgb = new Uint8Array(grid.w * grid.h * 3)
  const hue = dev >= 0 ? BLUE : RED
  for (let i = 0; i < cov.length; i++) rgb.set(mix(mix(WHITE, hue, tint[i] * Math.min(0.75, 0.25 + Math.abs(dev))), INK, cov[i]), i * 3)
  return { w: grid.w, h: grid.h, rgb }
}

const W = 1240, PAD = 24
const parts: string[] = []
let y = PAD

const head = (s: string, sub?: string) => {
  y += 30
  parts.push(text(PAD, y, s, 18, '#111', 700))
  if (sub) parts.push(text(PAD + 9 * s.length + 30, y, sub, 12, '#777'))
  y += 12
}

parts.push(text(PAD, y + 22, `Percepción · ${p.meta.family}`, 26, '#111', 700))
parts.push(text(PAD, y + 44, `${p.id} · librería ${report.library} · rev ${p.rev} · masters: ${runs.map((r) => `${r.b.master.name} (${r.role === 'default' ? 'por defecto' : 'el más pesado'})`).join(', ')}`, 13, '#555'))
y += 56

// colour heatmaps
const words = COLOUR_SAMPLE.split(' ')
const cut = Math.ceil(words.length / 2)
const lines = [words.slice(0, cut).join(' '), words.slice(cut).join(' ')]
for (const r of runs) {
  head(`Color tipográfico · ${r.b.master.name}`, 'densidad percibida a 12 ppem en la banda de cada letra frente a la mediana de su caja en la línea · azul más clara · rojo más oscura (±25 %)')
  for (const line of lines) {
    const img = heatmap(r.font, line)
    const s = Math.min(1, (W - 2 * PAD) / img.w)
    parts.push(image(img, PAD, y, s))
    y += img.h * s + 4
  }
  const c = r.result.colour
  const letters = c.glyphs.filter((g) => g.group !== 'figure')
  const dark = [...letters].sort((a, b) => b.z - a.z).slice(0, 8).map((g) => `${g.char} ${pct(g.dev)}`).join('  ')
  const light = [...letters].sort((a, b) => a.z - b.z).slice(0, 8).map((g) => `${g.char} ${pct(g.dev)}`).join('  ')
  const groups = c.groups.map((g) => `${g.group} σ/μ ${(g.cv * 100).toFixed(1)} %`).join(' · ')
  y += 14
  parts.push(text(PAD, y, `Más oscuros: ${dark}    Más claros: ${light}    (${groups})`, 12, '#333'))
  y += 16
  const out = c.outliers.slice(0, 10).map((g) => `${g.char} (z ${g.z}, pico z ${g.peakZ})`).join('  ')
  parts.push(text(PAD, y, `Atípicos |z| ≥ ${OUTLIER_Z}: ${out || 'ninguno'}`, 12, '#333'))
  y += 16
  parts.push(text(PAD, y, `Marcas atípicas: ${c.markOutliers.join(' ') || 'ninguna'}    Marca más oscura: ${c.marks[0] ? `${c.marks[0].char} (pico z ${c.marks[0].peakZ})` : '—'}`, 12, '#333'))
  y += 6
}

// confusion: 12 worst pairs at 12 ppem, default master
{
  const r = runs[0]
  const at12 = r.result.confusion.sizes.find((s) => s.size === 12)!
  head(`Confusión · ${r.b.master.name} · 12 ppem`, 'NCC de siluetas desenfocadas (vistazo, σ ≈ 0.94 px CSS); a 12 ppem el rango es solo NCC, la forma se muestra')
  const tiles = at12.top.slice(0, 12)
  const cols = 4, tw = (W - 2 * PAD) / cols
  let rowH = 0
  tiles.forEach((t, i) => {
    const a = silhouette(r.font, t.a, 12), b = silhouette(r.font, t.b, 12)
    const x = PAD + (i % cols) * tw, yy = y + 8 + Math.floor(i / cols) * (a.h + 30)
    parts.push(image(grey(a.img, a.w, a.h), x, yy), image(grey(b.img, b.w, b.h), x + a.w + 6, yy))
    parts.push(text(x + a.w + b.w + 16, yy + a.h / 2, `${t.a} / ${t.b}`, 15, '#111', 700), text(x + a.w + b.w + 16, yy + a.h / 2 + 17, `NCC ${t.score.toFixed(3)} · forma ${t.shape.toFixed(2)} · #${t.rank}`, 12, '#555'))
    rowH = a.h + 30
  })
  y += 8 + Math.ceil(tiles.length / cols) * rowH
  const fmtDoc = (size: number) => {
    const s = r.result.confusion.sizes.find((q) => q.size === size)!
    return s.documented.map((d) => (d.status === 'ok' ? `${d.a}/${d.b} #${d.rank}` : `${d.a}/${d.b} ${d.status === 'same-glyph' ? '=' : '∅'}`)).join('  ')
  }
  parts.push(text(PAD, y, `Documentados (rango entre ${at12.pairs} pares) a 12 ppem: ${fmtDoc(12)}`, 12, '#333'))
  y += 16
  parts.push(text(PAD, y, `A 48 px: ${fmtDoc(48)}`, 12, '#333'))
  y += 16
  const top48 = r.result.confusion.sizes.find((s) => s.size === 48)!.top.slice(0, 9).map((t) => `${t.a}/${t.b} ${t.score.toFixed(2)}·${t.shape.toFixed(2)}`).join('  ')
  parts.push(text(PAD, y, `Peores a 48 px (rango por NCC y construcción; NCC·forma): ${top48}`, 12, '#333'))
  y += 6
}

// perceived white: the most deviant sides against the control glyphs
{
  const r = runs[0]
  const wr = r.result.white
  head(`Blanco percibido · ${r.b.master.name}`, `blanco desenfocado entre letras dentro de la banda (profundidad ${WHITE_DEPTH * 100} % de x), frente a nn/oo y HH/OO · azul sobra · rojo falta`)
  const ctl = wr.controls.map((c) => `${c.pair} ${c.white} u (${c.dev === null ? '—' : pct(c.dev)})`).join('  ')
  parts.push(text(PAD, y + 8, `Controles: ${ctl}    ruido = ${wr.noise === null ? '—' : `${(wr.noise * 100).toFixed(1)} %`}    referencias x ${wr.reference.x} u, mayúsculas ${wr.reference.cap} u`, 12, '#333'))
  y += 16
  if (!wr.reliable) {
    const why = wr.noise === null
      ? 'sin blanco entre los controles: la tinta exterior (zarcillos) alcanza a la vecina en cada fila de la banda'
      : `los pares de control discrepan ${(wr.noise * 100).toFixed(0)} % (≥ ${UNRELIABLE_NOISE * 100} %)`
    parts.push(text(PAD, y + 10, `Medida no fiable aquí: ${why}.`, 13, '#b03020', 700))
    y += 18
  }
  const sides = wr.reliable ? wr.sides.slice(0, 8) : []
  const cols = 4, tw = (W - 2 * PAD) / cols
  let rowH = 0
  sides.forEach((s, i) => {
    const c = s.band === 'x' ? 'n' : 'H'
    const [a, b] = s.side === 'left' ? [c, s.glyph] : [s.glyph, c]
    const img = whiteTile(r.font, a, b, wr.region(a, b, true), s.dev, true)
    const x = PAD + (i % cols) * tw, yy = y + 6 + Math.floor(i / cols) * (img.h + 12)
    parts.push(image(img, x, yy))
    parts.push(text(x + img.w + 10, yy + img.h / 2 - 4, `${s.side === 'left' ? '|' : ''}${s.glyph}${s.side === 'right' ? '|' : ''}  ${pct(s.dev)}`, 15, '#111', 700))
    parts.push(text(x + img.w + 10, yy + img.h / 2 + 13, `z ${s.z} · sin kern ${pct(s.devRaw)}`, 12, '#555'))
    rowH = img.h + 12
  })
  y += 10 + Math.ceil(sides.length / cols) * rowH
  if (wr.reliable) parts.push(text(PAD, y, `Pares atípicos (con kerning, ${wr.pairOutliers} de ${wr.pairCount} con |z| ≥ ${OUTLIER_Z}): ${wr.pairs.slice(0, 12).map((q) => `${q.pair} ${pct(q.dev)}`).join('  ')}`, 12, '#333'))
  y += 6
}

// counters
{
  head('Contraformas', `punto más claro de cada contraforma cerrada bajo la PSF de lectura; < ${CLOSED} se lee como tinta`)
  for (const r of runs) {
    const c = r.result.colour
    y += 8
    const line = Object.entries(c.closed).map(([size, cs]) => `${size} ppem: ${cs.length ? cs.join(' ') : 'ninguna'}`).join('    ')
    const worst = c.counters.slice(0, 6).map((q) => `${q.char} ${Object.values(q.lightest).map((v) => v?.toFixed(2)).join('/')}`).join('  ')
    parts.push(text(PAD, y, `${r.b.master.name} — cerradas a ${line}    más cerradas (9/12 ppem): ${worst}`, 12, '#333'))
    y += 6
    const closed = [...new Set(Object.values(c.closed).flat())].slice(0, 14)
    if (closed.length) {
      let x = PAD
      const tiles = closed.map((ch) => silhouette(r.font, ch, 12, 'reading'))
      for (const t of tiles) {
        parts.push(image(grey(t.img, t.w, t.h), x, y + 4))
        x += t.w + 6
      }
      y += tiles[0].h + 8
    }
  }
}

// marks across weights
if (marks) {
  head(`Marcas entre pesos · ${runs[0].b.master.name} → ${runs[1].b.master.name}`, `IoU de cada pieza engrosada (1 = misma forma) · relleno ≥ ${MIN_FILL}: se empasta`)
  y += 8
  const items = marks.types.map((t) => `${t.type} ${t.iou.toFixed(2)}${t.fill >= 0 ? '+' : ''}${t.fill.toFixed(2)}${t.merged ? ' (se unen)' : t.filled ? ' (se empasta)' : ''}`)
  for (let i = 0; i < items.length; i += 7) {
    parts.push(text(PAD, y, items.slice(i, i + 7).join('  ·  '), 12, '#333'))
    y += 16
  }
  parts.push(text(PAD, y, `Atípicas: ${marks.outliers.join(' ') || 'ninguna'}`, 12, marks.outliers.length ? '#b03020' : '#333', marks.outliers.length ? 700 : 400))
  y += 6
} else if (runs.length > 1) {
  head('Marcas entre pesos', 'no se comparan en una familia orgánica: el ornamento crece y se ramifica con el peso por diseño')
}

y += 20
const sig = (['reading', 'glance', 'squint'] as const).map((v) => `${v} σ ${eyeSigma(v).toFixed(2)} px CSS (${VIEWINGS[v].note})`).join(' · ')
parts.push(text(PAD, y, `Modelo: ${sig}.`, 10, '#888'))
parts.push(text(PAD, y + 14, `Atípico: |z| robusto (MAD) ≥ ${OUTLIER_Z}. Picos de color con squint (σ ≈ 1.9 px CSS). Contornos medidos: ${runs.map((r) => `${r.b.master.name} ${r.result.outlines}`).join(', ')}.`, 10, '#888'))
y += PAD + 14

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${Math.ceil(y)}"><rect width="100%" height="100%" fill="#fff"/>${parts.join('')}</svg>`
const png = new Resvg(svg, { font: { loadSystemFonts: true } }).render().asPng()
await Bun.write(`${ROOT}/propuestas/percepcion-${id}.png`, png)
console.log('wrote', `propuestas/percepcion-${id}.png`, `${(png.length / 1024).toFixed(0)} KB`)
