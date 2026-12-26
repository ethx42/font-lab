import { afterAll, afterEach, beforeAll, expect, test } from 'bun:test'
import { appendFile, mkdir, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, join, resolve, sep } from 'node:path'
import { newComposition } from '@lab/lettering'
import { disk, move, readBytes, readJson, turns, writeJson } from './disk'
import { createStore, type Store } from './store'
import { letteringOf } from './lettering/store'
import { going } from './watch.fixture'

/**
 * Windows' rule, on every system: a file that is open is not replaced, nor a folder moved with an open file inside.
 * `opened` are the reads seen, `moved` what took a name, `refused` what Windows would not have let.
 */
let root: string, store: Store
const real = { ...disk }, who = { author: 'designer', message: 'x' }
const open = new Set<{ path: string }>(), opened: string[] = [], moved: string[] = [], refused: string[] = []
const eperm = () => Object.assign(new Error('EPERM'), { code: 'EPERM' })
const isOpen = (at: string) => [...open].some((f) => f.path === resolve(at) || f.path.startsWith(resolve(at) + sep))
beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'fontlab-turns-'))
  store = createStore(root)
})
/** The write has asked for its turn: from here on, what it has not done it is waiting for. */
const asked = async () => { while (!turns.moves.size) await Bun.sleep(1) }
const reading = async <T>(path: string, fn: () => Promise<T>) => {
  const f = { path: resolve(path) }
  open.add(f)
  opened.push(basename(path))
  try {
    return await fn()
  } finally {
    // as long as a slow disk
    await Bun.sleep(1)
    open.delete(f)
  }
}
const windows = () => {
  for (const list of [opened, moved, refused]) list.length = 0
  disk.json = (path) => reading(path, () => real.json(path))
  disk.read = (path) => reading(path, () => real.read(path))
  const unless = (how: typeof real.rename) => (async (from: string, to: string) => {
    if (isOpen(from) || isOpen(to)) throw refused.push(basename(to)), eperm()
    await how(from, to)
    moved.push(basename(to))
  }) as typeof real.rename
  disk.rename = unless(real.rename)
  disk.move = unless(real.move)
}
afterEach(() => void Object.assign(disk, real))
afterAll(() => rm(root, { recursive: true, force: true }))

/** Asks all the time, several at once, until `fn` is done. A question that fails is a failure. */
const whileAsking = async <T>(ask: (() => Promise<unknown>)[], fn: () => Promise<T>): Promise<T> => {
  const askers = going()
  const asking = ask.map(async (one) => { while (askers.on) await one() }).map((p) => p.catch((e) => e))
  try {
    return await fn()
  } finally {
    askers.off()
    expect((await Promise.all(asking)).filter(Boolean)).toEqual([])
  }
}

test('a document read all the time by the lab is replaced at the first try', async () => {
  const f = join(root, 'a.json')
  await writeJson(f, { n: 0 })
  windows()
  await whileAsking(Array.from({ length: 8 }, () => () => readJson(f)), async () => { for (let n = 1; n <= 20; n++) await writeJson(f, { n }) })
  expect([refused, await readJson(f), opened.length > 20]).toEqual([[], { n: 20 }, true])
}, 20_000)

test('a write waits for who was reading, and who comes later waits for the write; other documents wait for nobody', async () => {
  const f = join(root, 'b.json'), other = join(root, 'b2.json'), steps: string[] = [], slow = Promise.withResolvers<void>()
  await writeJson(f, { n: 1 })
  await writeJson(other, { n: 1 })
  let first = true
  disk.json = async (path) => {
    const hold = path === f && first
    if (hold) first = false
    steps.push(`open ${basename(path)}`)
    if (hold) await slow.promise
    const got = await real.json(path)
    steps.push(`close ${basename(path)}`)
    return got
  }
  disk.rename = async (from, to) => { steps.push(`place ${basename(String(to))}`); await Bun.sleep(5); await real.rename(from, to); steps.push(`placed ${basename(String(to))}`) }
  const before = readJson(f), write = writeJson(f, { n: 2 })
  await asked()
  const after = readJson(f)
  await readJson(other)
  await writeJson(other, { n: 2 })
  expect(steps).toEqual(['open b.json', 'open b2.json', 'close b2.json', 'place b2.json', 'placed b2.json'])
  slow.resolve()
  expect([await before, await write, await after]).toEqual([{ n: 1 }, undefined, { n: 2 }])
  expect(steps.slice(5)).toEqual(['close b.json', 'place b.json', 'placed b.json', 'open b.json', 'close b.json'])
})

