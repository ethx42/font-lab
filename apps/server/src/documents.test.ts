import { afterAll, beforeAll, expect, spyOn, test } from 'bun:test'
import { appendFile, chmod, mkdir, mkdtemp, readdir, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { defsOf, type Project } from '@lab/engine'
import { newComposition } from '@lab/lettering'
import { createApp } from './app'
import { createLab } from './lab'
import { createStore, type Store } from './store'
import { letteringOf } from './lettering/store'

let root: string, store: Store
const at = (...p: string[]) => join(root, ...p)
const who = { author: 'designer', message: 'x' }
/** Every letter drawn: some 300 kB, which takes a while to write. */
const drawn = (p: Project): Project => {
  const d = Array.from({ length: 12 }, (_, i) => `M${i} 0C${i} 100 200 300 ${i} 400L300 ${i}Z`).join('')
  return { ...p, glyphEdits: Object.fromEntries(defsOf(p).filter((x) => x.category !== 'space').map((x) => [x.name, { drawing: { kind: 'outline' as const, masters: Object.fromEntries(p.masters.map((m) => [m.id, { d, adv: 500 }])) } }])) }
}
beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'fontlab-docs-'))
  store = createStore(root)
})
afterAll(() => rm(root, { recursive: true, force: true }))

test('whoever reads during a save finds the document before or the one after, never a part', async () => {
  let p = await store.save(drawn(await store.create('Grande', 'grande')), who), on = true
  const bad: string[] = [], see = async (what: string, look: () => Promise<boolean>) => { while (on) if (!(await look().catch(() => false))) bad.push(what) }
  const readers = [see('list', async () => (await store.list()).some((x) => x.id === 'grande')), see('get', async () => !!(await store.get('grande')).masters), see('history', async () => (await store.history('grande')).length > 1)]
  // its size changes with every save
  for (let i = 0; i < 40; i++) p = await store.save({ ...p, meta: { ...p.meta, description: 'x'.repeat((i * 37) % 480) } }, who)
  on = false
  await Promise.all(readers)
  expect([...new Set(bad)]).toEqual([])
}, 60_000)

test('a save counts from the moment the document is in its place: the list of the history can wait, and is made good', async () => {
  const warn = spyOn(console, 'warn').mockImplementation(() => {}), pieces = letteringOf({ store })
  try {
    const p = await store.create('Lista', 'lista'), c = await pieces.save('lista', newComposition('rotulo', 'nano', {}), who)
    // the line cannot be written: as if the lab stopped before it
    for (const folder of [at('lista', 'history'), at('lista', 'lettering', 'history', 'rotulo')]) {
      await rm(join(folder, 'index.jsonl'))
      await mkdir(join(folder, 'index.jsonl'))
    }
    expect((await store.save(p, { ...who, message: 'segunda' })).rev).toBe(1)
    expect((await pieces.save('lista', c, { ...who, message: 'otra' })).rev).toBe(2)
    expect((await store.history('lista')).map((e) => [e.rev, e.message])).toEqual([[1, 'segunda'], [0, 'Created']])
    expect((await pieces.history('lista', 'rotulo')).map((e) => [e.rev, e.message])).toEqual([[2, 'otra'], [1, 'x']])
  } finally {
    warn.mockRestore()
  }
})

test('a torn line, one glued to it and a repeated one do not take the history with them', async () => {
  let p = await store.create('Rota', 'rota')
  p = await store.save(p, { ...who, message: 'uno' })
  // the lab stopped in the middle of a line, and went on
  await appendFile(at('rota', 'history', 'index.jsonl'), '{"rev":2,"author":"desi')
  p = await store.save(p, { ...who, message: 'dos' })
  p = await store.save(p, { ...who, message: 'tres' })
  await appendFile(at('rota', 'history', 'index.jsonl'), `${JSON.stringify({ rev: 3, author: 'designer', message: 'tres, otra vez', at: p.updatedAt })}\nnull\n`)
  expect((await store.history('rota')).map((e) => [e.rev, e.message])).toEqual([[3, 'tres, otra vez'], [2, 'dos'], [1, 'uno'], [0, 'Created']])
})

