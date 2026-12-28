import { afterAll, expect, spyOn, test } from 'bun:test'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { newComposition } from '@lab/lettering'
import { createApp } from './app'
import { createLab } from './lab'

const root = await mkdtemp(join(tmpdir(), 'fontlab-calls-')), lab = createLab({ root }), app = createApp(lab)
await lab.store.create('Lab Sans', 'demo')
afterAll(async () => {
  await lab.stop()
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
test('the query is part of what a key stands for', async () => {
  const input = { projectId: 'demo', input: {} }
  expect((await send('/api/tools/list_history?a=1', input, key('q'))).status).toBe(200)
  expect((await send('/api/tools/list_history?a=2', input, key('q'))).status).toBe(422)
})
test('only so many keys are remembered, the oldest forgotten first; after that, one sent again that is not known is refused, not done', async () => {
  const few = createApp({ ...lab, calls: (await import('./calls')).createCalls({ most: 3 }) }), { run } = await create('', {}, few)
  const before = await count(), again = (k: string) => create(`Siete ${k}`, key(k, run!), few), first = (k: string) => create(`Siete ${k}`, key(k), few)
  for (const k of ['h1', 'h2', 'h3']) expect((await first(k)).status).toBe(201)
  // at the limit nothing is forgotten: all are given back, and one that never arrived is done
  for (const k of ['h1', 'h2', 'h3']) expect((await again(k)).before).toBe('1')
  expect(await count()).toBe(before + 3)
  // one more: the first is forgotten
  expect((await first('h4')).status).toBe(201)
  for (const k of ['h2', 'h3', 'h4']) expect((await again(k)).before).toBe('1')
  for (const k of ['h1', 'never-arrived']) {
    const r = await again(k)
    expect([r.status, JSON.parse(r.text).forgotten]).toEqual([409, true])
  }
  expect(await count()).toBe(before + 4)
  // one sent for the first time is like any other
  expect((await first('h5')).status).toBe(201)
})
test('an answer given again has the headers of the first', async () => {
  const headers = { 'Content-Type': 'application/json', ...key('render') }, body = JSON.stringify({ composition: newComposition('nasqa', 'ns') })
  const render = async () => {
    const r = await app.request('/api/projects/demo/lettering/render', { method: 'POST', headers, body })
    return { status: r.status, bytes: Bun.hash(await r.arrayBuffer()), ...Object.fromEntries(['content-type', 'cache-control', 'content-security-policy', 'x-content-type-options', 'x-render-ms', 'x-render-points'].map((h) => [h, r.headers.get(h)])) }
  }
  const one = await render()
  expect(one).toMatchObject({ status: 200, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' })
  expect(await render()).toEqual(one)
})
test('a call still at work is never forgotten, however many come after it', async () => {
  const { run, once } = (await import('./calls')).createCalls({ most: 1 }), answer = { status: 200, headers: [] as [string, string][], bytes: new Uint8Array() }
  let works = 0, end = () => {}
  const slow = () => (works++, new Promise<typeof answer>((r) => (end = () => r(answer))))
  const first = once('slow', 'print', undefined, slow)
  for (const k of ['i1', 'i2']) await once(k, 'print', undefined, async () => answer)
  const again = once('slow', 'print', run, slow)
  end()
  await Promise.all([first, again])
  expect(works).toBe(1)
})
test('who may read an answer is said to each that asks, not given again from the first', async () => {
  const headers = { 'Content-Type': 'application/json', ...key('cors') }, body = JSON.stringify({ projectId: 'demo', input: {} })
  const ask = (more: Record<string, string>) => app.request('/api/tools/list_history', { method: 'POST', headers: { ...headers, ...more }, body })
  expect((await ask({ Origin: 'http://localhost:5317' })).headers.get('access-control-allow-origin')).toBe('http://localhost:5317')
  expect((await ask({})).headers.get('access-control-allow-origin')).toBeNull()
})
test('the room of a forgotten key\'s answer is given back: it does not push out those still known', async () => {
  const { run, once } = (await import('./calls')).createCalls({ room: 1000, most: 2 })
  const answer = (size: number) => async () => ({ status: 200, headers: [] as [string, string][], bytes: new Uint8Array(size) })
  // the third key forgets the first and its 600 bytes; with them given back, the fourth answer fits beside the third
  for (const [k, size] of [['r1', 600], ['r2', 100], ['r3', 100], ['r4', 350]] as const) await once(k, 'print', undefined, answer(size))
  expect((await once('r3', 'print', run, answer(0))).bytes.length).toBe(100)
})
test('a body that says its size is read once, for the key and for the route; one that does not is still counted by the route', async () => {
  const body = JSON.stringify({ composition: { ...newComposition('medida', 'ns'), rev: 0 } }), json = { 'Content-Type': 'application/json' }, copied = spyOn(Request.prototype, 'clone')
  const server = Bun.serve({ port: 0, hostname: '127.0.0.1', fetch: app.fetch }), url = `http://127.0.0.1:${server.port}/api/projects/demo/lettering/medida`
  // a stream made by hand goes out without a size; the body of a Response goes out with one
  const flow = (t: string) => new ReadableStream({ async pull(c) { await Bun.sleep(1); c.enqueue(new TextEncoder().encode(t)); c.close() } })
  try {
    const put = (k: string, sent: string | ReadableStream) => fetch(url, { method: 'PUT', headers: { ...json, ...key(k) }, body: sent, keepalive: false })
    expect((await put('sized', body)).status).toBe(200)
    expect(copied).not.toHaveBeenCalled()
    expect((await put('sized', body)).headers.get('idempotent-replayed')).toBe('1')
    expect((await put('streamed', flow(JSON.stringify({ composition: { ...newComposition('medida', 'nsn'), rev: 1 } })))).status).toBe(200)
    // 300 kB: over what this route takes and under what a key may carry
    const refused = await put('long', flow(' '.repeat(300 * 1024) + body))
    expect([refused.status, ((await refused.json()) as { error: string }).error]).toEqual([400, 'Request body too large'])
  } finally {
    copied.mockRestore()
    server.stop(true)
  }
})

test('a failure that changed nothing is done again when it is sent again, though the lab has forgotten other keys', async () => {
  const { run, once } = (await import('./calls')).createCalls({ most: 2 }), { changed } = await import('./disk')
  const answer = (status: number) => ({ status, headers: [] as [string, string][], bytes: new Uint8Array() })
  for (const k of ['s1', 's2']) await once(k, 'print', undefined, async () => answer(200))
  expect(await once('s3', 'print', undefined, async () => answer(500))).toEqual({ ...answer(500), before: false })
  expect(once('s1', 'print', run, async () => answer(200))).rejects.toThrow('no longer keeps keys')
  // both that wait for the second try are given what it gets
  const both = await Promise.all([once('s3', 'print', run, async () => (changed(), answer(503))), once('s3', 'print', run, async () => answer(200))])
  expect(both.map((a) => [a.status, a.before])).toEqual([[503, false], [503, false]])
  // that one had changed something
  expect(await once('s3', 'print', run, async () => answer(200))).toEqual({ ...answer(503), before: true })
})
