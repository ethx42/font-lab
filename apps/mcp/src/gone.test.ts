import { afterEach, expect, test } from 'bun:test'
import { mkdtemp, readdir, rm } from 'node:fs/promises'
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

/** The lab as it is started for real, on a folder of its own. `ended`: when the last process that holds its error output is over, the lab and all it started. */
const startLabProcess = async () => {
  const root = await mkdtemp(join(tmpdir(), 'fontlab-gone-'))
  undo.push(() => rm(root, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 }).catch(() => {}))
  const proc = Bun.spawn([process.execPath, '--no-env-file', join(REPO, 'apps/server/src/index.ts')], { cwd: REPO, env: { ...process.env, PORT: '0', HOST: '127.0.0.1', FONTLAB_READONLY: '', FONTLAB_PROJECTS_DIR: root }, stdin: 'ignore', stdout: 'pipe', stderr: 'pipe' })
  const kill = async () => {
    proc.kill(9)
    await proc.exited
  }
  const ended = (async () => {
    for await (const chunk of proc.stderr) process.stderr.write(chunk)
    return performance.now()
  })()
  undo.push(async () => {
    await kill()
    await Promise.race([ended, Bun.sleep(10_000)])
  })
  // read to its end: a lab that cannot write its lines would end by itself
  const port = await new Promise<number>((resolve, reject) => void (async () => {
    let out = ''
    for await (const chunk of proc.stdout.pipeThrough(new TextDecoderStream())) {
      const at = (out += chunk).match(/http:\/\/127\.0\.0\.1:(\d+)\s/)
      if (at) resolve(Number(at[1]))
    }
    reject(new Error(`the lab ended before it said its address: ${out}`))
  })())
  return { root, port, kill, ended }
}

test('a lab whose process is killed in the middle of a release is said to be off, then and on the next call', async () => {
  const { port, kill } = await startLabProcess(), mcp = await startMcp(`http://127.0.0.1:${port}`)
  undo.push(mcp.stop)
  expect((await mcp.call('get_project')).isError).toBe(false)
  const asked = mcp.call('build_release')
  // it draws the family now, in a process of its own that ends with it; the Python worker comes later, and is the next test's
  await Bun.sleep(1_500)
  const t = performance.now()
  await kill()
  for (const wait of [0, 1_000, 4_000]) {
    await Bun.sleep(wait)
    measured(`lab killed while it draws, ${Math.round(performance.now() - t)} ms later: ${await met(port, 3_000)}`)
  }
  const { text } = await asked
  measured(`the MCP server said so after ${Math.round(performance.now() - t)} ms: …${text.slice(-120)} Its port: ${await met(port, 3_000)}; ${await free(port)}`)
  expect(text).toMatch(/Its files may be half made: call it again to have them whole\. The lab is not running now: ask the designer to start it first\.$/)
  expect((await mcp.call('set_brief', { brief: { purpose: 'x' }, rationale: 'test' })).text).toMatch(/does not answer at .*Ask the designer to start it/)
}, 180_000)

/**
 * The Python worker is not a child of the lab but of `uv`, and on Windows whoever outlives the lab holds its port. It ends when its input closes, also in
 * the middle of a job, so the port is free at once and nothing more is written. What an agent is told has to be right in any case.
 */
test('a lab killed while its Python worker works: a change is sent once, and nobody says that it was made', async () => {
  const { root, port, kill, ended } = await startLabProcess(), asked = join(root, 'asked.txt'), demo = join(root, 'demo')
  const mcp = await startMcp(`http://127.0.0.1:${port}`, { ASKED: asked }, 'asked.fixture.ts')
  undo.push(mcp.stop)
  expect((await mcp.call('get_project')).isError).toBe(false)
  // a release is made in a folder beside `build`, and takes its place only when it is whole
  const files = async () => (await readdir(demo, { recursive: true }).catch(() => [])).filter((f) => /^build.*\.(ttf|woff2)$/.test(f)).length
  let built = false
  const release = mcp.call('build_release').finally(() => (built = true))
  // the sign that it works: only Python writes fonts, one after another, and this is the first
  while (!built && !(await files())) await Bun.sleep(5)
  const before = await files()
  await kill()
  const t = performance.now(), since = (at: number) => Math.round(at - t)
  // at once: the MCP server waits 500 ms before it asks again, and must not find this listener
  const start = await free(port)
  while ((await free(port)) !== 'can be listened on' && performance.now() - t < 5_000) await Bun.sleep(20)
  const freed = since(performance.now()), change = mcp.call('set_brief', { brief: { purpose: 'x' }, rationale: 'test' }).then((r) => ({ ...r, at: performance.now() })), then = await met(port, 3_000), over = await Promise.race([ended, Bun.sleep(120_000).then(() => Infinity)])
  const after = await met(port, 3_000), made = await files(), [released, changed] = await Promise.all([release, change])
  measured(`lab killed while the worker works: the port then: ${then}, ${start}; after the worker ended: ${after}, ${await free(port)}; the worker lived ${over === Infinity ? 'more than 120000' : since(over)} ms more and wrote ${made - before} fonts more, after ${before}`)
  measured(`the port could be listened on ${freed} ms after the kill`)
  measured(`meanwhile the MCP server said of the change, after ${since(changed.at)} ms: ${changed.text}`)
  measured(`and of the release: ${released.text}`)
  const lines = (await Bun.file(asked).text()).split('\n'), late = lines.slice(lines.indexOf('sent POST /api/tools/set_brief'))
  measured(`what it asked: ${late.filter(Boolean).join(', ')}`)
  expect(before).toBeGreaterThan(0)
  expect(freed).toBeLessThan(5_000)
  // of 12; one may have been on its way
  expect(made - before).toBeLessThanOrEqual(1)
  for (const tool of ['build_release', 'set_brief']) expect(lines.filter((l) => l === `sent POST /api/tools/${tool}`)).toHaveLength(1)
  expect(changed).toMatchObject({ isError: true, text: expect.stringMatching(/does not answer at .*Ask the designer to start it|The change may have been made all the same|It may have been done all the same/) })
  expect(released).toMatchObject({ isError: true, text: expect.stringMatching(/^\[project demo\] The answer to build_release did not arrive/) })
}, 300_000)
