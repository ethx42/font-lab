import { expect, spyOn, test } from 'bun:test'
import { run } from './check'
import { decided, extracted, FILE, sample } from './fixture'
import { reconcile, run as reconciled } from './reconcile'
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
const checked = async (tree: Tree, { args = ['--decisions'], base = sample(TWO, web), found = 'c0ffee00c0ffee' as string | null, others = [] as string[], meant = [] as Meant[], actions = false } = {}) => {
  const said: string[] = [], asked: string[] = [], out = spyOn(console, 'log').mockImplementation((s) => { said.push(String(s)) }), err = spyOn(console, 'error').mockImplementation((s) => { said.push(String(s)) })
  try {
    const code = await run(args, tree, { base: () => found, at: (commit) => { asked.push(commit); return base }, others: () => others, meant, actions })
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
  const odd = await checked(sample(`${TWO}const withNoRule = (x: string) => x.length\nexport const n = withNoRule('Pie')\n`, web))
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

test('what an edit clears stops both commands, and what only a walk clears stops neither', async () => {
  const unread = [{ text: 'Una frase que ya nadie escribe', channels: ['text'], states: ['home'], where: ['p'] }]
  const both = async (reasons: object, rendered: object[] = []) => {
    const data = walk(reasons, rendered), bare = sample(TWO, web, data), now = await extractAll(bare), made = { ...now.outputs, ...(await reconcile(bare, now.rows)).outputs }
    const tree = sample(TWO, web, { ...data, ...made }), whole = await checked(tree, { args: [] })
    const said: string[] = [], out = spyOn(console, 'log').mockImplementation((s) => { said.push(String(s)) }), err = spyOn(console, 'error').mockImplementation((s) => { said.push(String(s)) })
    try { return { check: whole, code: await reconciled(['--check'], tree, () => {}), said: said.join('\n') } } finally { out.mockRestore(); err.mockRestore() }
  }
  const stale = await both({ ...REASONS, 'web:gone.ts:00000000': 'not-reached: x' })
  expect([stale.check.code, stale.code]).toEqual([1, 1])
  expect(stale.check.errors).toContain('reason no longer needed in unseen.json: web:gone.ts:00000000')
  const lacking = await both({ [first]: 'not-reached: a test' })
  expect([lacking.check.code, lacking.code]).toEqual([1, 1])
  expect(lacking.check.errors).toContain(`row without a reason: ${first}~1`)
  const unexplained = await both(REASONS, unread)
  expect([unexplained.check.code, unexplained.code]).toEqual([0, 0])
  expect(unexplained.check.warnings).toContain('rendered text without an explanation')
  expect(unexplained.said).toContain('rendered text without an explanation')
})

test('what only another walk clears, and what the other tools say, only warn', async () => {
  const data = walk(REASONS, [{ text: 'Una frase que ya nadie escribe', channels: ['text'], states: ['home'], where: ['p'] }])
  const bare = sample(TWO, web, data), now = await extractAll(bare), made = { ...now.outputs, ...(await reconcile(bare, now.rows)).outputs }
  const { code, errors, warnings } = await checked(sample(TWO, web, { ...data, ...made }), { args: [], others: ['spanish.ts: document without a class: a.md'] })
  expect([code, errors]).toEqual([0, ''])
  expect(warnings).toContain('rendered text without an explanation: "Una frase que ya nadie escribe"')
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

/** Three throws on equal lines of one function: nothing but their order tells them apart. */
const equal = (n: number) => `const save = (text: string) => { throw new Error(text) }\nexport const all = () => {\n${`  save(${JSON.stringify(SAID)})\n`.repeat(n)}}\n`
const decisions = (...list: object[]) => Object.fromEntries(list.map((d, i) => [`${first}${i ? `~${i}` : ''}`, d]))

test('when rows on equal lines change in number, it says to look and never to move a decision', async () => {
  const base = sample(equal(3), decisions(propose, apply, open))
  // the first removed and the decisions carried right: the places alone would say the second became the first
  const right = await checked(sample(equal(2), decisions(apply, open)), { base })
  expect([right.code, right.errors]).toEqual([0, ''])
  expect(right.warnings).toContain(`${first}: the rows of this text changed and not every one could be told apart`)
  // as many as before: the order tells them, and a swap stops it
  expect((await checked(sample(equal(3), decisions(apply, propose, open)), { base })).code).toBe(1)
})

test('in GitHub Actions each warning is an annotation, on one line', async () => {
  const said: string[] = [], out = spyOn(console, 'log').mockImplementation((s) => { said.push(String(s)) }), err = spyOn(console, 'error').mockImplementation((s) => { said.push(String(s)) })
  try {
    expect(await run(['--decisions'], sample(TWO, web), { base: () => 'c0ffee00c0ffee', at: () => sample(TWO, web), others: () => [], meant: [{ key: first, id: propose.id!, reason: 'a test' }], actions: true })).toBe(0)
    expect(said).toContain(`::warning::${first} did not change its decision since c0ffee00c: delete its line of MEANT in lib/places.ts`)
  } finally { out.mockRestore(); err.mockRestore() }
})

test('a base read with problems is said, since a move may be missed there', async () => {
  const base = sample(`${TWO}const withNoRule = (x: string) => x.length\nexport const n = withNoRule('Pie')\n`, web)
  const { code, warnings } = await checked(sample(TWO, web), { base })
  expect([code, warnings]).toEqual([0, expect.stringContaining(`the base c0ffee00c was read with 1 problem, so a moved decision may be missed: no rule for ${FILE}`)])
})

test('a decision is all of it: two rows with one id that change places stop it when only the decision, the gender or the wording differs', async () => {
  const one = { id: 'bar.delete', decision: 'change', en: 'Delete', es: 'Borrar' } as const
  for (const other of [{ id: one.id, decision: 'remove' }, { ...one, gender: 'f' }]) {
    const { code, errors } = await checked(sample(TWO, decisions(other, one)), { base: sample(TWO, decisions(one, other)) })
    expect([other, code, errors.match(/is another row's/g)?.length]).toEqual([other, 1, 2])
  }
  // one takes the other’s wording and the other gets a new one: nothing the second had appears from nowhere, and both are told
  const two = { ...one, en: 'Delete it' }, taken = await checked(sample(TWO, decisions({ ...one, en: 'Erase' }, one)), { base: sample(TWO, decisions(one, two)) })
  expect([taken.code, taken.errors.match(/is another row's/g)?.length]).toEqual([1, 2])
})

test('a row is followed by its code, or by its function alone, when what is around it changed', async () => {
  // three texts around two uses in one function, each use on a line of its own kind
  const around = (t: string[], uses: string[]) => `const save = (text: string) => { throw new Error(text) }\nexport const all = (a: boolean) => {\n  save(${JSON.stringify(t[0])})\n  ${uses[0]}\n  save(${JSON.stringify(t[1])})\n  ${uses[1]}\n  save(${JSON.stringify(t[2])})\n}\n`
  const uses = [`if (a) save(${JSON.stringify(SAID)})`, `if (!a) save(${JSON.stringify(SAID)})`], was = ['Uno de antes.', 'Dos de antes.', 'Tres de antes.'], is = ['Uno de ahora.', 'Dos de ahora.', 'Tres de ahora.']
  const rest = Object.fromEntries((await extracted(around(was, uses), {})).rows.filter((r) => r.text !== SAID).map((r) => [r.key, decided('other.text', 'x')]))
  const now = Object.fromEntries((await extracted(around(is, uses), {})).rows.filter((r) => r.text !== SAID).map((r) => [r.key, decided('other.text', 'x')]))
  const byCode = await checked(sample(around(is, uses), { ...now, ...decisions(apply, propose) }), { base: sample(around(was, uses), { ...rest, ...decisions(propose, apply) }) })
  expect([byCode.code, byCode.errors.match(/is another row's/g)?.length]).toEqual([1, 2])
  // and in two functions whose lines were written again: the function is the only sign left
  const lines = (name: string, line: string, t: string) => `export const ${name} = (a: boolean) => {\n  if (a) throw new Error(${JSON.stringify(t)})\n  ${line}\n}\n`
  const two = (t: string[], a: string) => lines('propose', `if (${a}) throw new Error(${JSON.stringify(SAID)})`, t[0]) + lines('apply', `if (${a}) throw new Error(${JSON.stringify(SAID)})`, t[1])
  const texts = async (body: string) => Object.fromEntries((await extracted(body, {})).rows.filter((r) => r.text !== SAID).map((r) => [r.key, decided('other.text', 'x')]))
  const byName = await checked(sample(two(is, '!a'), { ...await texts(two(is, '!a')), ...decisions(apply, propose) }), { base: sample(two(was, 'a'), { ...await texts(two(was, 'a')), ...decisions(propose, apply) }) })
  expect([byName.code, byName.errors.match(/is another row's/g)?.length]).toEqual([1, 2])
})

test('a row that stayed in its file is paired with itself when another of the text goes to a file that says it alike', async () => {
  // the new one is written as the one that stayed, in a function of the same name
  const body = use('propose'), there = use('propose'), before = sample(TWO, decisions(propose, apply))
  const { code, errors } = await checked(sample(body, { [first]: propose, [far]: apply }, { [FAR]: there }), { base: before })
  expect([code, errors]).toEqual([0, ''])
  const wrong = await checked(sample(body, { [first]: apply, [far]: propose }, { [FAR]: there }), { base: before })
  expect(wrong.code).toBe(1)
})

test('a decision without its English is not a decision', async () => {
  const { code, errors } = await checked(sample(TWO, { ...web, [first]: { id: propose.id, decision: 'change', es: 'x' } }))
  expect([code, errors]).toEqual([1, expect.stringContaining(`${first} (${FILE}:2) lacks en`)])
})

test('equal lines with other texts between are told apart by them, and a use added above with shifted decisions still stops it', async () => {
  const [one, two, three] = ['No hay nada que guardar todavía.', 'Falta un nombre para la fuente.', 'Se perdió la conexión ahora.']
  const body = (texts: string[]) => `const save = (text: string) => { throw new Error(text) }\nexport const all = () => {\n${texts.map((t) => `  save(${JSON.stringify(t)})\n`).join('')}}\n`
  const at = async (texts: string[], list: object[]) => {
    const rows = (await extracted(body(texts), {})).rows, times = [...list]
    return sample(body(texts), Object.fromEntries(rows.map((r) => [r.key, r.text === SAID ? times.shift() : decided('other.text', r.text)])))
  }
  const base = await at([SAID, one, SAID, two, SAID], [propose, apply, open]), added = [SAID, three, SAID, one, SAID, two, SAID]
  expect(await checked(await at(added, [decided('breeding.new', 'New.'), propose, apply, open]), { base })).toMatchObject({ code: 0, errors: '' })
  const { code, errors } = await checked(await at(added, [propose, apply, open, decided('breeding.new', 'New.')]), { base })
  expect([code, errors.match(/is another row's/g)?.length]).toEqual([1, 3])
})

test('what a message is about is a key, and its text beside it is still a text', async () => {
  const body = 'const toast = (t: { about: string; text: string }) => t\nconst settle = (about: string) => about\nexport const say = (id: string) => (toast({ about: `proposal:${id}`, text: \'Aceptada.\' }), settle(`proposal:${id}`), settle(\'lab\'))\n'
  const { rows, problems } = await extracted(body, {})
  expect([rows.map((r) => r.text), problems]).toEqual([['Aceptada.'], []])
})

test('the third value of the small `toast` of the piece is a key, and its first is still a text', async () => {
  const body = 'const toast = (text: string, tone: string | undefined, about: string) => [text, tone, about]\nexport const say = (id: string) => toast(\'Aceptada.\', undefined, `proposal:${id}`)\n'
  const { rows, problems } = await extracted(body, {})
  expect([rows.map((r) => r.text), problems]).toEqual([['Aceptada.'], []])
})

test('only a key is skipped under `about`: a sentence there is a text', async () => {
  const body = 'export const say = (id: string) => [{ about: \'Settings for your project\' }, { about: \'lab\' }, { about: `proposal:${id}` }]\n'
  const { rows, problems } = await extracted(body, {})
  expect([rows.map((r) => r.text), problems]).toEqual([['Settings for your project'], []])
})

test('a key with its document after its thing is a key too', async () => {
  const body = 'const settle = (about: string) => about\nexport const say = (what: string, id: string) => [{ about: `copy:${what}:${id}` }, settle(`breed:apply:${id}`), settle(`breed:propose:${JSON.stringify([id, what])}`)]\n'
  const { rows, problems } = await extracted(body, {})
  expect([rows.map((r) => r.text), problems]).toEqual([[], []])
})
