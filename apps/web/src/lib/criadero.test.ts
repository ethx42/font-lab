/// <reference types="bun" />
import { afterEach, describe, expect, mock, test } from 'bun:test'
import { liquidStyle, parseComposition, type Composition } from '@lab/lettering'
import { api } from './api'
import { advanceLitter, litterOf, openCriadero, pick, saveCriadero, syncCriadero, useCriadero, type Kind } from './criadero'
import { letteringKind } from './criadero-lettering'
import { useLettering } from './lettering'

const liquid = (patch: Record<string, unknown> = {}) =>
  parseComposition({ schemaVersion: 1, name: 'gota', text: 'nasqa', seed: 7, source: { kind: 'liquid' }, canvas: { width: 600, height: 300 }, ...patch })
const kindOf = (c: Composition) => {
  const k = letteringKind(c)
  if (typeof k === 'string') throw new Error(k)
  return k as Kind<unknown>
}
const tileKey = (k: Kind<unknown>) => `${k.skin}:${k.breed.key(k.root)}`

/** A kind that costs nothing: numbers for genomes. */
const numbers = (piece: string, over: Partial<Kind<number>> = {}, breed: Partial<Kind<number>['breed']> = {}): Kind<number> => ({
  host: 'lettering', piece, root: 0,
  breed: { mutate: (g, _l, _k, seed) => g * 31 + (seed % 97) + 1, cross: (a) => a, key: String, ...breed },
  draw: () => ({ error: 'sin dibujo' }), skin: piece, background: '#fff', rootLabel: 'Actual', levels: { menos: '', media: '', mas: '' },
  propose: async () => ({ id: 'p' }),
  ...over,
})

describe('Criadero session', () => {
  const realPropose = api.lettering.propose, realProposals = api.lettering.proposals
  afterEach(() => {
    api.lettering.propose = realPropose
    api.lettering.proposals = realProposals
    useCriadero.setState({ open: null, kind: null, root: '', gens: [], at: 0, saving: false, saved: null })
  })

  test('«Pasar a la nueva» draws new tiles: a first-edition piece and the same piece in the new edition share genomes, not tiles', () => {
    // a first-edition piece whose knobs were touched: it has a liquid section, without an edition
    const c = liquid(), old = { ...c, liquid: { ...liquidStyle(c.liquid), rhythm: 0.5 } }, moved = { ...old, liquid: { ...old.liquid, edition: 2 as const } }
    const [a, b] = [kindOf(old), kindOf(moved)]
    expect(a.breed.key(a.root)).toBe(b.breed.key(b.root))
    expect(tileKey(a)).not.toBe(tileKey(b))
  })

  test('the tile key changes with every render input the genome does not carry, and only with those', () => {
    const c = liquid({ liquid: { edition: 2 }, letters: [null, { variant: 1, grow: 0.7 }] }), base = kindOf(c).skin
    const others: Partial<Composition>[] = [
      { finish: { ...c.finish, ink: '#222222' } }, { canvas: { ...c.canvas, width: 700 } }, { layout: { ...c.layout, tracking: 0.1 } },
      { letters: [null, { variant: 1, grow: 0.9 }] }, { style: { ...c.style, cppn: 0.3 } },
    ]
    for (const p of others) expect(kindOf({ ...c, ...p }).skin).not.toBe(base)
    const genome: Partial<Composition>[] = [{ seed: 99 }, { liquid: { ...c.liquid!, fusion: 1.7 } }, { letters: [{ seed: 5 }, { variant: 2, grow: 0.7 }] }]
    for (const p of genome) expect(kindOf({ ...c, ...p }).skin).toBe(base)
  })

  test('a word the species draws none of cannot be bred, and says why', () => {
    expect(typeof letteringKind(liquid({ text: '2026' }))).toBe('string')
    expect(typeof letteringKind(liquid({ text: '20 26 a' }))).not.toBe('string')
  })

  test('a litter that throws ends with its message instead of skeletons forever', () => {
    openCriadero(numbers('roto', {}, { describe: () => { throw new RangeError('Invalid array length') } }))
    let spins = 0
    while (advanceLitter() && spins < 1000) spins++
    const out = litterOf(useCriadero.getState())
    expect(out.done).toBe(true)
    expect(out.error).toContain('Invalid array length')
  })

  test('a save that ends after its session was left does not mark the next session', async () => {
    let finish = () => {}
    const slow = numbers('a', { propose: () => new Promise((done) => (finish = () => done({ id: 'p1' }))) })
    openCriadero(slow)
    pick(0)
    const saving = saveCriadero()
    syncCriadero(numbers('b'))
    finish()
    await saving
    expect(useCriadero.getState().saved).toBeNull()
  })

  test('a proposal goes to the piece it was bred from, even if another piece opened while an autosave ran', async () => {
    const a = liquid({ name: 'a' }), b = liquid({ name: 'b' })
    const sent = mock(async () => ({ text: '', data: { proposalId: 'x' } }))
    api.lettering.propose = sent
    api.lettering.proposals = async () => []
    useLettering.setState({ projectId: 'demo', comp: a, saving: true, dirty: false, conflict: null })
    const k = kindOf(a)
    const out = k.propose(k.root, [{ generation: 0, picks: [0], level: 'media' }])
    useLettering.setState({ comp: b, saving: false })
    await expect(out).rejects.toThrow(/«a»/)
    expect(sent).not.toHaveBeenCalled()
  })
})
