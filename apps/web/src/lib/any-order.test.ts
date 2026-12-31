/// <reference types="bun" />
/**
 * In the lists below and in the drawn ones, edits, answers, other writers and closing windows come in any order, and rules of `any-order.fixture.ts` hold. The long run: `RUNS=20000 bun test apps/web/src/lib/any-order.test.ts` (of each mix).
 * It does not hold all of the persistence: it is one of three nets, with `ghost.test.ts` and `safety.test.ts`, and a change to the state's shape must pass all three.
 * Of 25 faults put in `persistence.ts` one at a time, this net catches 9 (all 25 run at `3ccfe9b`). `ghost` and `safety` catch 24, one of them by hanging; nothing catches the last, a wording.
 * `crash` is not a cut at any instant: a drag in hand ends, what was waiting is answered, and the 400 ms copy has its time (500 ms pass before the rules
 * are looked at). Work lost inside those 400 ms is not looked at, nor a drag still in hand.
 * `full` refuses every write of this browser (a real one may still take a small one). Rule 2 excuses work of which the designer was told that no copy was kept,
 * and offered one («Descargar copia»): a snapshot a full browser refused, once its offer is up, and what is on screen while the notice of a refused save says
 * that this browser kept none. Only an offer that was not up before excuses, and only the last snapshot refused is remembered for it: the offer is not matched
 * to the work it holds.
 * The faults it shows today are the lists marked FAULT below, S7 to S16. S16: with no lab and a full browser, the page says the work is kept in this browser.
 * The drawn lists do fill the browser and stay green over S16 because they do not assert rule 2.
 * One list: `LIST='edit, agent, event'`, or `SEED=17 MIX=AWAY`; `TRACE=1` prints what the state was after each step; `SHRINK=2` asserts that rule in the drawn lists too.
 */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { MIXES, drawn, install, offersCopy, play, replaced, shortest, type Mix, type Rule } from './any-order.fixture'
import { disk } from './copies'

const env = process.env

/**
 * Lists replayed always, each with exactly the rules it is known to break today. A list that breaks one shows a fault: none of it is wanted behaviour.
 * The change that closes its fault empties its `shows`, and the list stays, showing nothing.
 */
