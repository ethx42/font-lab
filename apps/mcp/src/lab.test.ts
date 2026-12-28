import { afterAll, beforeAll, expect, spyOn, test } from 'bun:test'
import { createLabClient, neverMet } from './lab'
import { startGate, startLab, type Fault } from './mcp.fixture'

let lab: Awaited<ReturnType<typeof startLab>>, gate: ReturnType<typeof startGate>
beforeAll(async () => {
  lab = await startLab()
  gate = startGate(lab.url)
})
afterAll(async () => {
  gate.stop()
  await lab.stop()
  await lab.remove()
})

test.each<[Fault, string]>([['none', 'answered'], ['error', 'answered'], ['cut', 'lost'], ['half', 'lost'], ['page', 'lost']])('%s: %s', async (fault, state) => {
  gate.fault = fault
  expect((await createLabClient(gate.url, { pauses: [10] })('/api/projects')).state as string).toBe(state)
}, 30_000)

// the limits themselves, in small: the same client with a beat of 50 ms and a silence of 300 ms
const small = async (fetch: (req: Request) => Response | Promise<Response>, signal?: AbortSignal) => {
  const s = Bun.serve({ port: 0, hostname: '127.0.0.1', idleTimeout: 0, fetch })
  const r = await createLabClient(`http://127.0.0.1:${s.port}`, { beat: 50, silence: 300, pauses: [] })('/work', {}, { signal })
  s.stop(true)
  return r.state
}
const after = async (ms: number, r: () => Response = () => Response.json({})) => (await Bun.sleep(ms), r())
test('a call is waited for as long as the lab is there, however long it is and however slowly it says so', async () => {
  for (const health of [0, 120]) {
    let at = 0, most = 0
    expect(await small(async (req) => {
      if (!req.url.endsWith('/health')) return after(1200)
      most = Math.max(most, ++at)
      const r = await after(health)
      at--
      return r
    })).toBe('answered')
    // asked one at a time: a lab that is slow to answer is not given more to answer
    expect(most).toBe(1)
  }
})
test('it is given up when the lab itself goes silent, or only what stands before it answers', async () => {
  expect(await small(() => after(5000))).toBe('lost')
  expect(await small((req) => (req.url.endsWith('/health') ? new Response('Bad gateway', { status: 502 }) : after(5000)))).toBe('lost')
})
test('it ends when the agent stops waiting', async () => {
  expect(await small(() => after(5000), AbortSignal.timeout(100))).toBe('lost')
})
test('nothing in Bun ends it before: its own limit is off, in every request', async () => {
  const seen: RequestInit[] = [], fetched = spyOn(globalThis, 'fetch').mockImplementation((async (_: string, init: RequestInit) => (seen.push(init), await Bun.sleep(80), Response.json({}))) as never)
  try {
    await createLabClient('http://lab', { beat: 50 })('/work')
  } finally {
    fetched.mockRestore()
  }
  expect(seen.length).toBeGreaterThanOrEqual(2)
  for (const init of seen) expect(init).toMatchObject({ timeout: false, keepalive: false })
})
test('it is said to be offline only when nothing was sent', async () => {
  const s = Bun.listen({ hostname: '127.0.0.1', port: 0, socket: { data: (socket) => (socket.end(), void s.stop()) } }), send = createLabClient(`http://127.0.0.1:${s.port}`, { pauses: [50] })
  expect(await send('/work')).toEqual({ state: 'lost', known: false, gone: true })
  expect(await send('/work')).toEqual({ state: 'offline' })
})
test('one health check that hangs does not make a live lab silent: it is left, and the lab is asked again', async () => {
  let asked = 0
  const s = Bun.serve({ port: 0, hostname: '127.0.0.1', idleTimeout: 0, fetch: (req) => (!req.url.endsWith('/health') ? after(1500) : ++asked === 1 ? new Promise<Response>(() => {}) : Response.json({})) })
  const r = await createLabClient(`http://127.0.0.1:${s.port}`, { beat: 50, silence: 600, check: 150 })('/work')
  s.stop(true)
  expect([r.state, asked > 1]).toEqual(['answered', true])
})
test('a health check has 30 s, not the whole of the silence', async () => {
  const limits = spyOn(AbortSignal, 'timeout')
  try {
    const s = Bun.serve({ port: 0, hostname: '127.0.0.1', fetch: (req) => (req.url.endsWith('/health') ? Response.json({}) : after(200)) })
    await createLabClient(`http://127.0.0.1:${s.port}`, { beat: 50 })('/work')
    s.stop(true)
    expect(limits.mock.calls[0]).toEqual([30_000])
  } finally {
    limits.mockRestore()
  }
})
test('nothing is told of a call once it has its answer', async () => {
  let beats = 0
  const s = Bun.serve({ port: 0, hostname: '127.0.0.1', fetch: () => after(100) })
  await createLabClient(`http://127.0.0.1:${s.port}`, { beat: 20 })('/work', {}, { onBeat: () => beats++ })
  const told = beats
  await Bun.sleep(150)
  s.stop(true)
  expect([told > 0, beats]).toEqual([true, told])
})

