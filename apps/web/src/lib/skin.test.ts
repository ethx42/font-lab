/// <reference types="bun" />
import { afterEach, describe, expect, test } from 'bun:test'
import { fracturaProject, italicOf, newProject, outlineOf, paramsAt, retouchBase, buildMaster, defaultMaster, hiddenRetouches, kernFor, skinList, type GlyphEdit, type Project } from '@lab/engine'
import { STARTS } from '@lab/lettering'
import { bareOf, dresser, fontAt, only, warmKey, makeFont } from './engine'
import { diffProjects, normalizeProposal, proposedProject } from './proposals'
import { canReroll, costs, filesOf, putOn, reroll, sampleOf, takeOff, turnKnob } from './skin'
import { useStore } from './store'

const base = newProject('x', 'X'), loc = defaultMaster(base).location
const wear = (p: Project, id: string, seed = 1, knobs = {}): Project => ({ ...p, skin: { id, seed, knobs } })
const put = (p: Project, name: string, e: GlyphEdit): Project => ({ ...p, glyphEdits: { ...p.glyphEdits, [name]: e } })
const touched = (p: Project, name: string) => put(p, name, { retouch: { sig: retouchBase(buildMaster(p, defaultMaster(p), new Set([name]))[0].contours).sig, moves: [[0, 0, 12, 5]] } })
const worn = dresser.ask
afterEach(() => { dresser.ask = worn })

describe('letters dressed elsewhere', () => {
  test('what a worker dresses from the little it gets lands where the view looks for it', () => {
    const p = put(touched(base, 'a'), 'o', { drawing: outlineOf(base, 'o') }), q = wear(p, 'facetas', 91)
    for (const n of ['H', 'a', 'aacute', 'o', 'odieresis', 'dotlessi', 'i']) {
      expect(fontAt('v', q, loc).dressed(n)).toBeNull()
      makeFont('w', only(q, [n]), paramsAt(q, loc)).glyph(n)
      expect(fontAt('v', q, loc).dressed(n)?.name).toBe(n)
    }
  })
  test('a job for a letter that changed is another job', () => {
    const key = (p: Project) => warmKey(makeFont('w', only(p, ['a']), paramsAt(p, loc)), '/a ')
    const p = wear(base, 'eco')
    expect(key(wear(touched(base, 'a'), 'eco'))).not.toBe(key(p))
    expect(key(wear(base, 'eco', 1, { aire: 20 }))).not.toBe(key(p))
    expect(key(base)).not.toBe(key(p))
  })
  test('the bare letter stands in, and does not stay once the dressed one is here', () => {
    const p = wear(base, 'facetas', 92), asked: string[] = []
    dresser.ask = (_, n) => (asked.push(n), { done: false })
    const f = fontAt('v', p, loc)
    expect([f.glyph('n')!.d, f.ready('n')]).toEqual([fontAt('b', base, loc).glyph('n')!.d, false])
    expect(f.glyph('space')!.advance).toBe(fontAt('b', base, loc).glyph('space')!.advance)
    expect(new Set(asked)).toEqual(new Set(['n']))
    dresser.ask = undefined
    makeFont('w', only(p, ['n']), paramsAt(p, loc)).glyph('n')
    dresser.ask = () => { throw new Error('nothing left to ask') }
    expect(f.ready('n')).toBe(true)
    expect(f.glyph('n')!.d).not.toBe(fontAt('b', base, loc).glyph('n')!.d)
  })
  test('without a skin nobody is asked and nothing is copied', () => {
    dresser.ask = () => { throw new Error('asked') }
    expect(bareOf(base)).toBe(base)
    expect(fontAt('v', base, loc).ready('n') && !!fontAt('v', base, loc).glyph('n')).toBe(true)
  })
  test('text kerns as the compiled font does', () => {
    const m = defaultMaster(base), table = (p: Project) => new Map(kernFor(p, buildMaster(p, m), m.params).map((k) => [`${k.left} ${k.right}`, k.value]))
    const plain = table(base), b = fontAt('b', base, loc)
    expect(plain.size > 0 && b.kern('A', 'V') < 0).toBe(true)
    for (const id of ['hueso', 'espinas', 'eco']) {
      const p = wear(base, id, 3)
      expect(table(p)).toEqual(plain)
      expect(fontAt('v', p, loc).kern('A', 'V')).toBe(b.kern('A', 'V'))
    }
  })
})

