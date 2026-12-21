// Cubierta (elastic library) proofs + release.
// bun scripts/cubierta.ts alfabeto | sistema | zoom A M Ñ | check | build
import { Resvg } from '@resvg/resvg-js'
import { contoursToSvgPath, type Glyph } from '@lab/engine'
import { CUBIERTA_AXES, CUBIERTA_DEFAULTS, type CubiertaParams, cubiertaGlyphs, cubiertaIR, setText } from '../packages/engine/src/styles/elastic'

const OUT = `${import.meta.dir}/../out`
const args = process.argv.slice(2)

const png = async (file: string, svg: string, width: number) => {
  await Bun.write(`${OUT}/${file}`, new Resvg(svg, { fitTo: { mode: 'width', value: width }, font: { loadSystemFonts: true } }).render().asPng())
  console.log('wrote', `${OUT}/${file}`)
}
const glyphPath = (g: Glyph, x: number, y: number, s: number) => `<path transform="translate(${x} ${y}) scale(${s} ${-s})" d="${contoursToSvgPath(g.contours)}"/>`
const P = (over: Partial<CubiertaParams>): CubiertaParams => ({ ...CUBIERTA_DEFAULTS, ...over })

/** One line of text set with the font's own rules; returns svg + size at scale s. */
const line = (text: string, p: CubiertaParams, opts: { calt?: boolean; ss01?: boolean }) => {
  const t = setText(text, p, opts)
  const gs = t.placed.map((q) => t.glyphs.get(q.name)!)
  const top = Math.max(...gs.map((g) => g.yMax)), bottom = Math.min(0, ...gs.map((g) => g.yMin))
  const svg = (x: number, base: number, s: number) => t.placed.map((q) => glyphPath(t.glyphs.get(q.name)!, x + q.x * s, base, s)).join('')
  return { svg, width: t.width, top, bottom }
}

const alfabeto = async () => {
  const p = CUBIERTA_DEFAULTS
  const gs = cubiertaGlyphs(p)
  const cols = 14, cw = 1150, chh = 1700, s = 0.11
  const base = 1350
  const cells = gs.map((g, i) => {
    const cx = (i % cols) * cw, cy = Math.floor(i / cols) * chh
    const ox = (cw - g.advance) / 2
    const guides = [0, p.height * p.floor, p.height].map((y, k) => `<line x1="${cx * s}" x2="${(cx + cw - 40) * s}" y1="${(cy + base - y) * s}" y2="${(cy + base - y) * s}" stroke="${['#555', '#333', '#444'][k]}" stroke-width="0.6"/>`).join('')
    const adv = `<rect x="${(cx + ox) * s}" y="${(cy + 120) * s}" width="${g.advance * s}" height="${(base - 120 + 260) * s}" fill="none" stroke="#2a2a2a" stroke-width="0.6"/>`
    return `${guides}${adv}<g fill="#fff">${glyphPath(g, (cx + ox) * s, (cy + base) * s, s)}</g><text x="${(cx + 30) * s}" y="${(cy + chh - 60) * s}" font-size="9" font-family="Helvetica" fill="#888">${g.name.replace('&', '&amp;')}</text>`
  })
  const W = cols * cw * s, H = Math.ceil(gs.length / cols) * chh * s + 10
  await png('cubierta-alfabeto.png', `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="100%" height="100%" fill="#000"/>${cells.join('')}</svg>`, 2400)
}

type Row = { text: string; p: Partial<CubiertaParams>; ss01?: boolean; calt?: boolean; note: string }
const ROWS: Row[] = [
  { text: 'MAÑANA', p: {}, ss01: true, note: 'WDTH 100  HGHT 700  ROOF 50  CALT SS01' },
  { text: 'MUSEO', p: { width: 1.3, height: 1000, pitch: 1 }, note: 'WDTH 130  HGHT 1000  ROOF 100  CALT' },
  { text: 'CASA', p: { width: 2, height: 480, pitch: 0 }, ss01: true, note: 'WDTH 200  HGHT 480  ROOF 0  CALT SS01' },
  { text: 'ARQUITECTURA', p: { width: 0.62, height: 860, pitch: 0.8 }, ss01: true, note: 'WDTH 62  HGHT 860  ROOF 80  CALT SS01' },
  { text: 'AÑO', p: { width: 2, height: 560, pitch: 0.9 }, ss01: true, note: 'WDTH 200  HGHT 560  ROOF 90  CALT SS01' },
  { text: '¿DÓNDE?', p: { width: 1.1, height: 700, pitch: 0.4 }, ss01: true, note: 'WDTH 110  HGHT 700  ROOF 40  CALT SS01' },
  { text: 'PINGÜINO', p: { width: 0.95, height: 760, pitch: 0.7, peak: 1 }, ss01: true, note: 'WDTH 95  HGHT 760  ROOF 70  ASIMETRIA 1  CALT SS01' },
]

