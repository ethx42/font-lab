import { afterAll, beforeAll, expect, test } from 'bun:test'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createAgents } from './agent'
import { providerFrom, readDotenv, type Provider } from './config'
import { createLab } from './lab'

// A local stand-in for POST /chat/completions (DeepSeek-style, non-streaming): never reaches a real API.
type Call = { name: string; args: object | string }
type Turn = { calls?: Call[]; text?: string; reasoning?: string; status?: number }
const propose = (rationale: string): Call => ({ name: 'propose_params', args: { master: 'regular', params: { weight: 96 }, rationale } })
const script: Turn[] = [
  { status: 503 }, // transient: retried once
  { calls: [propose('before looking')], reasoning: 'I should propose right away.' },
  { calls: [{ name: 'render_specimen', args: { text: 'noon', size: 48 } }, propose('same turn as the render'), { name: 'render_specimen', args: '{not json' }] },
  { calls: [propose('stems read light in the render'), { name: 'set_meta', args: { meta: { designer: 'x' }, rationale: 'not my stage' } }] },
  { text: 'Done: proposed a heavier regular.' },
]
type Msg = { role: string; content: unknown; tool_call_id?: string; tool_calls?: { id: string }[]; reasoning_content?: string }
const requests: { headers: Headers; body: { model: string; messages: Msg[]; tools: { type: string; function: { name: string; parameters: Record<string, unknown> } }[] } }[] = []
let served = 0

let mock: ReturnType<typeof Bun.serve>
let root: string
let lab: ReturnType<typeof createLab>
let provider: Provider

beforeAll(async () => {
  mock = Bun.serve({
    port: 0,
    fetch: async (req) => {
      const turn = script[served++]
      if (turn.status) return new Response('{"error":{"message":"busy"}}', { status: turn.status })
      requests.push({ headers: req.headers, body: await req.json() })
      const tool_calls = turn.calls?.map((c, i) => ({ id: `call_${served}_${i}`, type: 'function', function: { name: c.name, arguments: typeof c.args === 'string' ? c.args : JSON.stringify(c.args) } }))
      const message = { role: 'assistant', content: turn.text ?? '', reasoning_content: turn.reasoning ?? 'thinking', tool_calls }
      return Response.json({ id: `cmpl_${served}`, object: 'chat.completion', choices: [{ index: 0, message, finish_reason: tool_calls ? 'tool_calls' : 'stop' }] })
    },
  })
  provider = { ...providerFrom({ DEEPSEEK_API_KEY: 'sk-test' }), baseUrl: `http://localhost:${mock.port}` }
  root = await mkdtemp(join(tmpdir(), 'fontlab-agent-chat-'))
  lab = createLab({ root })
  await lab.store.create('Lab Sans', 'demo')
})

afterAll(async () => {
  mock.stop(true)
  lab.stop()
  await rm(root, { recursive: true, force: true })
})

test('chat-completions loop: function tools, reasoning echo, images in a user message, gate and errors answered', async () => {
  const agents = createAgents(lab, { provider: async () => provider })
  expect(await agents.status()).toMatchObject({ available: true, provider: 'deepseek', model: 'deepseek-flash' })
  const run = await agents.start({ projectId: 'demo', goal: 'Make the regular a bit heavier', role: 'explorer' })
  for (let i = 0; i < 200 && agents.get(run.id).status === 'running'; i++) await Bun.sleep(50)
  const done = agents.get(run.id)
  expect(done.error).toBeUndefined()
  expect(done.status).toBe('done')
  expect(done.summary).toContain('heavier regular')
  expect(served).toBe(5)
  expect(requests).toHaveLength(4)

  const first = requests[0]
  expect(first.headers.get('authorization')).toBe('Bearer sk-test')
  expect(first.body.model).toBe('deepseek-flash')
  expect(first.body.messages.map((m) => m.role)).toEqual(['system', 'user'])
  const render = first.body.tools.find((t) => t.function.name === 'render_specimen')!
  expect(render.type).toBe('function')
  expect(render.function.parameters.type).toBe('object')
  expect(render.function.parameters.$schema).toBeUndefined()
  expect(first.body.tools.map((t) => t.function.name)).not.toContain('set_meta')

  // turn 1 → request 2: assistant echoed with its reasoning_content, then one tool message per call
  const second = requests[1].body.messages
  expect(second.at(-2)).toMatchObject({ role: 'assistant', reasoning_content: 'I should propose right away.' })
  expect(second.at(-1)).toMatchObject({ role: 'tool', tool_call_id: 'call_2_0' })
  expect(String(second.at(-1)!.content)).toContain('Look first')

  // turn 2 → request 3: three tool messages (render ok, propose refused, bad JSON), then the image as a user message
  const third = requests[2].body.messages
  const assistant = third.map((m) => m.role).lastIndexOf('assistant')
  const after = third.slice(assistant + 1)
  expect(after.map((m) => m.role)).toEqual(['tool', 'tool', 'tool', 'user'])
  expect(after.slice(0, 3).map((m) => m.tool_call_id)).toEqual(third[assistant].tool_calls!.map((c) => c.id))
  expect(String(after[1].content)).toContain('Look first')
  expect(String(after[2].content)).toContain('Invalid JSON')
  const parts = after[3].content as { type: string; image_url?: { url: string } }[]
  expect(parts.map((p) => p.type)).toEqual(['text', 'image_url'])
  expect(parts[1].image_url!.url).toStartWith('data:image/png;base64,')

  // turn 3 → request 4: the proposal passes the gate, a tool outside the role is refused
  const fourth = requests[3].body.messages.slice(-2)
  expect(String(fourth[0].content)).toContain('Proposal')
  expect(String(fourth[1].content)).toContain('not available to the explorer role')

  const proposals = await lab.store.proposals('demo')
  expect(proposals).toHaveLength(1)
  expect(proposals[0]).toMatchObject({ author: 'agent:explorer', status: 'open' })
  expect((await lab.store.get('demo')).rev).toBe(0)
})

