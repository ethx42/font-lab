import { describe, expect, test } from 'bun:test'
import { type Drawing, drawingProblem, mapPoints, pathContours, tidyOutline } from '../drawing'
import { bounds, contourArea, contoursToSvgPath, flatten, pt } from '../geometry'
import { outlineOf } from '../outline-ops'
import { DEFAULT_PARAMS, PARAM_SPECS, type Params } from '../params'
import { type Project, buildMaster, newProject } from '../project'
import { applyCompletion, completeFrom, completionPatches, fillEdits, fitKnobs, type FillPatch } from './index'

const KEYS = ['n', 'o', 'H', 'O'], ids = (p: Project) => p.masters.map((m) => m.id)
const family = (all: Partial<Params>): Project => { const p = newProject('source'); return { ...p, masters: p.masters.map((m) => ({ ...m, params: { ...m.params, ...all } })) } }
/** An empty canvas at factory knobs where only `names` are drawn, as outlines. */
const canvas = (src: Project, names = KEYS): Project => ({
  ...newProject('canvas'), blank: { kept: [] }, masters: src.masters.map((m) => ({ ...m, params: { ...DEFAULT_PARAMS } })),
  glyphEdits: Object.fromEntries(names.map((n) => { const o = outlineOf(src, n); return [n, { drawing: { ...o, masters: Object.fromEntries(Object.entries(o.masters).map(([id, l]) => [id, { d: l.d, adv: l.adv, spacing: 1 }])) } }] })),
})
const glyphs = (p: Project, i: number, names: string[]) => new Map(buildMaster(p, p.masters[i], new Set(names)).map((g) => [g.name, g]))
const partsOf = (c: ReturnType<typeof completeFrom>) => c.letters.filter((l) => l.how === 'partes').map((l) => l.name).sort().join('')
const near = (a: number, b: number, by: number) => expect(Math.abs(a - b)).toBeLessThanOrEqual(by)

const FAMILIES: Record<string, Partial<Params>> = {
  plain: {}, slab: { serif: 'slab', serifWeight: 0.85, width: 1.05 }, slanted: { slant: 9, contrast: 0.35 }, narrow: { width: 0.78, squareness: 0.55, xHeight: 540 },
}

describe('fitKnobs', () => {
  for (const [name, knobs] of Object.entries(FAMILIES)) test(`recovers the ${name} family from n o H O`, () => {
    const src = family(knobs), fit = fitKnobs(canvas(src))
    fit.masters.forEach((m, i) => {
      const was = src.masters[i].params, got = { ...DEFAULT_PARAMS, ...m.params }
      near(got.weight, was.weight, 2); near(got.width, was.width, 0.02); near(got.contrast, was.contrast, 0.03)
      near(got.xHeight, was.xHeight, 2); near(got.capHeight, was.capHeight, 2); near(got.slant, was.slant, 0.3); near(got.spacing, was.spacing, 0.03)
      expect(got.serif).toBe(was.serif)
      for (const e of Object.values(m.error)) expect(e).toBeLessThan(1)
    })
  })
  test('stays in range, whatever is drawn', () => {
    const src = family({}), p = canvas(src)
    for (const e of Object.values(p.glyphEdits)) if (e.drawing?.kind === 'outline') for (const l of Object.values(e.drawing.masters)) l.d = contoursToSvgPath(pathContours(l.d).map((c) => c.map((s) => { const f = (q: { x: number; y: number }) => ({ x: q.x * 2.2, y: q.y * 1.5 }); return s.kind === 'L' ? { ...s, p0: f(s.p0), p1: f(s.p1) } : { ...s, p0: f(s.p0), c1: f(s.c1), c2: f(s.c2), p1: f(s.p1) } })))
    for (const m of fitKnobs(p).masters) for (const s of PARAM_SPECS) { const v = m.params[s.key]; if (typeof v === 'number') { expect(v).toBeGreaterThanOrEqual(s.min!); expect(v).toBeLessThanOrEqual(s.max!) } }
  })
})