/** Fit a line to `inner` px with a constant drawn line weight `lw` px (the stroke is solved per row, like a monoline logotype system). */
const fitted = (text: string, p: CubiertaParams, opts: { calt?: boolean; ss01?: boolean }, inner: number, lw: number) => {
  let q = p, l = line(text, q, opts)
  for (let i = 0; i < 4; i++) {
    q = { ...q, stroke: Math.max(6, (lw * l.width) / inner) }
    l = line(text, q, opts)
  }
  return { l, s: inner / l.width }
}

const sistema = async () => {
  const W = 2000, margin = 120, inner = W - margin * 2, LW = 6.5
  const small = (txt: string, x: number, yy: number, size: number, fill = '#8c8c8c') => {
    const l = line(txt, P({ width: 1.1, height: 700, pitch: 0, stroke: (1.6 * 700) / size }), { calt: false })
    return `<g fill="${fill}">${l.svg(x, yy, size / 700)}</g>`
  }
  let y = margin
  const parts: string[] = [small('CUBIERTA', margin, y + 30, 30, '#fff'), small('SISTEMA TIPOGRAFICO ELASTICO  MONOLINEAL  ES', margin + 330, y + 30, 30)]
  y += 110
  for (const r of ROWS) {
    const { l, s } = fitted(r.text, P(r.p), { calt: r.calt ?? true, ss01: r.ss01 }, inner, LW)
    const base = y + l.top * s
    parts.push(`<g fill="#fff">${l.svg(margin, base, s)}</g>`)
    parts.push(small(r.note, margin, base + 52, 16))
    y = base + 52 + 64
  }
  parts.push(`<line x1="${margin}" x2="${W - margin}" y1="${y}" y2="${y}" stroke="#3a3a3a" stroke-width="2"/>`)
  y += 70
  parts.push(small('ABCDEFGHIJKLMNÑOPQRSTUVWXYZ ÁÉÍÓÚÜ 0123456789 .,:;!¡?¿-«»\'"&@€', margin, y, 30, '#fff'))
  const H = y + margin - 20
  await png('cubierta-sistema.png', `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="100%" height="100%" fill="#000"/>${parts.join('')}</svg>`, W)
}

