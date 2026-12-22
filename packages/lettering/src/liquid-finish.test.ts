import { describe, expect, test } from 'bun:test'
import { circle } from './brush'
import { compose } from './compose'
import type { Pt } from './geom'
import { LIQUID_PRINT, PRINT_POINTS, fillCoverage, fuse, liquidField, liquidLayers, pillowHeight, rasterize, signedDistance, switchPrint, within } from './liquid-finish'
import { renderPdf } from './pdf'
import { liquidOpts, renderSvg } from './render'
import { assertSafeSvg } from './sanitize'
import { type Finish, mergeComposition, newComposition, parseComposition } from './schema'
import { organicSource } from './sources'
import { liquidSource } from './liquid/compose'
import type { Scene } from './types'

/** the clean print of older pieces */
const CLEAN = { blacks: 0, dryness: 0, variation: 0 }

const piece = (finish: Partial<Finish> = {}) =>
  newComposition('t', 'nasqa', { seed: 7, layout: { path: { kind: 'line' }, tracking: 0.12 }, style: { grow: 0.2, web: 0.2 }, canvas: { width: 900, height: 500 }, finish: { kind: 'liquid', ink: '#111111', background: '#f2f0eb', ...CLEAN, ...finish } })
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

/** letters of the frozen first edition with every knob set, so the species' own defaults can move */
const LETTERS = {
  light: { edition: undefined, tension: 0.05, tips: 0.8, lean: 0.3, extend: 1.6, entries: 0.8, fusion: 0.8, overlap: 0.12, rhythm: 0.4 },
  heavy: { edition: undefined, tension: 0.8, tips: 0.25, lean: 0.12, extend: 1.05, entries: 0.3, fusion: 1, overlap: 0.3, rhythm: 0.4 },
}
const word = (text: string, liquid: (typeof LETTERS)[keyof typeof LETTERS], width = 1600, height = 800) =>
  newComposition('t', text, { seed: 3, source: { kind: 'liquid' }, liquid, canvas: { width, height }, finish: { kind: 'liquid', ink: '#111111', background: '#f2f0eb', ...LIQUID_PRINT } })

/** a scene of plain polygons */
const shapes = (width: number, height: number, polys: Pt[][], seed = 1): Scene => ({
  width, height, unit: 1, ribbons: [], blobs: [], seed,
  fills: polys.map((p, letter) => ({ letter, outlines: [{ start: p[0], segs: p.slice(1).map((p1) => ({ kind: 'L' as const, p1 })) }] })),
  letters: polys.map((_, index) => ({ index, char: 'x', quad: [], center: { x: 0, y: 0 }, box: { x0: 0, y0: 0, x1: 0, y1: 0 } })),
  stats: { ribbons: 0, points: 0, blobs: 0, letters: polys.length, ms: 0 },
})
const OPTS = { fusion: 0, inflate: 0.4, env: 'horizon', tones: 2, intensity: 0.7 } as const
/** share of the ink inside an x range (canvas px) that prints black, and the mask itself */
const black = (scene: Scene, print: Partial<typeof CLEAN>, from = 0, to = scene.width) => {
  const { gw, gh, c, x0, sdf, lum } = liquidLayers(scene, { ...OPTS, ...print }).field
  let ink = 0, dark = 0
  for (let q = 0; q < gw * gh; q++) {
    const x = x0 + ((q % gw) + 0.5) * c
    if (sdf[q] >= 0 || x < from || x >= to) continue
    ink++
    if (lum[q] < 0.5) dark++
  }
  return dark / ink
}

