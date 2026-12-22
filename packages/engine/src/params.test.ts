import { describe, expect, test } from 'bun:test'
import { PARAM_SPECS, paramApplies, type Params } from './params'
import { MAX_AXES, newProject, paramsAt, projectToIR, type Project } from './project'
import { decoProject } from './styles/deco/presets'
import { organicProject } from './styles/organic/presets'

/** Everything a param can reach: metrics, glyph outlines and advances, kerning, features. */
const output = (p: Project, params: Params) => {
  const m = { ...p.masters[0], params }
  const ir = projectToIR({ ...p, masters: [m], instances: [{ name: 'R', location: m.location, weightClass: 400 }] })
  return JSON.stringify([ir.metrics, ir.slant, ir.masters[0].glyphs, ir.masters[0].kerning, ir.features])
}
const nudge = (p: Params, k: keyof Params) => {
  const s = PARAM_SPECS.find((x) => x.key === k)!
  if (s.options) return s.options.find((o) => o !== p[k])!
  const v = p[k] as number, up = (v - s.min!) / (s.max! - s.min!) < 0.7
  return v + (s.max! - s.min!) * (up ? 0.2 : -0.2)
}

describe('paramApplies', () => {
  const sans = newProject('s'), deco = decoProject('d', 'prisma'), elastic: Project = { ...newProject('e'), library: 'elastic' }
  const states: [string, Project, Partial<Params>][] = [
    ['sans flat', sans, {}],
    ['sans round slab', sans, { terminal: 'round', serif: 'slab' }],
    ['sans book serifs', sans, { serif: 'bracket', stress: -15, contrast: 0.5 }],
    ['prisma', deco, {}],
    ['orbita', deco, { terminal: 'round' }],
    ['sigilo', deco, { construction: 'line', contrast: 0 }],
    ['elastic', elastic, {}],
    ['organic', organicProject('o'), {}],
  ]
  for (const [name, p, over] of states)
    test(`${name}: a param is disabled exactly when changing it changes nothing`, () => {
      const params = { ...p.masters[0].params, ...over }, ref = output(p, params)
      const live = PARAM_SPECS.filter((s) => output(p, { ...params, [s.key]: nudge(params, s.key) }) !== ref).map((s) => s.key)
      expect(PARAM_SPECS.filter((s) => paramApplies(p.library, params, s.key)).map((s) => s.key)).toEqual(live)
    }, 360_000) // organic takes ~40 s on an M-series Mac and up to 159 s on a CI runner with four files at a time
})

describe('paramsAt', () => {
  const base = newProject('g')
  const corner = (wght: number, wdth: number, weight: number) => ({ id: `${wght}-${wdth}`, name: `${wght} ${wdth}`, location: { wght, wdth }, params: { ...base.masters[1].params, weight } })
  const grid: Project = {
    ...base,
    axes: [base.axes[0], { tag: 'wdth', name: 'Width', min: 75, default: 100, max: 100 }],
    masters: [corner(300, 75, 40), corner(800, 75, 140), corner(300, 100, 60), corner(800, 100, 160)],
  }

  test('blends a full master grid multilinearly', () => {
    expect(paramsAt(grid, { wght: 550, wdth: 87.5 }).weight).toBeCloseTo(100)
  })

  test('too many axes (or too few masters for the grid) fall back to the first axis instead of 2^axes corners', () => {
    const axes = Array.from({ length: 40 }, (_, i) => ({ tag: `a${i}`, name: `A${i}`, min: 0, default: 0, max: 1 }))
    const huge: Project = { ...base, axes: [base.axes[0], ...axes], masters: [base.masters[0], base.masters[2]] }
    expect(huge.axes.length).toBeGreaterThan(MAX_AXES)
    expect(paramsAt(huge, { wght: 300 }).weight).toBe(base.masters[0].params.weight)
    expect(paramsAt({ ...grid, masters: grid.masters.slice(0, 3) }, { wght: 300, wdth: 75 }).weight).toBe(40)
  })
})
