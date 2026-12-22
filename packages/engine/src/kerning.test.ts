import { describe, expect, test } from 'bun:test'
import { DEFAULT_PARAMS } from './params'
import { type Glyph, buildGlyphs } from './build'
import { autoKern, kernGroups } from './kerning'
import { newProject, buildMaster, defsOf, glyphDefs, kernFor, projectToIR } from './project'
import type { GlyphDef } from './glyphs/types'
import { FIXTURE_DEFS } from './test-fixtures'

const glyphs = buildGlyphs(FIXTURE_DEFS, DEFAULT_PARAMS)
const pairs = autoKern(glyphs, FIXTURE_DEFS, DEFAULT_PARAMS)
const def = (n: string) => FIXTURE_DEFS.find((d) => d.name === n)!
const kern = (l: string, r: string) => pairs.find((p) => p.left === `@KR_${def(l).kr}` && p.right === `@KL_${def(r).kl}`)?.value ?? 0

describe('autoKern', () => {
  test('diagonals, overhangs and punctuation kern negative', () => {
    expect(kern('A', 'V')).toBeLessThanOrEqual(-40)
    expect(kern('V', 'A')).toBeLessThanOrEqual(-40)
    expect(kern('T', 'o')).toBeLessThanOrEqual(-40)
    expect(kern('L', 'T')).toBeLessThanOrEqual(-40)
    expect(kern('P', 'period')).toBeLessThan(0)
    expect(kern('quotesingle', 'A')).toBeLessThan(0)
  })

  test('straight and round control pairs stay at ≈ 0', () => {
    for (const [l, r] of [['n', 'n'], ['H', 'H'], ['n', 'o'], ['o', 'n'], ['o', 'o'], ['H', 'O'], ['O', 'O']]) expect(Math.abs(kern(l, r))).toBeLessThan(10)
  })

  test('open sides leak at most a spacing-sized offset; pair count stays moderate', () => {
    for (const [l, r] of [['e', 'n'], ['e', 'o'], ['n', 'a'], ['H', 'a'], ['T', 'T'], ['A', 'A'], ['V', 'V']]) expect(Math.abs(kern(l, r))).toBeLessThanOrEqual(15)
    expect(pairs.length).toBeLessThan(200)
  })

  test('class pairs only, figures/spaces excluded, values bounded', () => {
    const groups = kernGroups(FIXTURE_DEFS)
    const adv = new Map(glyphs.map((g) => [g.name, g.advance]))
    for (const p of pairs) {
      expect(p.left.startsWith('@KR_') && p.right.startsWith('@KL_')).toBe(true)
      expect(p.left + p.right).not.toContain('zero')
      const minAdv = Math.min(...[...groups[p.left.slice(1)], ...groups[p.right.slice(1)]].map((n) => adv.get(n)!))
      expect(p.value).toBeLessThanOrEqual(40)
      expect(p.value).toBeGreaterThanOrEqual(-0.3 * minAdv - 1)
      expect(Math.abs(p.value)).toBeGreaterThanOrEqual(10)
    }
  })

  test('deterministic and scaled by strength', () => {
    expect(autoKern(glyphs, FIXTURE_DEFS, DEFAULT_PARAMS)).toEqual(pairs)
    expect(autoKern(glyphs, FIXTURE_DEFS, DEFAULT_PARAMS, 0)).toEqual([])
    const half = autoKern(glyphs, FIXTURE_DEFS, DEFAULT_PARAMS, 0.5)
    expect(half.find((p) => p.left === '@KR_A' && p.right === '@KL_V')!.value).toBeGreaterThan(kern('A', 'V'))
  })

  test('~400 glyphs / 60 groups under 150 ms', () => {
    const base = FIXTURE_DEFS.filter((d) => d.category !== 'space' && d.category !== 'figure')
    const suffix = (k: string | undefined, i: number) => k && `${k}${i % 2 ? '_b' : ''}`
    const defs: GlyphDef[] = Array.from({ length: 17 }, (_, i) =>
      base.map((d) => ({ ...d, name: i ? `${d.name}.c${i}` : d.name, unicode: i ? null : d.unicode, kl: suffix(d.kl, i), kr: suffix(d.kr, i) })),
    ).flat()
    const gs = buildGlyphs(defs, DEFAULT_PARAMS)
    expect(Object.keys(kernGroups(defs)).length).toBe(60)
    const t0 = performance.now()
    const out = autoKern(gs, defs, DEFAULT_PARAMS)
    expect(performance.now() - t0).toBeLessThan(150)
    expect(out.length).toBeGreaterThan(100)
  })
})

