import { describe, expect, test } from 'bun:test'
import { type Pt, polyArea } from '../geom'
import { compose } from '../compose'
import { renderPdf } from '../pdf'
import { renderSvg } from '../render'
import { assertSafeSvg } from '../sanitize'
import { mergeComposition, newComposition } from '../schema'
import { organicSource } from '../sources'
import { components, composeLiquid, liquidSource, wordField } from './compose'
import { trace } from './field'
import { layoutWord } from './letter'
import { SKELETONS } from './skeletons'
import { type LiquidStyleInput, liquidStyle } from './style'

const comp = (text: string, seed = 3, extra = {}) => newComposition('t', text, { seed, canvas: { width: 900, height: 400, padding: 0.05 }, finish: { kind: 'mono' }, ...extra } as never)
const chars = (word: string) => [...word].map((char, index) => ({ char, index }))

/** Pairs of non-adjacent segments of a closed polygon that properly cross. */
const crossings = (p: Pt[]) => {
  const side = (a: Pt, b: Pt, c: Pt) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)
  let n = 0
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length]
    for (let j = i + 2; j < p.length; j++) {
      if (i === 0 && j === p.length - 1) continue
      const c = p[j], d = p[(j + 1) % p.length]
      if (Math.max(a.x, b.x) < Math.min(c.x, d.x) || Math.max(c.x, d.x) < Math.min(a.x, b.x) || Math.max(a.y, b.y) < Math.min(c.y, d.y) || Math.max(c.y, d.y) < Math.min(a.y, b.y)) continue
      if (side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0) n++
    }
  }
  return n
}

