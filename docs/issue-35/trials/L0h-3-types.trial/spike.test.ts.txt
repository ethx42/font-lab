import { expect, test } from 'bun:test'
import { ApiError } from './api'
import { documentIn, isGiven } from './given'
import { marked } from './mark'
import { decide, type Here, type Landing, type MadeOn } from './place'
type D = { rev?: number; t: string }
const doc = (t: string, rev: number, mark = `m-${t}`) => documentIn<D>(new ApiError(409, { project: marked({ t, rev }, mark) }, ''))
const a = doc('a', 5), b = doc('b', 6)
test('forgeries at run time', () => {
  const f = [{ ...a }, Object.assign({}, a, { doc: { t: 'x' } }), structuredClone(a), JSON.parse(JSON.stringify(a)), Object.assign(Object.create(Object.getPrototypeOf(a)), a)]
  console.log('real', isGiven(a), 'forged', f.map(isGiven))
  for (const x of f) expect(() => decide({} as never, x as never, true, { as: 'took' })).toThrow('not a document')
})
test('table', () => {
  const work = { t: 'w' }, base: Here<D> = { id: 'x', work, dirty: false, drag: false, place: { madeOn: { is: 'given', by: a }, newer: null }, out: null }
  const from: MadeOn<D> = base.place.madeOn, out = { id: 'x', sent: work, from, step: 'sent' as const }
  const states: Record<string, Partial<Here<D>>> = { clean: {}, dirty: { dirty: true }, drag: { drag: true }, 'save out': { dirty: true, out }, 'deciding (409)': { dirty: true, out: { ...out, step: 'deciding' } }, 'save of y out': { out: { ...out, id: 'y' } } }
  const hows: Record<string, Landing<D>> = { 'opened x': { as: 'opened', id: 'x' }, 'opened z': { as: 'opened', id: 'z' }, 'opened z, leaving': { as: 'opened', id: 'z', leaving: work }, took: { as: 'took' }, 'took, instead': { as: 'took', instead: work }, back: { as: 'back' }, same: { as: 'same' }, base: { as: 'base' }, mine: { as: 'mine' }, offered: { as: 'offered', choice: { reason: '409' } } }
  console.log(['', ...Object.keys(states)].join(' | '))
  for (const [n, how] of Object.entries(hows)) console.log([n, ...Object.values(states).map((s) => { const r = decide({ ...base, ...s }, n === 'back' ? a : b, true, how); return r.say === 'landed' ? `landed${r.dirty ? ', unsaved' : ''}` : r.say })].join(' | '))
})

test('the band', () => {
  const work = { t: 'w' }, madeOn: MadeOn<D> = { is: 'given', by: a }, c = doc('b', 7), back = doc('a', 9), choice = { reason: '409' as const }
  const banded: Here<D> = { id: 'x', work, dirty: true, drag: false, place: { madeOn, newer: { remote: b, choice } }, out: null }
  const newer = (by: typeof a, how: Landing<D>) => { const r = decide(banded, by, true, how); return r.say === 'landed' ? r.place.newer?.remote.rev ?? 'no band' : r.say }
  expect([newer(c, { as: 'offered', choice }), newer(back, { as: 'base' }), newer(b, { as: 'mine' })]).toEqual([7, 'no band', 'no band'])
  expect(newer(b, { as: 'took', instead: work })).toBe('no band')
  const out = { id: 'x', sent: work, from: madeOn, step: 'sent' as const }, went = (h: Partial<Here<D>>) => { const r = decide({ ...banded, place: { madeOn, newer: null }, out, ...h }, c, false, { as: 'wentIn', out }); return r.say === 'landed' ? [r.dirty, r.place.madeOn.is === 'given' && r.place.madeOn.by.rev, r.out] : r.say }
  expect([went({}), went({ work: { t: 'later' } }), went({ id: 'y' })]).toEqual([[false, 7, null], [true, 7, null], [true, 5, null]])
})

test('the public setState at run time', () => {
  type P = Record<string, unknown>
  let s: P = { place: 1, out: null, dirty: true, project: 'a' }
  const shut = (p: P | ((s: P) => P)) => { const next = typeof p === 'function' ? p(s) : p; if ('place' in next || 'out' in next || next.dirty === false) throw new Error('only a landing writes this'); s = { ...s, ...next } }
  const old: any = { ...s }
  for (const p of [old, { ...old }, (x: P) => ({ ...x }), { dirty: false }, JSON.parse('{"place":{}}')]) expect(() => shut(p)).toThrow('only a landing')
  shut({ project: 'b', dirty: true })
  expect(s.project).toBe('b')
})
