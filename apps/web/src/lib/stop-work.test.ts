/// <reference types="bun" />
import { afterEach, beforeEach, expect, spyOn, test } from 'bun:test'
import { newProject } from '@lab/engine'
import { runQa, runRelease, stopWork } from './actions'
import type { LabWork } from './api'
import { begin, noRefusal, reset, seed } from './state.fixture'
import { useStore } from './store'
import { AGAIN, askWork, forgetWork, jobOf, useWork, type Work } from './work'

/** A release and a QA that run for minutes, and are answered as soon as they begin. The lab here answers when the test says, one request at a time, so what is told is the order. What it has is `lab`, and it says so at once unless `slow`. */
type Asked = { path: string; key: unknown; body: any; answer: (body: object, status?: number) => void; lose: () => void }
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
  globalThis.fetch = ((path: string, { headers, body }: RequestInit = {}) => {
    const { promise, resolve, reject } = Promise.withResolvers<Response>()
    const sent = body && JSON.parse(String(body)), a: Asked = { path, key: path.endsWith('/stop') ? sent.key : (headers as Record<string, string>)?.['idempotency-key'], body: sent, answer: (b, status = 200) => resolve(new Response(JSON.stringify(b), { status })), lose: () => reject(new TypeError('Failed to fetch')) }
    const its = path.match(/projects\/(\w+)\/work$/)?.[1]
    if (its && !slow) return lab[its] ? a.answer(lab[its]) : a.lose(), promise
    const got = waiting.shift()
    got ? got(a) : asked.push(a)
    return promise
  }) as never
  open('x')
})
const { ms } = AGAIN
afterEach(() => { AGAIN.ms = ms; for (const id of ['x', 'y']) forgetWork(id); globalThis.fetch = realFetch; quiet.forEach((q) => q.mockRestore()); reset(useStore, before); noRefusal() })

const release = (rev: number) => ({ rev, mark: `m${rev}`, at: `2026-12-31T10:00:0${rev}.000Z`, files: [], css: '' }), checked = (rev: number) => ({ rev, mark: `m${rev}`, ots: [], fontbakery: [] })
const works = [['qa', runQa, checked], ['release', runRelease, release]] as const
const STOPPED = { how: 'stopped', message: 'Se detuvo antes de terminar.' }

/** Asked for here, and begun. */
const begun = async (k: Work, run: () => Promise<void>, id = 'x') => { const going = run(), work = await next(); starts(k, work.key, id); work.answer({ begun: true }, 202); await going; return work.key }

test.each(works)('%s: it is answered when it begins, shown while it runs, and its result comes in when the lab says that it ended', async (k, run, result) => {
  const going = run(), work = await next()
  expect([work.path, work.body, job(k).status, job(k).since]).toEqual([`/api/projects/x/${k}`, { wait: false }, 'running', undefined])
  expect(work.key).toBeString()
  starts(k, work.key)
  work.answer({ begun: true }, 202)
  await going
  expect(job(k)).toMatchObject({ status: 'running', key: work.key, since: '2026-12-31T10:00:00.000Z' })
  // one at a time
  await run()
  expect(asked).toEqual([])
  over(k, work.key, { how: 'done', ms: 5 }, result(2))
  await askWork('x')
  expect(job(k)).toEqual({ status: 'done', says: undefined, ms: 5, result: result(2) as never })
})

test.each(works)('%s: stopped by the name it was asked with, once, and it still runs until the lab says how it ended', async (k, run) => {
  const key = await begun(k, run), stopping = stopWork(k), stop = await next()
  expect([stop.path, stop.body, job(k).stopping]).toEqual([`/api/projects/x/${k}/stop`, { key, wait: false }, true])
  await stopWork(k)
  expect(asked).toEqual([])
  stop.answer({ asked: true })
  await stopping
  expect(job(k)).toMatchObject({ status: 'running', stopping: true })
  over(k, key, STOPPED)
  await askWork('x')
  expect(job(k)).toEqual({ status: 'stopped', says: 'Se detuvo antes de terminar.', result: undefined })
})

