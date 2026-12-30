import { expect, test } from 'bun:test'
import { passing } from './room'

test('a passing row is marked with its height at rest, which is also its least height', () => {
  expect(passing(24)).toEqual({ 'data-passing': 24, style: { minHeight: 24 } })
  expect(passing()).toEqual({ 'data-passing': 0, style: { minHeight: 0 } })
})