const LISTS: Record<string, { steps: string[]; shows: Rule[] }> = {
  'nothing goes wrong': { steps: ['edit', 'wait 1000', 'agent', 'event', 'edit', 'drag', 'drop', 'wait 1000', 'close'], shows: [] },
  'M5, closed: unsaved work of a gone window, «Recuperar» with the lab’s later document in view, and a look': { steps: ['twin', 'agent', 'close', 'recover 0'], shows: [] },
  // FAULT (S9, L0h-2), not wanted: «Recuperar» over unsaved work loses it. What the list is for, M7, is closed: it shows no rule 3
  'M7, closed; shows S9': { steps: ['agent', 'edit', 'close', 'edit', 'down', 'close', 'recover 0'], shows: [2] },
  // the lab moved while a save was out: its late answer is not taken for the last word
  'a save answered after the lab moved': { steps: ['twin', 'agent', 'close', 'edit', 'late put', 'save', 'recover 0', 'let put'], shows: [] },
  // an edit made while the browser keeps what a change by another replaces: the change does not cover it
  'an edit while a change by another is taken': { steps: ['slow disk', 'swap same', 'event', 'edit', 'let disk', 'close'], shows: [] },
  // the same after «Usar la del servidor»: what is kept is what was last there
  'an edit while the lab’s version is taken': { steps: ['edit', 'agent', 'event', 'slow disk', 'theirs', 'edit', 'let disk', 'wait 100', 'close'], shows: [] },
  // what a save said it was made on is what the window knew when it began, however late a retry of it arrives
  'a save that did not know what its work was made on, sent again after the window knows': { steps: ['twin', 'twin bare', 'close', 'recover 0', 'swap same', 'down', 'save', 'recover 1', 'up', 'wait 5000'], shows: [] },
  // FAULT (L0h-2), not wanted: «Usar la del servidor» during a save shows as saved what the lab does not have
  'S7, a fault: the lab’s version is taken while a save is out': { steps: ['twin', 'agent', 'close', 'edit', 'late put', 'save', 'recover 0', 'theirs', 'let put'], shows: [4] },
  // the browser keeps nothing while it recovers what a gone window left: the copy still pending has to stay, or be offered
  'work a gone window left, and a browser that is full': { steps: ['twin', 'full', 'close'], shows: [] },
  // FAULT (L0h-2), not wanted: a refused save writes its older work over the newer copy of this browser
  'S8, a fault: a refused save keeps older work over newer': { steps: ['edit', 'late put', 'refuse', 'save', 'edit', 'wait 1000', 'let put', 'crash'], shows: [2] },
  // FAULT (L0h-2), not wanted: the same, with the newer work one that undo brought back
  'S8, a fault, again: work that undo brought back, under a refused save': { steps: ['edit', 'edit', 'late put', 'refuse', 'save', 'undo', 'wait 1000', 'let put', 'crash'], shows: [2] },
  // FAULT (S16, L0h-2), not wanted: with no lab and a full browser the work is only on screen, and the page says it is kept in this browser
  'S16, a fault: no lab, and a browser that is full': { steps: ['down', 'full', 'edit', 'wait 400', 'crash'], shows: [2] },
  // the lab refuses and the browser is full: the notice says no copy was kept, and offers what is on screen
  'refused by the lab and by a full browser, and the page says so': { steps: ['full', 'refuse', 'edit', 'save', 'crash'], shows: [] },
  // FAULT (L0h-2), not wanted: «Recuperar» puts the recovered work over unsaved work that is kept nowhere else
  'S9, a fault: «Recuperar» over unsaved work': { steps: ['twin', 'refuse', 'close', 'edit', 'recover 0', 'wait 1000', 'close'], shows: [2] },
  // FAULT (L0h-2), not wanted: an edit made while an accept is answered is covered over
  'S10, a fault: an edit while an accept is answered': { steps: ['slow post', 'accept', 'edit', 'let post', 'close'], shows: [2] },
  // FAULT (L0h-2), not wanted: the same with a drag in hand
  'S10, a fault: a drag while an accept is answered': { steps: ['slow post', 'accept', 'drag', 'let post', 'close'], shows: [2] },
  // FAULT (L0h-2), not wanted: a drag in hand when the typeface is read again is covered over
  'S11, a fault: a drag while the typeface is opened again': { steps: ['slow get', 'plain a', 'drag', 'let get'], shows: [2] },
  // FAULT (L0h-3), not wanted: a band stays over the very document that is on screen
  'S12, a fault: a band that has nothing left to ask': { steps: ['drag', 'agent', 'event', 'dropback', 'event'], shows: [5] },
  // FAULT (L0h-2), not wanted: «Volver a lo último guardado» during a save shows as saved what the lab does not have
  'S13, a fault: back to the last saved while a save is out': { steps: ['refuse', 'edit', 'save', 'allow', 'edit', 'late put', 'save', 'tosaved', 'let put', 'wait 100'], shows: [4] },
  // FAULT (L0h-2), not wanted: an edit made while another typeface opens, after a refused save, is lost
  'S14, a fault: edits while the snapshot of an open is written': { steps: ['refuse', 'edit', 'save', 'slow disk', 'open b', 'edit', 'next disk', 'edit', 'let disk'], shows: [2] },
  // FAULT (L0h-2), not wanted: the same when the page opens the typeface by itself, with one edit
  'S14, a fault: the page opens a typeface by itself': { steps: ['refuse', 'edit', 'save', 'slow disk', 'plain b', 'edit', 'let disk'], shows: [2] },
  // FAULT (L0h-2), not wanted: a drag that ends leaves no copy in this browser
  'S15, a fault: a finished drag has no copy': { steps: ['drag', 'wait 400', 'drop', 'crash'], shows: [2] },
}

/** Asserted in the drawn lists from the start. Rules 2 and 5 are broken by the faults above. */
// rule 2 goes here once L0h-2 has closed its faults: most of what the net misses loses work
const ALWAYS: Rule[] = [1, 3, 4, ...(env.SHRINK ? [+env.SHRINK as Rule] : [])]
const RUNS = +(env.RUNS ?? 1000), TWICE = 100

