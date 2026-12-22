import { describe, expect, test } from 'bun:test'
import { ribbonOutline, tendril } from './brush'
import { add, perp, scale, tangents, type Pt } from './geom'
import { compose } from './compose'
import { connect, type ConnLetter } from './connector'
import { hash, mulberry32 } from './rng'
import { CompositionError, LIMITS, StyleSchema, mergeComposition, newComposition, parseComposition } from './schema'
import { assertSafeSvg, isSafeSvg } from './sanitize'
import { organicSource } from './sources'
import { renderSvg } from './render'
import { renderPdf } from './pdf'
import { straightness, webSupport } from './metrics'
import { PIECES } from '../../../scripts/lettering'
import { fbm1, fbm2 } from './noise'
import { skeletonFor } from './organic/skeletons'
import { type CounterRead, readCounter, speciesFor, spin } from './organic/silk'
import { stream } from './rng'
import { circle } from './brush'
import { GENES, crossover, genomeFrom, mutate } from './cppn'
import { CPPN_AMOUNT, LITTER, VARIATION, criaderoProposal, litter, rootGenome, tileComposition } from './breed'
import { rdField } from './rd'
import { align, census, hatchMask, inkDistance, inkMask, sceneOf } from '../../../scripts/lettering-cppn'

const base = (patch = {}) => newComposition('t', 'nasqa', { seed: 7, layout: { path: { kind: 'line' } }, canvas: { width: 900, height: 500 }, ...patch })
const svgOf = (c = base(), fast = false) => renderSvg(compose(c, organicSource()), { finish: c.finish, fast })

describe('schema', () => {
  test('defaults fill every section', () => {
    const c = newComposition('nasqa', 'nasqa')
    expect(c.schemaVersion).toBe(1)
    expect(c.source).toEqual({ kind: 'organic' })
    expect(c.finish.kind).toBe('silver')
    expect(c.style).toEqual(StyleSchema.parse({}))
    expect(c.letters).toEqual([])
  })

  test('caps: text length, canvas size, names, colours, control characters', () => {
    expect(() => newComposition('t', 'x'.repeat(LIMITS.text + 1))).toThrow(CompositionError)
    expect(() => newComposition('t', 'ñ'.repeat(LIMITS.text))).not.toThrow()
    expect(() => newComposition('t', 'a\u0000b')).toThrow(CompositionError)
    expect(() => newComposition('t', 'ok', { canvas: { width: LIMITS.canvas + 1, height: 100 } })).toThrow(CompositionError)
    expect(() => newComposition('../etc', 'ok')).toThrow(CompositionError)
    expect(() => newComposition('t', 'ok', { finish: { ink: 'url(#x)' } as never })).toThrow(CompositionError)
  })

  test('unknown schema versions are rejected, missing ones migrate', () => {
    expect(() => parseComposition({ schemaVersion: 2, name: 't', text: 'a' })).toThrow(CompositionError)
    expect(parseComposition({ name: 't', text: 'a' }).schemaVersion).toBe(1)
  })

  test('merge is per section; source and path are replaced whole', () => {
    const c = base({ source: { kind: 'font', project: 'quebrada', location: { wght: 700 } } })
    const m = mergeComposition(c, { style: { grow: 0.9 }, source: { kind: 'organic' }, layout: { path: { kind: 'arc', bend: 0.2 } } })
    expect(m.style.grow).toBe(0.9)
    expect(m.style.chaos).toBe(c.style.chaos)
    expect(m.source).toEqual({ kind: 'organic' })
    expect(m.layout.path).toEqual({ kind: 'arc', bend: 0.2 })
    expect(m.layout.tracking).toBe(c.layout.tracking)
  })
})