const zoom = async () => {
  const over = args[1]?.startsWith('{') ? JSON.parse(args[1]) : {}
  const names = args.slice(over && args[1]?.startsWith('{') ? 2 : 1)
  const p = P(over)
  const gs = cubiertaGlyphs(p, new Set(names))
  let x = 0
  const body = gs.map((g) => {
    const pts = g.contours.flatMap((ct) => ct.flatMap((sg) => (sg.kind === 'C' ? [[sg.p0, 1], [sg.c1, 0], [sg.c2, 0]] : [[sg.p0, 1]]) as [{ x: number; y: number }, number][]))
    const dots = pts.map(([q, on]) => `<circle cx="${q.x + x}" cy="${q.y}" r="${on ? 5 : 3}" fill="${on ? '#e33' : '#39f'}"/>`).join('')
    const out = `<path transform="translate(${x} 0)" d="${contoursToSvgPath(g.contours)}" fill="#0003" stroke="#111" stroke-width="2"/>${dots}<rect x="${x}" y="-250" width="${g.advance}" height="1800" fill="none" stroke="#ccc"/>`
    x += g.advance + 60
    return out
  }).join('')
  const top = 1500, H = top + 300
  await png('cubierta-zoom.png', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-50 0 ${x + 100} ${H}" width="${x + 100}" height="${H}"><rect x="-50" width="${x + 100}" height="${H}" fill="#fff"/><g transform="translate(0 ${top}) scale(1 -1)">${body}</g></svg>`, Math.min(2400, Math.round((x + 100) * 1.2)))
}

/** Interpolation compatibility across the master grid: same segment structure and contour direction everywhere. */
const check = () => {
  const ir = cubiertaIR({ variable: true })
  const sig = (cs: unknown[][]) => cs.map((c) => c.slice(1).map((s) => (s as unknown[])[0]).join('')).join('|')
  const ref = ir.masters.find((m) => m.name === 'Regular')!
  const errs: string[] = []
  const area = (c: unknown[]) => {
    const q = [c[0] as number[], ...c.slice(1).map((sg) => (sg as number[]).slice(-2))]
    return q.reduce((a, p, k) => a + p[0] * q[(k + 1) % q.length][1] - q[(k + 1) % q.length][0] * p[1], 0)
  }
  for (const m of ir.masters)
    for (const [n, g] of Object.entries(m.glyphs)) {
      const r = ref.glyphs[n]
      if (sig(g.contours) !== sig(r.contours)) errs.push(`topology ${n} @ ${m.name}`)
      g.contours.forEach((c, i) => {
        if (Math.sign(area(c)) !== Math.sign(area(r.contours[i]))) errs.push(`direction ${n}#${i} @ ${m.name}`)
      })
      if (g.contours.flat(2).some((v) => typeof v === 'number' && !Number.isFinite(v))) errs.push(`non-finite ${n} @ ${m.name}`)
    }
  console.log(errs.length ? `CHECK ${errs.length} issues\n${[...new Set(errs)].slice(0, 60).join('\n')}` : `CHECK ok: ${ir.masters.length} masters × ${ir.glyphOrder.length} glyphs compatible`)
}

const worker = async (reqs: { cmd: string; payload: unknown }[]) => {
  const proc = Bun.spawn(['uv', 'run', 'python', '-u', '-m', 'fontlab.worker'], { cwd: `${import.meta.dir}/../pipeline`, stdin: 'pipe', stdout: 'pipe', stderr: 'inherit' })
  proc.stdin.write(reqs.map((r, i) => JSON.stringify({ id: i, ...r })).join('\n') + '\n')
  proc.stdin.end()
  return (await new Response(proc.stdout).text()).trim().split('\n').map((l) => JSON.parse(l))
}

const build = async () => {
  const dir = `${OUT}/cubierta`
  const t0 = performance.now()
  const statics = cubiertaIR({ variable: false }), vf = cubiertaIR({ variable: true })
  console.log(`IR ready in ${Math.round(performance.now() - t0)} ms (${vf.masters.length} masters, ${vf.glyphOrder.length} glyphs)`)
  await Bun.write(`${dir}/features.fea`, statics.features ?? '')
  const res = await worker([
    { cmd: 'build_release', payload: { ir: statics, outDir: `${dir}/release` } },
    { cmd: 'build_release', payload: { ir: vf, outDir: `${dir}/release-vf` } },
  ])
  for (const r of res) if (!r.ok) console.log('ERROR', r.error, r.trace)
  if (res.some((r) => !r.ok)) return
  const files = res.flatMap((r) => r.result.files as { name: string; path: string; bytes: number; kind: string }[])
  const keep = files.filter((f) => f.path.includes('/release/') || f.kind.startsWith('variable'))
  for (const f of keep) console.log(f.kind.padEnd(16), f.bytes, f.path)
  const qaPaths = keep.filter((f) => f.kind === 'ttf' || f.kind === 'variable-ttf').map((f) => f.path)
  const [qa] = await worker([{ cmd: 'qa', payload: { paths: qaPaths } }])
  if (!qa.ok) return console.log('QA ERROR', qa.error)
  for (const o of qa.result.ots) console.log('OTS', o.pass ? 'PASS' : 'FAIL', o.file, o.pass ? '' : o.message)
  for (const fb of qa.result.fontbakery) {
    console.log(`FB ${fb.group} ${fb.profile}`, JSON.stringify(fb.counts))
    for (const i of fb.issues) console.log(`  ${i.status} ${i.id}: ${i.title}${i.messages.length ? '\n     ' + i.messages.join('\n     ').slice(0, 700) : ''}`)
  }
  await Bun.write(`${dir}/qa.json`, JSON.stringify(qa.result, null, 2))
}

const cmd = args[0]
if (cmd === 'alfabeto') await alfabeto()
else if (cmd === 'sistema') await sistema()
else if (cmd === 'zoom') await zoom()
else if (cmd === 'check') check()
else if (cmd === 'build') await build()
else console.log('usage: bun scripts/cubierta.ts alfabeto|sistema|zoom|check|build', CUBIERTA_AXES.length)
