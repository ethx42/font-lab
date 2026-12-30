import { expect, test } from 'bun:test'
import { passing, standing } from './room'

test('a row that comes and goes is marked with its height at rest, which is also its least height', () => {
  expect(passing(24)).toEqual({ 'data-passing': 24, style: { minHeight: 24 } })
  expect(standing(24)).toEqual({ 'data-standing': 24, style: { minHeight: 24 } })
  expect(passing()).toEqual({ 'data-passing': 0, style: { minHeight: 0 } })
})
