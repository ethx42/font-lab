/// <reference types="bun" />
import { afterEach, describe, expect, mock, test } from 'bun:test'
import { FONT_ROOT, breedLitter, candidate, fontBreed, fontLock, fontProject, newProject, type Breed, type FontGenome } from '@lab/engine'
import { liquidStyle, mergeComposition, organicPatch, organicRoot, parseComposition, type Composition, type OrganicGenome } from '@lab/lettering'
import { api, ApiError } from './api'
import { acceptProposal, rejectProposal } from './actions'
import { advanceLitter, applyCriadero, breed, go, lineage, litterOf, openCriadero, pick, saveCriadero, syncCriadero, undoApplied, useCriadero, type Kind } from './criadero'
import { fontKind } from './criadero-fuente'
import { letteringKind } from './criadero-lettering'
import { saveLettering, useLettering } from './lettering'
import { saveNow } from './persistence'
import { offers } from './messages'
import { begin, noRefusal, seed } from './state.fixture'
import { useStore } from './store'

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
  const realPropose = api.lettering.propose, realProposals = api.lettering.proposals, realPut = api.lettering.put, realPutProject = api.putProject
  afterEach(() => {
    api.lettering.propose = realPropose
    api.lettering.proposals = realProposals
    api.lettering.put = realPut
    api.putProject = realPutProject
    useCriadero.setState({ open: null, kind: null, root: '', gens: [], at: 0, saving: false, saved: null, landed: 0 })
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
    seed(useLettering, { projectId: 'demo', comp: a, saved: a, saving: true, dirty: false, conflict: null })
    const k = kindOf(a)
    const out = k.propose(k.root, [{ generation: 0, picks: [0], level: 'media' }])
    seed(useLettering, { comp: b, saved: b, saving: false })
    await expect(out).rejects.toThrow(/«a»/)
    expect(sent).not.toHaveBeenCalled()
  })

  test('a kind’s one-time work ends before any candidate is bred, whether it measures them elsewhere or not', async () => {
    for (const elsewhere of [false, true]) {
      const order: string[] = []
      let left = 3
      const numbersBreed: Breed<number> = { mutate: (g, _l, _k, seed) => g * 31 + (seed % 97) + 1, cross: (a) => a, key: String, describe: (g) => (order.push('describe'), [g % 7, g % 11]) }
      const k = numbers(`orden-${elsewhere}`, {
        prepare: () => (order.push('prepare'), --left > 0),
        ...(elsewhere && { measure: async (spec, ids) => (order.push('measure'), ids.map((i) => candidate(numbersBreed, spec, i))) }),
      }, numbersBreed)
      openCriadero(k)
      // the screen renders the litter before asking for work: that must not breed it either
      expect(litterOf(useCriadero.getState()).done).toBe(false)
      let spins = 0
      while (advanceLitter() && spins < 1000) spins++
      if (elsewhere) await new Promise((r) => setTimeout(r, 0))
      expect(order.slice(0, 3)).toEqual(['prepare', 'prepare', 'prepare'])
      expect(order.indexOf('prepare', 3)).toBe(-1)
      expect(order[3]).toBe(elsewhere ? 'measure' : 'describe')
      const out = litterOf(useCriadero.getState())
      expect(out.done).toBe(true)
      // measured elsewhere or here, the same litter
      expect(out.children.map((c) => c.genome)).toEqual(breedLitter(numbersBreed, { parents: [0], generation: 0, seed: 1, level: 'media' }).children.map((c) => c.genome))
    }
  })

  test('a litter measured elsewhere tells the screen when it lands, and one that fails says why', async () => {
    let land: (v: never[]) => void = () => {}, fail: (e: Error) => void = () => {}
    const describe = (g: number) => [g]
    openCriadero(numbers('lejos', { measure: () => new Promise((ok, no) => ((land = ok), (fail = no))) }, { describe }))
    expect(advanceLitter()).toBe(false)
    const before = useCriadero.getState().landed
    fail(new Error('el trabajador se cayó'))
    await new Promise((r) => setTimeout(r, 0))
    expect(useCriadero.getState().landed).toBe(before + 1)
    expect(litterOf(useCriadero.getState())).toMatchObject({ done: true, error: 'el trabajador se cayó' })
    void land
  })

  test('applying the pick: one edit named after its lineage, the session moves on to it, and undo brings back both', () => {
    const c = parseComposition({ schemaVersion: 1, name: 'naswa', text: 'nasqa', seed: 5, source: { kind: 'organic' }, canvas: { width: 600, height: 300 }, letters: [null, { seed: 3, dx: 0.2 }], finish: { texture: 'rd' } })
    seed(useLettering, { projectId: 'demo', comp: c, saved: c, past: [], future: [], dirty: false })
    const k = kindOf(c) as Kind<OrganicGenome>
    const kid: OrganicGenome = { ...organicRoot(c), seed: 99, knobs: { ...organicRoot(c).knobs, weight: 0.2 }, letters: organicRoot(c).letters.map((l, i) => (i === 1 ? { ...l, seed: 42 } : l)) }
    // a litter whose second child is `kid`
    const kidKind: Kind<OrganicGenome> = { ...k, measure: undefined, breed: { ...k.breed, describe: undefined, accept: undefined, mutate: () => kid } }
    openCriadero(kidKind)
    while (advanceLitter());
    pick(1)
    breed()
    // in G1 the only child is its parent, `kid` again
    pick(0)
    applyCriadero()
    const after = useLettering.getState()
    expect(after.past.at(-1)?.label).toBe(lineage([{ generation: 0, picks: [1], level: 'media' }, { generation: 1, picks: [0], level: 'media' }]))
    expect(after.past.at(-1)?.label).toBe('Criadero G0 #2 → G1 #1')
    expect(after.comp).toEqual(mergeComposition(c, organicPatch(c, kid)))
    // the rest of the piece: texture, the letter's offset, text, canvas
    expect([after.comp!.finish, after.comp!.letters[1]?.dx, after.comp!.text, after.comp!.canvas]).toEqual([c.finish, 0.2, c.text, c.canvas])
    // the screen rebuilds the kind from the new piece: a session around the applied child, the old one kept
    syncCriadero({ ...kidKind, root: organicRoot(after.comp!) })
    expect(useCriadero.getState()).toMatchObject({ at: 0, gens: [{ parents: [organicRoot(after.comp!)] }] })
    expect(undoApplied()).toBe(true)
    expect(useLettering.getState().comp).toBe(c)
    syncCriadero(kidKind)
    expect(useCriadero.getState().at).toBe(1)
    expect(useCriadero.getState().gens).toHaveLength(2)
    expect(undoApplied()).toBe(false)
  })

  test('applying to another piece than the one bred applies nothing', () => {
    const c = parseComposition({ schemaVersion: 1, name: 'a', text: 'nasqa', seed: 5, source: { kind: 'organic' }, canvas: { width: 600, height: 300 } })
    const k = kindOf(c) as Kind<OrganicGenome>
    const other = { ...c, name: 'b' }
    seed(useLettering, { projectId: 'demo', comp: other, saved: other, past: [], future: [] })
    expect(() => k.apply!({ ...k.root, seed: 8 }, 'Criadero G0 #2')).toThrow(/«a»/)
    expect(useLettering.getState().comp).toBe(other)
    expect(useLettering.getState().past).toHaveLength(0)
  })

  test('the font kind applies the proposal’s patch as one edit; undo restores the font exactly, per-glyph edits included', () => {
    const p = { ...newProject('demo', 'Lab Sans'), glyphEdits: { n: { lsb: 12 } } } as ReturnType<typeof newProject>
    seed(useStore, { ...begin(p), past: [], future: [], gestureStart: null })
    const locks = new Set([fontLock.glyph('a')])
    const kid: FontGenome = breedLitter(fontBreed(p), { parents: [FONT_ROOT], generation: 0, seed: 2, level: 'mas', locks }).children[3].genome
    const k = fontKind(p, 'Hamburgesa', [...locks])
    if (typeof k === 'string') throw new Error(k)
    const { undo } = k.apply!(kid, 'Criadero G0 #4')
    const s = useStore.getState()
    expect(s.project).toEqual(fontProject(p, kid))
    expect(s.project.glyphEdits.n).toEqual({ lsb: 12 })
    expect(Object.keys(s.project.glyphEdits)).toEqual(expect.arrayContaining(['n', 'a']))
    expect(s.past.at(-1)?.label).toBe('Criadero G0 #4')
    undo()
    expect(useStore.getState().project).toBe(p)
    // a font that changed since the litter was bred takes nothing
    const moved = { ...p, glyphEdits: {} }
    seed(useStore, { project: moved })
    expect(() => k.apply!(kid, 'Criadero G0 #4')).toThrow(/cambió/)
    expect(useStore.getState().project).toBe(moved)
  })

  test('an applied child can still be taken back after the autosave lands, and not after another edit', async () => {
    const c = parseComposition({ schemaVersion: 1, name: 'naswa', text: 'nasqa', seed: 5, source: { kind: 'organic' }, canvas: { width: 600, height: 300 }, rev: 1 })
    seed(useStore, { server: 'online', readOnly: false })
    // listed already, so the save does not fetch the list
    seed(useLettering, { projectId: 'demo', comp: c, saved: c, list: [{ name: 'naswa' }] as never, past: [], future: [], dirty: false, saving: false, conflict: null, serverRev: 1, gestureStart: null })
    api.lettering.put = mock(async () => ({ rev: 2 })) as unknown as typeof api.lettering.put
    const k = kindOf(c) as Kind<OrganicGenome>
    const first = k.apply!({ ...k.root, seed: 8 }, 'Criadero G0 #2')
    await saveLettering()
    expect(useLettering.getState().comp).toMatchObject({ seed: 8, rev: 2 })
    expect(first.undo()).toBe(true)
    expect(useLettering.getState().comp).toBe(c)
    // another edit after the apply: its undo refuses rather than taking back the wrong step
    const second = k.apply!({ ...k.root, seed: 9 }, 'Criadero G0 #3')
    useLettering.getState().edit('Peso', (x) => ({ ...x, style: { ...x.style, weight: 0.2 } }))
    expect(second.undo()).toBe(false)
    expect(useLettering.getState().comp?.style.weight).toBe(0.2)
  })

  test('a drag that ends as it began does not end the way back of an applied child', () => {
    const p = newProject('demo', 'Lab Sans')
    seed(useStore, { ...begin(p), past: [], future: [], gestureStart: null })
    const k = fontKind(p, 'Hamburgesa', [])
    if (typeof k === 'string') throw new Error(k)
    const way = k.apply!(breedLitter(fontBreed(p), { parents: [FONT_ROOT], generation: 0, seed: 2, level: 'mas', locks: new Set() }).children[3].genome, 'Criadero G0 #4')
    useStore.setState({ gestureStart: useStore.getState().project })
    expect(way.can()).toBe(true)
    useStore.getState().endGesture('nada')
    expect(way.can()).toBe(true)
  })

  test('the font: an applied child is taken back after its save too', async () => {
    const p = newProject('demo', 'Lab Sans')
    seed(useStore, { ...begin(p), past: [], future: [], gestureStart: null, server: 'online', readOnly: false, dirty: false, conflict: null })
    api.putProject = mock(async () => ({ rev: 2 })) as unknown as typeof api.putProject
    const kid = breedLitter(fontBreed(p), { parents: [FONT_ROOT], generation: 0, seed: 2, level: 'media' }).children[2].genome
    const k = fontKind(p, 'Hamburgesa', [])
    if (typeof k === 'string') throw new Error(k)
    const { undo } = k.apply!(kid, 'Criadero G0 #3')
    await saveNow()
    expect(useStore.getState().serverRev).toBe(2)
    expect(undo()).toBe(true)
    expect(useStore.getState().project).toBe(p)
  })
  /** The session's first litter, whole, with a child picked: the first tile is the piece itself. */
  const bred = <G,>(kind: Kind<G>) => {
    openCriadero(kind as Kind<unknown>)
    while (advanceLitter()) continue
    pick(1)
  }
  const said = () => useStore.getState().toasts
  const fontPiece = () => {
    const p = newProject('demo', 'Lab Sans')
    seed(useStore, { ...begin(p), past: [], future: [], gestureStart: null, server: 'online', readOnly: false, dirty: false, conflict: null, proposals: [], toasts: [] })
    const k = fontKind(p, 'Hamburgesa', [])
    if (typeof k === 'string') throw new Error(k)
    return k
  }

  test('the typeface: «Deshacer» of an applied child does not come back once the step was undone', () => {
    bred(fontPiece())
    applyCriadero()
    const offer = said().at(-1)!
    expect([offer.action?.label, offers(offer)]).toEqual(['Deshacer', true])
    useStore.getState().undo()
    expect(offers(offer)).toBe(false)
  })

  test('a piece: «Deshacer» of an applied child does not come back once the step was undone', () => {
    const c = liquid({ rev: 1 })
    seed(useStore, { server: 'online', readOnly: false, toasts: [] })
    seed(useLettering, { projectId: 'demo', comp: c, saved: c, list: [{ name: c.name }] as never, past: [], future: [], dirty: false, saving: false, conflict: null, serverRev: 1, gestureStart: null })
    bred(kindOf(c))
    applyCriadero()
    const offer = said().at(-1)!
    expect([offer.action?.label, offers(offer)]).toEqual(['Deshacer', true])
    useLettering.getState().undo()
    expect(offers(offer)).toBe(false)
  })

  /** A child of the typeface sent as a proposal, and the «Ver» that is offered for it. */
  const proposed = async () => {
    const real = api.propose
    api.propose = (async () => ({ id: 'p9' })) as never
    try {
      bred(fontPiece())
      await saveCriadero()
    } finally { api.propose = real }
    return said().at(-1)!
  }
  const listed = (status: string) => seed(useStore, { proposals: [{ id: 'p9', title: 'T', status }] as never })

  test('the typeface: «Ver» is there before the list is read again, and goes when the proposal is accepted or rejected', async () => {
    const offer = await proposed()
    expect([offer.action?.label, offers(offer)]).toEqual(['Ver', true])
    listed('pending')
    expect(offers(offer)).toBe(true)
    listed('accepted')
    expect(offers(offer)).toBe(false)
    listed('rejected')
    expect(offers(offer)).toBe(false)
  })

  test('a piece: «Ver» goes when the proposal is no longer listed', async () => {
    const c = liquid({ name: 'a' })
    api.lettering.propose = (async () => ({ text: '', data: { proposalId: 'x' } })) as never
    api.lettering.proposals = (async () => [{ id: 'x' }]) as never
    seed(useStore, { server: 'online', readOnly: false, toasts: [] })
    seed(useLettering, { projectId: 'demo', comp: c, saved: c, saving: false, dirty: false, conflict: null, proposals: [] })
    bred(kindOf(c))
    await saveCriadero()
    const offer = said().at(-1)!
    expect([offer.action?.label, offers(offer)]).toEqual(['Ver', true])
    seed(useLettering, { proposals: [] })
    expect(offers(offer)).toBe(false)
  })

  test('«Ver» is still offered after an accept of its proposal failed', async () => {
    const real = api.accept
    await proposed()
    listed('pending')
    api.accept = async () => { throw new ApiError(500, {}, 'cortado') }
    try { await acceptProposal('p9') } finally { api.accept = real }
    expect(said().map((t) => [t.about, t.tone, t.action?.label])).toEqual([['proposal:p9', undefined, 'Ver'], ['proposal:p9', 'error', undefined]])
  })

  test('an apply that failed is no longer said once one works', () => {
    let fails = true
    seed(useStore, { toasts: [] })
    bred(numbers('aplica', { apply: () => { if (fails) throw new Error('no'); return { undo: () => true, can: () => true } } }))
    applyCriadero()
    expect(said().map((t) => t.tone)).toEqual(['error'])
    fails = false
    applyCriadero()
    expect(said().map((t) => t.tone)).toEqual([undefined])
  })

  test('a proposal that failed is no longer said once one is created', async () => {
    let fails = true
    seed(useStore, { toasts: [] })
    bred(numbers('propone', { propose: async () => { if (fails) throw new Error('no'); return { id: 'p2' } } }))
    await saveCriadero()
    expect(said().map((t) => t.tone)).toEqual(['error'])
    fails = false
    await saveCriadero()
    expect(said().map((t) => t.tone)).toEqual([undefined])
  })

  /** Two documents of each kind: two typefaces, or a piece of the same name in each of two typefaces. */
  const DOCUMENTS = [
    ['the typeface', 'fuente', (id: string) => seed(useStore, begin(newProject(id, id)))],
    ['a piece', 'lettering', (id: string) => { const c = liquid({ name: 'gota' }); seed(useLettering, { projectId: id, comp: c, saved: c }) }],
  ] as const
  const tones = () => said().map((t) => t.tone)

  for (const [what, host, open] of DOCUMENTS) {
    test(`${what}: an apply in another does not take away what was said of one that failed here`, () => {
      let fails = true
      seed(useStore, { toasts: [] })
      bred(numbers('aplica', { host, apply: () => { if (fails) throw new Error('no'); return { undo: () => true, can: () => true } } }))
      open('uno')
      applyCriadero()
      expect(tones()).toEqual(['error'])
      fails = false
      open('dos')
      applyCriadero()
      expect(tones()).toEqual(['error', undefined])
      open('uno')
      applyCriadero()
      expect(tones()).not.toContain('error')
    })

    test(`${what}: a proposal of another does not take away what was said of one that failed here, though another was open by then`, async () => {
      let fails = true
      seed(useStore, { toasts: [] })
      // the other one is opened while the proposal is on its way: what failed is still the one it was asked of
      bred(numbers('propone', { host, propose: async () => { if (fails) { open('dos'); throw new Error('no') } return { id: `p${tones().length}` } } }))
      open('uno')
      await saveCriadero()
      expect(tones()).toEqual(['error'])
      fails = false
      await saveCriadero()
      expect(tones()).toEqual(['error', undefined])
      open('uno')
      await saveCriadero()
      expect(tones()).not.toContain('error')
    })
  }
})

afterEach(noRefusal)
