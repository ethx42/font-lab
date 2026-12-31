/// <reference types="bun" />
import { afterEach, beforeEach, expect, spyOn, test } from 'bun:test'
import { newProject } from '@lab/engine'
import { runQa, runRelease, stopWork } from './actions'
import type { LabWork } from './api'
import { begin, noRefusal, reset, seed } from './state.fixture'
import { useStore } from './store'
import { askWork, jobOf, useWork, type Work } from './work'

/** A release and a QA that run for minutes. The lab here answers when the test says, one request at a time, so what is told is the order. What it has is `lab`, and it says so at once unless `slow`. */
type Asked = { path: string; key: unknown; signal: unknown; answer: (body: object, status?: number) => void; lose: () => void }
const realFetch = globalThis.fetch, before = useStore.getState(), open = (id: string) => seed(useStore, { ...begin(newProject(id, id)), server: 'online', readOnly: false, dirty: false })
let asked: Asked[], waiting: ((a: Asked) => void)[], quiet: { mockRestore: () => void }[], lab: Record<string, LabWork | undefined>, slow: boolean
/** The next request that the page sends. */
const next = () => new Promise<Asked>((got) => { const a = asked.shift(); a ? got(a) : waiting.push(got) })
const job = (k: Work, id = 'x') => jobOf(k, id)
const nothing = (): LabWork => ({ qa: { running: [] }, release: { running: [] } })
/** The lab begins, or ends, the one with that key, whoever asked for it. */
const starts = (k: Work, key: unknown, id = 'x') => { (lab[id] ??= nothing())[k].running.push({ key: String(key), at: '2026-12-31T10:00:00.000Z' }) }
let ends = 0
const over = (k: Work, key: unknown, last: object, result?: object, id = 'x') => {
  const told = (lab[id] ??= nothing())[k]
  told.running = told.running.filter((r) => r.key !== key)
  told.last = { key: String(key), at: `2026-12-31T11:00:${String(++ends).padStart(2, '0')}.000Z`, ...last } as never
  if (result) told.result = result as never
}

beforeEach(() => {
  asked = []; waiting = []; lab = { x: nothing(), y: nothing() }; slow = false
  quiet = [spyOn(console, 'error').mockImplementation(() => {}), spyOn(console, 'warn').mockImplementation(() => {})]
  globalThis.fetch = ((path: string, { headers, body, signal }: RequestInit) => {
    const { promise, resolve, reject } = Promise.withResolvers<Response>()
    const a: Asked = { path, key: path.endsWith('/stop') ? JSON.parse(String(body)).key : (headers as Record<string, string>)?.['idempotency-key'], signal, answer: (b, status = 200) => resolve(new Response(JSON.stringify(b), { status })), lose: () => reject(new TypeError('Failed to fetch')) }
    const its = path.match(/projects\/(\w+)\/work$/)?.[1]
    if (its && !slow) return lab[its] ? a.answer(lab[its]) : a.lose(), promise
    const got = waiting.shift()
    got ? got(a) : asked.push(a)
    return promise
  }) as never
  useWork.setState({ lab: {}, page: {} })
  open('x')
})
afterEach(() => { globalThis.fetch = realFetch; quiet.forEach((q) => q.mockRestore()); reset(useStore, before); noRefusal() })

const release = (rev: number) => ({ rev, mark: `m${rev}`, at: `2026-12-31T10:00:0${rev}.000Z`, files: [], css: '' }), checked = (rev: number) => ({ rev, mark: `m${rev}`, ots: [], fontbakery: [] })
const works = [['qa', runQa, checked], ['release', runRelease, release]] as const
const STOPPED = { how: 'stopped', message: 'Se detuvo antes de terminar.' }

test.each(works)('%s: stopped in time, by the name it was asked with, and in the words of the lab', async (k, run) => {
  const going = run(), work = await next()
  expect([work.path, job(k).status, work.signal]).toEqual([`/api/projects/x/${k}`, 'running', undefined])
  starts(k, work.key)
  const stopping = stopWork(k), stop = await next()
  expect([stop.path, stop.key]).toEqual([`/api/projects/x/${k}/stop`, work.key])
  expect(work.key).toBeString()
  expect(job(k)).toMatchObject({ status: 'running', stopping: true })
  // pressed again, it asks for nothing more
  await stopWork(k)
  expect(asked).toEqual([])
  over(k, work.key, STOPPED)
  work.answer({ stopped: true })
  await going
  stop.answer({ stopped: true })
  await stopping
  expect(job(k)).toEqual({ status: 'stopped', says: 'Se detuvo antes de terminar.', result: undefined })
})

