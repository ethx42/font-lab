/// <reference types="bun" />
import { afterEach, beforeEach, expect, spyOn, test } from 'bun:test'
import { newProject } from '@lab/engine'
import { runQa, runRelease, stopWork, useJobs, type Work } from './actions'
import { begin, noRefusal, reset, seed } from './state.fixture'
import { useStore } from './store'

/** A release and a QA that run for minutes. The lab here answers when the test says, one request at a time, so what is told is the order. */
type Asked = { path: string; key: unknown; signal: unknown; answer: (body: object, status?: number) => void; lose: () => void }
const realFetch = globalThis.fetch, before = useStore.getState(), open = (id: string) => seed(useStore, { ...begin(newProject(id, id)), server: 'online', readOnly: false, dirty: false })
let asked: Asked[], waiting: ((a: Asked) => void)[], quiet: { mockRestore: () => void }[]
/** The next request that the page sends. */
const next = () => new Promise<Asked>((got) => { const a = asked.shift(); a ? got(a) : waiting.push(got) })
const job = (k: Work, id = 'x') => useJobs.getState()[k][id]!

beforeEach(() => {
  asked = []; waiting = []
  quiet = [spyOn(console, 'error').mockImplementation(() => {}), spyOn(console, 'warn').mockImplementation(() => {})]
  globalThis.fetch = ((path: string, { headers, body, signal }: RequestInit) => {
    const { promise, resolve, reject } = Promise.withResolvers<Response>()
    const a: Asked = { path, key: path.endsWith('/stop') ? JSON.parse(String(body)).key : (headers as Record<string, string>)['idempotency-key'], signal, answer: (b, status = 200) => resolve(new Response(JSON.stringify(b), { status })), lose: () => reject(new TypeError('Failed to fetch')) }
    const got = waiting.shift()
    got ? got(a) : asked.push(a)
    return promise
  }) as never
  useJobs.setState({ qa: {}, release: {} })
  open('x')
})
afterEach(() => { globalThis.fetch = realFetch; quiet.forEach((q) => q.mockRestore()); reset(useStore, before); noRefusal() })

const release = (rev: number) => ({ rev, mark: `m${rev}`, at: `2026-12-31T10:00:0${rev}.000Z`, files: [], css: '' }), checked = (rev: number) => ({ rev, mark: `m${rev}`, ots: [], fontbakery: [] })
const works = [['qa', runQa, checked], ['release', runRelease, release]] as const

test.each(works)('%s: stopped in time, by the name it was asked with, and in the words of the lab', async (k, run) => {
  const going = run(), work = await next()
  expect([work.path, job(k).status, work.signal]).toEqual([`/api/projects/x/${k}`, 'running', undefined])
  const stopping = stopWork(k), stop = await next()
  expect([stop.path, stop.key]).toEqual([`/api/projects/x/${k}/stop`, work.key])
  expect(work.key).toBeString()
  expect(job(k)).toMatchObject({ status: 'running', stopping: true })
  // pressed again, it asks for nothing more
  await stopWork(k)
  expect(asked).toEqual([])
  const said = { stopped: true, message: 'Se detuvo antes de terminar.', release: release(1) }
  work.answer(said)
  await going
  stop.answer(said)
  await stopping
  expect(job(k)).toMatchObject({ status: 'stopped', says: 'Se detuvo antes de terminar.' })
  expect(job('release').result).toEqual(release(1))
  expect(useJobs.getState().qa.x?.result).toBeUndefined()
})

test.each(works)('%s: a stop that overtakes its request finds nothing, and is asked again until it does', async (k, run) => {
  const going = run(), work = await next(), stopping = stopWork(k)
  for (let i = 0; i < 2; i++) {
    (await next()).answer({ stopped: false, message: 'No hay nada que detener.' })
    expect(job(k)).toMatchObject({ status: 'running', stopping: true, says: undefined })
  }
  const found = await next(), said = { stopped: true, message: 'Se detuvo.' }
  expect(found.key).toBe(work.key)
  found.answer(said)
  await stopping
  // it is over when the work itself says so
  expect(job(k).status).toBe('running')
  work.answer(said)
  await going
  expect([job(k).status, job(k).says]).toEqual(['stopped', 'Se detuvo.'])
})

