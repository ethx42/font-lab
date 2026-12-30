import { expect, test } from 'bun:test'
import { bounds, buildMaster, buildWithParams, contourArea, defsOf, italicOf, italicProblem, outlineOf, owedChars, paramsAt, previewIR, projectToIR, signature } from '@lab/engine'
import { newOsario } from '../osario/library'
import { newMenguante } from './library'

const p = newMenguante('m', 'M'), at = (wght: number) => new Map(buildWithParams(p, paramsAt(p, { wght })).map((g) => [g.name, g]))
const drawn = [100, 250, 400, 650, 900].map(at)

test('it draws every character of Latin Core', () => {
  const has = new Set(defsOf(p).map((d) => d.unicode))
  for (const ch of 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 ') expect([ch, has.has(ch.codePointAt(0)!)]).toEqual([ch, true])
  expect(owedChars(p)).toEqual([])
})

test('every weight keeps the same points, with solid contours all turning the same way', () => {
  for (const [name, g] of drawn[2]) for (const m of drawn) {
    expect([name, signature(m.get(name)!.contours)]).toEqual([name, signature(g.contours)])
    for (const c of m.get(name)!.contours) if (name !== '.notdef') expect(contourArea(c), name).toBeGreaterThan(20)
  }
})

test('Regular keeps the measures of the reference, in x-heights', () => {
  const g = drawn[2], n = bounds([g.get('n')!.contours[0]])!, b = g.get('b')!, o = g.get('o')!
  expect((n.xMax - n.xMin) / 400).toBeCloseTo(0.33, 2)
  expect(b.yMax / 400).toBeCloseTo(2, 2)
  expect((o.xMax - o.xMin) / 400).toBeCloseTo(84 / 77.25, 1)
})

test('figures share one cell at every weight', () => {
  for (const m of drawn) expect(new Set(['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'].map((f) => m.get(f)!.advance)).size).toBe(1)
})

test('its italic is the same drawing, slanted, with every character', () => {
  const p = newMenguante('m', 'M'), it = italicOf(p, 'm-it')
  const it2 = 'project' in it ? (it as { project: typeof p }).project : (it as typeof p)
  expect(owedChars(it2)).toEqual([])
  expect(it2.masters.every((m) => m.params.slant! > 0)).toBe(true)
  expect(it2.masters.map((m) => m.params.weight)).toEqual(p.masters.map((m) => m.params.weight))
})

test('long spikes end at one height in every weight, and no sign brings its own kerning class', () => {
  for (const n of ['t', 'y']) expect(new Set(drawn.map((m) => Math.round(n === 't' ? m.get(n)!.yMax : m.get(n)!.yMin))).size).toBe(1)
  expect(defsOf(p).filter((d) => ['plus', 'at', 'section'].includes(d.name) && d.kl)).toEqual([])
})

test('an accented letter takes the room of the letter alone', () => {
  for (const m of drawn) for (const [a, b] of [['iacute', 'dotlessi'], ['ntilde', 'n'], ['adieresis', 'a']]) expect(Math.abs(m.get(a)!.advance - m.get(b)!.advance)).toBeLessThanOrEqual(1)
})

const nComma = defsOf(p).find((d) => d.unicode === 0x146)!.name, comma0 = (m: (typeof drawn)[number]) => m.get(nComma)
test('dots, commas and spikes stay apart in every weight', () => {
  for (const m of drawn) {
    const [low, high] = m.get('colon')!.contours.map((c) => bounds([c])!)
    expect(high.yMin - low.yMax).toBeGreaterThan(60)
    const comma = bounds([comma0(m)!.contours.at(-1)!])!, spike = bounds([m.get('n')!.contours.at(-1)!])!
    expect(spike.xMin - m.get('n')!.xMin - (comma.xMax - comma0(m)!.xMin)).toBeGreaterThan(35)
  }
})

test('a time is set without touching: the colon and the 4 keep white between them', () => {
  for (const m of drawn) expect(m.get('colon')!.rsb + m.get('four')!.lsb).toBeGreaterThan(70)
})

test('the 2 has a solid heel: its square foot overlaps the round one', () => {
  for (const m of drawn) {
    const [, , heel] = m.get('two')!.contours, b = bounds([heel])!
    const mid = (c: typeof heel) => Math.max(...c.filter((s) => s.kind === 'C').map((s) => { const q = s as { p0: { x: number; y: number }; c1: { x: number; y: number }; c2: { x: number; y: number }; p1: { x: number; y: number } }; return Math.min((q.p0.x + 3 * q.c1.x + 3 * q.c2.x + q.p1.x) / 8 - b.xMin, (q.p0.y + 3 * q.c1.y + 3 * q.c2.y + q.p1.y) / 8 - b.yMin) }))
    expect(mid(heel)).toBeGreaterThan(Math.min(b.xMax - b.xMin, b.yMax - b.yMin) * 0.293)
  }
})

test('figures come tabular and proportional, and the signs of comparison are drawn', () => {
  const names = new Set(defsOf(p).map((d) => d.name)), codes = new Set(defsOf(p).map((d) => d.unicode))
  for (const f of ['zero', 'one', 'nine']) expect(names.has(`${f}.pnum`)).toBe(true)
  for (const ch of '≈≠≤≥') expect(codes.has(ch.codePointAt(0)!)).toBe(true)
})

test('the round letters grow with the weight too: Black is bolder everywhere', () => {
  const ink = (m: (typeof drawn)[number], n: string) => m.get(n)!.contours.reduce((a, c) => a + Math.abs(contourArea(c)), 0)
  for (const n of ['c', 'o', 'e', 'eight', 'n']) expect(ink(drawn[4], n) / ink(drawn[2], n), n).toBeGreaterThan(1.1)
})

test('a cut leaves its stem along the side: no corner where the arch of the n begins', () => {
  for (const m of drawn) {
    const spur = m.get('n')!.contours[1], x = bounds([m.get('n')!.contours[0]])!.xMax
    const cut = spur.find((s) => s.kind === 'C') as { p0: { x: number; y: number }; c1: { x: number }; c2: { x: number }; p1: { x: number; y: number } }
    const [end, handle] = cut.p0.y < cut.p1.y ? [cut.p0, cut.c1] : [cut.p1, cut.c2]
    expect(Math.abs(end.x - x) + Math.abs(handle.x - end.x)).toBeLessThan(1)
  }
})

test('the f stands where the reference puts it, at one height in every weight', () => {
  for (const m of drawn) expect(Math.round(m.get('f')!.yMax)).toBe(850)
})

test('W is one piece: the hairlines under it reach into both stems', () => {
  for (const m of drawn) {
    const [first, beak1, mid, beak2] = m.get('W')!.contours.map((c) => bounds([c])!)
    expect(first.xMax - beak1.xMin).toBeGreaterThan(15)
    expect(mid.xMax - beak2.xMin).toBeGreaterThan(15)
  }
})

test('the flags of z, Z and T and the bowl of a reach into their stem, so slanting never splits them', () => {
  const meet = (a: { xMin: number; xMax: number }, b: { xMin: number; xMax: number }) => Math.min(a.xMax, b.xMax) - Math.max(a.xMin, b.xMin)
  for (const m of drawn) {
    for (const n of ['z', 'Z', 'T']) { const [left, stem, right] = m.get(n)!.contours.map((c) => bounds([c])!); expect(Math.min(meet(left, stem), meet(stem, right)), n).toBeGreaterThan(4) }
    const [bowl, stem] = m.get('a')!.contours.map((c) => bounds([c])!)
    expect(meet(bowl, stem)).toBeGreaterThan(4)
  }
})

const boxesOf = (q: typeof p, i: number) => new Map(buildMaster(q, q.masters[i]).map((g) => [g.name, [g.xMin, g.yMin, g.xMax, g.yMax].map(Math.round)]))
test('a base converted, or retouched by one unit, leaves its accented letters as they were: no spike beside the mark', () => {
  const bases = [...new Set(defsOf(p).filter((d) => d.category === 'accented').map((d) => d.base!))]
  const converted = { ...p, glyphEdits: Object.fromEntries(bases.map((n) => [n, { drawing: outlineOf(p, n) }])) }
  const retouched = { ...p, glyphEdits: Object.fromEntries(['n', 'U', 't'].map((n) => [n, { retouch: { sig: signature(drawn[2].get(n)!.contours), moves: [[0, 0, 0, 1]] as [number, number, number, number][] } }])) }
  for (const q of [converted, retouched]) for (const i of p.masters.keys()) {
    const was = boxesOf(p, i), off = [...boxesOf(q, i)].filter(([n, b]) => b.some((v, j) => Math.abs(v - was.get(n)![j]) > 2))
    expect(off.filter(([n]) => defsOf(p).find((d) => d.name === n)!.category === 'accented')).toEqual([])
  }
})

test('the metrics follow the x-height, since capitals stand two of them tall', () => {
  const at = (xHeight: number) => projectToIR({ ...p, masters: p.masters.map((m) => ({ ...m, params: { ...m.params, xHeight } })) }), regular = p.masters[1]
  const top = (xHeight: number) => Math.round(buildMaster({ ...p, masters: p.masters.map((m) => ({ ...m, params: { ...m.params, xHeight } })) }, { ...regular, params: { ...regular.params, xHeight } }, new Set(['E']))[0].yMax)
  expect(at(400).metrics).toEqual({ ascender: 860, descender: -400, xHeight: 400, capHeight: 800, stem: 132 })
  for (const xh of [400, 500, 620]) { const ir = at(xh); expect([ir.metrics.capHeight, ir.metrics.ascender > ir.metrics.capHeight]).toEqual([top(xh), true]) }
})

test('a weight typed far below the slider keeps the same points', () => {
  const thin = buildWithParams(p, { ...paramsAt(p, { wght: 100 }), weight: 5 })
  for (const g of thin) expect([g.name, signature(g.contours)]).toEqual([g.name, signature(drawn[2].get(g.name)!.contours)])
})

test('an italic is made once, and only by the libraries that lean', () => {
  const it = italicOf(p, 'm-it'), lean = 'project' in it ? (it as { project: typeof p }).project : (it as typeof p)
  expect(italicProblem(lean)).toContain('ya está inclinada')
  expect(italicProblem(newOsario('o', 'O'))).toContain('otra biblioteca')
})

// its heights are computed from the x-height, so one whole unit more of it gives a fraction with no blend and nothing typed
test('with its x-height one unit up, what the compiler is handed is still whole', () => {
  const p = newMenguante('x', 'X'), up = { ...p, blank: { kept: ['n'] }, masters: p.masters.map((m) => ({ ...m, params: { ...m.params, xHeight: m.params.xHeight + 1 } })) }
  // 862.15 before it is made whole
  expect(previewIR(up, { wght: 400 }).metrics.ascender).toBe(862)
})
