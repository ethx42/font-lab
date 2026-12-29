/** The MCP server as a harness starts it, over stdio, on a lab with a projects folder of its own. */
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { createApp } from '../../server/src/app'
import { createLab } from '../../server/src/lab'

const REPO = resolve(import.meta.dir, '../../..')

/** What a connection to this port meets, and after how long: `answered`, the code of the error, or `silence` when nothing comes in `limit`. */
export const probe = async (port: number, limit = 5_000) => {
  const t = performance.now()
  const met = await fetch(`http://127.0.0.1:${port}/api/health`, { keepalive: false, signal: AbortSignal.timeout(limit) }).then(() => 'answered', (e: { code?: string | number; name: string }) => (e.name === 'TimeoutError' ? 'silence' : String(e.code ?? e.name)))
  return { met, ms: Math.round(performance.now() - t) }
}
/** Read when the file fails: what stopping something was like on this system. */
const said = async (what: string, port: number, from: number) => {
  const took = Math.round(performance.now() - from), { met, ms } = await probe(port, 250)
  console.log(`[fixture] ${what} on ${port} stopped in ${took} ms; its port then: ${met} after ${ms} ms`)
}

/** On a port that the system gives, each time: on Windows the port of a lab that stopped is not free while a process that this one started is alive. */
export const startLab = async (opts: { root?: string; allowAuto?: boolean } = {}) => {
  const root = opts.root ?? (await mkdtemp(join(tmpdir(), 'fontlab-mcp-')))
  const lab = createLab({ root, allowAuto: opts.allowAuto }), server = Bun.serve({ port: 0, hostname: '127.0.0.1', idleTimeout: 0, fetch: createApp(lab).fetch })
  // read now: once stopped, the server says 0
  const port = server.port!
  if (!(await lab.store.list()).length) await lab.store.create('Lab Sans', 'demo')
  const stop = async () => {
    const t = performance.now()
    await Promise.all([lab.stop(), server.stop(true)])
    await said('lab', port, t)
  }
  return { root, url: `http://127.0.0.1:${server.port}`, store: lab.store, stop, remove: () => rm(root, { recursive: true, force: true }) }
}

export type Answer = { text: string; isError: boolean; images: number; /** what goes beside the words, for a program */ failure?: unknown; meta?: unknown }
export type Message = { id?: number; method?: string; params?: any; result?: any; error?: { message: string } }

