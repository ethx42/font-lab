import { afterAll, beforeAll, expect, spyOn, test } from 'bun:test'
import { appendFile, chmod, mkdir, mkdtemp, readdir, rename, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { defsOf, type Project } from '@lab/engine'
import { newComposition } from '@lab/lettering'
import { createApp } from './app'
import { disk } from './disk'
import { createLab } from './lab'
import { takeId } from './live.fixture'
import { createStore, type Store } from './store'
import { encargoId } from './lettering/encargos'
import { letteringOf } from './lettering/store'
import { going, watchDisk, within } from './watch.fixture'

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

/** What it can take, all told: well before the 60 s of the runner, which would stop it without a word. */
const END = 50_000
/** Fewer reads of a kind than this, and its reader hardly ran. Seen: 172 at least, on Linux and on Windows; one for each save that is required is far below. */
const READS = 40
test('whoever reads during a save finds the document before or the one after, never a part', async () => {
  const watch = watchDisk(), { past } = watch, left = () => END - past()
  const why = (e: any) => `${e?.code ?? e?.name}: ${e?.message}`, bad = new Map<string, number>(), done = { list: 0, get: 0, history: 0 }
  const count = (what: string) => void bad.set(what, (bad.get(what) ?? 0) + 1)
  const asked = new Map<string, number>()
  const readersOn = going()
  let saves = 0, first = 0, last = 0, slowest = { from: 0, to: 0 }, readers: Promise<void>[] = []
  const see = async (what: keyof typeof done, look: () => Promise<boolean>) => {
    while (readersOn.on) {
      asked.set(what, past())
      const said = await look().then((ok) => (ok ? '' : 'an answer that is not whole'), why)
      done[what]++
      if (said) count(`${what}: ${said}`)
    }
    asked.delete(what)
  }
  try {
    let p = await within(left(), 'the first save', store.create('Grande', 'grande').then((made) => store.save(drawn(made), who)))
    readers = [see('list', async () => (await store.list()).some((x) => x.id === 'grande')), see('get', async () => !!(await store.get('grande')).masters), see('history', async () => (await store.history('grande')).length > 1)]
    first = last = past()
    // its size changes with every save; some seconds of it, since a read meets a rename by chance
    for (; (saves < 40 || (past() - first < 3000 && saves < 1000)) && past() - first < 40_000; saves++) {
      const from = past()
      slowest = slowest.to ? slowest : { from, to: from }
      try {
        p = await within(left(), `save ${saves + 1}`, store.save({ ...p, meta: { ...p.meta, description: 'x'.repeat((saves * 37) % 480) } }, who))
      } finally {
        last = past()
        if (last - from > slowest.to - slowest.from) slowest = { from, to: last }
      }
    }
  } catch (e) {
    count(why(e))
  }
  // a save that fails must not leave them reading through the tests that follow, which move folders
  readersOn.off()
  await within(Math.min(left() + 2000, 25_000), 'the readers', Promise.all(readers)).catch((e) => count(why(e)))
  watch.restore()
  const waiting = [...[...asked].map(([what, since]) => `${what} for ${(past() - since).toFixed(0)} ms`), ...watch.waiting()]
  const facts = `${saves} saves in ${(last - first).toFixed(0)} ms, the slowest ${(slowest.to - slowest.from).toFixed(0)} ms (${watch.steps(slowest.from, slowest.to)}); reads ${JSON.stringify(done)}, failed ${JSON.stringify(Object.fromEntries(bad))}; ${watch.tries.renames} tries of a rename, refused ${JSON.stringify(watch.tries.refused)}; without an answer: ${waiting.join(', ') || 'nothing'}`
  console.log(`[measured] saves under steady reads: ${facts}`)
  const read = Object.values(done).every((n) => n >= READS) ? 'enough reads' : `too few reads: ${JSON.stringify(done)}`
  expect([Object.fromEntries(bad), saves >= 40 ? 'enough saves' : facts, read]).toEqual([{}, 'enough saves', 'enough reads'])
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

// What `main` lists for a line with a whole number of revision (run on ec07bf2): the line as it is written, whatever else it says or lacks.
const at0 = '2026-01-01T00:00:00.000Z'
const written = [
  { rev: 0, author: 'designer', message: 'Created', at: at0 },
  { rev: 1, author: null, message: 'm', at: at0 },
  { rev: 2, author: 'designer', message: null, at: at0 },
  { rev: 3, author: 'designer', message: 'm' },
  { rev: 4 },
  { rev: 5, author: 42, message: { a: 1 }, at: null, extra: true },
]
// These parse and say no revision: no list can place them. They stay in the file.
const nameless = ['null', '{}', '[]', '"x"', '5', '{"rev":"1","author":"d"}', '{"rev":1.5}']

test('a line with its number of revision is listed as it is written, and no line that parses is ever taken out of the list', async () => {
  let p = await store.create('Rara', 'rara')
  for (let i = 0; i < 5; i++) p = await store.save(p, who)
  const index = at('rara', 'history', 'index.jsonl'), lines = [...written.map((e) => JSON.stringify(e)), ...nameless]
  await Bun.write(index, lines.join('\n') + '\n')
  expect(await store.history('rara')).toEqual([...written].reverse() as never)
  expect(await Bun.file(index).text()).toBe(lines.join('\n') + '\n')
  // a torn line has the list written again: the torn one goes, and only that one
  await appendFile(index, '{"rev":5,"au')
  expect(await store.history('rara')).toEqual([...written].reverse() as never)
  expect((await Bun.file(index).text()).trim().split('\n').sort()).toEqual([...lines].sort())
})

test('a save with no author or no message, which PUT accepts, stays in the history, and comes from its save when the line is gone', async () => {
  const dir = await mkdtemp(join(root, 'nula-')), { lab, ask } = await served(dir)
  try {
    let p = await lab.store.create('Nula', 'nula')
    for (const meta of [{ author: null }, { message: null }]) {
      const [status, body] = await ask('/api/projects/nula', { project: p, ...meta }, 'PUT')
      expect(status).toBe(200)
      p = body
    }
    const told = async () => (await ask('/api/projects/nula/history'))[1].map((e: any) => [e.rev, e.author, e.message])
    const all = [[2, 'designer', null], [1, null, 'Edit'], [0, 'designer', 'Created']]
    expect(await told()).toEqual(all)
    await rm(join(dir, 'nula', 'history', 'index.jsonl'))
    expect(await told()).toEqual(all)
  } finally {
    await lab.stop()
  }
})

test('a save that says another revision than its name is not taken for that one', async () => {
  const warn = spyOn(console, 'warn').mockImplementation(() => {})
  try {
    let p = await store.create('Cambiada', 'cambiada')
    for (let i = 0; i < 2; i++) p = await store.save(p, who)
    const folder = at('cambiada', 'history'), [first, , last] = (await Bun.file(join(folder, 'index.jsonl')).text()).split('\n')
    await Bun.write(join(folder, '1.json'), await Bun.file(join(folder, '0.json')).text())
    await Bun.write(join(folder, 'index.jsonl'), `${first}\n${last}\n`)
    expect((await store.history('cambiada')).map((e) => e.rev)).toEqual([2, 0])
    expect(warn.mock.calls.length).toBe(1)
  } finally {
    warn.mockRestore()
  }
})

test('what a stop leaves of a save is not counted as that save', async () => {
  const warn = spyOn(console, 'warn').mockImplementation(() => {})
  try {
    let p = await store.create('Medias', 'medias')
    for (let i = 0; i < 2; i++) p = await store.save(p, who)
    const folder = at('medias', 'history'), [first, , last] = (await Bun.file(join(folder, 'index.jsonl')).text()).split('\n')
    await rename(join(folder, '1.json'), join(folder, '1.json.1a2b3c4d.tmp'))
    await Bun.write(join(folder, 'index.jsonl'), `${first}\n${last}\n`)
    expect((await store.history('medias')).map((e) => e.rev)).toEqual([2, 0])
    expect(warn.mock.calls).toEqual([])
    await rm(join(folder, '1.json.1a2b3c4d.tmp'))
  } finally {
    warn.mockRestore()
  }
})

// item 1
test('a folder where a document should be is no document, for every one who reads one', async () => {
  const lab = createLab({ root: at('carpetas') }), app = createApp(lab), pieces = letteringOf(lab), dir = (...p: string[]) => at('carpetas', ...p)
  const ask = async (path: string) => { const r = await app.request(path); return [r.status, await r.json()] }
  try {
    await lab.store.create('Ficha', 'ficha')
    const species = encargoId((await pieces.save('ficha', newComposition('rotulo', 'nano', {}), who)).source)
    for (const f of ['ficha/pair.json', 'ficha/proposals.json', 'ficha/lettering/proposals.json', 'ficha/lettering/otra.json', `_encargos/${species}.json`, 'sola/project.json']) await rm(dir(f), { force: true }), await mkdir(dir(f), { recursive: true })
    const face = '/api/projects/ficha', none = (what: string) => [404, { error: `${what} not found` }]
    expect(await Promise.all([ask(`${face}/proposals`), ask(`${face}/lettering/proposals`), ask(`${face}/lettering/otra`), ask('/api/projects/sola')])).toEqual([[200, []], [200, []], none('composition "otra"'), none('project "sola"')] as never)
    expect([(await lab.store.list()).map((p) => [p.id, p.pair]), (await pieces.list('ficha')).map((c) => c.name)]).toEqual([[['ficha', undefined]], ['rotulo']])
    expect(await pieces.encargos.list(species)).toEqual([])
  } finally {
    await lab.stop()
  }
})

test('a typeface or a piece without its history folder, or with its project alone, is saved and takes a proposal', async () => {
  const p = await store.create('Pelada', 'pelada'), pieces = letteringOf({ store }), c = await pieces.save('pelada', newComposition('rotulo', 'nano', {}), who)
  await rm(at('pelada', 'history'), { recursive: true })
  await rm(at('pelada', 'lettering', 'history'), { recursive: true })
  const saved = await store.save(p, who)
  expect([saved.rev, (await pieces.save('pelada', c, who)).rev]).toEqual([1, 2])
  await rm(at('pelada', 'history'), { recursive: true })
  const { id } = await store.propose('pelada', { author: 'agent', title: 't', rationale: 'r', patch: { meta: { description: 'agent' } } })
  expect((await store.resolve(id, 'accepted')).project?.rev).toBe(2)
  expect((await store.history('pelada')).map((e) => e.rev)).toEqual([2])

  await mkdir(at('sola'))
  await Bun.write(at('sola', 'project.json'), JSON.stringify({ ...saved, id: 'sola' }))
  const only = await store.propose('sola', { author: 'agent', title: 't', rationale: 'r', patch: { meta: { description: 'agent' } } })
  expect((await store.resolve(only.id, 'accepted')).project?.rev).toBe(2)
  expect((await store.save(await store.get('sola'), who)).rev).toBe(3)
  expect((await store.history('sola')).map((e) => e.rev)).toEqual([3, 2])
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
  await takeId(root, 'llena')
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
  await takeId(root, 'resto')
  expect((await store.recover(entry)).id).toBe('resto-2')
})

/** A typeface and a piece with two saves each, asked for over HTTP. */
const served = async (dir: string, readOnly = false) => {
  const lab = createLab({ root: dir, readOnly }), app = createApp(lab, { readOnly }), pieces = letteringOf(lab)
  const ask = async (path: string, json?: unknown, method = 'POST') => {
    const r = await app.request(path, json === undefined ? {} : { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(json) })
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
    // a folder where the save should be is no save, and a release file with a name too long for the system is not there
    for (const f of files) await rm(f), await mkdir(f)
    const none = (of: string) => [404, { error: `rev 1 of "${of}" not found` }]
    expect([await ask(`${face}/history/1`), await ask(`${face}/restore`, { rev: 1 }), await ask(`${piece}/history/1`)]).toEqual([none('servida'), none('servida'), none('rotulo')] as never)
    await mkdir(join(dir, 'servida', 'build'), { recursive: true })
    expect(await ask(`/files/servida/build/${'n'.repeat(300)}`)).toEqual([404, { error: 'file not found' }])
  } finally {
    error.mockRestore()
    await lab.stop()
  }
})

test('an app that is read-only over a lab that is not gives the whole history of a bad list and writes nothing', async () => {
  const dir = await mkdtemp(join(root, 'demo-')), writer = await served(dir), demo = createApp(writer.lab, { readOnly: true })
  try {
    await writer.fill()
    const lists = [join(dir, 'servida', 'history', 'index.jsonl'), join(dir, 'servida', 'lettering', 'history', 'rotulo', 'index.jsonl')]
    for (const f of lists) await Bun.write(f, `${(await Bun.file(f).text()).split('\n')[0]}\n{"torn`)
    const before = await tree(dir), revs = async (path: string) => (await (await demo.request(path)).json()).map((e: { rev: number }) => e.rev)
    const tool = () => demo.request('/api/tools/list_history', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ projectId: 'servida', input: {} }) })
    expect([await revs(`${face}/history`), await revs(`${piece}/history`), (await tool()).status]).toEqual([[1, 0], [2, 1], 200])
    // nor could it: what it is given has nothing that writes, whatever route is added to it
    const { reader } = writer.lab, pieces = letteringOf({ store: reader }), no = (p: Promise<unknown>) => p.then(() => 'written', (e) => e.status), drawn = await reader.get('servida'), c = await pieces.get('servida', 'rotulo')
    expect(await Promise.all([
      no(reader.save(drawn, who)), no(reader.update('servida', (p) => p, who)), no(reader.create('Otra')), no(reader.restore('servida', 0)), no(reader.remove('servida')), no(reader.recover('x')), no(reader.erase('x')),
      no(reader.propose('servida', { author: 'a', title: 't', rationale: 'r', patch: { meta: {} } })), no(reader.resolve('servida~1', 'rejected')), no(reader.applyUndrawn('servida', {}, who)), no(reader.createItalic('servida')), no(reader.link('servida', 'servida')),
      no(pieces.save('servida', c, who)), no(pieces.update('servida', 'rotulo', () => c, who)), no(pieces.propose('servida', { author: 'a', title: 't', rationale: 'r', composition: c })), no(pieces.resolve('servida~L1', 'rejected')), no(pieces.encargos.mark('organico', 'a', 'descartado')),
    ])).toEqual(Array(17).fill(403) as never)
    expect(await tree(dir)).toEqual(before)
    // the lab under it goes on making its lists good
    expect((await writer.ask(`${face}/history`))[1].length).toBe(2)
    expect(await tree(dir)).not.toEqual(before)
  } finally {
    await writer.lab.stop()
  }
})

