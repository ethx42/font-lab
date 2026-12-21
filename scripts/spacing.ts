// Equilibrio de blancos (Fase 2): the solver's proposals for a project, before and after, as the designer would review them.
// bun scripts/spacing.ts <projectId> [--pnum] [--no-png]
// → out/spacing/<id>.json and propuestas/espaciado-<id>.png (every master; nothing is written to the project)
// --pnum: the proportional figures (pnum alternates, as text set with the feature on) instead of the tabular ones → <id>-pnum
import { deflateSync } from 'node:zlib'
import { mkdir } from 'node:fs/promises'
import { Resvg } from '@resvg/resvg-js'
import {
  type Project, type PerceptFont, type SideSolution, applySpacing, buildForChecks, fontForMaster, glyphDefs, gridFor, layoutText, measureBody, perceivedWhite, renderPlaced, solveSpacing, withPnum, OUTLIER_Z,
} from '@lab/engine'

const ROOT = `${import.meta.dir}/..`
const id = process.argv[2]
if (!id) throw new Error('usage: bun scripts/spacing.ts <projectId> [--pnum] [--no-png]')
const p: Project = await Bun.file(`${ROOT}/projects/${id}/project.json`).json()
const figures = process.argv.includes('--pnum') ? 'proportional' : 'tabular'
const tag = figures === 'proportional' ? `${id}-pnum` : id

const t0 = performance.now()
const sol = solveSpacing(p, { figures })
const ms = Math.round(performance.now() - t0)
const after = applySpacing(p, sol)
const body = measureBody(p)
const defs = glyphDefs(p.charset, p.library)
const fonts = (q: Project) => buildForChecks(q).map((b) => ({ id: b.master.id, name: b.master.name, font: fontForMaster(q, figures === 'proportional' ? { ...b, glyphs: withPnum(b.glyphs, defs) } : b) }))
const before = fonts(p), solved = fonts(after)
const white = (fs: typeof before) => fs.map((f) => perceivedWhite(f.font, { body }))
const wBefore = white(before), wAfter = white(solved)
const outliers = (w: ReturnType<typeof perceivedWhite>) => w.sides.filter((s) => Math.abs(s.z ?? 0) >= OUTLIER_Z || Math.abs(s.zRaw ?? 0) >= OUTLIER_Z).map((s) => label({ char: s.glyph, side: s.side }))

const label = (s: { glyph?: string; char: string; side: string }) => `${s.side === 'left' ? '|' : ''}${s.char}${s.side === 'right' ? '|' : ''}`
const report = {
  project: p.id,
  rev: p.rev,
  figures,
  ms,
  masters: sol.masters,
  groups: sol.groups.map(({ id, title, glyphs, edits, rationale }) => ({ id, title, glyphs, edits, rationale })),
  blocked: sol.blocked.map((s) => ({ side: label(s), solved: s.solved, limitPair: s.limitPair })),
  centring: sol.centring,
  outliers: before.map((f, i) => ({ master: f.id, before: outliers(wBefore[i]), after: outliers(wAfter[i]) })),
}
await mkdir(`${ROOT}/out/spacing`, { recursive: true })
await Bun.write(`${ROOT}/out/spacing/${tag}.json`, JSON.stringify(report, null, 1))
console.log('wrote', `out/spacing/${tag}.json`, `(solve ${ms} ms)`)
if (process.argv.includes('--no-png')) process.exit(0)

// ---------- PNG ----------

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
/** Grey PNG of a coverage buffer. */
const greyPng = (data: Float32Array, w: number, h: number) => {
  const raw = new Uint8Array(h * (w + 1))
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) raw[y * (w + 1) + 1 + x] = Math.round(255 * (1 - Math.min(1, data[y * w + x])))
  const ihdr = new Uint8Array(13)
  new DataView(ihdr.buffer).setUint32(0, w)
  new DataView(ihdr.buffer).setUint32(4, h)
  ihdr.set([8, 0, 0, 0, 0], 8)
  return Buffer.concat([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', new Uint8Array())])
}
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)
const text = (x: number, y: number, s: string, size = 13, fill = '#222', weight = 400) =>
  `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${fill}" font-family="Helvetica, Arial, sans-serif">${esc(s)}</text>`
