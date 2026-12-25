import { afterAll, afterEach, beforeAll, expect, test } from 'bun:test'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { newComposition, type Composition } from '@lab/lettering'
import { disk } from './disk'
import { createStore, type Store } from './store'
import { letteringOf } from './lettering/store'

let root: string, store: Store
const real = { ...disk }, who = { author: 'designer', message: 'x' }
beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'fontlab-proposals-'))
  store = createStore(root)
})
afterEach(() => void Object.assign(disk, real))
afterAll(() => rm(root, { recursive: true, force: true }))

/** Accepts, and the lab stops after the step before `file` is in its place. */
const stopAt = async (file: RegExp, accept: () => Promise<unknown>) => {
  disk.rename = async (from, to) => { if (file.test(String(to))) throw Object.assign(new Error('stop'), { code: 'EIO' }); return real.rename(from, to) }
  expect(await accept().catch((e) => e.code)).toBe('EIO')
  Object.assign(disk, real)
}
const piece = (text: string): Composition => ({ ...newComposition('rotulo', 'nano', {}), text })

/** A typeface and a piece, each with a proposal of an agent; what the designer writes is told by its text. */
const kinds = {
  typeface: async (id: string) => {
    await store.create('Media', id)
    const { id: pid } = await store.propose(id, { author: 'agent', title: 'texto', rationale: 'r', patch: { meta: { description: 'agent' } } })
    return {
      pid, note: /proposals\.json$/, document: /project\.json$/, index: join(root, id, 'history', 'index.jsonl'),
      resolve: async (as: string, status: 'accepted' | 'rejected') => { const r = await store.resolve(as, status); return [r.project?.meta.description, r.project?.rev] },
      work: async () => { const p = await store.get(id); return store.save({ ...p, meta: { ...p.meta, description: 'designer' } }, who) },
      now: async (at = id) => [(await store.get(at)).meta.description, (await store.history(at)).map((e) => e.author), (await store.proposals(at)).map((x) => [x.status, x.appliedRev])],
    }
  },
  piece: async (id: string) => {
    await store.create('Media', id)
    const L = letteringOf({ store }), first = await L.save(id, piece('antes'), who)
    const { id: pid } = await L.propose(id, { author: 'agent', title: 'texto', rationale: 'r', composition: { ...first, text: 'agent' } })
    return {
      pid, note: /proposals\.json$/, document: /lettering.rotulo\.json$/, index: join(root, id, 'lettering', 'history', 'rotulo', 'index.jsonl'),
      resolve: async (as: string, status: 'accepted' | 'rejected') => { const r = await L.resolve(as, status); return [r.composition?.text, r.composition && r.composition.rev! - 1] },
      work: async () => L.save(id, { ...(await L.get(id, 'rotulo')), text: 'designer' }, who),
      now: async (at = id) => [(await L.get(at, 'rotulo')).text, (await L.history(at, 'rotulo')).slice(0, -1).map((e) => e.author).concat('designer'), (await L.proposals(at)).map((x) => [x.status, x.appliedRev! - 1])],
    }
  },
}

for (const [kind, make] of Object.entries(kinds)) {
  test(`${kind}: a proposal applied when the lab stopped is noted when it is accepted again, and not applied over what came after`, async () => {
    const k = await make(`dos-${kind}`)
    await stopAt(k.note, () => k.resolve(k.pid, 'accepted'))
    await k.work()
    // the list of the history is lost too: the save itself says it
    await rm(k.index)
    expect(await k.resolve(k.pid, 'accepted')).toEqual(['designer', 2])
    expect(await k.now()).toEqual(['designer', ['designer', 'agent', 'designer'], [['accepted', 1]]])
  })

  test(`${kind}: rejecting one that was applied says that it was accepted`, async () => {
    const k = await make(`no-${kind}`)
    await stopAt(k.note, () => k.resolve(k.pid, 'accepted'))
    expect(await k.resolve(k.pid, 'rejected').catch((e) => [e.status, e.message])).toEqual([409, 'proposal already accepted'])
    expect(await k.now()).toEqual(['agent', ['agent', 'designer'], [['accepted', 1]]])
  })

  test(`${kind}: one whose save never reached the document is applied`, async () => {
    const k = await make(`una-${kind}`)
    await stopAt(k.document, () => k.resolve(k.pid, 'accepted'))
    expect(await k.resolve(k.pid, 'accepted')).toEqual(['agent', 1])
    expect(await k.now()).toEqual(['agent', ['agent', 'designer'], [['accepted', 1]]])
  })

  test(`${kind}: it is known too in a project that came back under another id`, async () => {
    const id = `otra-${kind}`, k = await make(id)
    await stopAt(k.note, () => k.resolve(k.pid, 'accepted'))
    const { entry } = await store.remove(id)
    await store.create('Otra', id)
    const back = (await store.recover(entry)).id
    expect(await k.resolve(k.pid.replace(id, back), 'accepted')).toEqual(['agent', 1])
    expect(await k.now(back)).toEqual(['agent', ['agent', 'designer'], [['accepted', 1]]])
  })
}
