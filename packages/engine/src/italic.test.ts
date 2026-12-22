import { expect, test } from 'bun:test'
import { buildWithParams, fracturaProject, italicOf, masterParams, newProject, projectToIR, signature, type Params, type Project } from './index'

const lean = (p: Project, slant: number): Project => ({ ...p, masters: p.masters.map((m) => ({ ...m, params: { ...m.params, slant } })) })

test('a family that leans is named as an italic; an upright one and the fractura are not', () => {
  const p = newProject('x', 'X'), up = projectToIR(p), it = projectToIR(lean(p, 9))
  expect([up.masters.map((m) => m.style), up.instances!.map((i) => i.name), up.masters.some((m) => m.italic)]).toEqual([['Light', 'Regular', 'ExtraBold'], p.instances.map((i) => i.name), false])
  expect(it.masters.map((m) => m.style)).toEqual(['Light Italic', 'Italic', 'ExtraBold Italic'])
  expect(it.instances!.map((i) => i.name)).toEqual(['Light Italic', 'Italic', 'Medium Italic', 'SemiBold Italic', 'Bold Italic', 'ExtraBold Italic'])
  expect([it.slant, it.masters.every((m) => m.italic)]).toEqual([9, true])
  const f = projectToIR(fracturaProject('f', 'F'))
  expect([f.slant, ...f.masters.map((m) => m.style)].join()).not.toContain('Italic')
})

const book = (over: Partial<Params> = {}): Project => {
  const p = newProject('r', 'R')
  return { ...p, masters: p.masters.map((m) => ({ ...m, params: { ...m.params, serif: 'bracket', contrast: 0.56, stress: -18, xHeight: 452, ascender: 706, ...over } })) }
}
const names = (it: Project) => Object.keys(it.glyphEdits).filter((n) => it.glyphEdits[n].drawing)

test('the italic of a book roman is cursive: its own lowercase, not the roman leaning', () => {
  const p = book(), it = italicOf(p), q = masterParams(it.masters[1])
  expect(names(it)).toEqual(expect.arrayContaining([...'abcdefghijklmnopqrstuvwxyz']))
  expect([p.glyphEdits, it.meta.family, it.id === p.id, q.slant >= 9 && q.slant <= 12, q.width < p.masters[1].params.width]).toEqual([{}, 'R', false, true, true])
  const at = (n: string) => buildWithParams(it, q, new Set([n]))[0]
  // f goes below the line; i, n and u leave with a hook instead of standing on serifs
  expect(at('f').yMin).toBeLessThan(q.descender * 0.8)
  expect(projectToIR(it).masters.map((m) => m.style)).toEqual(['Light Italic', 'Italic', 'ExtraBold Italic'])
})

test('italic masters interpolate and keep the weight of the knobs', () => {
  const it = italicOf(book()), [light, , bold] = it.masters.map((m) => buildWithParams(it, masterParams(m)))
  light.forEach((g, i) => expect([g.name, signature(g.contours)]).toEqual([g.name, signature(bold[i].contours)]))
  expect(bold.find((g) => g.name === 'n')!.advance).toBeGreaterThan(light.find((g) => g.name === 'n')!.advance)
})

test('a sans changes only its a; other libraries have no italic to derive', () => {
  expect(names(italicOf(newProject('s')))).toEqual(['a'])
  expect(() => italicOf(fracturaProject('f', 'F'))).toThrow()
})
