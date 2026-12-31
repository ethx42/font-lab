import { expect, spyOn, test } from 'bun:test'
import { run as extract } from './extract'
import { changes, figures, report } from './figures'
import { decided, extracted, FILE, sample } from './fixture'
import { extractAll, type Decision } from './lib/inventory'
import { atRevision, git, onDisk, OWN as ROOT, slash, type Tree } from './lib/tree'
import { run as reconcile } from './reconcile'

const quiet = async <T>(work: () => Promise<T>, told: string[] = []) => {
  const said: string[] = [], out = spyOn(console, 'log').mockImplementation((s) => { told.push(String(s)) }), err = spyOn(console, 'error').mockImplementation((s) => { said.push(String(s)) })
  try { return { value: await work(), said: said.join('\n') } } finally { out.mockRestore(); err.mockRestore() }
}
const BODY = `export const save = () => { throw new Error('No hay nada que guardar todavía.') }\n`
const WALK = 'docs/copy-audit/browser-walk/', walk = { [`${WALK}rendered.json`]: JSON.stringify({ data: {}, rendered: [] }), [`${WALK}unseen.json`]: '{}' }
const key = (await extracted(BODY, {})).rows[0].key, web = { [key]: decided('file.save.nothing', 'There is nothing to save yet.') }
const never = () => { throw new Error('a check wrote a file') }

test('reconcile --check writes nothing and reports a file that is out of date', async () => {
  const reasons = { [`${WALK}unseen.json`]: JSON.stringify({ [key]: 'not-reached: a test' }) }
  const missing = await quiet(() => reconcile(['--check'], sample(BODY, web, { ...walk, ...reasons }), never))
  expect(missing.value).toBe(1)
  expect(missing.said).toContain(`${WALK}reconciliation.json is out of date: run bun scripts/copy-audit/reconcile.ts`)
  let written: Record<string, string> = {}
  await quiet(() => reconcile([], sample(BODY, web, { ...walk, ...reasons }), (files) => { written = files }))
  expect(Object.keys(written)).toEqual([`${WALK}reconciliation.json`, `${WALK}reconciliation.md`])
  expect(await quiet(() => reconcile(['--check'], sample(BODY, web, { ...walk, ...reasons, ...written }), never))).toEqual({ value: 0, said: '' })
  // one line more in the source: the same rows, other positions
  expect((await quiet(() => reconcile(['--check'], sample(`\n${BODY}`, web, { ...walk, ...reasons, ...written }), never))).said).toContain('reconciliation.md is out of date')
})

test('reconcile --check names a row without a reason and a reason nobody needs', async () => {
  const { value, said } = await quiet(() => reconcile(['--check'], sample(BODY, web, { ...walk, [`${WALK}unseen.json`]: '{"web:gone.ts:00000000":"not-reached: x"}' }), never))
  expect(value).toBe(1)
  expect(said).toContain('reason no longer needed in unseen.json: web:gone.ts:00000000')
})

test('totals that are all zero do not hide a problem: the last line says the command failed, and how many times', async () => {
  const last = async (run: typeof reconcile, args: string[], tree: Tree) => {
    const told: string[] = [], { value, said } = await quiet(() => run(args, tree, never), told)
    return { value, last: told.at(-1), said, told: told.join('\n') }
  }
  const reasons = { [key]: 'not-reached: a test' }, bare = sample(BODY, web, { ...walk, [`${WALK}unseen.json`]: JSON.stringify(reasons) })
  let made: Record<string, string> = {}, walked: Record<string, string> = {}
  await quiet(() => extract([], bare, (files) => { made = files }))
  await quiet(() => reconcile([], bare, (files) => { walked = files }))
  const good = { ...walk, [`${WALK}unseen.json`]: JSON.stringify(reasons), ...made, ...walked }
  expect(await last(reconcile, ['--check'], sample(BODY, web, good))).toMatchObject({ value: 0, last: 'reconcile.ts: passed' })
  for (const args of [['--check'], ['--strict']]) expect(await last(extract, args, sample(BODY, web, good))).toMatchObject({ value: 0, last: 'extract.ts: passed' })
  // a reason nobody needs, which is in no total; and the two files that would now list it are old
  const over = await last(reconcile, ['--check'], sample(BODY, web, { ...good, [`${WALK}unseen.json`]: JSON.stringify({ ...reasons, 'web:gone.ts:00000000': 'not-reached: x' }) }))
  expect(over.told).toMatch(/"unexplained": 0,[\s\S]*"lacking": 0/)
  expect([over.value, over.last]).toEqual([1, 'reconcile.ts: failed, 3 problems'])
  // a generated file that is old, and no orphan and no row without a decision
  const old = await last(extract, ['--strict'], sample(BODY, web, { ...good, 'docs/copy-audit/inventory.json': 'old' }))
  expect(old.told).toContain('rows without one: 0, orphans: 0')
  expect([old.value, old.last]).toEqual([1, 'extract.ts: failed, 1 problem'])
})

