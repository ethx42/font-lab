/// <reference types="bun" />
/**
 * Whatever the order of edits, answers, other writers and closing windows, the rules of `any-order.fixture.ts` hold.
 * One list: `LIST='edit, agent, event' bun test apps/web/src/lib/any-order.test.ts`; `TRACE=1` prints what the state was after each step.
 */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { install, play, replaced, type Rule } from './any-order.fixture'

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
  // FAULT (L0h-2), not wanted: «Usar la del servidor» during a save shows as saved what the lab does not have
  'S7, a fault: the lab’s version is taken while a save is out': { steps: ['twin', 'agent', 'close', 'edit', 'late put', 'save', 'recover 0', 'theirs', 'let put'], shows: [4] },
  // FAULT (L0h-2), not wanted: a refused save writes its older work over the newer copy of this browser
  'S8, a fault: a refused save keeps older work over newer': { steps: ['edit', 'late put', 'refuse', 'save', 'edit', 'wait 1000', 'let put', 'crash'], shows: [2] },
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

/** Where two plays of one list first differ: `''` when they do not. */
const differ = (a: string, b: string) => {
  const x = a.split('\n'), y = b.split('\n'), i = x.findIndex((line, j) => line !== y[j])
  return a === b ? '' : `\n  one   ${x[i]}\n  other ${y[i]}`
}

describe('any order', () => {
  let uninstall = () => {}
  beforeAll(() => { uninstall = install() })
  afterAll(() => uninstall())

  if (env.LIST) {
    test('the list that was asked for', async () => {
      const list = env.LIST!.split(', '), a = await play(list)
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

})

test('any order puts back all that it replaced', () => expect(replaced()).toEqual([]))
