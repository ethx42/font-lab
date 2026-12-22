import { describe, expect, test } from 'bun:test'
import { DEFAULT_PARAMS, completeFrom, newProject, outlineOf, type Project } from '@lab/engine'
import { completed, lackingFirst } from './complete'
import { fontAt } from './engine'

const wide = (() => { const p = newProject('o'); return { ...p, masters: p.masters.map((m) => ({ ...m, params: { ...m.params, weight: m.params.weight + 12, xHeight: 545 } })) } })()
const canvas: Project = {
  ...newProject('lienzo'), blank: { kept: [] }, masters: wide.masters.map((m) => ({ ...m, params: { ...DEFAULT_PARAMS } })),
  glyphEdits: Object.fromEntries(['n', 'o'].map((n) => [n, { drawing: outlineOf(wide, n), note: 'mía' }])),
}
const c = completeFrom(canvas, { rounds: 4 }), d = (p: Project, n: string) => fontAt('t', p, p.masters[1].location).glyph(n)?.d

describe('completing the alphabet', () => {
  test('says what to draw first', () => expect(lackingFirst(canvas)).toEqual(['H', 'O']))
  test('the drawn letters stay as they look, and the rest join the font', () => {
    const q = completed(canvas, c)
    expect(['n', 'o'].map((n) => d(q, n))).toEqual(['n', 'o'].map((n) => d(canvas, n)))
    expect([q.glyphEdits.n.note, !!d(canvas, 'h'), !!d(q, 'h'), !!d(q, 'A')]).toEqual(['mía', false, true, true])
  })
  test('only the ticked letters land, and letters made of parts leave the knobs alone', () => {
    const part = c.letters.find((l) => l.how === 'partes')!.name, q = completed(canvas, c, [part])
    expect([!!d(q, part), !!d(q, 'A'), JSON.stringify(q.masters) === JSON.stringify(canvas.masters)]).toEqual([true, false, true])
  })
})
