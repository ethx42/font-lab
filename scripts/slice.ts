import { DEFAULT_PARAMS, buildGlyphs, glyphToIR, cmapOf, type FontIR, type GlyphDef, type Params } from '@lab/engine'
import * as C from '../packages/engine/src/glyphs/control'

const defs: GlyphDef[] = [
  { name: '.notdef', unicode: null, category: 'symbol', draw: C.drawNotdef },
  { name: 'space', unicode: 32, category: 'space', draw: C.drawSpace },
  { name: 'H', unicode: 72, category: 'upper', draw: C.drawH },
  { name: 'O', unicode: 79, category: 'upper', draw: C.drawUpperO },
  { name: 'n', unicode: 110, category: 'lower', draw: C.drawN },
  { name: 'o', unicode: 111, category: 'lower', draw: C.drawO },
  { name: 'a', unicode: 97, category: 'lower', draw: C.drawA },
  { name: 'e', unicode: 101, category: 'lower', draw: C.drawE },
]
const master = (name: string, wght: number, over: Partial<Params>) => {
  const gs = buildGlyphs(defs, { ...DEFAULT_PARAMS, ...over })
  return { gs, m: { name, style: name, weightClass: wght, location: { wght }, glyphs: Object.fromEntries(gs.map((g) => [g.name, glyphToIR(g)])), kerning: [['n', 'o', -5]] as [string, string, number][] } }
}
const light = master('Light', 300, { weight: 50, contrast: 0.08 })
const bold = master('Bold', 700, { weight: 150, contrast: 0.2, joinThin: 0.55 })
const ir: FontIR = {
  family: 'Lab Slice', version: '0.100', designer: 'Font Lab', vendor: 'FLAB', license: 'All rights reserved', upm: 1000,
  metrics: { ascender: 750, descender: -210, xHeight: 520, capHeight: 710, stem: 88 },
  glyphOrder: defs.map((d) => d.name), cmap: cmapOf(light.gs),
  masters: [light.m, bold.m],
  axes: [{ tag: 'wght', name: 'Weight', min: 300, default: 300, max: 700 }],
  instances: [{ name: 'Light', location: { wght: 300 } }, { name: 'Regular', location: { wght: 400 } }, { name: 'Bold', location: { wght: 700 } }],
}
const out = `${import.meta.dir}/../out/slice`
const reqs = [
  { id: 1, cmd: 'build_release', payload: { ir, outDir: out, subsets: true } },
]
const proc = Bun.spawn(['uv', 'run', 'python', '-u', '-m', 'fontlab.worker'], { cwd: `${import.meta.dir}/../pipeline`, stdin: 'pipe', stdout: 'pipe', stderr: 'inherit' })
proc.stdin.write(reqs.map((r) => JSON.stringify(r)).join('\n') + '\n')
proc.stdin.end()
const text = await new Response(proc.stdout).text()
for (const line of text.trim().split('\n')) {
  const r = JSON.parse(line)
  if (!r.ok) { console.error(r.error, r.trace); process.exit(1) }
  console.log(JSON.stringify(r.result.files.map((f: any) => [f.name, f.bytes]), null, 0))
  await Bun.write(out + '/files.json', JSON.stringify(r.result.files))
}