test('an app over a read-only lab is read-only, whatever it is told', async () => {
  const dir = await mkdtemp(join(root, 'cerrado-')), lab = createLab({ root: dir, readOnly: true })
  try {
    expect(await lab.store.create('No').catch((e) => e.status)).toBe(403)
    for (const app of [createApp(lab), createApp(lab, { readOnly: false })]) expect((await (await app.request('/api/health')).json()).readOnly).toBe(true)
  } finally {
    await lab.stop()
  }
})

/** Every file under a folder, with what it holds and when it was last written. */
const tree = async (dir: string) =>
  Object.fromEntries(await Promise.all((await readdir(dir, { recursive: true })).sort().map(async (f) => {
    const s = await stat(join(dir, f))
    return [f, s.isDirectory() ? 'folder' : [s.size, s.mtimeMs, s.ino, await Bun.file(join(dir, f)).text()]] as const
  })))

test('a lab told by its environment that it is read-only writes nothing either', async () => {
  const dir = await mkdtemp(join(root, 'entorno-')), writer = await served(dir)
  try {
    await writer.fill()
    for (const f of [join(dir, 'servida', 'history', 'index.jsonl'), join(dir, 'servida', 'lettering', 'history', 'rotulo', 'index.jsonl')]) await Bun.write(f, '{"torn')
    const before = await tree(dir)
    // the start of a real server: nothing but the environment says it
    const code = `const { createLab } = await import(${JSON.stringify(join(import.meta.dir, 'lab.ts'))}); const { createApp } = await import(${JSON.stringify(join(import.meta.dir, 'app.ts'))})
      const lab = createLab({ root: ${JSON.stringify(dir)} }), app = createApp(lab), get = async (p) => (await app.request(p)).json()
      console.log(JSON.stringify([(await get('/api/health')).readOnly, (await get('${face}/history')).length, (await get('${piece}/history')).length])); await lab.stop(); process.exit(0)`
    const p = Bun.spawn([process.execPath, '-e', code], { env: { ...process.env, FONTLAB_READONLY: '1' }, stdout: 'pipe', stderr: 'pipe' })
    expect((await new Response(p.stdout).text()).trim()).toBe('[true,2,2]')
    expect(await tree(dir)).toEqual(before)
  } finally {
    await writer.lab.stop()
  }
}, 30_000)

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
    await writer.lab.stop()
    await reader.lab.stop()
  }
})
