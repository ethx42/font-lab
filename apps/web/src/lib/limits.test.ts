/// <reference types="bun" />
import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { DRAWING_LIMITS as L, PARAM_LIMITS, PARAM_SPECS, letterProblem, newProject, projectProblem, type Project } from '@lab/engine'
import { STARTS } from '@lab/lettering'
import { begin, flat, noRefusal, seed } from './state.fixture'
import { useStore } from './store'
import { addPaths, change, pastePaths, setGrade, setMargin, useDraw } from './drawing'
import { move, rectangle } from './draw'
import { glyphSet } from './engine'
import { glyphProblem } from '../components/AddGlyph'
import { extent } from '../components/Inspector'

const S = useStore, st = () => flat(S.getState())
const start = (project: Project) => {
  seed(S, { ...begin(project), past: [], future: [], dirty: false, gestureStart: null, glyph: 'n', mode: 'glyph', location: { ...project.masters[0].location }, target: project.masters[0].id, toasts: [], server: 'offline' })
  useDraw.setState({ tool: 'mover', draft: null, fresh: null, note: null, sel: new Set(), loose: new Set() })
}
beforeEach(() => start(newProject('x', 'X')))
const ok = () => projectProblem(st().project)
const said = () => [...st().toasts.map((t) => t.text), useDraw.getState().note ?? ''].join(' ')
const paste = (text: string) => pastePaths({ getData: (t: string) => (t === 'text/plain' ? text : '') } as DataTransfer)
const squares = (n: number) => `<svg><path d="${Array.from({ length: n }, (_, i) => `M${(i % 30) * 10} ${Math.floor(i / 30) * 10}h5v5h-5z`).join('')}"/></svg>`

describe('what the server would refuse never enters the project', () => {
  test('the advance stops at 0, by hand and by number', () => {
    setGrade('contorno')
    setMargin('right', -3000, true)
    st().endGesture('avance')
    const d = st().project.glyphEdits.n!.drawing!
    expect([ok(), d.kind === 'outline' && d.masters[st().target].adv]).toEqual([null, 0])
    expect(said()).toContain('0')
    setMargin('left', -99_999)
    expect(ok()).toBeNull()
  })
  test('margins of strokes and knob letters stay within reach', () => {
    setMargin('left', 9000)
    expect(ok()).toBeNull()
    setGrade('trazo')
    setMargin('left', 9000)
    setMargin('advance', -40_000)
    expect(ok()).toBeNull()
  })
  test('one stroke too many is refused, and said', () => {
    setGrade('trazo')
    const n = L.strokes - 2, line = (x: number) => ({ closed: false, segs: [{ kind: 'L' as const, p0: { x, y: 0 }, p1: { x, y: 100 } }] })
    addPaths('dibujar un trazo', 'trazo', Array.from({ length: n }, (_, i) => line(i * 5)))
    const before = st().project
    addPaths('dibujar un trazo', 'trazo', [line(900)])
    expect([st().project === before, ok()]).toEqual([true, null])
    expect(said()).toContain('64')
  })
  test('a drawing too big to paste is refused with its reason, and leaves the letter alone', () => {
    const before = st().project
    paste(squares(450))
    expect([st().project === before, st().toasts.length, useDraw.getState().note]).toEqual([true, 1, null])
    expect(said()).toMatch(/No se pegó: «n».*45\d contornos.*400/)
    seed(S, { toasts: [] })
    paste(`<svg><path d="M0 0${Array.from({ length: 9000 }, (_, i) => `L${i % 700}.${1000 + (i % 8999)} ${(i * 7) % 700}.${1000 + (i % 8999)}`).join('')}Z"/></svg>`)
    expect([st().project === before, st().toasts.length]).toEqual([true, 1])
  })
  test('points stop at the edge of the paper', () => {
    setGrade('contorno')
    change('mover puntos', (ps) => move(ps, new Set(['0:1']), { x: 90_000, y: -90_000 }))
    expect([ok(), letterProblem(st().project, 'n')]).toEqual([null, null])
    expect(st().past.length).toBe(2)
  })
  test('a gesture that ends where the server would not follow goes back, and says so', () => {
    st().edit('n: prueba', (p) => ({ ...p, glyphEdits: { n: { lsb: 9000 } } }), { transient: true })
    st().endGesture('n: prueba')
    expect([st().project.glyphEdits.n ?? null, st().past.length, ok()]).toEqual([null, 0, null])
    expect(said()).toMatch(/«n».*5000/)
  })
  test('knobs and kerning typed past their range', () => {
    st().setParam('weight', 90_000)
    st().setKern('n o', 90_000)
    st().setParam('weight', Number.NaN)
    expect(ok()).toBeNull()
    expect(st().toasts.length).toBeGreaterThan(0)
  })
  test('a letter that came in wrong can still be mended', () => {
    const p = st().project
    start({ ...p, glyphEdits: { n: { lsb: 9000 } } })
    st().setGlyphEdit('n', (e) => ({ ...e, lsb: 8000 }), 'n')
    st().setGlyphEdit('o', () => ({ lsb: 5 }), 'o')
    expect([st().project.glyphEdits.n?.lsb, st().project.glyphEdits.o?.lsb]).toEqual([8000, 5])
  })
  test('a drag asks nothing on every frame', () => {
    setGrade('contorno')
    const t = performance.now()
    for (let i = 0; i < 60; i++) change('mover puntos', (ps) => move(ps, new Set(['0:1']), { x: i, y: 0 }), { transient: true })
    expect((performance.now() - t) / 60).toBeLessThan(8)
  })
})

test('an own glyph cannot take a character that another letter holds as its second one', () => {
  const p = STARTS.map((s) => s.make('x', 'X')).concat({ ...newProject('x', 'X'), library: 'organic' }).find((q) => [...glyphSet(q).defs.values()].some((d) => d.alts?.length))!
  const { alts, name } = [...glyphSet(p).defs.values()].find((d) => d.alts?.length)!
  expect(glyphProblem(p, 'otra', String.fromCodePoint(alts![0]))).toContain(`«${name}»`)
})
test('a skin this lab does not have, or with a knob past its end', () => {
  const wear = (id: string, knobs = {}) => st().edit('Piel', (p) => ({ ...p, skin: { id, seed: 1, knobs } }))
  expect([wear('nadie'), wear('eco', { anillos: 900 }), wear('eco', { anillos: 3 })]).toEqual([false, false, true])
  expect(said()).toContain('Esa piel no está')
  expect(ok()).toBeNull()
})
test('a family name the server would not take', () => {
  expect(st().edit('Familia', (p) => ({ ...p, meta: { ...p.meta, family: "L'Alba" } }))).toBe(false)
  expect(st().edit('Familia', (p) => ({ ...p, meta: { ...p.meta, family: 'Ñandú 2' } }))).toBe(true)
})
test('every slider ends inside what can be stored', () => {
  for (const s of PARAM_SPECS.filter((x) => !x.options)) { const { lo, hi } = extent(s), r = PARAM_LIMITS.get(s.key)!; expect([s.key, lo >= r[0], hi <= r[1]]).toEqual([s.key, true, true]) }
})

afterEach(noRefusal)
