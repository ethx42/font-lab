import { expect, test } from 'bun:test'
import { bounds, buildWithParams, contourArea, defsOf, owedChars, paramsAt, signature, italicOf } from '@lab/engine'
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