const BOOKS: Record<string, Partial<Params>> = { old: { serif: 'bracket', contrast: 0.56, stress: -18, serifBracket: 0.8, serifTip: 0.4, serifWeight: 0.9, xHeight: 460, capHeight: 660 }, modern: { serif: 'bracket', contrast: 0.75, serifBracket: 0, serifTip: 1, serifLength: 0.6, xHeight: 470 } }
for (const [name, knobs] of Object.entries(BOOKS)) test(`a ${name} roman is read as one, and completed with its own letters`, () => {
  const src = family(knobs), p = canvas(src), c = completeFrom(p), full = applyCompletion(p, c)
  for (const m of c.fit.masters) { expect(m.params.serif).toBe('bracket'); for (const e of Object.values(m.error)) expect(e).toBeLessThan(4) }
  expect(partsOf(c)).toBe('Idotlessihilmu')
  p.masters.forEach((_, i) => {
    const names = [...'acersuEGLRST'], a = glyphs(full, i, names), b = glyphs(src, i, names)
    for (const n of names) { const u = bounds(a.get(n)!.contours)!, v = bounds(b.get(n)!.contours)!; near(u.yMax, v.yMax, 14); near(u.yMin, v.yMin, 14); near(u.xMax - u.xMin, v.xMax - v.xMin, 24) }
  })
}, 60_000)

