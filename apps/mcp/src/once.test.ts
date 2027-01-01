import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { startDoor, startGate, startLab, startMcp } from './mcp.fixture'

type Mcp = Awaited<ReturnType<typeof startMcp>>
// all of it new for each test, on ports of its own: when a test takes too long, Bun ends every process that this file started
let lab: Awaited<ReturnType<typeof startLab>>, gate: ReturnType<typeof startGate>, mcp: Mcp, started: { stop: () => unknown }[] = []
const open = async (url: string, env?: Record<string, string>) => {
  const own = await startMcp(url, env)
  started.push(own)
  return own
}
/** Ends with the test. */
let over: AbortController
beforeEach(async () => {
  over = new AbortController()
  lab = await startLab({ allowAuto: true })
  gate = startGate(lab.url)
  mcp = await open(gate.url)
})
afterEach(async () => {
  over.abort()
  for (const one of started.splice(0)) await one.stop()
  gate.stop()
  await lab.stop()
  await lab.remove()
})
/** The lab stops and starts again, with the same projects and another port. Until it has, nobody is behind the gate. */
const startAgain = async () => {
  gate.to = ''
  await lab.stop()
  lab = await startLab({ root: lab.root, allowAuto: true })
  gate.to = lab.url
}
const brief = (purpose: string) => ({ brief: { purpose }, rationale: 'test' })
const proposals = async () => (await lab.store.proposals('demo')).length
/** Waits for what can be seen. A test that ends before it is there says what it waited for. */
const until = async (what: string, seen: () => boolean) => {
  const { signal } = over, say = () => console.log(`[once] the test ended while it still waited for ${what}`)
  signal.addEventListener('abort', say)
  while (!signal.aborted && !seen()) await Bun.sleep(10)
  signal.removeEventListener('abort', say)
  signal.throwIfAborted()
}
/** A call that the client stops waiting for after the lab did its work and before its answer arrives: the gate has the answer, and holds it. */
const giveUp = async (who: Mcp, name: string, args: object = {}) => {
  const heard = gate.answered
  gate.delay = 1500
  void who.call(name, args)
  await until(`the lab's answer to ${name}`, () => gate.answered > heard)
  who.send({ method: 'notifications/cancelled', params: { requestId: who.lastId(), reason: 'timeout' } })
  gate.delay = 0
}

test('an answer lost on the way is asked for again: one proposal, and the answer the lab gave', async () => {
  Object.assign(gate, { fault: 'cut', times: 2, sent: 0 })
  const r = await mcp.call('set_brief', brief('a'))
  expect(r).toMatchObject({ isError: false })
  expect(r.text).toContain((await lab.store.proposals('demo'))[0].id)
  expect([await proposals(), gate.sent]).toEqual([1, 3])
  Object.assign(gate, { fault: 'cut', times: 1 })
  expect((await mcp.call('create_project', { family: 'Otra', start: 'neutra' })).text).toMatch(/^Created and active: otra /)
  expect((await lab.store.list()).map((p) => p.id).sort()).toEqual(['demo', 'otra'])
  await mcp.call('use_project', { project: 'demo' })
}, 30_000)

test('when every answer is lost, the same call made again is still not done twice, as the agent was told', async () => {
  const before = await proposals()
  gate.fault = 'cut'
  expect((await mcp.call('set_brief', brief('lost'))).text).toMatch(/may have been done all the same\. Look with list_proposals before anything else: if it is there, do not repeat it\. Only if it is not, call it again with the same arguments: the lab knows this call and does not do it twice, also while the first is still at work\.$/)
  // one that builds may be done anew, so that is not said of it
  expect((await mcp.call('export_lettering', { name: 'none' })).text).toMatch(/Its files may be half made: call it again to have them whole\.$/)
  gate.fault = 'none'
  expect(await mcp.call('set_brief', brief('lost'))).toMatchObject({ isError: false, text: expect.stringMatching(/^This answers the same call/) })
  expect(await proposals()).toBe(before + 1)
}, 30_000)

