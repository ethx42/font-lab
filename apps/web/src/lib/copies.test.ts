/// <reference types="bun" />
import { afterAll, beforeAll, beforeEach, expect, test } from 'bun:test'
import { newProject } from '@lab/engine'
import { markOf } from './mark'

/** As much of IndexedDB as copies.ts uses: transactions one after another, and `late` holds back the news that the nth one ended, as a busy window does. */
const rows = new Map<string, unknown>(), late = new Map<number, number>()
let made = 0, turn: Promise<unknown> = Promise.resolve()
const transaction = () => {
  const mine = ++made, asked: (() => void)[] = [], t: any = {}
  const does = (run: () => unknown) => { const q: any = {}; asked.push(() => (q.result = run())); return q }
  t.objectStore = () => ({
    put: (v: unknown, k: string) => does(() => void rows.set(k, structuredClone(v))), delete: (k: string) => does(() => void rows.delete(k)), get: (k: string) => does(() => rows.get(k)),
    getAll: () => does(() => [...rows.values()]), getAllKeys: () => does(() => [...rows.keys()]),
  })
  turn = turn.then(async () => {
    await Bun.sleep(1)
    asked.forEach((run) => run())
    setTimeout(() => t.oncomplete?.(), late.get(mine) ?? 0)
  })
  return t
}
const real = Object.getOwnPropertyDescriptor(globalThis, 'indexedDB')
let copies: typeof import('./copies')
beforeAll(async () => {
  Object.defineProperty(globalThis, 'indexedDB', { configurable: true, value: { open: () => { const q: any = { result: { transaction } }; setTimeout(() => q.onsuccess()); return q } } })
  // a copy of the module of its own: what others keep in place of the disk does not reach it
  copies = (await import(['./copies', 'own'].join('?'))) as typeof copies
})
afterAll(() => void (real ? Object.defineProperty(globalThis, 'indexedDB', real) : delete (globalThis as { indexedDB?: unknown }).indexedDB))
beforeEach(() => { rows.clear(); late.clear(); made = 0 })

const [A, B] = ['Alfa', 'Otra'].map((name) => ({ ...newProject('a', name), rev: 5 })) as [ReturnType<typeof newProject>, ReturnType<typeof newProject>]
const now = async (): Promise<(string | null)[]> => { const p = (await copies.localOf('a'))!; return [p.meta.family, markOf(p)] }

test('two windows that keep different documents with one number: the mark is of the one that is kept', async () => {
  late.set(1, 30)
  await Promise.all([copies.keepLocal(A, 'de-alfa'), copies.keepLocal(B, 'de-otra')])
  expect(await now()).toEqual(['Otra', 'de-otra'])
})
test('a mark kept for another revision is not the mark of this copy', async () => {
  await copies.keepLocal(A, 'de-alfa')
  // an older page writes the copy, and knows nothing of marks
  await copies.disk.put('local/a', { ...B, rev: 6 })
  expect(await now()).toEqual(['Otra', null])
})
test('nor the mark of another document under the same number', async () => {
  await copies.keepLocal(A, 'de-alfa')
  await copies.disk.put('local/a', B)
  expect(await now()).toEqual(['Otra', null])
})
test('the mark is still of the copy after a round through the store, with a property that says nothing', async () => {
  await copies.keepLocal({ ...A, brief: undefined } as unknown as typeof A, 'de-alfa')
  expect(await now()).toEqual(['Alfa', 'de-alfa'])
})
test('a document kept without a mark does not take the one of before', async () => {
  await copies.keepLocal(A, 'de-alfa')
  await copies.keepLocal(B, null)
  expect(await now()).toEqual(['Otra', null])
})
test('read while another window writes: never one with the mark of the other', async () => {
  await copies.keepLocal(A, 'de-alfa')
  const reads = [now()]
  void copies.keepLocal(B, 'de-otra')
  for (let i = 0; i < 6; i++) { reads.push(now()); await Bun.sleep(1) }
  for (const r of await Promise.all(reads)) expect<(string | null)[][]>([['Alfa', 'de-alfa'], ['Otra', 'de-otra']]).toContainEqual(r)
})
