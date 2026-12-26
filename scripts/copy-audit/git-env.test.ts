/** The tests that write with git, started as a git hook would start them: the hook's repository stays as it was. */
import { afterAll, expect, test } from 'bun:test'
import { closeSync, mkdtempSync, openSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { FILE_LIMIT_S, PRELOAD, TEST_LIMIT_MS } from '../test-limits'
import { gitEnv } from './git.fixture'

const dir = mkdtempSync(join(tmpdir(), 'hook-')), env = gitEnv(dir), at = join(dir, '.git')
afterAll(() => rmSync(dir, { recursive: true, force: true, maxRetries: 5 }))
const git = (...args: string[]) => Bun.spawnSync(['git', '-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], { cwd: dir, env }).stdout.toString()
// The child runs two whole test files, so what bounds it is what bounds a file, not what bounds one test. It is stopped a test's limit before
// that, which leaves time to say how long it ran and how far it came: before the runner's default, that is; a lower `--file-limit` stops first
const CHILD_LIMIT_MS = FILE_LIMIT_S * 1000 - TEST_LIMIT_MS
/** Everything a commit, a branch, a setting or `git add` would change. */
const state = () => [git('symbolic-ref', 'HEAD'), git('for-each-ref'), git('ls-files', '--stage'), git('count-objects', '-v'), readFileSync(join(at, 'config'), 'utf8')]

test('with the variables of a git hook set, the tests that commit, branch and merge write nothing into its repository', async () => {
  git('init', '-q', '-b', 'main'); writeFileSync(join(dir, 'kept.txt'), 'x\n'); git('add', '-A'); git('commit', '-qm', 'kept')
  const before = state()
  const hook = { GIT_DIR: at, GIT_WORK_TREE: dir, GIT_INDEX_FILE: join(at, 'index') }
  // to a file, not to a pipe: what it said can be read when it is stopped, whatever it started still holds. AGENT=0: with a line for each
  // test that passed, also when an agent runs this, so that what is read says how far it came
  const log = join(dir, 'said.log'), fd = openSync(log, 'w'), began = performance.now()
  const ran = Bun.spawn([process.execPath, 'test', '--timeout', String(TEST_LIMIT_MS), '--preload', PRELOAD, './scripts/copy-audit/settle.test.ts', './scripts/copy-audit/tree.test.ts'], { cwd: resolve(import.meta.dir, '../..'), env: { ...process.env, ...hook, AGENT: '0' }, stdio: ['ignore', fd, fd], timeout: CHILD_LIMIT_MS, killSignal: 'SIGKILL' })
  const code = await ran.exited, took = (performance.now() - began) / 1000
  closeSync(fd)
  const said = readFileSync(log, 'utf8')
  expect(state()).toEqual(before)
  expect([code, said], `the tests ran as a child for ${took.toFixed(1)} s (stopped at ${CHILD_LIMIT_MS / 1000} s); what they printed follows`).toEqual([0, expect.stringContaining(' 0 fail')])
}, FILE_LIMIT_S * 1000)
