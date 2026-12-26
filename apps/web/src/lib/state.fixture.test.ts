/// <reference types="bun" />
import { afterAll, expect, test } from 'bun:test'
import { flat, seed } from './state.fixture'
import { useStore } from './store'

const before = useStore.getState()
afterAll(() => useStore.setState(before, true))

test('seed puts the store in the state, and flat reads it as it is', () => {
  seed(useStore, { glyph: 'o' })
  seed(useStore, (s) => ({ glyph: `${s.glyph}n` }))
  expect(flat(useStore.getState()).glyph).toBe('on')
  expect(flat(useStore.getState())).toBe(useStore.getState())
})
