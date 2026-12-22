/// <reference types="bun" />
import { expect, test } from 'bun:test'
import { newProject } from '@lab/engine'
import { glyphProblem, kindOf } from './AddGlyph'

const p = newProject('x', 'X')

test('a new glyph needs a free name and a free character', () => {
  expect(glyphProblem(p, 'a.ss01', '')).toBeNull()
  expect(glyphProblem(p, 'bitcoin', '₿')).toBeNull()
  expect(glyphProblem(p, 'a', '')).toContain('ya está')
  expect(glyphProblem(p, 'otra', 'n')).toContain('«n»')
  expect(glyphProblem(p, '1a', '')).toContain('empieza por letra')
  expect(glyphProblem({ ...p, extra: [{ name: 'a.ss01', category: 'lower' }] }, 'a.ss01', '')).toContain('ya está')
})

test('its kind comes from the letter it varies, or from its character', () => {
  expect(['A.ss01', 'n.ss01', 'aacute.ss01'].map((n) => kindOf(p, n, ''))).toEqual(['upper', 'lower', 'lower'])
  expect(['Ж', 'ж', '٣', '¶', '₿'].map((c) => kindOf(p, 'nuevo', c))).toEqual(['upper', 'lower', 'figure', 'punct', 'symbol'])
})
