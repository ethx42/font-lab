import { afterAll, beforeAll, expect, spyOn, test } from 'bun:test'
import { mkdtemp, rename, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createApp } from './app'
import { disk } from './disk'
import { createLab } from './lab'
import { oneWeight } from './one-weight.fixture'
import { createReleaser } from './release'
import { runTool } from './tools'

/** The lab says what is at work, whoever asked for it, how the last one ended and what there is, and says when to ask again. */

let root: string, lab: ReturnType<typeof createLab>
beforeAll(async () => { root = await mkdtemp(join(tmpdir(), 'fontlab-running-')); lab = createLab({ root }) })
afterAll(async () => { await lab.stop(); await rm(root, { recursive: true, force: true }) })

const METRICS = { fonts: [{ path: '', upm: 1000, ascent: 950, descent: -250, lineGap: 0, widths: {} }] }
const gate = () => { const here = Promise.withResolvers<void>(), go = Promise.withResolvers<void>(); return { here: here.promise, go: () => go.resolve(), wait: async () => { here.resolve(); await go.promise } } }
/** The lab over a compiler that does `before` each of its jobs. `heard`: what it says each time that it gives news. */
const over = (before: (cmd: string, signal: AbortSignal) => unknown = () => {}) => {
  const worker = { request: async (cmd: string, p: any, _ms: unknown, signal: AbortSignal) => {
    await before(cmd, signal)
    if (cmd === 'qa') return { ots: [], fontbakery: [] }
    if (cmd === 'metrics') return METRICS
    await Bun.write(join(p.outDir, 'static/x-Regular.ttf'), 'fuente')
    return { files: [{ name: 'static/x-Regular.ttf', path: join(p.outDir, 'static/x-Regular.ttf'), bytes: 6, kind: 'ttf' }] }
  } }
  const its = { ...lab, releaser: createReleaser(lab.store, worker as never, lab.bus) }, app = createApp(its), demo = createApp(its, { readOnly: true })
  const post = (path: string, body: object = {}, to = app) => to.request(`/api/projects/${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  const told = async (id: string, to = app) => { const r = await to.request(`/api/projects/${id}/work`); return { status: r.status, body: (await r.json()) as any } }
  const heard: string[] = [], asks: Promise<unknown>[] = []
  const off = lab.bus.subscribe(({ event, data }) => { if (event === 'work:changed') asks.push(its.releaser.tell((data as { id: string }).id).then((t) => heard.push([t.release, t.qa].map((x) => `${x.running.length} ${x.last?.how ?? '-'} ${x.result ? 'result' : '-'}`).join(' | ')))) })
  return { its, app, demo, post, told, heard: async () => (off(), await Promise.all(asks), heard) }
}

test('a QA that an agent asked for is seen and stopped by whoever looks, and the release it made is there before it ends', async () => {
  const { here, go, wait } = gate(), { its, demo, post, told, heard } = over((cmd, signal) => { if (cmd !== 'qa') return; signal.addEventListener('abort', () => stopped.resolve()); return wait() }), stopped = Promise.withResolvers<void>()
  await lab.store.create('Ajena', 'ajena', oneWeight)
  expect((await told('ajena')).body).toEqual({ release: { running: [] }, qa: { running: [] } })
  const run = runTool({ lab: its, projectId: 'ajena', mode: 'propose', author: 'agent' }, 'run_qa', {}).then(() => 'done', (e) => e.message)
  await here
  const { release, qa } = (await told('ajena')).body
  expect(qa).toEqual({ running: [{ key: expect.any(String), at: expect.any(String) }] })
  expect(release).toMatchObject({ running: [], last: { how: 'done' }, result: { rev: 0, files: expect.any(Array) } })
  expect(release.result.paths).toBeUndefined()
  // the demo looks, and stops nothing
  expect([(await told('ajena', demo)).body.qa, (await post('ajena/qa/stop', { key: qa.running[0].key }, demo)).status]).toEqual([qa, 403])
  const stopping = post('ajena/qa/stop', { key: qa.running[0].key })
  await stopped.promise
  go()
  expect(((await (await stopping).json()) as any).stopped).toBe(true)
  expect(await run).toContain('Se detuvo el QA')
  expect((await told('ajena')).body.qa).toEqual({ running: [], last: { key: qa.running[0].key, how: 'stopped', message: expect.stringContaining('Se detuvo el QA'), at: expect.any(String), ms: expect.any(Number) } })
  const all = await heard()
  expect([all.at(-1), all.length]).toEqual(['0 done result | 0 stopped -', 3])
}, 30_000)

test('each one that ends says how, in the words its own asker had, and leaves the result there is', async () => {
  let broken = false
  const { post, told, heard } = over((cmd) => { if (broken && cmd === 'qa') throw new Error('roto') })
  await lab.store.create('Propia', 'propia', oneWeight)
  const { mark } = (await (await post('propia/qa')).json()) as any
  const good = (await told('propia')).body
  expect(good).toMatchObject({ release: { running: [], result: { mark } }, qa: { running: [], last: { how: 'done' }, result: { mark, at: expect.any(String) } } })
  broken = true
  const { error } = (await (await post('propia/qa')).json()) as any
  expect((await told('propia')).body.qa).toMatchObject({ running: [], last: { how: 'failed', message: error }, result: good.qa.result })
  // each time that something changes: it begins, its release is there, it ends; and again, without a release
  expect((await heard()).length).toBe(5)
}, 30_000)

test('a new release keeps the failures of the QA before it, told as of files that are no longer there, until another QA', async () => {
  const FAIL = { ots: [{ file: 'a.ttf', pass: false }], fontbakery: [] }
  let give = async (): Promise<unknown> => FAIL
  const worker = { request: async (cmd: string, p: any) => {
    if (cmd === 'qa') return give()
    if (cmd === 'metrics') return METRICS
    await Bun.write(join(p.outDir, 'static/x-Regular.ttf'), 'fuente')
    return { files: [{ name: 'static/x-Regular.ttf', path: join(p.outDir, 'static/x-Regular.ttf'), bytes: 6, kind: 'ttf' }] }
  } }
  const its = { ...lab, releaser: createReleaser(lab.store, worker as never, lab.bus) }, app = createApp(its), p = await lab.store.create('Remiendo', 'remiendo', oneWeight)
  const ask = async (work: string) => { const r = await app.request(`/api/projects/remiendo/${work}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }); return (await r.json()) as any }, told = async () => (await its.releaser.tell('remiendo')).qa.result
  // with none there is nothing to keep
  await ask('release')
  expect(await told()).toBeUndefined()
  const found = await ask('qa')
  expect(await told()).toEqual(found)
  expect(found).not.toHaveProperty('earlier')
  // the same document again, and again: nobody has checked these files
  for (const _ of [1, 2]) {
    const { files } = await ask('release')
    expect(await told()).toEqual({ ...found, earlier: true })
    expect(files.map((f: { name: string }) => f.name)).not.toContain('qa.json')
  }
  // one that gives no result leaves it as what it is, and says so to whoever waited
  const logged = spyOn(console, 'error').mockImplementation(() => {})
  give = async () => { throw new Error('roto') }
  const earlier = { rev: p.rev, mark: found.mark, earlier: true }
  expect((await ask('qa')).kept).toEqual(earlier)
  logged.mockRestore()
  expect(await told()).toEqual({ ...found, earlier: true })
  // a QA checks the files there are, whatever is kept, and an agent hears of these
  give = async () => ({ ots: [{ file: 'a.ttf', pass: true }], fontbakery: [] })
  expect((await runTool({ lab: its, projectId: 'remiendo', mode: 'propose', author: 'agent' }, 'run_qa', {})).text).toContain('OTS: 1/1 pass')
  expect(await told()).toMatchObject({ ots: [{ pass: true }] })
  expect(await told()).not.toHaveProperty('earlier')
  // of a release that is set aside, as when a typeface comes back from the trash with another name
  const manifest = join(lab.store.dir('remiendo'), 'build', 'release.json')
  await rename(manifest, `${manifest}.aside`)
  expect(await told()).toHaveProperty('earlier', true)
  // one that is not whole is nothing to keep, and stops no release
  await Bun.write(join(root, 'remiendo', 'build', 'qa.json'), '{"rev":')
  expect((await ask('release')).files).toHaveLength(3)
  expect(await told()).toBeUndefined()
}, 30_000)