test('two writes of a document one after the other do not leave a reader for the end', async () => {
  const f = join(root, 'c.json')
  await writeJson(f, { n: 0 })
  let placed = 0
  disk.rename = async (from, to) => { await Bun.sleep(20); await real.rename(from, to); placed++ }
  const writes = Array.from({ length: 10 }, (_, n) => writeJson(f, { n }))
  while (!placed) await Bun.sleep(1)
  await readJson(f)
  // those that were waiting go first, none is refused, and the one read is whole
  await Promise.all(writes)
  const steady = going()
  const writing = (async () => { while (steady.on) await writeJson(f, { n: 1 }) })()
  const t0 = performance.now()
  await readJson(f)
  steady.off()
  await writing
  expect(performance.now() - t0).toBeLessThan(1000)
})

test('a write waits for the one asked for before it, and so does whoever moves the folder', async () => {
  const f = join(root, 'order', 'f.json'), steps: string[] = [], slow = Promise.withResolvers<void>()
  await writeJson(f, { n: 0 })
  disk.rename = async (from, to) => {
    // not with `Bun.file`, which on Windows can still have it open when it is moved
    const { n } = await real.json(String(from))
    steps.push(`place ${n}`)
    if (n === 1) await slow.promise
    await real.rename(from, to)
    steps.push(`placed ${n}`)
  }
  disk.move = async (from, to) => { steps.push('move'); await real.move(from, to) }
  const first = writeJson(f, { n: 1 })
  while (!steps.length) await Bun.sleep(1)
  const second = writeJson(f, { n: 2 })
  while (turns.moves.size < 2) await Bun.sleep(1)
  const moved = move(join(root, 'order'), join(root, 'order-2'))
  // one who did not wait has had its time to start
  await Bun.sleep(20)
  expect(steps).toEqual(['place 1'])
  slow.resolve()
  await Promise.all([first, second, moved])
  expect(steps).toEqual(['place 1', 'placed 1', 'place 2', 'placed 2', 'move'])
  expect(await readJson(join(root, 'order-2', 'f.json'))).toEqual({ n: 2 })
})

test('while another program holds a document, the lab goes on reading it', async () => {
  const f = join(root, 'd.json')
  await writeJson(f, { n: 1 })
  let tries = 0, reads = 0
  disk.rename = async (from, to) => { if (++tries < 6) throw eperm(); return real.rename(from, to) }
  // 310 ms of waiting
  await whileAsking([async () => { await readJson(f); reads += tries > 0 && tries < 6 ? 1 : 0; await Bun.sleep(5) }], () => writeJson(f, { n: 2 }))
  expect([tries, reads > 5, await readJson(f)]).toEqual([6, true, { n: 2 }])
})

test('nobody waits for a read or a write that failed, and nothing is kept of those that ended', async () => {
  const f = join(root, 'e.json')
  await writeJson(f, { n: 1 })
  disk.json = async () => { throw Object.assign(new Error('EIO'), { code: 'EIO' }) }
  expect(await readJson(f).catch((e) => e.code)).toBe('EIO')
  Object.assign(disk, real)
  disk.rename = async () => { throw Object.assign(new Error('EIO'), { code: 'EIO' }) }
  expect(await writeJson(f, { n: 2 }).catch((e) => e.code)).toBe('EIO')
  Object.assign(disk, real)
  await Promise.all(Array.from({ length: 200 }, (_, i) => writeJson(join(root, 'many', `${i}.json`), { i }).then(() => readJson(join(root, 'many', `${i}.json`)))))
  await writeJson(f, { n: 3 })
  expect([await readJson(f), turns.reads.size, turns.moves.size]).toEqual([{ n: 3 }, 0, 0])
})

test('a document asked for by another case or another way of writing its path is the same one', async () => {
  await mkdir(join(root, 'build'))
  const f = join(root, 'build', 'g.json')
  await writeJson(f, { n: 1 })
  const slow = Promise.withResolvers<void>()
  let placing = false
  disk.read = async (path) => { await slow.promise; return real.read(path) }
  disk.rename = async (from, to) => { placing = true; await real.rename(from, to) }
  const read = readBytes(`${root}/build/../BUILD/G.json`), write = writeJson(f, { n: 2 })
  await asked()
  expect(placing).toBe(false)
  slow.resolve()
  await Promise.all([read, write])
  expect(placing).toBe(true)
})

