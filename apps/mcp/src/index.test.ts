import { afterAll, beforeAll, expect, test } from 'bun:test'
import { existsSync } from 'node:fs'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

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