test.each(works)('%s: a stop pressed before it has begun is sent as soon as it does, and not before', async (k, run) => {
  const going = run(), work = await next()
  await stopWork(k)
  expect([asked, job(k).stopping]).toEqual([[], true])
  starts(k, work.key)
  work.answer({ begun: true }, 202)
  const stop = await next()
  expect(stop.key).toBe(work.key)
  stop.answer({ asked: true })
  await going
  expect(job(k)).toMatchObject({ status: 'running', stopping: true })
})

test.each(works)('%s: too late, it finished and that is what is said, whether or not the order was answered by then', async (k, run, result) => {
  for (const first of ['end', 'stop']) {
    const key = await begun(k, run), stopping = stopWork(k), stop = await next()
    if (first === 'stop') { stop.answer({ asked: true }); await stopping }
    over(k, key, { how: 'done' }, result(2))
    await askWork('x')
    if (first === 'end') { stop.lose(); await stopping }
    expect(job(k)).toMatchObject({ status: 'done', result: { rev: 2 }, says: expect.stringMatching(/terminó antes de poder detenerlo/) })
  }
  // and the next one does not say it
  over(k, await begun(k, run), { how: 'done' }, result(3))
  await askWork('x')
  expect([job(k).status, job(k).says]).toEqual(['done', undefined])
})

test.each(works)('%s: stopped before the lab was asked, it is not asked', async (k, run) => {
  const going = run()
  await stopWork(k)
  await going
  expect([asked, job(k).status, job(k).says]).toEqual([[], 'stopped', expect.stringContaining('se detuvo antes de empezar')])
})

test('a stop that could not be asked gives the button back, and the work goes on to its own end', async () => {
  const key = await begun('qa', runQa)
  for (const fail of [(a: Asked) => a.lose(), (a: Asked) => a.answer({ error: 'x' }, 500)]) {
    const stopping = stopWork('qa')
    fail(await next())
    await stopping
    expect(job('qa')).toMatchObject({ status: 'running', stopping: false, says: expect.stringMatching(/No se pudo confirmar.*Vuelve a intentarlo\.$/) })
  }
  over('qa', key, { how: 'done' }, checked(1))
  await askWork('x')
  expect(job('qa')).toMatchObject({ status: 'done', says: undefined })
})

test('each project has its own: one that runs is still there, and can be stopped, after another ran meanwhile', async () => {
  const one = await begun('qa', runQa)
  open('y')
  over('qa', await begun('qa', runQa, 'y'), { how: 'done' }, checked(7), 'y')
  await askWork('y')
  expect([job('qa').status, job('qa', 'y').status]).toEqual(['running', 'done'])
  open('x')
  const stopping = stopWork('qa'), stop = await next()
  expect([stop.path, stop.key]).toEqual(['/api/projects/x/qa/stop', one])
  stop.answer({ asked: true })
  await stopping
})

test('with nothing running there is nothing to stop', async () => {
  await stopWork('qa')
  expect(asked).toEqual([])
})

test('one that failed keeps the earlier result as an earlier one, and one the lab never began says why', async () => {
  lab.x!.qa.result = checked(3) as never
  over('qa', await begun('qa', runQa), { how: 'failed', message: 'El QA no se terminó.' })
  await askWork('x')
  expect(job('qa')).toEqual({ status: 'error', says: 'El QA no se terminó.', result: checked(3) as never })
  const going = runQa()
  ;(await next()).answer({ error: 'Solo lectura.' }, 403)
  await going
  expect(job('qa')).toMatchObject({ status: 'error', says: 'Solo lectura.', result: { rev: 3 } })
  // and once another ends, that is the last
  over('qa', 'other', { how: 'done' }, checked(4))
  await askWork('x')
  expect(job('qa')).toMatchObject({ status: 'done', result: { rev: 4 } })
})

