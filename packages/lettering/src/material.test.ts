import { expect, test } from 'bun:test'
import { compose } from './compose'
import { liquidSource } from './liquid/compose'
import { renderPixels } from './material'
import { newComposition } from './schema'
import { organicSource } from './sources'

const piece = (kind: 'chrome' | 'silver', source: 'organic' | 'liquid') => {
  const c = newComposition('m', 'oso', { seed: 3, source: { kind: source }, canvas: { width: 600, height: 300, padding: 0.08 }, finish: { kind, grain: 0 } })
  return { c, scene: compose(c, source === 'liquid' ? liquidSource() : organicSource()) }
}
const lum = (d: Uint8ClampedArray, q: number) => (d[q * 4] + d[q * 4 + 1] + d[q * 4 + 2]) / 3

test('metal is continuous: a dense scale of tones, dark and bright, and the ground untouched', () => {
  for (const source of ['organic', 'liquid'] as const) {
    const { c, scene } = piece('chrome', source), { width, height, data } = renderPixels(scene, c.finish, 1200)
    expect([width, height, data.length]).toEqual([1200, 600, 1200 * 600 * 4])
    const tones = new Set<number>()
    for (let q = 0; q < width * height; q++) tones.add(Math.round(lum(data, q)))
    // eight stacked layers gave a handful of tones; a shaded surface fills the scale
    expect(tones.size).toBeGreaterThan(200)
    expect([data[0], data[1], data[2], data[3]]).toEqual([0, 0, 0, 255])
  }
})

test('the same piece at two sizes is the same picture', () => {
  const { c, scene } = piece('silver', 'liquid'), a = renderPixels(scene, c.finish, 600), b = renderPixels(scene, c.finish, 1200)
  let off = 0
  for (let y = 0; y < a.height; y++)
    for (let x = 0; x < a.width; x++) {
      const q = 2 * y * b.width + 2 * x, big = (lum(b.data, q) + lum(b.data, q + 1) + lum(b.data, q + b.width) + lum(b.data, q + b.width + 1)) / 4
      off += Math.abs(lum(a.data, y * a.width + x) - big)
    }
  expect(off / (a.width * a.height)).toBeLessThan(3)
})