describe('completeFrom', () => {
  for (const [name, knobs] of Object.entries(FAMILIES)) test(`${name}: parts are compatible, well wound and close to the family they come from`, () => {
    const src = family(knobs), p = canvas(src), c = completeFrom(p), full = applyCompletion(p, c), made = c.letters.filter((l) => l.drawing)
    for (const n of 'mhuilbdpqceILEFTCGQ') expect(partsOf(c)).toContain(n)
    for (const l of made) {
      expect(drawingProblem(l.drawing!, ids(p))).toBeNull()
      if (l.drawing!.kind !== 'outline') throw new Error('an outline was expected')
      for (const layer of Object.values(l.drawing!.masters)) expect(contourArea(pathContours(layer.d).reduce((a, k) => (Math.abs(contourArea(k)) > Math.abs(contourArea(a)) ? k : a)))).toBeLessThan(0)
    }
    p.masters.forEach((_, i) => {
      const names = made.map((l) => l.name), a = glyphs(full, i, names), b = glyphs(src, i, names)
      for (const n of names) {
        const u = bounds(a.get(n)!.contours)!, v = bounds(b.get(n)!.contours)!
        near(u.yMax, v.yMax, 14); near(u.yMin, v.yMin, 14); near(u.xMin, v.xMin, 12)
        // the arm of the r is cut from the arch of the n: in a narrow bold it cannot reach as far as the library's
        if (n === 'r') { const stem = bounds(a.get('dotlessi')!.contours)!.xMax; near(u.xMax, v.xMax, i < 2 ? 24 : 100); expect(u.xMax - stem).toBeGreaterThan((v.xMax - stem) * 0.5) }
        else { near(u.xMax, v.xMax, 24); near(a.get(n)!.advance, b.get(n)!.advance, 24) }
      }
    })
  })

  test('leaves what is drawn exactly as it was, even when slant and spacing change', () => {
    const p = canvas(family({ slant: 9, spacing: 1.2 })), c = completeFrom(p), full = applyCompletion(p, c)
    expect(c.letters.some((l) => KEYS.includes(l.name))).toBe(false)
    p.masters.forEach((_, i) => {
      const a = glyphs(p, i, KEYS), b = glyphs(full, i, KEYS)
      for (const n of KEYS) {
        const u = bounds(a.get(n)!.contours)!, v = bounds(b.get(n)!.contours)!
        near(a.get(n)!.advance, b.get(n)!.advance, 1)
        for (const k of ['xMin', 'xMax', 'yMin', 'yMax'] as const) near(u[k], v[k], 1)
      }
    })
  })
  test('never offers a letter already drawn, and adds only the names asked for', () => {
    const p = canvas(family({}), [...KEYS, 'h', 'E']), c = completeFrom(p), some = applyCompletion(p, c, ['m', 'h'])
    expect(c.letters.some((l) => l.name === 'h' || l.name === 'E')).toBe(false)
    expect(some.glyphEdits.m?.drawing).toBeDefined()
    expect(some.glyphEdits.h).toEqual(applyCompletion(p, c, []).glyphEdits.h)
    expect(some.glyphEdits.b).toBeUndefined()
  })
  test('is deterministic', () => { const p = canvas(family({ contrast: 0.3 })); expect(completeFrom(p)).toEqual(completeFrom(p)) })

  test('turned pairs: 6 and 9, n and u, p and d, b and q', () => {
    for (const [drawn, twin] of [['nine', 'six'], ['six', 'nine'], ['u', 'n'], ['p', 'd'], ['d', 'p'], ['b', 'q'], ['q', 'b']]) {
      const src = family({}), p = canvas(src, [drawn]), c = completeFrom(p), l = c.letters.find((q) => q.name === twin)!, full = applyCompletion(p, c)
      expect(l).toMatchObject({ how: 'partes', from: [drawn] })
      expect(drawingProblem(l.drawing!, ids(p))).toBeNull()
      p.masters.forEach((_, i) => { const u = bounds(glyphs(full, i, [twin]).get(twin)!.contours)!, v = bounds(glyphs(src, i, [twin]).get(twin)!.contours)!; near(u.yMax, v.yMax, 20); near(u.yMin, v.yMin, 20); near(u.xMax - u.xMin, v.xMax - v.xMin, 20) })
    }
  })
  test('serifs are not turned upside down', () => {
    const src = family({ serif: 'slab' })
    for (const [drawn, twin] of [['p', 'd'], ['d', 'p'], ['b', 'q'], ['q', 'b'], ['u', 'n']]) expect(completeFrom(canvas(src, [drawn])).letters.find((l) => l.name === twin)!.how).toBe('perillas')
  })
  test('accented letters stand on the drawn stem and bowl', () => {
    const p = canvas(family({ serif: 'slab' })), c = completeFrom(p), full = applyCompletion(p, c)
    expect(c.letters.find((l) => l.name === 'dotlessi')!.how).toBe('partes')
    p.masters.forEach((_, i) => { const g = glyphs(full, i, ['iacute', 'dotlessi']), stem = contoursToSvgPath(g.get('dotlessi')!.contours); expect(contoursToSvgPath(g.get('iacute')!.contours)).toContain(stem) })
  })
  test('a stem a little thinner over the join comes out straight', () => {
    const n = 'M64 523H148V449Q185 495 227 515Q268 535 319 535Q430 535 469 457Q491 415 491 335V0H401V330Q401 377 387 407Q364 456 302 456Q271 456 251 449Q215 438 188 406Q166 380 159 353Q152 325 152 274V0H64Z'
    const src = canvas(family({})), p: Project = { ...src, glyphEdits: { n: { drawing: tidyOutline({ kind: 'outline', masters: Object.fromEntries(src.masters.map((m) => [m.id, { d: n, adv: 556, spacing: 1 }])) }) } } }
    const l = completeFrom(p).letters.find((q) => q.name === 'dotlessi')!
    if (l.drawing?.kind !== 'outline') throw new Error('an outline was expected')
    const xs = pathContours(l.drawing.masters[ids(p)[0]].d).flatMap((c) => flatten(c, 6)).map((q) => q.x).filter((x) => x > 100)
    expect(Math.max(...xs) - Math.min(...xs)).toBeLessThan(2)
  })
  test('one letter is enough to start: the h gives the stem family', () => {
    const c = completeFrom(canvas(family({}), ['h'])), m = c.letters.find((l) => l.name === 'm')!
    expect(m.how).toBe('partes'); expect(m.from).toEqual(['h'])
    expect(c.letters.find((l) => l.name === 'b')).toMatchObject({ how: 'perillas', why: 'falta dibujar la o' })
  })
  test('nothing drawn: knobs as they are and a reason for each letter', () => {
    const c = completeFrom(canvas(family({}), []))
    expect(c.letters.length).toBeGreaterThan(50)
    expect(c.letters.every((l) => l.how === 'perillas' && !!l.why && !l.drawing)).toBe(true)
  })
  test('an unreadable n falls back to the knobs and says why', () => {
    const p = canvas(family({})), blob = 'M0 0 L0 500 L400 500 L400 0 Z', drawing: Drawing = { kind: 'outline', masters: Object.fromEntries(ids(p).map((id) => [id, { d: blob, adv: 460, spacing: 1 }])) }
    const c = completeFrom({ ...p, glyphEdits: { ...p.glyphEdits, n: { drawing } } })
    for (const n of 'mhurilbdpq') { const l = c.letters.find((q) => q.name === n)!; expect(l.how).toBe('perillas'); expect(l.why.length).toBeGreaterThan(10) }
    expect(c.letters.find((l) => l.name === 'c')!.how).toBe('partes')
  })
})

