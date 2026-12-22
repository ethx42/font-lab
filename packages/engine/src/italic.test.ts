import { expect, test } from 'bun:test'
import { fracturaProject, newProject, projectToIR, type Project } from './index'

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
