import { afterAll, afterEach, beforeAll, expect, test } from 'bun:test'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { newComposition, type Composition } from '@lab/lettering'
import { createApp } from './app'
import { disk } from './disk'
import { createBus } from './events'
import { createLab } from './lab'
import { takeId } from './live.fixture'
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

  test(`${kind}: a proposal applied when the lab stopped is not applied again because its document could not be read for a moment`, async () => {
    // each of the reads in its turn is refused once, and the ones after it go well
    for (let nth = 1, refused = true; refused; nth++) {
      const id = `ratos-${kind}-${nth}`, k = await make(id)
      await stopAt(k.note, () => k.resolve(k.pid, 'accepted'))
      await k.work()
      let reads = 0
      refused = false
      disk.json = async (path) => { if (path.startsWith(join(root, id)) && k.document.test(path) && ++reads === nth) throw refused = true, Object.assign(new Error('EIO'), { code: 'EIO' }); return real.json(path) }
      await k.resolve(k.pid, 'accepted').catch(() => {})
      Object.assign(disk, real)
      const [text, authors, [[status]]] = (await k.now()) as [string, string[], [[string]]]
      expect([nth, text, authors]).toEqual([nth, 'designer', ['designer', 'agent', 'designer']])
      if (status === 'open') expect(await k.resolve(k.pid, 'accepted')).toEqual(['designer', 2])
      expect(((await k.now()) as unknown[])[2]).toEqual([['accepted', 1]])
      if (!refused) expect(nth).toBeGreaterThan(2)
    }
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
    await takeId(root, id)
    const back = (await store.recover(entry)).id
    expect(back).not.toBe(id)
    expect(await k.resolve(k.pid.replace(id, back), 'accepted')).toEqual(['agent', 1])
    expect(await k.now(back)).toEqual(['agent', ['agent', 'designer'], [['accepted', 1]]])
  })
}

for (const [kind, make] of Object.entries(kinds)) {
  test(`${kind}: the event says what was noted, not what was asked`, async () => {
    const id = `dicho-${kind}`, k = await make(id), bus = createBus(), said: [string, unknown][] = []
    bus.subscribe((e) => e.event.includes('proposal') && said.push([e.event, (e.data as { status: string }).status]))
    await stopAt(k.note, () => k.resolve(k.pid, 'accepted'))
    const told = createStore(root, bus), resolve = kind === 'piece' ? letteringOf({ store: told, bus }).resolve : told.resolve
    expect(await resolve(k.pid, 'rejected').catch((e) => e.status)).toBe(409)
    expect(said).toEqual([[kind === 'piece' ? 'lettering:proposal-accepted' : 'proposal:accepted', 'accepted']])
  })

  test(`${kind}: a line of the history with something else where the proposal goes does not stop accepting`, async () => {
    const id = `ajena-${kind}`, k = await make(id), lines = (await Bun.file(k.index).text()).trim().split('\n')
    await Bun.write(k.index, lines.map((l) => JSON.stringify({ ...JSON.parse(l), proposal: 5 }) + '\n').join(''))
    expect(await k.resolve(k.pid, 'accepted')).toEqual(['agent', 1])
  })
}

/** What leaves a document there and of no use: cut short, of letters this lab does not have, or with nothing in it. */
test('a proposal for a piece or a typeface that cannot be read can be rejected, and is not accepted', async () => {
  const L = letteringOf({ store })
  const unreadable = [
    ['piece', 'cortada', '{"te'],
    ['piece', 'ajena', JSON.stringify({ ...piece('x'), source: { kind: 'ninguna' } })],
    ['typeface', 'nula', 'null'],
  ] as const
  for (const [kind, id, text] of unreadable) {
    const k = await kinds[kind](`ilegible-${id}`), at = `ilegible-${id}`
    await Bun.write(join(root, at, ...(kind === 'piece' ? ['lettering', 'rotulo.json'] : ['project.json'])), text)
    const resolve = kind === 'piece' ? L.resolve : store.resolve, all = kind === 'piece' ? L.proposals : store.proposals
    expect([id, await resolve(k.pid, 'accepted').then(() => 'accepted', () => 'failed'), (await all(at)).map((x) => x.status)]).toEqual([id, 'failed', ['open']])
    expect([id, (await resolve(k.pid, 'rejected')).proposal.status, (await all(at)).map((x) => x.status)]).toEqual([id, 'rejected', ['rejected']])
  }
})

