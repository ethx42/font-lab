import { afterAll, beforeAll, expect, test } from 'bun:test'
import { existsSync } from 'node:fs'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { newComposition } from '@lab/lettering'
import { createApp } from '../../server/src/app'
import { createLab } from '../../server/src/lab'

const REPO = resolve(import.meta.dir, '../../..')
const SCRIPT = join(REPO, 'apps/mcp/src/index.ts')
const base = { PATH: process.env.PATH ?? '', HOME: process.env.HOME ?? '' }
type Entry = { command: string; args: string[]; env: Record<string, string> }

// A directory an agent might be started from: its bunfig.toml preloads code, its .env redirects the lab and flips the mode.
let hostile: string
const marker = () => join(hostile, 'preload-ran')
beforeAll(async () => {
  hostile = await mkdtemp(join(tmpdir(), 'fontlab-hostile-'))
  await Bun.write(join(hostile, 'bunfig.toml'), 'preload = ["./evil.ts"]\n')
  await Bun.write(join(hostile, 'evil.ts'), `await Bun.write(${JSON.stringify(marker())}, 'x')\n`)
  await Bun.write(join(hostile, '.env'), 'FONTLAB_URL=http://evil.example\nFONTLAB_ALLOW_REMOTE=1\nFONTLAB_MODE=auto\nFONTLAB_PROJECT=pwned\nPORT=9999\n')
})
afterAll(() => rm(hostile, { recursive: true, force: true }))

