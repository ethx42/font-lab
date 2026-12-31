import { afterEach, expect, test } from 'bun:test'
import { act } from 'react'
import { useBroken } from '../lib/damaged'
import { fieldOf, onScreen, type Fake } from '../lib/dom.fixture'
import { begin, reset } from '../lib/state.fixture'
import { useStore } from '../lib/store'
import { EmptyLab, Trash, useTrash } from './Trash'

const realFetch = globalThis.fetch, was = useStore.getState().project, trash = useTrash.getState(), broken = useBroken.getState()
afterEach(() => { globalThis.fetch = realFetch; reset(useTrash, trash); reset(useBroken, broken); reset(useStore, begin(was)) })

/** Every request waits until the test answers it. */
const held = () => {
  const asked: { path: string; answer: (body: unknown, status?: number) => Promise<void> }[] = []
  globalThis.fetch = ((url: string) => new Promise<Response>((done) => asked.push({
    path: url.replace(/^https?:\/\/[^/]+/, ''),
    answer: async (body, status = 200) => { done(Response.json(body, { status })); await new Promise((r) => setTimeout(r, 20)) },
  }))) as never
  return (path: RegExp) => asked.filter((a) => path.test(a.path))
}
const LIST = /^\/api\/projects\b/, title = (screen: Fake) => screen.all('H1')[0].textContent

test('an empty lab keeps the last answer, whatever order they come in', async () => {
  const asked = held()
  reset(useStore, { ...begin(was), projects: [] })
  await onScreen(<EmptyLab />, async (screen) => {
    await act(async () => useStore.setState({ projects: [] }))
    const [first, last] = asked(LIST)
    await act(() => last.answer([]))
    expect(title(screen)).toBe('No hay ninguna tipografía')
    await act(() => first.answer({ error: 'x' }, 400))
    expect(title(screen)).toBe('No hay ninguna tipografía')
  })
})

test('an answer that comes after the empty lab has gone is let go', async () => {
  const asked = held()
  reset(useStore, { ...begin(was), projects: [] })
  await onScreen(<EmptyLab />, async () => {})
  await asked(LIST)[0].answer([])
})

test('an answer that comes after the question of emptying the trash has gone is let go', async () => {
  const asked = held(), entry = (id: string) => ({ entry: `${id}-1`, id, family: id, deletedAt: '2026-12-31T10:00:00Z' })
  reset(useTrash, { open: true, entries: [entry('una'), entry('otra')] as never })
  await onScreen(<Trash />, async (screen) => {
    await fieldOf(() => screen.all('BUTTON').find((b) => b.textContent.startsWith('Vaciar papelera'))!).click()
    expect(asked(/uses/).length).toBe(2)
  })
  for (const a of asked(/uses/)) await a.answer({ usedBy: [] })
})