const LOST = { status: 'error', says: expect.stringMatching(/^No se sabe cómo terminó el release: el laboratorio no respondió o se reinició\. .*vuelve a intentarlo\.$/), result: { rev: 1 } }
test('when nobody answers, the page says that it does not know how it ended, and an earlier result is not taken for its own', async () => {
  over('release', 'before', { how: 'done' }, release(1))
  await askWork('x')
  const was = lab.x
  for (const gone of [(a: Asked) => a.lose(), (a: Asked) => a.answer({}, 502), (a: Asked) => a.answer({ begun: true }, 202)]) {
    lab.x = was
    const going = runRelease(), work = await next()
    lab.x = undefined
    gone(work)
    await going
    expect(job('release')).toMatchObject(LOST)
  }
})

test('the lab goes away while it runs: that is said; back with it still at work it runs again, and started anew it knows nothing of it', async () => {
  over('release', 'before', { how: 'done' }, release(1))
  await askWork('x')
  const key = await begun('release', runRelease), was = lab.x
  lab.x = undefined
  await askWork('x')
  expect(job('release')).toMatchObject(LOST)
  lab.x = was
  await askWork('x')
  expect(job('release')).toMatchObject({ status: 'running', key })
  lab.x = { ...nothing(), release: { running: [], result: release(1) } }
  await askWork('x')
  expect(job('release')).toMatchObject(LOST)
  // and it can be asked for again
  over('release', await begun('release', runRelease), { how: 'done' }, release(2))
  await askWork('x')
  expect(job('release')).toMatchObject({ status: 'done', result: { rev: 2 } })
})

test('a lab started anew says nothing of one that this page had already heard the end of', async () => {
  for (const meanwhile of [false, true]) {
    const going = runRelease(), work = await next()
    starts('release', work.key)
    // it may end before its request is answered
    if (meanwhile) over('release', work.key, { how: 'done' }, release(1))
    work.answer({ begun: true }, 202)
    await going
    if (!meanwhile) over('release', work.key, { how: 'done' }, release(1)), await askWork('x')
    lab.x = undefined
    await askWork('x')
    lab.x = { ...nothing(), release: { running: [], result: release(1) } }
    await askWork('x')
    expect(job('release')).toMatchObject({ status: 'done', says: undefined, result: { rev: 1 } })
  }
})

test('an answer that says nothing of the work, as one from something else on that address, is none', async () => {
  over('qa', 'q', { how: 'done' }, checked(2))
  await askWork('x')
  for (const odd of [[], {}, null]) {
    lab.x = odd as never
    slow = true
    const asking = askWork('x')
    ;(await next()).answer(odd as never)
    await asking
    expect(job('qa')).toMatchObject({ status: 'done', result: { rev: 2 } })
  }
})

test('an order to stop that did not reach the lab gives the button back, even if the lab told nothing at that moment', async () => {
  // the lab does not answer how things are, and then the order is lost
  const key = await begun('qa', runQa), was = lab.x, stopping = stopWork('qa'), stop = await next()
  lab.x = undefined
  await askWork('x')
  stop.lose()
  await stopping
  lab.x = was
  await askWork('x')
  expect(job('qa')).toMatchObject({ status: 'running', key, stopping: false, says: expect.stringContaining('No se pudo confirmar') })
  over('qa', key, { how: 'done' }, checked(1))
  await askWork('x')
  // pressed before it began, and nothing is told once it has: the order is sent all the same
  const going = runQa(), work = await next()
  await stopWork('qa')
  const alive = lab.x
  lab.x = undefined
  work.answer({ begun: true }, 202)
  const late = await next()
  expect([late.path, late.key]).toEqual(['/api/projects/x/qa/stop', work.key])
  late.lose()
  await going
  lab.x = alive
  starts('qa', work.key)
  await askWork('x')
  expect(job('qa')).toMatchObject({ status: 'running', stopping: false })
})

