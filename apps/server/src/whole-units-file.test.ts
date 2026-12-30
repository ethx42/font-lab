import { afterAll, beforeAll, expect, test } from 'bun:test'
import { newProject, previewIR, projectToIR, releaseIR, type FontIR, type Project } from '@lab/engine'
import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { PIPELINE_DIR } from './config'
import { createWorker } from './worker'

const worker = createWorker('whole-units')
let dir = ''
beforeAll(async () => { dir = await mkdtemp(join(tmpdir(), 'fontlab-whole-')) })
afterAll(async () => { await worker.stop(); await rm(dir, { recursive: true, force: true }) })

const preview = (ir: FontIR) => worker.request('compile_preview', { ir }).then(() => 'ok', (e: Error) => e.message)
const release = (ir: FontIR) => worker.request('build_release', { ir, outDir: dir }).then(() => 'ok', (e: Error) => e.message)

test('the compiler takes a preview of espina between its masters', async () => {
  const p = (await Bun.file(join(import.meta.dir, '../../../projects/espina/project.json')).json()) as Project
  expect(await preview(previewIR(small(p), { wght: 400, GROW: 3 }))).toBe('ok')
}, 120_000)

// a few letters are enough for the tables of the whole font
const small = (p: Project): Project => ({ ...p, blank: { kept: ['A', 'V', 'n'] } })

const odd = (): Project => {
  const p = small(newProject('x', 'X'))
  return {
    ...p,
    axes: [{ ...p.axes[0], max: 750.5 }],
    masters: p.masters.map((m) => (m.id === 'regular' ? { ...m, params: { ...m.params, descender: -210.5 } } : m.id === 'bold' ? { ...m, location: { wght: 750.5 } } : m)),
    instances: p.instances.filter((i) => i.location.wght < 750),
    kerning: { ...p.kerning, manual: { 'A V': -10.5 } },
  }
}

test('the compiler takes a preview of a stored descender that is not whole', async () => {
  expect(await preview(previewIR(odd(), { wght: 400 }))).toBe('ok')
}, 120_000)

test('the compiler takes a release with a descender, a weight and a kerning that are not whole', async () => {
  expect(await release(projectToIR(odd()))).toBe('ok')
}, 120_000)

// whoever makes the IR, and whatever it forgets: the compiler makes it whole where every IR comes in

/** Every table of every font of two folders, but for the two dates and the checksum of `head`; and what the fonts of the first say of themselves. */
const COMPARE = `
import json, sys
from pathlib import Path
from fontTools.ttLib import TTFont
a, b = Path(sys.argv[1]), Path(sys.argv[2])
names = lambda d: sorted(str(p.relative_to(d)) for p in d.rglob("*.ttf"))
differ, read = [] if names(a) == names(b) else ["files"], []
for name in names(a):
    fa, fb = TTFont(a / name), TTFont(b / name)
    for tag in sorted(set(fa.reader.keys()) | set(fb.reader.keys())):
        x, y = (bytearray(f.reader[tag]) if tag in f.reader else None for f in (fa, fb))
        if tag == "head":
            for t in (x, y):
                t[8:12], t[20:36] = bytes(4), bytes(16)
        if x != y:
            differ.append(f"{name} {tag}")
    os2, hhea = fa["OS/2"], fa["hhea"]
    read.append([fa["head"].unitsPerEm, os2.usWeightClass, os2.sxHeight, os2.sCapHeight, hhea.ascent, hhea.descent])
print(json.dumps({"differ": differ, "read": read}))
`

type Bend = (was: number) => number
/**
 * Every number of the IR that the font file holds as a whole one, but kerning: the compiler works out the pairs a support does not name from the
 * masters' values as they come and rounds last, so a fraction there is meant to count.
 */