const pct = (v: number | null) => (v === null ? '—' : `${v >= 0 ? '+' : '−'}${Math.abs(Math.round(v * 100))} %`)

const W = 1240, PAD = 24, LABEL = 128
const parts: string[] = []
let y = PAD
const head = (s: string, sub?: string) => {
  y += 30
  parts.push(text(PAD, y, s, 18, '#111', 700))
  if (sub) parts.push(text(PAD, y + 17, sub, 12, '#777'))
  y += sub ? 26 : 12
}
/** One line of text set by the engine (kerned) before and after, at one scale: `em` px per em or less, to fit the width left after the label. */
const pair = (a: PerceptFont, b: PerceptFont, s: string, em: number, name: string) => {
  const runs = [a, b].map((f) => ({ f, ...layoutText(f, s, true) }))
  const scale = Math.min(em / 1000, (W - 2 * PAD - LABEL) / (Math.max(...runs.map((r) => r.width)) + 80))
  for (const [i, r] of runs.entries()) {
    const grid = gridFor(-40, r.width + 40, r.f.inkY[0] - 30, r.f.inkY[1] + 30, scale, 2)
    const img = renderPlaced(r.placed, grid)
    parts.push(text(PAD, y + grid.h / 2 + 4, `${name} · ${i ? 'después' : 'antes'}`, 12, i ? '#2a62c9' : '#222', 600))
    parts.push(`<image x="${PAD + LABEL}" y="${y}" width="${grid.w}" height="${grid.h}" href="data:image/png;base64,${greyPng(img, grid.w, grid.h).toString('base64')}"/>`)
    y += grid.h + 2
  }
}
const rule = () => {
  parts.push(`<rect x="${PAD}" y="${y + 3}" width="${W - 2 * PAD}" height="1" fill="#ddd"/>`)
  y += 8
}

const moved = sol.groups.flatMap((g) => g.sides)
parts.push(text(PAD, y + 22, `Equilibrio de blancos · ${p.meta.family}`, 26, '#111', 700))
parts.push(text(PAD, y + 44, `${p.id} · rev ${p.rev} · ${sol.groups.length} propuestas (${moved.length} lados), ${sol.blocked.length} lados bloqueados · solver ${(ms / 1000).toFixed(1)} s · nada escrito en el proyecto`, 13, '#555'))
y += 56

head('Texto real · antes / después', 'cada máster con su kerning automático recalculado; etiqueta azul = con las propuestas aplicadas')
const SAMPLE = ['El jefe de Guadalajara bajó al jardín: ojalá Søren y Jørgen jueguen al ajedrez.', 'GUSTAVO GÓMEZ · JØRGEN · 1971 · fijó la hoja junto a la bujía']
for (const [i, f] of before.entries()) {
  for (const s of SAMPLE) pair(f.font, solved[i].font, s, 30, f.name)
  rule()
}

head('Pares problema', `j (gancho), f (capucha), G, ø/Ø (barra), ${figures === 'proportional' ? 'cifras proporcionales (pnum, sus propios márgenes)' : 'cifras tabulares (la celda no cambia: solo se mueve la tinta dentro de ella)'}`)
const PAIRS = ['nnjnn ojo gj qj jj  nfn fh fl', 'HGH OGO nøn oøo HØH H1H', '0101 0303 1171 2013 1977']
for (const [i, f] of before.entries()) {
  for (const s of PAIRS) pair(f.font, solved[i].font, s, 54, f.name)
  rule()
}

