// The 16 glyphs with the lowest recognition margin at 48 px per font, from out/recognizer/results.json.
// bun scripts/recognizer/sheet.ts → propuestas/reconocedor-experimento.png
import { Resvg } from '@resvg/resvg-js'
import { CONTROL, ROOT, type FontResult, type SizeScore, loadFont, png } from './run'

const R: FontResult[] = await Bun.file(`${ROOT}/out/recognizer/results.json`).json()
const SIZE = 48, N = 16
const ctl = R.find((f) => f.project === CONTROL.project && f.masterId === CONTROL.master)
const at = (s: SizeScore[], size: number) => s.find((x) => x.size === size)!
const ctlMargin = (ch: string, size: number) => {
  const g = ctl?.glyphs.find((x) => x.char === ch)
  return g ? at(g.sizes, size).margin : null
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)
const text = (x: number, y: number, s: string, size = 12, fill = '#222', weight = 400, anchor = 'start', family = 'Helvetica, Arial, sans-serif') =>
  `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}" font-family="${family}">${esc(s)}</text>`
// readings in a monospace that tells l from I and 0 from O
const MONO = 'Menlo, monospace'
const num = (v: number) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(2)}`
const show = (s: string) => (s === ' ' ? '␣' : s)

const PAD = 24, LABEL = 190, TW = 92, TH = 150, GAP = 6
const W = PAD * 2 + LABEL + N * (TW + GAP)
const parts: string[] = []
let y = PAD + 24
parts.push(text(PAD, y, 'Reconocedor neuronal (macOS Vision, accurate) · los 16 glifos con menor margen a 48 px por fuente', 22, '#111', 700))
y += 22
parts.push(text(PAD, y, 'margen = conf(correcta) − conf(mejor incorrecta), media de 12 vistas: marcos Ra_aR, ka_ak (letras), 2_7, 47_74 (cifras) × 3 lienzos; mayúsculas = minúsculas.', 12, '#555'))
y += 16
parts.push(text(PAD, y, 'Cada casilla: el glifo, verdad → lectura más votada (≈ empate), las 2 lecturas con su conf, el margen a 48 px, Δ frente a Lab Sans Regular (mismo glifo) y el margen a 120 px. ∅ = no leído en ninguna vista.', 12, '#555'))
y += 18

for (const f of R) {
  const { font } = await loadFont(f.project, f.masterId)
  const rows = f.glyphs.map((g) => ({ g, s: at(g.sizes, SIZE), big: at(g.sizes, 120) }))
  const worst = [...rows].sort((a, b) => a.s.margin - b.s.margin || a.s.readRate - b.s.readRate).slice(0, N)
  const errs = rows.filter((r) => r.s.status === 'wrong' || r.s.status === 'unread').length
  const ties = rows.filter((r) => r.s.status === 'tie').length
  const unread = rows.filter((r) => r.s.status === 'unread').length
  const read = rows.reduce((a, r) => a + r.s.readRate, 0) / rows.length
  const errs120 = rows.filter((r) => r.big.status === 'wrong' || r.big.status === 'unread').length
  const top = y
  parts.push(`<rect x="${PAD}" y="${top}" width="${W - 2 * PAD}" height="${TH}" fill="#fafafa" stroke="#e4e4e4"/>`)
  parts.push(text(PAD + 10, top + 24, f.family, 16, '#111', 700))
  parts.push(text(PAD + 10, top + 42, `${f.master} · ${f.library}`, 12, '#444'))
  parts.push(text(PAD + 10, top + 66, `48 px: ${errs}/${rows.length} mal leídos`, 12, errs > rows.length / 4 ? '#c0392b' : '#222', 700))
  parts.push(text(PAD + 10, top + 82, `${ties} empates · ${unread} sin lectura`, 11, '#555'))
  parts.push(text(PAD + 10, top + 96, `vistas leídas ${Math.round(read * 100)} %`, 11, '#555'))
  parts.push(text(PAD + 10, top + 116, `120 px: ${errs120}/${rows.length} mal leídos`, 12, '#222'))
  worst.forEach(({ g, s, big }, i) => {
    const x = PAD + LABEL + i * (TW + GAP), bg = s.status === 'unread' ? '#ececec' : s.status === 'wrong' ? '#fbe3e0' : s.margin < 0.25 ? '#fdf1d8' : '#ffffff'
    parts.push(`<rect x="${x}" y="${top + 4}" width="${TW}" height="${TH - 8}" fill="${bg}" stroke="#ddd"/>`)
    const img = png(font, g.char, 56, 0.08, 'none')
    const k = Math.min(1, (TW - 8) / img.w, 62 / img.h)
    parts.push(`<image x="${x + (TW - img.w * k) / 2}" y="${top + 8}" width="${img.w * k}" height="${img.h * k}" href="data:image/png;base64,${img.png.toString('base64')}"/>`)
    const head = s.status === 'unread' ? `${g.char} → ∅` : s.status === 'wrong' ? `${g.char} → ${show(s.top[0].label)}` : s.status === 'tie' ? `${g.char} ≈ ${show(s.wrong!.label)}` : `${g.char} ✓`
    parts.push(text(x + TW / 2, top + 86, head, 14, s.status === 'wrong' ? '#c0392b' : '#111', 700, 'middle', MONO))
    const two = s.top.slice(0, 2).map((r) => `${show(r.label)} ${r.conf.toFixed(2).replace(/^0/, '')}`).join('  ')
    parts.push(text(x + TW / 2, top + 101, two || '—', 11, '#333', 400, 'middle', MONO))
    const d = ctlMargin(g.char, SIZE)
    parts.push(text(x + TW / 2, top + 117, `m ${num(s.margin)}${d === null || f === ctl ? '' : ` · Δ ${num(s.margin - d)}`}`, 11, s.margin < 0 ? '#c0392b' : '#222', 700, 'middle'))
    parts.push(text(x + TW / 2, top + 132, `120 px: ${big.status === 'unread' ? '∅' : num(big.margin)}`, 10, '#777', 400, 'middle'))
  })
  y += TH + 8
}
y += PAD - 8
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${y}"><rect width="${W}" height="${y}" fill="#fff"/>${parts.join('')}</svg>`
await Bun.write(`${ROOT}/propuestas/reconocedor-experimento.png`, new Resvg(svg).render().asPng())
console.log('wrote propuestas/reconocedor-experimento.png', W, '×', Math.round(y))