describe('a call that the client stopped waiting for, made again', () => {
  test('gets its answer, with a word that it is of before; the one after is new', async () => {
    const before = await proposals()
    await giveUp(mcp, 'set_brief', brief('b'))
    expect((await mcp.call('set_brief', brief('b'))).text).toMatch(/^This answers the same call from less than a minute ago, whose answer did not reach you\. The project may have changed since: call it again if you want it done anew\.\nProposal demo~/)
    expect(await proposals()).toBe(before + 1)
    expect((await mcp.call('set_brief', brief('b'))).text).toMatch(/^Proposal demo~/)
    expect(await proposals()).toBe(before + 2)
    // in auto mode there is a revision to name
    const auto = await open(gate.url, { FONTLAB_MODE: 'auto' })
    // on a slow machine the lab gets to the work late: it is still waited for
    gate.late = 1000
    await giveUp(auto, 'set_brief', brief('c'))
    gate.late = 0
    const { rev } = await lab.store.get('demo')
    expect((await auto.call('set_brief', brief('c'))).text).toContain(`did not reach you. It is of rev ${rev}. The project may have changed since`)
  }, 30_000)
  test('does not get a refusal of before: what it refused may be right by now', async () => {
    const auto = await open(gate.url, { FONTLAB_MODE: 'auto' })
    // the designer may save what no tool would leave
    await lab.store.update('demo', (p) => ({ ...p, features: { extra: 'feature zzzz { sub nope by nada; } zzzz;' } }), { author: 'designer', message: 'test' })
    const refused = await auto.call('build_release')
    expect(refused).toMatchObject({ isError: true })
    await giveUp(auto, 'build_release')
    await auto.call('set_features', { extra: '', rationale: 'test' })
    expect(await auto.call('build_release')).toMatchObject({ isError: false, text: expect.stringMatching(/^Release built from rev/) })
  }, 120_000)
  test('gets a fault of the lab of before with its word', async () => {
    await giveUp(mcp, 'set_brief', brief('d'))
    Object.assign(gate, { fault: 'error', times: 1 })
    expect(await mcp.call('set_brief', brief('d'))).toMatchObject({ isError: true, text: expect.stringMatching(/^\[project demo\] This answers the same call .*\nInternal server error/) })
  }, 30_000)
  test('against a lab from before the keys, says once that nobody knows, and sends nothing', async () => {
    const old = await open(gate.url), before = await proposals()
    gate.old = true
    await giveUp(old, 'set_brief', brief('e'))
    const again = await old.call('set_brief', brief('e'))
    expect(again).toMatchObject({ isError: true, text: expect.stringMatching(/may have been made all the same\. Look with list_proposals before you call it again/) })
    expect(await proposals()).toBe(before + 1)
    expect((await old.call('set_brief', brief('e'))).isError).toBe(false)
    expect(await proposals()).toBe(before + 2)
  }, 30_000)
})

test('what was built before is given back only while the project is as it was then', async () => {
  // run_qa takes minutes: a lab that only counts, and says when it did what
  const rev = { demo: 1, cursiva: 1 }
  let built = 0, slow = true, asked = 0, latest = ''
  const answers = new Map<string, object>(), seen = new Set<string>()
  const fake = Bun.serve({
    port: 0, hostname: '127.0.0.1', idleTimeout: 0,
    fetch: async (req) => {
      const { pathname } = new URL(req.url), headers = { 'X-Lab-Run': 'one' }, id = pathname.match(/^\/api\/projects\/(\w+)$/)?.[1] as keyof typeof rev | undefined
      if (id) return Response.json({ id, rev: rev[id] }, { headers })
      if (!pathname.startsWith('/api/tools/')) return Response.json({ ok: true }, { headers })
      const key = req.headers.get('idempotency-key')!, before = seen.has(key)
      asked++
      latest = key
      if (!answers.has(key)) answers.set(key, { text: `QA ${++built}`, data: { rev: rev.demo, companion: { id: 'cursiva', rev: rev.cursiva } } })
      const answer = answers.get(key)!
      if (slow) await Bun.sleep(700)
      seen.add(key)
      return Response.json(answer, { headers: { ...headers, ...(before && { 'Idempotent-Replayed': '1' }) } })
    },
  })
  const own = await startMcp(`http://127.0.0.1:${fake.port}`)
  /** A call given up once the lab has it. It then waits for the lab to end the work, unless `atWork`. */
  const cancelled = async (atWork = false, name = 'run_qa', args: object = {}) => {
    const was = asked
    slow = true
    void own.call(name, args)
    await until(`the call of ${name} to reach the lab`, () => asked > was)
    const key = latest
    own.send({ method: 'notifications/cancelled', params: { requestId: own.lastId(), reason: 'timeout' } })
    if (!atWork) await until(`the lab to end ${name}`, () => seen.has(key))
    slow = false
  }
  try {
    await cancelled()
    expect((await own.call('run_qa')).text).toMatch(/^This answers the same call .* It is of rev 1\. .*\nQA 1$/)
    await cancelled()
    rev.demo++
    expect((await own.call('run_qa')).text).toBe('QA 3')
    await cancelled()
    rev.cursiva++
    expect((await own.call('run_qa')).text).toBe('QA 5')
    // the first is still at work: it is waited for, not done beside it
    await cancelled(true)
    rev.demo++
    expect((await own.call('run_qa')).text).toMatch(/It is of rev 2\. .*\nQA 6$/)
    // the letters of a piece may come from anywhere: it is exported again
    await cancelled(false, 'export_lettering', { name: 'nasqa' })
    expect((await own.call('export_lettering', { name: 'nasqa' })).text).toBe('QA 8')
  } finally {
    await own.stop()
    fake.stop(true)
  }
}, 60_000)

