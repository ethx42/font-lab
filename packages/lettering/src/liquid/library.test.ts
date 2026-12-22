import { expect, test } from 'bun:test'
import { TARGET_CODEPOINTS, buildWithParams, flatten, glyphCodepoints, glyphDefs, owedChars, paramApplies, paramsAt, projectToIR } from '@lab/engine'
import { LIQUID_PRESETS, fromPiece, liquidGlyphs, newComposition } from '../index'
import { fitContour } from './curves'
import { liquidStyle } from './style'

const piece = newComposition('x', 'hola', { source: { kind: 'liquid' }, seed: 5, liquid: LIQUID_PRESETS[0].style } as never)
const project = (() => {
  const p = fromPiece(piece, 'liquida', 'Liquida')
  if (typeof p === 'string') throw new Error(p)
  return p
})()
const names = new Set(['a', 'A', 'o', 'n', 'ntilde', 'space', 'two', 'uni0125'])

test('a piece becomes a static project that keeps knobs and a seed, never an outline', () => {
  expect([project.library, project.axes.length, project.masters.length, project.instances.length]).toEqual(['liquid', 0, 1, 1])
  expect(project.masters[0].params.species).toEqual({ style: piece.liquid, seed: 5 } as never)
  expect(JSON.stringify(project)).not.toContain('contours')
  expect(fromPiece(newComposition('x', 'hola', { source: { kind: 'organic' } } as never), 'a', 'A')).toContain('Espina')
})

test('it covers the whole of Latin Core with unique names and owes nothing', () => {
  const defs = glyphDefs('latin-core', 'liquid'), points = defs.flatMap(glyphCodepoints)
  expect(new Set(defs.map((d) => d.name)).size).toBe(defs.length)
  expect(new Set(points).size).toBe(points.length)
  expect(TARGET_CODEPOINTS['latin-core'].filter((u) => !points.includes(u))).toEqual([])
  expect(owedChars(project)).toEqual([])
})

test('no glyph of any starting point has an advance a font cannot hold', () => {
  const signs = new Set(glyphDefs('latin-core', 'liquid').filter((d) => !d.kl || d.unicode === 0x2c6 || d.unicode === 0x2c7).map((d) => d.name))
  for (const g of buildWithParams(project, paramsAt(project, {}), signs)) expect(g.advance, g.name).toBeGreaterThan(40)
})

test('its glyphs stand on whole advances, one drawing for both cases, and are the same every time', () => {
  const build = () => new Map(buildWithParams(project, paramsAt(project, {}), names).map((g) => [g.name, g])), g = build()
  expect(g.size).toBe(names.size)
  for (const x of g.values()) expect(Number.isInteger(x.advance) && x.advance > 0, x.name).toBe(true)
  expect(g.get('A')!.contours).toEqual(g.get('a')!.contours)
  expect(build().get('ntilde')!.contours).toEqual(g.get('ntilde')!.contours)
  expect(['spacing', 'weight', 'xHeight'].map((k) => paramApplies('liquid', project.masters[0].params, k as never))).toEqual([true, false, false])
})

test('curves follow the traced outline within a unit or so, with a fraction of its points', () => {
  for (const { char, contours } of liquidGlyphs([...'aons'], liquidStyle(LIQUID_PRESETS[0].style), 5))
    for (const poly of contours) {
      const fit = fitContour(poly), line = flatten(fit, 24)
      expect(fit.length, char).toBeLessThan(poly.length / 2)
      fit.forEach((s, i) => expect(s.p1, char).toEqual(fit[(i + 1) % fit.length].p0))
      const off = Math.max(...poly.map((p) => Math.min(...line.map((a, i) => {
        const b = line[(i + 1) % line.length], dx = b.x - a.x, dy = b.y - a.y, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)))
        return Math.hypot(p.x - a.x - dx * t, p.y - a.y - dy * t)
      }))))
      expect(off, char).toBeLessThan(1.5)
    }
})

test('a library nobody signed in is an error, not a sans in disguise', () => {
  expect(() => glyphDefs('latin-core', 'nada' as never)).toThrow('Unknown glyph library')
  expect(() => projectToIR({ ...project, library: 'nada' as never })).toThrow()
})
