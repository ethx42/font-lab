/// <reference types="bun" />
import { afterEach, beforeEach, expect, spyOn, test } from 'bun:test'
import { newProject } from '@lab/engine'
import { runQa, runRelease, stopWork, useJobs } from './actions'
import { useStore } from './store'

/** A QA or a release that takes minutes: the designer can leave it, and a lab that dies meanwhile is told in words. */
const st = () => useStore.getState(), realFetch = globalThis.fetch, asked: string[] = []
/** `answers`: what each path gives; one that is not here never answers, until it is left. */
const lab = (answers: Record<string, () => Response>) => {
  globalThis.fetch = ((url: string, { signal }: RequestInit) => {
    asked.push(url)
    const answer = Object.entries(answers).find(([end]) => url.endsWith(end))?.[1]
    const left = new Promise<never>((_, no) => signal?.addEventListener('abort', () => no(signal.reason), { once: true }))
    return answer ? Promise.race([Promise.resolve().then(answer), left]) : left
  }) as never
}
const json = (body: object, status = 200) => new Response(JSON.stringify(body), { status })

beforeEach(() => {
  asked.length = 0
  useStore.setState({ project: newProject('x', 'X'), server: 'online', readOnly: false, dirty: false, toasts: [] })
  useJobs.setState({ qa: { status: 'idle' }, release: { status: 'idle' } })
})
afterEach(() => { globalThis.fetch = realFetch })

test('a lab that goes away is told in Spanish, with what to do', async () => {
  for (const gone of [() => new Response('', { status: 502, statusText: 'Bad Gateway' }), () => new Response('<html>Bad Gateway</html>', { status: 504 }), () => new Response(null, { status: 500 }), () => { throw new TypeError('Failed to fetch') }]) {
    lab({ '/qa': gone })
    await runQa()
    expect([useJobs.getState().qa.status, useJobs.getState().qa.error]).toEqual(['error', expect.stringMatching(/^El laboratorio dejó de responder.*Comprueba que.*vuelve a intentarlo\.$/)])
  }
  // what the lab says itself goes as it is
  lab({ '/qa': () => json({ error: 'Disco lleno.' }, 500) })
  await runQa()
  expect(useJobs.getState().qa.error).toBe('Disco lleno.')
})

test('one that hangs can be left: the lab is told, and the last result stays', async () => {
  for (const [work, run] of [['qa', runQa], ['release', runRelease]] as const) {
    lab({ [`/${work}/stop`]: () => json({ stopped: true, error: 'Se detuvo.' }) })
    const going = run()
    await Bun.sleep(5)
    expect(useJobs.getState()[work].status).toBe('running')
    await stopWork(work)
    await going
    expect([useJobs.getState()[work].status, useJobs.getState()[work].error, asked.filter((u) => u.endsWith(`/x/${work}/stop`)).length, st().toasts.at(-1)?.text]).toEqual(['idle', undefined, 1, 'Se detuvo.'])
  }
  const result = { rev: 3, ots: [], fontbakery: [] }
  useJobs.setState({ qa: { status: 'done', result, rev: 3, project: 'x' } })
  // a lab that does not answer is not waited for either, and that is said
  lab({ '/stop': () => { throw new TypeError('Failed to fetch') } })
  const going = runQa()
  await Bun.sleep(5)
  await stopWork('qa')
  await going
  expect([useJobs.getState().qa.status, useJobs.getState().qa.result, useJobs.getState().qa.rev, st().toasts.at(-1)?.text]).toEqual(['done', result, 3, expect.stringContaining('puede que siga')])
  // with nothing under way there is nothing to stop
  asked.length = 0
  await stopWork('qa')
  expect(asked).toEqual([])
})

