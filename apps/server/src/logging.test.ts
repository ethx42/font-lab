import { afterAll, afterEach, beforeAll, expect, spyOn, test } from 'bun:test'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createApp } from './app'
import { createLab } from './lab'

let root: string
let lab: ReturnType<typeof createLab>
let app: ReturnType<typeof createApp>
const realList = () => lab.store.list

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'fontlab-log-'))
  lab = createLab({ root })
  app = createApp(lab)
  await lab.store.create('Lab Sans', 'demo')
})
afterAll(async () => {
  lab.stop()
  await rm(root, { recursive: true, force: true })
})
const spies: { mockRestore: () => void }[] = []
afterEach(() => spies.splice(0).forEach((s) => s.mockRestore()))
const lines = (spy: { mock: { calls: unknown[][] } }) => spy.mock.calls.map((c) => c[0]).filter((x): x is string => typeof x === 'string' && x.startsWith('[font-lab]'))

test('a 5xx API request logs one line with method, path, status and duration, never the body', async () => {
  const error = spyOn(console, 'error').mockImplementation(() => {})
  spies.push(error)
  const list = realList()
  lab.store.list = async () => {
    throw new Error('boom')
  }
  try {
    const res = await app.request('/api/projects?secret=x')
    expect(res.status).toBe(500)
  } finally {
    lab.store.list = list
  }
  const logged = lines(error)
  expect(logged).toHaveLength(1)
  expect(logged[0]).toMatch(/^\[font-lab\] GET \/api\/projects 500 \d+ ms$/)
})

test('a quick API request below 5xx logs nothing', async () => {
  const error = spyOn(console, 'error').mockImplementation(() => {})
  const warn = spyOn(console, 'warn').mockImplementation(() => {})
  spies.push(error, warn)
  expect((await app.request('/api/projects/demo', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ project: { nope: 1 } }) })).status).toBeLessThan(500)
  expect((await app.request('/api/health')).status).toBe(200)
  expect([...lines(error), ...lines(warn)]).toEqual([])
})
