import { afterAll, afterEach, beforeAll, expect, test } from 'bun:test'
import { mkdtemp, rename, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { newComposition } from '@lab/lettering'
import { disk } from './disk'
import { createStore, type Store } from './store'
import { letteringOf } from './lettering/store'

let root: string, store: Store
const real = { ...disk }, who = { author: 'designer', message: 'x' }, windows = process.platform === 'win32'
beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'fontlab-history-'))
  store = createStore(root)
})
afterEach(() => void Object.assign(disk, real))
afterAll(() => rm(root, { recursive: true, force: true }))

/** Gives `id` to a live project, whatever the trash holds: the folder is put there by hand, as a lab that holds those ids gives it to nobody. */
const takeId = async (id: string) => {
  const p = await store.create('Otra', `${id}-otra`)
  await rename(join(root, `${id}-otra`), join(root, id))
  await Bun.write(join(root, id, 'project.json'), JSON.stringify({ ...p, id }))
}

/** Everything asked of the disk from here on, in order. It says that the disk was told to wait for the bytes, not that it did. */
const listen = () => {
  const calls: string[] = [], plain = (p: unknown) => basename(String(p)).replace(/\.[0-9a-f]{8}\.tmp$/, '')
  disk.open = (async (path: string, ...rest: [string]) => {
    const f = await real.open(path, ...rest), sync = f.sync.bind(f), folder = (await stat(path)).isDirectory()
    return Object.assign(f, { sync: async () => { calls.push(`${folder ? 'keep folder' : 'keep'} ${plain(path)}`); return sync() } })
  }) as never
  disk.rename = async (from, to) => { calls.push(`place ${plain(to)}`); return real.rename(from, to) }
  disk.append = (async (path: string, text: string) => { calls.push(`line ${basename(path)}`); return real.append(path, text) }) as never
  return calls
}
const steps = (...all: string[]) => all.filter((s) => !windows || !s.startsWith('keep folder'))

test('a save keeps what it saves, then the document, then the line; each is on the disk before the next', async () => {
  const p = await store.create('Orden', 'orden'), pieces = letteringOf({ store }), c = await pieces.save('orden', newComposition('rotulo', 'nano', {}), who)
  let calls = listen()
  await store.save(p, who)
  expect(calls).toEqual(steps('keep 1.json', 'place 1.json', 'keep folder history', 'keep project.json', 'place project.json', 'keep folder orden', 'line index.jsonl'))
  Object.assign(disk, real)
  calls = listen()
  await pieces.save('orden', c, who)
  expect(calls).toEqual(steps('keep 2.json', 'place 2.json', 'keep folder rotulo', 'keep rotulo.json', 'place rotulo.json', 'keep folder lettering', 'line index.jsonl'))
})

test('a save refused by the disk is not in the history', async () => {
  const p = await store.create('Negada', 'negada'), pieces = letteringOf({ store }), c = await pieces.save('negada', newComposition('rotulo', 'nano', {}), who)
  disk.rename = async (from, to) => { if (/project\.json$|lettering.rotulo\.json$/.test(String(to))) throw Object.assign(new Error('EIO'), { code: 'EIO' }); return real.rename(from, to) }
  expect([await store.save(p, who).catch((e) => e.code), await pieces.save('negada', c, who).catch((e) => e.code)]).toEqual(['EIO', 'EIO'])
  expect([(await store.get('negada')).rev, (await store.history('negada')).map((e) => e.rev), (await pieces.history('negada', 'rotulo')).map((e) => e.rev)]).toEqual([0, [0], [1]])
  // nor is it written down by whoever makes the list good
  const index = join(root, 'negada', 'history', 'index.jsonl')
  await rm(index)
  expect([(await store.history('negada')).length, (await Bun.file(index).text()).trim().split('\n').length]).toEqual([1, 1])
})