test('extract --check writes nothing and reports a file that is out of date', async () => {
  const { value, said } = await quiet(() => extract(['--check'], sample(BODY, web), never))
  expect(value).toBe(1)
  expect(said).toContain('docs/copy-audit/inventory.json is out of date: run bun scripts/copy-audit/extract.ts')
})

test('a path has one spelling on every system', async () => {
  expect(slash('apps\\web\\src\\a.ts')).toBe('apps/web/src/a.ts')
  expect(ROOT).not.toContain('\\')
  const tree = onDisk(ROOT)
  expect(tree.files.includes('scripts/copy-audit/extract.ts')).toBe(true)
  expect(tree.files.filter((f) => f.includes('\\'))).toEqual([])
  expect((await extracted(BODY, web)).rows.map((r) => [r.file, r.key.split(':').slice(0, 2).join(':')])).toEqual([[FILE, 'web:lib/sample.ts']])
  expect((await extracted(BODY, web)).explain(FILE.replaceAll('/', '\\'))).toHaveLength(1)
  // `Bun.Glob` gives the separator of the system: the tools list files with git
  for (const f of tree.files.filter((f) => /^scripts\/copy-audit\/.*\.ts$/.test(f) && !f.endsWith('.test.ts'))) expect([f, tree.read(f).includes('Bun.Glob(')]).toEqual([f, false])
})

test('a commit is read from git as it is on the disk, with its own files only', () => {
  const head = atRevision('HEAD', ROOT), listed = git(ROOT, ['ls-tree', '-r', '-z', '--name-only', 'HEAD']).toString().split('\0').filter(Boolean)
  expect(new Set(head.files)).toEqual(new Set(listed))
  expect(head.read('tsconfig.json')).toBe(git(ROOT, ['show', 'HEAD:tsconfig.json']).toString().replace(/\r\n/g, '\n'))
  expect(head.read('apps/web/src/main.tsx')).toBe(git(ROOT, ['show', 'HEAD:apps/web/src/main.tsx']).toString())
  expect(head.has('apps/web/src/never.ts')).toBe(false)
  expect(() => atRevision('no-such-commit', ROOT)).toThrow()
})

const say = (...texts: string[]) => texts.map((t, i) => `export const f${i} = () => { throw new Error(${JSON.stringify(t)}) }\n`).join('')
const rowsOf = async (tree: Tree) => new Map((await extractAll(tree)).rows.map((r) => [r.text, r.key]))
test('figures --against shows what is added, removed, reworded and edited, with today’s texts', async () => {
  const old = ['Guarda el cambio primero.', 'Falta un nombre para la fuente.', 'Se perdió la conexión.', 'No se puede abrir.'], now = ['Guarda el cambio primero.', 'Falta el nombre de la fuente.', 'No se puede abrir.', 'Ya existe | otra igual.']
  const a = await rowsOf(sample(say(...old), {})), b = await rowsOf(sample(say(...now), {}))
  const before = await extracted(say(...old), Object.fromEntries(old.map((t, i) => [a.get(t), decided(`m.${i}`, `en ${i}`)])))
  const after = await extracted(`\n${say(...now)}`, { [b.get(now[0])!]: decided('m.0', 'en 0'), [b.get(now[1])!]: decided('m.1', 'en 1'), [b.get(now[2])!]: decided('m.3', 'en three'), [b.get(now[3])!]: decided('m.9', 'en 9') })
  const c = changes(before, after)
  expect(c.added.map((r) => r.text)).toEqual([now[3]])
  expect(c.removed.map((r) => r.text)).toEqual([old[2]])
  expect(c.reworded.map(([x, y]) => [x.text, y.text])).toEqual([[old[1], now[1]]])
  expect(c.edited.map((e) => [e.to.text, e.what])).toEqual([[now[2], ['en', 'es']]])
  // the message left one of two files that said it: the row is paired with the one of its own file
  const FAR = 'apps/web/src/lib/far.ts', far = async (here: string, there: string) => {
    const all = await rowsOf(sample(say(here), {}, { [FAR]: say(there) }))
    return extracted(say(here), { [all.get(here)!]: decided('m.1', 'en'), [all.get(there)!]: decided('m.1', 'en') }, { [FAR]: say(there) })
  }
  expect(changes(await far(old[0], old[1]), await far(old[2], old[3])).reworded.map(([x, y]) => [x.file === y.file, x.text])).toEqual([[true, old[1]], [true, old[0]]])
  const page = report(c, 'main')
  expect(page).toContain(`| ${FILE}:5 | Ya existe \\| otra igual. | change | m.9 | en 9 | es: en 9 |`)
  expect(page).toContain(`| ${FILE}:3 | ${old[1]} | ${now[1]} | m.1 | en 1 |`)
  expect(report(changes(before, await extracted(`\n\n${say(...old)}`, Object.fromEntries(old.map((t, i) => [a.get(t), decided(`m.${i}`, `en ${i}`)])))), 'main')).toContain('No row changes')
  expect(figures(before)).toContain('| web | 0 | 4 | 0 | 0 | 4 |')
})

