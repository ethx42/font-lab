import { afterEach, expect, test } from 'bun:test'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { probe, startDoor, startMcp } from './mcp.fixture'

// What a lab that is gone looks like from outside is up to the system. The lines `[measured]` are read in CI, also when this file passes
const REPO = resolve(import.meta.dir, '../../..'), measured = (what: string) => console.log(`[measured] ${process.platform}: ${what}`)
const undo: (() => unknown)[] = []
afterEach(async () => {
  for (const one of undo.splice(0).reverse()) await one()
})
const met = async (port: number, limit?: number) => {
  const p = await probe(port, limit)
  return `${p.met} after ${p.ms} ms`
}
const listen = (port: number) => Bun.serve({ port, hostname: '127.0.0.1', fetch: () => new Response('ok') })
/** Whether a lab could start here now. */
const free = async (port: number) => {
  try {
    await listen(port).stop(true)
    return 'can be listened on'
  } catch (e) {
    return `cannot be listened on: ${(e as { code?: string }).code}`
  }
}

test('a port where nobody listens refuses, with the code by which the MCP server knows that the lab is not there', async () => {
  // of a process that has ended: this one never listened on it, and has no child that could hold it
  const door = await startDoor('', 'nothing'), port = Number(new URL(door.url).port)
  await door.stop()
  const tries = [await probe(port), await probe(port), await probe(port)]
  measured(`nobody listens: ${tries.map((t) => `${t.met} after ${t.ms} ms`).join(', ')}`)
  expect(tries.map((t) => t.met)).toEqual(['ConnectionRefused', 'ConnectionRefused', 'ConnectionRefused'])
}, 30_000)

// It holds nothing of the lab: it says what a stopped listener leaves on this system, which is why the tests never use a port twice
test('measured: the port of a listener that stopped, with and without a process that was started while it listened', async () => {
  const child = (ms: number) => Bun.spawn([process.execPath, '-e', `setTimeout(() => {}, ${ms})`], { stdin: 'ignore', stdout: 'ignore', stderr: 'ignore' })
  for (const [name, when] of [['no child', ''], ['a child from before', 'before'], ['a child from after', 'after']] as const) {
    const old = when === 'before' ? child(30_000) : undefined, server = listen(0), port = server.port!, proc = old ?? (when ? child(30_000) : undefined), t = performance.now()
    await probe(port)
    await server.stop(true)
    measured(`${name}: stop() took ${Math.round(performance.now() - t)} ms; ${await met(port, 3_000)}; ${await free(port)}`)
    if (!proc) continue
    proc.kill(9)
    await proc.exited
    measured(`${name}, ended: ${await met(port, 3_000)}; ${await free(port)}`)
  }
}, 60_000)

test('a lab whose process is killed in the middle of a release is said to be off, then and on the next call', async () => {
  const root = await mkdtemp(join(tmpdir(), 'fontlab-gone-'))
  undo.push(() => rm(root, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 }).catch(() => {}))
  const proc = Bun.spawn([process.execPath, '--no-env-file', join(REPO, 'apps/server/src/index.ts')], { cwd: REPO, env: { ...process.env, PORT: '0', HOST: '127.0.0.1', FONTLAB_READONLY: '', FONTLAB_PROJECTS_DIR: root }, stdin: 'ignore', stdout: 'pipe', stderr: 'inherit' })
  undo.push(() => (proc.kill(9), proc.exited))
  // read to its end: a lab that cannot write its lines would end by itself
  const port = await new Promise<number>((resolve, reject) => void (async () => {
    let out = ''
    for await (const chunk of proc.stdout.pipeThrough(new TextDecoderStream())) {
      const at = (out += chunk).match(/http:\/\/127\.0\.0\.1:(\d+)\s/)
      if (at) resolve(Number(at[1]))
    }
    reject(new Error(`the lab ended before it said its address: ${out}`))
  })()), mcp = await startMcp(`http://127.0.0.1:${port}`)
  undo.push(mcp.stop)
  expect((await mcp.call('get_project')).isError).toBe(false)
  const asked = mcp.call('build_release')
  // its worker is alive by now, and on Windows may hold the port after it
  await Bun.sleep(1_500)
  const t = performance.now()
  proc.kill(9)
  await proc.exited
  for (const wait of [0, 1_000, 4_000]) {
    await Bun.sleep(wait)
    measured(`lab killed, ${Math.round(performance.now() - t)} ms later: ${await met(port, 3_000)}`)
  }
  const { text } = await asked
  measured(`the MCP server said so after ${Math.round(performance.now() - t)} ms: …${text.slice(-120)} Its port: ${await met(port, 3_000)}; ${await free(port)}`)
  expect(text).toMatch(/Its files may be half made: call it again to have them whole\. The lab is not running now: ask the designer to start it first\.$/)
  expect((await mcp.call('set_brief', { brief: { purpose: 'x' }, rationale: 'test' })).text).toMatch(/does not answer at .*Ask the designer to start it/)
}, 180_000)
