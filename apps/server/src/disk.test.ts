import { afterEach, beforeAll, afterAll, expect, spyOn, test } from 'bun:test'
import { readdirSync } from 'node:fs'
import { chmod, mkdir, mkdtemp, readFile, readdir, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { createApp } from './app'
import { createLab } from './lab'
import { letteringOf } from './lettering/store'
import { newComposition } from '@lab/lettering'
import { disk, erase, flush, move, readJson, readText, turns, writeJson, writeWhole } from './disk'

let root: string
const windows = process.platform === 'win32'
const real = { ...disk }, refusal = (code: string) => Object.assign(new Error(code), { code })
beforeAll(async () => { root = await mkdtemp(join(tmpdir(), 'fontlab-disk-')) })
afterEach(() => void Object.assign(disk, real))
afterAll(() => rm(root, { recursive: true, force: true }))

test('a file that another program holds is waited for', async () => {
  const f = join(root, 'a.json')
  await writeJson(f, { n: 1 })
  let tries = 0
  disk.rename = async (from, to) => { if (++tries < 4) throw refusal('EPERM'); return real.rename(from, to) }
  await writeJson(f, { n: 2 })
  expect([tries, await readJson(f)]).toEqual([4, { n: 2 }])
})

test('one that is never let go, or any other failure, leaves the document as it was and nothing beside it', async () => {
  const f = join(root, 'b.json')
  await writeJson(f, { n: 1 })
  for (const [code, atMost] of [['EBUSY', 9], ['EIO', 1]] as const) {
    let tries = 0
    disk.rename = async () => { tries++; throw refusal(code) }
    const t0 = performance.now()
    expect([await writeJson(f, { n: 2 }).catch((e) => e.code), tries]).toEqual([code, atMost])
    // the wait grows: what an antivirus needs, and not the same number of tries in a moment
    if (atMost > 1) expect(performance.now() - t0).toBeGreaterThan(2500)
  }
  expect([await readJson(f), (await readdir(root)).filter((x) => x.startsWith('b.'))]).toEqual([{ n: 1 }, ['b.json']])
})

test('no document is no answer; one that cannot be read is an error', async () => {
  await Bun.write(join(root, 'c.json'), '')
  expect([await readJson(join(root, 'none.json')), await readJson(join(root, 'c.json', 'x')), await readJson(join(root, 'c.json')).catch(() => 'error')]).toEqual([undefined, undefined, 'error'])
})

test('a read waits a moment for a file that another program wants for itself, and for nothing else', async () => {
  const f = join(root, 'd.json')
  await writeJson(f, { n: 1 })
  let once = 0
  disk.json = async (path) => { if (++once < 2) throw refusal('EBUSY'); return real.json(path) }
  expect([await readJson(f), once]).toEqual([{ n: 1 }, 2])
  // 150 ms in all, less what a clock may round. Whoever may not read it is told at once: a list does not wait for a folder without permission
  for (const [code, atMost, ms] of [['EBUSY', 5, 140], ['EPERM', 1, 0], ['EACCES', 1, 0], ['EIO', 1, 0]] as const) {
    let tries = 0
    disk.json = async () => { tries++; throw refusal(code) }
    const t0 = performance.now()
    expect([await readJson(f).catch((e) => e.code), tries]).toEqual([code, atMost])
    expect(performance.now() - t0).toBeGreaterThanOrEqual(ms)
    expect(performance.now() - t0).toBeLessThan(ms + 1000)
  }
  let tries = 0
  disk.json = async () => { tries++; throw refusal('ENOENT') }
  expect([await readJson(f), tries]).toEqual([undefined, 1])
}, 20_000)

test('a write makes the folders it lacks', async () => {
  await writeJson(join(root, 'no', 'such', 'e.json'), { n: 1 })
  expect(await readJson(join(root, 'no', 'such', 'e.json'))).toEqual({ n: 1 })
})

/** The folders told to wait for the disk, by name; `fail` is what opening or flushing one says. */
const folders = (fail: { open?: string; sync?: string } = {}) => {
  const seen: string[] = [], closed: string[] = []
  disk.open = (async (path: string, flags: string, mode?: number) => {
    const f = await real.open(path, flags, mode)
    if (!(await f.stat()).isDirectory()) return f
    if (fail.open) throw await f.close(), refusal(fail.open)
    const sync = f.sync.bind(f), close = f.close.bind(f)
    return Object.assign(f, { sync: async () => { seen.push(basename(path)); if (fail.sync) throw refusal(fail.sync); await sync() }, close: async () => { closed.push(basename(path)); await close() } })
  }) as never
  return { seen, closed }
}

test.skipIf(windows)('a folder the disk fails to keep is told to whoever saves, before the document is touched; one that this disk cannot keep is not', async () => {
  const f = join(root, 'g', 'g.json')
  await writeJson(f, { n: 1 })
  for (const fail of [{ open: 'EIO' }, { open: 'EMFILE' }, { sync: 'EIO' }, { sync: 'ENOSPC' }]) {
    const { seen, closed } = folders(fail)
    expect([fail, await flush(join(root, 'g')).catch((e) => e.code)]).toEqual([fail, Object.values(fail)[0]])
    expect(closed).toEqual(seen)
  }
  for (const fail of [...['EACCES', 'EPERM', 'EISDIR'].map((open) => ({ open })), ...['EINVAL', 'EBADF', 'ENOTSUP', 'EOPNOTSUPP', 'ENOSYS'].map((sync) => ({ sync }))]) {
    const { seen, closed } = folders(fail)
    expect([fail, await writeJson(f, { n: 1 }).catch((e) => e.code)]).toEqual([fail, undefined])
    expect(closed).toEqual(seen)
  }
  Object.assign(disk, real)
  const lab = createLab({ root: join(root, 'saves') })
  try {
    const p = await lab.store.create('Fallo', 'fallo')
    folders({ sync: 'EIO' })
    expect(await lab.store.save(p, { author: 'd', message: 'x' }).catch((e) => e.code)).toBe('EIO')
    Object.assign(disk, real)
    expect([(await lab.store.get('fallo')).rev, (await lab.store.history('fallo')).length]).toEqual([0, 1])
  } finally {
    await lab.stop()
  }
})

test.skipIf(windows)('a save is done once its document is in its place: a folder that cannot be flushed after it is said in the console, and one before it refuses the save', async () => {
  const lab = createLab({ root: join(root, 'after') }), app = createApp(lab, { readOnly: false }), told: string[] = [], pieces = letteringOf(lab)
  const warn = spyOn(console, 'warn').mockImplementation((...a) => void told.push(a.join(' '))), events: string[] = [], emit = lab.bus.emit.bind(lab.bus)
  const heard = spyOn(lab.bus, 'emit').mockImplementation(((type: never, data: never) => { events.push(type); return emit(type, data) }) as never)
  const broken = (name: string) => {
    disk.open = (async (path: string, flags: string, mode?: number) => {
      const f = await real.open(path, flags, mode)
      return basename(path) === name ? Object.assign(f, { sync: async () => { throw refusal('EIO') } }) : f
    }) as never
  }
  const put = (project: unknown) => app.request('/api/projects/tras', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ project, author: 'd', message: 'x' }) })
  try {
    const p = await lab.store.create('Tras', 'tras'), c = await pieces.save('tras', newComposition('rotulo', 'nano', {}), { author: 'd', message: 'x' })
    events.length = 0
    // the project's own folder, flushed after the document is in its place
    broken('tras')
    const saved = await put(p)
    expect([saved.status, (await lab.store.get('tras')).rev, (await lab.store.history('tras')).map((e) => e.rev), events]).toEqual([200, 1, [1, 0], ['project:updated']])
    expect([told.length, told[0]!.includes(join('tras', 'project.json')), told[0]!.includes('EIO')]).toEqual([1, true, true])
    // and whoever saved goes on from there
    expect((await put(await lab.store.get('tras'))).status).toBe(200)
    broken('lettering')
    expect((await pieces.save('tras', c, { author: 'd', message: 'x' })).rev).toBe(2)
    expect([(await pieces.history('tras', 'rotulo')).map((e) => e.rev), events.at(-1)]).toEqual([[2, 1], 'lettering:updated'])
    // the save itself, before the document: nothing has changed, and it is refused
    events.length = told.length = 0
    broken('history')
    expect([(await put(await lab.store.get('tras'))).status, (await lab.store.get('tras')).rev, (await lab.store.history('tras')).length, events, told.filter((t) => t.includes('is written'))]).toEqual([500, 2, 3, [], []])
  } finally {
    warn.mockRestore()
    heard.mockRestore()
    await lab.stop()
  }
})