test('a lab that started again cannot know: nothing is done, and the agent is told to look', async () => {
  const before = await proposals()
  Object.assign(gate, { fault: 'cut', times: 1 })
  const asked = mcp.call('set_brief', brief('f'))
  await until('the gate to cut the answer', () => !gate.times)
  await startAgain()
  const r = await asked
  expect(r.isError).toBe(true)
  expect(r.text).toMatch(/may have been made all the same\. Look with list_proposals before you call it again: if it is there, do not repeat it\. If it is not, it may still be at work: look again after a while before you call it\.$/)
  expect(await proposals()).toBe(before + 1)
}, 30_000)

/** An MCP server that has heard the lab through something that can be taken away: its process is killed. */
const behindADoor = async (tool: string) => {
  const door = await startDoor(gate.url, `/api/tools/${tool}`)
  started.push(door)
  const own = await open(door.url)
  expect((await own.call('get_project')).isError).toBe(false)
  return { own, door }
}
test('a lab that is not there any more is said to be off', async () => {
  const { own, door } = await behindADoor('build_release')
  const asked = own.call('build_release')
  await door.gone()
  expect((await asked).text).toMatch(/Its files may be half made: call it again to have them whole\. The lab is not running now: ask the designer to start it first\.$/)
}, 60_000)

test('nothing an agent is told beforehand, or after, has it repeat a change before it has looked', async () => {
  expect(mcp.instructions).toContain('it goes on in the lab. For a build, its checks or an export, make the same call again. For a change, look first at what it left (list_proposals, list_history, list_projects). If it is not there, it may still be at work: look again after a while, and only if it is still not there make the same call again, with the same arguments.\n')
  gate.fault = 'cut'
  const { text } = await mcp.call('set_brief', brief('looked'))
  expect(text.indexOf('Look with')).toBeGreaterThan(-1)
  expect(text.indexOf('Look with')).toBeLessThan(text.indexOf('call it again'))
  // a look that finds nothing is not yet proof; a call the lab knows by its key may be made at once
  expect(text).toContain('does not do it twice, also while the first is still at work.')
}, 30_000)

// the two ways a key does not reach: what is told beforehand is what keeps the work from being done twice
test('a client that stops waiting without saying so, or a harness that starts this server again, gets an ordinary second answer', async () => {
  let before = await proposals()
  const heard = gate.answered
  gate.delay = 1500
  void mcp.call('set_brief', brief('silent'))
  await until("the lab's answer to set_brief", () => gate.answered > heard)
  gate.delay = 0
  expect((await mcp.call('set_brief', brief('silent'))).text).toMatch(/^Proposal demo~/)
  expect(await proposals()).toBe(before + 2)
  before = await proposals()
  const first = await open(gate.url)
  await giveUp(first, 'set_brief', brief('restarted'))
  await first.stop()
  const next = await open(gate.url)
  expect(next.instructions).toContain('For a change, look first')
  expect((await next.call('set_brief', brief('restarted'))).text).toMatch(/^Proposal demo~/)
  expect(await proposals()).toBe(before + 2)
}, 60_000)

test('two equal calls, both given up, are both remembered: made again, neither is done a third time', async () => {
  const before = await proposals(), heard = gate.answered
  gate.delay = 1500
  void mcp.call('set_brief', brief('twice'))
  const one = mcp.lastId()
  void mcp.call('set_brief', brief('twice'))
  const two = mcp.lastId()
  await until("the lab's answers to both calls", () => gate.answered >= heard + 2)
  for (const requestId of [one, two]) mcp.send({ method: 'notifications/cancelled', params: { requestId, reason: 'timeout' } })
  gate.delay = 0
  for (let i = 0; i < 2; i++) expect((await mcp.call('set_brief', brief('twice'))).text).toMatch(/^This answers the same call/)
  expect(await proposals()).toBe(before + 2)
  expect((await mcp.call('set_brief', brief('twice'))).text).toMatch(/^Proposal demo~/)
  expect(await proposals()).toBe(before + 3)
}, 60_000)

