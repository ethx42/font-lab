import { afterEach, beforeAll, afterAll, expect, test } from 'bun:test'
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

test('documents are read and written here and nowhere else', async () => {
  // what these write can be made again: the files of a release and the exported pieces
  const others = ['disk.ts', 'history.ts', 'release.ts', 'lettering/tools.ts', 'ir.cli.ts'], found: string[] = [], asked: string[] = []
  for (const f of new Bun.Glob('**/*.ts').scanSync(import.meta.dir)) {
    const name = f.replaceAll('\\', '/')
    if (/\.(test|fixture)\.ts$/.test(name)) continue
    const code = await Bun.file(join(import.meta.dir, f)).text()
    // a file asked whether it is there and then read is cut at the size it had when asked
    if (/\w\.exists\(\)/.test(code)) asked.push(name)
    if (!others.includes(name) && /Bun\.write\(|Bun\.file\((?!\w+\)\.(type|exists\(\)))|\b(appendFile|writeFile|copyFile)\b/.test(code)) found.push(name)
  }
  expect([found, asked]).toEqual([[], []])
})
