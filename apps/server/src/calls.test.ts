import { afterAll, expect, test } from 'bun:test'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { newComposition } from '@lab/lettering'
import { createApp } from './app'
import { createLab } from './lab'

const root = await mkdtemp(join(tmpdir(), 'fontlab-calls-')), lab = createLab({ root }), app = createApp(lab)
await lab.store.create('Lab Sans', 'demo')
afterAll(async () => {
  lab.stop()
  await rm(root, { recursive: true, force: true })
})
const send = async (path: string, json: object, headers: Record<string, string> = {}, to = app, method = 'POST') => {
  const r = await to.request(path, { method, headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(json) })
  return { status: r.status, text: await r.text(), type: r.headers.get('content-type'), run: r.headers.get('x-lab-run'), before: r.headers.get('idempotent-replayed') }
}
const key = (k: string, run?: string) => ({ 'Idempotency-Key': k, ...(run && { 'X-Lab-Run': run }) })
const create = (family: string, headers?: Record<string, string>, to = app) => send('/api/projects', { family }, headers, to)
const count = async () => (await lab.store.list()).length

test('the same key is one request: at the same time, later, and when it was refused', async () => {
  const before = await count(), both = await Promise.all([create('Una', key('a')), create('Una', key('a'))])
  expect(both[0].status).toBe(201)
  expect(both[1]).toEqual(both[0])
  // the same answer, and a word that its work had ended before
  expect(await create('Una', key('a'))).toEqual({ ...both[0], before: '1' })
  expect(await count()).toBe(before + 1)
  const refused = await create('', key('b'))
  expect(refused.status).toBe(400)
  expect(await create('', key('b'))).toEqual({ ...refused, before: '1' })
})
test('without a key, or with another, it is another request', async () => {
  const before = await count()
  for (const headers of [{}, {}, key('c'), key('d')]) expect((await create('Dos', headers)).status).toBe(201)
  expect(await count()).toBe(before + 4)
})
test('a key does not serve for something else', async () => {
  expect((await create('Tres', key('e'))).status).toBe(201)
  expect((await create('Cuatro', key('e'))).status).toBe(422)
  expect((await create('Tres', key('x'.repeat(201)))).status).toBe(400)
  // the same body on another route is another request; under another name of this computer, it is the same
  const input = { projectId: 'demo', input: { name: 'nasqa' } }
  await send('/api/tools/list_history', input, key('r'))
  expect((await send('/api/tools/list_proposals', input, key('r'))).status).toBe(422)
  expect((await send('http://127.0.0.1/api/tools/list_history', input, key('r'))).before).toBe('1')
})
test('a lab that started again refuses what was first sent to the one before, and does what was sent to it', async () => {
  const before = await count(), { run } = await create('', {}), next = createApp({ ...lab, calls: (await import('./calls')).createCalls() })
  expect(run).toBe(lab.calls.run)
  const r = await create('Cinco', key('f', run!), next)
  expect([r.status, JSON.parse(r.text).restarted, await count()]).toEqual([409, true, before])
  // the lab was reached for the first time by the second try
  expect((await create('Cinco', key('f', run!))).status).toBe(201)
})
test('when an answer is too old to be kept, its work is still not done again, and the newer ones stay', async () => {
  // an answer is some 2 600 bytes: two fit
  const before = await count(), small = createApp({ ...lab, calls: (await import('./calls')).createCalls({ room: 6000 }) }), keys = ['g1', 'g2', 'g3', 'g4', 'g5']
  for (const k of keys) expect((await create(`Seis ${k}`, key(k), small)).status).toBe(201)
  const again = await Promise.all(keys.map((k) => create(`Seis ${k}`, key(k), small)))
  expect(again.map((r) => r.status)).toEqual([409, 409, 409, 201, 201])
  expect(JSON.parse(again[0].text).done).toBe(true)
  expect(await count()).toBe(before + 5)
})
test('a body too large is refused by what it says of itself, before it is read', async () => {
  let read = false
  const body = new ReadableStream({ pull: (c) => { read = true; c.enqueue(new TextEncoder().encode('{}')); c.close() } }, { highWaterMark: 0 })
  const r = await app.fetch(new Request('http://localhost/api/projects', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': String(17 * 1024 * 1024), ...key('big') }, body }))
  expect([r.status, ((await r.json()) as { error: string }).error, read]).toEqual([400, 'Request body too large', false])
})
test('the read-only demo remembers no key: it has nothing to do twice', async () => {
  const demo = createApp(lab, { readOnly: true }), input = { projectId: 'demo', input: {} }
  expect((await send('/api/tools/list_history', input, key('demo'), demo)).before).toBeNull()
  expect((await send('/api/tools/list_history', input, key('demo'), demo)).before).toBeNull()
  expect((await create('Una', key('a'), demo)).status).toBe(403)
})
test('it holds for every route: one that limits the size of its body too', async () => {
  const composition = { ...newComposition('nasqa', 'ns'), rev: 0 }, put = () => send('/api/projects/demo/lettering/nasqa', { composition }, key('i'), app, 'PUT')
  const saved = await put()
  expect(saved.status).toBe(200)
  expect(await put()).toEqual({ ...saved, before: '1' })
})