test('what is told is of one moment: a QA that ends while the files are being read is told with its result', async () => {
  const { its, post } = over()
  await lab.store.create('Momento', 'momento', oneWeight)
  await post('momento/qa')
  const old = (await its.releaser.tell('momento')).qa.result.at, { here, go, wait } = gate(), { read } = disk
  let first = true
  // its result has been read by then, and the release is read later
  disk.read = async (path) => { const was = await read(path); if (first && String(path).includes('release.json')) { first = false; await wait() } return was }
  try {
    const telling = its.releaser.tell('momento')
    await here
    await Bun.sleep(20)
    await post('momento/qa')
    go()
    const { result, last } = (await telling).qa
    expect([result.at === old, last?.how, last!.at >= result.at]).toEqual([false, 'done', true])
  } finally { disk.read = read }
}, 30_000)

test('a typeface that is not there has no work to tell of once it is born, however it was asked for', async () => {
  const { post, told } = over()
  for (const body of [{}, { wait: false }]) for (const work of ['release', 'qa']) expect((await post(`fantasma/${work}`, body)).status).toBe(404)
  await lab.store.create('Fantasma', 'fantasma', oneWeight)
  expect((await told('fantasma')).body).toEqual({ release: { running: [] }, qa: { running: [] } })
  // and a body that is nothing asks for the same as none
  expect((await post('fantasma/release', null as never)).status).toBe(200)
}, 30_000)

