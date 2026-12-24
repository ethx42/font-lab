import { describe, expect, test } from 'bun:test'
import { type Project, buildMaster, contourPoints, defaultMaster, fullSkin, pathContours, runChecks, skinList } from '@lab/engine'
import '../libraries'
import { newOsario } from '../osario/library'
import { startOf } from '../starts'

/** Milliseconds a letter may take at worst, on a busy machine; alone, the slowest takes a fraction. */
const LIMIT = 4000
const base = (() => { const p = startOf('neutra')!.make('x', 'X'); return { ...p, kerning: { ...p.kerning, auto: false } } })()
const IDS = skinList().map((s) => s.id)
const wear = (p: Project, id: string, knobs: Record<string, number> = {}, seed = 1): Project => ({ ...p, skin: { id, seed, knobs } })
const tuned = (p: Project, params: object): Project => ({ ...p, masters: p.masters.map((m) => ({ ...m, params: { ...m.params, ...params } })) })
const drawn = (d: string): Project => ({ ...base, glyphEdits: { o: { drawing: { kind: 'outline', masters: Object.fromEntries(base.masters.map((m) => [m.id, { d, adv: 1000 }])) } } } })

// short numbers: a path has a cap on its characters too
const r = (v: number) => Math.round(v * 10) / 10
const poly = (pts: [number, number][]) => `M${pts.map(([x, y]) => `${r(x)} ${r(y)}`).join('L')}Z`
const range = (n: number) => Array.from({ length: n }, (_, i) => i)
/** What the server lets through at most (gate.ts): 400 contours, 8,000 points. */
const HOSTILE: Record<string, string> = {
  '400 contours of 20 points': range(400).map((k) => poly(range(20).map((i) => [50 + (k % 20) * 45 + 20 * Math.cos((i * Math.PI) / 10), (k / 20 | 0) * 40 + 18 * Math.sin((i * Math.PI) / 10)]))).join(' '),
  '400 overlapping contours': range(400).map((k) => poly(range(20).map((i) => [400 + k * 0.7 + 300 * Math.cos((i * Math.PI) / 10), 350 + k * 0.3 + 300 * Math.sin((i * Math.PI) / 10)]))).join(' '),
  '2,600 curves': `M900 350 ${range(2600).map((i) => { const a = ((i + 1) * Math.PI) / 1300, far = i % 2 ? 400 : 350, x = Math.round(450 + far * Math.cos(a)), y = Math.round(350 + far * Math.sin(a)); return `C${x + 9} ${y} ${x} ${y + 9} ${x} ${y}` }).join('')}Z`,
  'a comb of 8,000 points': poly([...range(7998).map((i): [number, number] => [i / 8, i % 2 ? 700 : 20]), [1000, 0], [0, 0]]),
  'a comb across 40,000 units': poly([...range(7998).map((i): [number, number] => [-19_990 + i * 4.9, i % 2 ? 19_900 : -19_900]), [19_990, -19_990], [-19_990, -19_990]]),
  // these stay just under the caps, so all the work is done
  'a low comb of 8,000 points': poly([...range(7998).map((i): [number, number] => [i / 8, i % 2 ? 328 : 300]), [1000, 280], [0, 280]]),
  'a tall comb of 320 teeth': poly([...range(640).map((i): [number, number] => [i * 1.5, i % 2 ? 350 : 0]), [960, -20], [0, -20]]),
  'a wide comb': poly([...range(1500).map((i): [number, number] => [-15_000 + i * 20, i % 2 ? 1000 : 0]), [15_000, -50], [-15_000, -50]]),
  'a million crossings': `${poly([...range(3998).map((i): [number, number] => [i / 5, i % 2 ? 700 : 0]), [800, -9]])} ${poly([...range(3998).map((i): [number, number] => [i % 2 ? 800 : 0, i / 6]), [-9, 700]])}`,
  'a star of thousands of crossings': poly(range(201).map((i) => [500 + 400 * Math.cos((i * 100 * 2 * Math.PI) / 201), 350 + 400 * Math.sin((i * 100 * 2 * Math.PI) / 201)])),
}
/** Builds within the limit, never throws, and every point is a number wherever the letter underneath has them. */
const build = (p: Project, names: string) => {
  const t = performance.now(), cpu = process.cpuUsage(), glyphs = buildMaster(p, defaultMaster(p), new Set(names.split(' '))), wall = performance.now() - t, { user, system } = process.cpuUsage(cpu)
  // the time it works, not the time it waits for the tests beside it
  const ms = Math.min(wall, (user + system) / 1000)
  if (process.env.TIMES) console.log(`${ms.toFixed(0).padStart(6)} ms  ${p.skin?.id ?? p.library} ${names} ${p.glyphEdits.o?.drawing ? `${Object.keys(HOSTILE).find((k) => { const dr = p.glyphEdits.o.drawing!; return dr.kind === 'outline' && dr.masters[p.masters[0].id].d === HOSTILE[k] }) ?? 'skeleton'}: ` : ''}${glyphs.map((g) => g.undressed ?? 'dressed').join(' | ')}`)
  expect(ms).toBeLessThan(LIMIT)
  return glyphs
}

