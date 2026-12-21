// Visual proof + structural checks for the glyph library.
// bun scripts/proof.ts                 → all variants, grid sheets + text + extremes, plus checks
// bun scripts/proof.ts --v=Regular,Black --only=a,b,c --no-check
// bun scripts/proof.ts zoom '{"weight":165}' a b c   → outlines with on/off-curve points
// deep imports keep the proof independent of project-level modules
import { contoursToSvgPath, bounds, contourArea } from '../packages/engine/src/geometry'
import { DEFAULT_PARAMS, resolve, type Params } from '../packages/engine/src/params'
import { buildGlyphs, buildGlyph, type Glyph } from '../packages/engine/src/build'
import { GLYPHS, CHARSETS } from '../packages/engine/src/glyphs'
import type { GlyphDef } from '../packages/engine/src/glyphs/types'
import { Resvg } from '@resvg/resvg-js'

const OUT = `${import.meta.dir}/../out`
const args = process.argv.slice(2)
const opt = (k: string) => args.find((a) => a.startsWith(`--${k}=`))?.split('=')[1]

const VARIANTS: [string, Partial<Params>][] = [
  ['Regular', {}],
  ['Light', { weight: 42 }],
  ['Black', { weight: 165, width: 1.08 }],
  ['Slab', { serif: 'slab' }],
  ['Humanist', { stress: -15, contrast: 0.4 }],
]
const EXTREMES: [string, Partial<Params>][] = [
  ['squareness 0.9', { squareness: 0.9 }],
  ['width 0.8 weight 150', { width: 0.8, weight: 150 }],
  ['width 1.25 light', { width: 1.25, weight: 45 }],
  ['slant 12', { slant: 12 }],
  ['contrast 0.5', { contrast: 0.5 }],
  ['round terminals bold', { terminal: 'round', weight: 130 }],
  ['aperture 1 cut 0', { aperture: 1, terminalCut: 0 }],
  ['aperture 0 cut 1', { aperture: 0, terminalCut: 1 }],
  ['slab black', { serif: 'slab', weight: 160, serifLength: 0.8 }],
]
const TEXTS = ['Hamburgefonstiv adhesion HOFKVWXYZ', 'La cigüeña tocaba el saxofón ¿Qué? ¡Ñandú!', '0123456789 €$£¥¢ @&%#', 'Žluťoučký kůň úpěl ďábelské ódy. Łódź Śląsk', 'ÆØÅ æøå Œœ ß þÞ ðÐ “quotes” «guillemets» (a+b=c)', 'Înșir-te ȘȚ șț ← ↑ → ↓ ↔ +−= ∆Δ AΔV HΔH']

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
const charset = new Set(CHARSETS['latin-core'])
const defs = GLYPHS.filter((d) => charset.has(d.name))
const byUni = (gs: Glyph[]) => new Map(gs.filter((g) => g.unicode !== null).map((g) => [g.unicode!, g]))

const png = async (file: string, svg: string, width: number) => {
  await Bun.write(`${OUT}/${file}`, new Resvg(svg, { fitTo: { mode: 'width', value: width }, font: { loadSystemFonts: true } }).render().asPng())
  console.log('wrote', `${OUT}/${file}`)
}