test.skipIf(windows)('every folder that is made is kept by the one above it', async () => {
  let { seen } = folders()
  await writeJson(join(root, 'one', 'two', 'three', 'h.json'), { n: 1 })
  expect(seen).toEqual(['two', 'one', basename(root), 'three'])
  const lab = createLab({ root: join(root, 'chain') })
  try {
    // what each of them makes, asked of the real writers
    const made = async (fn: () => Promise<unknown>) => { ({ seen } = folders()); await fn(); return new Set(seen) }
    const pieces = letteringOf(lab), c = newComposition('rotulo', 'ñandú', { source: { kind: 'liquid' } }), by = { author: 'a', title: 't', rationale: 'r' }
    expect(await made(() => lab.store.create('Uno', 'uno'))).toEqual(new Set([basename(root), 'chain', 'uno', 'history']))
    expect(await made(() => pieces.propose('uno', { ...by, composition: c }))).toEqual(new Set(['uno', 'lettering']))
    expect((await made(() => pieces.save('uno', c, { author: 'd', message: 'x' }))).has('history')).toBe(true)
    expect((await made(() => lab.store.remove('uno'))).has('chain')).toBe(true)
  } finally {
    await lab.stop()
  }
})

// Windows keeps who may read a file in its folder
test.skipIf(windows)('the file that takes the place of a private document was never open to more people than that one', async () => {
  const f = join(root, 'i.json'), asked: (number | undefined)[] = [], born: number[] = []
  disk.open = (async (path: string, flags: string, mode?: number) => {
    const h = await real.open(path, flags, mode)
    if (flags === 'wx') asked.push(mode), born.push((await h.stat()).mode & 0o777)
    return h
  }) as never
  await writeJson(f, { n: 1 })
  // a new one is as any other file of this system
  await Bun.write(join(root, 'plain'), 'x')
  expect((await stat(f)).mode & 0o777).toBe((await stat(join(root, 'plain'))).mode & 0o777)
  for (const mode of [0o600, 0o640]) {
    await chmod(f, mode)
    await writeJson(f, { n: 2 })
    expect([asked.at(-1), born.at(-1)! & ~mode, (await stat(f)).mode & 0o777]).toEqual([mode, 0, mode])
  }
})

