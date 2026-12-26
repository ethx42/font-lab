import { expect, test } from 'bun:test'
import { decided, extracted, sample } from './fixture'
import { changes } from './figures'
import { extractAll } from './lib/inventory'
import { movedDecisions, placesOf, tellMove, tellRepeated } from './lib/places'

// the case that passed every check on 26 December: one sentence said by two actions, which say different things in English
const SAID = 'La fuente cambió mientras criabas: la camada se rehace.'
const use = (name: string, text = SAID) => `export const ${name} = (stale: boolean) => {\n  if (stale) throw new Error(${JSON.stringify(text)})\n}\n`
const HEAD = `const other = () => { throw new Error('No hay nada que guardar todavía.') }\n`
const propose = decided('breeding.propose.stale', 'No proposal was created.'), apply = decided('breeding.apply.stale', 'Nothing was applied.'), open = decided('breeding.open.stale', 'It was not opened.')
const KEY = 'web:lib/sample.ts:'
const before = await extracted(HEAD + use('propose') + use('apply'), {})
const [first, second] = before.rows.filter((r) => r.text === SAID).map((r) => r.key), third = first + '~2'
const other = before.rows.find((r) => r.text !== SAID)!.key, rest = { [other]: decided('file.save.nothing', 'There is nothing to save yet.') }
const base = await extracted(HEAD + use('propose') + use('apply'), { ...rest, [first]: propose, [second]: apply })
const ids = (e: typeof base) => movedDecisions(base, e).moved.map((m) => [m.to.component, m.from.id, m.to.id])

test('the key of a repeated text is its place in the file', () => {
  expect(first).toStartWith(KEY)
  expect(second).toBe(`${first}~1`)
  expect([base.orphans, base.undecided]).toEqual([[], []])
})

test('a use added above, with its decision given to the key that lacks one, is a decision on another row', async () => {
  const after = await extracted(HEAD + use('open') + use('propose') + use('apply'), { ...rest, [first]: propose, [second]: apply, [third]: open })
  expect(after.undecided).toEqual([])   // which is why --strict sees nothing
  expect(ids(after)).toEqual([['propose', 'breeding.propose.stale', 'breeding.apply.stale'], ['apply', 'breeding.apply.stale', 'breeding.open.stale']])
  expect(tellMove(movedDecisions(base, after).moved[0])).toContain('No proposal was created.')
  const told = changes(base, after)
  expect(told.added.map((r) => r.component)).toEqual(['open'])   // not the last one, which is where the new key is
  // the two moves are told once, in their own table
  expect([told.moved.length, told.edited]).toEqual([2, []])
})

test('two uses that change places without their decisions are found, and two decisions without their uses', async () => {
  expect(ids(await extracted(HEAD + use('apply') + use('propose'), { ...rest, [first]: propose, [second]: apply }))).toHaveLength(2)
  // or the decisions without their uses
  expect(ids(await extracted(HEAD + use('propose') + use('apply'), { ...rest, [first]: apply, [second]: propose }))).toHaveLength(2)
})

test('a text said once and then twice: the old use keeps its decision', async () => {
  const one = await extracted(HEAD + use('propose'), { ...rest, [first]: propose })
  const two = await extracted(HEAD + use('open') + use('propose'), { ...rest, [first]: propose, [second]: open })
  expect(movedDecisions(one, two).moved.map((m) => m.to.component)).toEqual(['propose'])
})

test('the same changes with the decisions carried along are not reported', async () => {
  const good = [
    await extracted(HEAD + use('open') + use('propose') + use('apply'), { ...rest, [first]: open, [second]: propose, [third]: apply }),
    await extracted(HEAD + use('apply') + use('propose'), { ...rest, [first]: apply, [second]: propose }),
    await extracted(HEAD + use('apply'), { ...rest, [first]: apply }),
    // moved down the file, reworded, and one worded like the other
    await extracted(HEAD + '\n\n' + use('propose') + use('apply'), { ...rest, [first]: propose, [second]: { ...apply, en: 'We applied nothing.' } }),
    await extracted(HEAD + use('propose') + use('apply'), { ...rest, [first]: propose, [second]: propose }),
  ]
  for (const after of good) expect(movedDecisions(base, after)).toEqual({ moved: [], unsure: [] })
})