const gridSheets = async (label: string, p: Params, list: GlyphDef[]) => {
  const gs = buildGlyphs(list, p)
  const cols = Number(opt('cols') ?? 10), rows = Number(opt('rows') ?? 7), per = cols * rows
  const cw = 1150, chh = 1400, s = 0.12
  const yTop = Math.max(p.ascender, p.capHeight) + 260
  for (let sheet = 0; sheet * per < gs.length; sheet++) {
    const part = gs.slice(sheet * per, (sheet + 1) * per)
    const cells = part.map((g, i) => {
      const cx = (i % cols) * cw, cy = Math.floor(i / cols) * chh
      const ox = (cw - g.advance) / 2
      const guides = [0, p.xHeight, p.capHeight, p.ascender, p.descender]
        .map((y, k) => `<line x1="${-ox}" x2="${cw - ox}" y1="${y}" y2="${y}" stroke="${['#e66', '#6ae', '#9c6', '#ca6', '#ca6'][k]}" stroke-width="3"/>`)
        .join('')
      return `<g transform="translate(${(cx + ox) * s} ${(cy + yTop) * s}) scale(${s} ${-s})">${guides}<rect x="0" y="${p.descender - 40}" width="${g.advance}" height="${yTop - p.descender - 120}" fill="none" stroke="#ddd" stroke-width="3"/><path d="${contoursToSvgPath(g.contours)}" fill="#111"/></g><text x="${(cx + 20) * s}" y="${(cy + chh - 30) * s}" font-size="11" font-family="Helvetica" fill="#999">${esc(g.name)}</text>`
    })
    const W = cols * cw * s, H = Math.ceil(part.length / cols) * chh * s
    await png(`proof-${label}-${sheet + 1}.png`, `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="100%" height="100%" fill="#fff"/>${cells.join('')}</svg>`, Math.round(W * 1.4))
  }
}

const textBlock = (p: Params, list: GlyphDef[], texts: string[], s: number, y0: number, lineH: number, label?: string) => {
  const map = byUni(buildGlyphs(list, p))
  return texts
    .map((t, r) => {
      let x = 0
      const paths = [...t].map((ch) => {
        const g = map.get(ch.codePointAt(0)!)
        if (!g) {
          x += 300
          return ch === ' ' ? '' : `<rect x="${x - 280}" y="0" width="260" height="${p.capHeight}" fill="#f88"/>`
        }
        const out = `<path transform="translate(${x} 0)" d="${contoursToSvgPath(g.contours)}"/>`
        x += g.advance
        return out
      })
      const y = y0 + (r + 1) * lineH
      return `<g transform="translate(20 ${y * s}) scale(${s} ${-s})" fill="#111">${paths.join('')}</g>${label && r === 0 ? `<text x="20" y="${y * s + 16}" font-size="11" font-family="Helvetica" fill="#c33">${esc(label)}</text>` : ''}`
    })
    .join('')
}

const zoom = async () => {
  const over: Partial<Params> = JSON.parse(args[1] ?? '{}')
  const names = args.slice(2)
  const p = { ...DEFAULT_PARAMS, ...over }
  const gs = buildGlyphs(names.map((n) => GLYPHS.find((d) => d.name === n)!).filter(Boolean), p)
  let x = 0
  const body = gs
    .map((g) => {
      const pts = g.contours.flatMap((ct) => ct.flatMap((sg) => (sg.kind === 'C' ? [[sg.p0, 1], [sg.c1, 0], [sg.c2, 0]] : [[sg.p0, 1]]) as [{ x: number; y: number }, number][]))
      const dots = pts.map(([q, on]) => `<circle cx="${q.x + x}" cy="${q.y}" r="${on ? 6 : 3.5}" fill="${on ? '#e33' : '#39f'}"/>`).join('')
      const out = `<path transform="translate(${x} 0)" d="${contoursToSvgPath(g.contours)}" fill="#0002" stroke="#111" stroke-width="2"/>${dots}`
      x += g.advance + 60
      return out
    })
    .join('')
  const W = x + 100, top = Math.max(p.ascender, p.capHeight) + 300, H = top - p.descender + 150
  const guides = [0, p.xHeight, p.capHeight, p.ascender, p.descender].map((y) => `<line x1="-50" x2="${W}" y1="${y}" y2="${y}" stroke="#aaa"/>`).join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-50 0 ${W} ${H}" width="${W}" height="${H}"><rect x="-50" width="${W}" height="${H}" fill="#fff"/><g transform="translate(0 ${top}) scale(1 -1)">${guides}${body}</g></svg>`
  await png('zoom.png', svg, Math.min(2400, Math.round(W * 1.2)))
}

// ---- structural checks ----