describe('determinism', () => {
  test('same composition, same SVG bytes', () => {
    expect(hash(svgOf())).toBe(hash(svgOf()))
    expect(hash(svgOf(base({ finish: { kind: 'mono' } })))).toBe(hash(svgOf(base({ finish: { kind: 'mono' } }))))
  })

  test('the seed changes the composition', () => {
    expect(hash(svgOf(base({ seed: 8 })))).not.toBe(hash(svgOf()))
  })

  test('rerolling one letter leaves letters that do not touch it unchanged', () => {
    // normalise away the fit-to-canvas similarity so letter-local geometry can be compared
    const local = (c: ReturnType<typeof base>, letter: number) => {
      const s = compose(c, organicSource())
      const rs = s.ribbons.filter((r) => r.letter === letter && r.kind !== 'connector')
      const o = rs[0].pts[0]
      return rs.map((r) => r.pts.map((p) => [Math.round(((p.x - o.x) / s.unit) * 100), Math.round(((p.y - o.y) / s.unit) * 100)]))
    }
    const rerolled = base({ letters: [null, null, null, null, { seed: 999 }] })
    expect(local(rerolled, 0)).toEqual(local(base(), 0))
    expect(local(rerolled, 1)).toEqual(local(base(), 1))
    expect(local(rerolled, 4)).not.toEqual(local(base(), 4))
  })

  test('a letter budget (grow, web) thins that letter only', () => {
    const growth = (c: ReturnType<typeof base>, letter: number) =>
      compose(c, organicSource()).ribbons.filter((r) => r.letter === letter && r.kind !== 'bone' && r.kind !== 'connector').reduce((n, r) => n + r.pts.length, 0)
    const lean = base({ letters: [{ grow: 0.1, web: 0 }] })
    expect(growth(lean, 0)).toBeLessThan(growth(base(), 0) * 0.6)
    expect(growth(lean, 2)).toBe(growth(base(), 2))
  })
})

describe('connector', () => {
  const letter = (index: number, x: number, ends: ConnLetter['ends']): ConnLetter => ({ index, word: 0, ends, body: [{ x, y: 0 }], hw: 30, center: { x, y: -250 }, key: 1 })
  const L = letter(0, 0, [
    { id: 0, p: { x: 220, y: -10 }, d: { x: 1, y: 0.2 }, hw: 28 },
    { id: 1, p: { x: -200, y: -500 }, d: { x: -1, y: 0 }, hw: 28 },
  ])
  const R = letter(1, 700, [
    { id: 0, p: { x: 480, y: -480 }, d: { x: -0.9, y: -0.3 }, hw: 28 },
    { id: 1, p: { x: 900, y: -20 }, d: { x: 1, y: 0 }, hw: 28 },
  ])

  test('joins the ends that face each other and marks them consumed', () => {
    const style = StyleSchema.parse({ interlock: 0.1 })
    const { connections, consumed } = connect([L, R], style, 1, 1000)
    expect(connections).toHaveLength(1)
    expect(connections[0].a.id).toBe(0)
    expect(connections[0].b.id).toBe(0)
    expect([...consumed.get(0)!]).toEqual([0])
    expect([...consumed.get(1)!]).toEqual([0])
  })

  test('high interlock grows two claws that overshoot past each other', () => {
    const { connections, ribbons } = connect([L, R], StyleSchema.parse({ interlock: 0.9 }), 1, 1000)
    expect(connections[0].kind).toBe('claws')
    const [ca, cb] = ribbons.filter((r) => r.kind === 'connector')
    const reach = (pts: { x: number }[]) => [Math.min(...pts.map((p) => p.x)), Math.max(...pts.map((p) => p.x))]
    expect(reach(ca.pts)[1]).toBeGreaterThan(reach(cb.pts)[0])
  })

  test('letters in different words are not connected', () => {
    expect(connect([L, { ...R, word: 1 }], StyleSchema.parse({}), 1, 1000).connections).toHaveLength(0)
  })
})