test('uses that cannot be told apart are left to a person, and only when something changed', async () => {
  // four in a row on equal lines: the two in the middle have the same code and the same neighbours
  const body = `const save = (text: string) => { throw new Error(text) }\nexport const all = () => {\n${`  save(${JSON.stringify(SAID)})\n`.repeat(4)}}\n`
  const with4 = (...of: unknown[]) => extracted(body, Object.fromEntries(of.map((d, i) => [`${first}${i ? `~${i}` : ''}`, d])))
  const a = await with4(open, propose, apply, open), { moved, unsure } = movedDecisions(a, await with4(open, apply, propose, open))
  expect([moved.length, unsure.map((u) => u.rows.length)]).toEqual([0, [4]])
  expect(movedDecisions(a, await with4(open, propose, apply, open))).toEqual({ moved: [], unsure: [] })
})

test('a base with other rules, whose decisions do not match its rows here, is not judged', async () => {
  const odd = await extracted(HEAD + use('propose') + use('apply'), { ...rest, [first]: open, [second]: propose, [third]: apply })
  const { moved, unsure } = movedDecisions(odd, base)
  expect([moved, unsure.map((u) => u.text)]).toEqual([[], [first]])
})

test('a decision missing in a repeated text lists all its rows, in their places', async () => {
  const after = await extracted(HEAD + use('open') + use('propose') + use('apply'), { ...rest, [first]: propose, [second]: apply })
  const [said] = tellRepeated(after, after.undecided.map((r) => r.key))
  expect(said).toContain('used 3 times')
  expect([...said.matchAll(/line (\d+) +(\w+)/g)].map((m) => m[2])).toEqual(['open', 'propose', 'apply'])
  expect(said).toContain('breeding.propose.stale')
})

test('a key written twice, in one file or in two, is a problem', async () => {
  const body = HEAD + use('propose'), one = JSON.stringify(propose)
  const twice = await extracted(body, `{\n  "${first}": ${one},\n  "${other}": ${JSON.stringify(rest[other])},\n  "${first}": ${JSON.stringify(apply)}\n}\n`)
  expect(twice.problems.filter((p) => p.includes('twice'))).toEqual([`docs/copy-audit/decisions/web.json has the key ${first} twice: keep one`])
  const two = await extracted(body, { ...rest, [first]: propose }, { 'docs/copy-audit/decisions/mcp.json': `{ "${first}": ${one} }` })
  expect(two.problems.some((p) => p.includes('decisions/web.json and in docs/copy-audit/decisions/mcp.json'))).toBe(true)
})

test('the rows around a row are those of its own file', async () => {
  const FAR = 'apps/web/src/lib/far.ts', e = await extractAll(sample(use('propose'), {}, { [FAR]: use('apply', 'No hay nada que guardar.') }))
  expect([...placesOf(e).values()].flat().map((r) => [r.before, r.after])).toEqual([['', ''], ['', '']])
})

/** The sentences said on lines of one function, each with its condition if it has one, and a decision for each use of SAID, one letter each. */
const T = 'No hay nada que guardar todavía.', said = (text: string, when = '') => `  ${when && `if (${when}) `}save(${JSON.stringify(text)})\n`
const lines = async (body: string[], decisions: string) => {
  const code = `const save = (text: string) => { throw new Error(text) }\nexport const all = (a: boolean, c: boolean) => {\n${body.join('')}}\n`
  const rows = (await extracted(code, {})).rows, key = rows.find((r) => r.text === SAID)!.key
  return extracted(code, {
    ...Object.fromEntries(rows.filter((r) => r.text !== SAID).map((r) => [r.key, decided('other.line', 'x')])),
    ...Object.fromEntries([...decisions].map((d, i) => [`${key}${i ? `~${i}` : ''}`, decided(`id.${d}`, `en ${d}`)])),
  })
}
const judged = async (before: ReturnType<typeof lines>, after: ReturnType<typeof lines>) => {
  const { moved, unsure } = movedDecisions(await before, await after)
  return [moved.length, unsure.length]
}

test('the code of a line says more than the lines around it: a line added above with its own condition', async () => {
  const before = lines([said(SAID, 'a'), said(T)], 'P'), body = [said(SAID, 'c'), said(T), said(SAID, 'a'), said(T)]
  expect(await judged(before, lines(body, 'NP'))).toEqual([0, 0])
  expect((await judged(before, lines(body, 'PN')))[0]).toBeGreaterThan(0)
})

test('equal lines with the same text between them, and a use more: no advice either way, and a look is asked for', async () => {
  const before = lines([said(SAID), said(T)], 'P'), body = [said(SAID), said(T), said(SAID), said(T)]
  for (const carried of ['NP', 'PN']) expect([carried, ...await judged(before, lines(body, carried))]).toEqual([carried, 0, 1])
})