const sig = (g: Glyph) => g.contours.map((ct) => ct.map((s) => s.kind).join('')).join('|')
/** Start point as an angle around the contour's bbox center (aspect-independent) + winding. */
const firstPts = (g: Glyph) =>
  g.contours.map((ct) => {
    const b = bounds([ct])!, cx = (b.xMin + b.xMax) / 2, cy = (b.yMin + b.yMax) / 2
    const p = ct[0].p0
    return { ang: Math.atan2((p.y - cy) / Math.max(1, b.yMax - b.yMin), (p.x - cx) / Math.max(1, b.xMax - b.xMin)), cw: contourArea(ct) < 0 }
  })
const check = () => {
  const errs: string[] = []
  // coverage
  const want =
    'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZıȷßæÆœŒøØðÐþÞłŁđĐ0123456789' +
    'ÀÁÂÃÄÅÇÈÉÊËÌÍÎÏÑÒÓÔÕÖÙÚÛÜÝàáâãäåçèéêëìíîïñòóôõöùúûüýÿŸ' +
    'ĀāĂăĄąĆćČčĎďĒēĖėĘęĚěĞğĢģĪīĮįİĶķĹĺĻļĽľŃńŅņŇňŐőŔŕŘřŚśŞşŠšŢţŤťŪūŮůŰűŲųŹźŻżŽž' +
    '.,:;…!¡?¿\'"‘’“”‚„‹›«»-–—()[]{}/\\|¦_&@#%*+−=<>×÷±~^`·•$€£¢¥§¶©®™°ªº´ˆ˜¨˚¸ˇ¯˘˙˝˛' +
    'ȘșȚț←↑→↓↔∆Δ'
  const unis = new Map(defs.filter((d) => d.unicode !== null).map((d) => [d.unicode!, d.name]))
  for (const ch of want) if (!unis.has(ch.codePointAt(0)!)) errs.push(`missing ${ch} U+${ch.codePointAt(0)!.toString(16)}`)
  for (let i = 0x20; i < 0x7f; i++) if (!new Set(CHARSETS.basic).has(GLYPHS.find((d) => d.unicode === i)?.name ?? '')) errs.push(`basic lacks U+${i.toString(16)}`)
  const names = GLYPHS.map((d) => d.name), uni = GLYPHS.filter((d) => d.unicode !== null).map((d) => d.unicode)
  if (new Set(names).size !== names.length) errs.push('duplicate names')
  if (new Set(uni).size !== uni.length) errs.push('duplicate unicodes')
  for (const n of names) if (!/^[A-Za-z_.][A-Za-z0-9_.]*$/.test(n)) errs.push(`bad name ${n}`)
  for (const set of Object.values(CHARSETS)) for (const n of set) if (!names.includes(n)) errs.push(`charset references unknown ${n}`)
  for (const [k, set] of Object.entries(CHARSETS))
    for (const n of set) {
      const base = GLYPHS.find((d) => d.name === n)?.base
      if (base && !set.includes(base)) errs.push(`charset ${k}: ${n} needs base ${base}`)
    }
  // topology sweep
  const numeric: Partial<Params>[] = [
    {}, { weight: 30 }, { weight: 190 }, { weight: 40, width: 0.7 }, { weight: 170, width: 0.8 }, { weight: 170, width: 1.35 }, { width: 1.25, weight: 40 },
    { contrast: 0 }, { contrast: 0.75 }, { contrast: 0.5, stress: -30 }, { stress: 30, contrast: 0.4 }, { squareness: 0 }, { squareness: 1, weight: 170 },
    { aperture: 0 }, { aperture: 1 }, { xHeight: 400, weight: 170 }, { xHeight: 620, capHeight: 600, ascender: 640, descender: -120 },
    { capHeight: 780, ascender: 860, descender: -300 }, { joinThin: 0.3 }, { joinThin: 1 }, { roundComp: 1.2 }, { overshoot: 0 }, { overshoot: 0.035 },
    { terminalCut: 0 }, { terminalCut: 1 }, { serifLength: 0, serifWeight: 0.3 }, { serifLength: 1, serifWeight: 1.2, weight: 170 }, { slant: 16 }, { slant: -4 },
  ]
  for (const terminal of ['flat', 'round'] as const)
    for (const serif of ['none', 'slab'] as const) {
      const ref = buildGlyphs(defs, { ...DEFAULT_PARAMS, terminal, serif })
      for (const n of numeric) {
        const gs = buildGlyphs(defs, { ...DEFAULT_PARAMS, ...n, terminal, serif })
        gs.forEach((g, i) => {
          const tag = `${g.name} [${terminal},${serif}] ${JSON.stringify(n)}`
          if (sig(g) !== sig(ref[i])) errs.push(`topology ${tag}`)
          if (g.contours.some((ct) => ct.some((s) => [s.p0, s.p1, ...(s.kind === 'C' ? [s.c1, s.c2] : [])].some((q) => !Number.isFinite(q.x) || !Number.isFinite(q.y))))) errs.push(`non-finite ${tag}`)
          const a = firstPts(g), b = firstPts(ref[i])
          a.forEach(({ ang, cw }, ci) => {
            if (cw !== b[ci]?.cw) errs.push(`winding ${tag} contour ${ci}`)
            const d = Math.abs(((ang - (b[ci]?.ang ?? 0) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI)
            if (d > Math.PI / 2) errs.push(`start moved? ${tag} contour ${ci} (${((d * 180) / Math.PI).toFixed(0)}deg)`)
          })
        })
      }
    }
  // tabular figures
  for (const [label, over] of [...VARIANTS, ...EXTREMES]) {
    const figs = buildGlyphs(GLYPHS.filter((d) => d.category === 'figure'), { ...DEFAULT_PARAMS, ...over })
    if (new Set(figs.map((f) => f.advance)).size > 1) errs.push(`figures not tabular in ${label}`)
  }
  const uniq = [...new Set(errs)]
  console.log(uniq.length ? `CHECK: ${uniq.length} issues\n` + uniq.slice(0, 80).join('\n') : 'CHECK: ok')
  for (const [k, v] of Object.entries(CHARSETS)) console.log(`charset ${k}: ${v.length}`)
}

if (args[0] === 'zoom') await zoom()
else {
  const only = opt('only')?.split(',')
  const pick = opt('v')?.split(',')
  const list = only ? defs.filter((d) => only.includes(d.name)) : defs
  for (const [label, over] of VARIANTS.filter(([l]) => !pick || pick.includes(l))) {
    const p = { ...DEFAULT_PARAMS, ...over }
    if (!args.includes('--text-only')) await gridSheets(label, p, list)
    const s = 0.05, lineH = 1150
    const H = (TEXTS.length + 0.6) * lineH * s
    await png(`proof-${label}-text.png`, `<svg xmlns="http://www.w3.org/2000/svg" width="1500" height="${H}" viewBox="0 0 1500 ${H}"><rect width="100%" height="100%" fill="#fff"/>${textBlock(p, defs, TEXTS, s, 0, lineH)}</svg>`, 2200)
  }
  if (!pick && !only) {
    const s = 0.045, lineH = 1200, H = (EXTREMES.length * 2 + 0.6) * lineH * s
    const blocks = EXTREMES.map(([label, over], i) => textBlock({ ...DEFAULT_PARAMS, ...over }, defs, [TEXTS[0], TEXTS[2] + ' ' + TEXTS[1].slice(0, 14)], s, i * 2 * lineH, lineH, label)).join('')
    await png('proof-extremes.png', `<svg xmlns="http://www.w3.org/2000/svg" width="1500" height="${H}" viewBox="0 0 1500 ${H}"><rect width="100%" height="100%" fill="#fff"/>${blocks}</svg>`, 2200)
  }
  if (!args.includes('--no-check')) check()
}

export { buildGlyph, resolve }
