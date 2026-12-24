import { expect, test } from 'bun:test'
import { applyCompletion, bounds, buildWithParams, completeFrom, defaultMaster, glyphDefs, isLibrary, italicOf, masterParams, outlineOf, owedChars, paramApplies, paramsAt, signature, type Params } from '@lab/engine'
import { STARTS } from './starts'

test('every starting point is a family a release would take: known library, no owed character, a master at the default', () => {
  expect(new Set(STARTS.map((s) => s.id)).size).toBe(STARTS.length)
  for (const s of STARTS) {
    const p = s.make('x', 'X')
    expect([s.id, p.id, p.meta.family, isLibrary(p.library ?? 'sans'), owedChars(p)]).toEqual([s.id, 'x', 'X', true, []])
    expect(p.masters).toContain(defaultMaster(p))
    // two equal masters would be an axis that moves nothing
    expect([s.id, new Set(p.masters.map((m) => JSON.stringify(masterParams(m)))).size]).toEqual([s.id, p.masters.length])
  }
})

test('no two starting points draw the same letters, and none sets a knob its library ignores', () => {
  const neutral = masterParams(defaultMaster(STARTS[0].make('x', 'X')))
  const drawn = STARTS.map((s) => {
    const p = s.make('x', 'X'), params = masterParams(defaultMaster(p)), names = new Set(glyphDefs(p.charset, p.library).filter((d) => d.unicode === 110 || d.unicode === 65).map((d) => d.name))
    if ((p.library ?? 'sans') === 'sans') for (const k of Object.keys(params) as (keyof Params)[]) if (params[k] !== neutral[k]) expect([s.id, k, paramApplies('sans', params, k)]).toEqual([s.id, k, true])
    return JSON.stringify(buildWithParams(p, params, names).map((g) => g.contours))
  })
  expect(new Set(drawn).size).toBe(STARTS.length)
})

test('the H of the book romans stays as wide as a book asks, at every weight and in the italic; the counter of the upright stays open', () => {
  for (const id of ['romana', 'didona']) {
    const p = STARTS.find((s) => s.id === id)!.make('x', 'X')
    for (const [q, kind] of [[p, 'roman'], [italicOf(p), 'italic']] as const) {
      const drawn = [300, 400, 700].map((wght) => {
        const params = paramsAt(q, { wght }), by = new Map(buildWithParams(q, params, new Set(['H', 'O'])).map((g) => [g.name, g])), H = by.get('H')!, O = by.get('O')!
        const ink = (g: typeof H) => g.advance - g.lsb - g.rsb
        for (const [what, ratio] of [['ink', ink(H) / ink(O)], ['advance', H.advance / O.advance]] as const) {
          const said = `${id} ${kind} ${wght} ${what} H/O ${ratio.toFixed(3)}`
          expect(ratio, said).toBeGreaterThan(0.92)
          expect(ratio, said).toBeLessThan(1.08)
        }
        // the bar, then the two stems with their serifs: the counter is what the serifs leave free
        const [, left, right] = H.contours.map((ct) => bounds([ct])!)
        if (kind === 'roman') expect(right.xMin - left.xMax, `${id} ${wght} counter`).toBeGreaterThan(params.capHeight * 0.35)
        return H
      })
      expect(drawn.map((g) => g.advance)).toEqual(drawn.map((g) => g.advance).sort((a, b) => a - b))
      expect(new Set(drawn.map((g) => signature(g.contours))).size).toBe(1)
    }
  }
})

test('the narrower H of the start still follows drawn capitals when the alphabet is completed, once', () => {
  const p = STARTS.find((s) => s.id === 'romana')!.make('x', 'X'), heavy = { ...p, masters: p.masters.map((m) => ({ ...m, params: { ...m.params, weight: m.params.weight * 1.7, width: m.params.width * 0.7 } })) }
  const drawn = (n: string) => [n, { drawing: outlineOf(n < 'a' ? heavy : p, n) }]
  const q = { ...p, glyphEdits: { ...p.glyphEdits, ...Object.fromEntries(['n', 'o', 'a', 'O', 'E', 'D'].map(drawn)) } }
  const c = completeFrom(q), done = applyCompletion(q, c), H = done.glyphEdits.H.paramDeltas!, N = done.glyphEdits.N.paramDeltas!
  expect(N.weight).toBeGreaterThan(20)
  expect(H).toEqual({ ...N, width: -0.05 })
  expect(applyCompletion(done, completeFrom(done)).glyphEdits.H.paramDeltas).toEqual(H)
  // its width put back to zero before accepting stays there
  const reset = { ...q, glyphEdits: { ...q.glyphEdits, H: {} } }, { width: _, ...rest } = H
  expect(applyCompletion(reset, c).glyphEdits.H.paramDeltas).toEqual(rest)
})