describe('brush', () => {
  test('tendrils and their outlines stay finite for random parameters', () => {
    const r = mulberry32(42)
    for (let i = 0; i < 200; i++) {
      const t = tendril({ start: { x: r.range(-500, 500), y: r.range(-500, 500) }, heading: r.range(-4, 4), length: r.range(0, 900), hw0: r.range(0, 60), curl: r.range(-3, 3), wave: r.range(0, 1), hook: r.range(-3, 3), taper: r.range(0.5, 3) })
      const o = ribbonOutline(t)
      expect(o.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y))).toBe(true)
    }
  })

  // §8: no stroke edge runs straight (within 1 u, as the Espina organicity audit measures) for much over 10 % of the cap
  test('organic stroke edges never run ruler-straight (§8: < 10% of the cap)', () => {
    for (const seed of [11, 23, 41])
      for (const style of [{}, { grow: 0.85, chaos: 0.5, whip: 0.75, web: 0.6, drip: 0.6, hook: 0.8 }, { noise: 1 }, { field: 0.7, noise: 1 }, { silk: 0.5, field: 0.7 }]) {
        const scene = compose(newComposition('t', 'nasqa', { seed, style, layout: { path: { kind: 'arc', bend: 0.12 } } }), organicSource())
        expect(straightness(scene).max).toBeLessThan(0.1)
      }
  })

  test('mirror grows the organism symmetric about the word axis', () => {
    const scene = compose(newComposition('t', 'nasqa', { seed: 41, layout: { path: { kind: 'line' }, mirror: true } }), organicSource())
    const axis = (scene.letters[0].center.x + scene.letters[4].center.x) / 2
    // every grown ribbon has a twin: its own points mirrored about the axis, in reverse order
    const near = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y) < 0.5
    const mx = (p: Pt) => ({ x: 2 * axis - p.x, y: p.y })
    const grown = scene.ribbons.filter((r) => r.kind !== 'bone')
    const twinned = grown.filter((r) => grown.some((t) => t.pts.length === r.pts.length && near(t.pts[0], mx(r.pts.at(-1)!)) && near(t.pts.at(-1)!, mx(r.pts[0])) && near(t.pts[t.pts.length >> 1], mx(r.pts[(r.pts.length - 1) - (t.pts.length >> 1)]))))
    expect(grown.length).toBeGreaterThan(100)
    expect(twinned.length / grown.length).toBeGreaterThan(0.99)
  })
})

describe('counter field and noise (spikes A, B)', () => {
  test('off is the default: field 0 and noise 0 render the same bytes as leaving them out', () => {
    expect(svgOf(base({ style: { field: 0, noise: 0, reach: 0.9 } }))).toBe(svgOf())
  })

  test('the field keeps a letter\'s branches and thorns out of its own counters', () => {
    const inCounters = (char: string, seed: number, field: number) => {
      const counters = skeletonFor(char, 0)!.counters
      const geo = organicSource().plan({ index: 0, char, seed, style: StyleSchema.parse({ grow: 0.85, field }), override: null })!.build(new Set())
      return geo.ribbons.filter((r) => r.kind === 'branch' || r.kind === 'thorn').flatMap((r) => r.pts).filter((p) => counters.some((c) => ((p.x - c.c.x) / c.rx) ** 2 + ((p.y - c.c.y) / c.ry) ** 2 < 0.85)).length
    }
    const cases = ['s', 'a', 'q'].flatMap((ch) => [7, 11, 23].map((seed) => [ch, seed] as const))
    expect(cases.reduce((n, [ch, seed]) => n + inCounters(ch, seed, 0), 0)).toBeGreaterThan(0)
    for (const [ch, seed] of cases) expect(inCounters(ch, seed, 0.7)).toBe(0)
  })

  test('with the field, the emblem stays exactly symmetric', () => {
    const scene = compose(newComposition('t', 'nasqa', { seed: 41, style: { field: 0.7 }, layout: { path: { kind: 'line' }, mirror: true } }), organicSource())
    const axis = (scene.letters[0].center.x + scene.letters[4].center.x) / 2
    const near = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y) < 0.5
    const grown = scene.ribbons.filter((r) => r.kind !== 'bone')
    const twinned = grown.filter((r) => grown.some((t) => t.pts.length === r.pts.length && near(t.pts[0], { x: 2 * axis - r.pts.at(-1)!.x, y: r.pts.at(-1)!.y })))
    expect(twinned.length / grown.length).toBeGreaterThan(0.99)
  })

  test('noise is deterministic, bounded and seeded', () => {
    const xs = Array.from({ length: 2000 }, (_, i) => i * 0.0731)
    const a = xs.map((x) => fbm1(x, 5)), b = xs.map((x) => fbm2(x, x * 0.7, 5))
    expect(xs.map((x) => fbm1(x, 5))).toEqual(a)
    expect(Math.max(...a.map(Math.abs), ...b.map(Math.abs))).toBeLessThanOrEqual(1)
    expect(xs.some((x, i) => fbm1(x, 6) !== a[i])).toBe(true)
    expect(svgOf(base({ style: { noise: 1 } }))).toBe(svgOf(base({ style: { noise: 1 } })))
  })
})