test('a line that says less than a line should is taken from its save', async () => {
  const p = await store.create('Coja', 'coja')
  await store.save(p, { author: 'agent:x', message: 'uno' })
  await appendFile(at('coja', 'history', 'index.jsonl'), '{"rev":1}\n{"rev":1,"author":"designer","message":7,"at":"hoy"}\n')
  expect((await store.history('coja')).map((e) => [e.rev, e.author, e.message, e.at.length])).toEqual([[1, 'agent:x', 'uno', 24], [0, 'designer', 'Created', 24]])
})

test('a save that never reached the document is not in the history, and its number goes to the next one', async () => {
  const p = await store.create('Corta', 'corta'), pieces = letteringOf({ store }), c = await pieces.save('corta', newComposition('rotulo', 'nano', {}), who)
  // as the lab leaves it when it stops with the save kept and the document still the one before
  const left = { author: 'designer', message: 'perdida', at: p.updatedAt }
  for (const [folder, entry, body] of [[at('corta', 'history'), { rev: 1, ...left }, { project: p }], [at('corta', 'lettering', 'history', 'rotulo'), { rev: 2, ...left }, { composition: c }]] as const) {
    await Bun.write(join(folder, `${entry.rev}.json`), JSON.stringify({ ...entry, ...body }))
    await appendFile(join(folder, 'index.jsonl'), JSON.stringify(entry) + '\n')
  }
  const tops = async () => [(await store.history('corta')).map((e) => [e.rev, e.message]), (await pieces.history('corta', 'rotulo')).map((e) => [e.rev, e.message])]
  expect(await tops()).toEqual([[[0, 'Created']], [[1, 'x']]])
  await store.save(p, { ...who, message: 'buena' })
  await pieces.save('corta', c, { ...who, message: 'buena' })
  expect(await tops()).toEqual([[[1, 'buena'], [0, 'Created']], [[2, 'buena'], [1, 'x']]])
})

test('a list with lines missing is written again once, whole, and no save under way is left out of it', async () => {
  let p = await store.create('Larga', 'larga')
  for (let i = 0; i < 20; i++) p = await store.save(p, { ...who, message: `${i}` })
  const index = at('larga', 'history', 'index.jsonl'), revs = async () => (await Bun.file(index).text()).trim().split('\n').map((l) => JSON.parse(l).rev), upTo = (n: number) => Array.from({ length: n + 1 }, (_, i) => i)
  await rm(index)
  expect((await store.history('larga')).length).toBe(21)
  expect(await revs()).toEqual(upTo(20))
  const first = await stat(index)
  await store.history('larga')
  expect((await stat(index)).ino).toBe(first.ino)
  // asked for all the time while the list breaks and the saves go on
  for (let i = 0; i < 10; i++) {
    await appendFile(index, '{"torn\n')
    const asked = [store.history('larga'), store.history('larga')]
    p = await store.save(p, who)
    await Promise.all([...asked, store.history('larga')])
  }
  await store.history('larga')
  expect((await revs()).sort((a: number, b: number) => a - b)).toEqual(upTo(30))
})

test('a revision of which nothing can be read is said once in the console, and does not take the others with it', async () => {
  const warn = spyOn(console, 'warn').mockImplementation(() => {}), pieces = letteringOf({ store })
  try {
    let p = await store.create('Ilegible', 'ilegible'), c = await pieces.save('ilegible', newComposition('rotulo', 'nano', {}), who)
    for (let i = 0; i < 2; i++) p = await store.save(p, who), c = await pieces.save('ilegible', c, who)
    // one cut, one that reads well and says nothing
    for (const [folder, rev, text] of [[at('ilegible', 'history'), 1, '{"rev":1,"auth'], [at('ilegible', 'lettering', 'history', 'rotulo'), 2, '{}']] as const) {
      await Bun.write(join(folder, `${rev}.json`), text)
      await rm(join(folder, 'index.jsonl'))
    }
    for (let i = 0; i < 3; i++) expect([(await store.history('ilegible')).map((e) => e.rev), (await pieces.history('ilegible', 'rotulo')).map((e) => e.rev)]).toEqual([[2, 0], [3, 1]])
    expect(warn.mock.calls.length).toBe(2)
    // what cannot be made good is not a reason to write the list again at every look
    const index = at('ilegible', 'history', 'index.jsonl'), { ino } = await stat(index)
    await store.history('ilegible')
    expect((await stat(index)).ino).toBe(ino)
  } finally {
    warn.mockRestore()
  }
})