test('its own answer to being stopped is not an error; one stopped from elsewhere says so', async () => {
  const noise = [spyOn(console, 'warn'), spyOn(console, 'error')]
  const stopped = Promise.withResolvers<Response>(), said = () => json({ error: 'Se detuvo el QA antes de terminar.', stopped: true })
  lab({ '/x/qa': () => stopped.promise as never, '/stop': () => (stopped.resolve(said()), Bun.sleep(5).then(said) as never) })
  const going = runQa()
  await Bun.sleep(5)
  await stopWork('qa')
  await going
  expect([useJobs.getState().qa.status, useJobs.getState().qa.stopping, st().toasts.map((t) => t.text), noise.map((n) => n.mock.calls)]).toEqual(['idle', false, ['Se detuvo el QA antes de terminar.'], [[], []]])
  noise.forEach((n) => n.mockRestore())
  lab({ '/x/qa': said })
  await runQa()
  expect([useJobs.getState().qa.status, useJobs.getState().qa.error]).toEqual(['error', 'Se detuvo el QA antes de terminar.'])
})

const release = (rev: number) => ({ rev, at: `2026-12-26T10:00:0${rev}.000Z`, files: [], css: '', specimenUrl: '' }), checked = (rev: number) => ({ rev, ots: [], fontbakery: [] })
/** The work answers `end` once the stop has been told `told`. */
const race = async (work: 'qa' | 'release', told: object, end?: object) => {
  const go = Promise.withResolvers<void>()
  lab({ [`/x/${work}`]: () => go.promise.then(() => json(end!)) as never, '/stop': () => json(told) })
  const going = work === 'qa' ? runQa() : runRelease()
  await Bun.sleep(5)
  await stopWork(work)
  const meanwhile = useJobs.getState()[work].status
  if (end) go.resolve()
  await going
  const { qa, release: there } = useJobs.getState()
  return { meanwhile, said: st().toasts.map((t) => t.text), qa: [qa.status, qa.result?.rev], release: [there.status, there.result?.rev] }
}

test('a stop that comes too late says so, and shows what is there now', async () => {
  useJobs.setState({ release: { status: 'done', result: release(1), rev: 1, project: 'x' } })
  expect(await race('release', { stopped: false }, release(2))).toEqual({ meanwhile: 'running', said: [expect.stringMatching(/terminó antes de poder detenerlo.*rev 2/)], qa: ['idle', undefined], release: ['done', 2] })
  useStore.setState({ toasts: [] })
  // the release its QA made is on screen too
  expect(await race('qa', { stopped: false }, { ...checked(3), release: release(3) })).toEqual({ meanwhile: 'running', said: [expect.stringMatching(/QA terminó antes de poder detenerlo/)], qa: ['done', 3], release: ['done', 3] })
  expect(useJobs.getState().qa.result).toEqual(checked(3))
  // too late, and then it failed: that is what is said
  useStore.setState({ toasts: [] })
  const go = Promise.withResolvers<Response>()
  lab({ '/x/release': () => go.promise as never, '/stop': () => json({ stopped: false }) })
  const going = runRelease()
  await Bun.sleep(5)
  await stopWork('release')
  go.resolve(json({ error: 'El release no se terminó.' }, 500))
  await going
  expect([useJobs.getState().release.status, useJobs.getState().release.error, useJobs.getState().release.result?.rev, st().toasts]).toEqual(['error', 'El release no se terminó.', 3, []])
})

test('a stop in time says so, and shows the release that is there', async () => {
  // after a reload the page knows of none
  expect(await race('release', { stopped: true, error: 'Se detuvo el release.', release: release(1) })).toEqual({ meanwhile: 'done', said: ['Se detuvo el release.'], qa: ['idle', undefined], release: ['done', 1] })
  useStore.setState({ toasts: [] })
  // a QA leaves the release it made first
  expect(await race('qa', { stopped: true, error: 'Se detuvo el QA.', release: release(2) })).toEqual({ meanwhile: 'idle', said: ['Se detuvo el QA.'], qa: ['idle', undefined], release: ['done', 2] })
})

test('one the lab has not been asked for yet is left without asking', async () => {
  lab({})
  const going = runRelease()
  await stopWork('release')
  await going
  expect([useJobs.getState().release.status, st().toasts.map((t) => t.text), asked]).toEqual(['idle', [expect.stringContaining('se detuvo')], []])
})
