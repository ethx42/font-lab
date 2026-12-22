import { expect, test } from 'bun:test'
import { bounds, contourArea, defaultMaster, flatten, glyphCodepoints, glyphDefs, owedChars, resolve, type Params } from '@lab/engine'
import { newOsario } from './library'

const project = newOsario('o', 'O'), defs = glyphDefs('latin-core', 'osario')
const draw = (ch: string, patch: Partial<Params> = {}) => defs.find((d) => glyphCodepoints(d).includes(ch.codePointAt(0)!))!.draw(resolve({ ...defaultMaster(project).params, ...patch }))
/** Loops of ink that do not touch each other. */
const pieces = (ch: string) => {
  const areas = draw(ch).contours!.map(contourArea), sign = Math.sign(areas.reduce((m, a) => (Math.abs(a) > Math.abs(m) ? a : m), 0))
  return areas.filter((a) => a * sign > 0).length
}

test('it owes no character, and none is drawn twice', () => {
  expect(owedChars(project)).toEqual([])
  const all = defs.flatMap(glyphCodepoints)
  expect(new Set(all).size).toBe(all.length)
})

test('no letter comes apart, however open its cells', () => {
  for (const ch of 'abcdefghklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789') expect([ch, pieces(ch)]).toEqual([ch, 1])
})

test('letters are pierced, spaced, and reach beyond their body', () => {
  for (const ch of 'noHOS') {
    const d = draw(ch), b = bounds(d.contours!)!, advance = d.lsb! + b.xMax - b.xMin + d.rsb!
    expect(d.contours!.length, ch).toBeGreaterThan(6)
    expect(advance, ch).toBeGreaterThan(250)
    expect(b.yMin, ch).toBeLessThan(-60)
  }
})

test('a glyph is always the same one, and each of its knobs changes it', () => {
  const shape = (p: Partial<Params> = {}) => JSON.stringify(draw('R', p).contours!.map((c) => flatten(c, 2)))
  expect(shape()).toBe(shape({ spacing: 1.2 }))
  for (const k of ['weight', 'width', 'capHeight', 'taper', 'branch', 'web', 'hook', 'engrave', 'chaos'] as const) expect(shape({ [k]: defaultMaster(project).params[k] * 0.8 }), k).not.toBe(shape())
})