test.each(works)('%s: a stop that overtakes its request finds nothing, and is asked again until it does', async (k, run) => {
  const going = run(), work = await next(), stopping = stopWork(k)
  for (let i = 0; i < 2; i++) {
    (await next()).answer({ stopped: false })
    expect(job(k)).toMatchObject({ status: 'running', stopping: true, says: undefined })
  }
  const found = await next()
  expect(found.key).toBe(work.key)
  over(k, work.key, STOPPED)
  found.answer({ stopped: true })
  await stopping
  work.answer({ stopped: true })
  await going
  expect(job(k)).toMatchObject({ status: 'stopped', says: 'Se detuvo antes de terminar.' })
})

test.each(works)('%s: too late, it finished and that is what is said, whichever answer comes first', async (k, run, result) => {
  for (const first of ['work', 'stop']) {
    const going = run(), work = await next(), stopping = stopWork(k), stop = await next()
    over(k, work.key, { how: 'done', ms: 10 }, result(2))
    const late = () => stop.answer({ stopped: false }), done = () => work.answer(result(2))
    if (first === 'work') { done(); await going; late() } else { late(); await Promise.resolve(); done(); await going }
    // asked again in between, it hears the same
    while (await Promise.race([stopping.then(() => false), Bun.sleep(0).then(() => true)])) asked.shift()?.answer({ stopped: false })
    expect(job(k)).toMatchObject({ status: 'done', result: { rev: 2 }, says: expect.stringMatching(/terminó antes de poder detenerlo/) })
  }
  // and the next one does not say it
  const going = run(), work = await next()
  over(k, work.key, { how: 'done' }, result(3))
  work.answer(result(3))
  await going
  expect([job(k).status, job(k).says]).toEqual(['done', undefined])
})

test.each(works)('%s: stopped before the lab was asked, it is not asked', async (k, run) => {
  const going = run()
  await stopWork(k)
  await going
  expect([asked, job(k).status, job(k).says]).toEqual([[], 'stopped', expect.stringContaining('se detuvo antes de empezar')])
})

test('a stop that could not be asked gives the button back, and the work goes on to its own end', async () => {
  const going = runQa(), work = await next()
  for (const fail of [(a: Asked) => a.lose(), (a: Asked) => a.answer({ error: 'x' }, 500)]) {
    const stopping = stopWork('qa')
    fail(await next())
    await stopping
    expect(job('qa')).toMatchObject({ status: 'running', stopping: false, says: expect.stringMatching(/No se pudo confirmar.*Vuelve a intentarlo\.$/) })
  }
  over('qa', work.key, { how: 'done' }, checked(1))
  work.answer(checked(1))
  await going
  expect(job('qa').status).toBe('done')
})

test('each project has its own: one that runs is still there, and can be stopped, after another ran meanwhile', async () => {
  const first = runQa(), one = await next()
  open('y')
  const second = runQa(), two = await next()
  expect([one.path, two.path]).toEqual(['/api/projects/x/qa', '/api/projects/y/qa'])
  over('qa', two.key, { how: 'done' }, checked(7), 'y')
  two.answer(checked(7))
  await second
  expect([job('qa').status, job('qa', 'y').status]).toEqual(['running', 'done'])
  open('x')
  const stopping = stopWork('qa'), stop = await next()
  expect(stop.key).toBe(one.key)
  over('qa', one.key, STOPPED)
  stop.answer({ stopped: true })
  one.answer({ stopped: true })
  await Promise.all([first, stopping])
  expect([job('qa').status, job('qa', 'y').result?.rev]).toEqual(['stopped', 7])
})

test('one that runs is not asked for twice, and with nothing running there is nothing to stop', async () => {
  await stopWork('qa')
  const going = runQa(), work = await next()
  await runQa()
  expect(asked).toEqual([])
  work.answer(checked(1))
  await going
  await stopWork('qa')
  expect(asked).toEqual([])
})

