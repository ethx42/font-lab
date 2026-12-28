/// <reference types="bun" />
import { afterAll, afterEach, expect, test } from 'bun:test'
import { newComposition } from '@lab/lettering'
import { api } from './api'
import { loadLettering, saveLettering, useLettering } from './lettering'
import { marked } from './mark'
import { begin, flat, noRefusal, seed, unsayable } from './state.fixture'
import { useStore } from './store'

const before = useStore.getState()
afterAll(() => useStore.setState(before, true))
afterEach(noRefusal)

test('seed puts the store in the state, and flat reads it as it is', () => {
  seed(useStore, { glyph: 'o' })
  seed(useStore, (s) => ({ glyph: `${s.glyph}n` }))
  expect(flat(useStore.getState()).glyph).toBe('on')
  expect(flat(useStore.getState())).toBe(useStore.getState())
})

test('seed refuses what the types cannot say, with the field and both values, and writes nothing', () => {
  const at = useStore.getState()
  const opened = { ...at.saved, rev: 5 }, other = { ...opened, meta: { ...opened.meta, designer: 'otra' } }
  expect(() => seed(useStore, { project: other, saved: opened, serverRev: 5, serverMark: null, dirty: false, gestureStart: null })).toThrow('seed: dirty is false, and the screen is not `saved`: rev 5 on screen, rev 5 saved')
  expect(() => seed(useStore, { project: opened, saved: opened, serverRev: 3, serverMark: null, dirty: false, gestureStart: null })).toThrow('seed: dirty is false, and the work was made on another than `saved`: serverRev 3 and serverMark null, saved.rev 5 and its mark null')
  expect(() => seed(useStore, { project: other, saved: opened, serverRev: 3, serverMark: null, dirty: true })).toThrow('seed: serverMark is null, and serverRev is 3 while saved.rev is 5 with the mark null')
  expect(useStore.getState()).toBe(at)
  expect(noRefusal).toThrow('seed refused')
})

test('a refusal that was caught is still told to the test that made it, once', () => {
  const at = useStore.getState()
  try { seed(useStore, { project: { ...at.saved, rev: 7 }, saved: at.saved, serverRev: 3, dirty: true, serverMark: null }) } catch {}
  expect(noRefusal).toThrow('seed: serverMark is null')
  expect(noRefusal).not.toThrow()
})

test('what the types can say: as opened, named by a mark with a later document, unsaid, a band, work with an older lab, and no document at all', () => {
  const opened = marked({ rev: 5, text: 'lab' }, 'a'.repeat(32)), edited = { rev: 5, text: 'mine' }, later = { rev: 6, text: 'theirs' }
  for (const said of [
    begin(opened),
    { project: opened, saved: opened, serverRev: 2, serverMark: 'b'.repeat(32) },
    { project: edited, saved: opened, serverRev: 5, serverMark: undefined, dirty: true },
    { project: edited, saved: later, serverRev: 5, serverMark: 'b'.repeat(32), conflict: { remote: later }, dirty: true },
    { project: edited, saved: opened, serverRev: 5, serverMark: 'a'.repeat(32), conflict: { remote: later }, dirty: true },
    { project: edited, saved: { rev: 5, text: 'lab' }, serverRev: 5, serverMark: null, dirty: true },
    { comp: null, saved: null, serverRev: 3, serverMark: null },
  ]) expect(unsayable(said)).toBe(null)
})

test('the same work under a later number from a lab that sends no marks, with work pending or not, and what is next to it and still refused', () => {
  const five = { rev: 5, text: 'lab' }, other = { rev: 5, text: 'mine' }
  // what `adoptSaved` leaves: only the number is new
  const later = { saved: five, serverRev: 6, serverMark: null }
  expect(unsayable({ comp: five, ...later })).toBe(null)
  expect(unsayable({ project: five, ...later })).toBe(null)
  expect(unsayable({ comp: five, ...later, serverRev: 4 })).toContain('dirty is false, and the work was made on another than `saved`')
  expect(unsayable({ comp: other, ...later })).toContain('dirty is false, and the screen is not `saved`')
  expect(unsayable({ comp: other, ...later, dirty: true })).toBe(null)
  expect(unsayable({ comp: other, ...later, dirty: true, conflict: { rev: 7 } })).toBe(null)
  expect(unsayable({ comp: other, ...later, dirty: true, serverRev: 4 })).toContain('serverMark is null')
  expect(unsayable({ comp: other, ...later, dirty: true, serverRev: 4, conflict: { rev: 7 } })).toContain('conflict is up')
  // a document never saved was not read from the lab: no number is later than its own
  expect(unsayable({ comp: other, ...later, saved: { rev: 0 }, dirty: true })).toContain('serverMark is null')
})