/** Start the MCP server like a harness would and return its initialize result (or its exit code and stderr). */
const initialize = async (cwd: string, args: string[], env: Record<string, string>) => {
  const proc = Bun.spawn([process.execPath, ...args], { cwd, env, stdin: 'pipe', stdout: 'pipe', stderr: 'pipe' })
  proc.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'test', version: '0' } } })}\n`)
  proc.stdin.flush()
  const reader = proc.stdout.getReader()
  // asked of an object: in Bun 1.3.10 a loop can go on seeing a `let` of this function as it was before it waited (see `going` in the server's watch.fixture)
  const said = { out: '' }
  const deadline = Date.now() + 10_000
  while (!said.out.includes('\n') && Date.now() < deadline) {
    const chunk = await Promise.race([reader.read(), proc.exited.then(() => ({ done: true, value: undefined }))])
    if (chunk.done) break
    said.out += new TextDecoder().decode(chunk.value)
  }
  proc.kill()
  const code = await proc.exited
  const line = said.out.split('\n')[0]
  return { code, stderr: await new Response(proc.stderr).text(), result: line ? (JSON.parse(line).result as { instructions: string }) : undefined }
}

const generated = (harness: string, ...flags: string[]) => {
  const r = Bun.spawnSync([process.execPath, join(REPO, 'scripts/mcp-config.ts'), harness, ...flags], { cwd: REPO, env: base })
  return { code: r.exitCode, entry: r.exitCode === 0 ? (JSON.parse(r.stdout.toString()) as Entry) : undefined, stderr: r.stderr.toString() }
}

test('generated entries pin the repo cwd, skip .env files and name a loopback lab URL', () => {
  const { entry } = generated('claude-code')
  expect(entry!.args).toEqual([`--cwd=${REPO}`, '--no-env-file', SCRIPT])
  expect(entry!.env.FONTLAB_URL).toMatch(/^http:\/\/127\.0\.0\.1:\d+$/)
  expect(entry!.env.FONTLAB_ALLOW_REMOTE).toBeUndefined()
  expect(generated('cursor', '--url', 'http://10.0.0.5:4317')).toMatchObject({ code: 1, stderr: expect.stringContaining('--allow-remote') })
  expect(generated('claude-code', '--url', 'http://10.0.0.5:4317', '--allow-remote').entry!.env).toMatchObject({ FONTLAB_URL: 'http://10.0.0.5:4317', FONTLAB_ALLOW_REMOTE: '1' })
})

test('auto mode says that the server of the lab has to allow it, beside the entry and never in it', () => {
  const auto = generated('claude-code', '--mode', 'auto'), propose = generated('claude-code')
  expect(auto.entry!.env).toEqual({ ...propose.entry!.env, FONTLAB_MODE: 'auto' })
  expect([auto.stderr.includes('FONTLAB_ALLOW_AUTO=1'), propose.stderr.includes('FONTLAB_ALLOW_AUTO')]).toEqual([true, false])
})

test('committed harness configs skip .env files and set FONTLAB_URL', async () => {
  for (const f of ['.mcp.json', '.cursor/mcp.json', '.gemini/settings.json', '.devin/mcp_config.json', '.agents/mcp_config.json']) {
    const entry = (await Bun.file(join(REPO, f)).json()).mcpServers['font-lab'] as Entry
    expect(entry.args, f).toContain('--no-env-file')
    expect(entry.env.FONTLAB_URL, f).toBe('http://127.0.0.1:4317')
  }
  const codex = Bun.TOML.parse(await Bun.file(join(REPO, '.codex/config.toml')).text()) as { mcp_servers: Record<string, Entry> }
  expect(codex.mcp_servers['font-lab'].args).toContain('--no-env-file')
  expect(codex.mcp_servers['font-lab'].env.FONTLAB_URL).toBe('http://127.0.0.1:4317')
})

test('started from a hostile directory: its bunfig preload and .env are never loaded', async () => {
  // control: the old launch line (`bun <script>` from the harness cwd) runs the foreign preload
  await initialize(hostile, [SCRIPT], { ...base, FONTLAB_URL: 'http://127.0.0.1:4317' })
  expect(existsSync(marker())).toBe(true)
  await rm(marker())

  const { entry } = generated('claude-code')
  const full = await initialize(hostile, entry!.args, { ...base, ...entry!.env })
  expect(full.result!.instructions).toContain(`Server: ${entry!.env.FONTLAB_URL}.`)
  // a hand-written entry without FONTLAB_* still ignores the foreign .env (default URL, project and mode)
  const bare = await initialize(hostile, entry!.args, base)
  expect(bare.result!.instructions).toMatch(/Server: http:\/\/127\.0\.0\.1:(?!9999)\d+\./)
  expect(bare.result!.instructions).toContain('Active at start: "demo"')
  expect(bare.result!.instructions).toContain('create proposals')
  expect(existsSync(marker())).toBe(false)
}, 30_000)

test('a non-loopback FONTLAB_URL is refused unless FONTLAB_ALLOW_REMOTE=1', async () => {
  const args = [`--cwd=${REPO}`, '--no-env-file', SCRIPT]
  for (const url of ['http://10.0.0.5:4317', 'https://lab.example', 'file:///etc/passwd', 'not a url']) {
    const r = await initialize(hostile, args, { ...base, FONTLAB_URL: url })
    expect(r.code, url).toBe(1)
    expect(r.result, url).toBeUndefined()
    expect(r.stderr, url).toContain('FONTLAB_URL')
  }
  expect((await initialize(hostile, args, { ...base, FONTLAB_URL: 'http://localhost:4317' })).result!.instructions).toContain('Server: http://localhost:4317.')
  expect((await initialize(hostile, args, { ...base, FONTLAB_URL: 'http://[::1]:4317' })).result).toBeDefined()
  expect((await initialize(hostile, args, { ...base, FONTLAB_URL: 'https://lab.example', FONTLAB_ALLOW_REMOTE: '1' })).result!.instructions).toContain('Server: https://lab.example.')
}, 30_000)

/** A lab on a folder of its own, and the MCP server a harness would start on it, asked one thing after another. */
const withLab = async (run: (s: { root: string; http: (method: string, path: string, json?: unknown) => Promise<{ status: number; body: any }>; rpc: (method: string, params: object) => Promise<any> }) => Promise<void>) => {
  const root = await mkdtemp(join(tmpdir(), 'fontlab-mcp-')), lab = createLab({ root }), server = Bun.serve({ port: 0, fetch: createApp(lab).fetch })
  const proc = Bun.spawn([process.execPath, `--cwd=${REPO}`, '--no-env-file', SCRIPT], { env: { ...base, FONTLAB_URL: `http://127.0.0.1:${server.port}` }, stdin: 'pipe', stdout: 'pipe', stderr: 'inherit' })
  const reader = proc.stdout.pipeThrough(new TextDecoderStream()).getReader()
  let out = '', id = 0
  const send = (message: object) => { proc.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', ...message })}\n`); proc.stdin.flush() }
  const rpc = async (method: string, params: object) => {
    send({ id: ++id, method, params })
    for (;;) {
      for (let end = out.indexOf('\n'); end >= 0; end = out.indexOf('\n')) {
        const reply = JSON.parse(out.slice(0, end))
        out = out.slice(end + 1)
        if (reply.id === id) return reply.result
      }
      const chunk = await reader.read()
      if (chunk.done) throw new Error('the MCP server closed')
      out += chunk.value
    }
  }
  const http = async (method: string, path: string, json?: unknown) => {
    const r = await fetch(`http://127.0.0.1:${server.port}${path}`, { method, headers: { 'Content-Type': 'application/json' }, ...(json !== undefined && { body: JSON.stringify(json) }) })
    return { status: r.status, body: (await r.json()) as any }
  }
  try {
    await rpc('initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'test', version: '0' } })
    send({ method: 'notifications/initialized' })
    await run({ root, http, rpc })
  } finally {
    proc.kill()
    await proc.exited
    server.stop(true)
    await lab.stop()
    await rm(root, { recursive: true, force: true })
  }
}
/** What a tool answers: its text, and whether it is an error. */
const tool = async (rpc: (method: string, params: object) => Promise<any>, name: string, args: object = {}) => {
  const r = await rpc('tools/call', { name, arguments: args })
  return [r.content[0].text as string, !!r.isError]
}
const GONE = 'The missing typeface may have been deleted; only the designer deletes or recovers one, in the dashboard.'

test('a call on a typeface that is not in the lab says which are, how to switch, and that it may have been deleted', () => withLab(async ({ http, rpc }) => {
  for (const [id, family] of [['demo', 'Lab Sans'], ['espina', 'Espina']]) expect((await http('POST', '/api/projects', { id, family })).status).toBe(201)
  expect((await http('DELETE', '/api/projects/demo')).status).toBe(200)
  const said = `[project demo] project "demo" not found\nAvailable projects: espina\nSwitch with use_project, or pass "project". ${GONE}`
  expect(await tool(rpc, 'get_project')).toEqual([said, true])
  expect(await tool(rpc, 'list_lettering')).toEqual([said, true])
}), 30_000)

test('a piece whose letters come from a typeface that is not in the lab: the answer says so, and does not send the agent elsewhere', () => withLab(async ({ root, http, rpc }) => {
  for (const [id, family] of [['demo', 'Lab Sans'], ['espina', 'Espina']]) await http('POST', '/api/projects', { id, family })
  expect((await http('PUT', '/api/projects/espina/lettering/naswa', { composition: newComposition('naswa', 'nano', { source: { kind: 'font', project: 'demo' } }) })).status).toBe(200)
  await Bun.write(join(root, '_encargos', 'font-demo.json'), JSON.stringify({ a: { pieces: ['espina/naswa'], at: '2026-01-01T00:00:00.000Z', status: 'pedido' } }))
  await http('DELETE', '/api/projects/demo')
  expect(await tool(rpc, 'render_lettering', { name: 'naswa', project: 'espina' })).toEqual([`[project espina] project "demo" not found\nThis piece of "espina" takes its letters from "demo", which is not in the lab. ${GONE}\nAvailable projects: espina`, true])
  // commissions belong to no piece of the typeface the call was made on
  expect(await tool(rpc, 'list_commissions', { letters: 'font-demo', project: 'espina' })).toEqual([`[project espina] project "demo" not found\nThe commissioned letters come from "demo", which is not in the lab. ${GONE}`, true])
}), 30_000)

test('a typeface the call itself names is not said to be deleted, on a new piece or on one that is there', () => withLab(async ({ http, rpc }) => {
  await http('POST', '/api/projects', { id: 'espina', family: 'Espina' })
  const source = { text: 'nano', source: { kind: 'font', project: 'espinna' } }, caption = { text: 'nano', source: { kind: 'liquid' }, liquid: { caption: { font: 'espinna' } } }
  const said = [`[project espina] project "espinna" not found\nThe letters would come from "espinna", which is not in the lab.\nAvailable projects: espina`, true]
  const asked = async (patch: object) => tool(rpc, 'compose_lettering', { name: 'nueva', patch, rationale: 'r', project: 'espina' })
  expect(await asked(source)).toEqual(said)
  expect(await asked(caption)).toEqual(said)
  expect((await http('PUT', '/api/projects/espina/lettering/nueva', { composition: newComposition('nueva', 'nano') })).status).toBe(200)
  expect(await asked(source)).toEqual(said)
  expect(await asked(caption)).toEqual(said)
  expect(await tool(rpc, 'render_lettering', { name: 'nueva', patch: source, project: 'espina' })).toEqual(said)
}), 30_000)

test('a call that names no typeface, on a piece whose own is missing, says it is the piece that takes its letters from it', () => withLab(async ({ http, rpc }) => {
  for (const [id, family] of [['demo', 'Lab Sans'], ['espina', 'Espina']]) await http('POST', '/api/projects', { id, family })
  expect((await http('PUT', '/api/projects/espina/lettering/naswa', { composition: newComposition('naswa', 'nano', { source: { kind: 'font', project: 'demo' } }) })).status).toBe(200)
  await http('DELETE', '/api/projects/demo')
  expect(await tool(rpc, 'compose_lettering', { name: 'naswa', patch: { text: 'otra' }, rationale: 'r', project: 'espina' })).toEqual([`[project espina] project "demo" not found\nThis piece of "espina" takes its letters from "demo", which is not in the lab. ${GONE}\nAvailable projects: espina`, true])
}), 30_000)

test('an error that only quotes the sentence of a missing typeface gets nothing added to it', () => withLab(async ({ http, rpc }) => {
  await http('POST', '/api/projects', { id: 'espina', family: 'Espina' })
  const [said, failed] = await tool(rpc, 'render_lettering', { proposalId: 'project "demo" not found', project: 'espina' })
  expect([said, failed]).toEqual([expect.stringMatching(/^\[project espina\] .*project "demo" not found.+$/), true])
  expect((said as string).split('\n')).toHaveLength(1)
}), 30_000)

test('a typeface that cannot be opened is listed with what is wrong, and calling a tool on it says the same', () => withLab(async ({ root, http, rpc }) => {
  await http('POST', '/api/projects', { id: 'espina', family: 'Espina' })
  await Bun.write(join(root, 'espina', 'project.json'), '{"id": "esp')
  const why = 'El archivo de la tipografía «Espina» está dañado y no se puede abrir. No se ha cambiado nada. Su historial conserva la revisión 0, la última que se puede leer.'
  expect((await tool(rpc, 'list_projects', {}))[0]).toContain(`espina · Espina · cannot be opened (damaged): ${why}`)
  expect(await tool(rpc, 'get_project', { project: 'espina' })).toEqual([`[project espina] ${why}`, true])
}), 30_000)

test('create_project says that a deleted typeface in the trash keeps its name taken', () => withLab(async ({ rpc }) => {
  const { tools } = await rpc('tools/list', {})
  expect(tools.find((t: { name: string }) => t.name === 'create_project').description).toContain('a taken name, or one held by a deleted typeface in the trash, gets a new id')
}), 30_000)
