import { afterEach, beforeAll, afterAll, expect, test } from 'bun:test'
import { readdirSync } from 'node:fs'
import { mkdtemp, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { disk, readJson, writeJson } from './disk'

let root: string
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
    expect([await writeJson(f, { n: 2 }).catch((e) => e.code), tries]).toEqual([code, atMost])
  }
  expect([await readJson(f), (await readdir(root)).filter((x) => x.startsWith('b.'))]).toEqual([{ n: 1 }, ['b.json']])
})

test('no document is no answer; one that cannot be read is an error', async () => {
  await Bun.write(join(root, 'c.json'), '')
  expect([await readJson(join(root, 'none.json')), await readJson(join(root, 'c.json', 'x')), await readJson(join(root, 'c.json')).catch(() => 'error')]).toEqual([undefined, undefined, 'error'])
})

test('a read that meets a file another program holds is waited for, and only that', async () => {
  const f = join(root, 'd.json')
  await writeJson(f, { n: 1 })
  for (const code of ['EBUSY', 'EPERM']) {
    let tries = 0
    disk.json = async (path) => { if (++tries < 2) throw refusal(code); return real.json(path) }
    expect([await readJson(f), tries]).toEqual([{ n: 1 }, 2])
  }
  // one never let go is told after the same wait as a write; anything else at once
  for (const [code, atMost] of [['EBUSY', 9], ['EACCES', 1], ['EIO', 1]] as const) {
    let tries = 0
    disk.json = async () => { tries++; throw refusal(code) }
    expect([await readJson(f).catch((e) => e.code), tries]).toEqual([code, atMost])
  }
  let tries = 0
  disk.json = async () => { tries++; throw refusal('ENOENT') }
  expect([await readJson(f), tries]).toEqual([undefined, 1])
}, 20_000)

test('a write makes the folders it lacks', async () => {
  await writeJson(join(root, 'no', 'such', 'e.json'), { n: 1 })
  expect(await readJson(join(root, 'no', 'such', 'e.json'))).toEqual({ n: 1 })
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
 * Told by the text, so not caught: a name put together while running (`fs['write' + 'File']`), another program or
 * library that writes, `open` with its flags in a variable, and a file made elsewhere and moved into place.
 */
const PAST_DISK = [
  /\bBun\s*\??\.\s*write\b/, /\bBun\s*\[/, /\{[^{}]*\bwrite\b[^{}]*\}\s*=\s*Bun\b/, /=\s*Bun\b(?!\s*[.([])/, /import\s*\{[^}]*\b(write|file)\b[^}]*\}\s*from\s*['"]bun['"]/,
  /\bBun\.file\((?!\w+\)\.(type|exists\(\)))/, /\b(appendFile|writeFile|copyFile|truncate|cp)Sync\b/, /\b(appendFile|writeFile|copyFile|writeSync|writevSync|createWriteStream)\b/,
  /\bopen(Sync)?\([^()]*,\s*['"`][aw]/, /\.writer\(/, /import\s*\{[^}]*\b(cp|truncate)\b[^}]*\}\s*from\s*['"](node:)?fs/,
]
const writes = (code: string) => PAST_DISK.some((way) => way.test(code))
/** The files that may, and why. */
const EXEMPT: Record<string, string> = {
  'disk.ts': 'it is the one writer and the one reader',
  'history.ts': 'reads the list of the history as text, and adds its line through disk.append',
  'release.ts': 'the files of a release, which are made again',
  'lettering/tools.ts': 'the exported pieces, which are made again',
  'ir.cli.ts': 'writes to its standard output',
}

test('the ways of writing past disk.ts are told apart from the rest', () => {
  const caught = [
    'Bun.write(p, x)', 'const w = Bun.write', 'Bun?.write(p, x)', "Bun['write'](p, x)", 'const { write } = Bun', 'const B = Bun', "import { write } from 'bun'",
    'writeFileSync(p, x)', 'appendFileSync(p, x)', 'copyFileSync(a, b)', 'fs.writeFileSync(p, x)', 'fs.promises.writeFile(p, x)', 'await fsp.appendFile(p, x)',
    'createWriteStream(p)', 'writeSync(fd, x)', "await open(p, 'w')", "openSync(p, 'a')", 'Bun.file(p).writer()', "import { cp } from 'node:fs/promises'",
    "import { writeFile as put } from 'node:fs/promises'", 'await Bun.file(p).json()',
  ]
  const let_be = ['await writeJson(file(id), all)', 'await writeWhole(path, text)', 'const write = async (p) => p', 'return write(made, meta)', 'Bun.file(full).type', 'await Bun.sleep(10)', "open(path, 'r')", 'process.stdout.write(x)']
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
})
