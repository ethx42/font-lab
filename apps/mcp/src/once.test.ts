import { afterAll, afterEach, beforeAll, describe, expect, test } from 'bun:test'
import { startGate, startLab, startMcp } from './mcp.fixture'

type Mcp = Awaited<ReturnType<typeof startMcp>>
let lab: Awaited<ReturnType<typeof startLab>>, gate: ReturnType<typeof startGate>, mcp: Mcp, auto: Mcp
beforeAll(async () => {
  lab = await startLab()
  gate = startGate(lab.url)
  ;[mcp, auto] = await Promise.all([startMcp(gate.url), startMcp(gate.url, { FONTLAB_MODE: 'auto' })])
})
afterEach(() => void Object.assign(gate, { fault: 'none', times: Infinity, delay: 0, old: false }))
afterAll(async () => {
  await Promise.all([mcp.stop(), auto.stop()])
  gate.stop()
  await lab.stop()
  await lab.remove()
})
const brief = (purpose: string) => ({ brief: { purpose }, rationale: 'test' })
const proposals = async () => (await lab.store.proposals('demo')).length
/** A call that the client stops waiting for after the lab did its work and before its answer arrives. */
const giveUp = async (who: Mcp, name: string, args: object = {}, done: () => Promise<boolean> | boolean = () => true) => {
  gate.delay = 1500
  void who.call(name, args)
  await Bun.sleep(400)
  while (!(await done())) await Bun.sleep(50)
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
  expect((await mcp.call('set_brief', brief('lost'))).text).toMatch(/may have been done.*Call it again with the same arguments: the lab knows this call and does not do it twice\.$/)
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
    expect((await mcp.call('set_brief', brief('b'))).text).toMatch(/^This answers the same call from 1 min ago, whose answer did not reach you\. The project may have changed since: call it again if you want it done anew\.\nProposal demo~/)
    expect(await proposals()).toBe(before + 1)
    expect((await mcp.call('set_brief', brief('b'))).text).toMatch(/^Proposal demo~/)
    expect(await proposals()).toBe(before + 2)
    // in auto mode there is a revision to name
    await giveUp(auto, 'set_brief', brief('c'))
    const { rev } = await lab.store.get('demo')
    expect((await auto.call('set_brief', brief('c'))).text).toContain(`did not reach you. It is of rev ${rev}. The project may have changed since`)
  }, 30_000)
  test('does not get a refusal of before: what it refused may be right by now', async () => {
    await auto.call('set_features', { extra: 'feature zzzz { sub nope by nada; } zzzz;', rationale: 'test' })
    const refused = await auto.call('build_release')
    expect(refused).toMatchObject({ isError: true })
    await giveUp(auto, 'build_release')
    // the refusal is the lab's answer by now
    await Bun.sleep(1000)
    await auto.call('set_features', { extra: '', rationale: 'test' })
    expect(await auto.call('build_release')).toMatchObject({ isError: false, text: expect.stringMatching(/^Release built from rev/) })
  }, 120_000)
  test('gets a fault of the lab of before with its word', async () => {
    await giveUp(mcp, 'set_brief', brief('d'))
    Object.assign(gate, { fault: 'error', times: 1 })
    expect(await mcp.call('set_brief', brief('d'))).toMatchObject({ isError: true, text: expect.stringMatching(/^\[project demo\] This answers the same call .*\nInternal server error/) })
  }, 30_000)
  test('against a lab from before the keys, says once that nobody knows, and sends nothing', async () => {
    const old = await startMcp(gate.url), before = await proposals()
    gate.old = true
    await giveUp(old, 'set_brief', brief('e'))
    const again = await old.call('set_brief', brief('e'))
    expect(again).toMatchObject({ isError: true, text: expect.stringMatching(/may have been made all the same\. Look with list_proposals before you call it again/) })
    expect(await proposals()).toBe(before + 1)
    expect((await old.call('set_brief', brief('e'))).isError).toBe(false)
    expect(await proposals()).toBe(before + 2)
    await old.stop()
  }, 30_000)
})

test('what was built before is given back only while the project is as it was then', async () => {
  // run_qa takes minutes: a lab that only counts, and says when it did what
  const rev = { demo: 1, cursiva: 1 }
  let built = 0, slow = true
  const answers = new Map<string, object>(), seen = new Set<string>()
  const fake = Bun.serve({
    port: 0, hostname: '127.0.0.1', idleTimeout: 0,
    fetch: async (req) => {
      const { pathname } = new URL(req.url), headers = { 'X-Lab-Run': 'one' }, id = pathname.match(/^\/api\/projects\/(\w+)$/)?.[1] as keyof typeof rev | undefined
      if (id) return Response.json({ id, rev: rev[id] }, { headers })
      if (!pathname.startsWith('/api/tools/')) return Response.json({ ok: true }, { headers })
      const key = req.headers.get('idempotency-key')!, before = seen.has(key)
      if (!answers.has(key)) answers.set(key, { text: `QA ${++built}`, data: { rev: rev.demo, companion: { id: 'cursiva', rev: rev.cursiva } } })
      const answer = answers.get(key)!
      if (slow) await Bun.sleep(700)
      seen.add(key)
      return Response.json(answer, { headers: { ...headers, ...(before && { 'Idempotent-Replayed': '1' }) } })
    },
  })
  const own = await startMcp(`http://127.0.0.1:${fake.port}`)
  const cancelled = async (after: number) => {
    slow = true
    void own.call('run_qa')
    await Bun.sleep(300)
    own.send({ method: 'notifications/cancelled', params: { requestId: own.lastId(), reason: 'timeout' } })
    await Bun.sleep(after)
    slow = false
  }
  try {
    await cancelled(800)
    expect((await own.call('run_qa')).text).toMatch(/^This answers the same call .* It is of rev 1\. .*\nQA 1$/)
    await cancelled(800)
    rev.demo++
    expect((await own.call('run_qa')).text).toBe('QA 3')
    await cancelled(800)
    rev.cursiva++
    expect((await own.call('run_qa')).text).toBe('QA 5')
    // the first is still at work: it is waited for, not done beside it
    await cancelled(0)
    rev.demo++
    expect((await own.call('run_qa')).text).toMatch(/It is of rev 2\. .*\nQA 6$/)
    // the letters of a piece may come from anywhere: it is exported again
    slow = true
    void own.call('export_lettering', { name: 'nasqa' })
    await Bun.sleep(300)
    own.send({ method: 'notifications/cancelled', params: { requestId: own.lastId(), reason: 'timeout' } })
    await Bun.sleep(800)
    slow = false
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
  while (gate.times) await Bun.sleep(10)
  await lab.stop()
  lab = await startLab({ root: lab.root, port: lab.port })
  const r = await asked
  expect(r.isError).toBe(true)
  expect(r.text).toMatch(/may have been made all the same\. Look with list_proposals before you call it again: if it is there, do not repeat it\.$/)
  expect(await proposals()).toBe(before + 1)
}, 30_000)

test('a lab that is not there any more is said to be off', async () => {
  const door = startGate(lab.url), own = await startMcp(door.url)
  await own.call('get_project')
  Object.assign(door, { fault: 'cut', sent: 0 })
  const asked = own.call('build_release')
  while (!door.sent) await Bun.sleep(5)
  door.stop()
  expect((await asked).text).toMatch(/Its files may be half made: call it again to have them whole\. The lab is not running now: ask the designer to start it first\.$/)
  await own.stop()
}, 60_000)