describe('grown webs (silk)', () => {
  test('silk 0 renders the recipe webs, byte for byte', () => {
    expect(svgOf(base({ style: { silk: 0 } }))).toBe(svgOf())
    expect(svgOf(base({ style: { silk: 0.6 } }))).not.toBe(svgOf())
  })

  test('the counter shape bounds the species', () => {
    const read = (o: Partial<CounterRead>): CounterRead => ({ c: { x: 0, y: 0 }, rim: [], ink: [], closed: 1, radius: 150, narrow: 130, gap: 0, mouth: null, ...o })
    const tally = (rd: CounterRead) => {
      const n: Record<string, number> = {}
      for (let i = 0; i < 300; i++) n[speciesFor(rd, stream(1, 'sp', i))] = (n[speciesFor(rd, stream(1, 'sp', i))] ?? 0) + 1
      return n
    }
    const big = tally(read({})), open = tally(read({ closed: 0.8, gap: 1, mouth: 1.6 })), tight = tally(read({ radius: 80, narrow: 60 }))
    expect(Object.keys(big).sort()).toEqual(['none', 'orb', 'strand', 'tangle'])
    expect(big.orb).toBeGreaterThan(150)
    expect(Object.keys(open).sort()).toEqual(['none', 'sector', 'strand'])
    expect(Object.keys(tight).sort()).toEqual(['none', 'sheet', 'strand', 'tangle'])
  })

  test('webs hang inside the counter, flagged, finite and seeded', () => {
    // a ring of stroke round a counter of radius ~100
    const ring = circle({ x: 0, y: 0 }, 120, 90)
    const bones = [{ pts: [...ring, ring[0]], hw: Array(91).fill(20), level: 0 as const, kind: 'bone' as const, letter: 0 }]
    const k = { c: { x: 6, y: -4 }, rx: 90, ry: 90 }
    const rd = readCounter(k, bones)
    expect(rd.closed).toBeGreaterThan(0.95)
    expect(Math.abs(rd.radius - 100)).toBeLessThan(3)
    const seen = new Set<string>()
    for (let seed = 0; seed < 24; seed++) {
      const run = () => {
        const out = { ribbons: [] as ReturnType<typeof bones.slice>, blobs: [] as { poly: Pt[] }[] } as Parameters<typeof spin>[0]
        return { out, kind: spin(out, k, rd, stream(seed, 'web'), 0, 0.6, (seed % 5) / 4) }
      }
      const { out, kind } = run()
      seen.add(kind)
      expect(JSON.stringify(run().out)).toBe(JSON.stringify(out))
      for (const r of out.ribbons) {
        expect(r.web).toBe(true)
        // inside the counter, or fastened a little way into the ring's stroke (its centre line is at 120)
        for (const p of r.pts) expect(Number.isFinite(p.x) && Math.hypot(p.x - rd.c.x, p.y - rd.c.y) < 120).toBe(true)
      }
    }
    expect(seen.size).toBeGreaterThanOrEqual(3)
  })
})