test('a save waits for a list that is being made good, so its line is not lost', async () => {
  const p = await store.create('Espera', 'espera'), pieces = letteringOf({ store }), c = await pieces.save('espera', newComposition('rotulo', 'nano', {}), who)
  for (const [folder, look, save] of [
    [join(root, 'espera', 'history'), () => store.history('espera'), () => store.save(p, who)],
    [join(root, 'espera', 'lettering', 'history', 'rotulo'), () => pieces.history('espera', 'rotulo'), () => pieces.save('espera', c, who)],
  ] as const) {
    const index = join(folder, 'index.jsonl'), begun = Promise.withResolvers<void>(), saved = Promise.withResolvers<void>()
    await rm(index)
    // the new list is about to take its place: a save that did not wait would add its line to the old one
    disk.rename = async (from, to) => { if (to === index) begun.resolve(), await Promise.race([saved.promise, Bun.sleep(300)]); return real.rename(from, to) }
    const looked = look()
    await begun.promise
    await save().then(() => saved.resolve())
    await looked
    expect((await Bun.file(index).text()).trim().split('\n').length).toBe(2)
  }
})

test('a list that cannot be opened just now is done without, and not written over', async () => {
  const p = await store.create('Ocupada', 'ocupada'), index = join(root, 'ocupada', 'history', 'index.jsonl'), was = Bun.file
  await store.save(p, who)
  const text = await was(index).text(), { ino } = await stat(index)
  Bun.file = ((path: string) => Object.assign(was(path), path === index && { text: async () => { throw Object.assign(new Error('held'), { code: 'EBUSY' }) } })) as never
  try {
    expect((await store.history('ocupada')).map((e) => e.rev)).toEqual([1, 0])
  } finally {
    Bun.file = was
  }
  // written over, it would be another file
  expect([await was(index).text(), (await stat(index)).ino]).toEqual([text, ino])
})

test('a project that comes back under another id waits for the disk once a folder, not once a save', async () => {
  let p = await store.create('Vuelta', 'vuelta'), c = await letteringOf({ store }).save('vuelta', newComposition('rotulo', 'nano', {}), who)
  for (let i = 0; i < 12; i++) p = await store.save(p, who), c = await letteringOf({ store }).save('vuelta', c, who)
  const { entry } = await store.remove('vuelta')
  await takeId('vuelta')
  const calls = listen()
  await store.recover(entry)
  expect(calls.filter((s) => /^place \d+\.json$/.test(s)).length).toBe(13 + 13)
  expect(calls.filter((s) => s.startsWith('keep')).sort()).toEqual(steps('keep folder history', 'keep folder lettering', 'keep folder rotulo', `keep folder ${entry}`, 'keep project.json').sort())
  if (!windows) expect(calls.slice(-3).every((s) => s.startsWith('keep folder'))).toBe(true)
})

test('one file that will not be written keeps the project in the trash, and the next try finishes it', async () => {
  let p = await store.create('Terca', 'terca')
  for (let i = 0; i < 20; i++) p = await store.save(p, who)
  const { entry } = await store.remove('terca')
  await takeId('terca')
  disk.rename = async (from, to) => { if (/history.3\.json$/.test(String(to))) throw Object.assign(new Error('EIO'), { code: 'EIO' }); return real.rename(from, to) }
  expect(await store.recover(entry).catch((e) => e.code)).toBe('EIO')
  Object.assign(disk, real)
  expect((await store.trashed()).map((e) => e.entry)).toEqual([entry])
  const { id } = await store.recover(entry)
  expect(new Set(await Promise.all(Array.from({ length: 21 }, async (_, rev) => (await store.snapshot(id, rev)).project.id)))).toEqual(new Set(['terca-2']))
})

test('a restore that fails leaves nothing being written behind it', async () => {
  let p = await store.create('Quieta', 'quieta')
  for (let i = 0; i < 20; i++) p = await store.save(p, who)
  const { entry } = await store.remove('quieta')
  await takeId('quieta')
  let failed = false
  const late: string[] = []
  disk.rename = async (from, to) => {
    if (/history.3\.json$/.test(String(to))) throw Object.assign(new Error('EIO'), { code: 'EIO' })
    // the others are still on their way when that one fails
    if (/history.\d+\.json$/.test(String(to))) await Bun.sleep(100)
    if (failed) late.push(basename(String(to)))
    return real.rename(from, to)
  }
  expect(await store.recover(entry).catch((e) => e.code)).toBe('EIO')
  failed = true
  await Bun.sleep(300)
  expect(late).toEqual([])
})
