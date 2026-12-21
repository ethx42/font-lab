import { describe, expect, test } from 'bun:test'
import type { Glyph } from '../build'
import { type Contour, bounds, pt, reverseContour } from '../geometry'
import { buildWithParams, newProject } from '../project'
import { counters } from './colour'
import { confusionMatrix, ncc, shapeDistance, shapeOf, silhouette } from './confusion'
import { perceptFont } from './font'
import { markStability } from './marks'
import { fontForMaster, perceive } from './index'
import { eyeSigma, gaussianBlur, gaussianKernel, gridFor, psfSigma, rasterize } from './raster'
import { perceivedWhite } from './white'

const poly = (...xy: number[]): Contour => {
  const ps = Array.from({ length: xy.length / 2 }, (_, i) => pt(xy[2 * i], xy[2 * i + 1]))
  return ps.map((p, i) => ({ kind: 'L' as const, p0: p, p1: ps[(i + 1) % ps.length] }))
}
const box = (x0: number, y0: number, x1: number, y1: number) => poly(x0, y0, x1, y0, x1, y1, x0, y1)
const K = 0.5522847498
const circle = (cx: number, cy: number, r: number): Contour => {
  const P = (x: number, y: number) => pt(cx + x * r, cy + y * r)
  const q = (a: [number, number], b: [number, number], c: [number, number], d: [number, number]) => ({ kind: 'C' as const, p0: P(...a), c1: P(...b), c2: P(...c), p1: P(...d) })
  return [q([1, 0], [1, K], [K, 1], [0, 1]), q([0, 1], [-K, 1], [-1, K], [-1, 0]), q([-1, 0], [-1, -K], [-K, -1], [0, -1]), q([0, -1], [K, -1], [1, -K], [1, 0])]
}
const total = (a: Float32Array) => a.reduce((s, v) => s + v, 0)
const bytes = (a: Float32Array) => Buffer.from(a.buffer, a.byteOffset, a.byteLength)

/** A hand-made glyph (units), for tests that must not depend on any library. */
const glyph = (name: string, ch: string, contours: Contour[], advance: number): Glyph => {
  const b = bounds(contours)!
  return { name, unicode: ch.codePointAt(0)!, category: 'lower', advance, lsb: b.xMin, rsb: advance - b.xMax, contours, xMin: b.xMin, xMax: b.xMax, yMin: b.yMin, yMax: b.yMax, anchorX: advance / 2 }
}

/** Lab Sans regular, a subset large enough for the documented pairs and the j case. */
const SUBSET = ['n', 'o', 'H', 'O', 'a', 'c', 'd', 'e', 'i', 'j', 'l', 'm', 'r', 's', 'b', 'I', 'E', 'G', 'S', 'zero', 'one', 'five', 'six']
const labSans = (only?: string[]) => {
  const p = newProject('perception')
  const m = p.masters[1]
  return perceptFont(buildWithParams(p, m.params, only ? new Set(only) : undefined), { xHeight: m.params.xHeight, capHeight: m.params.capHeight })
}

describe('rasterizer', () => {
  const g = { x0: 0, y1: 100, scale: 1, w: 100, h: 100 }

  test('a pixel-aligned square covers exactly its area, and nothing else', () => {
    const img = rasterize([box(10, 20, 30, 60)], g)
    expect(total(img)).toBe(800)
    expect(img[(100 - 40) * 100 + 20]).toBe(1)
    expect(img[(100 - 70) * 100 + 20]).toBe(0)
  })

  test('an unaligned square covers its area within 0.1 %', () => {
    const img = rasterize([box(3.3, 4.7, 71.55, 63.05)], g)
    expect(Math.abs(total(img) / (68.25 * 58.35) - 1)).toBeLessThan(0.001)
  })

  test('a circle covers πr² within 0.5 %, large or small', () => {
    for (const r of [40, 10, 3]) expect(Math.abs(total(rasterize([circle(50.3, 49.6, r)], g)) / (Math.PI * r * r) - 1)).toBeLessThan(0.005)
  })

  test('nonzero winding: overlapping strokes fill their union, a reversed inner contour is a hole', () => {
    expect(total(rasterize([box(10, 10, 50, 50), box(30, 30, 70, 70)], g))).toBe(1600 + 1600 - 400)
    expect(total(rasterize([box(10, 10, 50, 50), reverseContour(box(20, 20, 40, 40))], g))).toBe(1600 - 400)
    expect(Math.max(...rasterize([box(10, 10, 50, 50), box(10, 10, 50, 50)], g))).toBe(1)
  })

  test('grids keep the ink and a 3σ pad', () => {
    const grid = gridFor(-12.5, 512, -210, 730, 0.048, 4)
    expect(grid.x0).toBeLessThanOrEqual(-12.5 - 4 / 0.048 + 1e-9)
    expect(grid.y1).toBeGreaterThanOrEqual(730 + 4 / 0.048 - 1e-9)
  })
})