describe('webs hold on ink (no web spun in mid-air)', () => {
  test('every grown web in the four organic nasqa pieces, 8 seeds each, is fastened on strokes', () => {
    const tally: Record<string, number> = {}
    for (const p of PIECES.filter((x) => x.patch.source?.kind !== 'font'))
      for (let s = 0; s < 8; s++) {
        const scene = compose(newComposition(p.name, p.text, { ...p.patch, seed: s || p.patch.seed }), organicSource())
        for (const w of webSupport(scene)) {
          tally[w.kind] = (tally[w.kind] ?? 0) + 1
          // no thread end in the air (one hanging whole from ink is fine), no piece that reaches no ink
          expect(w.loose).toEqual([])
          expect(w.floating).toBe(0)
          // orb ≥ 3 anchors over ≥ 180°, sector ≥ 2 on both walls (≥ ~52° apart), sheet and tangle ≥ 3, strand 1
          expect(w.anchors.length).toBeGreaterThanOrEqual({ orb: 3, sector: 2, sheet: 3, tangle: 3, strand: 1 }[w.kind] ?? Infinity)
          if (w.kind === 'orb') expect(w.extent).toBeGreaterThanOrEqual(Math.PI)
          if (w.kind === 'sector') expect(w.extent).toBeGreaterThanOrEqual(0.9)
        }
      }
    expect(Object.keys(tally).sort()).toEqual(['orb', 'sector', 'sheet', 'strand', 'tangle'])
  }, 120_000)

  test('the check catches a web taken off its strokes', () => {
    const scene = compose(newComposition(PIECES[0].name, PIECES[0].text, PIECES[0].patch), organicSource())
    for (const r of scene.ribbons) if (r.silk) r.pts = r.pts.map((q) => ({ x: q.x + 5000, y: q.y }))
    const ws = webSupport(scene)
    expect(ws.length).toBeGreaterThan(0)
    for (const w of ws) expect(w.floating).toBe(w.threads)
  })

  test('an emblem keeps one web per counter: grown webs get no mirror twin', () => {
    const p = PIECES.find((x) => x.name === 'nasqa-emblem')!
    const scene = compose(newComposition(p.name, p.text, p.patch), organicSource())
    const axis = (scene.letters[0].center.x + scene.letters[4].center.x) / 2
    const silk = scene.ribbons.filter((r) => r.silk)
    expect(silk.length).toBeGreaterThan(0)
    expect(silk.some((r) => silk.some((t) => t !== r && Math.hypot(t.pts[0].x - (2 * axis - r.pts.at(-1)!.x), t.pts[0].y - r.pts.at(-1)!.y) < 0.5 && t.pts.length === r.pts.length))).toBe(false)
  })
})

describe('CPPN genotype (experiment 2)', () => {
  const parent = genomeFrom(7)
  const median = (xs: number[]) => xs.slice().sort((a, b) => a - b)[xs.length >> 1]

  test('genome: fixed length, bounded, seeded; σ 0 is the parent; crossover takes whole parent genes', () => {
    expect(parent).toHaveLength(GENES)
    expect(genomeFrom(7)).toEqual(parent)
    expect(mutate(parent, 0, 3)).toEqual(parent)
    const other = genomeFrom(8), child = crossover(parent, other, 1)
    expect(child.every((w, i) => w === parent[i] || w === other[i])).toBe(true)
    expect(child).not.toEqual(parent)
    expect(crossover(parent, parent, 5)).toEqual(parent)
    expect(() => StyleSchema.parse({ cppn: 0.5, genome: parent.slice(1) })).toThrow()
    expect(() => StyleSchema.parse({ cppn: 0.5, genome: parent.map(() => 9) })).toThrow()
  })

  test('off by default: a genome without cppn changes nothing; σ 0 renders the same bytes', () => {
    expect(svgOf(base({ style: { genome: parent } }))).toBe(svgOf(base()))
    const on = (g: number[]) => svgOf(base({ style: { cppn: 0.8, genome: g } }))
    expect(on(mutate(parent, 0, 9))).toBe(on(parent))
    expect(on(parent)).not.toBe(svgOf(base()))
  })

  test('locality: a small σ changes the render a little, a large σ more, the integer seed most', () => {
    const p = sceneOf(parent), pm = inkMask(p), pc = census(p)
    const d = (s: ReturnType<typeof sceneOf>) => inkDistance(pm, inkMask(align(s, p)))
    const small = [1, 2, 3, 4].map((i) => sceneOf(mutate(parent, 0.05, i)))
    const large = [1, 2, 3, 4].map((i) => sceneOf(mutate(parent, 0.6, 100 + i)))
    const seeds = [1, 2, 3, 4].map((i) => sceneOf(parent, 11 + i))
    const [ds, dl, dz] = [small, large, seeds].map((xs) => median(xs.map(d)))
    expect(ds).toBeLessThan(dl * 0.75)
    expect(ds).toBeLessThan(dz * 0.3)
    // metrics move as little: branch counts within a few, no web species flipped at the small σ
    expect(median(small.map((s) => Math.abs(census(s).branches - pc.branches)))).toBeLessThan(median(seeds.map((s) => Math.abs(census(s).branches - pc.branches))) + 1)
    expect(small.flatMap((s) => census(s).species.filter((x) => !pc.species.includes(x)))).toEqual([])
    // the striation phase is local too: the Plata hatch moves little at the small σ
    const ph = hatchMask(p), dh = (s: ReturnType<typeof sceneOf>) => inkDistance(ph, hatchMask(align(s, p)))
    expect(median(small.map(dh))).toBeLessThan(median(large.map(dh)) * 0.75)
  }, 90000)
})

