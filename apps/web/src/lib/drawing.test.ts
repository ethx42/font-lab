/// <reference types="bun" />
import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { newProject } from '@lab/engine'
import { begin, flat, noRefusal, seed } from './state.fixture'
import { useStore } from './store'
import { change, current, endDraft, setGrade, takeUp, useDraw } from './drawing'
import { move } from './draw'
import { settle } from './persistence'

const S = useStore, st = () => flat(S.getState())
beforeEach(() => {
  const project = newProject('x', 'X')
  seed(S, { ...begin(project), past: [], future: [], dirty: false, gestureStart: null, glyph: 'n', mode: 'glyph', location: { ...project.masters[0].location }, target: project.masters[0].id, toasts: [], server: 'offline', snapshots: [] })
  useDraw.setState({ tool: 'mover', draft: null, fresh: null, sel: new Set(), loose: new Set() })
})
const drag = (x: number) => change('mover puntos', (ps) => move(ps, new Set(['0:1']), { x, y: 0 }), { transient: true })
const strokes = (name: string) => { const d = st().project.glyphEdits[name]?.drawing; return d?.kind === 'strokes' ? d.strokes.length : 0 }

describe('a gesture cut short keeps what it did', () => {
  for (const [what, leave] of [
    ['another letter', () => seed(S, { glyph: 'o' })],
    ['another mode', () => st().setMode('glyphs')],
    ['a proposal in preview', () => seed(S, { previewProposal: 'p' })],
  ] as const) test(what, () => {
    drag(20)
    leave()
    expect([st().gestureStart, st().dirty, st().past.length, !!st().project.glyphEdits.n?.retouch]).toEqual([null, true, 1, true])
  })
  test('leaving the project: it is closed before what is not saved is looked at', async () => {
    drag(20)
    await settle()
    expect([st().gestureStart, st().past.length]).toEqual([null, 1])
  })
})

describe('a stroke gone on from', () => {
  const goOn = () => {
    setGrade('trazo')
    const n = strokes('n')
    takeUp(1, current()[1].segs.length)
    const { draft } = useDraw.getState()
    useDraw.setState({ draft: { ...draft!, nodes: [...draft!.nodes, { p: { x: 700, y: 100 } }] } })
    return n
  }
  test('ending it replaces the stroke', () => {
    const n = goOn()
    endDraft()
    expect(strokes('n')).toBe(n)
  })
  test('so does leaving for another letter', () => {
    const n = goOn(), o = st().project.glyphEdits.o
    seed(S, { glyph: 'o' })
    const d = st().project.glyphEdits.n!.drawing!
    expect([strokes('n'), st().project.glyphEdits.o, d.kind === 'strokes' && d.strokes[1].d.includes('700 100')]).toEqual([n, o, true])
  })
  test('and leaving the mode or the project', async () => {
    const n = goOn()
    st().setMode('glyphs')
    expect([useDraw.getState().draft, strokes('n')]).toEqual([null, n])
  })
})

afterEach(noRefusal)
