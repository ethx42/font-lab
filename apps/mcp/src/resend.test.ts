import { afterAll, beforeAll, expect, test } from 'bun:test'
import { startGate, startLab, startMcp } from './mcp.fixture'

let lab: Awaited<ReturnType<typeof startLab>>, gate: ReturnType<typeof startGate>, mcp: Awaited<ReturnType<typeof startMcp>>
beforeAll(async () => {
  lab = await startLab()
  gate = startGate(lab.url)
  mcp = await startMcp(gate.url)
})
afterAll(async () => {
  await mcp.stop()
  gate.stop()
  await lab.stop()
  await lab.remove()
})

// When the lab closes a connection that was used before, Bun's fetch sends the request again by itself. Bun 1.3.10 (CI) does it to a POST and to a GET;
// 1.4.5 only to a GET, so there the first test passes without the fix and the second still fails
test('a change whose answer is lost is made once', async () => {
  await mcp.call('get_project')
  Object.assign(gate, { fault: 'cut', times: 1, sent: 0 })
  await mcp.call('set_brief', { brief: { purpose: 'signs' }, rationale: 'test' })
  expect({ proposals: (await lab.store.proposals('demo')).length, requests: gate.sent }).toEqual({ proposals: 1, requests: 1 })
}, 30_000)
test('a read whose answer is lost is asked for once', async () => {
  gate.fault = 'none'
  await mcp.call('list_projects')
  Object.assign(gate, { fault: 'cut', times: 1, sent: 0 })
  await mcp.call('list_projects')
  expect(gate.sent).toBe(1)
}, 30_000)
// an image is asked for by a line of its own, which leaves a connection to be used again if it does not say otherwise
test('an image whose answer is lost is asked for once', async () => {
  gate.fault = 'none'
  expect((await mcp.call('list_starts', { draw: ['neutra'] })).images).toBe(1)
  Object.assign(gate, { fault: 'cut', only: /render\.png/, sent: 0 })
  gate.times = Infinity
  expect((await mcp.call('list_starts', { draw: ['neutra'] })).images).toBe(0)
  // the list of starts and one image
  expect(gate.sent).toBe(2)
}, 30_000)