test('beside equal lines, a use more: a row that its own code tells apart is still reported, and one paired with other code is not', async () => {
  // the two equal lines at the end make the count a doubt; the two with conditions of their own are swapped, and that is sure
  const before = lines([said(SAID, 'a'), said(SAID, 'c'), said(T), said(SAID), said(SAID)], 'PQRR')
  expect(await judged(before, lines([said(SAID, 'a'), said(SAID, 'c'), said(T), said(SAID), said(SAID), said(SAID)], 'QPRRR'))).toEqual([2, 1])
  // a line with a condition put between equal ones, carried right: the first line lost its neighbour and looks most like the new one
  const run = lines([said(SAID), said(T), said(SAID), said(SAID), said(SAID), said(SAID)], 'PQRSN')
  expect(await judged(run, lines([said(SAID), said(SAID, 'c'), said(T), said(SAID), said(SAID), said(SAID), said(SAID)], 'POQRSN'))).toEqual([0, 1])
})

test('each way two lines can be alike asks for a look, and holds back the advice from either side', async () => {
  // an equal line beside it: the first of two is removed, and what is left looks most like it
  expect(await judged(lines([said(T), said(SAID), said(SAID)], 'PQ'), lines([said(T), said(SAID)], 'Q'))).toEqual([0, 1])
  // the same text before both, and nothing else in common
  const U = 'Falta un nombre para la fuente.', V = 'La letra ya existe en la fuente.', two = [said(T), said(SAID), said(U), said(T), said(SAID)]
  expect(await judged(lines(two, 'PQ'), lines([...two, said(V), said(T), said(SAID)], 'PQN'))).toEqual([0, 1])
  // the line with a condition of its own leaves equal ones, carried right
  const rest = [said(T), said(SAID), said(SAID), said(SAID), said(SAID)]
  expect(await judged(lines([said(SAID), said(SAID, 'c'), ...rest], 'POQRSN'), lines([said(SAID), ...rest], 'PQRSN'))).toEqual([0, 1])
})

test('equal lines and a use moved between them, no decision touched: no advice, and it says it cannot tell', async () => {
  const two = lines([said(SAID), said(SAID), said(T)], 'PQ'), apart = lines([said(SAID), said(T), said(SAID)], 'PQ')
  expect(await judged(two, apart)).toEqual([0, 1])
  expect(await judged(apart, two)).toEqual([0, 1])
})

test('with the source as it was, decisions that changed rows are reported', async () => {
  const body = [said(SAID), said(SAID), said(T)]
  expect(await judged(lines(body, 'PQ'), lines(body, 'QP'))).toEqual([2, 0])
})

test('equal lines decided differently and reordered around, the decisions left where they were: a look is asked for', async () => {
  expect(await judged(lines([said(T), said(SAID), said(SAID)], 'PQ'), lines([said(SAID), said(SAID), said(T)], 'PQ'))).toEqual([0, 1])
})

test('a decision that is still on one of as many equal lines as before is not told to move, whatever became of the other', async () => {
  const before = lines([said(SAID), said(T), said(SAID)], 'PQ'), body = [said(SAID), said(T), said(SAID), said('Falta un nombre para la fuente.')]
  expect(await judged(before, lines(body, 'QP'))).toEqual([0, 1])
  // one of them changed places and the other has a decision written again: neither is another row's
  expect(await judged(before, lines(body, 'QN'))).toEqual([0, 1])
})

test('a row held back for equal lines of another function still asks for a look', async () => {
  const fn = (name: string, ...body: string[]) => `export const ${name} = (a: boolean) => {\n${body.join('')}}\n`
  const at = async (code: string, decisions: string) => {
    const keys = (await extracted(code, {})).rows.map((r) => r.key)
    return extracted(code, Object.fromEntries(keys.map((k, i) => [k, decided(`id.${decisions[i]}`, `en ${decisions[i]}`)])))
  }
  const save = 'const save = (text: string) => { throw new Error(text) }\n'
  expect(await judged(at(save + fn('B', said(SAID)) + fn('A', said(SAID, 'a')), 'RQ'), at(save + fn('B', said(SAID), said(SAID)), 'QQ'))).toEqual([0, 1])
})

test('a file renamed is a change of the rows: equal lines decided differently ask for a look', async () => {
  const code = `const save = (text: string) => { throw new Error(text) }\nexport const all = () => {\n${said(SAID)}${said(SAID)}}\n`
  const FAR = 'apps/web/src/lib/far.ts', far = first.replace('lib/sample.ts', 'lib/far.ts')
  const renamed = extractAll(sample('', { [far]: propose, [`${far}~1`]: apply }, { [FAR]: code }))
  expect(await judged(extracted(code, { [first]: propose, [second]: apply }), renamed)).toEqual([0, 1])
})
