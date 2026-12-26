/** check.ts as a process, the way CI starts it: its exit code, its arguments and what it takes from its own folder. run() is in check.test.ts. */
import { afterAll, beforeAll, expect, test } from 'bun:test'
import { appendFileSync, cpSync, mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { decided, extracted, sample } from './fixture'
import { extractAll } from './lib/inventory'
import { reconcile } from './reconcile'

const SAID = 'La fuente cambió mientras criabas: la camada se rehace.', WALK = 'docs/copy-audit/browser-walk'
const use = (name: string) => `export const ${name} = (stale: boolean) => {\n  if (stale) throw new Error(${JSON.stringify(SAID)})\n}\n`
const TWO = use('propose') + use('apply'), first = (await extracted(TWO, {})).rows[0].key
const propose = decided('breeding.propose.stale', 'No proposal was created.'), apply = decided('breeding.apply.stale', 'Nothing was applied.')
const KEPT = { [first]: propose, [`${first}~1`]: apply }, SWAPPED = { [first]: apply, [`${first}~1`]: propose }

// a repository of its own, with a copy of this folder: check.ts reads the repository it is in. The long name, where Windows gives a short one
const dir = realpathSync.native(mkdtempSync(join(tmpdir(), 'check-'))), modules = join(dir, 'node_modules')
const env = { ...process.env, GIT_CONFIG_GLOBAL: join(dir, 'none'), GIT_CONFIG_NOSYSTEM: '1' }
const git = (...args: string[]) => Bun.spawnSync(['git', '-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'core.autocrlf=false', ...args], { cwd: dir, env }).stdout.toString().trim()
const write = (files: Record<string, string>) => { for (const [file, text] of Object.entries(files)) { mkdirSync(dirname(join(dir, file)), { recursive: true }); writeFileSync(join(dir, file), text) } }
/** The files of the sample with these decisions, and the generated files that go with them. */
const repository = async (web: Record<string, unknown>) => {
  const walk = { [`${WALK}/rendered.json`]: '{"data":{},"rendered":[]}', [`${WALK}/unseen.json`]: JSON.stringify(Object.fromEntries(Object.keys(web).map((k) => [k, 'not-reached: a test']))) }
  // and the two things the copy imports from the sources of its repository, beside the lines the rules name there
  const stubs = Object.fromEntries(Object.entries({ 'apps/web/src/lib/texts.ts': 'export const adhesion = () => String()\n', 'packages/lettering/src/liquid/style.ts': 'export const LIQUID_START = {}\n' })
    .map(([file, code]) => { const named = sample(TWO, web); return [file, (named.has(file) ? named.read(file) : '') + code] }))
  const tree = sample(TWO, web, { ...walk, ...stubs }), now = await extractAll(tree)
  return { ...Object.fromEntries(tree.files.map((f) => [f, tree.read(f)])), ...now.outputs, ...(await reconcile(tree, now.rows)).outputs }
}
const check = async (...args: string[]) => {
  const ran = Bun.spawn([process.execPath, 'scripts/copy-audit/check.ts', ...args], { cwd: dir, env, stdout: 'pipe', stderr: 'pipe' })
  const [out, err, code] = await Promise.all([new Response(ran.stdout).text(), new Response(ran.stderr).text(), ran.exited])
  return { code, said: out + err }
}

let kept = '', swapped = ''
beforeAll(async () => {
  cpSync(import.meta.dir, join(dir, 'scripts/copy-audit'), { recursive: true })
  // a junction on Windows, which needs no rights
  symlinkSync(join(import.meta.dir, '../../node_modules'), modules, 'junction')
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
// the link goes first and alone, so that nothing is deleted through it
afterAll(() => { unlinkSync(modules); rmSync(dir, { recursive: true, force: true, maxRetries: 5 }) })

test('a clean tree exits 0, and a decision on another row than in the base given exits 1 and names the row', async () => {
  const [clean, moved] = await Promise.all([check('--decisions', '--against', swapped), check('--decisions', '--against', kept)])
  expect([clean.code, clean.said]).toEqual([0, expect.stringContaining(`2 rows, compared with ${swapped.slice(0, 9)}: 0 errors`)])
  expect([moved.code, moved.said]).toEqual([1, expect.stringContaining(`apps/web/src/lib/sample.ts:2 in propose is another row's (${first})`)])
})

test('--decisions reads neither the walk nor the generated files; the whole check does', async () => {
  write({ [`${WALK}/reconciliation.md`]: 'old' })
  const [part, whole] = await Promise.all([check('--decisions', '--against', swapped), check('--against', swapped)])
  expect(part.code).toBe(0)
  expect([whole.code, whole.said]).toEqual([1, expect.stringContaining(`${WALK}/reconciliation.md is out of date`)])
  write({ [`${WALK}/rendered.json`]: 'not JSON' })
  expect((await check('--decisions', '--against', swapped)).code).toBe(0)
})

test('the lines of MEANT in the folder of check.ts are let through', async () => {
  const lines = [{ key: first, id: apply.id, reason: 'a test' }, { key: `${first}~1`, id: propose.id, reason: 'a test' }]
  appendFileSync(join(dir, 'scripts/copy-audit/lib/places.ts'), `\nMEANT.push(...${JSON.stringify(lines)})\n`)
  expect((await check('--decisions', '--against', kept)).code).toBe(0)
})
