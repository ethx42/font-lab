import { expect, test } from 'bun:test'
import { DEFAULT_PARAMS, FAITHFUL, italicOf, projectToIR, releaseIR, type FontIR, type Project } from '@lab/engine'
import { STARTS } from '@lab/lettering/src/starts'
import { beyond, fidelityOf, placesOf } from '../../../scripts/fidelity'
import { PIPELINE_DIR } from './config'
import { type Built, fileOf, foundry } from './fidelity.fixture'

const build = foundry()
const start = (id: string): Project => STARTS.find((s) => s.id === id)!.make('x', id)

test('without supports the file strays, and the measure sees it', async () => {
  const p = start('neutra'), f = await fidelityOf(p, fileOf(await build(projectToIR(p), 'bare'), 'variable-ttf').path, [{ wght: 400 }, { wght: 550 }, { wght: 700 }]), b = beyond(f)
  // a master is itself, whatever happens between
  expect([...b.advance, ...b.box, ...b.curve, ...b.kern].filter((x) => x.at.wght === 400)).toEqual([])
  expect(new Set(b.box.map((g) => g.name)).size).toBeGreaterThan(30)
  expect(f.glyphs.find((g) => g.name === 'j' && g.at.wght === 700)!.advance).toBeGreaterThan(FAITHFUL.advance * 3)
}, 90_000)

test('halfway between the places looked at, only letters the engine itself redraws in a jump stray', async () => {
  // a jump falls between two weights wherever one looks: the 5 changes its joint near 660, and no blend follows it
  const JUMPS: Record<string, string[]> = { neutra: ['five', 'five.pnum', 'lcaron'], prisma: ['A', 'Aacute', 'Agrave', 'G', 'a', 'aacute', 'agrave', 'g', 'ordfeminine'] }
  for (const [id, known] of Object.entries(JUMPS)) {
    const p = start(id), b = beyond(await fidelityOf(p, fileOf(await build(releaseIR(p), `${id}-between`), 'variable-ttf').path, placesOf(p, true)))
    expect([...new Set([...b.advance, ...b.box, ...b.curve].map((g) => g.name))].filter((n) => !known.includes(n))).toEqual([])
  }
}, 120_000)

test('two masters from hairline to black fit under 1.8 times, and the features may speak to any table', async () => {
  const p = start('neutra'), at = (id: string, wght: number, weight: number) => ({ id, name: id, location: { wght }, params: { ...DEFAULT_PARAMS, weight } })
  const far: Project = { ...p, features: { extra: 'table OS/2 { TypoAscender 900; } OS/2;' }, axes: [{ tag: 'wght', name: 'Weight', min: 100, default: 100, max: 900 }], masters: [at('Thin', 100, 24), at('Black', 900, 200)], instances: [100, 400, 700, 900].map((w) => ({ name: `W${w}`, location: { wght: w }, weightClass: w })) }
  const [plain, faithful] = await Promise.all([build(projectToIR(far), 'far-plain'), build(releaseIR(far), 'far')])
  const ratio = fileOf(faithful, 'variable-woff2').bytes / fileOf(plain, 'variable-woff2').bytes
  expect(ratio).toBeGreaterThan(1.3)
  expect(ratio).toBeLessThan(1.8)
}, 120_000)

/** Named instances, axes, styles of STAT and feature tags of a font. */
const READ = `
import json, sys
from fontTools.ttLib import TTFont
f = TTFont(sys.argv[1]); n = f["name"].getDebugName
print(json.dumps({"axes": [[a.axisTag, a.minValue, a.defaultValue, a.maxValue] for a in f["fvar"].axes], "instances": [[n(i.subfamilyNameID), i.coordinates] for i in f["fvar"].instances],
  "stat": [n(v.ValueNameID) for v in f["STAT"].table.AxisValueArray.AxisValue], "gsub": [r.FeatureTag for r in f["GSUB"].table.FeatureList.FeatureRecord], "gpos": [r.FeatureTag for r in f["GPOS"].table.FeatureList.FeatureRecord],
  "vertical": [f["hhea"].ascent, f["hhea"].descent, f["OS/2"].usWinAscent, f["OS/2"].usWinDescent], "cmap": len(f.getBestCmap()), "italic": f["post"].italicAngle}))
`
/** Every table of some fonts, but the hour they were made and the checksum that carries it. */
const TABLES = `
import hashlib, json, sys
from fontTools.ttLib import TTFont
def table(f, t):
    d = f.reader[t]
    return hashlib.sha256(d[:8] + d[12:20] + d[36:] if t == "head" else d).hexdigest()
out = []
for path in sys.argv[1:]:
    with TTFont(path) as f: out.append({t: table(f, t) for t in f.reader.keys()})
print(json.dumps(out))
`
const python = async (code: string, ...paths: string[]) => JSON.parse(await new Response(Bun.spawn(['uv', 'run', '--quiet', 'python', '-c', code, ...paths], { cwd: PIPELINE_DIR }).stdout).text())
const facts = (b: Built) => python(READ, fileOf(b, 'variable-ttf').path)
const statics = async (b: Built) => { const fs = b.files.filter((f) => !f.kind.startsWith('variable')); return [fs.map((f) => f.name), await python(TABLES, ...fs.map((f) => f.path))] }

test('an upright and its italic: same static fonts, table by table, same names and features, and the italic is faithful too', async () => {
  const up = start('romana'), it = italicOf(up, 'y')
  const pair = async (of: (p: Project) => FontIR, name: string) => { const a = of(up), b = of(it); return Promise.all([build(a, `${name}-up`, b), build(b, `${name}-it`, a)]) }
  const [plain, faithful] = [await pair(projectToIR, 'plain'), await pair(releaseIR, 'faithful')]
  for (const i of [0, 1]) {
    expect(await statics(faithful[i])).toEqual(await statics(plain[i]))
    expect(await facts(faithful[i])).toEqual(await facts(plain[i]))
  }
  const b = beyond(await fidelityOf(it, fileOf(faithful[1], 'variable-ttf').path))
  expect([...b.advance, ...b.box, ...b.curve].map((g) => `${g.name} ${JSON.stringify(g.at)}`).concat(b.kern.map((k) => k.name))).toEqual([])
}, 180_000)
