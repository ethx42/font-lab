import { afterAll, expect, test } from 'bun:test'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { mergeBase } from './check'
import { atRevision, onDisk } from './lib/tree'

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