test('a band read again is the same band', () => {
  const later = { rev: 6, text: 'theirs' }, mine = { rev: 5, text: 'mine' }, on = { saved: later, serverRev: 5, dirty: true }
  const again = { ...later }, others = { ...later, text: 'others' }, further = { ...later, rev: 7 }
  // where the band is looked at: a piece with no mark, and a typeface
  for (const at of [{ ...on, comp: mine, serverMark: null }, { ...on, project: mine, serverMark: 'b'.repeat(32) }]) {
    expect(unsayable({ ...at, conflict: again })).toBe(null)
    expect(unsayable({ ...at, conflict: others })).toContain('conflict is up')
    expect(unsayable({ ...at, conflict: further })).toContain('conflict is up')
  }
})

test('a piece after a marked save, and what is next to it and still refused', () => {
  const six = { rev: 6, text: 'mine' }, more = { rev: 6, text: 'more' }, answered = { saved: six, serverRev: 6, serverMark: 'a'.repeat(32) }
  expect(unsayable({ comp: six, ...answered })).toBe(null)
  expect(unsayable({ comp: more, ...answered, dirty: true, conflict: { rev: 7 } })).toBe(null)
  // the same work saved again moves only the number and the mark
  for (const serverRev of [3, 7]) expect(unsayable({ comp: six, ...answered, serverRev })).toBe(null)
  expect(unsayable({ comp: more, ...answered })).toContain('the screen is not `saved`')
  expect(unsayable({ comp: null, saved: null, serverRev: 5, serverMark: 'a'.repeat(32), saving: true })).toBe(null)
  expect(unsayable({ comp: null, saved: six, serverRev: 6, serverMark: null, saving: true })).toContain('saving is true')
})

test('a typeface moves `saved` with its number and mark: with a mark its `saved` does not carry, it is refused', () => {
  const six = { rev: 6, text: 'mine' }, answered = { project: six, saved: six, serverMark: 'a'.repeat(32) }
  for (const serverRev of [6, 7]) expect(unsayable({ ...answered, serverRev })).toContain('the work was made on another than `saved`')
})

test('a save still out for a piece whose typeface was left can be spoken of', async () => {
  const piece = { ...newComposition('logo', 'nasqa', { seed: 7 }), rev: 3 }, real = { ...api.lettering }, store = useStore.getState(), lettering = useLettering.getState()
  let answer = () => {}, listed = () => {}
  api.lettering.put = (_, c) => new Promise((done) => { answer = () => done({ ...c, rev: 4 }) })
  api.lettering.list = () => new Promise((done) => { listed = () => done([]) })
  api.lettering.proposals = async () => []
  seed(useStore, { server: 'online', readOnly: false })
  seed(useLettering, { projectId: 'a', comp: piece, saved: piece, serverRev: 3, serverMark: null, dirty: false, saving: false, gestureStart: null, conflict: null })
  useLettering.getState().edit('Texto', (c) => ({ ...c, text: 'mía' }))
  const out = saveLettering(), left = loadLettering('b')
  try {
    const { comp, saved, saving } = useLettering.getState()
    expect([comp, saved, saving]).toEqual([null, null, true])
    expect(() => seed(useLettering, { conflict: null })).not.toThrow()
  } finally {
    answer()
    listed()
    await Promise.all([out, left])
    Object.assign(api.lettering, real)
    useLettering.setState(lettering, true)
    useStore.setState(store, true)
  }
})