test('a typeface born with the name of one that was deleted has no work behind it, and one that is not there is not told', async () => {
  const { post, told } = over()
  await lab.store.create('Efímera', 'efimera', oneWeight)
  await post('efimera/release')
  expect((await told('efimera')).body.release.last.how).toBe('done')
  const gone = await lab.store.remove('efimera')
  expect((await told('efimera')).status).toBe(404)
  await lab.store.erase(gone.entry)
  await lab.store.create('Efímera', 'efimera', oneWeight)
  expect((await told('efimera')).body).toEqual({ release: { running: [] }, qa: { running: [] } })
}, 30_000)

test('asked not to wait, the lab answers when it begins, and when it has the order to stop: what comes of them is told', async () => {
  const { here, go, wait } = gate(), { post, app, told } = over((cmd) => (cmd === 'qa' ? wait() : undefined))
  await lab.store.create('Pronta', 'pronta', oneWeight)
  const ask = async (path: string, key: string, body: object) => { const r = await app.request(`/api/projects/${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key }, body: JSON.stringify(body) }); return [r.status, await r.json()] }
  // not there yet
  expect(await ask('pronta/qa/stop', 's0', { key: 'mine', wait: false })).toEqual([200, { asked: false }])
  // both are answered while the work is still held
  expect(await ask('pronta/qa', 'mine', { wait: false })).toEqual([202, { begun: true }])
  expect((await told('pronta')).body.qa.running).toEqual([{ key: 'mine', at: expect.any(String) }])
  // sent again, it is not done twice
  expect(await ask('pronta/qa', 'mine', { wait: false })).toEqual([202, { begun: true }])
  expect((await told('pronta')).body.qa.running).toHaveLength(1)
  await here
  expect(await ask('pronta/qa/stop', 's1', { key: 'mine', wait: false })).toEqual([200, { asked: true }])
  expect((await told('pronta')).body.qa.running).toHaveLength(1)
  // whoever waits hears it once it is over
  const waits = post('pronta/qa/stop', { key: 'mine' })
  go()
  expect(((await (await waits).json()) as any).stopped).toBe(true)
  expect((await told('pronta')).body.qa).toMatchObject({ running: [], last: { key: 'mine', how: 'stopped' } })
  expect((await ask('no-esta/qa', 'k', { wait: false }))[0]).toBe(404)
  expect((await ask('no-esta/qa/stop', 'k2', { key: 'k', wait: false }))[0]).toBe(404)
}, 30_000)

test('one that fails with nobody waiting, and in a way not foreseen, is told in plain words, and its reason is in the log of the server', async () => {
  const { its, post, told } = over(), logged = spyOn(console, 'error').mockImplementation(() => {}), { get } = lab.store, reason = new TypeError('roto')
  await lab.store.create('Sola', 'sola', oneWeight)
  const ended = new Promise<void>((yes) => its.bus.subscribe(({ event }) => { if (event === 'work:changed') void its.releaser.tell('sola').then(({ qa }) => qa.last && yes()) }))
  let asks = 0
  // the route finds it, and the work does not
  const broken = spyOn(lab.store, 'get').mockImplementation(async (id) => { if (++asks > 1) throw reason; return get(id) })
  try {
    expect((await post('sola/qa', { wait: false })).status).toBe(202)
    await ended
    broken.mockRestore()
    expect((await told('sola')).body.qa).toMatchObject({ running: [], last: { how: 'failed', message: expect.stringMatching(/^El QA no se terminó: el laboratorio falló\./) } })
    expect(logged).toHaveBeenCalledWith(reason)
  } finally { broken.mockRestore(); logged.mockRestore() }
}, 30_000)