describe('liquid species', () => {
  test('same input, same scene; another seed, another drawing', () => {
    const svg = (seed: number) => renderSvg(composeLiquid(comp('nasqa', seed), liquidStyle()), { finish: comp('nasqa').finish })
    expect(svg(3)).toBe(svg(3))
    expect(svg(4)).not.toBe(svg(3))
  })

  test('every a–z variant gives closed contours that never cross themselves, at both ends of the knobs', () => {
    expect(Object.keys(SKELETONS).sort().join('')).toBe('abcdefghijklmnopqrstuvwxyz')
    const settings: LiquidStyleInput[] = [{}, { tension: 0, tips: 0, lean: -0.2, extend: 0.6, fusion: 0 }, { tension: 1, tips: 1, lean: 0.5, extend: 1.8, fusion: 1 }]
    for (const [ch, variants] of Object.entries(SKELETONS))
      variants.forEach((_, variant) => {
        for (const s of settings) {
          const { liquid } = composeLiquid(comp(ch, 3, { letters: [{ variant }] }), liquidStyle(s))
          expect(liquid.word.length, `${ch}${variant}`).toBeGreaterThan(0)
          for (const c of liquid.word) {
            expect(c.length).toBeGreaterThanOrEqual(3)
            expect(c.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y))).toBe(true)
            expect(Math.abs(polyArea(c))).toBeGreaterThan(0)
            expect(crossings(c), `${ch}${variant} ${JSON.stringify(s)}`).toBe(0)
          }
        }
      })
  }, 60_000)

  test('fused words never cross themselves either', () => {
    for (const word of ['nasqa', 'espina', 'font lab']) for (const c of composeLiquid(comp(word), liquidStyle()).liquid.word) expect(crossings(c), word).toBe(0)
  }, 30_000)

  test('more Fusión never splits the word, and it does join letters that nearly touch', () => {
    const count = (word: string, seed: number, overlap: number) => {
      const { letters } = layoutWord(chars(word), seed, liquidStyle({ overlap }))
      return [0, 0.25, 0.5, 0.75, 1].map((fusion) => {
        const f = wordField(letters, fusion, 6)!
        return components(trace(f.grid, f.word))
      })
    }
    for (const [word, seed] of [['nasqa', 3], ['illusions', 3], ['turquesa', 11], ['espina', 7]] as const)
      for (const overlap of [0.2, 0.3, 0.5]) {
        const n = count(word, seed, overlap)
        for (let i = 1; i < n.length; i++) expect(n[i], `${word} ${overlap}: ${n}`).toBeLessThanOrEqual(n[i - 1])
        if (overlap === 0.2) expect(n[4], word).toBeLessThan(n[0])
      }
  }, 60_000)

  test('every knob is continuous: a thousandth of its range keeps the ink (IoU in world units)', () => {
    const cell = 10, grid = { x0: -1500, y0: -2200, c: cell, w: 1100, h: 340 }
    const ink = (word: string, seed: number, s: LiquidStyleInput) => {
      const st = liquidStyle(s)
      return wordField(layoutWord(chars(word), seed, st).letters, st.fusion, cell, grid)!.word.d
    }
    const ranges = { tension: [0, 1], tips: [0, 1], lean: [-0.2, 0.5], extend: [0.6, 1.8], entries: [0, 1], fusion: [0, 1], overlap: [0, 1], rhythm: [0, 1] } as const
    for (const [knob, [a, b]] of Object.entries(ranges))
      for (const t of [0, 0.2, 0.45, 0.7, 0.9]) {
        const v = a + (b - a) * t
        const p = ink('espina', 7, { [knob]: v }), q = ink('espina', 7, { [knob]: v + (b - a) / 1000 })
        let both = 0, any = 0
        p.forEach((d, i) => ((both += +(d < 0 && q[i] < 0)), (any += +(d < 0 || q[i] < 0))))
        expect(both / any, `${knob} at ${v}`).toBeGreaterThan(0.94)
      }
  }, 60_000)

  test('repeated letters differ, an override wins, unsupported characters are reported', () => {
    const { letters } = layoutWord(chars('illusions'), 3, liquidStyle())
    const of = (c: string) => letters.filter((l) => l.char === c).map((l) => l.variant)
    for (const c of 'ils') expect(new Set(of(c)).size, c).toBe(of(c).length)
    expect(layoutWord(chars('l'), 3, liquidStyle(), [{ variant: 2 } as never]).letters[0].variant).toBe(2)
    expect(layoutWord(chars('a7'), 3, liquidStyle()).missing).toEqual(['7'])
  })

  test('the word fits its canvas, one fused fill or one per letter', () => {
    const one = composeLiquid(comp('espina'), liquidStyle()), many = composeLiquid(comp('espina'), liquidStyle(), { fills: 'letters' })
    expect(one.fills.length).toBe(1)
    expect(many.fills.map((f) => f.letter)).toEqual([0, 1, 2, 3, 4, 5])
    for (const c of one.liquid.word) for (const p of c) expect(p.x >= 0 && p.x <= 900 && p.y >= 0 && p.y <= 400).toBe(true)
  })

  test('a letter moves by its own dx and dy, its neighbours stay', () => {
    const at = (letters: unknown[]) => layoutWord(chars('nasqa'), 3, liquidStyle(), letters as never).letters
    const a = at([]), b = at([null, null, { dx: 0.1, dy: -0.05 }])
    expect(b.map((l, i) => Math.round(l.x - a[i].x))).toEqual([0, 0, 100, 0, 0])
    const p = a[2].spines[0].pts[20], q = b[2].spines[0].pts[20]
    expect([Math.round(q.x - p.x), Math.round(q.y - p.y)]).toEqual([100, -50])
  })

  test('through the composition: knobs merge per section, every finish renders, other sources never see it', () => {
    const c = newComposition('t', 'nasqa', { source: { kind: 'liquid' }, liquid: { tension: 0.9 } } as never)
    const next = mergeComposition(c, { liquid: { overlap: 0.3 } })
    expect([next.liquid!.tension, next.liquid!.overlap]).toEqual([0.9, 0.3])
    const scene = compose(c, liquidSource())
    for (const kind of ['mono', 'engrave', 'silver', 'chrome', 'liquid'] as const) {
      const finish = { ...c.finish, kind }
      expect(() => assertSafeSvg(renderSvg(scene, { finish, fast: true })), kind).not.toThrow()
      expect(renderPdf(scene, { finish, title: 't' }).length, kind).toBeGreaterThan(1000)
    }
    const organic = newComposition('t', 'nasqa')
    expect('liquid' in organic).toBe(false)
    const svg = (extra = {}) => {
      const o = { ...organic, ...extra }
      return renderSvg(compose(o, organicSource()), { finish: o.finish })
    }
    expect(svg({ liquid: liquidStyle({ tension: 1 }) })).toBe(svg())
  }, 30_000)
})
