/// <reference types="bun" />
import { afterAll, expect, test } from 'bun:test'
import { newProject } from '@lab/engine'
import { createElement } from 'react'
import { useDraw } from '../lib/drawing'
import { onScreen } from '../lib/dom.fixture'
import { useStore } from '../lib/store'
import { GlyphEditor } from './GlyphEditor'

const had = (globalThis as { document?: object }).document
afterAll(() => void ((globalThis as { document?: object }).document = had))
test('ghosts: the master the page is at is not among the other weights, also when the location leaves an axis out', async () => {
  const x = newProject('espina', 'Espina')
  useStore.setState({ server: 'offline', mode: 'glyph', glyph: 'n', location: { wght: 400 }, project: { ...x, axes: [...x.axes, { tag: 'GROW', name: 'Grow', min: 0, default: 0, max: 100 }], masters: x.masters.map((m) => ({ ...m, location: { ...m.location, GROW: 0 } })) } })
  useDraw.setState({ weights: true }); (globalThis as { document?: object }).document = { activeElement: null, addEventListener() {}, removeEventListener() {}, querySelectorAll: () => [] }
  await onScreen(createElement(GlyphEditor), async (screen) => {
    expect(screen.all('PATH').filter((n) => (n.attributes.class ?? n.attributes.className) === 'other').length).toBe(2)
  })
})