const cal = sol.masters[0]?.calibration
head('Deltas de percepción', `blanco percibido del lado frente a ${cal ? `su objetivo calibrado (${cal}: lados rectos y redondos como su control n o / H O, abiertos más blancos)` : 'los pares de control'} (sin kerning → con kerning), z robusto; atípico |z| ≥ ${OUTLIER_Z}${cal ? ' frente al objetivo y frente a los pares de control' : ''}`)
y += 14
const colW = (W - 2 * PAD - 330) / sol.masters.length
const row = (cells: string[], bold = false, fill = '#222') => {
  parts.push(text(PAD, y, cells[0], 12, fill, bold ? 700 : 400))
  parts.push(text(PAD + 110, y, cells[1], 12, fill, bold ? 700 : 400))
  cells.slice(2).forEach((c, i) => parts.push(text(PAD + 330 + i * colW, y, c, 12, fill, bold ? 700 : 400)))
  y += 17
}
row(['lado', 'movimiento', ...sol.masters.map((m) => `${m.id} (control ±${m.spread.x} u x, ±${m.spread.cap} u caps)`)], true, '#555')
const side = (s: SideSolution) =>
  row([
    label(s),
    s.status === 'blocked' ? `bloqueado (pide ${Math.round(s.solved)} u)` : `${s.side === 'left' ? 'lsb' : 'rsb'} ${s.delta}${(s.centred ? !!s.limitPair : s.delta !== Math.round(s.solved)) ? ` de ${Math.round(s.solved)} u` : ' u'}`,
    ...s.perMaster.map((m, i) => {
      const a = s.after[i]
      return a ? `${pct(m.dev)} → ${pct(a.dev)}  (${pct(m.devKerned)} → ${pct(a.devKerned)})  resto ${a.residual > 0 ? '+' : ''}${Math.round(a.residual)} u` : `${pct(m.dev)} (${pct(m.devKerned)}) z ${m.z}`
    }),
  ], false, s.status === 'blocked' ? '#a33' : '#222')
for (const s of moved) side(s)
for (const s of sol.blocked) side(s)
y += 4
for (const s of sol.blocked) {
  parts.push(text(PAD, y, `${label(s)} bloqueado: acercarlo lo que pide el blanco pega ${s.limitPair?.replace(' (other side)', ' (por el otro lado)')} aun con el kerning automático; el problema es la parte que sobresale (gancho, capucha, barra), no el espaciado.`, 12, '#a33'))
  y += 17
}
y += 6
row(['lados atípicos', 'antes → después', ...before.map((_, i) => `${outliers(wBefore[i]).join(' ')} → ${outliers(wAfter[i]).join(' ') || 'ninguno'}`)], true)
if (sol.centring.length) {
  y += 6
  row(['cifras tabulares', 'centrado óptico', ...sol.masters.map(() => '')], true, '#555')
  y -= 17
  const offs = sol.centring.filter((c) => c.perMaster.some((m) => Math.abs(m.offset ?? 0) >= 5))
  parts.push(text(PAD + 330, y, offs.map((c) => `${c.char} ${c.perMaster.map((m) => (m.offset === null ? '—' : Math.round(m.offset))).join('/')} u`).join('   '), 12, '#222'))
  y += 17
  parts.push(text(PAD, y, 'Unidades para mover la tinta a la derecha dentro de la celda fija. Pasada la banda muerta, el solver lo propone como lsb +o / rsb −o: el avance no cambia, el motor solo mueve la tinta.', 11, '#777'))
  y += 16
}

y += 16
parts.push(text(PAD, y, `Blanco percibido a 12 ppem, distancia de lectura (σ 0.47 px CSS), banda de ${Math.round(0.15 * 100)} % de la altura x; un solo delta por lado para todos los másteres (pesos 1/σ² del control); los controles n o H O 0 no se mueven.`, 10, '#888'))
parts.push(text(PAD, y + 14, 'Holgura: ningún par con una letra básica de su caja puede quedar a menos de 0.15 × el blanco de control (o más cerca de lo que ya estaba) en toda la altura, después del kerning automático.', 10, '#888'))
y += PAD + 14

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${Math.ceil(y)}"><rect width="100%" height="100%" fill="#fff"/>${parts.join('')}</svg>`
const png = new Resvg(svg, { font: { loadSystemFonts: true } }).render().asPng()
await Bun.write(`${ROOT}/propuestas/espaciado-${tag}.png`, png)
console.log('wrote', `propuestas/espaciado-${tag}.png`, `${(png.length / 1024).toFixed(0)} KB`)