/** A lab whose answer to a change is lost once, and whose health is asked before it is sent again. `health`: what each question after the first answer lost gets. */
const resent = async (health: (asked: number) => Response | Promise<Response>) => {
  let sent = 0, asked = 0
  const headers = { 'X-Lab-Run': 'one' }
  const s = Bun.serve({
    port: 0, hostname: '127.0.0.1', idleTimeout: 0,
    fetch: (req) => {
      if (req.url.endsWith('/health')) return sent ? health(++asked) : Response.json({}, { headers })
      return ++sent === 1 ? new Response('Bad gateway', { status: 502 }) : Response.json({}, { headers })
    },
  })
  const r = await createLabClient(`http://127.0.0.1:${s.port}`, { check: 200, pauses: [10, 20] })('/work', { method: 'POST', body: '{}' }, {}, true)
  s.stop(true)
  return { state: r.state, ...(r.state === 'lost' && { known: r.known }), sent, asked }
}
test('an address that no name leads to is offline at once: nothing was sent', async () => {
  const t = performance.now()
  expect(await createLabClient('http://font-lab.invalid', { pauses: [20_000] })('/work', { method: 'POST', body: '{}' }, {}, true)).toEqual({ state: 'offline' })
  expect(performance.now() - t).toBeLessThan(20_000)
}, 40_000)
test('only a connection that was never made says that nothing was sent', () => {
  for (const code of ['ECONNREFUSED', 'EHOSTUNREACH', 'EHOSTDOWN', 'ENETUNREACH', 'ETIMEDOUT']) expect([code, neverMet({ code, syscall: 'connect' })]).toEqual([code, true])
  for (const code of ['ENOTFOUND', 'EAI_AGAIN']) expect([code, neverMet({ code, syscall: 'getaddrinfo' })]).toEqual([code, true])
  // as Bun 1.3 says them, with no syscall
  for (const code of ['ConnectionRefused', 'FailedToOpenSocket']) expect([code, neverMet({ code })]).toEqual([code, true])
  // these can come when the request is already there. EPROTO too: also what https meets where only http is spoken
  for (const code of ['ECONNRESET', 'EPROTO', 'Malformed_HTTP_Response', 'EHOSTUNREACH']) expect([code, neverMet({ code })]).toEqual([code, false])
  expect(neverMet({})).toBe(false)
})
const well = () => Response.json({}, { headers: { 'X-Lab-Run': 'one' } }), unwell = () => new Response('Unavailable', { status: 503 })
test('a change is not sent again while the lab does not say which start it is', async () => {
  expect(await resent(unwell)).toEqual({ state: 'lost', known: true, sent: 1, asked: 2 })
})
test('a lab that did not say for a moment, or did not answer in time, is asked again and then sent the change', async () => {
  for (const once of [unwell, () => new Promise<Response>(() => {})]) expect(await resent((asked) => (asked === 1 ? once() : well()))).toEqual({ state: 'answered', sent: 2, asked: 2 })
}, 30_000)
test('a call that only reads is one request: no key, and the lab is not asked which it is', async () => {
  const seen: [string, string | null, string | null][] = []
  const s = Bun.serve({ port: 0, hostname: '127.0.0.1', fetch: (req) => (seen.push([new URL(req.url).pathname, req.headers.get('idempotency-key'), req.headers.get('x-lab-run')]), Response.json({}, { headers: { 'X-Lab-Run': 'one' } })) })
  const send = createLabClient(`http://127.0.0.1:${s.port}`)
  for (let i = 0; i < 2; i++) await send('/work', { method: 'POST', body: '{}' })
  expect(seen).toEqual([['/work', null, null], ['/work', null, null]])
  // a change asks which lab it is the first time only, and has a key
  seen.length = 0
  await createLabClient(`http://127.0.0.1:${s.port}`)('/work', { method: 'POST', body: '{}' }, {}, true)
  await send('/work', { method: 'POST', body: '{}' }, {}, true)
  s.stop(true)
  expect(seen).toEqual([['/api/health', null, null], ['/work', expect.any(String), null], ['/work', expect.any(String), null]])
})
