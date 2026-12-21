import { describe, expect, test } from 'bun:test'
import { DEFAULT_PARAMS, type Params } from '../../params'
import { buildGlyphs } from '../../build'
import { DECO_GLYPHS } from '.'
import { decoProject } from './presets'
import { runChecks } from '../../checks'

const sig = (gs: ReturnType<typeof buildGlyphs>) => Object.fromEntries(gs.map((g) => [g.name, g.contours.map((c) => c.map((s) => s.kind).join('')).join('|')]))
const base = decoProject('t', 'prisma').masters[0].params
const family = (over: Partial<Params>) => [
  { weight: 100, stencil: 0, cutWidth: 0 },
  { weight: 190, stencil: 0, cutWidth: 30 },
  { weight: 115, stencil: 60, cutWidth: 16 },
  { weight: 190, stencil: 60, cutWidth: 16, contrast: 0.4, width: 1.2, aperture: 1, squareness: 1, spacing: 1.4 },
  { weight: 60, stencil: 30, cutWidth: 4, contrast: 0.1, width: 0.8, aperture: 0, squareness: 0 },
].map((v) => ({ ...base, ...over, ...v }))

describe('deco library', () => {
  for (const [name, over] of [['prisma', {}], ['orbita', { terminal: 'round' }], ['sigilo', { construction: 'line', contrast: 0 }], ['sigilo round', { construction: 'line', contrast: 0, terminal: 'round' }]] as [string, Partial<Params>][])
    test(`${name}: topology does not depend on numeric params (gap 0 included)`, () => {
      const sets = family(over).map((p) => sig(buildGlyphs(DECO_GLYPHS, p)))
      for (const s of sets.slice(1)) expect(s).toEqual(sets[0])
    })

  test('every glyph is finite with ink inside the accent/descender band', () => {
    for (const over of [{}, { construction: 'line', terminal: 'round' }] as Partial<Params>[]) for (const p of family(over)) for (const g of buildGlyphs(DECO_GLYPHS, p)) {
      expect(Number.isFinite(g.advance) && g.contours.every((c) => c.every((s) => Number.isFinite(s.p0.x + s.p0.y + s.p1.x + s.p1.y)))).toBe(true)
      if (g.contours.length) expect(g.yMax <= 950 && g.yMin >= -200).toBe(true)
    }
  })

  test('sigilo round: round caps land on the flat cut lines (same vertical extents, never wider)', () => {
    for (const weight of [35, 190]) {
      const p = { ...decoProject('s', 'sigilo').masters[0].params, weight }
      const flat = buildGlyphs(DECO_GLYPHS, p), round = buildGlyphs(DECO_GLYPHS, { ...p, terminal: 'round' })
      expect(sig(round).H).not.toEqual(sig(flat).H)
      round.forEach((g, i) => {
        if (!g.contours.length) return
        expect(g.yMin).toBeGreaterThanOrEqual(flat[i].yMin - 1)
        expect(g.yMax).toBeLessThanOrEqual(flat[i].yMax + 1)
        expect(g.xMax - g.xMin).toBeLessThanOrEqual(flat[i].xMax - flat[i].xMin + 1)
      })
    }
  })

  test('presets pass lab compatibility checks', () => {
    for (const d of ['prisma', 'orbita', 'sigilo'] as const) {
      const errors = runChecks(decoProject(d, d)).filter((c) => c.severity === 'error' && c.id.startsWith('compat'))
      expect(errors).toEqual([])
    }
  })

  test('sans defaults keep the display params neutral', () => {
    expect([DEFAULT_PARAMS.stencil, DEFAULT_PARAMS.cutWidth, DEFAULT_PARAMS.construction]).toEqual([0, 0, 'solid'])
  })
})
