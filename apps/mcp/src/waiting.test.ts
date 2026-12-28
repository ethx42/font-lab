import { afterAll, afterEach, beforeAll, describe, expect, test } from 'bun:test'
import { startGate, startLab, startMcp } from './mcp.fixture'

let lab: Awaited<ReturnType<typeof startLab>>, gate: ReturnType<typeof startGate>, mcp: Awaited<ReturnType<typeof startMcp>>
beforeAll(async () => {
  lab = await startLab()
  gate = startGate(lab.url)
  mcp = await startMcp(gate.url)
})
afterEach(() => void Object.assign(gate, { fault: 'none', times: Infinity, delay: 0, old: false }))
afterAll(async () => {
  await mcp.stop()
  gate.stop()
  await lab.stop()
  await lab.remove()
})
const brief = (intent: string) => ({ brief: { intent }, rationale: 'test' })
const proposals = async () => (await lab.store.proposals('demo')).length

describe('an answer that does not arrive', () => {
  test('the agent reads that the change may have been made, and where to look', async () => {
    const before = await proposals()
    Object.assign(gate, { fault: 'cut', old: true })
    const r = await mcp.call('set_brief', brief('texto'))
    expect(await proposals()).toBe(before + 1)
    expect(r.isError).toBe(true)
    expect(r.text).toMatch(/^\[project demo\] The answer to set_brief did not arrive.*may have been made.*Look with list_proposals before/)
    expect(r.text).not.toMatch(/start it|reachable/)
  }, 30_000)
  test('in auto mode, where to look is where that tool leaves its change', async () => {
    const auto = await startMcp(gate.url, { FONTLAB_MODE: 'auto' })
    Object.assign(gate, { fault: 'cut', old: true })
    expect((await auto.call('compose_lettering', { name: 'nasqa', patch: { text: 'ns' } })).text).toContain('Look with list_lettering and list_proposals before')
    expect((await auto.call('set_brief', brief('texto'))).text).toContain('Look with list_history and list_proposals before')
    expect((await auto.call('create_project', { family: 'Prueba', start: 'neutra' })).text).toContain('Look with list_projects before')
    await auto.stop()
  }, 60_000)
  test('of a tool that only reads, it says to call it again', async () => {
    gate.fault = 'cut'
    expect((await mcp.call('list_history')).text).toMatch(/list_history did not arrive.*changes nothing: call it again/)
  }, 30_000)
  test('an error of the lab keeps its own words, also when the fault is its own', async () => {
    const r = await mcp.call('get_outline', { glyph: 'nope' })
    expect([r.isError, r.text]).toEqual([true, expect.stringMatching(/nope/)])
    Object.assign(gate, { fault: 'error', sent: 0 })
    expect(await mcp.call('list_history')).toMatchObject({ isError: true, text: '[project demo] Internal server error (see the server log)' })
    expect(gate.sent).toBe(1)
  })
  test('without a lab nothing was sent, and the agent asks for it', async () => {
    const alone = await startMcp('http://127.0.0.1:9')
    expect((await alone.call('set_brief', brief('texto'))).text).toMatch(/does not answer at http:\/\/127\.0\.0\.1:9\. Ask the designer to start it/)
    await alone.stop()
  })
})

describe('a call that takes long', () => {
  test('says that it is alive to a client that asked for it, with progress that only grows', async () => {
    gate.delay = 5_500
    // list_starts makes a request for the list and one for each drawing, these at the same time
    const [r] = await Promise.all([mcp.call('list_starts', { draw: ['neutra'] }, { progressToken: 'one' }), mcp.call('list_starts', { draw: await threeStarts() }, { progressToken: 'three' }), mcp.call('list_proposals')])
    expect(r.isError).toBe(false)
    const said = mcp.notices.filter((n) => n.method === 'notifications/progress').map((n) => n.params), of = (token: string) => said.filter((p) => p.progressToken === token).map((p) => p.progress as number)
    for (const values of [of('one'), of('three')]) {
      expect(values.length).toBeGreaterThanOrEqual(2)
      expect(values).toEqual([...new Set(values)].sort((a, b) => a - b))
    }
    expect(said).toHaveLength(of('one').length + of('three').length)
    expect(said[0].message).toMatch(/^Waiting for list_starts: \d+ s so far$/)
  }, 60_000)
})
const threeStarts = async () => ((await (await fetch(`${lab.url}/api/starts`)).json()) as { id: string }[]).slice(0, 3).map((s) => s.id)
