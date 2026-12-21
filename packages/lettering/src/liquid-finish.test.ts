import { describe, expect, test } from 'bun:test'
import { circle } from './brush'
import { compose } from './compose'
import type { Pt } from './geom'
import { fillCoverage, fuse, liquidField, liquidLayers, pillowHeight, rasterize, signedDistance } from './liquid-finish'
import { renderPdf } from './pdf'
import { liquidOpts, renderSvg } from './render'
import { assertSafeSvg } from './sanitize'
import { type Finish, newComposition } from './schema'
import { organicSource } from './sources'

const piece = (finish: Partial<Finish> = {}) =>
  newComposition('t', 'nasqa', { seed: 7, layout: { path: { kind: 'line' }, tracking: 0.12 }, style: { grow: 0.2, web: 0.2 }, canvas: { width: 900, height: 500 }, finish: { kind: 'liquid', ink: '#111111', background: '#f2f0eb', ...finish } })
const render = (finish: Partial<Finish> = {}, fast = false) => {
  const c = piece(finish)
  return renderSvg(compose(c, organicSource()), { finish: c.finish, fast })
}
const rect = (x0: number, y0: number, x1: number, y1: number): Pt[] => [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }]
const distanceTo = (polys: Pt[][], n: number) => {
  const cov = new Float32Array(n * n)
  fillCoverage(polys, cov, n, n, 1)
  return signedDistance(cov, n, n)
}
/** 4-connected components of the cells where `on` holds */
const components = (on: (q: number) => boolean, w: number, h: number) => {
  const seen = new Uint8Array(w * h)
  let count = 0
  for (let s = 0; s < w * h; s++) {
    if (seen[s] || !on(s)) continue
    count++
    const stack = [s]
    seen[s] = 1
    while (stack.length) {
      const q = stack.pop()!
      const i = q % w
      for (const p of [i > 0 ? q - 1 : -1, i < w - 1 ? q + 1 : -1, q - w, q + w])
        if (p >= 0 && p < w * h && !seen[p] && on(p)) (seen[p] = 1), stack.push(p)
    }
  }
  return count
}

describe('Cromo líquido (finish liquid)', () => {
  test('off by default; same composition, same bytes', () => {
    expect(newComposition('t', 'a').finish.kind).toBe('silver')
    expect(render()).toBe(render())
    expect(render({}, true)).toBe(render({}, true))
  })

  test('its knobs change nothing in the other finishes', () => {
    for (const kind of ['mono', 'silver'] as const) expect(render({ kind, fusion: 1, inflate: 1, env: 'strips', tones: 3 })).toBe(render({ kind }))
  })

  test('signed distance is sub-cell exact on a shallow edge (no staircase)', () => {
    const n = 80, slope = 1 / 17
    const sd = distanceTo([[{ x: -5, y: 30.3 - 5 * slope }, { x: 85, y: 30.3 + 85 * slope }, { x: 85, y: 200 }, { x: -5, y: 200 }]], n)
    let worst = 0
    for (let j = 10; j < 60; j++)
      for (let i = 15; i < 65; i++) worst = Math.max(worst, Math.abs(sd[j * n + i] - (30.3 + (i + 0.5) * slope - (j + 0.5)) / Math.hypot(1, slope)))
    expect(worst).toBeLessThan(0.15)
  })

  test('Fusión 0 is the plain union: same body as Mono, nothing added', () => {
    const c = piece({ fusion: 0 })
    const scene = compose(c, organicSource())
    const { fused, field } = liquidLayers(scene, liquidOpts(c.finish, false))
    expect(fused).toEqual([])
    expect([...field.sdf].findIndex((d, q) => Math.abs(field.cov[q] - 0.5) > 1e-6 && d < 0 !== field.cov[q] >= 0.5)).toBe(-1)
    const body = render({ kind: 'mono' }).match(/<path d="([^"]+)"/)![1]
    expect(render({ fusion: 0 })).toContain(body)
    expect(render({ fusion: 0.6 })).toContain(body)
  })

  test('more Fusión never splits: fewer or equal pieces, growing ink', () => {
    const c = piece()
    const scene = compose(c, organicSource())
    const steps = [0, 0.2, 0.4, 0.6, 0.8, 1].map((fusion) => {
      const f = liquidField(scene, { ...liquidOpts(c.finish, false), fusion, cells: 450 })
      return { pieces: components((q) => f.sdf[q] < 0, f.gw, f.gh), ink: f.sdf.reduce((s, d) => s + (d < 0 ? 1 : 0), 0) }
    })
    for (let i = 1; i < steps.length; i++) {
      expect(steps[i].pieces).toBeLessThanOrEqual(steps[i - 1].pieces)
      expect(steps[i].ink).toBeGreaterThanOrEqual(steps[i - 1].ink)
    }
    expect(steps.at(-1)!.pieces).toBeLessThan(steps[0].pieces)
  })

  test('two neighbours bridge when the blend is wide enough, and only then', () => {
    const n = 100, groups = [[[circle({ x: 30, y: 50 }, 15)]], [[circle({ x: 66, y: 50 }, 15)]]]
    const pieces = (k: number) => {
      const sd = fuse(groups, n, n, 1, k)
      return components((q) => sd[q] < 0, n, n)
    }
    expect(components((q) => rasterize(groups, n, n, 1)[q] >= 0.5, n, n)).toBe(2)
    expect(pieces(4)).toBe(2)
    expect(pieces(30)).toBe(1)
  })

  test('the pillow rises from the edge inward on a bar and a disc', () => {
    const n = 90
    for (const [name, shape] of [['bar', rect(25, -5, 65, 95)], ['disc', circle({ x: 45, y: 45 }, 22, 90)]] as const) {
      const h = pillowHeight(distanceTo([shape], n), n, n, 12, 20)
      const across = Array.from({ length: 45 }, (_, i) => h[45 * n + i])
      expect([name, across.every((v, i) => i === 0 || v >= across[i - 1] - 1e-4)]).toEqual([name, true])
      expect(across[44]).toBeGreaterThan(10)
      expect(across[10]).toBe(0)
    }
  })

  test('safe vector output for every environment, both tone counts and the fast path', () => {
    for (const env of ['horizon', 'studio', 'strips'] as const)
      for (const tones of [2, 3]) {
        const svg = render({ env, tones }, true)
        expect(() => assertSafeSvg(svg)).not.toThrow()
        expect(svg.match(/fill-rule="evenodd"/g)?.length).toBe(tones)
        expect(svg).not.toContain('<filter')
      }
    expect(() => assertSafeSvg(render())).not.toThrow()
    const c = piece({ tones: 3 })
    const pdf = new TextDecoder('latin1').decode(renderPdf(compose(c, organicSource()), { finish: c.finish }))
    expect(pdf).toContain('f*')
    expect(pdf).not.toContain('/Image')
  })
})
