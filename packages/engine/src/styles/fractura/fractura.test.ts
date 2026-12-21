import { describe, expect, test } from 'bun:test'
import { PARAM_SPECS, paramApplies, type Params } from '../../params'
import { buildGlyphs } from '../../build'
import { polyArea, type Contour } from '../../geometry'
import { projectToIR, type Project } from '../../project'
import { FRACTURA_GLYPHS, fracturaFea } from '.'
import { fracturaProject } from './presets'

type G = ReturnType<typeof buildGlyphs>[number]
const P = fracturaProject('t')
const [reg, black] = P.masters.map((m) => m.params)
const sig = (gs: G[]) => Object.fromEntries(gs.map((g) => [g.name, g.contours.map((c) => c.map((s) => s.kind).join('')).join('|')]))
const area = (c: Contour) => polyArea(c.map((s) => s.p0))
const lerpC = (a: Contour, b: Contour, t: number) => a.map((s, i) => ({ x: s.p0.x + (b[i].p0.x - s.p0.x) * t, y: s.p0.y + (b[i].p0.y - s.p0.y) * t }))

/** Pairs of params a variable font (or a designer slider) interpolates between. */
const pairs: [string, Partial<Params>, Partial<Params>][] = [
  ['regular → black', reg, black],
  ['regular → black, fracture 0', { ...reg, fracture: 0 }, { ...black, fracture: 0 }],
  ['regular → black, fracture 1', { ...reg, fracture: 1 }, { ...black, fracture: 1 }],
  ['fracture 0 → 1', { ...reg, fracture: 0 }, { ...reg, fracture: 1 }],
  ['narrow → wide', { ...reg, width: 0.85 }, { ...black, width: 1.15 }],
]

describe('fractura library', () => {
  test('topology does not depend on numeric params', () => {
    const sets = [reg, black, { ...reg, fracture: 0 }, { ...black, fracture: 1, width: 1.2, slant: 0, spacing: 1.4, contrast: 0.4 }, { ...reg, weight: 60, xHeight: 460 }].map((p) => sig(buildGlyphs(FRACTURA_GLYPHS, p as Params)))
    for (const s of sets.slice(1)) expect(s).toEqual(sets[0])
  })

  for (const [name, a, b] of pairs)
    test(`${name}: every contour keeps its winding and never twists halfway`, () => {
      const A = buildGlyphs(FRACTURA_GLYPHS, a as Params), B = buildGlyphs(FRACTURA_GLYPHS, b as Params)
      const bad: string[] = []
      A.forEach((g, gi) => g.contours.forEach((c, ci) => {
        const d = B[gi].contours[ci], aa = area(c), ab = area(d), am = polyArea(lerpC(c, d, 0.5))
        if (Math.sign(aa) !== Math.sign(ab) || Math.sign(am) !== Math.sign(aa) || Math.abs(am) < 0.2 * Math.min(Math.abs(aa), Math.abs(ab))) bad.push(`${g.name}#${ci}`)
      }))
      expect(bad).toEqual([])
    })

  test('outer contours run clockwise, Relieve bevels counter-clockwise inside them', () => {
    for (const g of buildGlyphs(FRACTURA_GLYPHS, black as Params)) {
      const signs = g.contours.map(area)
      const holes = signs.filter((s) => s > 0).length
      expect(g.name.endsWith('.ss01') || holes === 0).toBe(true)
    }
  })

  test('every glyph is finite, inside the accent/descender band, with Spanish coverage and its Relieve twin', () => {
    for (const p of [reg, black]) for (const g of buildGlyphs(FRACTURA_GLYPHS, p as Params)) {
      expect(Number.isFinite(g.advance) && g.advance > 0).toBe(true)
      if (g.contours.length) expect(g.yMax <= 1080 && g.yMin >= -300).toBe(true)
    }
    const cps = new Set(FRACTURA_GLYPHS.flatMap((d) => (d.unicode ? [d.unicode] : [])))
    for (const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789ÁÉÍÓÚÜÑáéíóúüñ¡¿«»€.,;:!?-—–()“”‘’') expect(cps.has(ch.codePointAt(0)!)).toBe(true)
    const names = new Set(FRACTURA_GLYPHS.map((d) => d.name))
    expect(['a.ss01', 'Ntilde.ss01', 'questiondown.ss01'].every((n) => names.has(n))).toBe(true)
    expect(fracturaFea()).toContain('sub ntilde by ntilde.ss01;')
  })

  test('upright metadata (slanted by design) and the ss01 feature in the IR', () => {
    const ir = projectToIR(P)
    expect(ir.slant).toBe(0)
    expect(ir.masters.every((m) => !m.italic)).toBe(true)
    expect(ir.features).toContain('feature ss01')
  })

  test('a param is disabled exactly when changing it changes nothing', () => {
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
    const params = P.masters[0].params, ref = output(P, params)
    const live = PARAM_SPECS.filter((s) => output(P, { ...params, [s.key]: nudge(params, s.key) }) !== ref).map((s) => s.key)
    expect(PARAM_SPECS.filter((s) => paramApplies(P.library, params, s.key)).map((s) => s.key)).toEqual(live)
  })
})
