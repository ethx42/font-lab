import { afterAll, expect, test } from 'bun:test'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { mergeBase } from './check'
import { FILE, sample } from './fixture'
import { extractAll } from './lib/inventory'
import { atRevision, onDisk, slash } from './lib/tree'

const dir = mkdtempSync(join(tmpdir(), 'tree-')), env = { ...process.env, GIT_CONFIG_GLOBAL: join(dir, 'none'), GIT_CONFIG_NOSYSTEM: '1' }
afterAll(() => rmSync(dir, { recursive: true, force: true, maxRetries: 5 }))
const git = (...args: string[]) => Bun.spawnSync(['git', '-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'core.autocrlf=false', ...args], { cwd: dir, env }).stdout.toString().trim()
const commit = (body: string) => { writeFileSync(join(dir, 'package.json'), body); git('add', '-A'); git('commit', '-qm', 'x'); return git('rev-parse', 'HEAD') }

test('a tree reads LF without a mark, from the disk and from a commit; a file in conflict is one file; the base is where the branch left main', () => {
  git('init', '-q', '-b', 'main')
  const base = commit('\ufeff{\r\n "a": 1\r\n}\r\n')
  expect(mergeBase(dir)).toBeNull()
  // as an editor or a checkout on Windows leaves it: positions and texts would be others
  expect(onDisk(dir).read('package.json')).toBe('{\n "a": 1\n}\n')
  expect(atRevision('HEAD', dir).read('package.json')).toBe('{\n "a": 1\n}\n')

  git('checkout', '-q', '-b', 'other'); commit('other\n')
  git('checkout', '-q', 'main'); const main = commit('main\n')
  git('update-ref', 'refs/remotes/origin/main', main); git('checkout', '-q', 'other')
  expect(mergeBase(dir)).toBe(base)
  git('merge', 'main')
  expect(git('ls-files').split('\n')).toHaveLength(3)   // git lists each version
  expect(onDisk(dir).files).toEqual(['package.json'])
})

test('a commit is compiled with its own files and folders: the types are found, and a file only on the disk is not', async () => {
  const repo = join(dir, 'compiled'), at = (...args: string[]) => Bun.spawnSync(['git', '-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'core.autocrlf=false', ...args], { cwd: repo, env })
  const put = (file: string, body: string) => { mkdirSync(dirname(join(repo, file)), { recursive: true }); writeFileSync(join(repo, file), body) }
  // a text given to a function that takes one of a list is a key, and only the program knows; `later` is not written yet
  const takes = (name: string, keys: string) => `export const ${name} = (k: ${keys}) => k\n`
  const tree = sample("import { pick } from './pick'\nimport { other } from './later'\npick('uno')\nother('tres')\n", {}, { 'apps/web/src/lib/pick.ts': takes('pick', "'uno' | 'dos'") })
  for (const f of tree.files) put(f, tree.read(f))
  at('init', '-q', '-b', 'main'); at('add', '-A'); at('commit', '-qm', 'x')
  const read = async (of: 'disk' | 'commit') => { const e = await extractAll(of === 'disk' ? onDisk(slash(repo)) : atRevision('HEAD', slash(repo))); return { rows: e.rows.map((r) => [r.text, r.kind]), problems: e.problems } }
  const before = await read('disk')
  expect(await read('commit')).toEqual(before)
  // `pick` is a key; `later` is in no commit
  expect(before.problems.join(' ')).toContain('"tres"')
  expect(before.problems.join(' ')).not.toContain('"uno"')
  put('apps/web/src/lib/later.ts', takes('other', "'tres' | 'cuatro'"))
  expect(await read('commit')).toEqual(before)
  expect(await read('disk')).not.toEqual(before)
})
