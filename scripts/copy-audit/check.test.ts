import { expect, spyOn, test } from 'bun:test'
import { run } from './check'
import { decided, extracted, FILE, sample } from './fixture'
import { reconcile } from './reconcile'
import type { Decision } from './lib/inventory'
import type { Meant } from './lib/places'
import type { Tree } from './lib/tree'
import { extractAll } from './lib/inventory'

const WALK = 'docs/copy-audit/browser-walk/', SAID = 'La fuente cambió mientras criabas: la camada se rehace.'
const use = (name: string, text = SAID) => `export const ${name} = (stale: boolean) => {\n  if (stale) throw new Error(${JSON.stringify(text)})\n}\n`
const propose = decided('breeding.propose.stale', 'No proposal was created.'), apply = decided('breeding.apply.stale', 'Nothing was applied.'), open = decided('breeding.open.stale', 'It was not opened.')
const TWO = use('propose') + use('apply'), first = (await extracted(TWO, {})).rows[0].key, web = { [first]: propose, [`${first}~1`]: apply }
const walk = (reasons: object = {}, rendered: object[] = []) => ({ [`${WALK}rendered.json`]: JSON.stringify({ data: {}, rendered }), [`${WALK}unseen.json`]: JSON.stringify(reasons) })
const REASONS = { [first]: 'not-reached: a test', [`${first}~1`]: 'not-reached: a test' }

/** The verdict on a tree, against its base. */
const checked = async (tree: Tree, { args = ['--decisions'], base = sample(TWO, web), found = 'c0ffee00c0ffee' as string | null, others = [] as string[], meant = [] as Meant[] } = {}) => {
  const said: string[] = [], asked: string[] = [], out = spyOn(console, 'log').mockImplementation((s) => { said.push(String(s)) }), err = spyOn(console, 'error').mockImplementation((s) => { said.push(String(s)) })
  try {
    const code = await run(args, tree, { base: () => found, at: (commit) => { asked.push(commit); return base }, others: () => others, meant })
    const part = (title: string) => said.find((s) => s.startsWith(`\n${title} (`)) ?? ''
    return { code, errors: part('Errors'), warnings: part('Warnings'), last: said.at(-1), asked }
  } finally { out.mockRestore(); err.mockRestore() }
}

test('a tree that is as its base passes, with nothing said', async () => {
  expect(await checked(sample(TWO, web))).toEqual({ code: 0, errors: '', warnings: '', last: '2 rows, compared with c0ffee00c: 0 errors, 0 warnings', asked: ['c0ffee00c0ffee'] })
  // moved down the file and reworded: every row keeps its own
  expect((await checked(sample(`\n\n${TWO}`, { ...web, [first]: { ...propose, en: 'We made no proposal.' } }))).code).toBe(0)
})

test('a use added above two others, with a decision for the key that lacked one, stops it', async () => {
  const { code, errors, last } = await checked(sample(use('open') + TWO, { ...web, [`${first}~2`]: open }))
  expect(code).toBe(1)
  expect(errors).toContain(`the decision of ${FILE}:5 in propose is another row's (${first}~1)`)
  expect(errors).toContain('it had    breeding.propose.stale  "No proposal was created."')
  expect(errors).toContain('it has    breeding.apply.stale  "Nothing was applied."')
  expect(last).toBe('3 rows, compared with c0ffee00c: 2 errors, 0 warnings')
})

