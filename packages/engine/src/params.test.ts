import { describe, expect, test } from 'bun:test'
import { PARAM_SPECS, paramApplies, type Params } from './params'
import { newProject, projectToIR, type Project } from './project'
import { decoProject } from './styles/deco/presets'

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
    ['prisma', deco, {}],
    ['orbita', deco, { terminal: 'round' }],
    ['sigilo', deco, { construction: 'line', contrast: 0 }],
    ['elastic', elastic, {}],
  ]
  for (const [name, p, over] of states)
    test(`${name}: a param is disabled exactly when changing it changes nothing`, () => {
      const params = { ...p.masters[0].params, ...over }, ref = output(p, params)
      const live = PARAM_SPECS.filter((s) => output(p, { ...params, [s.key]: nudge(params, s.key) }) !== ref).map((s) => s.key)
      expect(PARAM_SPECS.filter((s) => paramApplies(p.library, params, s.key)).map((s) => s.key)).toEqual(live)
    })
})