/** The lines of a table of the report, as their cells. */
const lines = (page: string, title: string) => page.split(`### ${title}`)[1]?.split('\n###')[0].split('\n').filter((l) => l.startsWith('| apps/')).map((l) => l.slice(2, -2).split(' | ')) ?? []
const report1 = async (old: string, now: string, was: Decision, is: Decision) => {
  const at = async (text: string, d: Decision) => extracted(say(text), { [(await rowsOf(sample(say(text), {}))).get(text)!]: d })
  return report(changes(await at(old, was), await at(now, is)), 'main')
}

test('figures --against never shows a change as two equal cells', async () => {
  const long = 'A long sentence, of the kind the panels hold. '.repeat(8), d = decided('m.long', `${long}The end.`)
  const [en] = lines(await report1('Se perdió la conexión.', 'Se perdió la conexión.', d, { ...d, en: `${long}The very end.` }), 'Decisions and facts changed')
  expect([en[2], en[3].endsWith('The end.'), en[4].endsWith('The very end.')]).toEqual(['en', true, true])
  // a no-break space where there was a space: the same key, and the cells must tell them apart
  const nbsp = lines(await report1('Pesa 3 kB en total.', 'Pesa 3\u00a0kB en total.', d, d), 'Decisions and facts changed')
  expect(nbsp.map((c) => c[2])).toEqual(['text'])
  expect(nbsp[0][3]).not.toBe(nbsp[0][4])
  expect(nbsp[0][4]).toContain('u00a0')
})

test('a reworded or moved row says what changed in it', async () => {
  const d = decided('m.lost', 'The connection was lost.')
  const [row] = lines(await report1('Se perdió la conexión.', 'Se cortó la conexión.', d, { ...d, decision: 'keep', es: 'Se cortó.', en: 'The connection dropped.' }), 'Texts reworded or moved to another file')
  expect(row[5]).toBe('text; decision: change → keep; en: The connection was lost. → The connection dropped.; es: es: The connection was lost. → Se cortó.')
  const FAR = 'apps/web/src/lib/far.ts', key = (await rowsOf(sample(say('Se perdió la conexión.'), {}))).get('Se perdió la conexión.')!
  const before = await extracted(say('Se perdió la conexión.'), { [key]: d }), after = await extracted('', { [key.replace('sample.ts', 'far.ts')]: d }, { [FAR]: say('Se perdió la conexión.') })
  expect(lines(report(changes(before, after), 'main'), 'Texts reworded or moved to another file')[0][5]).toBe(`place: was ${FILE}`)
})

test('any text of the file of the blocked releases is an error, told to people and agents', async () => {
  const { rows } = await extracted(BODY, web, { 'packages/lettering/src/blocked.ts': "export const said = () => 'el lienzo no tiene nada todavía.'\n" })
  expect(rows.filter((r) => r.file.endsWith('blocked.ts')).map((r) => [r.text, r.kind, r.audience])).toEqual([['el lienzo no tiene nada todavía.', 'error', 'both']])
})