/** Where two plays of one list first differ: `''` when they do not. */
const differ = (a: string, b: string) => {
  const x = a.split('\n'), y = b.split('\n'), i = x.findIndex((line, j) => line !== y[j])
  return a === b ? '' : `\n  one   ${x[i]}\n  other ${y[i]}`
}
const again = (seed: number, mix: Mix) => `SEED=${seed} MIX=${mix} bun test apps/web/src/lib/any-order.test.ts`
/** Plays a drawn list, and says what is wrong with it: nothing, or all that is needed to see it again. */
const wrong = async (seed: number, mix: Mix, twice: boolean, told: Set<Rule>) => {
  const list = drawn(seed, mix), a = await play(list), out: string[] = []
  const unsteady = twice ? differ(a.trace, (await play(list)).trace) : ''
  if (unsteady) out.push(`seed ${seed}, ${mix}: two plays of the same list differ${unsteady}\n  list: ${list.join(', ')}\n  again: ${again(seed, mix)}`)
  for (const rule of ALWAYS) {
    // the first list that breaks a rule is enough to say it
    if (!a.found.has(rule) || told.has(rule)) continue
    told.add(rule)
    out.push(`seed ${seed}, ${mix}: rule ${rule}: ${a.found.get(rule)}\n  list: ${list.join(', ')}\n  shortest: ${(await shortest(list, rule)).join(', ')}\n  again: ${again(seed, mix)}`)
  }
  return out
}

describe('any order', () => {
  let uninstall = () => {}
  beforeAll(() => { uninstall = install() })
  afterAll(() => uninstall())

  if (env.LIST || env.SEED) {
    test('the list that was asked for', async () => {
      const mix = (env.MIX ?? 'USUAL') as Mix, list = env.LIST ? env.LIST.split(', ') : drawn(+env.SEED!, mix), a = await play(list)
      process.stdout.write(`${list.join(', ')}\n${env.TRACE ? `${a.trace}\n` : ''}${[...a.found].map(([rule, what]) => `rule ${rule}: ${what}`).join('\n') || 'nothing'}\n`)
      expect(differ(a.trace, (await play(list)).trace)).toBe('')
    })
    return
  }

  for (const [name, { steps, shows }] of Object.entries(LISTS)) test(name, async () => {
    const a = await play(steps), b = await play(steps)
    if (env.TRACE) process.stdout.write(`${name}\n${a.trace}\n`)
    expect([...a.found.keys()].sort()).toEqual(shows)
    expect(differ(a.trace, b.trace)).toBe('')
  })

  test('another document under the same number: the history that stayed tells, and one that went with it does not', async () => {
    const end = async (swap: string) => JSON.parse((await play(['twin bare', swap, 'close', 'recover 0', 'save', 'wait 5000'])).trace.split('\n').at(-1)!.match(/^end (\[.*?\]) /)![1]!)
    const kept = await end('swap same'), alone = await end('swap same-alone')
    // the lab's document and its number at the end: asked about and left as it is, or written over
    expect([kept.slice(0, 2), alone.slice(0, 2)]).toEqual([['F2//', 5], ['F0/d0/', 6]])
  })

  for (const mix of Object.keys(MIXES) as Mix[]) test(`${RUNS} drawn lists of ${mix}: rules ${ALWAYS.join(', ')} hold`, async () => {
    const out: string[] = [], told = new Set<Rule>()
    for (let seed = 1; seed <= RUNS; seed++) out.push(...(await wrong(seed, mix, seed <= TWICE, told)))
    expect(out.join('\n')).toBe('')
  }, 3e6)
})

test('only an offer that was not up before excuses refused work', () => {
  const offer = { id: 1, text: 'no', action: { label: 'Descargar copia', can: () => true, run: () => {} } }, plain = { id: 2, text: 'reconectado' }
  expect(offersCopy([offer], [])).toBe(true)
  expect(offersCopy([plain, offer], [plain])).toBe(true)
  // a newer toast goes away and leaves the older offer last: nothing was said of what was refused since
  expect(offersCopy([offer], [offer, plain])).toBe(false)
})

test('any order puts back all that it replaced', async () => {
  // what the lists above left, when they ran
  if (replaced()[0] !== 'never installed') expect(replaced()).toEqual([])
  const uninstall = install()
  try {
    expect(replaced()).not.toEqual([])
    await play(['edit', 'close'])
  } finally { uninstall() }
  expect(replaced()).toEqual([])
})

test('an install that throws half way leaves nothing replaced', () => {
  // the disk is the last thing it replaces: all the rest is in place when this makes it throw
  const put = Object.getOwnPropertyDescriptor(disk, 'put')!
  Object.defineProperty(disk, 'put', { writable: false })
  try { expect(() => install()).toThrow(TypeError) } finally { Object.defineProperty(disk, 'put', put) }
  expect(replaced()).toEqual([])
})