describe('eye', () => {
  test('the kernel sums to 1 and the blur conserves ink', () => {
    expect(gaussianKernel(1.7).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12)
    const img = rasterize([box(30, 30, 60, 70)], { x0: 0, y1: 100, scale: 1, w: 100, h: 100 })
    expect(total(gaussianBlur(img, 100, 100, 2.5))).toBeCloseTo(total(img), 2)
  })

  test('the PSF grows with distance and eccentricity and scales with the raster', () => {
    expect(eyeSigma('far')).toBeCloseTo(2 * eyeSigma('reading'), 12)
    expect(eyeSigma('glance')).toBeGreaterThan(eyeSigma('reading'))
    expect(eyeSigma('squint')).toBeGreaterThan(eyeSigma('glance'))
    expect(psfSigma(12, 'reading', 48)).toBeCloseTo(4 * psfSigma(12, 'reading'), 12)
    // a CSS px is an angle: the eye's σ in CSS px does not depend on the size read
    expect(psfSigma(9, 'reading')).toBe(psfSigma(16, 'reading'))
  })
})

describe('determinism', () => {
  test('the same outlines give the same numbers, bit for bit', () => {
    const contours = labSans(['a']).byChar.get('a')!.contours
    const grid = gridFor(0, 600, -20, 560, 0.096, 6)
    const a = gaussianBlur(rasterize(contours, grid), grid.w, grid.h, 2.2)
    const b = gaussianBlur(rasterize(contours, grid), grid.w, grid.h, 2.2)
    expect(bytes(a).equals(bytes(b))).toBe(true)
    const r1 = JSON.stringify(perceive(labSans(SUBSET)))
    const r2 = JSON.stringify(perceive(labSans(SUBSET)))
    expect(r1).toBe(r2)
    expect(r1).not.toContain('NaN')
  })
})

describe('perceived white', () => {
  test('null test, synthetic: controls drawn and spaced alike deviate exactly 0', () => {
    const stems = [box(60, 0, 140, 500), box(360, 0, 440, 500)]
    const caps = [box(70, 0, 160, 700), box(430, 0, 520, 700)]
    const font = perceptFont([glyph('n', 'n', stems, 500), glyph('o', 'o', stems, 500), glyph('H', 'H', caps, 590), glyph('O', 'O', caps, 590)], { xHeight: 500, capHeight: 700 })
    const w = perceivedWhite(font)
    // no figures: the 00 control is blind
    expect(w.controls.map((c) => c.dev)).toEqual([0, 0, 0, 0, null])
    expect(w.noise).toBe(0)
    // 60 + 60 units of paper, greyed near the stems by the blur
    expect(w.reference.x).toBeGreaterThan(60)
    expect(w.reference.x).toBeLessThanOrEqual(120)
  })

  test('null test, Lab Sans: each control pair stays within the noise floor (x band 3 %, caps 10 %)', () => {
    const w = perceivedWhite(labSans(SUBSET))
    const dev = Object.fromEntries(w.controls.map((c) => [c.pair, Math.abs(c.dev ?? 1)]))
    expect(dev.nn).toBeLessThan(0.03)
    expect(dev.oo).toBeLessThan(0.03)
    expect(dev.HH).toBeLessThan(0.1)
    expect(dev.OO).toBeLessThan(0.1)
    expect(w.reliable).toBe(true)
  })

  test('the wide gap before j in Lab Sans is an outlier side', () => {
    const w = perceivedWhite(labSans())
    const j = w.sides.find((s) => s.glyph === 'j' && s.side === 'left')!
    expect(j.dev).toBeGreaterThan(0.5)
    expect(j.z).toBeGreaterThanOrEqual(3.5)
  })
})

describe('confusion and counters', () => {
  test('a silhouette matches itself and the documented pairs resolve, runs included', () => {
    const font = labSans(SUBSET)
    const a = silhouette(font, 'a', 12)
    expect(ncc(a, a).score).toBeCloseTo(1, 9)
    const doc = perceive(font).confusion.sizes[1].documented
    expect(doc.find((d) => d.a === 'rn' && d.b === 'm')?.status).toBe('ok')
    expect(doc.find((d) => d.a === 'c' && d.b === 'e')?.score).toBeGreaterThan(0.5)
  })

  test('a counter stays open while it is larger than the blur and reads as ink when it is not', () => {
    const ring = (inner: number) => glyph('o', 'o', [circle(300, 300, 280), reverseContour(circle(300, 300, inner))], 600)
    const open = counters(ring(150), 12)
    expect(open.length).toBe(1)
    expect(open[0].lightest).toBeGreaterThan(0.9)
    expect(counters(ring(28), 12)[0].lightest).toBeLessThan(0.5)
  })

  test('fontForMaster reads the master like the server builds it', () => {
    const p = newProject('fm')
    const font = fontForMaster(p, { master: p.masters[1], glyphs: buildWithParams(p, p.masters[1].params, new Set(['n', 'H'])), kern: [] })
    expect(font.xBand[1]).toBeGreaterThan(500)
    expect(font.capBand[1]).toBeGreaterThan(font.xBand[1])
  })
})