/** `entry`: what is run, if not the server by itself. */
export const startMcp = async (url: string, env: Record<string, string> = {}, entry = 'index.ts') => {
  const proc = Bun.spawn([process.execPath, `--cwd=${REPO}`, '--no-env-file', join(import.meta.dir, entry)], {
    env: { PATH: process.env.PATH ?? '', HOME: process.env.HOME ?? '', FONTLAB_URL: url, FONTLAB_AUTHOR: 'agent:test', ...env }, stdin: 'pipe', stdout: 'pipe', stderr: 'inherit',
  })
  const waiting = new Map<number, { resolve: (m: Message) => void; reject: (e: Error) => void; method: string }>(), notices: Message[] = []
  // one that ended by itself, or by the end of a test that took too long, says so: nobody waits for its answer
  let stopping = false, ended = ''
  void proc.exited.then((code) => {
    ended = `the MCP server of this test is not there any more (${proc.signalCode ?? code})`
    if (!stopping) for (const { reject, method } of waiting.values()) reject(new Error(`${ended}: ${method} has no answer`))
  })
  void (async () => {
    let out = ''
    for await (const chunk of proc.stdout.pipeThrough(new TextDecoderStream())) {
      out += chunk
      for (let end = out.indexOf('\n'); end >= 0; end = out.indexOf('\n')) {
        const m = JSON.parse(out.slice(0, end)) as Message
        out = out.slice(end + 1)
        if (m.id !== undefined && waiting.has(m.id)) waiting.get(m.id)!.resolve(m), waiting.delete(m.id)
        else notices.push(m)
      }
    }
  })()
  let last = 0
  const send = (message: object) => {
    if (ended) throw new Error(ended)
    proc.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', ...message })}\n`)
    proc.stdin.flush()
  }
  const request = (method: string, params: object = {}) => {
    const { promise, resolve, reject } = Promise.withResolvers<Message>(), id = ++last
    waiting.set(id, { resolve, reject, method })
    send({ id, method, params })
    return promise
  }
  const { result: hello } = await request('initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'test', version: '0' } })
  send({ method: 'notifications/initialized' })
  const call = async (name: string, args: object = {}, meta?: object): Promise<Answer> => {
    const { result, error } = await request('tools/call', { name, arguments: args, ...(meta && { _meta: meta }) })
    const content: { type: string; text?: string }[] = result?.content ?? []
    return { text: error?.message ?? content.flatMap((c) => c.text ?? []).join('\n'), isError: !!error || !!result.isError, images: content.filter((c) => c.type === 'image').length, ...(result?.structuredContent && { failure: result.structuredContent }), ...(result?._meta && { meta: result._meta }) }
  }
  return {
    instructions: hello.instructions as string, notices, call, send, lastId: () => last,
    tools: async () => (await request('tools/list')).result.tools as { name: string; description: string; annotations: Record<string, boolean> }[],
    stop: async () => {
      stopping = true
      proc.kill()
      await proc.exited
    },
  }
}

/**
 * A gate in a process of its own, that goes as a lab goes: the first answer of `only` is cut by the end of its process, so nobody is there from then on.
 * One in this process would not do: on Windows the MCP server, started after it, would hold its port open and mute.
 */
export const startDoor = async (to: string, only: string) => {
  const proc = Bun.spawn([process.execPath, '--no-env-file', join(import.meta.dir, 'door.fixture.ts'), to, only], { stdin: 'ignore', stdout: 'pipe', stderr: 'inherit' })
  let url = ''
  for await (const chunk of proc.stdout.pipeThrough(new TextDecoderStream())) if ((url += chunk).includes('\n')) break
  url = url.trim()
  if (!url) throw new Error('the door ended before it said its address')
  /** It went by itself, in the middle of the answer. */
  const gone = async (asked?: number) => {
    await proc.exited
    await said('door', Number(new URL(url).port), asked ?? performance.now())
  }
  return { url, gone: () => gone(), stop: () => (proc.kill(9), gone(performance.now())) }
}

/** What stands between the MCP server and the lab, and what it does with an answer of the lab (never of its health): `cut` closes without it, `half` in the middle of it, `page` puts its own error page in its place, `error` the lab's own words for a failure of its own. */
export type Fault = 'none' | 'cut' | 'half' | 'page' | 'error'
/** `to` can change: a lab that started again has another port. While it is empty, nobody is there. */
export const startGate = (to: string) => {
  const gate = { to, /** called before an answer is cut */ onCut: () => {}, fault: 'none' as Fault, times: Infinity, delay: 0, /** a request waits this long before it reaches the lab, as on a slow machine */ late: 0, /** the paths the fault is for */ only: /(?:)/, /** what stands behind is a lab from before the keys */ old: false, /** requests received, but for the health of the lab */ sent: 0, /** of those, how many the lab has answered, whether the answer is held back or not */ answered: 0, url: '', stop: () => server.stop(true) }
  const server = Bun.listen<{ got: Buffer }>({
    hostname: '127.0.0.1', port: 0,
    socket: {
      open: (s) => void (s.data = { got: Buffer.alloc(0) }),
      data: async (s, chunk) => {
        s.data.got = Buffer.concat([s.data.got, chunk])
        const end = s.data.got.indexOf('\r\n\r\n'), head = s.data.got.subarray(0, Math.max(end, 0)).toString(), size = Number(head.match(/^content-length: (\d+)/im)?.[1] ?? 0)
        if (end < 0 || s.data.got.length < end + 4 + size) return
        const [method, path] = head.split(' '), body = s.data.got.subarray(end + 4, end + 4 + size)
        s.data.got = Buffer.alloc(0)
        const headers = Object.fromEntries(head.split('\r\n').slice(1).map((l) => [l.slice(0, l.indexOf(':')), l.slice(l.indexOf(':') + 1).trim()]).filter(([k]) => !(gate.old ? /^(host|connection|content-length|accept-encoding|idempotency-key|x-lab-run)$/i : /^(host|connection|content-length|accept-encoding)$/i).test(k)))
        const isCall = path !== '/api/health'
        if (isCall) gate.sent++
        if (isCall) await Bun.sleep(gate.late)
        const r = !gate.to ? null : await fetch(`${gate.to}${path}`, { method, headers, keepalive: false, ...(size > 0 && { body: new Uint8Array(body) }) }).catch(() => null)
        if (!r) return void s.end()
        const bytes = Buffer.from(await r.arrayBuffer()), fault = isCall && gate.times > 0 && gate.only.test(path) ? gate.fault : 'none'
        if (isCall) gate.answered++
        if (isCall) await Bun.sleep(gate.delay)
        if (fault !== 'none') gate.times--
        if (fault === 'cut') return void (gate.onCut(), s.end())
        const out = fault === 'page' ? Buffer.from('<h1>Bad gateway</h1>') : fault === 'error' ? Buffer.from('{"error":"Internal server error (see the server log)"}') : bytes
        const extra = [...r.headers].filter(([k]) => (gate.old ? /^content-type/i : /^(x-|idempotent-|content-type)/i).test(k)).map(([k, v]) => `${k}: ${fault === 'page' && k === 'content-type' ? 'text/html' : v}\r\n`).join('')
        s.write(Buffer.concat([Buffer.from(`HTTP/1.1 ${fault === 'page' ? 502 : fault === 'error' ? 500 : r.status} -\r\n${extra}content-length: ${out.length}\r\nconnection: keep-alive\r\n\r\n`), fault === 'half' ? out.subarray(0, out.length >> 1) : out]))
        if (fault === 'half') s.end()
      },
    },
  })
  gate.url = `http://127.0.0.1:${server.port}`
  return gate
}
