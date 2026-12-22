import { describe, expect, test } from 'bun:test'
import { type Drawing, drawingProblem, mapPoints, pathContours, tidyOutline } from '../drawing'
import { contoursToSvgPath, pt } from '../geometry'
import { DEFAULT_PARAMS } from '../params'
import { type Project, buildMaster, newProject } from '../project'
import { applyCompletion, completeFrom, fitKnobs } from './index'
import { inkOf, row } from './scan'

type Layer = Record<string, { d: string; adv: number }>
const rule = async (id: string) => (await Bun.file(`${import.meta.dir}/../../../../docs/limites/reglas/${id}.json`).json())[0] as Layer
/** An empty canvas with the four letters drawn; every master after the first is a little wider than the one before. */
const canvas = (layer: Layer, masters = 1): Project => {
  const base = newProject('trazo'), ms = base.masters.slice(0, masters)
  const wider = (d: string, i: number) => (i ? contoursToSvgPath(mapPoints(pathContours(d), (_c, _i, p) => pt(p.x * (1 + i * 0.06), p.y))) : d)
  const drawing = (n: string): Drawing => tidyOutline({ kind: 'outline', masters: Object.fromEntries(ms.map((m, i) => [m.id, { d: wider(layer[n].d, i), adv: layer[n].adv * (1 + i * 0.06), spacing: 1 }])) })
  return { ...base, ...(masters === 1 && { axes: [] }), masters: ms.map((m) => ({ ...m, params: { ...DEFAULT_PARAMS } })), blank: { kept: [] }, glyphEdits: Object.fromEntries(Object.keys(layer).map((n) => [n, { drawing: drawing(n) }])) }
}
const letter = (p: Project, n: string) => buildMaster(p, p.masters[0], new Set([n]))[0].contours

describe('borrowed stroke', () => {
  test('two uneven threads stay two, thick then thin, on stems and diagonals', async () => {
    const p = canvas(await rule('hilo')), full = applyCompletion(p, completeFrom(p))
    for (const n of ['I', 'l', 'E']) { const [a, b] = row(inkOf(letter(full, n)), 200); expect((a[1] - a[0]) / (b[1] - b[0])).toBeGreaterThan(2.5) }
    expect(row(inkOf(letter(full, 'v')), 300)).toHaveLength(4)
  })
  test('a bitten edge is bitten on the same side only', async () => {
    const p = canvas(await rule('peine')), k = inkOf(letter(applyCompletion(p, completeFrom(p)), 'T')), top = k.box.yMax
    const rows = Array.from({ length: 60 }, (_, i) => row(k, top * (0.15 + i * 0.01))[0]), spread = (e: 0 | 1) => Math.max(...rows.map((r) => r[e])) - Math.min(...rows.map((r) => r[e]))
    expect(spread(0)).toBeGreaterThan(20)
    expect(spread(1)).toBeLessThan(12)
  })
  test('what is drawn does not move, and the masters stay compatible', async () => {
    for (const id of ['peine', 'hilo', 'cola']) {
      const p = canvas(await rule(id), 2), done = completeFrom(p), full = applyCompletion(p, done)
      for (const n of ['n', 'o', 'H', 'O']) expect(contoursToSvgPath(letter(full, n))).toBe(contoursToSvgPath(letter(p, n)))
      const made = done.letters.filter((l) => l.drawing)
      expect(made.length).toBeGreaterThan(40)
      for (const l of made) expect(drawingProblem(l.drawing!, p.masters.map((m) => m.id))).toBeNull()
    }
  })
  test('the light diagonals of a dry high contrast hand stay with the knobs unless asked for', () => {
    const src = newProject('source'), dry = { ...src, masters: src.masters.slice(0, 1).map((m) => ({ ...m, params: { ...m.params, contrast: 0.8 } })) }
    const layer = Object.fromEntries(['n', 'o', 'H', 'O'].map((n) => { const g = buildMaster(dry, dry.masters[0], new Set([n]))[0]; return [n, { d: contoursToSvgPath(g.contours), adv: g.advance }] }))
    const p = canvas(layer), how = (o = {}) => completeFrom(p, o).letters.find((l) => l.name === 'v')!.how
    expect(how()).toBe('perillas')
    expect(how({ hair: true })).toBe('partes')
  })
  test('it can be turned off, and the knobs are the same either way', async () => {
    const p = canvas(await rule('hilo')), off = completeFrom(p, { borrow: false })
    expect(off.letters.find((l) => l.name === 'v')!.how).toBe('perillas')
    expect(off.params).toEqual(completeFrom(p).params)
    expect(off.fit).toEqual(fitKnobs(p))
  })
})
