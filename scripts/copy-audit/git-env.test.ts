/** The tests that write with git, started as a git hook would start them: the hook's repository stays as it was. */
import { afterAll, expect, test } from 'bun:test'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { gitEnv } from './git.fixture'

const dir = mkdtempSync(join(tmpdir(), 'hook-')), env = gitEnv(dir), at = join(dir, '.git')
afterAll(() => rmSync(dir, { recursive: true, force: true, maxRetries: 5 }))
const git = (...args: string[]) => Bun.spawnSync(['git', '-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], { cwd: dir, env }).stdout.toString()
/** Everything a commit, a branch, a setting or `git add` would change. */
const state = () => [git('symbolic-ref', 'HEAD'), git('for-each-ref'), git('ls-files', '--stage'), git('count-objects', '-v'), readFileSync(join(at, 'config'), 'utf8')]

test('with the variables of a git hook set, the tests that commit, branch and merge write nothing into its repository', async () => {
  git('init', '-q', '-b', 'main'); writeFileSync(join(dir, 'kept.txt'), 'x\n'); git('add', '-A'); git('commit', '-qm', 'kept')
  const before = state()
  const hook = { GIT_DIR: at, GIT_WORK_TREE: dir, GIT_INDEX_FILE: join(at, 'index') }
  const ran = Bun.spawn([process.execPath, 'test', '--timeout', '60000', './scripts/copy-audit/settle.test.ts', './scripts/copy-audit/tree.test.ts'], { cwd: resolve(import.meta.dir, '../..'), env: { ...process.env, ...hook }, stdout: 'pipe', stderr: 'pipe' })
  const [said, code] = await Promise.all([new Response(ran.stderr).text(), ran.exited])
  expect(state()).toEqual(before)
  expect([code, said]).toEqual([0, expect.stringContaining(' 0 fail')])
}, 60_000)