const bend = (ir: FontIR, to: Bend, advances: Bend): FontIR => {
  const out = structuredClone(ir)
  out.upm = to(out.upm)
  for (const k of Object.keys(out.metrics) as (keyof FontIR['metrics'])[]) out.metrics[k] = to(out.metrics[k])
  for (const m of out.masters) m.weightClass = to(m.weightClass)
  for (const s of [...out.masters, ...out.supports!]) {
    for (const g of Object.values(s.glyphs)) g.advance = advances(g.advance)
  }
  return out
}
// letters that give the variable font supports with kerning of their own
const supported = (): FontIR => {
  const ir = releaseIR({ ...newProject('x', 'X'), blank: { kept: ['guillemetleft', 'J', 'guillemetright'] } })
  return ir
}
// odd numbers, so that a half sent to the even neighbour shows; and a stem whose underline and strikeout change if it is not made whole first
const uneven = (ir: FontIR): FontIR => ({ ...ir, upm: 1001, metrics: { ascender: 751, descender: -211, xHeight: 521, capHeight: 711, stem: 91 }, masters: ir.masters.map((m) => ({ ...m, weightClass: m.weightClass + 1 })) })
const leaning = (ir: FontIR): FontIR => ({ ...ir, masters: ir.masters.map((m) => ({ ...m, italic: true })) })

test('an IR with every whole number bent gives the same fonts as the plain one, as an upright, as a sibling and in a preview', async () => {
  // exact halves go up, and anything else to the nearest; the advances, rounded where they are used, stay off the half
  const plain = uneven(supported()), halves = bend(plain, (v) => v - 0.5, (v) => v - 0.4), over = bend(plain, (v) => v + 0.4, (v) => v + 0.4)
  // the italic takes the heights of its upright: that one is the sibling
  const fonts = async (ir: FontIR, name: string) => {
    const out = join(dir, name)
    await worker.request('build_release', { ir, sibling: leaning(ir), outDir: join(out, 'upright') })
    await worker.request('build_release', { ir: leaning(plain), sibling: ir, outDir: join(out, 'italic') })
    const { ttf } = await worker.request<{ ttf: string }>('compile_preview', { ir })
    await writeFile(join(out, 'preview.ttf'), Buffer.from(ttf, 'base64'))
    return out
  }
  const a = await fonts(plain, 'plain')
  const against = async (ir: FontIR, name: string) => {
    const proc = Bun.spawn(['uv', 'run', '--quiet', 'python', '-c', COMPARE, await fonts(ir, name), a], { cwd: PIPELINE_DIR, stdout: 'pipe', stderr: 'inherit' })
    return JSON.parse(await new Response(proc.stdout).text()) as { differ: string[]; read: number[][] }
  }
  const { differ, read } = await against(halves, 'halves')
  expect(differ).toEqual([])
  expect((await against(over, 'over')).differ).toEqual([])
  const { xHeight, capHeight } = plain.metrics
  expect(read.length).toBeGreaterThan(plain.masters.length)
  expect([...new Set(read.map(([upm, , x, cap]) => `${upm} ${x} ${cap}`))]).toEqual([`1001 ${xHeight} ${capHeight}`])
  // the masters', and in the variable font the default of its axis
  expect([...new Set(read.map(([, weight]) => weight))].sort((x, y) => x - y)).toEqual([301, 400, 401, 801])
  for (const [, , , , ascent, descent] of read) expect([Number.isInteger(ascent), ascent > 0, Number.isInteger(descent), descent < 0]).toEqual([true, true, true, true])
}, 120_000)

