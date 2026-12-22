import { describe, expect, test } from 'bun:test'
import { TARGET_CODEPOINTS } from '@lab/engine'
import { type Pt, polyArea } from '../geom'
import { compose } from '../compose'
import { renderPdf } from '../pdf'
import { renderSvg } from '../render'
import { assertSafeSvg } from '../sanitize'
import { mergeComposition, newComposition, parseComposition } from '../schema'
import { organicSource } from '../sources'
import { components, composeLiquid, liquidSource, wordField } from './compose'
import { trace } from './field'
import { layoutWord, liquidVariants, skeletonsOf } from './letter'
import { beatsOf } from './beats'
import { LIQUID_PRESETS, LIQUID_START, type LiquidStyleInput, liquidStyle } from './style'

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
    const ends: LiquidStyleInput[] = [{ tension: 0, tips: 0, lean: -0.2, extend: 0.6, fusion: 0, rhythm: 0 }, { tension: 1, tips: 1, lean: 0.5, extend: 1.8, fusion: 1, rhythm: 1 }]
    for (const edition of [undefined, 2] as const) {
      const skeletons = skeletonsOf({ edition })
      expect(Object.keys(skeletons).sort().join('')).toBe('abcdefghijklmnopqrstuvwxyz')
      for (const [ch, variants] of Object.entries(skeletons)) variants.forEach((_, variant) => {
        for (const s of [edition ? LIQUID_START : {}, ...ends].map((k) => ({ ...k, edition }))) {
          const { liquid } = composeLiquid(comp(ch, 3, { letters: [{ variant }], canvas: { width: 320, height: 320, padding: 0.05 } }), liquidStyle(s))
          expect(liquid.word.length, `${ch}${variant}`).toBeGreaterThan(0)
          for (const c of liquid.word) {
            expect(c.length).toBeGreaterThanOrEqual(3)
            expect(c.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y))).toBe(true)
            expect(Math.abs(polyArea(c))).toBeGreaterThan(0)
            expect(crossings(c), `${ch}${variant} ${JSON.stringify(s)}`).toBe(0)
          }
        }
      })
    }
  }, 90_000)

  test('fused words never cross themselves either', () => {
    for (const st of [liquidStyle(), ...LIQUID_PRESETS.map((p) => liquidStyle(p.style))])
      for (const word of ['nasqa', 'espina', 'font lab']) for (const c of composeLiquid(comp(word), st).liquid.word) expect(crossings(c), `${word} ${JSON.stringify(st)}`).toBe(0)
  }, 90_000)

  test('more Fusión never splits the word, and it does join letters that nearly touch', () => {
    const count = (word: string, seed: number, overlap: number) => {
      const { letters } = layoutWord(chars(word), seed, liquidStyle({ overlap }))
      return [0, 0.25, 0.5, 0.75, 1, 1.5, 2].map((fusion) => {
        const f = wordField(letters, fusion, 9)!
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
    const ranges = { tension: [0, 1], tips: [0, 1], lean: [-0.2, 0.5], extend: [0.6, 1.8], entries: [0, 1], fusion: [0, 2], overlap: [0, 1], rhythm: [0, 2] } as const
    for (const base of [{}, LIQUID_START]) for (const [knob, [a, b]] of Object.entries(ranges))
      for (const t of [0, 0.2, 0.45, 0.499, 0.7, 0.9]) {
        const v = a + (b - a) * t
        const p = ink('espina', 7, { ...base, [knob]: v }), q = ink('espina', 7, { ...base, [knob]: v + (b - a) / 1000 })
        let both = 0, any = 0
        p.forEach((d, i) => ((both += +(d < 0 && q[i] < 0)), (any += +(d < 0 || q[i] < 0))))
        expect(both / any, `${knob} at ${v}`).toBeGreaterThan(0.94)
      }
  }, 120_000)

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
    expect('liquid' in mergeComposition(organic, { seed: 4 })).toBe(false)
    const svg = (extra = {}) => {
      const o = { ...organic, ...extra }
      return renderSvg(compose(o, organicSource()), { finish: o.finish })
    }
    expect(svg({ liquid: liquidStyle({ tension: 1 }) })).toBe(svg())
  }, 30_000)
  test('the first edition is frozen: pieces stored before the second keep their outline', () => {
    // [contours, ink, top edge] measured on commit 6f3d4d0
    const golden: [string, number, LiquidStyleInput | undefined, number, number, number][] = [
      ['nasqa', 3, undefined, 7, 64516.4, 67.4],
      ['espina', 7, { rhythm: 1 }, 10, 69817.5, 52.9],
      ['cactactumba', 558333812, { tension: 0.55, tips: 0.89, lean: 0.3, extend: 1.64, entries: 0.87, fusion: 1, overlap: 0.14, rhythm: 1 }, 14, 16526.7, 140.8],
      ['jwkxyzbdfghlmoprtuv', 5, { tension: 0.35, overlap: 0.45 }, 22, 19368.7, 138.4],
    ]
    for (const [text, seed, liquid, contours, ink, top] of golden) {
      const { word } = composeLiquid(parseComposition({ ...comp(text, seed), source: { kind: 'liquid' }, liquid }), liquidStyle(liquid)).liquid
      expect(word.length, text).toBe(contours)
      expect(Math.abs(word.reduce((s, p) => s + polyArea(p), 0)), text).toBeCloseTo(ink, 0)
      expect(Math.min(...word.flat().map((p) => p.y)), text).toBeCloseTo(top, 0)
    }
  }, 30_000)

  test('a piece that turns liquid starts from the current edition; one that already is keeps its own through any edit', () => {
    const liquid = { source: { kind: 'liquid' } } as const, organic = newComposition('t', 'nasqa')
    expect(newComposition('t', 'nasqa', { ...liquid, liquid: { tips: 0.9 } }).liquid).toEqual({ ...LIQUID_START, tips: 0.9 })
    expect(mergeComposition(organic, liquid).liquid).toEqual(LIQUID_START)
    expect(mergeComposition(organic, { ...liquid, liquid: { rhythm: 0.2 } }).liquid).toEqual({ ...LIQUID_START, rhythm: 0.2 })
    expect(mergeComposition(mergeComposition(organic, { liquid: { rhythm: 0.2 } }), liquid).liquid).toEqual({ ...LIQUID_START, rhythm: 0.2 })
    // stored before the second edition: no section at all, or a section without some knobs
    const bare = parseComposition({ ...organic, ...liquid }), partial = parseComposition({ ...organic, ...liquid, liquid: { tension: 0.4 } })
    for (const old of [bare, partial])
      for (const patch of [{ seed: 9 }, { text: 'espina' }, liquid, { finish: { kind: 'chrome' } }, { canvas: { width: 800 } }]) expect(liquidStyle(mergeComposition(old, patch).liquid)).toEqual(liquidStyle(old.liquid))
    expect(liquidStyle(mergeComposition(bare, { liquid: { tips: 0.9 } }).liquid)).toEqual(liquidStyle({ tips: 0.9 }))
    const back = mergeComposition(mergeComposition(partial, { source: { kind: 'organic' } }), liquid)
    expect(back.liquid).toEqual(partial.liquid)
    expect(mergeComposition(partial, { liquid: { edition: 2 } }).liquid).toEqual({ ...partial.liquid!, edition: 2 })
    // away and back, with nothing stored to remember: still the first edition
    for (const away of [{ source: { kind: 'organic' } }, { source: { kind: 'font', project: 'demo' } }]) {
      expect(liquidStyle(mergeComposition(mergeComposition(bare, away), liquid).liquid)).toEqual(liquidStyle())
      expect(liquidStyle(mergeComposition(mergeComposition(bare, { ...away, liquid: { tips: 0.9 } }), liquid).liquid)).toEqual(liquidStyle({ tips: 0.9 }))
    }
  })

  test('Ritmo: 0 leaves the letters alone, more of it spreads every channel, copies never repeat', () => {
    const of = (word: string, seed: number, rhythm: number, extend?: number) => beatsOf([...word].map((char, index) => ({ char, index, adv: 790, blade: false })), seed, rhythm, extend)
    for (const b of of('nasqa', 3, 0)) for (const [k, v] of Object.entries(b)) expect(v, k).toBeCloseTo({ w: 1, h: 1, mass: 1, warp: 1 }[k] ?? 0, 2)
    // narrow Extensión: the width guard thins every letter alike, so they stay one another's equal
    const narrow = of('nasqa', 3, 0, 0.6)
    for (const b of narrow) for (const [k, v] of Object.entries(b)) expect(v, k).toBeCloseTo(narrow[0][k as keyof typeof b] as number, 9)
    expect(narrow[0].mass).toBeLessThan(1.35 * 0.6)
    const spread = (word: string, seed: number, r: number, k: 'w' | 'h' | 'mass' | 'lean' | 'dy') => { const v = of(word, seed, r).map((b) => b[k]); return Math.max(...v) - Math.min(...v) }
    // weight is capped by the letter's width, so it is judged over several seeds
    const mass = (r: number) => [1, 2, 3, 4, 5].reduce((s, seed) => s + spread('nasqa', seed, r, 'mass') / 5, 0)
    for (const [a, b] of [[0.2, 0.5], [0.5, 1], [1, 2]]) expect(mass(b)).toBeGreaterThan(1.1 * mass(a))
    for (const seed of [1, 2, 3, 4, 5]) {
      for (const k of ['w', 'h', 'lean', 'dy'] as const) for (const [a, b] of [[0.2, 0.5], [0.5, 1], [1, 2]]) expect(spread('nasqa', seed, b, k), `${k} ${seed}`).toBeGreaterThan(spread('nasqa', seed, a, k))
      const bs = of('aaaa', seed, 1)
      for (let i = 0; i < 4; i++) for (let j = 0; j < i; j++) expect(Math.abs(Math.log(bs[i].mass / bs[j].mass)) + Math.abs(bs[i].lean - bs[j].lean) + Math.abs(Math.log(bs[i].w / bs[j].w)), `a${i} a${j} ${seed}`).toBeGreaterThan(0.1)
    }
  })

  test('rerolling one letter leaves the beat of the others alone', () => {
    const at = (letters: unknown[]) => layoutWord(chars('cactactumba'), 3, LIQUID_START, letters as never).letters
    const a = at([]), b = at([null, null, { seed: 77 }])
    expect(b[2].sy).not.toBe(a[2].sy)
    for (const i of [0, 1, 5, 6, 8]) expect([b[i].sy, b[i].adv], `letter ${i}`).toEqual([a[i].sy, a[i].adv])
  })

  test('presets are valid, current, and all different; every variant the species offers changes the letter', () => {
    for (const p of LIQUID_PRESETS) expect(liquidStyle(p.style)).toEqual({ ...p.style, caption: null })
    expect(new Set(LIQUID_PRESETS.map((p) => JSON.stringify(p.style))).size).toBe(LIQUID_PRESETS.length)
    expect(liquidStyle(LIQUID_PRESETS[0].style)).toEqual(LIQUID_START)
    for (const ch of 'abcdefghijklmnopqrstuvwxyz') {
      const drawn = Array.from({ length: liquidVariants(ch, LIQUID_START) }, (_, variant) => JSON.stringify(layoutWord(chars(ch), 3, LIQUID_START, [{ variant }]).letters[0].spines))
      expect(new Set(drawn).size, ch).toBe(drawn.length)
    }
    expect([liquidVariants('T', {}), liquidVariants('t', { edition: 2 }), liquidVariants('7', { edition: 2 })]).toEqual([1, 2, 0])
  })

  test('edition 3 adds Spanish, figures and signs and leaves a–z exactly as edition 2 draws them', () => {
    const three = liquidStyle({ ...LIQUID_START, edition: 3 }), two = liquidStyle({ ...LIQUID_START, edition: 2 })
    for (const text of ['abcdefghijklm', 'nopqrstuvwxyz', 'hola lab']) expect(layoutWord(chars(text), 5, three)).toEqual(layoutWord(chars(text), 5, two))
    const added = [...'áéíóúüñÁÉÍÓÚÜÑ0123456789¿?¡!.,:;…-–—()/«»“”‘’"\'+=*%&']
    expect(layoutWord(chars(added.join('')), 5, three).missing).toEqual([])
    expect(layoutWord(chars(added.join('')), 5, two).missing).toEqual(added)
    for (const ch of added) for (const l of layoutWord(chars(ch), 5, three).letters) for (const s of l.spines) for (const p of s.pts) expect(Number.isFinite(p.x) && Number.isFinite(p.y), ch).toBe(true)
  })

  test('edition 3 draws the whole of Latin Core, and signs never fall back over the one before', () => {
    const all = TARGET_CODEPOINTS['latin-core'].map((u) => String.fromCodePoint(u)).filter((c) => !/\s/u.test(c))
    expect(layoutWord(chars(all.join('')), 5, LIQUID_START).missing).toEqual([])
    const xs = layoutWord(chars('ˇ¸˛¼½·_¯'), 5, LIQUID_START).letters.map((l) => l.x)
    expect(xs).toEqual([...xs].sort((a, b) => a - b))
  })

  test('í keeps its body and loses the flame; signs keep one size whatever the rhythm', () => {
    const [i] = layoutWord(chars('i'), 5, LIQUID_START).letters, [acute] = layoutWord(chars('í'), 5, LIQUID_START).letters
    expect(acute.spines.length).toBeLessThanOrEqual(i.spines.length)
    const wild = layoutWord(chars('a:b:c:'), 5, liquidStyle({ ...LIQUID_START, rhythm: 2 })).letters.filter((l) => l.char === ':')
    expect(new Set(wild.map((l) => l.sy)).size).toBe(1)
  })
})
