import { expect, test } from 'bun:test'
import { LIQUID_PRESETS } from '../index'
import { newComposition } from '../schema'
import { type Fitness, fitness } from './fitness'

const piece = (liquid: object, text = 'hola') => newComposition('x', text, { source: { kind: 'liquid' }, seed: 5, liquid } as never)
const report = (liquid: object, text?: string) => fitness(piece(liquid, text)) as Fitness
const check = (r: Fitness, id: string) => r.checks.find((k) => k.id === id)!

test('the balanced Líquida is fit, with the piece word set as a font', () => {
  const r = report(LIQUID_PRESETS.find((p) => p.id === 'equilibrada')!.style)
  expect([r.verdict, r.missing]).toEqual(['apta', []])
  expect(r.word!.box[2]).toBeGreaterThan(r.word!.box[3])
  expect(check(r, 'qa').status).toBe('pendiente')
})

test('an eye behind a hairline is a warning, not a closed eye', () => {
  const contour = check(report(LIQUID_PRESETS.find((p) => p.id === 'mercurio')!.style), 'contorno')
  expect(contour.status).toBe('aviso')
  expect(contour.shapes!.map((s) => s.label)).toContain('o')
  expect(contour.shapes!.every((s) => s.paths.length === 1)).toBe(true)
})

test('an edition without the basic characters is not a typeface yet', () => {
  const r = report({ edition: 2 })
  expect(r.verdict).toBe('no')
  expect(check(r, 'cobertura').detail).toContain('ñ')
})

test('species whose letters are not glyphs say why', () => {
  expect(fitness(newComposition('x', 'hola', { source: { kind: 'organic' } } as never))).toContain('Espina')
  expect(typeof fitness(newComposition('x', 'hola', { source: { kind: 'font', project: 'demo' } } as never))).toBe('string')
})