// The kerning of a font is what it was before the door: a fraction of the designer's goes through it as it is stored, so that a master rounds the sum
// of its own number and the fraction, and a support that does not name a pair gets the blend of those sums, rounded only then. The expected numbers
// were read from the fonts that a build of the commit 0fdf1aa, the last one without the door, releases for this project.
test('the fonts of a project with a fractional kerning hold the numbers they held before the door', async () => {
  const p = { ...newProject('x', 'X'), blank: { kept: ['guillemetleft', 'J', 'guillemetright'] } }
  // added to the kerning worked out for each master: halves that go to the even number, and fractions that are not halves
  const manual = { '@KR_H @KL_J': 0.4, '@KR_guil @KL_J': -13.5, '@KR_guil @KL_guil': 20.5, 'J guillemetleft': -11.5, 'J guillemetright': 15.7 }
  const out = join(dir, 'kerned')
  await worker.request('build_release', { ir: releaseIR({ ...p, kerning: { ...p.kerning, manual } }), outDir: out })
  const text = [['J', 'J'], ['guillemetleft', 'J'], ['guillemetleft', 'guillemetright'], ['J', 'guillemetleft'], ['J', 'guillemetright']]
  const read = async (folder: string, file: string, at: Record<string, number>[]) => {
    const path = join(out, folder, file)
    const proc = Bun.spawn(['uv', 'run', '--quiet', 'python', '-m', 'fontlab.measure'], { cwd: PIPELINE_DIR, stdin: new Blob([JSON.stringify({ path, at, text })]), stdout: 'pipe', stderr: 'inherit' })
    return (await new Response(proc.stdout).text()).trim().split('\n').map((l) => (JSON.parse(l) as { kern: number[] }).kern)
  }
  const statics = await Promise.all((await readdir(join(out, 'static'))).sort().map(async (f) => [f, ...(await read('static', f, [{}]))]))
  expect(statics).toEqual([
    ['X-ExtraBold.ttf', [-50, -28, 6, -12, 16]],
    ['X-Light.ttf', [-40, -48, 0, -12, 16]],
    ['X-Regular.ttf', [-45, -14, 6, -12, 16]],
  ])
  // at the three masters and between them, where the variable font has its supports
  const [variable] = await readdir(join(out, 'variable'))
  expect(await read('variable', variable, [300, 325, 400, 600, 800].map((wght) => ({ wght })))).toEqual([
    [-40, -48, 0, -12, 16],
    [-41, -14, 2, -12, 16],
    [-45, -14, 6, -12, 16],
    [-47, -14, 6, -12, 16],
    [-50, -28, 6, -12, 16],
  ])
}, 120_000)

test('the compiler refuses an IR with no metrics, or without one of its heights, and names the height', async () => {
  const none = supported(), one = supported()
  delete (none as Partial<FontIR>).metrics
  delete (one.metrics as Partial<FontIR['metrics']>).capHeight
  expect(await preview(none)).toBe('compile_preview: ValueError: metrics.ascender is None, not a number')
  expect(await release(one)).toBe('build_release: ValueError: metrics.capHeight is None, not a number')
}, 120_000)

test.each<[string, (ir: FontIR) => void]>([
  ['upm', (ir) => { ir.upm = NaN }],
  ...(['ascender', 'descender', 'xHeight', 'capHeight', 'stem'] as const).map((k): [string, (ir: FontIR) => void] => [`metrics.${k}`, (ir) => { ir.metrics[k] = NaN }]),
  ['weightClass of Light', (ir) => { ir.masters[0].weightClass = NaN }],
  ['advance of J on Light', (ir) => { ir.masters[0].glyphs.J.advance = NaN }],
  ['advance of J on support 1', (ir) => { const s = ir.supports!.find((x) => x.glyphs.J) ?? ir.supports![0]; ir.supports = [{ ...s, glyphs: { J: { ...ir.masters[0].glyphs.J, advance: NaN } } }] }],
  ['kerning A V on Light', (ir) => { ir.masters[0].kerning = [['A', 'V', NaN]] }],
  ['kerning A V on support 1', (ir) => { ir.supports = [{ ...ir.supports![0], kerning: [['A', 'V', NaN]] }] }],
])('the compiler refuses an IR whose %s is no number, and names it', async (what, spoil) => {
  const ir = supported(), upright = structuredClone(ir)
  spoil(ir)
  expect(await preview(ir)).toBe(`compile_preview: ValueError: ${what} is None, not a number`)
  expect(await worker.request('build_release', { ir: upright, sibling: ir, outDir: dir }).then(() => 'ok', (e: Error) => e.message)).toBe(`build_release: ValueError: ${what} is None, not a number`)
}, 120_000)
