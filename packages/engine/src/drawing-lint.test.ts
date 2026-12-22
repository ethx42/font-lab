import { describe, expect, test } from 'bun:test'
import { buildMaster, lintContours, lintGlyph, movePoints, newProject, outlineOf, pathContours, retouchBase, stemsOf, type LintId, type Outline, type Project } from './index'

const p = newProject('x', 'X'), q = { ...p.masters[1].params, xHeight: 500 }
const lint = (d: string, refs = {}) => lintContours(pathContours(d), q, 'lower', refs)
const has = (d: string, id: LintId, refs = {}) => lint(d, refs).some((l) => l.id === id)
const drawn = (name: string, drawing: Outline, over: Partial<Project> = {}): Project => ({ ...p, ...over, glyphEdits: { [name]: { drawing } } })
const BOWL = 'M250 -10C390 -10 500 110 500 250C500 390 390 510 250 510C110 510 0 390 0 250C0 110 110 -10 250 -10Z'

describe('points', () => {
  test('a clean bowl and a clean box have nothing to say', () => expect([lint(BOWL), lint('M0 0V500H90V0Z')]).toEqual([[], []]))
  test('kink, missing extreme, crooked handle, crossing and nothing enclosed', () => {
    expect(has(BOWL.replace('500 390', '515 390'), 'kink')).toBe(true)
    expect(has('M0 0C200 300 400 300 500 0Z', 'extrema')).toBe(true)
    expect(has('M0 0V500H90L88 0Z', 'axis')).toBe(true)
    expect(lint('M50 0L450 500L450 0L50 500Z')[0]).toMatchObject({ id: 'cross', severity: 'error', at: { x: 250, y: 250 } })
    expect(has('M0 0L100 0Z', 'area')).toBe(true)
  })
})

describe('against the font', () => {
  const refs = { stem: pathContours('M0 0V500H90V0Z'), round: pathContours(BOWL) }
  test('stems, overshoot and alignment', () => {
    expect(stemsOf(pathContours('M0 0V500H90V0Z M200 0V500H290V0Z')).straight).toEqual([90, 90])
    expect([has('M0 0V500H120V0Z', 'stem', refs), has('M0 0V500H92V0Z', 'stem', refs)]).toEqual([true, false])
    expect([has(BOWL.replaceAll('510', '500'), 'overshoot', refs), has(BOWL, 'overshoot', refs), has('M0 0V508H90V0Z', 'overshoot', refs)]).toEqual([true, false, true])
  })
  test('converting any letter brings no remarks; what is moved later does, on its master', () => {
    for (const n of ['n', 'o', 'H', 'O', 'a', 'e', 'g', 's', 'B', 'eight']) expect([n, lintGlyph(drawn(n, outlineOf(p, n)), n)]).toEqual([n, []])
    const bent = movePoints(outlineOf(p, 'o'), 'bold', (c, i) => (c === 0 && i === 1 ? { x: -8, y: 0 } : null))
    expect(lintGlyph(drawn('o', bent), 'o').map((l) => l.masters)).toContainEqual(['bold'])
  })
  test('what the library does by design is not blamed on a converted letter, until it is drawn differently', () => {
    const high = { ...p, masters: p.masters.map((m) => ({ ...m, params: { ...m.params, overshoot: 0.04 } })) }, o = outlineOf(high, 'O')
    expect(lintGlyph({ ...high, glyphEdits: { O: { drawing: o } } }, 'O')).toEqual([])
    const tall = movePoints(o, 'all', (_c, _i, v) => (v.y > 400 ? { x: 0, y: 140 } : null))
    expect(lintGlyph({ ...high, glyphEdits: { O: { drawing: tall } } }, 'O').map((l) => l.id)).toContain('metrics')
  })
  test('a retouch answers for the points it moves, not for the engine\'s', () => {
    const sig = retouchBase(buildMaster(p, p.masters[1], new Set(['n']))[0].contours).sig, on = (dx: number): Project => ({ ...p, glyphEdits: { n: { retouch: { sig, moves: [[0, 0, dx, 0]] } } } })
    expect(lintGlyph(on(1), 'n')).toEqual([])
    expect(lintGlyph(on(12), 'n').every((l) => l.contour === undefined || l.contour === 0)).toBe(true)
  })
  test('an alternate copied from its letter is not blamed for it; an experimental one is not compared', () => {
    const extra = [{ name: 'a.ss01', category: 'lower' as const }]
    expect(lintGlyph(drawn('a.ss01', outlineOf(p, 'a'), { extra }), 'a.ss01')).toEqual([])
    const fat = { kind: 'outline' as const, masters: Object.fromEntries(p.masters.map((m) => [m.id, { d: 'M50 0V500H250V0Z', adv: 300 }])) }
    const heavy = { ...fat, masters: { ...fat.masters, bold: { d: 'M50 0V500H100V0Z', adv: 150 } } }
    expect(lintGlyph(drawn('l', heavy), 'l').some((l) => l.id === 'stem')).toBe(true)
    expect(lintGlyph(drawn('l', heavy, { brief: { ...p.brief, intent: 'experimental' } }), 'l').some((l) => l.id === 'stem')).toBe(false)
  })
})