test('a skin only ever receives whole seeds and knobs in range', () => {
  const { step: _, ...spec } = skinList().find((s) => s.id === 'cortes')!.knobs.cortes
  expect(spec).toMatchObject({ min: 1, max: 9 })
  expect(fullSkin({ id: 'cortes', seed: NaN, knobs: { cortes: 1e9, hueco: NaN, desliz: -Infinity, nada: 1 } })).toEqual({ id: 'cortes', seed: 0, knobs: { cortes: 9, angulo: 18, hueco: 14, desliz: 30, azar: 0 } })
  expect([-1.5, 1e30, Infinity, 7].map((seed) => fullSkin({ id: 'cortes', seed, knobs: {} }).seed).every((s) => Number.isSafeInteger(s) && s >= 0)).toBe(true)
  expect(fullSkin({ id: 'cortes', seed: 7, knobs: undefined as never }).seed).toBe(7)
})

describe.each(IDS)('%s', (id) => {
  test('impossible measures leave the letter undressed', () => {
    for (const v of [0, -500, NaN, 1e9]) for (const key of ['xHeight', 'capHeight', 'ascender', 'descender', 'weight', 'width']) build(wear(tuned(base, { [key]: v }), id), 'n o H eacute')
  }, 60_000)

  test('knobs at 1e9 are the top of their range', () => {
    const top = Object.fromEntries(Object.entries(skinList().find((s) => s.id === id)!.knobs).map(([k, v]) => [k, v.max]))
    const wild = Object.fromEntries(Object.keys(top).map((k) => [k, 1e9]))
    expect(build(wear(base, id, wild), 'n o at')).toEqual(build(wear(base, id, top), 'n o at'))
  }, 30_000)

  test.each(Object.keys(HOSTILE))('%s', (name) => {
    const top = Object.fromEntries(Object.entries(skinList().find((s) => s.id === id)!.knobs).map(([k, v]) => [k, v.max]))
    for (const knobs of [{}, top]) for (const g of build(wear(drawn(HOSTILE[name]), id, knobs), 'o')) {
      expect(g.contours.length).toBeGreaterThan(0)
      expect(g.contours.flatMap(contourPoints).every((q) => Number.isFinite(q.x) && Number.isFinite(q.y))).toBe(true)
    }
  }, 30_000)

  test('a skeleton at the caps', () => {
    const d = `M-19000 0 ${range(2600).map((i) => `L${i % 2 ? -19000 : 19000} ${i * 7}`).join(' ')}`
    const p: Project = { ...base, glyphEdits: { o: { drawing: { kind: 'strokes', strokes: range(4).map(() => ({ d })), ref: { xHeight: 500, capHeight: 700, ascender: 750, descender: -200, width: 1, weight: 90, slant: 0, spacing: 1 }, lsb: 50, rsb: 50 } } } }
    build(wear(p, id), 'o')
  }, 30_000)
})

test('the hostile drawings are as big as the server allows', () => {
  const sizes = Object.values(HOSTILE).map((d) => { const cs = pathContours(d); return [cs.length, cs.reduce((n, c) => n + contourPoints(c).length, 0)] })
  expect(sizes.every(([c, n]) => c <= 400 && n <= 8000)).toBe(true)
  expect(Math.max(...sizes.map(([, n]) => n))).toBe(8000)
})

test('the checks name the letters left undressed', () => {
  const found = runChecks(wear(drawn(HOSTILE['a million crossings']), 'eco')).find((c) => c.id === 'skin.undressed')!
  expect(found.glyphs).toContain('o')
  expect(found.glyphs).not.toContain('n')
}, 60_000)

test('Osario never hangs nor throws on impossible measures', () => {
  const p = newOsario('x', 'X')
  for (const v of [0, -500, NaN, 1e9]) for (const key of ['xHeight', 'capHeight', 'weight', 'width']) build(tuned(p, { [key]: v }), 'n o H')
}, 60_000)