test('a lab from before the keys that takes the place while a change is asked for is not sent it again', async () => {
  await mcp.call('get_project')
  const before = await proposals()
  Object.assign(gate, { fault: 'cut', sent: 0 })
  const asked = mcp.call('set_brief', brief('older'))
  await until('the gate to have the change', () => gate.sent > 0)
  gate.old = true
  const { text } = await asked
  expect(await proposals()).toBe(before + 1)
  expect(text).toMatch(/may have been made all the same\. Look with list_proposals before you call it again/)
  expect(text).not.toContain('does not do it twice')
}, 30_000)

test('a lab that started again between two calls is sent the second like any other', async () => {
  await mcp.call('get_project')
  await startAgain()
  expect(await mcp.call('set_brief', brief('after'))).toMatchObject({ isError: false, text: expect.stringMatching(/^Proposal demo~/) })
}, 30_000)

test('a change to a lab that is not there any more is not said to be known to it', async () => {
  const { own, door } = await behindADoor('set_brief')
  const asked = own.call('set_brief', brief('off'))
  await door.gone()
  const { text } = await asked
  expect(text).toMatch(/may have been made all the same\. Look with list_proposals before you call it again: if it is there, do not repeat it\. The lab is not running now/)
  expect(text).not.toContain('the lab knows this call')
}, 60_000)

test('a lab from before the keys that is not there any more is said to be off too: its change is not said to be still at work', async () => {
  gate.old = true
  const { own, door } = await behindADoor('set_brief'), asked = own.call('set_brief', brief('older and off'))
  await door.gone()
  expect((await asked).text).toMatch(/may have been made all the same\. Look with list_proposals before you call it again: if it is there, do not repeat it\. The lab is not running now: ask the designer to start it first\.$/)
}, 60_000)

test('a lab from before the keys that is still there is not sent a change again: it would do it twice', async () => {
  const before = await proposals()
  Object.assign(gate, { old: true, fault: 'cut', only: /set_brief/, sent: 0 })
  const { text } = await mcp.call('set_brief', brief('older and there'))
  expect(text).toMatch(/may have been made all the same\. Look with list_proposals .* it may still be at work: look again after a while before you call it\.$/)
  expect([gate.sent, await proposals()]).toEqual([1, before + 1])
}, 30_000)

test('a project whose answer was owed says so, as a change does', async () => {
  await giveUp(mcp, 'create_project', { family: 'Tarde', start: 'neutra' })
  expect((await mcp.call('create_project', { family: 'Tarde', start: 'neutra' })).text).toMatch(/^This answers the same call .*\nCreated and active: tarde /)
  await mcp.call('use_project', { project: 'demo' })
}, 30_000)

/** A lab that does a change once, and then says of its key what a lab that no longer has the answer, or the key, says. */
const forgetful = async (refusal: object, check: (again: Awaited<ReturnType<Mcp['call']>>) => void) => {
  const keys = new Set<string>(), headers = { 'X-Lab-Run': 'one' }
  let done = false
  const fake = Bun.serve({
    port: 0, hostname: '127.0.0.1', idleTimeout: 0,
    fetch: async (req) => {
      if (!req.url.includes('/api/tools/')) return Response.json({ ok: true }, { headers })
      const key = req.headers.get('idempotency-key')!
      if (keys.has(key)) return Response.json(refusal, { status: 409, headers })
      keys.add(key)
      await Bun.sleep(700)
      done = true
      return Response.json({ text: 'Proposal demo~x', data: {} }, { headers })
    },
  })
  const own = await startMcp(`http://127.0.0.1:${fake.port}`)
  try {
    void own.call('set_brief', brief('kept'))
    await until('the call to reach the lab', () => keys.size > 0)
    own.send({ method: 'notifications/cancelled', params: { requestId: own.lastId(), reason: 'timeout' } })
    await until('the lab to end the call', () => done)
    check(await own.call('set_brief', brief('kept')))
    // no new key: the work is not asked for again
    expect(keys.size).toBe(1)
  } finally {
    await own.stop()
    fake.stop(true)
  }
}
test('a call whose answer the lab no longer keeps is not made again under a new key', () =>
  forgetful({ error: 'This was already done, and its answer is no longer kept.', done: true }, (again) => expect(again).toMatchObject({ isError: true, text: '[project demo] This was already done, and its answer is no longer kept.' })), 30_000)
test('a call whose key the lab may have forgotten is not made again: the agent is told to look', () =>
  forgetful({ error: 'forgotten', forgotten: true }, (again) => expect(again).toMatchObject({ isError: true, text: expect.stringMatching(/may have been made all the same\. Look with list_proposals before you call it again/) })), 30_000)
