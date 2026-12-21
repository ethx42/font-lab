import { DEFAULT_PARAMS, buildGlyphs, contoursToSvgPath, type Params, type Glyph } from '@lab/engine'
import { drawN, drawO, drawH, drawUpperO, drawE, drawA } from '../packages/engine/src/glyphs/control'
import type { GlyphDef } from '@lab/engine'
import { Resvg } from '@resvg/resvg-js'

const defs: GlyphDef[] = [
  { name: 'H', unicode: 72, category: 'upper', draw: drawH },
  { name: 'O', unicode: 79, category: 'upper', draw: drawUpperO },
  { name: 'n', unicode: 110, category: 'lower', draw: drawN },
  { name: 'o', unicode: 111, category: 'lower', draw: drawO },
  { name: 'a', unicode: 97, category: 'lower', draw: drawA },
  { name: 'e', unicode: 101, category: 'lower', draw: drawE },
]

const variants: [string, Partial<Params>][] = [
  ['Regular', {}],
  ['Light', { weight: 40, contrast: 0.08 }],
  ['Black', { weight: 170, contrast: 0.22, joinThin: 0.5 }],
  ['Humanist', { stress: -18, contrast: 0.45, terminalCut: 0.1, aperture: 0.8, squareness: 0.05 }],
  ['Square', { squareness: 0.85, weight: 110, terminalCut: 1, aperture: 0.25 }],
  ['Round', { terminal: 'round', weight: 120, squareness: 0.15 }],
]

const word = (gs: Glyph[], text: string) => [...text].map((ch) => gs.find((g) => String.fromCodePoint(g.unicode ?? 0) === ch)!).filter(Boolean)

const rows = variants.map(([label, over]) => {
  const gs = buildGlyphs(defs, { ...DEFAULT_PARAMS, ...over })
  return { label, line: word(gs, 'HOnoae noon Hane') }
})

const scale = 0.09, lineH = 1150
const svgRows = rows.map(({ label, line }, r) => {
  let x = 0
  const paths = line.map((g) => {
    const p = `<path transform="translate(${x} 0)" d="${contoursToSvgPath(g.contours)}"/>`
    x += g.advance
    return p
  })
  const y = (r + 1) * lineH
  return `<g transform="translate(40 ${y * scale}) scale(${scale} ${-scale})" fill="#111" fill-rule="nonzero">${paths.join('')}</g><text x="40" y="${y * scale + 26}" font-size="12" font-family="Helvetica" fill="#888">${label}</text>`
})
const W = 1100, Hh = (rows.length + 0.5) * lineH * scale
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${Hh}" viewBox="0 0 ${W} ${Hh}"><rect width="100%" height="100%" fill="#fff"/>${svgRows.join('')}</svg>`
const out = process.argv[2] ?? `${import.meta.dir}/../out/spike.png`
await Bun.write(out.replace('.png', '.svg'), svg)
await Bun.write(out, new Resvg(svg, { fitTo: { mode: 'width', value: 2200 } }).render().asPng())
console.log('wrote', out)
