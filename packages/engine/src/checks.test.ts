import { describe, expect, test } from 'bun:test'
import { buildGlyphs } from './build'
import { autoKern } from './kerning'
import { newProject, buildWithParams, type Project } from './project'
import { runChecks, buildForChecks, type BuiltMaster } from './checks'
import { FIXTURE_DEFS } from './test-fixtures'

const CONTROL = new Set(['H', 'O', 'n', 'o', 'a', 'e'])
const ids = (cs: { id: string; severity: string }[], sev?: string) => cs.filter((c) => !sev || c.severity === sev).map((c) => c.id)
/** Control glyphs only, so results don't depend on how far the registry has grown. */
const controlBuilt = (p: Project): BuiltMaster[] => p.masters.map((m) => ({ master: m, glyphs: buildWithParams(p, m.params, CONTROL), kern: [] }))
const fixtureBuilt = (p: Project): BuiltMaster[] =>
  p.masters.map((m) => {
    const glyphs = buildGlyphs(FIXTURE_DEFS, m.params)
    return { master: m, glyphs, kern: autoKern(glyphs, FIXTURE_DEFS, m.params) }
  })

describe('runChecks', () => {
  test('control glyphs of the default project are compatible and geometrically sound', () => {
    const p = newProject('ok')
    const cs = runChecks(p, controlBuilt(p))
    expect(ids(cs).filter((id) => /^(compat|geometry|metrics\.(ascender|xheight|descender))/.test(id))).toEqual([])
    expect(cs.every((c) => c.title && c.detail)).toBe(true)
  })

  test('broken metrics, a discrete param that changes topology and bad manual kerning are errors', () => {
    const p = newProject('broken')
    p.masters[0].params = { ...p.masters[0].params, ascender: 600, terminal: 'round' }
    p.kerning.manual = { 'n ghost': -20 }
    const cs = runChecks(p, controlBuilt(p))
    const errors = ids(cs, 'error')
    for (const id of ['metrics.ascender', 'compat.discrete', 'compat.structure', 'kerning.unknown']) expect(errors).toContain(id)
    expect(cs.find((c) => c.id === 'compat.structure')!.glyphs).toContain('e')
    expect(cs[0].severity).toBe('error')
  })

  test('NaN, zero-area contours and tiny segments are flagged', () => {
    const p = newProject('geo')
    const built = controlBuilt(p)
    const [n, o, H] = ['n', 'o', 'H'].map((name) => built[1].glyphs.find((g) => g.name === name)!)
    n.contours[0][0] = { ...n.contours[0][0], p1: { x: NaN, y: 0 } }
    const q = { x: 10, y: 10 }
    o.contours.push([{ kind: 'L', p0: q, p1: { x: 20, y: 10 } }, { kind: 'L', p0: { x: 20, y: 10 }, p1: q }])
    H.contours[0].splice(1, 0, { kind: 'L', p0: H.contours[0][0].p1, p1: H.contours[0][0].p1 })
    const cs = runChecks(p, built)
    expect(cs.find((c) => c.id === 'geometry.nan')!.glyphs).toEqual(['n'])
    expect(cs.find((c) => c.id === 'geometry.zeroArea')!.glyphs).toContain('o')
    expect(cs.find((c) => c.id === 'geometry.tinySegment')!.glyphs).toContain('H')
  })

  test('spacing, tabular figures, kerning excess and legibility heuristics', () => {
    const p = newProject('spacing')
    const built = fixtureBuilt(p)
    const reg = built[1]
    reg.glyphs.find((g) => g.name === 'n')!.lsb = -12
    reg.glyphs.push({ ...reg.glyphs.find((g) => g.name === 'zero')!, name: 'one', unicode: 0x31, advance: 300 })
    reg.kern.push({ left: '@KR_A', right: '@KL_V', value: -400 })
    const cs = runChecks(p, built, FIXTURE_DEFS)
    expect(cs.find((c) => c.id === 'spacing.negative')!.glyphs).toContain('n')
    expect(ids(cs)).toContain('spacing.tabular')
    expect(cs.find((c) => c.id === 'kerning.max')!.detail).toContain('@KR_A @KL_V -400')
    expect(cs.find((c) => c.id === 'legibility.Il1')!.glyphs).toEqual(['I', 'l'])
    expect(ids(cs)).not.toContain('legibility.O0')
    expect(cs.find((c) => c.id === 'kerning.spacing')!.detail).toContain('e der.')
  })

  test('UI proportions, aperture and clogged counters in the heaviest master', () => {
    const p = newProject('ui')
    const bold = p.masters.find((m) => m.id === 'bold')!
    bold.params = { ...bold.params, weight: 190, width: 0.7, xHeight: 420, aperture: 0.1 }
    const cs = runChecks(p, controlBuilt(p))
    expect(ids(cs, 'warn')).toEqual(expect.arrayContaining(['legibility.xRatio', 'legibility.aperture', 'legibility.counter']))
    expect(cs.find((c) => c.id === 'legibility.counter')!.glyphs).toContain('n')
  })

  test('coverage reports missing basics and case pairs; the default build runs end to end', () => {
    const p = newProject('cov')
    const cs = runChecks(p, controlBuilt(p))
    expect(ids(cs, 'error')).toContain('coverage.basic')
    expect(cs.find((c) => c.id === 'coverage.case')!.detail).toContain('n→N')
    expect(buildForChecks(p)).toHaveLength(3)
  })
})
