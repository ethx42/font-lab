import { afterAll, beforeAll, expect, test } from 'bun:test'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createAgents } from './agent'
import { disk } from './disk'
import { createLab } from './lab'

// A local stand-in for POST /v1/messages (streaming): never reaches the real API.
type Block = { type: 'tool_use'; name: string; input: object } | { type: 'text'; text: string }
const propose = (rationale: string): Block => ({ type: 'tool_use', name: 'propose_params', input: { master: 'regular', params: { weight: 96 }, rationale } })
// one entry per assistant turn; a turn may hold several blocks
const script: Block[][] = [
  [propose('before looking')],
  [{ type: 'tool_use', name: 'render_specimen', input: { text: 'noon', size: 48 } }, propose('same turn as the render')],
  [propose('stems read light in the render')],
  [{ type: 'text', text: 'Done: proposed a heavier regular.' }],
]
const requests: { headers: Headers; body: { messages: { role: string; content: unknown }[]; fallbacks?: string; tools: { name: string }[] } }[] = []

const sse = (blocks: Block[], turn: number) => {
  const ev = (type: string, data: object) => `event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`
  const content = blocks.flatMap((block, index) => [
    ev('content_block_start', { index, content_block: block.type === 'text' ? { type: 'text', text: '' } : { type: 'tool_use', id: `toolu_${turn}_${index}`, name: block.name, input: {} } }),
    ev('content_block_delta', { index, delta: block.type === 'text' ? { type: 'text_delta', text: block.text } : { type: 'input_json_delta', partial_json: JSON.stringify(block.input) } }),
    ev('content_block_stop', { index }),
  ])
  return [
    ev('message_start', { message: { id: `msg_${turn}`, type: 'message', role: 'assistant', model: 'claude-opus-5-5', content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } } }),
    ...content,
    ev('message_delta', { delta: { stop_reason: blocks.some((b) => b.type === 'tool_use') ? 'tool_use' : 'end_turn', stop_sequence: null }, usage: { output_tokens: 5 } }),
    ev('message_stop', {}),
  ].join('')
}

let mock: ReturnType<typeof Bun.serve>
let root: string
let lab: ReturnType<typeof createLab>

beforeAll(async () => {
  mock = Bun.serve({
    port: 0,
    fetch: async (req) => {
      requests.push({ headers: req.headers, body: await req.json() })
      return new Response(sse(script[requests.length - 1], requests.length), { headers: { 'content-type': 'text/event-stream' } })
    },
  })
  process.env.ANTHROPIC_BASE_URL = `http://localhost:${mock.port}`
  root = await mkdtemp(join(tmpdir(), 'fontlab-agent-'))
  lab = createLab({ root })
  await lab.store.create('Lab Sans', 'demo')
})

afterAll(async () => {
  mock.stop(true)
  await lab.stop()
  await rm(root, { recursive: true, force: true })
})

test('agent loop: look-first gate, image tool results, proposal authored by the role', async () => {
  const agents = createAgents(lab, { key: async () => 'test-key' })
  const run = await agents.start({ projectId: 'demo', goal: 'Make the regular a bit heavier', role: 'explorer' })
  for (let i = 0; i < 100 && agents.get(run.id).status === 'running'; i++) await Bun.sleep(50)
  const done = agents.get(run.id)
  expect(done.status).toBe('done')
  expect(done.summary).toContain('heavier regular')
  expect(requests).toHaveLength(4)
  expect(requests[0].body.fallbacks).toBe('default')
  expect(requests[0].headers.get('anthropic-beta')).toContain('server-side-fallback-2026-07-01')
  expect(requests[0].body.tools.map((t) => t.name)).toContain('generate_variations')

  const results = (i: number) => requests[i].body.messages.at(-1)!.content as { type: string; is_error?: boolean; content: unknown }[]
  expect(results(1)[0].is_error).toBe(true) // propose before looking is refused
  expect((results(2)[0].content as { type: string }[]).map((c) => c.type)).toEqual(['text', 'image'])
  expect(results(2)[1].is_error).toBe(true) // render + propose in one turn: the image was not seen yet
  expect(results(3)[0].is_error).toBeUndefined()

  const proposals = await lab.store.proposals('demo')
  expect(proposals).toHaveLength(1)
  expect(proposals[0]).toMatchObject({ author: 'agent:explorer', status: 'open' })
  expect((await lab.store.get('demo')).rev).toBe(0) // propose mode: nothing applied
})