describe('kernFor / projectToIR', () => {
  const p = newProject('t')
  p.kerning.manual = { 'n o': -7, 'e a': 12, 'nope o': -50 }
  const reg = p.masters.find((m) => m.id === 'regular')!
  const gs = buildMaster(p, reg)

  test('manual glyph pairs become exceptions = class auto value + delta; unknown glyphs are skipped', () => {
    const auto = kernFor({ ...p, kerning: { ...p.kerning, manual: {} } }, gs, reg.params)
    const classVal = (l: string, r: string) => auto.find((k) => k.left === l && k.right === r)?.value ?? 0
    const ks = kernFor(p, gs, reg.params)
    expect(ks.find((k) => k.left === 'n' && k.right === 'o')!.value).toBe(classVal('@KR_n', '@KL_o') - 7)
    expect(ks.find((k) => k.left === 'e' && k.right === 'a')!.value).toBe(classVal('@KR_e', '@KL_a') + 12)
    expect(ks.some((k) => k.left === 'nope')).toBe(false)
  })

  test('glyph–class manual entries expand to glyph exceptions (no single-glyph class subtables)', () => {
    const q = { ...p, kerning: { ...p.kerning, manual: { 'n @KL_o': -9 } } }
    const ks = kernFor(q, gs, reg.params)
    const members = kernGroups(glyphDefs(p.charset)).KL_o
    expect(members.length).toBeGreaterThan(0)
    for (const r of members) expect(ks.some((k) => k.left === 'n' && k.right === r)).toBe(true)
    expect(ks.some((k) => k.left.startsWith('@') !== k.right.startsWith('@'))).toBe(false)
  })

  test('IR emits glyph exceptions before class pairs in every master', () => {
    for (const m of projectToIR(p).masters) {
      const ks = m.kerning!
      const firstClass = ks.findIndex(([l, r]) => l.startsWith('@') && r.startsWith('@'))
      const lastGlyph = ks.map(([l, r]) => !l.startsWith('@') && !r.startsWith('@')).lastIndexOf(true)
      expect(lastGlyph).toBeGreaterThanOrEqual(0)
      expect(firstClass === -1 || lastGlyph < firstClass).toBe(true)
    }
  })
})

test('ink far outside the em neither hangs the kerning nor changes that of the rest', () => {
  const p = newProject('x', 'X'), m = p.masters[1], glyphs = buildMaster(p, m), defs = defsOf(p), y = 5e8
  const far = (g: Glyph): Glyph => ({ ...g, yMin: -y, yMax: y, contours: [[{ kind: 'L', p0: { x: 0, y: -y }, p1: { x: 200, y } }, { kind: 'L', p0: { x: 200, y }, p1: { x: 0, y: -y } }]] })
  const plain = autoKern(glyphs, defs, m.params), t = performance.now(), odd = autoKern(glyphs.map((g) => (g.name === 'V' ? far(g) : g)), defs, m.params)
  expect(performance.now() - t).toBeLessThan(5000)
  const rest = (ks: typeof plain) => ks.filter((k) => !/_V$/.test(k.left) && !/_V$/.test(k.right))
  expect([plain.length > 50, rest(odd)]).toEqual([true, rest(plain)])
}, 20_000)