test('one that failed keeps the earlier result as an earlier one, and one the lab never began says why', async () => {
  lab.x!.qa.result = checked(3) as never
  let going = runQa(), work = await next()
  over('qa', work.key, { how: 'failed', message: 'El QA no se terminó.' })
  work.answer({ error: 'El QA no se terminó.' }, 500)
  await going
  expect(job('qa')).toEqual({ status: 'error', says: 'El QA no se terminó.', result: checked(3) as never })
  going = runQa()
  ;(await next()).answer({ error: 'Solo lectura.' }, 403)
  await going
  expect(job('qa')).toMatchObject({ status: 'error', says: 'Solo lectura.' })
  // and once another ends, that is the last
  over('qa', 'other', { how: 'done' }, checked(4))
  await askWork('x')
  expect(job('qa')).toMatchObject({ status: 'done', result: { rev: 4 } })
})

test('when nobody answers, the page says that it does not know how it ended, and an earlier result is not taken for its own', async () => {
  over('release', 'before', { how: 'done' }, release(1))
  await askWork('x')
  const was = lab.x
  for (const gone of [(a: Asked) => a.lose(), (a: Asked) => a.answer({}, 502), (a: Asked) => a.answer(release(2))]) {
    lab.x = was
    const going = runRelease(), work = await next()
    lab.x = undefined
    gone(work)
    await going
    expect(job('release')).toMatchObject({ status: 'error', says: expect.stringMatching(/^Se perdió la conexión.*no se sabe cómo terminó el release.*vuelve a intentarlo\.$/), result: { rev: 1 } })
  }
})

test('the line of the request is cut and the work goes on: it still runs here, and its end is heard', async () => {
  const going = runQa(), work = await next()
  starts('qa', work.key)
  work.lose()
  await going
  expect(job('qa')).toMatchObject({ status: 'running', key: work.key })
  over('qa', work.key, { how: 'done' }, checked(2))
  await askWork('x')
  expect(job('qa')).toMatchObject({ status: 'done', result: { rev: 2 } })
})

test.each(works)('%s: one that this page did not ask for is shown, can be stopped, and its result comes in when it ends', async (k, run, result) => {
  starts(k, 'theirs')
  await askWork('x')
  expect(job(k)).toMatchObject({ status: 'running', key: 'theirs', since: '2026-12-31T10:00:00.000Z' })
  // nobody asks for a second one on top
  await run()
  expect(asked).toEqual([])
  const stopping = stopWork(k), stop = await next()
  expect([stop.path, stop.key, job(k).stopping]).toEqual([`/api/projects/x/${k}/stop`, 'theirs', true])
  over(k, 'theirs', STOPPED)
  stop.answer({ stopped: true })
  await stopping
  expect(job(k)).toMatchObject({ status: 'stopped', says: 'Se detuvo antes de terminar.' })
  starts(k, 'another')
  await askWork('x')
  expect(job(k)).toMatchObject({ status: 'running', key: 'another', stopping: false })
  over(k, 'another', { how: 'done', ms: 5 }, result(4))
  await askWork('x')
  expect(job(k)).toEqual({ status: 'done', says: undefined, ms: 5, result: result(4) as never })
})

test('the release that a QA made takes the place of the one on screen while the QA goes on', async () => {
  over('release', 'r', { how: 'failed', message: 'Falló.' }, release(1))
  starts('qa', 'q')
  await askWork('x')
  expect(job('release')).toMatchObject({ status: 'error', result: { rev: 1 } })
  lab.x!.release = { running: [], last: { how: 'done', at: '2026-12-31T12:00:00.000Z' }, result: release(2) }
  await askWork('x')
  expect([job('release').status, job('release').result?.rev, job('qa').status]).toEqual(['done', 2, 'running'])
})

test('an answer that comes late does not undo a newer one, and with the lab gone nothing is said to run', async () => {
  slow = true
  const old = askWork('x'), a = await next(), later = askWork('x'), b = await next()
  over('qa', 'q', { how: 'done' }, checked(2))
  b.answer(lab.x!)
  await later
  a.answer({ ...nothing(), qa: { running: [{ key: 'q', at: 'then' }] } })
  await old
  expect(job('qa')).toMatchObject({ status: 'done', result: { rev: 2 } })
  slow = false
  starts('qa', 'z')
  await askWork('x')
  expect(job('qa').status).toBe('running')
  lab.x = undefined
  await askWork('x')
  expect(job('qa')).toMatchObject({ status: 'done', result: { rev: 2 } })
})
