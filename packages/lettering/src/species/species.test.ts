import { expect, test } from 'bun:test'
import { FINISHES, SPECIES, SourceSchema, compose, knobMeta, newComposition, parseComposition, renderPdf, renderSvg, speciesOf, type Composition, type Finish, type Scene } from '../index'
import { StyleSchema } from '../schema'

const canvas = { width: 800, height: 500 }
const draw = (c: Composition) => compose(c, speciesOf(c).source(c, []), { fast: true })
const ink = (s: Scene) => {
  const pts = [...s.ribbons.flatMap((r) => r.pts), ...s.blobs.flatMap((b) => b.poly), ...s.fills.flatMap((f) => f.outlines.flatMap((o) => [o.start, ...o.segs.map((g) => g.p1)]))]
  const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y), low = (v: number[]) => v.reduce((a, b) => Math.min(a, b)), high = (v: number[]) => v.reduce((a, b) => Math.max(a, b))
  return [low(xs), low(ys), high(xs), high(ys)]
}

// measured on the code before the contract (1306f81): saved pieces must keep drawing the same. Canvas px
const SAMPLES: Record<string, { ink: number[]; letters: number[][] }> = {
  organic: { ink: [259.52,40,540.48,459.62], letters: [[270.32,234.31,346.82,341.64], [339.35,191.29,356.52,331.47], [349.05,234.45,436.32,363], [428.86,226.8,505.35,332.51]] },
  organicMirror: { ink: [246.4,40,553.6,459.63], letters: [[282.71,234.74,359.06,341.87], [351.61,191.81,368.74,331.72], [361.29,234.89,448.39,363.18], [440.94,227.25,517.29,332.75]] },
  liquid1: { ink: [40,50.46,760,449.54], letters: [[89.61,154.97,301.98,353.67], [224.7,138.65,346.14,353.67], [314.35,136.69,522.88,353.67], [461.33,144.9,670.63,353.67]] },
  liquid2: { ink: [40,93.37,760,406.63], letters: [[85.94,171.99,302.56,344.01], [269.48,171.99,350.6,344.01], [328.79,173.19,504.45,344.01], [561.03,177.36,741.3,344.01]] },
}
const PIECES: Record<string, Composition> = {
  organic: newComposition('s', 'alga', { canvas, seed: 7, source: { kind: 'organic' } }),
  organicMirror: newComposition('s', 'alga', { canvas, seed: 7, source: { kind: 'organic' }, layout: { mirror: true }, style: { field: 0.5 } }),
  liquid1: parseComposition({ schemaVersion: 1, name: 's', text: 'alga', canvas, seed: 7, source: { kind: 'liquid' } }),
  liquid2: newComposition('s', 'alga', { canvas, seed: 7, source: { kind: 'liquid' } }),
}

for (const [name, c] of Object.entries(PIECES))
  test(`${name}: letters and ink stay where they were`, () => {
    const s = draw(c), want = SAMPLES[name]
    const near = (got: number[], exp: number[]) => got.forEach((v, i) => expect(Math.abs(v - exp[i])).toBeLessThan(0.05))
    near(ink(s), want.ink)
    expect(s.letters.length).toBe(want.letters.length)
    s.letters.forEach((l, i) => near([l.box.x0, l.box.y0, l.box.x1, l.box.y1], want.letters[i]))
  })

test('every source of the document has its species, and its sliders write what they read', () => {
  expect(Object.keys(SPECIES).sort()).toEqual(SourceSchema.options.map((o) => o.shape.kind.value).sort())
  for (const kind of ['organic', 'liquid'] as const) {
    const c = newComposition('s', 'a', { source: { kind } }), { section } = SPECIES[kind]
    expect(section.sliders.length).toBeGreaterThan(0)
    for (const k of section.sliders) {
      const next = parseComposition(section.write(c, { [k.key]: k.max }))
      expect(section.values(next)[k.key]).toBe(k.max)
      expect(typeof section.defaults(c)[k.key]).toBe('number')
    }
  }
  expect(knobMeta.get(StyleSchema.shape.grow)?.label).toBe('Crecimiento')
})

test('what a species needs is plain data: it can cross to a worker', () => {
  const c = newComposition('s', 'a', { source: { kind: 'font', project: 'demo', location: { wght: 400 } } })
  expect(structuredClone(speciesOf(c).needs(c))).toEqual([{ project: 'demo', location: { wght: 400 } }])
  expect(speciesOf(PIECES.organic).needs(PIECES.organic)).toEqual([])
  const pie = newComposition('s', 'a', { source: { kind: 'liquid' }, liquid: { caption: {} } })
  expect(speciesOf(pie).needs(pie)).toEqual([{ project: 'demo' }])
})

test('every finish paints an SVG and a PDF', () => {
  const s = draw(PIECES.liquid2)
  for (const kind of Object.keys(FINISHES) as Finish['kind'][]) {
    const finish = { ...PIECES.liquid2.finish, kind }
    expect(renderSvg(s, { finish, fast: true })).toContain('</svg>')
    expect(renderPdf(s, { finish }).length).toBeGreaterThan(500)
  }
})