test('chat-completions API errors end the run with the provider message', async () => {
  const failing = Bun.serve({ port: 0, fetch: () => new Response('{"error":{"message":"Authentication Fails"}}', { status: 401 }) })
  const agents = createAgents(lab, { provider: async () => ({ ...provider, baseUrl: `http://localhost:${failing.port}` }) })
  const run = await agents.start({ projectId: 'demo', goal: 'x' })
  for (let i = 0; i < 100 && agents.get(run.id).status === 'running'; i++) await Bun.sleep(20)
  failing.stop(true)
  expect(agents.get(run.id)).toMatchObject({ status: 'error', error: 'deepseek API 401: Authentication Fails' })
})

test('missing key is a 503 that names the variable', async () => {
  const agents = createAgents(lab, { provider: async () => providerFrom({}, { FONTLAB_PROVIDER: 'deepseek' }) })
  await expect(agents.start({ projectId: 'demo', goal: 'x' })).rejects.toMatchObject({ status: 503, message: expect.stringContaining('DEEPSEEK_API_KEY') })
  expect(await agents.status()).toMatchObject({ available: false, provider: 'deepseek' })
})

test('provider resolution: keys only from .env, Anthropic first, explicit provider, presets and local servers', () => {
  expect(providerFrom({}, { ANTHROPIC_API_KEY: 'from-shell', DEEPSEEK_API_KEY: 'from-shell' })).toMatchObject({ name: 'none', error: expect.stringContaining('DEEPSEEK_API_KEY') })
  expect(providerFrom({ ANTHROPIC_API_KEY: 'a', DEEPSEEK_API_KEY: 'd' })).toMatchObject({ name: 'anthropic', api: 'anthropic', model: 'claude-opus-5-5', apiKey: 'a', error: undefined })
  expect(providerFrom({ ANTHROPIC_API_KEY: 'a', DEEPSEEK_API_KEY: 'd', FONTLAB_PROVIDER: 'deepseek' })).toMatchObject({ name: 'deepseek', api: 'openai', baseUrl: 'https://api.deepseek.com', apiKey: 'd' })
  expect(providerFrom({ OPENROUTER_API_KEY: 'o', FONTLAB_MODEL: 'deepseek/x' })).toMatchObject({ name: 'openrouter', baseUrl: 'https://openrouter.ai/api/v1', model: 'deepseek/x' })
  expect(providerFrom({}, { FONTLAB_PROVIDER: 'ollama', FONTLAB_MODEL: 'qwen' })).toMatchObject({ name: 'ollama', baseUrl: 'http://localhost:11434/v1', apiKey: undefined, error: undefined })
  expect(providerFrom({}, { FONTLAB_PROVIDER: 'ollama' }).error).toContain('FONTLAB_MODEL')
  expect(providerFrom({ FONTLAB_BASE_URL: 'http://localhost:1234/v1/', FONTLAB_MODEL: 'm' })).toMatchObject({ name: 'openai-compatible', baseUrl: 'http://localhost:1234/v1', error: undefined })
  expect(providerFrom({ FONTLAB_PROVIDER: 'nope' })).toMatchObject({ name: 'invalid', error: expect.stringContaining('Unknown FONTLAB_PROVIDER') })
  expect(providerFrom({ OPENAI_API_KEY: 'k', FONTLAB_VISION: '0' })).toMatchObject({ name: 'openai', vision: false })
})

test('.env parsing: comments, quotes, export, empty values', async () => {
  const file = join(root, 'test.env')
  await Bun.write(file, '# comment\nDEEPSEEK_API_KEY=sk-1   # inline note\nexport FONTLAB_MODEL="a # b"\nOPENAI_API_KEY=\nGROQ_API_KEY=        # needs FONTLAB_MODEL\nPORT=4400\n')
  expect(await readDotenv(file)).toEqual({ DEEPSEEK_API_KEY: 'sk-1', FONTLAB_MODEL: 'a # b', PORT: '4400' })
})
