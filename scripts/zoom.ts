import { DEFAULT_PARAMS, buildGlyphs, contoursToSvgPath, type Params, type GlyphDef } from '@lab/engine'
import * as control from '../packages/engine/src/glyphs/control'
import { Resvg } from '@resvg/resvg-js'
const all: Record<string, GlyphDef> = {
  n: { name: 'n', unicode: 110, category: 'lower', draw: control.drawN },
  a: { name: 'a', unicode: 97, category: 'lower', draw: control.drawA },
  e: { name: 'e', unicode: 101, category: 'lower', draw: control.drawE },
}
const over: Partial<Params> = JSON.parse(process.argv[2] ?? '{}')
const names = (process.argv[3] ?? 'nae').split('')
const gs = buildGlyphs(names.map((n) => all[n]), { ...DEFAULT_PARAMS, ...over })
let x = 0
const body = gs.map((g) => {
  const pts = g.contours.flatMap((c) => c.flatMap((s) => (s.kind === 'C' ? [[s.p0, 'on'], [s.c1, 'off'], [s.c2, 'off']] : [[s.p0, 'on']])))
  const dots = pts.map(([p, k]: any) => `<circle cx="${p.x + x}" cy="${p.y}" r="${k === 'on' ? 7 : 4}" fill="${k === 'on' ? '#e33' : '#39f'}"/>`).join('')
  const s = `<path transform="translate(${x} 0)" d="${contoursToSvgPath(g.contours)}" fill="#0002" stroke="#111" stroke-width="2"/>${dots}`
  x += g.advance
  return s
}).join('')
const W = x + 100, H = 1000
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-50 -250 ${W} ${H}" width="${W}" height="${H}"><rect x="-50" y="-250" width="${W}" height="${H}" fill="#fff"/><g transform="scale(1 -1) translate(0 -500)"><line x1="-50" x2="${W}" y1="0" y2="0" stroke="#aaa"/><line x1="-50" x2="${W}" y1="${DEFAULT_PARAMS.xHeight}" y2="${DEFAULT_PARAMS.xHeight}" stroke="#aaa"/>${body}</g></svg>`
await Bun.write(`${import.meta.dir}/../out/zoom.png`, new Resvg(svg, { fitTo: { mode: 'width', value: 1800 } }).render().asPng())
console.log('ok')
