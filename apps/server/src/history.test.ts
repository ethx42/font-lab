import { afterAll, afterEach, beforeAll, expect, test } from 'bun:test'
import { mkdtemp, readdir, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { newComposition } from '@lab/lettering'
import { disk } from './disk'
import { takeId } from './live.fixture'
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

test('a list is not made good in the folder of a typeface on its way to the trash', async () => {
  const pieces = letteringOf({ store })
  for (const [id, folder, rev, look] of [
    ['ida', ['history'], 0, () => store.history('ida')],
    ['ido', ['lettering', 'history', 'rotulo'], 1, () => pieces.history('ido', 'rotulo')],
  ] as const) {
    await store.create('Ida', id)
    await pieces.save(id, newComposition('rotulo', 'nano', {}), who)
    await rm(join(root, id, ...folder, 'index.jsonl'))
    let gone: Promise<unknown> | undefined
    // the save is being read to write its line again, and just then the typeface is deleted
    disk.json = async (path) => {
      const save = await real.json(path)
      if (path === join(root, id, ...folder, `${rev}.json`) && !gone) gone = store.remove(id), await Promise.race([gone, Bun.sleep(300)])
      return save
    }
    expect((await look()).map((e) => e.rev)).toEqual([rev])
    const { entry } = (await gone) as { entry: string }
    Object.assign(disk, real)
    // written there it would be a folder with a list and no typeface, holding the id
    expect((await readdir(root)).includes(id)).toBe(false)
    await store.erase(entry)
  }
})

test('a list that cannot be opened just now is done without, and not written over', async () => {
  const p = await store.create('Ocupada', 'ocupada'), index = join(root, 'ocupada', 'history', 'index.jsonl')
  await store.save(p, who)
  const text = await Bun.file(index).text(), { ino } = await stat(index)
  let held = 0
  disk.read = async (path) => { if (path !== index) return real.read(path); held++; throw Object.assign(new Error('held'), { code: 'EBUSY' }) }
  expect((await store.history('ocupada')).map((e) => e.rev)).toEqual([1, 0])
  Object.assign(disk, real)
  expect(held).toBeGreaterThan(0)
  // written over, it would be another file
  expect([await Bun.file(index).text(), (await stat(index)).ino]).toEqual([text, ino])
})

test('a project that comes back under another id has every file on the disk before it takes its place, and each folder once, before it leaves the trash', async () => {
  let p = await store.create('Vuelta', 'vuelta'), c = await letteringOf({ store }).save('vuelta', newComposition('rotulo', 'nano', {}), who)
  for (let i = 0; i < 12; i++) p = await store.save(p, who), c = await letteringOf({ store }).save('vuelta', c, who)
  const { entry } = await store.remove('vuelta')
  await takeId(root, 'vuelta')
  const calls = listen()
  await store.recover(entry)
  expect(calls.filter((s) => /^place \d+\.json$/.test(s)).length).toBe(13 + 13)
  for (const [i, s] of calls.entries()) if (s.startsWith('place')) expect(calls.slice(0, i).filter((x) => x === s.replace('place', 'keep')).length).toBeGreaterThanOrEqual(calls.slice(0, i + 1).filter((x) => x === s).length)
  // the folders of what was written, once, after the last file and before it leaves the trash
  const last = calls.reduce((at, s, i) => (s.startsWith('place') ? i : at), -1)
  expect(calls.slice(last + 1).sort()).toEqual(steps('keep folder history', 'keep folder lettering', 'keep folder rotulo'))
  // before, that of the project's own document, and the name of each folder in the one above, which is new to this process: once each too, however many files there are
  const names = ['_papelera', entry, entry, 'lettering', 'history'].map((above) => `keep folder ${above}`)
  expect(calls.slice(0, last).filter((s) => s.startsWith('keep folder')).sort()).toEqual(steps(`keep folder ${entry}`, ...names).sort())
})

test('one file that will not be written keeps the project in the trash, and the next try finishes it', async () => {
  let p = await store.create('Terca', 'terca')
  for (let i = 0; i < 20; i++) p = await store.save(p, who)
  const { entry } = await store.remove('terca')
  await takeId(root, 'terca')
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
  await takeId(root, 'quieta')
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