test('what the designer had not saved is saved before accepting: two saves, and the second is the one that says the proposal, once', async () => {
  const k = await kinds.piece('previa'), L = letteringOf({ store }), { rev } = (await k.work()) as Composition
  await stopAt(k.note, () => L.resolve(k.pid, 'accepted', rev))
  const saves = async () => (await L.history('previa', 'rotulo')).map((e) => [e.author, e.proposal])
  expect(await saves()).toEqual([['agent', k.pid], ['designer', undefined], ['designer', undefined]])
  // asked again with what was in view then: it is noted, and neither applied again nor refused
  expect((await L.resolve(k.pid, 'accepted', rev)).proposal).toMatchObject({ status: 'accepted', appliedRev: rev! + 1 })
  expect((await saves()).length).toBe(3)
})

test('a proposal named by a client is not taken for the one a save applies', async () => {
  const lab = createLab({ root }), app = createApp(lab), L = letteringOf(lab)
  const send = async (path: string, json: unknown, method = 'POST') => {
    const r = await app.request(path, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(json) })
    return [r.status, await r.json()] as [number, any]
  }
  try {
    const p = await lab.store.create('Forjada', 'forjada'), c = await L.save('forjada', piece('antes'), who)
    const mine = await lab.store.propose('forjada', { author: 'agent', title: 't', rationale: 'r', patch: { meta: { description: 'agent' } } })
    const its = await L.propose('forjada', { author: 'agent', title: 't', rationale: 'r', composition: { ...c, text: 'agent' } })
    expect((await send('/api/projects/forjada', { project: { ...p, proposal: mine.id }, proposal: mine.id }, 'PUT'))[0]).toBe(200)
    expect((await send('/api/projects/forjada/lettering/rotulo', { composition: c, proposal: its.id }, 'PUT'))[0]).toBe(200)
    expect([(await lab.store.history('forjada'))[0]!.proposal, (await L.history('forjada', 'rotulo'))[0]!.proposal]).toEqual([undefined, undefined])
    const [status, forged] = await send('/api/projects/forjada/proposals', { title: 'otra', patch: { meta: { designer: 'agent' }, proposal: mine.id } })
    expect(status).toBeLessThan(300)
    expect((await send(`/api/proposals/${forged.id}/accept`, {}))[0]).toBe(200)
    expect((await lab.store.history('forjada'))[0]!.proposal).toBe(forged.id)
    // so both are still to be applied
    expect((await lab.store.resolve(mine.id, 'accepted')).project?.meta.description).toBe('agent')
    // the piece was saved since: whoever accepts says which one they have in view
    expect((await L.resolve(its.id, 'accepted', c.rev! + 1)).composition?.text).toBe('agent')
  } finally {
    await lab.stop()
  }
})

test('a history written before saves said their proposal accepts and rejects as it did', async () => {
  const p = await store.create('Antigua', 'antigua'), folder = join(root, 'antigua', 'history')
  // as `main` writes it: four fields, in the line and in the save
  const at = '2026-01-01T00:00:00.000Z', entry = { rev: 0, author: 'designer', message: 'Created', at }
  await Bun.write(join(folder, '0.json'), JSON.stringify({ ...entry, project: p }, null, 2))
  await Bun.write(join(folder, 'index.jsonl'), JSON.stringify(entry) + '\n')
  const ask = async (title: string) => (await store.propose('antigua', { author: 'agent', title, rationale: 'r', patch: { meta: { description: title } } })).id
  const yes = await ask('si'), no = await ask('no')
  expect((await store.resolve(no, 'rejected')).proposal.status).toBe('rejected')
  const done = await store.resolve(yes, 'accepted')
  expect([done.proposal.status, done.proposal.appliedRev, done.project?.meta.description]).toEqual(['accepted', 1, 'si'])
  expect((await store.history('antigua')).map((e) => [e.rev, e.proposal])).toEqual([[1, yes], [0, undefined]])
})
