import { describe, expect, test } from 'bun:test'
import { newProject, type Drawing, type GlyphEdit, type Project } from '@lab/engine'
import { shapeKey } from './engine'
import { leftOut } from './leftout'
import { diffProjects, normalizeProposal, proposedProject } from './proposals'

const outline: Drawing = { kind: 'outline', masters: Object.fromEntries(newProject('p', 'P').masters.map((m) => [m.id, { d: 'M0 0L100 0L100 100Z', adv: 200, spacing: 1 }])) }
const base = (edit: GlyphEdit, more: Partial<Project> = {}): Project => ({ ...newProject('p', 'P'), glyphEdits: { n: edit }, ...more })
const after = (p: Project, patch: object) => proposedProject(p, normalizeProposal({ id: '1', patch } as never))!

describe('a proposal is previewed as the server will apply it', () => {
  test('about the knobs: the drawing stays', () => {
    expect(after(base({ drawing: outline, lsb: 4 }), { glyphEdits: { n: { rsb: 2 } } }).glyphEdits.n).toEqual({ rsb: 2, drawing: outline })
  })
  test('with an outline: margins and note stay, deltas and nudges go', () => {
    const p = base({ lsb: 4, note: 'mía', paramDeltas: { weight: 3 }, nudges: [{ stroke: 0, node: 0, dx: 1, dy: 1 }] })
    expect(after(p, { glyphEdits: { n: { drawing: outline } } }).glyphEdits.n).toEqual({ lsb: 4, note: 'mía', drawing: outline })
  })
  test('null takes away only what it names: the drawing, or what the knobs carry', () => {
    const p = base({ lsb: 4, drawing: outline })
    expect(after(p, { glyphEdits: { n: { drawing: null } } }).glyphEdits.n).toEqual({ lsb: 4 })
    expect(after(p, { glyphEdits: { n: null } }).glyphEdits.n).toEqual({ drawing: outline })
    // and the card does not say that the drawing goes
    expect(diffProjects(p, after(p, { glyphEdits: { n: null } }))).toEqual([{ kind: 'glyph', glyph: 'n', summary: 'lsb 4 → 0', drawn: false }])
  })
  test('letters kept add up on an empty canvas and mean nothing elsewhere', () => {
    expect(after(base({}, { blank: { kept: ['a'] } }), { blank: { kept: ['a', 'b'] } }).blank).toEqual({ kept: ['a', 'b'] })
    expect(after(base({}), { blank: { kept: ['b'] } }).blank).toBeUndefined()
  })
  test('the card knows which letters are drawn', () => {
    const p = base({ lsb: 4 }), drawn = (patch: object) => diffProjects(p, after(p, patch)).flatMap((c) => (c.kind === 'glyph' ? [c.drawn] : []))
    expect([drawn({ glyphEdits: { n: { drawing: outline } } }), drawn({ glyphEdits: { n: { lsb: 9 } } })]).toEqual([[true], [false]])
  })
})

test('the font key follows all that reaches the font, and only that', () => {
  const p = base({}), k = shapeKey(p)
  const same = [{ rev: 99 }, { updatedAt: 'x' }, { brief: { ...p.brief, purpose: 'x' } }], other = [{ extra: [{ name: 'n.ss01', category: 'lower' as const }] }, { blank: { kept: [] } }, { features: { ...p.features, extra: 'x' } }, { meta: { ...p.meta, family: 'Q' } }]
  expect([same.every((o) => shapeKey({ ...p, ...o } as Project) === k), other.some((o) => shapeKey({ ...p, ...o } as Project) === k)]).toEqual([true, false])
})

test('a missing letter whose other case is drawn is typed with it', () => {
  expect(leftOut(['a', 'B', 'b', '7', 'ı'])).toEqual({ twins: [['a', 'A']], none: ['B', 'b', '7', 'ı'] })
})