describe('Criadero (interactive selection over the CPPN genome)', () => {
  const parent = genomeFrom(7), other = genomeFrom(8)
  const spec = { parents: [parent], generation: 2, seed: 5, sigma: VARIATION.media }
  const l2 = (a: number[], b: number[]) => Math.hypot(...a.map((w, i) => w - b[i]))

  test('a litter is deterministic per (parents, generation, seed); slot 0 keeps the first parent', () => {
    const a = litter(spec)
    expect(a).toHaveLength(LITTER.size)
    expect(litter(spec)).toEqual(a)
    expect(a[0]).toEqual(parent)
    expect(new Set(a.map((g) => g.join())).size).toBe(a.length)
    expect(litter({ ...spec, seed: 6 }).slice(1)).not.toEqual(a.slice(1))
    expect(litter({ ...spec, generation: 3 }).slice(1)).not.toEqual(a.slice(1))
    expect(litter({ ...spec, size: 99 })).toHaveLength(LITTER.max)
    expect(() => litter({ ...spec, parents: [] })).toThrow()
    expect(() => litter({ ...spec, parents: [parent, other, parent] })).toThrow()
    // two parents: with σ 0 every gene of every child comes from one of them
    const crossed = litter({ ...spec, parents: [parent, other], sigma: 0 })
    expect(crossed.slice(1).every((g) => g.every((w, i) => w === parent[i] || w === other[i]))).toBe(true)
    expect(crossed.slice(1).some((g) => g.some((w, i) => w !== parent[i]))).toBe(true)
  })

  test('the litters are the ones the Criadero drew before it shared a core (hash of 162 litters)', () => {
    const all = [[parent], [parent, other]].flatMap((parents) => Object.values(VARIATION).flatMap((sigma) => [0, 1, 5].flatMap((generation) => [1, 2, 9].flatMap((seed) => [9, 12, 2].map((size) => litter({ parents, generation, seed, sigma, size }))))))
    expect(hash(JSON.stringify(all))).toBe(3826743251)
  })

  test('σ moves the children monotonically: the same litter, farther from the parent at each level', () => {
    const [menos, media, mas] = [VARIATION.menos, VARIATION.media, VARIATION.mas].map((sigma) => litter({ ...spec, sigma }).slice(1).map((g) => l2(g, parent)))
    menos.forEach((d, i) => {
      expect(d).toBeLessThan(media[i])
      expect(media[i]).toBeLessThan(mas[i])
    })
    // and the render follows: less variation, less ink moved (aligned on the letters, median over the litter)
    const median = (xs: number[]) => xs.slice().sort((a, b) => a - b)[xs.length >> 1]
    const p = sceneOf(parent), pm = inkMask(p)
    const ink = (sigma: number) => median(litter({ ...spec, sigma, size: 5 }).slice(1).map((g) => inkDistance(pm, inkMask(align(sceneOf(g), p)))))
    expect(ink(VARIATION.menos)).toBeLessThan(ink(VARIATION.mas))
  }, 90000)

  test('tiles never render reaction-diffusion and switch the CPPN on; without it the piece renders as before', () => {
    const rd = base({ finish: { kind: 'silver', texture: 'rd' } })
    const tile = tileComposition(rd, parent)
    expect(tile.finish.texture).toBe('hatch')
    expect(tile.style).toMatchObject({ cppn: CPPN_AMOUNT, genome: parent })
    expect(rd.finish.texture).toBe('rd')
    expect(tileComposition(base({ style: { cppn: 0.4 } }), parent).style.cppn).toBe(0.4)
    expect(rootGenome(rd)).toEqual(genomeFrom(rd.seed))
    expect(rootGenome(base({ style: { genome: other } }))).toEqual(other)
    // the fast tile of the root genome is the piece with its CPPN switched on, byte for byte
    expect(svgOf(tileComposition(rd, rootGenome(rd)), true)).toBe(svgOf(base({ style: { cppn: CPPN_AMOUNT } }), true))
  })

  test('the save patch is a style patch that merges into the tile the designer picked', () => {
    const c = base({ finish: { kind: 'engrave', texture: 'rd' } })
    const kid = litter({ parents: [rootGenome(c)], generation: 0, seed: 1, sigma: VARIATION.media })[3]
    const input = criaderoProposal(c, kid, [{ generation: 0, picks: [3], sigma: VARIATION.media }])
    expect(Object.keys(input.patch)).toEqual(['style'])
    expect(input.title).toContain('#4')
    const merged = mergeComposition(c, input.patch)
    expect(merged.finish.texture).toBe('rd')
    expect(svgOf(merged, true)).toBe(svgOf(tileComposition(c, kid), true))
  })
})

