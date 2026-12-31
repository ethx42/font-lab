/// <reference types="bun" />
import { afterEach, expect, test } from 'bun:test'
import { inTrash, loadTrash, useTrash } from '../components/Trash'
import { api, type TrashEntry } from './api'
import { inOrder } from './turns'

const { trash } = api
afterEach(() => { api.trash = trash; useTrash.setState({ entries: [] }) })

/** The same numbers on every run. */
const numbers = (seed: number) => (n: number) => ((seed = (seed * 48271) % 2147483647), seed % n)
/** What a page does with a list of the lab: asks for it, does something to it once the lab has done it, and shows it. */
type Page = { ask: () => { answer: (list: string[]) => void; fail: () => void }; did: (id: string, there: boolean) => void; shown: () => string[] }
const change = (id: string, there: boolean) => (all: string[]) => [...all.filter((x) => x !== id), ...(there ? [id] : [])]

const plain = (): Page => {
  const order = inOrder<string[]>()
  let shown: string[] = []
  return {
    ask: () => { const { take } = order.ask(); return { answer: (list) => { shown = take(list) ?? shown }, fail: () => {} } },
    did: (id, there) => { shown = order.did(change(id, there))(shown) },
    shown: () => shown,
  }
}
const bin = (): Page => {
  const entry = (id: string) => ({ entry: id, id, family: id, deletedAt: '' }) as TrashEntry
  useTrash.setState({ entries: [] })
  return {
    ask: () => {
      let done!: (v: TrashEntry[]) => void, no!: (e: Error) => void
      api.trash = () => new Promise((yes, not) => { done = yes; no = not })
      void loadTrash()
      return { answer: (list) => done(list.map(entry)), fail: () => no(new Error('no')) }
    },
    did: (id, there) => inTrash((all) => [...all.filter((e) => e.entry !== id), ...(there ? [entry(id)] : [])]),
    shown: () => useTrash.getState().entries.map((e) => e.id),
  }
}

/**
 * The lab does what is asked when it gets to it, reads a list at any moment after it is asked for, and answers in any order or not at all. `own` are changed
 * from this page, one change of each at a time; `others`, from elsewhere. After every step the page shows of `own` what the last one told as done left, or later,
 * and of `others` what the list asked for last, of those answered, said.
 */
const own = ['a', 'b', 'c'], others = ['x', 'y']
const run = async (page: Page, seed: number) => {
  const to = numbers(seed), lab = new Set(['a', 'x']), trail: string[] = []
  const lists: { n: number; read?: string[]; answer: (list: string[]) => void; fail: () => void }[] = [], changes: { id: string; there: boolean; done?: boolean }[] = []
  const told = new Map<string, boolean>()
  let asked = 0, best = { n: 0, read: [] as string[] }
  const drop = <T,>(from: T[], x: T) => void from.splice(from.indexOf(x), 1), one = <T,>(all: T[]) => all[to(Math.max(1, all.length))] as T | undefined
  const step = async (kind: number) => {
    if (kind === 0) return void lists.push({ n: ++asked, ...page.ask() })
    if (kind === 1) { const l = one(lists.filter((x) => !x.read)); return void (l && (l.read = [...lab])) }
    if (kind === 2) {
      const l = one(lists.filter((x) => x.read))
      if (!l) return
      drop(lists, l)
      if (l.n > best.n) best = { n: l.n, read: l.read! }
      return l.answer(l.read!)
    }
    if (kind === 3) { const l = one(lists); return void (l && (drop(lists, l), l.fail())) }
    if (kind === 4) { const id = one(own.filter((x) => !changes.some((c) => c.id === x))); return void (id && changes.push({ id, there: !lab.has(id) })) }
    if (kind === 5) { const c = one(changes.filter((x) => !x.done)); return void (c && ((c.done = true), c.there ? lab.add(c.id) : lab.delete(c.id))) }
    if (kind === 6) { const c = one(changes.filter((x) => x.done)); return void (c && (drop(changes, c), told.set(c.id, c.there), page.did(c.id, c.there))) }
    const id = one(others)!
    lab.has(id) ? lab.delete(id) : lab.add(id)
  }
  for (let i = 0; i < 60; i++) {
    const kind = to(8)
    trail.push(['ask', 'read', 'answer', 'fail', 'change', 'do', 'told', 'others'][kind])
    await step(kind)
    await new Promise<void>((r) => queueMicrotask(() => queueMicrotask(() => queueMicrotask(r))))
    const shown = page.shown(), at = `seed ${seed}: ${trail.join(' ')}`
    // one done by the lab and not told yet may show either way
    for (const [id, there] of told) if (!changes.some((c) => c.id === id && c.done)) expect([at, id, shown.includes(id)]).toEqual([at, id, there])
    if (best.n) for (const id of others) expect([at, id, shown.includes(id)]).toEqual([at, id, best.read.includes(id)])
    expect([at, new Set(shown).size]).toEqual([at, shown.length])
  }
}

test('in any order of questions, answers, failures and changes, what was done here holds and no older answer replaces a newer one', async () => {
  for (let seed = 1; seed <= 400; seed++) await run(plain(), seed)
})
test('and so does the trash', async () => {
  for (let seed = 1; seed <= 200; seed++) await run(bin(), seed)
})
