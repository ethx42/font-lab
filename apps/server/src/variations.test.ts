import { expect, test } from 'bun:test'
import { newProject, type Project } from '@lab/engine'
import { variations } from './tools'

test('seeded variations of a family saved before the book serifs and turned roman have every knob', () => {
  const p = newProject('viejo', 'Viejo')
  const old: Project = { ...p, masters: p.masters.map((m) => { const { serifBracket: _b, serifTip: _t, ball: _g, ...params } = m.params; return { ...m, params: { ...params, serif: 'bracket' } as typeof m.params } }) }
  const { sets } = variations(old, { n: 8, seed: 5, spread: 0.4, master: 'regular' })
  for (const s of sets) for (const k of ['serifBracket', 'serifTip', 'ball'] as const) if (s.params.serif === 'bracket') expect(Number.isFinite(s.params[k])).toBe(true)
  expect(sets.some((s) => s.params.serif === 'bracket')).toBe(true)
})