// Windows keeps who may read a file in its folder
test.skipIf(process.platform === 'win32')('a document keeps who may read it', async () => {
  const p = await store.create('Privada', 'privada'), mode = async () => ((await stat(at('privada', 'project.json'))).mode & 0o777).toString(8)
  for (const [m, i] of [[0o600, 0], [0o664, 1]] as const) {
    await chmod(at('privada', 'project.json'), m)
    await store.save({ ...p, rev: i }, who)
    expect(await mode()).toBe(m.toString(8))
  }
})

// Windows says it with another code, and root may write anything
test.skipIf(process.platform === 'win32' || process.getuid?.() === 0)('a document locked by its owner is not replaced', async () => {
  const p = await store.create('Cerrada', 'cerrada')
  await chmod(at('cerrada', 'project.json'), 0o444)
  expect(await store.save(p, who).catch((e) => e.code)).toBe('EACCES')
  expect([(await store.get('cerrada')).rev, (await store.history('cerrada')).length]).toEqual([0, 1])
})

/** The same function in a process that may not write more than some 100 kB in a file, as a disk that fills up half way. */
const short = async (code: string) => {
  const p = Bun.spawn(['bash', '-c', 'ulimit -f 100; exec "$0" "$@"', process.execPath, '-e', `const { createStore } = await import(${JSON.stringify(join(import.meta.dir, 'store.ts'))}); const store = createStore(${JSON.stringify(root)}); ${code}`], { stdout: 'pipe', stderr: 'pipe' })
  return (await new Response(p.stdout).text()).trim()
}
// only where the limit of a process is known to end in an error and not in its death
test.skipIf(process.platform !== 'linux')('a disk with no room left leaves what there was: a typeface in the trash, and the proposals', async () => {
  const p = await store.save(drawn(await store.create('Llena', 'llena')), who)
  for (let i = 0; i < 3; i++) await store.propose('llena', { author: 'agent', title: `${i}`, rationale: 'x'.repeat(30_000), patch: {} })
  expect(await short(`await store.propose('llena', { author: 'agent', title: 'y', rationale: 'x'.repeat(30_000), patch: {} }).then(() => console.log('done'), (e) => console.log(e.code))`)).toBe('EFBIG')
  expect((await store.proposals('llena')).map((x) => x.title)).toEqual(['0', '1', '2'])

  const { entry } = await store.remove('llena')
  await store.create('Otra', 'llena')
  // it comes back under another id, so everything inside is written again
  expect(await short(`await store.recover(${JSON.stringify(entry)}).then(() => console.log('done'), (e) => console.log(e.code))`)).toBe('EFBIG')
  expect((await store.trashed()).map((e) => [e.entry, e.rev])).toEqual([[entry, p.rev]])
  const back = await store.recover(entry)
  expect([back.id, back.rev, Object.keys(back.glyphEdits).length]).toEqual(['llena-2', p.rev, Object.keys(p.glyphEdits).length])
  expect((await readdir(root, { recursive: true })).filter((f) => f.endsWith('.tmp'))).toEqual([])
}, 60_000)

test('what a stop leaves half written is not a project, a piece nor a save', async () => {
  const p = await store.create('Resto', 'resto'), pieces = letteringOf({ store })
  await pieces.save('resto', newComposition('uno', 'nano', {}), who)
  for (const f of [['project.json'], ['history', '1.json'], ['lettering', 'uno.json'], ['lettering', 'dos.json'], ['lettering', 'history', 'uno', '2.json']]) await Bun.write(at('resto', ...f) + '.1a2b3c4d.tmp', '{"half')
  expect([(await store.get('resto')).rev, (await store.history('resto')).length, (await pieces.list('resto')).map((c) => c.name), (await pieces.history('resto', 'uno')).length]).toEqual([p.rev, 1, ['uno'], 1])
  const { entry } = await store.remove('resto')
  await store.create('Resto', 'resto')
  expect((await store.recover(entry)).id).toBe('resto-2')
})