test.each(works)('%s: too late, it finished and that is what is said, whichever answer comes first', async (k, run, result) => {
  for (const first of ['work', 'stop']) {
    const going = run(), work = await next(), stopping = stopWork(k), stop = await next(), late = () => stop.answer({ stopped: false, message: 'tarde' })
    if (first === 'stop') { late(); await Promise.resolve() }
    work.answer(result(2))
    await going
    if (first === 'work') late()
    // asked again in between, it hears the same
    while (await Promise.race([stopping.then(() => false), Bun.sleep(0).then(() => true)])) asked.shift()?.answer({ stopped: false, message: 'tarde' })
    expect(job(k)).toMatchObject({ status: 'done', rev: 2, says: expect.stringMatching(/terminó antes de poder detenerlo/) })
  }
  // and the next one does not say it
  const going = run()
  ;(await next()).answer(result(3))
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
  work.answer(checked(1))
  await going
  expect([job('qa').status, job('qa').says]).toEqual(['done', undefined])
})

test('each project has its own: one that runs is still there, and can be stopped, after another ran meanwhile', async () => {
  const first = runQa(), one = await next()
  open('y')
  const second = runQa(), two = await next()
  expect([one.path, two.path]).toEqual(['/api/projects/x/qa', '/api/projects/y/qa'])
  two.answer(checked(7))
  await second
  expect([job('qa').status, job('qa', 'y').status]).toEqual(['running', 'done'])
  open('x')
  const stopping = stopWork('qa'), stop = await next(), said = { stopped: true, message: 'Se detuvo.' }
  expect(stop.key).toBe(one.key)
  stop.answer(said)
  one.answer(said)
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

test('one that failed keeps the earlier result as an earlier one, with its own time and what the lab says of it', async () => {
  let going = runQa()
  ;(await next()).answer(checked(3))
  await going
  const { at } = job('qa')
  going = runQa()
  ;(await next()).answer({ error: 'El QA no se terminó.', kept: { rev: 3, mark: 'm3' } }, 500)
  await going
  expect(job('qa')).toMatchObject({ status: 'error', says: 'El QA no se terminó.', kept: { rev: 3, mark: 'm3' }, result: checked(3), rev: 3, at })
})

test('when nobody answers, the page says that it does not know how it ended', async () => {
  for (const gone of [(a: Asked) => a.lose(), (a: Asked) => a.answer({}, 502)]) {
    const going = runRelease()
    gone(await next())
    await going
    expect(job('release')).toMatchObject({ status: 'error', says: expect.stringMatching(/^Se perdió la conexión.*no se sabe cómo terminó el release.*vuelve a intentarlo\.$/) })
  }
})

test('the release that a stopped QA made first takes the place of the one on screen', async () => {
  let going = runRelease()
  ;(await next()).answer(release(1))
  await going
  going = runQa()
  ;(await next()).answer({ stopped: true, message: 'Se detuvo. El release (rev 2) sí quedó.', release: release(2) })
  await going
  expect([job('release').status, job('release').result?.rev, job('qa').status]).toEqual(['done', 2, 'stopped'])
})

test('a stopped QA says which is the last that finished, and leaves why a release failed where it was, unless it made another since', async () => {
  const made = (rev: number, ms: number) => ({ ...release(rev), at: new Date(Date.now() + ms).toISOString() }), old = made(2, -60_000), newer = made(3, 60_000)
  let going = runRelease()
  ;(await next()).answer({ error: 'El release no se terminó.' }, 500)
  await going
  going = runQa()
  ;(await next()).answer({ stopped: true, message: 'Se detuvo.', release: old, kept: { rev: 4, mark: 'm4' } })
  await going
  expect(job('qa')).toMatchObject({ status: 'stopped', kept: { rev: 4, mark: 'm4' } })
  expect(job('release')).toMatchObject({ status: 'error', says: 'El release no se terminó.', result: old })
  going = runQa()
  ;(await next()).answer({ stopped: true, message: 'Se detuvo.', release: newer })
  await going
  expect(job('release')).toMatchObject({ status: 'done', says: undefined, result: newer })
})