describe('Negros, Sequedad, Variación', () => {
  const thin = rect(60, 60, 84, 440), fat = circle({ x: 300, y: 250 }, 150)

  test('all at 0 or absent: the clean print, byte for byte, in every output', () => {
    const c = piece(), scene = compose(c, organicSource())
    const { blacks, dryness, variation, ...bare } = c.finish
    expect([blacks, dryness, variation]).toEqual([0, 0, 0])
    for (const fast of [false, true]) expect(renderSvg({ ...scene }, { finish: bare, fast })).toBe(renderSvg({ ...scene, seed: 99 }, { finish: c.finish, fast }))
    expect(renderPdf({ ...scene }, { finish: bare })).toEqual(renderPdf({ ...scene }, { finish: c.finish }))
  })

  test('Negros: more black as it rises, pooled in the mass rather than in an even rim', () => {
    const scene = shapes(520, 500, [thin, fat])
    const at = [0, 0.4, 0.75, 1].map((blacks) => black(scene, { blacks }, 120))
    for (let i = 1; i < at.length; i++) expect(at[i]).toBeGreaterThan(at[i - 1])
    // the disc's lower right is solid, its upper left keeps the light
    const { gw, c, x0, y0, lum } = liquidLayers(scene, { ...OPTS, blacks: 0.75 }).field
    const mean = (x: number, y: number) => {
      let s = 0
      for (let v = -6; v <= 6; v++) for (let u = -6; u <= 6; u++) s += lum[(Math.round((y - y0) / c) + v) * gw + Math.round((x - x0) / c) + u]
      return s / 169
    }
    expect(mean(365, 315)).toBeLessThan(0.2)
    expect(mean(245, 185)).toBeGreaterThan(mean(365, 315) + 0.3)
  })

  test('Variación: the same shape stops repeating along the word', () => {
    const bars = shapes(1200, 300, [0, 1, 2, 3, 4].map((i) => circle({ x: 140 + 230 * i, y: 150 }, 90)))
    const spread = (variation: number) => {
      const s = [0, 1, 2, 3, 4].map((i) => black(bars, { blacks: 0.6, variation }, 30 + 230 * i, 250 + 230 * i))
      return Math.max(...s) - Math.min(...s)
    }
    expect(spread(0.8)).toBeGreaterThan(spread(0) + 0.05)
  })

  test('Sequedad: breaks the tones up on thin and heavy letters alike, follows the seed, stays vector and inside the point budget', () => {
    for (const [weight, liquid] of Object.entries(LETTERS)) {
      const c = word('nasqa', liquid), scene = compose(c, liquidSource())
      const [clean, half, full] = [0, 0.5, 1].map((dryness) => liquidLayers({ ...scene }, { ...liquidOpts(c.finish, false), dryness }))
      expect([weight, half.tones[0].length > clean.tones[0].length, full.tones[0].length > half.tones[0].length]).toEqual([weight, true, true])
      // frayed, not erased: the light it started with is still there
      const light = (l: typeof clean) => l.field.lum.reduce((s, v) => s + v, 0)
      for (const l of [half, full]) expect(light(l) / light(clean)).toBeGreaterThan(0.85)
    }
    const c = word('nasqa', LETTERS.heavy), scene = compose(c, liquidSource())
    expect(scene.seed).toBe(3)
    expect(compose(piece(), organicSource()).seed).toBe(7)
    const tones = (seed: number) => liquidLayers({ ...scene, seed }, liquidOpts(c.finish, false)).tones
    expect(tones(3)).toEqual(tones(3))
    expect(tones(3)).not.toEqual(tones(4))
    for (const env of ['horizon', 'studio', 'strips'] as const)
      for (const fast of [false, true]) {
        const svg = renderSvg({ ...scene }, { finish: { ...c.finish, env, tones: 3, dryness: 1 }, fast })
        assertSafeSvg(svg)
        expect(svg).not.toMatch(/NaN|Infinity|<image/)
      }
    const long = word('mmmm wwww gggg ssss qqqq aaaa bbbb eeee', LETTERS.heavy, 4000, 4000)
    for (const tone of liquidLayers(compose(long, liquidSource()), { ...liquidOpts(long.finish, false), blacks: 1, dryness: 1, variation: 1 }).tones) expect(tone.reduce((s, p) => s + p.length, 0)).toBeLessThanOrEqual(PRINT_POINTS)
  }, 90_000)

  test('three tones: the mid tone never leaves the body', () => {
    const c = word('nasqa', LETTERS.light), scene = compose(c, liquidSource())
    const { tones, field: { gw, c: cell, x0, y0, sdf } } = liquidLayers(scene, { ...liquidOpts(c.finish, false), tones: 3, dryness: 1 })
    const out = tones[0].flat().map((p) => sdf[Math.floor((p.y - y0) / cell) * gw + Math.floor((p.x - x0) / cell)])
    expect(Math.max(...out)).toBeLessThan(1.5)
  })

  test('Fusión: the crop holds what the melted letters gain, so the body keeps its outer contour', () => {
    const square = rect(400, 400, 600, 600), twice = shapes(1000, 1000, [square, square])
    const reach = (print: Partial<typeof CLEAN>) => {
      const xs = liquidLayers(twice, { ...OPTS, fusion: 1, ...print }).fused.flat().map((p) => p.x)
      return [Math.min(...xs), Math.max(...xs)]
    }
    const [a, b] = reach({}), [c, d] = reach({ blacks: 0.75 })
    expect(a).toBeLessThan(350)
    expect(Math.abs(c - a)).toBeLessThan(4)
    expect(Math.abs(d - b)).toBeLessThan(4)
  })

  test('Sequedad: ink on the canvas edge wears like ink inside it', () => {
    // share of the black a bar loses to scratches, away from its own edges
    const worn = (x: number, y: number, w: number, h: number) => {
      const { gw, c, x0, y0, lum } = liquidLayers(shapes(800, 800, [rect(x, y, x + w, y + h)]), { ...OPTS, env: 'strips', intensity: 1, blacks: 1, dryness: 1 }).field
      let n = 0, white = 0
      for (let v = y + 20; v < y + h - 20; v += c) for (let u = x + 20; u < x + w - 20; u += c) (n++), (white += +(lum[Math.floor((v - y0) / c) * gw + Math.floor((u - x0) / c)] > 0.5))
      return white / n
    }
    const inside = worn(100, 300, 600, 100)
    for (const [x, y, w, h] of [[100, 0, 600, 100], [100, 700, 600, 100], [0, 300, 600, 100], [200, 300, 600, 100]]) expect(Math.abs(worn(x, y, w, h) - inside), `bar at ${x},${y}`).toBeLessThan(0.1)
  })

  test('point cap: the smallest whites go first', () => {
    const big = circle({ x: 0, y: 0 }, 50), mid = circle({ x: 0, y: 0 }, 20), small = circle({ x: 0, y: 0 }, 5)
    expect(within([small, big, mid], 1e6)).toEqual([small, big, mid])
    expect(within([small, big, mid], big.length + mid.length)).toEqual([big, mid])
  })

  test('the knobs change nothing in the other finishes', () => {
    const c = piece({ kind: 'mono' }), scene = compose(c, organicSource())
    for (const kind of ['mono', 'engrave', 'silver', 'chrome'] as const)
      expect(renderSvg({ ...scene }, { finish: { ...c.finish, kind, ...LIQUID_PRINT } })).toBe(renderSvg({ ...scene }, { finish: { ...c.finish, kind } }))
  })

  test('older pieces keep their look: nothing is written back, new and switched pieces get the new one', () => {
    const { blacks, dryness, variation, ...finish } = piece().finish
    const old = parseComposition({ ...piece(), finish })
    const knobs = (c: { finish: Finish }) => [c.finish.blacks, c.finish.dryness, c.finish.variation]
    const none = [undefined, undefined, undefined], fresh = [LIQUID_PRINT.blacks, LIQUID_PRINT.dryness, LIQUID_PRINT.variation]
    // load, save, load
    expect(JSON.stringify(parseComposition(JSON.parse(JSON.stringify(old))))).toBe(JSON.stringify(old))
    expect(Object.keys(old.finish)).not.toContain('blacks')
    // edits that leave the finish kind alone
    for (const patch of [{ seed: 9 }, { finish: { inflate: 0.7 } }, { finish: { kind: 'liquid' } }]) expect(knobs(mergeComposition(old, patch))).toEqual(none)
    // away and back
    const away = mergeComposition(old, { finish: { kind: 'silver' } })
    expect(knobs(mergeComposition(away, { finish: { kind: 'liquid' } }))).toEqual([0, 0, 0])
    // new pieces, and older ones that were never liquid
    expect(knobs(newComposition('t', 'a', { finish: { kind: 'liquid' } }))).toEqual(fresh)
    const silver = newComposition('t', 'a')
    expect(knobs(silver)).toEqual(none)
    expect(knobs(mergeComposition(silver, { finish: { kind: 'liquid' } }))).toEqual(fresh)
    // an explicit value wins
    expect(knobs(mergeComposition(silver, { finish: { kind: 'liquid', blacks: 0.2 } }))).toEqual([0.2, LIQUID_PRINT.dryness, LIQUID_PRINT.variation])
    expect(knobs(mergeComposition(old, { finish: { kind: 'mono', dryness: 0.3 } }))).toEqual([0, 0.3, 0])
    expect(switchPrint('mono', silver.finish)).toBe(silver.finish)
  })
})
