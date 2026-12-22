import { expect, test } from 'bun:test'
import { type Drawing, type DrawnStroke, frameOf } from './drawing'
import { DEFAULT_PARAMS } from './params'
import { DRAWING_LIMITS as L, PARAM_LIMITS, letterProblem, projectProblem } from './problems'
import { type GlyphEdit, type Project, newProject } from './project'

const base = newProject('x', 'X'), on = (e: GlyphEdit): Project => ({ ...base, glyphEdits: { n: e } })
const outline = (d: string, adv = 500): Drawing => ({ kind: 'outline', masters: Object.fromEntries(base.masters.map((m) => [m.id, { d, adv }])) })
const box = 'M0 0V700H100V0Z', strokes = (s: Partial<DrawnStroke> = {}, ref = frameOf(DEFAULT_PARAMS), n = 1): Drawing => ({ kind: 'strokes', strokes: Array(n).fill({ d: 'M0 0V500', ...s }), ref, lsb: 50, rsb: 50 })

test('the editor and the door give the same reason for a letter', () => {
  const cases: [GlyphEdit, RegExp][] = [
    [{ drawing: outline(box.repeat(L.contours + 1)) }, /more than 400 contours/],
    [{ drawing: outline(`M0 0${'L1 1L2 3'.repeat(L.points / 2 + 1)}Z`) }, /more than 8000 points/],
    [{ drawing: outline(box, L.advance[1] + 1) }, /advance on "light" is 20001/],
    [{ drawing: outline(`${box}${' '.repeat(L.path)}`) }, /more than 120000 characters/],
    [{ drawing: strokes({}, undefined, L.strokes + 1) }, /more than 64 strokes/],
    [{ drawing: strokes({ ws: [9, 1] }) }, /pen of stroke 0 is 9/],
    [{ drawing: strokes({}, { ...frameOf(DEFAULT_PARAMS), xHeight: 0 }) }, /xHeight it was drawn with is 0/],
    [{ drawing: { kind: 'outline', masters: { light: { d: box, adv: 1 } } } }, /missing regular, bold/],
    [{ retouch: { sig: 'LLLL', moves: [[0, 0, 1e6, 0]] } }, /moved point is 1000000/],
    [{ lsb: -6000 }, /lsb is -6000/],
    [{ nudges: [{ stroke: 0, node: 0, dx: 0, dy: Infinity }] }, /moved node/],
    [{ paramDeltas: { weight: 300 } }, /takes weight to 458/],
  ]
  for (const [e, why] of cases) {
    const p = on(e), letter = letterProblem(p, 'n')
    expect(letter).toMatch(why)
    expect(projectProblem(p)).toMatch(why)
    expect(letterProblem(p, 'o')).toBeNull()
  }
})

test('sound letters pass', () => {
  for (const e of [{}, { drawing: outline(box) }, { drawing: outline('') }, { drawing: strokes({ ws: [1, 0.5], ends: ['serif', 'round'] }) }, { lsb: -20, nudges: [{ stroke: 0, node: 1, dx: 5, dy: 5 }], paramDeltas: { weight: 6 } }] as GlyphEdit[]) expect([letterProblem(on(e), 'n'), projectProblem(on(e))]).toEqual([null, null])
})

test('an i whose dot sits differently on each master passes with its dotless form', () => {
  const at = (x: number, y: number, h: number) => `M${x} ${y}V${y + h}H${x + 90}V${y}Z`, d = [at(50, 0, 500) + at(50, 640, 60), at(50, 0, 500) + at(50, 400, 90), at(50, 0, 520) + at(50, 530, 160)]
  const p: Project = { ...base, glyphEdits: { i: { drawing: { kind: 'outline', masters: Object.fromEntries(base.masters.map((m, k) => [m.id, { d: d[k], adv: 200 }])) } } } }
  expect([letterProblem(p, 'i'), projectProblem(p)]).toEqual([null, null])
})

test('the slider is always inside the limits', () => {
  expect(PARAM_LIMITS.get('weight')).toEqual([1, 400])
  expect(PARAM_LIMITS.get('xHeight')).toEqual([180, 840])
})