test('it ended, and another after it, before the page could ask: the last is what there is, and no line was lost', async () => {
  await askWork('x')
  const going = runQa(), work = await next()
  over('qa', work.key, { how: 'done' }, checked(1))
  over('qa', 'other', { how: 'done' }, checked(2))
  work.answer({ begun: true }, 202)
  await going
  expect(job('qa')).toMatchObject({ status: 'done', says: undefined, result: { rev: 2 } })
})

test('with one of an agent at work too, the one shown and stopped is the one asked for here, and then the other', async () => {
  const key = await begun('release', runRelease)
  starts('release', 'theirs')
  lab.x!.release.running.reverse()
  await askWork('x')
  expect(job('release').key).toBe(String(key))
  over('release', key, { how: 'done' }, release(1))
  await askWork('x')
  expect(job('release')).toMatchObject({ status: 'running', key: 'theirs' })
})

test('its request is cut and the work goes on: it still runs here, and its end is heard', async () => {
  const going = runQa(), work = await next()
  starts('qa', work.key)
  work.lose()
  await going
  expect(job('qa')).toMatchObject({ status: 'running', key: work.key })
  over('qa', work.key, { how: 'done' }, checked(2))
  await askWork('x')
  expect(job('qa')).toMatchObject({ status: 'done', result: { rev: 2 } })
})

