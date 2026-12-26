/** check.ts as a process, the way CI starts it: its exit code, its arguments and the repository it reads, which is the one it is started in. run() is in check.test.ts. */
import { afterAll, beforeAll, expect, spyOn, test } from 'bun:test'
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { run } from './check'
import { decided, extracted, sample } from './fixture'
import { gitEnv } from './git.fixture'
import { extractAll } from './lib/inventory'
import { MEANT } from './lib/places'
import { onDisk, slash } from './lib/tree'
import { reconcile } from './reconcile'

const SAID = 'La fuente cambió mientras criabas: la camada se rehace.', WALK = 'docs/copy-audit/browser-walk'
const use = (name: string) => `export const ${name} = (stale: boolean) => {\n  if (stale) throw new Error(${JSON.stringify(SAID)})\n}\n`
const TWO = use('propose') + use('apply'), first = (await extracted(TWO, {})).rows[0].key
const propose = decided('breeding.propose.stale', 'No proposal was created.'), apply = decided('breeding.apply.stale', 'Nothing was applied.')
const KEPT = { [first]: propose, [`${first}~1`]: apply }, SWAPPED = { [first]: apply, [`${first}~1`]: propose }

// a repository that holds the sample and nothing else. The long name, where Windows gives a short one
const dir = realpathSync.native(mkdtempSync(join(tmpdir(), 'check-')))
const env = gitEnv(dir)
const git = (...args: string[]) => Bun.spawnSync(['git', '-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'core.autocrlf=false', ...args], { cwd: dir, env }).stdout.toString().trim()
const write = (files: Record<string, string>) => { for (const [file, text] of Object.entries(files)) { mkdirSync(dirname(join(dir, file)), { recursive: true }); writeFileSync(join(dir, file), text) } }
/** The files of the sample with these decisions, and the generated files that go with them. */
const repository = async (web: Record<string, unknown>) => {
  const walk = { [`${WALK}/rendered.json`]: '{"data":{},"rendered":[]}', [`${WALK}/unseen.json`]: JSON.stringify(Object.fromEntries(Object.keys(web).map((k) => [k, 'not-reached: a test']))) }
  const tree = sample(TWO, web, walk), now = await extractAll(tree)
  return { ...Object.fromEntries(tree.files.map((f) => [f, tree.read(f)])), ...now.outputs, ...(await reconcile(tree, now.rows)).outputs }
}
const check = (args: string[], cwd = dir) => start('check.ts', args, cwd)
const start = async (tool: string, args: string[], cwd = dir, more: Record<string, string> = {}) => {
  const ran = Bun.spawn([process.execPath, join(import.meta.dir, tool), ...args], { cwd, env: { ...env, ...more }, stdout: 'pipe', stderr: 'pipe' })
  const [out, err, code] = await Promise.all([new Response(ran.stdout).text(), new Response(ran.stderr).text(), ran.exited])
  return { code, said: out + err, last: out.trimEnd().split('\n').at(-1), problems: err.trimEnd().split('\n').filter(Boolean) }
}

let kept = '', swapped = ''
beforeAll(async () => {
  git('init', '-q', '-b', 'main')
  const commit = async (web: Record<string, unknown>) => {
    const files = await repository(web)
    write(files); git('add', '--', ...Object.keys(files)); git('commit', '-qm', 'x')
    return git('rev-parse', 'HEAD')
  }
  kept = await commit(KEPT); swapped = await commit(SWAPPED)
  // without --against the base would be this one, where nothing moved
  git('update-ref', 'refs/remotes/origin/main', swapped)
})
const made = [dir]
afterAll(() => made.forEach((d) => rmSync(d, { recursive: true, force: true, maxRetries: 5 })))
/** A folder of its own, and a repository if it is asked to be one. */
const folder = (files: Record<string, string> = {}, repo = true) => {
  const at = realpathSync.native(mkdtempSync(join(tmpdir(), 'check-')))
  made.push(at)
  for (const [file, text] of Object.entries(files)) { mkdirSync(dirname(join(at, file)), { recursive: true }); writeFileSync(join(at, file), text) }
  if (repo) Bun.spawnSync(['git', 'init', '-q', '-b', 'main'], { cwd: at, env })
  return at
}

test('a clean tree exits 0, from a folder inside it too, and a decision on another row than in the base given exits 1 and names the row', async () => {
  const [clean, moved] = await Promise.all([check(['--decisions', '--against', swapped], join(dir, 'apps/web')), check(['--decisions', '--against', kept])])
  expect([clean.code, clean.said]).toEqual([0, expect.stringContaining(`2 rows, compared with ${swapped.slice(0, 9)}: 0 errors`)])
  expect([moved.code, moved.said]).toEqual([1, expect.stringContaining(`apps/web/src/lib/sample.ts:2 in propose is another row's (${first})`)])
})

test('--decisions reads neither the walk nor the generated files; the whole check does', async () => {
  write({ [`${WALK}/reconciliation.md`]: 'old' })
  const [part, whole] = await Promise.all([check(['--decisions', '--against', swapped]), check(['--against', swapped])])
  expect(part.code).toBe(0)
  expect([whole.code, whole.said]).toEqual([1, expect.stringContaining(`${WALK}/reconciliation.md is out of date`)])
  write({ [`${WALK}/rendered.json`]: 'not JSON' })
  expect((await check(['--decisions', '--against', swapped])).code).toBe(0)
})

// in this process, to add to the list: run() with what it is given when started
test('the lines of MEANT are let through', async () => {
  const quiet = [spyOn(console, 'log').mockImplementation(() => {}), spyOn(console, 'error').mockImplementation(() => {})], had = MEANT.length
  const moved = () => run(['--decisions', '--against', kept], onDisk(slash(dir)))
  try {
    expect(await moved()).toBe(1)
    MEANT.push({ key: first, id: apply.id!, reason: 'a test' }, { key: `${first}~1`, id: propose.id!, reason: 'a test' })
    expect(await moved()).toBe(0)
  } finally { MEANT.splice(had); quiet.forEach((s) => s.mockRestore()) }
})

test('outside a repository, in a checkout with its own audit tools or in one that is not installed, it says so and stops', async () => {
  const outside = folder({}, false), other = folder({ 'scripts/copy-audit/check.ts': '' }), bare = folder({ 'package.json': '{"workspaces":["packages/*"]}' })
  const [a, b, c] = await Promise.all([outside, other, bare].map((cwd) => check(['--decisions'], cwd)))
  expect([a.code, a.said]).toEqual([2, expect.stringContaining('not in a git repository')])
  // the path as the tools write it, with `/`
  expect([b.code, b.said]).toEqual([2, expect.stringContaining(`${slash(other)}/scripts/copy-audit/check.ts`)])
  expect([c.code, c.said]).toEqual([2, expect.stringContaining('run bun install in')])
})

test('a git hook sets GIT_DIR: from a folder inside, the top is still the repository', async () => {
  const { code, said } = await start('check.ts', ['--decisions', '--against', swapped], join(dir, 'apps/web'), { GIT_DIR: join(dir, '.git') })
  expect([code, said]).toEqual([0, expect.stringContaining('2 rows')])
})

test('the other tools: the files of the repository, their own lexicon, and the lab only of their own checkout', async () => {
  const [findability, spanish, walk] = await Promise.all([start('findability.ts', ['--check']), start('spanish.ts', ['--check']), start('walk.ts', ['--list'])])
  expect(findability.said.replaceAll('\\', '/')).toContain(`${slash(dir)}/docs/copy-audit/`)
  expect(spanish.said).not.toContain('spanish-lexicon.json')
  // its totals count what it found, not what is wrong: the lexicon names files of this repository, which the small one lacks
  expect(spanish.problems.length).toBeGreaterThan(0)
  expect([spanish.code, spanish.last]).toEqual([1, `spanish.ts: failed, ${spanish.problems.length} problem${spanish.problems.length === 1 ? '' : 's'}`])
  expect([walk.code, walk.said]).toEqual([2, expect.stringContaining('runs the lab of its own checkout')])
})