describe('putting it on, tuning it and taking it off', () => {
  const S = useStore, p = touched(base, 'a')
  const reset = () => S.setState({ project: p, past: [], future: [], gestureStart: null })
  test('each is one undo, and the drawing is the same object throughout', () => {
    reset()
    const steps = [() => putOn('espinas'), () => { turnKnob('largo', skinList().find((s) => s.id === 'espinas')!.knobs.largo, 1.4, true); turnKnob('largo', skinList().find((s) => s.id === 'espinas')!.knobs.largo, 9, true); S.getState().endGesture('Piel: Largo') }, reroll, takeOff]
    const seen = steps.map((f) => (f(), S.getState().project))
    expect(seen.map((q) => q.skin)).toEqual([{ id: 'espinas', seed: 1, knobs: {} }, { id: 'espinas', seed: 1, knobs: { largo: 2 } }, { id: 'espinas', seed: 2, knobs: { largo: 2 } }, undefined])
    expect(seen.every((q) => q.glyphEdits === p.glyphEdits && q.masters === p.masters)).toBe(true)
    expect(S.getState().past.length).toBe(4)
    for (const _ of steps) S.getState().undo()
    expect(S.getState().project).toBe(p)
  })
  test('the price is said before, with the letters it reaches', () => {
    expect(costs(p, 'hueso').join(' ')).toMatch(/Sin fuente variable.*Regular.*Ahora mismo: a\./)
    expect(costs(p, 'espinas').join(' ')).not.toContain('variable')
    expect(costs(p, 'facetas')).toEqual([])
    expect(costs(base, 'hueso')[0]).toBe('Con estas letras, en Bold casi cierra los blancos de a, e y g.')
    const roman = STARTS.find((s) => s.id === 'romana')!.make('r', 'R')
    expect([costs(roman, 'hueso')[0], costs(roman, 'cortes')[0], costs(italicOf(roman), 'cortes')[0]]).toEqual([expect.stringContaining('iguala gruesos y finos, y en Bold'), expect.stringContaining('Sin fuente variable'), expect.stringContaining('astillas')])
    expect(hiddenRetouches(put(base, 'o', { drawing: outlineOf(base, 'o') }), 'hueso')).toEqual([])
    // a letter drawn as outlines has no skeleton to grow from: its retouches show
    const gothic = touched(fracturaProject('g', 'G'), 'n')
    expect([hiddenRetouches(p, 'hueso'), hiddenRetouches(gothic, 'hueso'), costs(gothic, 'espinas')]).toEqual([['a'], [], []])
    expect([filesOf(p), filesOf(wear(p, 'espinas')), !!filesOf(wear(p, 'eco'))]).toEqual([null, null, true])
    const italic = { half: 'italic' as const, id: 'x' }
    expect(filesOf(p, { pair: italic })).toBeNull()
    expect(filesOf(p, { pair: italic, fixed: true })).toMatch(/^Su cursiva lleva una piel.*ninguna fuente variable\./)
    expect(filesOf(wear(p, 'eco'), { pair: italic })).toContain('Tampoco de su cursiva')
  })
  test('another version, only where there is one', () => {
    expect(['hueso', 'espinas', 'facetas', 'cortes', 'eco'].map((id) => canReroll({ id, seed: 1, knobs: {} }))).toEqual([true, true, false, false, false])
    expect(canReroll({ id: 'cortes', seed: 1, knobs: { azar: 0.4 } })).toBe(true)
  })
  test('the samples start with what the designer drew', () => expect(sampleOf(p)).toEqual(['a', 'n', 'o']))
  test('an empty canvas that keeps another letter is tried on that one; a hidden retouch is said even when no sample has a skeleton', () => {
    expect(sampleOf({ ...base, blank: { kept: ['e'] } })[0]).toBe('e')
    const outlined = ['n', 'a', 'o'].reduce((q, n) => put(q, n, { drawing: outlineOf(base, n) }), touched(base, 'e'))
    expect(costs(outlined, 'espinas').join(' ')).toContain('Ahora mismo: e.')
  })
})

test('a proposal shows the skin it brings, and applies only that', () => {
  const p = touched(base, 'a'), after = (from: Project, skin: object | null) => proposedProject(from, normalizeProposal({ id: '1', patch: { skin } } as never))!
  const q = after(p, { id: 'hueso', seed: 1, knobs: {} })
  expect(diffProjects(p, q)).toEqual([{ kind: 'skin', label: 'Piel', from: 'sin piel', to: 'Hueso' }])
  expect(q.glyphEdits.a.retouch).toEqual(p.glyphEdits.a.retouch)
  expect(diffProjects(q, after(q, { id: 'hueso', seed: 2, knobs: { cuernos: 0.9 } })).map((c) => c.kind === 'skin' && c.label)).toEqual(['Hueso: Cuernos', 'Hueso: versión'])
  expect(diffProjects(q, after(q, null))).toEqual([{ kind: 'skin', label: 'Piel', from: 'Hueso', to: 'sin piel' }])
})