test('one that ends before its request is answered is not shown as running again', async () => {
  const going = runQa(), work = await next()
  over('qa', work.key, { how: 'done' }, checked(2))
  await askWork('x')
  expect(job('qa')).toMatchObject({ status: 'done', result: { rev: 2 } })
  work.answer({ begun: true }, 202)
  await going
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
  stop.answer({ asked: true })
  await stopping
  over(k, 'theirs', STOPPED)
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

test('with no answer on how things are it asks again by itself until there is one, and tells the end it missed', async () => {
  await askWork('x')
  const key = await begun('qa', runQa), all: number[] = []
  over('qa', key, { how: 'done' }, checked(1))
  slow = true; AGAIN.ms = 0
  void askWork('x')
  for (const fail of [(a: Asked) => a.answer({ error: 'x' }, 500), (a: Asked) => a.lose()]) { fail(await next()); all.push(asked.length) }
  const third = await next()
  // nobody knows meanwhile
  expect([all, job('qa').status]).toEqual([[0, 0], 'error'])
  third.answer(lab.x!)
  await Bun.sleep(5)
  expect([job('qa').status, job('qa').result?.rev, asked]).toEqual(['done', 1, []])
})

test('it does not ask again when the lab refused, is not there, or another typeface is open', async () => {
  slow = true; AGAIN.ms = 0
  for (const [status, also] of [[404, () => {}], [500, () => useStore.setState({ server: 'offline' })], [500, () => open('y')]] as const) {
    open('x')
    const asking = askWork('x'), a = await next()
    a.answer({ error: 'x' }, status)
    await asking
    also()
    await Bun.sleep(5)
    expect(asked).toEqual([])
  }
})

test('a failure hides no good answer: one asked for before it counts, and one asked for after it wins', async () => {
  slow = true
  starts('qa', 'theirs')
  const old = askWork('x'), a = await next(), later = askWork('x'), b = await next()
  b.lose()
  await later
  a.answer(lab.x!)
  await old
  expect(job('qa').status).toBe('running')
  const first = askWork('x'), c = await next(), second = askWork('x'), d = await next()
  c.lose()
  await first
  expect(job('qa').status).toBe('running')
  d.answer(lab.x!)
  await second
  expect(job('qa').status).toBe('running')
})

test('the lab answers that it does not have the one to stop: the button is given back, and the order can be sent again', async () => {
  // its request is late, and the lab has it only after the order
  const going = runQa(), work = await next()
  work.lose()
  await going
  starts('qa', work.key)
  await askWork('x')
  for (const said of [{ asked: false }, {}]) {
    const stopping = stopWork('qa')
    ;(await next()).answer(said)
    await stopping
    expect(job('qa')).toMatchObject({ status: 'running', stopping: false, says: expect.stringContaining('No se pudo confirmar') })
  }
  // it is not there because it has ended, and that had not been heard
  const stopping = stopWork('qa'), stop = await next()
  over('qa', work.key, { how: 'done' }, checked(1))
  stop.answer({ asked: false })
  await stopping
  expect(job('qa')).toMatchObject({ status: 'done', says: expect.stringContaining('antes de poder detenerlo') })
})

test('the first answer to come tells of another that ended after it: the lab had said that it has it, so its own end was missed and that one is what there is', async () => {
  slow = true
  over('release', 'before', { how: 'done' }, release(1))
  // asked on opening, and still on its way
  const opening = askWork('x'), a = await next(), before = structuredClone(lab.x!), going = runRelease(), work = await next()
  work.answer({ begun: true }, 202)
  const own = await next()
  over('release', work.key, { how: 'done' }, release(2)); over('release', 'theirs', { how: 'failed', message: 'roto' })
  own.answer(lab.x!)
  await going
  expect(job('release')).toMatchObject({ status: 'error', says: 'roto', result: { rev: 2 } })
  a.answer(before)
  await opening
  expect(job('release').says).toBe('roto')
})

test('what was asked before the lab had it says nothing of it', async () => {
  slow = true
  over('release', 'before', { how: 'done' }, release(1))
  const opening = askWork('x'), a = await next(), going = runRelease(), work = await next()
  work.answer({ begun: true }, 202)
  const own = await next()
  a.answer(lab.x!)
  await opening
  own.lose()
  await going
  expect(job('release')).toMatchObject({ status: 'error', says: expect.stringContaining('No se sabe'), result: { rev: 1 } })
})

test('a typeface born with the name of one that was deleted has nothing of it, not even an answer that was on its way', async () => {
  const list = [{ id: 'x', family: 'X' }, { id: 'y', family: 'Y' }]
  useStore.setState({ projects: list })
  over('qa', 'q', { how: 'done' }, checked(1)); over('qa', 'r', { how: 'failed', message: 'roto' }, checked(1), 'y')
  await askWork('y')
  const going = runRelease()
  ;(await next()).answer({ error: 'Falta la letra' }, 409)
  await going
  await askWork('x')
  expect([job('release').says, job('qa').status]).toEqual(['Falta la letra', 'done'])
  slow = true
  const asking = askWork('x'), late = await next(), again = runRelease(), work = await next()
  useStore.setState({ projects: [list[1]!] })
  late.answer(lab.x!)
  work.answer({ error: 'No existe' }, 404)
  await Promise.all([asking, again])
  expect([job('release'), job('qa')]).toEqual([{ status: 'idle' }, { status: 'idle' }])
  // the others keep theirs
  expect(job('qa', 'y')).toMatchObject({ status: 'error', says: 'roto' })
})

test.each(works)('%s: asked for before the lab was ever heard, or while it did not answer, and its request lost: an older one is not taken for it', async (k, run, result) => {
  over(k, 'old', { how: 'done' }, result(1))
  for (const unheard of [() => {}, async () => { const was = lab.x; lab.x = undefined; await askWork('x'); lab.x = was; over(k, 'older', { how: 'done' }, result(1)) }]) {
    await unheard()
    const going = run(), work = await next()
    work.lose()
    await going
    expect(job(k)).toMatchObject({ status: 'error', says: expect.stringContaining('No se sabe cómo terminó'), result: { rev: 1 } })
    // it had begun, after all
    over(k, work.key, { how: 'done' }, result(2))
    await askWork('x')
    expect(job(k)).toMatchObject({ status: 'done', result: { rev: 2 } })
  }
})