test('two uses that change places without their decisions stop it', async () => {
  const { code, errors } = await checked(sample(use('apply') + use('propose'), web))
  expect([code, errors.match(/is another row's/g)?.length]).toEqual([1, 2])
})

test('a decision that changes row on purpose passes when it is said, row by row; and the line is asked back when it has done its work', async () => {
  const swapped = sample(TWO, { [first]: apply, [`${first}~1`]: propose }), a = { key: first, id: apply.id!, reason: 'a test' }, b = { key: `${first}~1`, id: propose.id!, reason: 'a test' }
  expect((await checked(swapped)).code).toBe(1)
  const half = await checked(swapped, { meant: [a] })
  expect([half.code, half.errors.match(/is another row's/g)?.length]).toEqual([1, 1])
  expect((await checked(swapped, { meant: [a, { ...b, id: 'other' }] })).code).toBe(1)
  expect(await checked(swapped, { meant: [a, b] })).toMatchObject({ code: 0, errors: '', warnings: '' })
  const after = await checked(swapped, { meant: [a], base: swapped })
  expect(after.code).toBe(0)
  expect(after.warnings).toContain(`${first} did not change its decision since c0ffee00c: delete its line of MEANT`)
})

test('a key written twice, a text without a decision, a decision without a row and a text without a rule stop it', async () => {
  const one = JSON.stringify(propose), twice = await checked(sample(TWO, `{ "${first}": ${one}, "${first}~1": ${JSON.stringify(apply)}, "${first}": ${one} }`))
  expect([twice.code, twice.errors]).toEqual([1, expect.stringContaining(`web.json has the key ${first} twice`)])
  const none = await checked(sample(TWO, { [first]: propose }))
  expect([none.code, none.errors]).toEqual([1, expect.stringContaining(`${first}~1 (${FILE}:5) lacks id, decision, en, es`)])
  expect(none.errors).toContain(`${first} is used 2 times`)
  const orphan = await checked(sample(TWO, { ...web, 'web:gone.ts:00000000': open }))
  expect([orphan.code, orphan.errors]).toEqual([1, expect.stringContaining('orphan decision web:gone.ts:00000000')])
  const odd = await checked(sample(`${TWO}const typing = (x: string) => x.length\nexport const n = typing('Pie')\n`, web))
  expect([odd.code, odd.errors]).toEqual([1, expect.stringContaining(`no rule for ${FILE}`)])
})

test('rows that cannot be told apart only warn', async () => {
  const four = `const save = (text: string) => { throw new Error(text) }\nexport const all = () => {\n${`  save(${JSON.stringify(SAID)})\n`.repeat(4)}}\n`
  const of = (...list: object[]) => sample(four, Object.fromEntries(list.map((d, i) => [`${first}${i ? `~${i}` : ''}`, d])))
  const { code, errors, warnings } = await checked(of(open, apply, propose, open), { base: of(open, propose, apply, open) })
  expect([code, errors]).toEqual([0, ''])
  expect(warnings).toContain(`${first}: the rows of this text changed and not every one could be told apart`)
})

test('without a commit to compare with it does not pass, and --against is the commit it asks for', async () => {
  const none = await checked(sample(TWO, web), { found: null })
  expect([none.code, none.errors]).toEqual([1, expect.stringContaining('no commit to compare the rows with')])
  expect(await checked(sample(TWO, web), { args: ['--decisions', '--against', 'HEAD^1'] })).toMatchObject({ code: 0, asked: ['HEAD^1'] })
  for (const args of [['--against'], ['--against', '--decisions'], ['--decision'], ['HEAD^1']]) expect((await checked(sample(TWO, web), { args })).code).toBe(2)
})

test('the whole check stops on a generated file that is not what the tools give, and --decisions does not look', async () => {
  const bare = sample(TWO, web, walk(REASONS)), now = await extractAll(bare), made = { ...now.outputs, ...(await reconcile(bare, now.rows)).outputs }
  expect(Object.keys(made)).toHaveLength(4)
  expect(await checked(sample(TWO, web, { ...walk(REASONS), ...made }), { args: [] })).toMatchObject({ code: 0, errors: '', warnings: '' })
  for (const file of Object.keys(made)) {
    const old = sample(TWO, web, { ...walk(REASONS), ...made, [file]: 'old' }), { code, errors } = await checked(old, { args: [] })
    expect([code, errors]).toEqual([1, expect.stringContaining(`${file} is out of date: run bun scripts/copy-audit/`)])
    expect((await checked(old)).code).toBe(0)
  }
})

test('what only another walk clears, and what the other tools say, only warn', async () => {
  const data = walk({ [first]: 'not-reached: a test', 'web:gone.ts:00000000': 'not-reached: x' }, [{ text: 'Una frase que ya nadie escribe', channels: ['text'], states: ['home'], where: ['p'] }])
  const bare = sample(TWO, web, data), now = await extractAll(bare), made = { ...now.outputs, ...(await reconcile(bare, now.rows)).outputs }
  const { code, errors, warnings } = await checked(sample(TWO, web, { ...data, ...made }), { args: [], others: ['spanish.ts: document without a class: a.md'] })
  expect([code, errors]).toEqual([0, ''])
  expect(warnings).toContain('rendered text without an explanation: "Una frase que ya nadie escribe"')
  expect(warnings).toContain(`row without a reason: ${first}~1`)
  expect(warnings).toContain('reason no longer needed in unseen.json: web:gone.ts:00000000')
  expect(warnings).toContain('spanish.ts: document without a class: a.md')
})

// the same two uses in another file, and the keys that go with it
const FAR = 'apps/web/src/lib/far.ts', far = first.replace('sample.ts', 'far.ts')
const moved = (body: string, web: object, here = '') => sample(here, web as Record<string, unknown>, { [FAR]: body })

test('a repeated text whose file is renamed keeps its decisions, or stops it with the rows', async () => {
  expect(await checked(moved(TWO, { [far]: propose, [`${far}~1`]: apply }))).toMatchObject({ code: 0, errors: '', warnings: '' })
  const { code, errors } = await checked(moved(TWO, { [far]: apply, [`${far}~1`]: propose }))
  expect([code, errors.match(/is another row's/g)?.length]).toEqual([1, 2])
  expect(errors).toContain(`the decision of ${FAR}:2 in propose is another row's (${far})`)
  expect(errors).toContain(`the decision of ${FAR}:5 in apply is another row's (${far}~1)`)
  // renamed with one use less, and the last key deleted instead of the right one
  const less = await checked(moved(use('apply'), { [far]: propose }))
  expect([less.code, less.errors]).toEqual([1, expect.stringContaining(`the decision of ${FAR}:2 in apply is another row's (${far})`)])
})

test('one of the two uses that goes to another file with its decision passes; with the other’s, it stops', async () => {
  expect(await checked(moved(use('apply'), { [first]: propose, [far]: apply }, use('propose')))).toMatchObject({ code: 0, errors: '', warnings: '' })
  const { code, errors } = await checked(moved(use('apply'), { [first]: apply, [far]: propose }, use('propose')))
  expect([code, errors.match(/is another row's/g)?.length]).toEqual([1, 2])
})

test('a decision that moves and is reworded in the same change stops it', async () => {
  const reworded = (d: Decision) => ({ ...d, en: d.en!.replace('.', ' today.') })
  const { code, errors } = await checked(sample(TWO, { [first]: reworded(apply), [`${first}~1`]: reworded(propose) }))
  expect([code, errors.match(/is another row's/g)?.length]).toEqual([1, 2])
  expect(errors).toContain('it had    breeding.propose.stale  "No proposal was created."\n      it has    breeding.apply.stale  "Nothing was applied today."')
  // added above two, and every decision reworded on the way
  const above = await checked(sample(use('open') + TWO, { [first]: reworded(propose), [`${first}~1`]: reworded(apply), [`${first}~2`]: open }))
  expect([above.code, above.errors]).toEqual([1, expect.stringContaining('is another row')])
})
