/// <reference types="bun" />
import { expect, test } from 'bun:test'
import { DEFAULT_PARAMS, buildWithParams, masterParams, newProject, type Project } from '@lab/engine'
import { applyParam, masterValue, useStore } from './store'
import { GROUPS, breed, changes, lerpProject, mutate } from './variations'

const NEW = ['serifBracket', 'serifTip', 'ball'] as const
/** A family saved before the book serifs existed, turned into a roman today. */
const old = (): Project => {
  const p = newProject('viejo', 'Viejo')
  return { ...p, masters: p.masters.map((m) => ({ ...m, params: Object.fromEntries([...Object.entries(m.params).filter(([k]) => !(NEW as readonly string[]).includes(k)), ['serif', 'bracket']]) as unknown as typeof m.params })) }
}
const sound = (p: Project) => p.masters.every((m) => Object.values(m.params).every((v) => typeof v !== 'number' || Number.isFinite(v)) && buildWithParams(p, masterParams(m), new Set(['n', 'a'])).every((g) => g.contours.flat().every((s) => Number.isFinite(s.p0.x + s.p0.y))))

test('a knob an old family never saved starts from its default, on one master and on all', () => {
  const p = old(), bold = p.masters[2].id
  for (const k of NEW) expect([masterValue(p, 'all', k), masterValue(p, bold, k)]).toEqual([DEFAULT_PARAMS[k], DEFAULT_PARAMS[k]])
  const one = applyParam(p, bold, 'serifTip', 0.9), all = applyParam(p, 'all', 'serifBracket', 0.8)
  expect(one.masters.map((m) => m.params.serifTip)).toEqual([undefined, undefined, 0.9] as never)
  expect(all.masters.map((m) => m.params.serifBracket)).toEqual([0.8, 0.8, 0.8])
  expect([sound(one), sound(all)]).toEqual([true, true])
})

test('resetting such a knob goes back to its default', () => {
  const p = old(), s = useStore.getState()
  s.replaceProject(p, 'abrir', { asBaseline: true, history: false })
  for (const target of ['all', p.masters[2].id]) {
    useStore.setState({ target })
    s.setParam('ball', 0.9)
    s.resetParam('ball')
    expect(masterValue(useStore.getState().project, target, 'ball')).toBe(DEFAULT_PARAMS.ball)
  }
})

test('variations of an old family turned roman have every knob', () => {
  const p = old(), groups = new Set(GROUPS), [a, b] = [1, 2].map((seed) => mutate(p, seed, 0.6, groups))
  expect(changes(p, a).length).toBeGreaterThan(3)
  for (const q of [a, b, lerpProject(p, a, 0.5), lerpProject(p, p, 0.5), ...breed(p, a, 3, 0.4, groups)]) expect(sound(q)).toBe(true)
})