describe('reaction-diffusion striae (experiment 3)', () => {
  const stroke = (a: Pt, b: Pt) => ({ pts: Array.from({ length: 40 }, (_, i) => ({ x: a.x + ((b.x - a.x) * i) / 39, y: a.y + ((b.y - a.y) * i) / 39 })), hw: Array(40).fill(20), level: 0 as const, kind: 'bone' as const, letter: 0 })
  const scene = (r: ReturnType<typeof stroke>) => ({ width: 320, height: 320, unit: 1, ribbons: [r], blobs: [], fills: [], letters: [], stats: { ribbons: 1, points: 40, blobs: 0, letters: 0, ms: 0 } })
  const opts = { cell: 1, iterations: 2000, seed: 1, level: 0.2, margin: 1.5, minHw: 4 }
  /** total |dx| and |dy| along the striae contours */
  const grain = (polys: Pt[][]) =>
    polys.reduce((s, q) => q.reduce((t, p, i) => (i ? { x: t.x + Math.abs(p.x - q[i - 1].x), y: t.y + Math.abs(p.y - q[i - 1].y) } : t), s), { x: 0, y: 0 })

  test('striae run along the stroke, not across it, and are deterministic', () => {
    const h = rdField(scene(stroke({ x: 30, y: 160 }, { x: 290, y: 160 })), opts).polys()
    const v = rdField(scene(stroke({ x: 160, y: 30 }, { x: 160, y: 290 })), opts).polys()
    expect(h.length).toBeGreaterThan(3)
    expect(grain(h).x).toBeGreaterThan(grain(h).y * 3)
    expect(grain(v).y).toBeGreaterThan(grain(v).x * 3)
    expect(rdField(scene(stroke({ x: 30, y: 160 }, { x: 290, y: 160 })), opts).polys()).toEqual(h)
  }, 30000)

  test("finish.texture 'rd' on Plata and Grabado: safe SVG, vector PDF, under 1 MB extra", () => {
    for (const kind of ['silver', 'engrave'] as const) {
      const c = base({ finish: { kind } }), cr = base({ finish: { kind, texture: 'rd' } })
      const sc = compose(cr, organicSource())
      const svg = renderSvg(sc, { finish: cr.finish })
      expect(() => assertSafeSvg(svg)).not.toThrow()
      expect(svg).toContain('fill-rule="evenodd"')
      expect(svg.length - svgOf(c).length).toBeLessThan(1 << 20)
      expect(new TextDecoder('latin1').decode(renderPdf(sc, { finish: cr.finish }))).toContain('f*')
      expect(renderSvg(sc, { finish: cr.finish, fast: true })).not.toContain('evenodd')
    }
  }, 60000)
})

