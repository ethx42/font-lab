import { expect, test } from 'bun:test'
import { newProject, outlineOf, type Project } from '@lab/engine'
import { fontForms, fontSource } from './engine-adapter'

const p = newProject('f', 'F'), o = outlineOf(p, 'O')
const own: Project = { ...p, extra: [{ name: 'a.ss01', category: 'lower' }, { name: 'heart', unicode: 0x2665, category: 'symbol' }, { name: 'b.ss01', category: 'lower' }], glyphEdits: { a: { drawing: outlineOf(p, 'n') }, 'a.ss01': { drawing: o }, heart: { drawing: o } } }
const plan = (q: Project, char: string, form?: string) => fontSource(q).plan({ char, override: form ? { form } : undefined } as never)

test('a piece can use drawn letters, own alternates and own characters', () => {
  expect(plan(own, 'a')!.advance).toBe(plan(p, 'n')!.advance)
  expect([fontForms(own, 'a')!.includes('ss01'), fontForms(own, 'b')!.includes('ss01'), fontForms(p, 'a')!.includes('ss01')]).toEqual([true, false, false])
  expect([plan(own, 'a', 'ss01')!.advance, plan(own, '♥')!.advance, plan(p, '♥')]).toEqual([plan(p, 'O')!.advance, plan(p, 'O')!.advance, null])
})
test('an empty canvas only has what is drawn', () => {
  const q: Project = { ...own, blank: { kept: [] } }
  expect([plan(q, 'a') === null, plan(q, 'b'), fontForms(q, 'b')]).toEqual([false, null, null])
})