/** n and H as people draw them: one contour, the arch merged into the stem. */
const merged = (V: number[]): Record<string, Drawing> => {
  const p = newProject('x'), layer = (f: (v: number) => { d: string; adv: number }): Drawing => tidyOutline({ kind: 'outline', masters: Object.fromEntries(p.masters.map((m, i) => [m.id, { ...f(V[i]), spacing: 1 }])) })
  return {
    n: layer((v) => { const a = 60 + v, b = a + 210, c = b + v, t = v * 0.8; return { adv: c + 58, d: `M60 0 L60 500 L${a} 500 L${a} 430 C${a + 30} 485 ${a + 80} 512 ${a + 130} 512 C${c - 50} 512 ${c} 455 ${c} 350 L${c} 0 L${b} 0 L${b} 340 C${b} ${470 - t * 0.6} ${b - 40} ${512 - t} ${a + 105} ${512 - t} C${a + 50} ${512 - t} ${a} ${440 - t * 0.6} ${a} ${330 - t * 0.3} L${a} 0 Z` } }),
    H: layer((v) => { const a = 70 + v, b = a + 340, c = b + v, y = 350 - v * 0.42, z = 350 + v * 0.42; return { adv: c + 70, d: `M70 0 L70 700 L${a} 700 L${a} ${z} L${b} ${z} L${b} 700 L${c} 700 L${c} 0 L${b} 0 L${b} ${y} L${a} ${y} L${a} 0 Z` } }),
  }
}
test('letters merged into one contour split too, and the stem comes out whole', () => {
  const p = canvas(family({ xHeight: 500, capHeight: 700 }), ['o', 'O']), c = completeFrom({ ...p, glyphEdits: { ...p.glyphEdits, ...Object.fromEntries(Object.entries(merged([40, 88, 150])).map(([n, drawing]) => [n, { drawing }])) } })
  for (const n of 'mhulibdpqILEFT') expect(c.letters.find((l) => l.name === n)).toMatchObject({ name: n, how: 'partes' })
  const l = c.letters.find((q) => q.name === 'l')!.drawing!
  if (l.kind !== 'outline') throw new Error('an outline was expected')
  ids(p).forEach((id, i) => { const b = bounds(pathContours(l.masters[id].d))!; near(b.xMin, 60, 1); near(b.xMax, 60 + [40, 88, 150][i], 1) })
})