describe('pdf', () => {
  test('vector page for every finish: paths only, no raster', () => {
    for (const kind of ['mono', 'engrave', 'silver', 'chrome', 'liquid'] as const) {
      const c = base({ finish: { kind } })
      const pdf = new TextDecoder('latin1').decode(renderPdf(compose(c, organicSource()), { finish: c.finish, title: 'nasqa' }))
      expect(pdf.startsWith('%PDF-1.4')).toBe(true)
      expect(pdf.trimEnd().endsWith('%%EOF')).toBe(true)
      expect(pdf).not.toContain('/Image')
      expect(pdf).toMatch(/ m\n[\d. -]+ l\n/)
      expect(pdf).toContain('/MediaBox[0 0 675 375]')
    }
  })
})

describe('sanitizer', () => {
  const wrap = (inner: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 10 10">${inner}</svg>`

  test('rendered output passes for every finish and the fast path', () => {
    for (const kind of ['mono', 'engrave', 'silver', 'chrome', 'liquid'] as const) expect(() => assertSafeSvg(svgOf(base({ finish: { kind } })))).not.toThrow()
    expect(() => assertSafeSvg(svgOf(base(), true))).not.toThrow()
  })

  test.each([
    ['script element', '<script>alert(1)</script>'],
    ['event handler', '<rect width="1" height="1" onload="alert(1)"/>'],
    ['foreignObject', '<foreignObject><div/></foreignObject>'],
    ['external href', '<use href="https://evil.example/x.svg#a"/>'],
    ['xlink external', '<use xlink:href="//evil.example/x.svg#a"/>'],
    ['javascript url', '<a href="javascript:alert(1)"><rect/></a>'],
    ['external url() in fill', '<rect fill="url(https://evil.example/p.svg#g)"/>'],
    ['data uri image', '<image href="data:image/png;base64,AAAA"/>'],
    ['style element', '<style>@import url(https://evil.example/x.css)</style>'],
    ['entity', '<rect fill="&xxe;"/>'],
    ['cdata', '<![CDATA[x]]>'],
    ['processing instruction', '<?xml-stylesheet href="x.css"?>'],
  ])('rejects %s', (_, inner) => expect(isSafeSvg(wrap(inner))).toBe(false))

  test('rejects a doctype and text outside the root', () => {
    expect(isSafeSvg(`<!DOCTYPE svg [<!ENTITY x "y">]>${wrap('')}`)).toBe(false)
    expect(isSafeSvg(`${wrap('')}<script>alert(1)</script>`)).toBe(false)
    expect(isSafeSvg(wrap('<g><rect/>'))).toBe(false)
    const image = (href: string, tag = 'image') => isSafeSvg(wrap(`<${tag} href="${href}"/>`), { picture: true })
    expect(image('data:image/png;base64,iVBORw0KGgo=')).toBe(true)
    for (const href of ['https://x.test/a.png', '//x.test/a.png', '#a', 'data:image/svg+xml;base64,PHN2Zz4=', 'data:text/html;base64,PGI+', 'data:image/png;base64,a b', 'data:image/png,<svg>', ' data:image/png;base64,aaaa'])
      expect(image(href), href).toBe(false)
    expect(image('data:image/png;base64,iVBORw0KGgo=', 'use')).toBe(false)
  })
})