test('a proposal that the disk does not take is told to the agent as it is to the designer', async () => {
  const from = script.length, { open } = disk
  script.push([{ type: 'tool_use', name: 'render_specimen', input: { text: 'noon', size: 48 } }], [propose('stems read light')], [{ type: 'text', text: 'The disk is full.' }])
  const agents = createAgents(lab, { key: async () => 'test-key' }), before = await lab.store.proposals('demo')
  disk.open = (async (path: string, flags: string, mode?: number) => { if (flags === 'wx') throw Object.assign(new Error('ENOSPC: /a/path'), { code: 'ENOSPC' }); return open(path, flags, mode) }) as typeof open
  try {
    const run = await agents.start({ projectId: 'demo', goal: 'x', role: 'explorer' })
    for (let i = 0; i < 100 && agents.get(run.id).status === 'running'; i++) await Bun.sleep(50)
  } finally {
    disk.open = open
  }
  expect(requests[from + 2].body.messages.at(-1)!.content).toMatchObject([{ is_error: true, content: 'No se guardó: el disco está lleno. Libera espacio y vuelve a intentarlo.' }])
  expect(await lab.store.proposals('demo')).toEqual(before)
})

test('agent run without a key is a clear 503', async () => {
  const agents = createAgents(lab, { key: async () => undefined })
  await expect(agents.start({ projectId: 'demo', goal: 'x' })).rejects.toMatchObject({ status: 503 })
})

test('without the opt-in of the server (FONTLAB_ALLOW_AUTO) a run asked for in auto mode proposes, the model is told so, and the status says it before; with it, the change is applied', async () => {
  for (const [allowAuto, mode] of [[false, 'propose'], [true, 'auto']] as const) {
    const told: string[] = [], call = { id: 'c', type: 'function', function: { name: 'set_brief', arguments: JSON.stringify({ brief: { purpose: `con ${mode}` }, title: 'Un propósito', rationale: 'Porque sí' }) } }
    const model = Bun.serve({ port: 0, hostname: '127.0.0.1', fetch: async (r) => { told.push(((await r.json()) as { messages: { content: string }[] }).messages[1]!.content); return Response.json({ choices: [told.length === 1 ? { message: { role: 'assistant', content: '', tool_calls: [call] }, finish_reason: 'tool_calls' } : { message: { role: 'assistant', content: 'Listo.' }, finish_reason: 'stop' }] }) } })
    try {
      const agents = createAgents({ ...lab, allowAuto }, { provider: async () => ({ name: 'openai-compatible', api: 'chat', model: 'x', apiKey: 'test-key', baseUrl: `http://127.0.0.1:${model.port}`, vision: false }) as never })
      const { rev } = await lab.store.get('demo'), open = (await lab.store.proposals('demo')).filter((x) => x.status === 'open').length
      expect((await agents.status()).auto).toBe(allowAuto)
      const run = await agents.start({ projectId: 'demo', goal: 'x', mode: 'auto', role: 'art-director' })
      while (agents.get(run.id).status === 'running') await Bun.sleep(5)
      const now = await lab.store.get('demo')
      expect([run.mode, agents.get(run.id).status, now.rev - rev, now.brief?.purpose === `con ${mode}`, (await lab.store.proposals('demo')).filter((x) => x.status === 'open').length - open]).toEqual([mode, 'done', allowAuto ? 1 : 0, allowAuto, allowAuto ? 0 : 1])
      expect(told[0]).toContain(`Mode: ${mode} (`)
    } finally { await model.stop(true) }
  }
})