// only Linux lists what a process has open
test.skipIf(process.platform !== 'linux')('hundreds of writes leave no file open', async () => {
  const f = join(root, 'f.json'), open = () => readdirSync('/proc/self/fd').length
  await writeJson(f, { n: 0 })
  const before = open()
  for (let i = 0; i < 300; i++) await writeJson(f, { n: i })
  expect(open() - before).toBeLessThan(20)
}, 30_000)

/**
 * The ways a file of the server could write a document past `disk.ts`, or read one that is being written.
 * `rm` is let be: the trash and the releases empty their own folders with it.
 * Told by the text, so not caught: a name put together while running (`fs['write' + 'File']`), another program or
 * library that writes, `open` with its flags in a variable or on another line, a handle it did not open itself, a name given by an import (`import { cp as put }` is seen, `const { cp } = fs` is not), and a file made elsewhere and moved into place.
 */
const PAST_DISK = [
  /\bBun\s*\??\.\s*write\b/, /\bBun\s*\[/, /\{[^{}]*\bwrite\b[^{}]*\}\s*=\s*Bun\b/, /=\s*Bun\b(?!\s*[.([])/, /import\s*\{[^}]*\b(write|file)\b[^}]*\}\s*from\s*['"]bun['"]/,
  /\bBun\s*\.\s*file\((?!\w+\)\.(type|exists\(\)))/, /\b(appendFile|writeFile|copyFile|truncate|cp)Sync\b/, /\b(appendFile|writeFile|copyFile|writeSync|writevSync|createWriteStream)\b/,
  /\bopen(Sync)?\(.*,\s*['"`]([aw]|rs?\+)/, /\breadFile(Sync)?\b/, /\.\s*(cp|truncate)(Sync)?\(/, /\bmkdir(Sync)?\b/, /\.writer\(/, /import\s*\{[^}]*\b(cp|truncate|open|openSync|rename|renameSync|unlink|unlinkSync)\b[^}]*\}\s*from\s*['"](node:)?fs/,
  /\b(createReadStream|openAsBlob|openSync|renameSync|unlinkSync)\b/, /\bdisk\??\.\w/,
]
const writes = (code: string) => PAST_DISK.some((way) => way.test(code))
/** The files that may, and why. */
const EXEMPT: Record<string, string> = {
  'disk.ts': 'it is the one writer and the one reader',
  'history.ts': 'reads the list of the history as text, and adds its line through disk.append',
  'release.ts': 'the files of a release, which are made again',
  'lettering/tools.ts': 'the exported pieces and their folder, which are made again',
  'ir.cli.ts': 'writes to its standard output',
}

test('the ways of writing past disk.ts are told apart from the rest', () => {
  const caught = [
    'Bun.write(p, x)', 'const w = Bun.write', 'Bun?.write(p, x)', "Bun['write'](p, x)", 'const { write } = Bun', 'const B = Bun', "import { write } from 'bun'",
    'writeFileSync(p, x)', 'appendFileSync(p, x)', 'copyFileSync(a, b)', 'fs.writeFileSync(p, x)', 'fs.promises.writeFile(p, x)', 'await fsp.appendFile(p, x)',
    'createWriteStream(p)', 'writeSync(fd, x)', "await open(p, 'w')", "openSync(p, 'a')", 'Bun.file(p).writer()', 'await mkdir(dir, { recursive: true })', "import { cp } from 'node:fs/promises'",
    "import { writeFile as put } from 'node:fs/promises'", 'await Bun.file(p).json()',
    "await open(file(id), 'w')", "open(join(dir(id), 'x'), 'r+')", 'await fsp.cp(a, b)', 'fs.promises.truncate(p)', "await readFile(p, 'utf8')", 'readFileSync(p)', 'Bun\n  .file(p).json()',
    'createReadStream(p)', 'openSync(p)', 'await openAsBlob(p)', "import { open } from 'node:fs/promises'", "import { readdir, rename } from 'node:fs/promises'", 'await disk.read(p)', 'disk.rename(a, b)',
  ]
  const let_be = ['await writeJson(file(id), all)', 'await writeWhole(path, text)', 'await makeFolder(bin)', 'const write = async (p) => p', "await open(file(id), 'r')", 'return write(made, meta)', 'Bun.file(full).type', 'await Bun.sleep(10)', "open(path, 'r')", 'process.stdout.write(x)']
  expect([caught.filter((c) => !writes(c)), let_be.filter(writes)]).toEqual([[], []])
})

test('documents are read and written here and nowhere else', async () => {
  const found: string[] = [], asked: string[] = []
  for (const f of new Bun.Glob('**/*.ts').scanSync(import.meta.dir)) {
    const name = f.replaceAll('\\', '/')
    if (/\.(test|fixture)\.ts$/.test(name)) continue
    const code = await Bun.file(join(import.meta.dir, f)).text()
    // a file asked whether it is there and then read is cut at the size it had when asked
    if (/\w\.exists\(\)/.test(code)) asked.push(name)
    if (!(name in EXEMPT) && writes(code)) found.push(name)
  }
  expect([found, asked]).toEqual([[], []])
  // nor here, where only Windows would notice: it answers before it closes the file
  expect(await Bun.file(join(import.meta.dir, 'disk.ts')).text()).not.toMatch(/\bBun\s*\.\s*file\((?!\))/)
})

test('the list of a history, which is not a document, is read in its turn; reads do not wait for each other, nor a folder for one whose name goes on', async () => {
  const list = join(root, 'j', 'index.jsonl'), beside = join(root, 'j-otra', 'k.json'), steps: string[] = [], slow = Promise.withResolvers<void>()
  await writeWhole(list, 'uno\n')
  await writeJson(beside, { n: 1 })
  disk.read = async (path) => { if (path === list) steps.push('open'), await slow.promise; return real.read(path) }
  disk.rename = async (from, to) => { steps.push('place'); await real.rename(from, to) }
  const reads = [readText(list), readText(list)], write = writeWhole(list, 'dos\n')
  // the write has asked for its turn: what it has not done it is waiting for
  while (!turns.moves.size) await Bun.sleep(1)
  expect(steps).toEqual(['open', 'open'])
  slow.resolve()
  expect([...(await Promise.all(reads)), await write, await readText(list)]).toEqual(['uno\n', 'uno\n', undefined, 'dos\n'])
  // `j` is moved while something of `j-otra` is being read
  const held = Promise.withResolvers<void>()
  disk.json = async (path) => { await held.promise; return real.json(path) }
  const reading = readJson(beside)
  await move(join(root, 'j'), join(root, 'j-2'))
  held.resolve()
  expect(await reading).toEqual({ n: 1 })
})

/** Another program that has a file of `dir` open, for `ms`. SQLite opens it as most do in Windows: nobody may take it away meanwhile. */
const holder = async (dir: string, ms: number) => {
  await Bun.write(join(dir, 'a', 'otra.ttf'), 'x')
  const p = Bun.spawn([process.execPath, '-e', `const db = new (require('bun:sqlite').Database)(process.argv[1]); db.run('BEGIN EXCLUSIVE'); console.log('open'); setTimeout(() => process.exit(0), ${ms})`, join(dir, 'a', 'abierta.db')], { stdout: 'pipe', stderr: 'inherit' })
  await p.stdout.getReader().read()
  return p
}
test('a folder with a file that another program has open for a moment goes', async () => {
  const dir = join(root, 'abierta'), p = await holder(dir, 600)
  try {
    await erase(dir)
    expect(await readdir(root)).not.toContain('abierta')
  } finally { p.kill(9); await p.exited }
}, 20_000)

// the other systems take away a file that is open
test.skipIf(!windows)('and one that is not let go is told, with the file that refused; the rest is gone', async () => {
  const dir = join(root, 'tomada'), p = await holder(dir, 60_000)
  try {
    expect(await erase(dir).then(() => 'gone', (e) => e)).toMatchObject({ code: 'EBUSY', writing: join(dir, 'a', 'abierta.db') })
    expect(await readdir(join(dir, 'a'))).not.toContain('otra.ttf')
  } finally { p.kill(9); await p.exited }
  await erase(dir)
}, 30_000)

test('what Windows does not let go is asked for again, for a while; the other systems, and any other failure, are believed at once', async () => {
  const was = Object.getOwnPropertyDescriptor(process, 'platform')!, dir = join(root, 'sorda'), on = (value: string) => Object.defineProperty(process, 'platform', { ...was, value })
  /** How many times it was tried, and how it ended. Each try asks twice, before and after going one by one. */
  const tried = async (code: string, refusals: number) => {
    let asked = 0
    disk.rm = (async () => { if (asked++ < refusals * 2) throw refusal(code) }) as typeof disk.rm
    const t = performance.now(), end = await erase(dir).then(() => 'gone', (e) => [e.code, e.writing])
    return { asked, end, ms: performance.now() - t }
  }
  try {
    on('win32')
    for (const code of ['EBUSY', 'EPERM', 'ENOTEMPTY', 'EACCES']) expect(await tried(code, 3)).toMatchObject({ asked: 7, end: 'gone' })
    const never = await tried('EBUSY', Infinity)
    expect(never).toMatchObject({ asked: 18, end: ['EBUSY', dir] })
    expect(never.ms).toBeWithin(2000, 10_000)
    expect(await tried('EIO', Infinity)).toMatchObject({ asked: 1, end: ['EIO', dir] })
    on('linux')
    expect(await tried('EPERM', Infinity)).toMatchObject({ asked: 2, end: ['EPERM', dir] })
  } finally { Object.defineProperty(process, 'platform', was) }
}, 30_000)

test('nobody asks Bun to try again: it takes `maxRetries` and does nothing with it, so what is held is refused at once. `erase` is what waits', async () => {
  const repo = join(import.meta.dir, '../../..'), asking: string[] = []
  // the name in any code: with its value, by itself, given later or by a string. A comment, or a sentence between ` as in the name of this test, may say it
  const asks = (text: string) => new RegExp('(?<![\\w`])max' + 'Retries(?![\\w`])').test(text)
  for (const code of ['x: 5', "x': 5", ', y }', ' }', ' = 5']) expect(asks(`rm(p, { ${code.startsWith("x'") ? "'" : ''}${'max' + 'Retries'}${code.replace(/^x/, '')}`)).toBe(true)
  for (const top of ['apps', 'packages', 'scripts']) for await (const f of new Bun.Glob('**/*.{ts,tsx}').scan(join(repo, top)))
    if (!f.includes('node_modules') && asks(await readFile(join(repo, top, f), 'utf8'))) asking.push(join(top, f))
  expect(asking).toEqual([])
})

test('two that erase the same folder at once: what the other took away first is no failure', async () => {
  for (let round = 0; round < 40; round++) {
    const dir = join(root, `juntos-${round}`)
    await Promise.all(Array.from({ length: 12 }, (_, i) => mkdir(join(dir, `${i}`, 'dentro'), { recursive: true })))
    // the whole at once is refused, so each goes entry by entry
    let refused = 0
    disk.rm = (async (path: string, how: object) => { if (++refused <= 4) throw refusal('ENOTEMPTY'); return real.rm(path, how) }) as typeof disk.rm
    expect(await Promise.all(Array.from({ length: 4 }, () => erase(dir).then(() => 'gone', (e) => `${e.code} ${e.message}`)))).toEqual(Array(4).fill('gone'))
    expect(await stat(dir).catch((e) => e.code)).toBe('ENOENT')
  }
})