test('a typeface, its pieces and their histories are saved, listed again, deleted and restored while everything of them is read', async () => {
  let p = await store.create('Leida', 'leida')
  const pieces = letteringOf({ store })
  let c = await pieces.save('leida', newComposition('rotulo', 'nano', {}), who)
  // what is not there, because it is in the trash just then, is an answer
  const gone = (e: { status?: number }) => { if (e.status !== 404) throw e }
  windows()
  const entry = await whileAsking([
    () => store.list(), () => store.trashed(), () => store.history('leida').catch(gone), () => store.snapshot('leida', 0).catch(gone),
    () => pieces.list('leida').catch(gone), () => pieces.history('leida', 'rotulo').catch(gone), () => readBytes(join(root, 'leida', 'project.json')),
  ], async () => {
    for (let i = 0; i < 4; i++) {
      p = await store.save(p, who)
      c = await pieces.save('leida', c, who)
      // a torn line: whoever looks next writes the list again
      for (const at of [['history'], ['lettering', 'history', 'rotulo']]) await appendFile(join(root, 'leida', ...at, 'index.jsonl'), '{"torn\n')
      await Promise.all([store.history('leida'), pieces.history('leida', 'rotulo')])
    }
    const { entry } = await store.remove('leida')
    await store.recover(entry)
    return entry
  })
  expect(refused).toEqual([])
  expect(['project.json', 'rotulo.json', 'index.jsonl', '0.json'].filter((f) => !opened.includes(f))).toEqual([])
  expect(['project.json', 'rotulo.json', 'index.jsonl', entry, 'leida'].filter((f) => !moved.includes(f))).toEqual([])
  expect([(await store.get('leida')).rev, (await store.history('leida')).length, (await pieces.history('leida', 'rotulo')).length]).toEqual([4, 5, 5])
}, 30_000)

test('the other half of a family is looked for in all the typefaces at once', async () => {
  const lab = createStore(join(root, 'pairs'))
  for (let i = 0; i < 8; i++) await lab.create('Par', `par-${i}`)
  await lab.createItalic('par-0')
  let now = 0, most = 0
  disk.json = async (path) => {
    if (basename(path) !== 'pair.json') return real.json(path)
    most = Math.max(most, ++now)
    await Bun.sleep(20)
    now--
    return real.json(path)
  }
  expect((await lab.companion('par-0'))?.half).toBe('italic')
  expect(most).toBe(8)
})

test('whoever reads without a pause leaves its turn to the timers, the requests and the files that are opened', async () => {
  const f = join(root, 'h.json')
  // answers that are always ready: the worst case for a loop that is only visited when none is
  disk.json = async () => ({ n: 1 })
  let on = true, reads = 0
  setImmediate(() => { on = false })
  // it stops by itself, or a defect here would hang the run instead of failing
  await Promise.all(Array.from({ length: 8 }, async () => { while (on && reads < 5000) { await readJson(f); reads++ } }))
  expect(reads).toBeLessThan(50)
})

test('what goes on looking at a file for a moment after the lab has read or made it delays a save or a move, and never refuses it, however much the lab reads', async () => {
  const LOOK = 25, until = new Map<string, number>(), look = (path: string) => until.set(resolve(path), performance.now() + LOOK)
  const looked = (at: string) => [...until].some(([path, t]) => t > performance.now() && (path === resolve(at) || path.startsWith(resolve(at) + sep)))
  await store.create('Mirada', 'mirada')
  const f = join(root, 'mirada', 'project.json'), project = await readJson(f)
  let tries = 0
  for (const how of ['json', 'read'] as const) disk[how] = async (path: string) => { try { return await real[how](path) } finally { look(path) } }
  disk.open = (async (path: string, flags: string, mode?: number) => { const h = await real.open(path, flags, mode); look(path); return h }) as typeof real.open
  const unless = (how: typeof real.rename) => (async (from: string, to: string) => { tries++; if (looked(from) || looked(to)) throw eperm(); await how(from, to) }) as typeof real.rename
  disk.rename = unless(real.rename)
  disk.move = unless(real.move)
  await whileAsking(Array.from({ length: 8 }, () => () => readJson(f)), async () => {
    for (let n = 1; n <= 10; n++) await writeJson(f, { ...project, n })
    const { entry } = await store.remove('mirada')
    await store.recover(entry)
  })
  expect([(await readJson(f)).n, tries > 12]).toEqual([10, true])
}, 60_000)