describe('completionPatches', () => {
  const accept = (p: Project, f: FillPatch): Project => {
    const masters = p.masters.map((m) => ({ ...m, params: { ...m.params, ...f.masters?.find((x) => x.id === m.id)?.params } }))
    return { ...p, masters, glyphEdits: fillEdits(p, masters, f.glyphEdits), ...(p.blank && f.blank && { blank: { kept: [...new Set([...p.blank.kept, ...f.blank.kept])] } }) }
  }
  const orders = <T,>(xs: T[]): T[][] => (xs.length < 2 ? [xs] : xs.flatMap((x, i) => orders(xs.filter((_, k) => k !== i)).map((r) => [x, ...r])))
  const same = (a: Project, b: Project, names: string[], by: number) => a.masters.forEach((_, i) => {
    const x = glyphs(a, i, names), y = glyphs(b, i, names)
    for (const n of names) { near(x.get(n)!.advance, y.get(n)!.advance, by); const u = bounds(x.get(n)!.contours)!, v = bounds(y.get(n)!.contours)!; for (const k of ['xMin', 'xMax', 'yMin', 'yMax'] as const) near(u[k], v[k], by) }
  })
  const all = 'nohmuribdpqceaHOEFLTICDGQARS'.split('')

  test('accepted in any order, they give the family applyCompletion gives, slant and spacing included', () => {
    const p = canvas(family({ slant: 9, spacing: 1.2 })), c = completeFrom(p), groups = completionPatches(p, c), full = applyCompletion(p, c)
    expect(groups.map((g) => g.id)).toEqual(['perillas', 'minusculas', 'mayusculas'])
    for (const order of orders(groups)) same(order.reduce((q, g) => accept(q, g.patch), p), full, all, 1)
  })
  test('each one alone leaves the drawn letters as they are, and its own as they were meant', () => {
    const p = canvas(family({ slant: 9, spacing: 1.2 })), c = completeFrom(p), full = applyCompletion(p, c)
    for (const g of completionPatches(p, c)) {
      const q = accept(p, g.patch)
      same(q, p, KEYS, 1)
      if (g.id !== 'perillas') same(q, full, g.letters, 1)
    }
  })
  test('what the designer draws or corrects meanwhile wins', () => {
    const src = family({}), p = canvas(src), [knobs, low] = completionPatches(p, completeFrom(p)), own = outlineOf(family({ width: 1.3 }), 'm'), redrawn = outlineOf(family({ width: 1.2 }), 'n')
    const later: Project = { ...p, glyphEdits: { ...p.glyphEdits, m: { drawing: own }, n: { drawing: redrawn, lsb: 5 } } }, q = accept(accept(later, low.patch), knobs.patch)
    same(q, later, ['m', 'n'], 1)
    expect([q.glyphEdits.n.lsb, !!q.glyphEdits.h.drawing]).toEqual([5, true])
  })
  test('only the letters asked for, and the knobs only when one needs them', () => {
    const p = canvas(family({ width: 1.2 })), c = completeFrom(p)
    expect(completionPatches(p, c, ['m', 'E']).map((g) => [g.id, g.letters])).toEqual([['minusculas', ['m']], ['mayusculas', ['E']]])
    const [knobs] = completionPatches(p, c, ['a'])
    expect([knobs.letters, knobs.patch.blank, knobs.patch.masters!.length]).toEqual([['a'], { kept: ['a'] }, 3])
    expect(completionPatches(p, c, ['n'])).toEqual([])
  })
  test('a skeleton keeps its shape on the default master when the knobs change', () => {
    const p = canvas(family({ width: 1.25, xHeight: 560 }), ['o', 'H', 'O']), q0 = p.masters[1].params, ref = { xHeight: q0.xHeight, capHeight: q0.capHeight, ascender: q0.ascender, descender: q0.descender, width: q0.width, weight: q0.weight, slant: q0.slant, spacing: q0.spacing }
    const q: Project = { ...p, glyphEdits: { ...p.glyphEdits, v: { drawing: { kind: 'strokes', strokes: [{ d: 'M40 520L260 0L480 520' }], ref, lsb: 20, rsb: 20 } } } }, c = completeFrom(q), full = applyCompletion(q, c)
    const u = bounds(glyphs(q, 1, ['v']).get('v')!.contours)!, v = bounds(glyphs(full, 1, ['v']).get('v')!.contours)!, thick = Math.abs((full.masters[1].params.weight - q0.weight)) + 2
    near(u.xMax - u.xMin, v.xMax - v.xMin, thick * 1.3); near(u.yMax, v.yMax, thick)
  })
  test('an emptied letter counts as not drawn', () => {
    const p = canvas(family({})), empty: Drawing = { kind: 'outline', masters: Object.fromEntries(ids(p).map((id) => [id, { d: '', adv: 300 }])) }, q: Project = { ...p, glyphEdits: { ...p.glyphEdits, m: { drawing: empty }, a: { drawing: empty } } }
    const full = completionPatches(q, completeFrom(q)).reduce<Project>((a, g) => accept(a, g.patch), q)
    expect([full.glyphEdits.m.drawing === empty, full.glyphEdits.a.drawing, glyphs(full, 1, ['a']).get('a')!.contours.length > 0]).toEqual([false, undefined, true])
  })
})

/** A roman no knob gives: heavier feet that spread as they fall, as a pen leaves them. */
type Outline = Extract<Drawing, { kind: 'outline' }>
const spread = (o: Outline, by: number): Outline => ({ ...o, masters: Object.fromEntries(Object.entries(o.masters).map(([id, l]) => {
  const cs = pathContours(l.d), b = bounds(cs)!, mid = (b.xMin + b.xMax) / 2, far = (b.xMax - b.xMin) / 2
  return [id, { ...l, d: contoursToSvgPath(mapPoints(cs, (_c, _i, p) => pt(p.x + ((p.x - mid) / far) * by * Math.max(0, 1 - p.y / 90) ** 2, p.y + (p.y > b.yMax * 0.7 ? ((p.x - mid) / far) * by * 0.5 : 0)))) }]
})) })
test('feet that join their stem in a curve are a book roman, however far its knobs are from the drawing', () => {
  const p = canvas(family(BOOKS.old)), bent = { ...p, glyphEdits: Object.fromEntries(Object.entries(p.glyphEdits).map(([n, e]) => [n, { ...e, drawing: spread(e.drawing as Outline, 46) }])) }
  for (const m of fitKnobs(bent).masters) expect(m.params.serif).toBe('bracket')
}, 60_000)
test('feet that meet their stem dry stay a slab', () => {
  for (const m of fitKnobs(canvas(family({ serif: 'slab', serifLength: 0.6, serifWeight: 0.85, contrast: 0.3 }))).masters) expect(m.params.serif).toBe('slab')
}, 60_000)