/** A typeface and a piece with two saves each, asked for over HTTP. */
const served = async (dir: string, readOnly = false) => {
  const lab = createLab({ root: dir, readOnly }), app = createApp(lab, { readOnly }), pieces = letteringOf(lab)
  const ask = async (path: string, json?: unknown) => {
    const r = await app.request(path, json === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(json) })
    return [r.status, await r.json()] as [number, any]
  }
  const fill = async () => {
    const p = await lab.store.create('Servida', 'servida'), c = await pieces.save('servida', newComposition('rotulo', 'nano', {}), who)
    await lab.store.save(p, who)
    await pieces.save('servida', c, who)
  }
  return { lab, ask, fill }
}
const face = '/api/projects/servida', piece = '/api/projects/servida/lettering/rotulo'

// Today's answers, pinned on purpose: a sentence for a damaged revision is new text on screen and comes in a pull request of its own,
// which changes what this expects.
test('opening or restoring a damaged revision answers as it did before documents were written whole', async () => {
  const dir = await mkdtemp(join(root, 'danada-')), { lab, ask, fill } = await served(dir), error = spyOn(console, 'error').mockImplementation(() => {})
  try {
    await fill()
    const files = [join(dir, 'servida', 'history', '1.json'), join(dir, 'servida', 'lettering', 'history', 'rotulo', '1.json')]
    const asked = async (text: string) => {
      for (const f of files) await Bun.write(f, text)
      return [await ask(`${face}/history/1`), await ask(`${face}/restore`, { rev: 1 }), await ask(`${piece}/history/1`)]
    }
    const internal: [number, unknown] = [500, { error: 'Internal server error (see the server log)' }]
    for (const cut of ['{"rev":1,"auth', '']) expect(await asked(cut)).toEqual([internal, internal, internal])
    // one that reads well and says nothing is handed over as it is, and refused by whoever needs the project in it
    const [opened, restored, openedPiece] = await asked('{}')
    expect([opened, openedPiece, restored![0], restored![1].error.startsWith('invalid project: ')]).toEqual([[200, {}], [200, {}], 400, true])
    expect((await lab.store.get('servida')).rev).toBe(1)
  } finally {
    error.mockRestore()
    lab.stop()
  }
})

/** Every file under a folder, with what it holds and when it was last written. */
const tree = async (dir: string) =>
  Object.fromEntries(await Promise.all((await readdir(dir, { recursive: true })).sort().map(async (f) => {
    const s = await stat(join(dir, f))
    return [f, s.isDirectory() ? 'folder' : [s.size, s.mtimeMs, s.ino, await Bun.file(join(dir, f)).text()]] as const
  })))

test('a read-only lab gives the whole history of a bad list and writes nothing; one that is not read-only makes it good', async () => {
  const dir = await mkdtemp(join(root, 'lectura-')), writer = await served(dir), reader = await served(dir, true)
  try {
    await writer.fill()
    const lists = [join(dir, 'servida', 'history', 'index.jsonl'), join(dir, 'servida', 'lettering', 'history', 'rotulo', 'index.jsonl')]
    // a line torn, and one missing
    for (const f of lists) await Bun.write(f, `${(await Bun.file(f).text()).split('\n')[0]}\n{"torn`)
    const before = await tree(dir), revs = ([status, body]: [number, any]) => [status, status === 200 && body.map((e: { rev: number }) => e.rev)]
    const all = async (lab: typeof writer) => [revs(await lab.ask(`${face}/history`)), revs(await lab.ask(`${piece}/history`)), (await lab.ask('/api/tools/list_history', { projectId: 'servida', input: {} }))[0]]
    const whole = [[200, [1, 0]], [200, [2, 1]], 200]
    expect(await all(reader)).toEqual(whole)
    expect(await tree(dir)).toEqual(before)
    expect(await all(writer)).toEqual(whole)
    for (const f of lists) expect((await Bun.file(f).text()).trim().split('\n').map((l) => JSON.parse(l).rev).length).toBe(2)
  } finally {
    writer.lab.stop()
    reader.lab.stop()
  }
})
