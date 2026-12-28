import { afterAll, afterEach, beforeEach, expect, spyOn, test } from 'bun:test'
import { cp, mkdir, mkdtemp, rename, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, relative } from 'node:path'
import { newComposition } from '@lab/lettering'
import { createApp } from './app'
import { disk, writeJson } from './disk'
import { createLab } from './lab'

/**
 * A file is safe from a power cut only if so is the name of every folder on the way to it, in the folder above. Whoever is told that a document is saved is told that too,
 * whoever made those folders. Each test has a lab of its own; Windows has no way to flush a folder.
 */
const all = test.skipIf(process.platform === 'win32'), real = { ...disk }, roots: string[] = []
let root: string, lab: ReturnType<typeof createLab>, app: ReturnType<typeof createApp>
beforeEach(async () => {
  roots.push((root = await mkdtemp(join(tmpdir(), 'fontlab-links-'))))
  app = createApp((lab = createLab({ root })))
})
afterEach(async () => { await lab.stop(); Object.assign(disk, real) })
afterAll(() => Promise.all(roots.map((r) => rm(r, { recursive: true, force: true }))))

/** What reached the disk, in order: `folder` flushed, or a file `placed`. `on` is asked before each flush of a folder, and may hold it or fail. */
const listen = (on: (folder: string) => unknown = () => {}) => {
  const seen: string[] = [], name = (path: string) => relative(root, path).replaceAll('\\', '/') || '.'
  disk.open = (async (path: string, ...how: [string, number?]) => {
    const f = await real.open(path, ...how), sync = f.sync.bind(f)
    return (await f.stat()).isDirectory() ? Object.assign(f, { sync: async () => { await on(name(path)); await sync(); seen.push(name(path)) } }) : f
  }) as never
  disk.rename = async (from, to) => { await real.rename(from, to); seen.push(`placed ${name(String(to))}`) }
  return seen
}
const eio = () => Object.assign(new Error('EIO'), { code: 'EIO' })
const put = async (id: string, name: string, rev?: number) =>
  (await app.request(`/api/projects/${id}/lettering/${name}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ composition: { ...newComposition(name, 'nano', {}), rev } }) })).status
const before = (seen: string[], placed: string) => {
  expect(seen).toContain(`placed ${placed}`)
  return seen.slice(0, seen.indexOf(`placed ${placed}`))
}

all('a save that failed because a folder could not be flushed leaves it to be flushed by the next one', async () => {
  const error = spyOn(console, 'error').mockImplementation(() => {})
  try {
    await lab.store.create('A', 'a')
    let fail = true
    const seen = listen((folder) => { if (folder === 'a' && fail) throw eio() })
    expect([await put('a', 'uno'), await put('a', 'uno'), seen.some((s) => s.startsWith('placed'))]).toEqual([500, 500, false])
    fail = false
    expect([await put('a', 'uno'), before(seen, 'a/lettering/history/uno/1.json').includes('a')]).toEqual([200, true])
  } finally {
    error.mockRestore()
  }
})

all('two first pieces at once: neither is answered before the folder that holds them has its name on the disk, and nobody else waits', async () => {
  await lab.store.create('A', 'a')
  const other = await lab.store.create('B', 'b'), held = Promise.withResolvers<void>(), answered: number[] = []
  let flushes = 0
  listen((folder) => { if (folder === 'a') return flushes++, held.promise })
  const first = (name: string) => put('a', name).then((status) => answered.push(status))
  // the second comes when the first has made the folders and is at the flush: at the same moment, either may make them
  const both = [first('uno')]
  while (!flushes) await Bun.sleep(1)
  both.push(first('dos'))
  // time for one that does not wait to be answered
  await Promise.race([...both, Bun.sleep(1000)])
  expect([answered, (await lab.store.save(other, { author: 'd', message: 'x' })).rev]).toEqual([[], 1])
  held.resolve()
  await Promise.all(both)
  expect(answered).toEqual([200, 200])
})

all('a lab that stopped after making a folder and before flushing it: the next one flushes it, and those above, which it did not make', async () => {
  const code = `
    const { disk } = await import(${JSON.stringify(join(import.meta.dir, 'disk.ts'))}), { createStore } = await import(${JSON.stringify(join(import.meta.dir, 'store.ts'))})
    const { letteringOf } = await import(${JSON.stringify(join(import.meta.dir, 'lettering/store.ts'))}), { newComposition } = await import('@lab/lettering')
    const { open } = disk, store = createStore(${JSON.stringify(root)})
    await store.create('A', 'a')
    disk.open = async (path, ...how) => { if (path === ${JSON.stringify(join(root, 'a'))}) process.exit(7); return open(path, ...how) }
    await letteringOf({ store }).save('a', newComposition('uno', 'nano', {}), { author: 'd', message: 'x' })`
  expect(await Bun.spawn([process.execPath, '-e', code], { cwd: import.meta.dir }).exited).toBe(7)
  expect((await stat(join(root, 'a', 'lettering'))).isDirectory()).toBe(true)
  const seen = listen()
  expect(await put('a', 'uno')).toBe(200)
  const done = before(seen, 'a/lettering/history/uno/1.json')
  expect(['.', 'a', 'a/lettering', 'a/lettering/history'].filter((f) => !done.includes(f))).toEqual([])
})

all('a typeface that went to the trash and came back, or that another program made again, is in its place by a name that is new', async () => {
  let p = await lab.store.create('A', 'a')
  const save = async () => { const seen = listen(); p = await lab.store.save(p, { author: 'd', message: 'x' }); Object.assign(disk, real); return before(seen, `a/history/${p.rev}.json`) }
  // nothing is flushed twice while it is the same
  expect(await save()).toEqual([])
  await lab.store.recover((await lab.store.remove('a')).entry)
  expect([(await save()).includes('.'), await save()]).toEqual([true, []])
  // and what is inside is asked again: where the disk gives no birth time, a typeface erased and made again may have folders with the same numbers
  expect(await put('a', 'uno')).toBe(200)
  await lab.store.recover((await lab.store.remove('a')).entry)
  const seen = listen()
  expect([await put('a', 'dos'), before(seen, 'a/lettering/history/dos/1.json').includes('a')]).toEqual([200, true])
  Object.assign(disk, real)
  await cp(join(root, 'a'), join(root, 'copy'), { recursive: true })
  await rm(join(root, 'a'), { recursive: true })
  await rename(join(root, 'copy'), join(root, 'a'))
  expect([(await save()).includes('.'), await save()]).toEqual([true, []])
  // the same name and, in many disks, the same number
  for (let n = 0; n < 5; n++) {
    const seen = listen(), file = `a/new/${n}.json`
    await writeJson(join(root, file), { n })
    Object.assign(disk, real)
    expect(before(seen, file).includes('a')).toBe(true)
    await rm(join(root, 'a', 'new'), { recursive: true })
    await mkdir(join(root, 'a', 'new'))
  }
})

all('the projects folder itself, and what the lab makes above it, are flushed too, also after a failure; what others have above is not touched', async () => {
  // a place no lab has answered for
  roots.push((root = await mkdtemp(join(tmpdir(), 'fontlab-links-'))))
  let fail = true
  const own = createLab({ root: join(root, 'one', 'two') }), seen = listen((folder) => { if (folder === '.' && fail) throw eio() })
  try {
    expect(await own.store.create('A', 'a').catch((e) => e.code)).toBe('EIO')
    fail = false
    // what the refused one left holds the name
    const { id } = await own.store.create('A', 'a'), done = before(seen, `one/two/${id}/history/0.json`)
    expect([['.', 'one', 'one/two', `one/two/${id}`].filter((f) => !done.includes(f)), done.filter((f) => f.startsWith('..'))]).toEqual([[], []])
  } finally {
    await own.stop()
  }
})

all('where a folder cannot be flushed the lab saves, and asks for its name once; to read asks for nothing', async () => {
  const p = await lab.store.create('A', 'a')
  let asked = 0
  listen((folder) => { if (folder === 'a') asked++; throw Object.assign(new Error('EINVAL'), { code: 'EINVAL' }) })
  expect([await put('a', 'uno'), asked]).toEqual([200, 1])
  expect([await put('a', 'uno', 1), asked]).toEqual([200, 1])
  const seen = listen()
  await Promise.all([lab.store.list(), lab.store.get('a'), lab.store.history('a'), app.request('/api/projects/a/lettering/uno')])
  expect([seen, p.rev]).toEqual([[], 0])
  await Promise.all(Array.from({ length: 20 }, (_, n) => writeJson(join(root, 'a', 'many', `${n}.json`), { n }, true)))
  // twenty at once in a new folder: its name is flushed once
  expect(seen.filter((s) => s === 'a')).toEqual(['a'])
})