describe('phase 2: shape, marks and the letter body', () => {
  test('the build descriptor: a frame has one closed counter, a C none; a silhouette is at distance 0 from itself', () => {
    const O = glyph('O', 'O', [box(50, 0, 550, 700), reverseContour(box(170, 120, 430, 580))], 600)
    const C = glyph('C', 'C', [box(50, 0, 170, 700), box(170, 0, 550, 120), box(170, 580, 550, 700)], 600)
    const font = perceptFont([O, C], { xHeight: 500, capHeight: 700 })
    const so = shapeOf(silhouette(font, 'O', 48)), sc = shapeOf(silhouette(font, 'C', 48))
    expect(so.holes).toBe(1)
    expect(sc.holes).toBe(0)
    expect(shapeDistance(so, so)).toBe(0)
    expect(shapeDistance(so, sc)).toBeGreaterThan(0.1)
  })

  test('text sizes rank by NCC alone; display sizes may promote a pair whose build agrees', () => {
    const c = confusionMatrix(labSans(SUBSET), { sizes: [12, 48], top: 400 })
    const at12 = c.sizes[0].top
    expect(at12.every((p, i) => i === 0 || at12[i - 1].score >= p.score)).toBe(true)
    const at48 = c.sizes[1].top
    expect(at48.some((p, i) => i > 0 && at48[i - 1].score < p.score)).toBe(true)
  })

  test('a mark that only gets bolder is stable; one that fills in to a blob is flagged, per mark type', () => {
    const zig = (t: number) => poly(100, 560, 200, 660, 300, 560, 400, 660, 400, 660 + t, 300, 560 + t, 200, 660 + t, 100, 560 + t)
    const n = box(60, 0, 440, 500)
    const font = (tilde: Contour) => perceptFont([glyph('n', 'n', [n], 500), glyph('ntilde', 'ñ', [n, tilde], 500)], { xHeight: 500, capHeight: 700 })
    const light = font(zig(40))
    expect(markStability(light, [{ id: 'bold', font: font(zig(70)) }])[0].outliers).toEqual([])
    const blob = markStability(light, [{ id: 'blob', font: font(poly(100, 560, 400, 560, 400, 720, 100, 720)) }])[0]
    expect(blob.outliers).toEqual(['ñ'])
    expect(blob.types[0].filled).toBe(true)
  })

  test('Lab Sans Regular → Bold: no unstable marks, and the dieresis dots read as dots (IoU ≥ 0.9 piece by piece)', () => {
    const p = newProject('marks')
    const only = new Set(['a', 'adieresis', 'o', 'odieresis', 'u', 'udieresis', 'n', 'ntilde', 'c', 'ccedilla', 'e', 'eacute'])
    const at = (m: (typeof p.masters)[number]) => perceptFont(buildWithParams(p, m.params, only), { xHeight: m.params.xHeight, capHeight: m.params.capHeight })
    const r = markStability(at(p.masters[1]), [{ id: 'bold', font: at(p.masters[2]) }])[0]
    expect(r.outliers).toEqual([])
    expect(r.types.find((t) => t.type === 'dieresis')!.iou).toBeGreaterThan(0.9)
  })

  test('body mode: a hairline tendril reaching into the neighbour does not change the white between letter bodies', () => {
    const stems = [box(60, 0, 140, 500), box(360, 0, 440, 500)]
    const caps = [box(70, 0, 160, 700), box(430, 0, 520, 700)]
    const make = (extra: Contour[]) => perceptFont([glyph('n', 'n', [...stems, ...extra], 500), glyph('o', 'o', [...stems, ...extra], 500), glyph('H', 'H', caps, 590), glyph('O', 'O', caps, 590)], { xHeight: 500, capHeight: 700 })
    const plain = perceivedWhite(make([]), { body: true }).reference.x
    const tendril = make([box(440, 240, 590, 246)])
    expect(perceivedWhite(tendril).reference.x).toBeLessThan(plain * 0.97)
    expect(Math.abs(perceivedWhite(tendril, { body: true }).reference.x / plain - 1)).toBeLessThan(0.02)
  })
})
