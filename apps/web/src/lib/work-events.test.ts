/// <reference types="bun" />
import { afterEach, beforeEach, expect, test } from 'bun:test'
import { newProject } from '@lab/engine'
import { listenWith } from './events.fixture'
import { catchUp, startEvents } from './persistence'
import { begin, noRefusal, reset, seed } from './state.fixture'
import { useStore } from './store'
import { useWork } from './work'

/** The line with the lab as a browser has it: a named event is heard only by whoever listens to that name. */
let line: Line | undefined
class Line {
  on = new Map<string, (e: { data: string }) => void>()
  onopen?: () => void
  constructor() { line = this }
  addEventListener(type: string, on: (e: { data: string }) => void) { this.on.set(type, on) }
  close() {}
}
const real = globalThis.fetch, was = useStore.getState()
let asked: string[], hangUp: () => void
beforeEach(() => {
  asked = []
  globalThis.fetch = (async (path: string) => { const id = String(path).match(/projects\/(\w+)\/work$/)?.[1]; if (id) asked.push(id); return Response.json([]) }) as never
  hangUp = listenWith(Line)
  seed(useStore, { ...begin(newProject('x', 'x')), server: 'online', readOnly: false, dirty: false })
})
afterEach(() => { hangUp(); globalThis.fetch = real; reset(useStore, was); noRefusal() })

test('the page asks how the work of its typeface is when the lab says that something changed, and not for that of another', async () => {
  const close = startEvents()
  await Bun.sleep(0)
  asked = []
  for (const id of ['y', 'x']) line!.on.get('work:changed')?.({ data: JSON.stringify({ id }) })
  close()
  expect(asked).toEqual(['x'])
})

test('and each time that it catches up with the lab, for what it may have missed', async () => {
  await catchUp()
  expect(asked).toEqual(['x'])
})

test('and with the event of the delete it forgets what it knew of the work of that typeface, which another may be born with the name of', async () => {
  const close = startEvents(), left = { qa: { running: [] }, release: { running: [], last: { key: 'k', how: 'failed', at: 't' } } }
  await Bun.sleep(0)
  // the lab lists none from here on
  useStore.setState({ projects: [{ id: 'y', family: 'Y' }] })
  useWork.setState({ lab: { y: left } as never, page: { y: { release: { mine: { key: 'k', how: 'error', says: 'roto' } } } } })
  line!.on.get('project:deleted')?.({ data: JSON.stringify({ id: 'y' }) })
  await Bun.sleep(5)
  close()
  const { lab, page } = useWork.getState()
  expect(['y' in lab, 'y' in page]).toEqual([false, false])
})

test('also when another was born with that name before the list was read, so that it never left it', async () => {
  const close = startEvents(), projects = [{ id: 'y', family: 'Y' }]
  await Bun.sleep(0)
  globalThis.fetch = (async () => Response.json(projects)) as never
  useStore.setState({ projects })
  useWork.setState({ page: { y: { release: { mine: { key: 'k', how: 'error', says: 'roto' } } } } })
  line!.on.get('project:deleted')?.({ data: JSON.stringify({ id: 'y' }) })
  await Bun.sleep(5)
  close()
  expect(['y' in useWork.getState().page, useStore.getState().projects.map((p) => p.id)]).toEqual([false, ['y']])
})

test('and asks again when the open one comes back, which it never stopped being on the page', async () => {
  const close = startEvents()
  await Bun.sleep(0)
  useStore.setState({ projects: [{ id: 'x', family: 'X' }] })
  asked = []
  for (const type of ['project:deleted', 'project:restored']) line!.on.get(type)?.({ data: JSON.stringify({ id: 'x' }) })
  close()
  expect(asked).toEqual(['x'])
})
