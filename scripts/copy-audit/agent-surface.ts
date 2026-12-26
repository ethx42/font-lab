// Records every text an agent gets from Font Lab over the wire: MCP (stdio) and HTTP errors, on throwaway labs.
import { mkdirSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { startLab } from './lib/lab'
import { commandRoot } from './lib/tree'

// it runs the lab of its own checkout and records it there
commandRoot({ own: true })
const REPO = join(import.meta.dir, '../..')
const OUT = join(REPO, 'docs/copy-audit/browser-walk')
const PORT = 4467, RO_PORT = 4468

type Channel = 'mcp:instructions' | 'mcp:tool-description' | 'mcp:param-description' | 'mcp:result' | 'mcp:error' | 'http:error'
type Entry = { text: string; channel: Channel; where: string; state: string }
type Json = Record<string, any>

const records = new Map<string, Entry>()
const temps = new Set<string>()
const problems: string[] = []
const calls: { via: 'mcp' | 'http'; tool: string; state: string; refused: boolean }[] = []

const normalize = (text: string) =>
  [...temps, tmpdir(), '/private/var', '/var/folders']
    .reduce((t, dir) => t.replaceAll(dir, '<tmp>'), text.replaceAll(REPO, '<repo>').replaceAll(homedir(), '<home>'))
    .replace(new RegExp(`http://(127\\.0\\.0\\.1|localhost):(${PORT}|${RO_PORT})`, 'g'), '<api>')
    .replace(/<tmp>[^\s"')]*/g, '<tmp>')
    .replace(/(~L?)[0-9a-f]{8}\b/g, '$1<id>')
    .replace(/\d{4}-\d\d-\d\dT[\d:.]+Z/g, '<time>')
    .replace(/\bseed \d{5,}/g, 'seed <seed>')
    .replace(/\d+(\.\d+)? KB/g, '<n> KB')

const add = (channel: Channel, where: string, state: string, raw: string) => {
  const text = normalize(raw).trim()
  if (text) records.set([channel, where, state, text].join('\0'), { text, channel, where, state })
}

// ---- reading what comes back ---------------------------------------------------------------

const PROSE_KEYS = new Set(['label', 'description', 'hint', 'caution', 'title', 'detail', 'note', 'does', 'use', 'why', 'rationale', 'message', 'error'])
const isPath = (s: string) => /^M\s*-?[\d.]/.test(s)

/** String leaves of a JSON payload that read as text for a person. */
const proseIn = (value: unknown, path = '$', key = ''): { path: string; text: string }[] => {
  if (typeof value === 'string') return !isPath(value) && (PROSE_KEYS.has(key) || /\p{L}{2,}\s+\p{L}/u.test(value)) ? [{ path, text: value }] : []
  if (!value || typeof value !== 'object') return []
  return Object.entries(value).flatMap(([k, v]) => proseIn(v, Array.isArray(value) ? `${path}[${k}]` : `${path}.${k}`, Array.isArray(value) ? key : k))
}

const parsed = (text: string): unknown => {
  try {
    return /^[[{]/.test(text) ? JSON.parse(text) : undefined
  } catch {
    return undefined
  }
}

/** Data riding along a sentence: path strings, skeletons, point lists, parameter dumps. */
const stripData = (tool: string, line: string) =>
  tool === 'get_outline'
    ? line.replace(/^([\w-]+: )\{"d":.*\}$/, '$1[path]').replace(/^(Skeleton[^:]*: )\[.*$/, '$1[strokes]').replace(/^(Points on [^(]+\([^)]*\): ).*$/, '$1[points]')
    : tool === 'generate_variations' ? line.replace(/^(v\d+ )\{.*\}$/, '$1[params]')
    : tool === 'list_history' ? line.replace(/^rev \d+ · .*? · \S+ · /, '')
    : tool === 'list_proposals' ? line.replace(/^\S+~\S+ \[\w+\] \S+: /, '')
    // Font Bakery prints a Python set, in a different order each run
    : tool === 'run_qa' ? line.replace(/^\w+(, \w+)+$/, (set) => set.split(', ').sort().join(', '))
    : line

const linesOf = (tool: string, text: string) => {
  // a zod issue and the field it is about stay one record
  const [body, css] = text.replace(/\n\s*→ at /g, ' → at ').split('\nfonts.css:\n')
  return [...body.split('\n').map((l) => stripData(tool, l)), ...(css ? ['fonts.css:', '[css]'] : [])]
}

const addText = (channel: Channel, tool: string, state: string, text: string) => {
  const json = parsed(text)
  if (json !== undefined) return proseIn(json).forEach(({ path, text }) => add(channel, `${tool}.${path}`, state, text))
  linesOf(tool, text).forEach((line) => add(channel, tool, state, line))
}

// ---- MCP over stdio -------------------------------------------------------------------------

const startMcp = (api: string, env: Record<string, string> = {}) => {
  const proc = Bun.spawn([process.execPath, '--no-env-file', 'apps/mcp/src/index.ts'], {
    cwd: REPO,
    env: { PATH: process.env.PATH, HOME: process.env.HOME, FONTLAB_URL: api, FONTLAB_PROJECT: 'demo', FONTLAB_MODE: 'propose', FONTLAB_AUTHOR: 'agent:audit', ...env },
    stdin: 'pipe', stdout: 'pipe', stderr: 'pipe',
  })
  const waiting = new Map<number, (message: Json) => void>()
  void (async () => {
    const decoder = new TextDecoder()
    let buffer = ''
    for await (const chunk of proc.stdout) {
      const lines = (buffer + decoder.decode(chunk, { stream: true })).split('\n')
      buffer = lines.pop()!
      for (const line of lines.filter(Boolean)) {
        const message = JSON.parse(line) as Json
        waiting.get(message.id)?.(message)
      }
    }
  })()
  void new Response(proc.stderr).text()
  const send = (message: Json) => {
    proc.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', ...message })}\n`)
    proc.stdin.flush()
  }
  let next = 0
  const request = (method: string, params: Json = {}, timeout = 120_000) => {
    const id = ++next
    const { promise, resolve, reject } = Promise.withResolvers<Json>()
    const timer = setTimeout(() => reject(new Error(`MCP ${method} ${params.name ?? ''} did not answer in ${timeout} ms`)), timeout)
    waiting.set(id, (message) => (clearTimeout(timer), resolve(message)))
    send({ id, method, params })
    return promise
  }
  const init = async () => {
    const reply = await request('initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'copy-audit', version: '0' } })
    send({ method: 'notifications/initialized' })
    return reply.result as Json
  }
  const stop = async () => {
    proc.kill()
    await proc.exited
  }
  return { request, init, stop }
}
type Mcp = ReturnType<typeof startMcp>

/** One tools/call, recorded. `expect` catches a call that did not go the way it was written to. */
const call = async (mcp: Mcp, state: string, name: string, args: Json = {}, expect: 'ok' | 'refused' = 'ok', timeout?: number) => {
  console.log(`${name}:${state}`)
  const reply = await mcp.request('tools/call', { name, arguments: args }, timeout)
  const content: Json[] = reply.result?.content ?? []
  const refused = !!reply.error || !!reply.result?.isError
  const text = reply.error?.message ?? content.filter((c) => c.type === 'text').map((c) => c.text).join('\n')
  const id = `${name}:${state}`
  calls.push({ via: 'mcp', tool: name, state: id, refused })
  addText(refused ? 'mcp:error' : 'mcp:result', name, id, text)
  if (content.some((c) => c.type === 'image')) add('mcp:result', name, id, '[image]')
  if (reply.result?.structuredContent) proseIn(reply.result.structuredContent).forEach(({ path, text }) => add('mcp:result', `${name}.structured.${path}`, id, text))
  if (refused !== (expect === 'refused')) problems.push(`${id} expected ${expect}, got: ${text.slice(0, 600)}`)
  return text as string
}

// ---- the tool list --------------------------------------------------------------------------

const walkSchema = (tool: string, node: unknown, path: string) => {
  if (!node || typeof node !== 'object') return
  for (const [key, value] of Object.entries(node)) {
    const at = `${tool}.${path}`
    if (key === 'description' && typeof value === 'string') add('mcp:param-description', at, 'tools/list', value)
    else if (key === 'enum' && Array.isArray(value)) value.forEach((v) => add('mcp:param-description', `${at}.enum`, 'tools/list', String(v)))
    else if ((key === 'const' || key === 'title' || key === 'default') && typeof value === 'string') add('mcp:param-description', `${at}.${key}`, 'tools/list', value)
    else if (key === 'default' && value && typeof value === 'object') proseIn(value).forEach(({ text }) => add('mcp:param-description', `${at}.default`, 'tools/list', text))
    else walkSchema(tool, value, `${path}.${key}`)
  }
}

// ---- HTTP -----------------------------------------------------------------------------------

const http = async (api: string, state: string, method: string, path: string, body?: unknown, headers: Record<string, string> = {}) => {
  console.log(`http ${method} ${path} ${state}`)
  const res = await fetch(`${api}${path}`, { method, headers: { ...(body !== undefined && { 'Content-Type': 'application/json' }), ...headers }, body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body) })
  const reply = (await res.json().catch(() => null)) as Json | null
  if (res.ok) problems.push(`http ${method} ${path} (${state}) was not refused: ${res.status}`)
  else addText('http:error', `${method} ${path.split('?')[0]}`, state, reply?.error ?? `HTTP ${res.status}`)
}

const post = async (api: string, path: string, body: unknown, method = 'POST') => {
  const res = await fetch(`${api}${path}`, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  const reply = (await res.json()) as Json
  if (!res.ok) throw new Error(`${method} ${path}: ${reply.error}`)
  return reply
}

// ---- the walk -------------------------------------------------------------------------------

const NOPE = 'no-such-project'
const why = 'Audit: checked against the render.'

const walk = async (api: string, mcp: Mcp, auto: Mcp) => {
  const init = await mcp.init()
  add('mcp:instructions', 'initialize.serverInfo.name', 'initialize', init.serverInfo.name)
  init.instructions.split('\n').forEach((line: string) => add('mcp:instructions', 'initialize.instructions', 'initialize', line))
  const autoInit = await auto.init()
  autoInit.instructions.split('\n').filter((l: string) => !init.instructions.includes(l)).forEach((line: string) => add('mcp:instructions', 'initialize.instructions', 'initialize:auto', line))

  const tools: Json[] = (await mcp.request('tools/list')).result.tools
  for (const tool of tools) {
    add('mcp:tool-description', tool.name, 'tools/list', tool.description)
    if (tool.title) add('mcp:tool-description', `${tool.name}.title`, 'tools/list', tool.title)
    walkSchema(tool.name, tool.inputSchema, 'inputSchema')
  }
  // the auto-mode server words the mutating tools differently
  for (const tool of (await auto.request('tools/list')).result.tools as Json[])
    if (tool.description !== tools.find((t) => t.name === tool.name)?.description) add('mcp:tool-description', tool.name, 'tools/list:auto', tool.description)
  const offered = Object.keys(init.capabilities)
  for (const [capability, method, key] of [['prompts', 'prompts/list', 'prompts'], ['resources', 'resources/list', 'resources']] as const)
    if (offered.includes(capability)) for (const item of (await mcp.request(method)).result[key]) add('mcp:tool-description', `${method}.${item.name}`, method, item.description ?? item.name)

  const demo = (state: string, name: string, args: Json = {}, expect: 'ok' | 'refused' = 'ok', timeout?: number) => call(mcp, state, name, { project: 'demo', ...args }, expect, timeout)
  const refuse = (state: string, name: string, args: Json = {}) => demo(state, name, args, 'refused')
  const proposalIn = (text: string) => text.match(/[\w-]+~L?[0-9a-f]{8}/)?.[0] ?? ''

  // session tools
  await call(mcp, 'demo', 'list_projects')
  await call(mcp, 'demo', 'use_project', { project: 'demo' })
  await call(mcp, 'unknown-project', 'use_project', { project: NOPE }, 'refused')
  await call(mcp, 'missing-field', 'use_project', {}, 'refused')
  await call(mcp, 'all', 'list_starts', { draw: ['neutra'], text: 'Lab' })
  await call(mcp, 'unknown-start', 'list_starts', { draw: ['nope'] }, 'refused')
  await call(mcp, 'too-many', 'list_starts', { draw: ['a', 'b', 'c', 'd', 'e'] }, 'refused')
  await call(mcp, 'unknown-start', 'create_project', { family: 'Audit Sans', start: 'nope' }, 'refused')
  await call(mcp, 'bad-family', 'create_project', { family: '<b>', start: 'neutra' }, 'refused')
  await call(mcp, 'missing-field', 'create_project', {}, 'refused')

  // every project tool on a project that is not there
  const minimal: Json = {
    set_brief: { brief: {}, rationale: why }, propose_params: { master: 'regular', params: {}, rationale: why }, set_skin: { id: null, rationale: why }, get_outline: { glyph: 'n' },
    draw_glyph: { glyph: 'n', rationale: why }, add_glyph: { name: 'a.ss01', rationale: why }, complete_alphabet: { rationale: why }, set_glyph_edit: { glyph: 'n', edit: null, rationale: why },
    set_kerning: { rationale: why }, set_meta: { meta: {}, rationale: why }, set_features: { extra: '', rationale: why }, restore: { rev: 0, rationale: why },
    compose_lettering: { name: 'nasqa', patch: {} }, render_lettering: { name: 'nasqa' }, reroll_letter: { name: 'nasqa', index: 0 }, export_lettering: { name: 'nasqa' },
  }
  const sessionTools = new Set(['list_projects', 'use_project', 'list_starts', 'create_project'])
  // list_commissions answers for any project: see "Accepted although it looks wrong"
  for (const { name } of tools.filter((t) => !sessionTools.has(t.name))) await call(mcp, 'unknown-project', name, { ...minimal[name], project: NOPE }, name === 'list_commissions' ? 'ok' : 'refused')
  for (const [name, spec] of tools.filter((t) => t.inputSchema.required?.length).map((t) => [t.name, t] as const))
    if (!sessionTools.has(name)) await refuse('missing-field', name, spec.inputSchema.required.includes('rationale') ? {} : { wrong: true })

  // reading
  await demo('demo', 'get_project')
  await demo('demo', 'list_skins')
  await demo('demo', 'list_history')
  await refuse('out-of-range', 'list_history', { limit: 0 })
  await demo('demo-none', 'list_proposals')
  await demo('demo', 'render_specimen', { text: 'nnonoo HHOHOO' })
  await demo('missing-chars', 'render_specimen', { text: 'nn ☃ /nope nn' })
  await demo('params', 'render_specimen', { text: 'nn', params: { weight: 100 } })
  await refuse('out-of-range', 'render_specimen', { size: 9999 })
  await refuse('unknown-proposal', 'render_specimen', { proposalId: 'demo~00000000' })
  await refuse('bad-location', 'render_specimen', { locations: [{ nope: 1 }, 'x'] })
  await demo('unknown-master', 'render_specimen', { text: 'nn', master: 'nope', params: { weight: 100 } }, 'refused')
  await demo('demo', 'run_checks')
  await refuse('unknown-proposal', 'run_checks', { proposalId: 'demo~00000000' })
  await demo('demo', 'generate_variations', { n: 3, seed: 7 })
  await refuse('unknown-master', 'generate_variations', { master: 'nope' })
  await refuse('out-of-range', 'generate_variations', { n: 99 })
  for (const glyph of ['n', 'a', 'o']) await demo(`demo-${glyph}`, 'get_outline', { glyph })
  await demo('one-master', 'get_outline', { glyph: 'H', master: 'bold' })
  await demo('accented', 'get_outline', { glyph: 'aacute' })
  await refuse('unknown-glyph', 'get_outline', { glyph: 'nope' })
  await refuse('unknown-master', 'get_outline', { glyph: 'n', master: 'nope' })

  // proposing
  await demo('demo', 'set_brief', { brief: { purpose: 'Interface text' }, rationale: why })
  const weight = proposalIn(await demo('demo', 'propose_params', { master: 'regular', params: { weight: 120 }, rationale: why }))
  const narrow = proposalIn(await demo('judge', 'propose_params', { master: 'regular', params: { width: 0.75, aperture: 0.05, xHeight: 620 }, rationale: why }))
  await demo('ignored-param', 'propose_params', { master: 'regular', params: { cutWidth: 20, serifLength: 0.9 }, rationale: why })
  await refuse('unknown-master', 'propose_params', { master: 'nope', params: { weight: 90 }, rationale: why })
  await refuse('out-of-range', 'propose_params', { master: 'regular', params: { weight: 9999 }, rationale: why })
  await demo('proposal', 'render_specimen', { text: 'nn', proposalId: weight })
  await demo('proposal', 'run_checks', { proposalId: weight })
  await demo('proposal-judge', 'run_checks', { proposalId: narrow })

  const skins = (JSON.parse(await demo('for-ids', 'list_skins')) as Json).skins as Json[]
  for (const skin of skins) {
    const knob = Object.keys(skin.knobs)[0]
    const id = proposalIn(await demo(`skin-${skin.id}`, 'set_skin', { id: skin.id, ...(knob && { knobs: { [knob]: 1e6 } }), rationale: why }))
    if (skin.static) await demo('skinned-proposal', 'run_checks', { proposalId: id })
  }
  await refuse('nothing-to-take-off', 'set_skin', { id: null, rationale: why })
  await refuse('unknown-skin', 'set_skin', { id: 'nope', rationale: why })
  await refuse('unknown-knob', 'set_skin', { id: skins[0].id, knobs: { nope: 1 }, rationale: why })

  const outline = await demo('for-drawing', 'get_outline', { glyph: 'n' })
  const layer = (id: string): Json | undefined => JSON.parse(outline.match(new RegExp(`^${id}: (\\{.*\\})$`, 'm'))?.[1] ?? 'null') ?? undefined
  const masters = Object.fromEntries(['light', 'regular', 'bold'].flatMap((id) => (layer(id) ? [[id, layer(id)]] : [])))
  await demo('outline', 'draw_glyph', { glyph: 'n', masters, rationale: why })
  await demo('strokes', 'draw_glyph', { glyph: 'l', strokes: [{ d: 'M100 750L100 0' }], rationale: why })
  await demo('limp-handle', 'draw_glyph', { glyph: 'l', strokes: [{ d: 'M100 750C100 750 100 250 100 0' }], rationale: why })
  await demo('crossed', 'draw_glyph', { glyph: 'o', strokes: [{ d: 'M100 0C300 600 300 600 500 0L100 500' }], rationale: why })
  const box = 'M0 0L100 0L100 500L0 500Z', triangle = 'M0 0L100 0L50 500Z', layers = (d: string) => ({ d, adv: 200 })
  await refuse('nothing-sent', 'draw_glyph', { glyph: 'n', rationale: why })
  await refuse('not-a-letter', 'draw_glyph', { glyph: 'space', strokes: [{ d: 'M0 0L1 1' }], rationale: why })
  await refuse('bad-path', 'draw_glyph', { glyph: 'n', masters: { regular: layers('hello') }, rationale: why })
  await refuse('bad-stroke', 'draw_glyph', { glyph: 'n', strokes: [{ d: 'M0 0L1 1M2 2L3 3' }], rationale: why })
  await refuse('unknown-master', 'draw_glyph', { glyph: 'n', masters: { nope: layers(box) }, rationale: why })
  await refuse('structure-differs', 'draw_glyph', { glyph: 'n', masters: { light: layers(box), regular: layers(triangle), bold: layers(box) }, rationale: why })
  await refuse('missing-masters', 'draw_glyph', { glyph: 'n', masters: { regular: layers(triangle) }, rationale: why })
  await demo('alternate', 'add_glyph', { name: 'a.ss01', rationale: why })
  await demo('ligature', 'add_glyph', { name: 'f_i', rationale: why })
  await refuse('exists', 'add_glyph', { name: 'a', rationale: why })
  await refuse('codepoint-taken', 'add_glyph', { name: 'x.alt', unicode: 97, rationale: why })
  await refuse('nothing-to-start', 'add_glyph', { name: 'zzz.ss01', rationale: why })
  await refuse('bad-name', 'add_glyph', { name: '!!', rationale: why })
  await refuse('nothing-drawn', 'complete_alphabet', { rationale: why })

  await demo('demo', 'set_glyph_edit', { glyph: 'n', edit: { lsb: 4 }, rationale: why })
  await demo('clear', 'set_glyph_edit', { glyph: 'n', edit: null, rationale: why })
  await demo('idle', 'set_glyph_edit', { glyph: 'period', edit: { nudges: [{ stroke: 0, node: 0, dx: 5, dy: 5 }], paramDeltas: { cutWidth: 5 } }, rationale: why })
  await demo('retouch', 'set_glyph_edit', { glyph: 'n', edit: { retouch: { moves: [[0, 0, 5, 0]] } }, rationale: why })
  await refuse('unknown-point', 'set_glyph_edit', { glyph: 'n', edit: { retouch: { moves: [[99, 0, 5, 0]] } }, rationale: why })
  await refuse('unknown-glyph', 'set_glyph_edit', { glyph: 'nope', edit: { lsb: 4 }, rationale: why })
  await refuse('out-of-range', 'set_glyph_edit', { glyph: 'n', edit: { lsb: 1e7 }, rationale: why })

  await demo('demo', 'set_kerning', { manual: { 'A V': -40 }, auto: true, strength: 1, rationale: why })
  await demo('unknown-pair', 'set_kerning', { manual: { 'nope nope': -40 }, rationale: why })
  await refuse('out-of-range', 'set_kerning', { strength: 9, rationale: why })
  await demo('dry-run', 'solve_spacing', { dryRun: true })
  await demo('demo', 'solve_spacing', {})
  await demo('all-pure', 'solve_spacing', { all: true, calibrated: false, dryRun: true })
  await demo('proportional', 'solve_spacing', { figures: 'proportional', dryRun: true })
  await refuse('unknown-group', 'solve_spacing', { groups: ['nope'], dryRun: true })
  await refuse('unknown-master', 'solve_spacing', { masters: ['nope'], dryRun: true })
  await demo('demo', 'set_meta', { meta: { designer: 'Audit' }, rationale: why })
  await refuse('bad-version', 'set_meta', { meta: { version: 'two' }, rationale: why })
  await demo('demo', 'set_features', { extra: '# audit', rationale: why })
  await demo('include', 'set_features', { extra: 'include(x.fea);', rationale: why })
  await demo('demo', 'restore', { rev: 0, rationale: why })
  await refuse('unknown-rev', 'restore', { rev: 99, rationale: why })

  // lettering
  await demo('demo', 'list_lettering')
  await demo('empty', 'list_commissions')
  await refuse('unknown-letters', 'list_commissions', { letters: 'xyz' })
  await demo('saved', 'render_lettering', { name: 'nasqa', width: 400 })
  await refuse('nothing-named', 'render_lettering', {})
  await refuse('unknown-piece', 'render_lettering', { name: 'nope' })
  await refuse('unknown-proposal', 'render_lettering', { proposalId: 'demo~L00000000' })
  await refuse('out-of-range', 'render_lettering', { name: 'nasqa', width: 9999 })
  const piece = proposalIn(await demo('change', 'compose_lettering', { name: 'nasqa', patch: { seed: 12 }, rationale: why }))
  await demo('proposal', 'render_lettering', { proposalId: piece, width: 400 })
  await demo('new', 'compose_lettering', { name: 'audit', patch: { text: 'audit', source: { kind: 'liquid' } } })
  await refuse('new-without-text', 'compose_lettering', { name: 'nothing', patch: {} })
  await refuse('reserved-name', 'compose_lettering', { name: 'render', patch: { text: 'a' } })
  await refuse('bad-composition', 'compose_lettering', { name: 'nasqa', patch: { source: { kind: 'font', project: NOPE } } })
  await refuse('out-of-range', 'compose_lettering', { name: 'nasqa', patch: { style: { grow: 7 } } })
  await refuse('too-long', 'compose_lettering', { name: 'nasqa', patch: { text: 'x'.repeat(60) } })
  await demo('demo', 'reroll_letter', { name: 'nasqa', index: 1 })
  await refuse('past-end', 'reroll_letter', { name: 'nasqa', index: 30 })
  await refuse('unknown-piece', 'reroll_letter', { name: 'nope', index: 0 })
  await demo('demo', 'export_lettering', { name: 'nasqa', formats: ['svg', 'png'], width: 400 })
  await refuse('unknown-piece', 'export_lettering', { name: 'nope' })
  await refuse('bad-format', 'export_lettering', { name: 'nasqa', formats: ['gif'] })

  await demo('demo', 'list_proposals')
  await demo('open', 'list_proposals', { status: 'open' })
  await refuse('bad-status', 'list_proposals', { status: 'nope' })

  // release and QA, once each
  await demo('demo', 'build_release', {}, 'ok', 600_000)
  await demo('demo', 'run_qa', {}, 'ok', 900_000)

  // auto mode
  const autoDemo = (state: string, name: string, args: Json) => call(auto, state, name, { project: 'demo', ...args })
  await autoDemo('auto', 'set_meta', { meta: { designer: 'Audit auto' }, rationale: why })
  await autoDemo('auto-drawing', 'restore', { rev: 0, rationale: why })
  await autoDemo('auto-drawn', 'add_glyph', { name: 'o.ss01', rationale: why })
  await autoDemo('auto-new', 'compose_lettering', { name: 'wanted', patch: { text: 'ab☃', source: { kind: 'liquid' } } })
  await demo('wanted', 'list_commissions')

  // an empty canvas: the designer (not an agent) draws the four key letters through the API, then the alphabet can be completed
  await call(mcp, 'canvas', 'create_project', { family: 'Audit Canvas', start: 'lienzo', brief: { purpose: 'Audit' } })
  const canvas = 'audit-canvas'
  await call(mcp, 'canvas', 'get_project', { project: canvas })
  await call(mcp, 'canvas', 'get_outline', { project: canvas, glyph: 'n' })
  await call(mcp, 'canvas', 'render_specimen', { project: canvas, text: 'nono' })
  await call(mcp, 'nothing-drawn', 'build_release', { project: canvas }, 'refused', 600_000)
  const project = (await (await fetch(`${api}/api/projects/${canvas}`)).json()) as Json
  for (const glyph of ['n', 'o', 'H', 'O']) {
    const layersOf = await Promise.all(project.masters.map(async ({ id }: Json) => {
      const { data } = await post(api, '/api/tools/get_outline', { projectId: canvas, input: { glyph, master: id } })
      return [id, data.masters[id]]
    }))
    project.glyphEdits[glyph] = { drawing: { kind: 'outline', masters: Object.fromEntries(layersOf) } }
  }
  await post(api, `/api/projects/${canvas}`, { project, message: 'Audit drawings' }, 'PUT')
  await call(mcp, 'dry-run', 'complete_alphabet', { project: canvas, dryRun: true, rationale: why })
  await call(mcp, 'some', 'complete_alphabet', { project: canvas, letters: ['n', 'h', 'm'], rationale: why })
  await call(mcp, 'drawn-only', 'complete_alphabet', { project: canvas, letters: ['n'], rationale: why })
  await call(mcp, 'unknown-letter', 'complete_alphabet', { project: canvas, letters: ['nope'], rationale: why }, 'refused')
  await call(mcp, 'outline-retouch', 'set_glyph_edit', { project: canvas, glyph: 'n', edit: { retouch: { moves: [[0, 0, 5, 0]] } }, rationale: why }, 'refused')
  await call(mcp, 'drawn-clear', 'set_glyph_edit', { project: canvas, glyph: 'n', edit: null, rationale: why })
  await call(mcp, 'partial', 'build_release', { project: canvas }, 'ok', 600_000)
  await call(mcp, 'after-create', 'list_projects')

  return { tools, offered }
}

const httpErrors = async (api: string) => {
  await http(api, 'unknown-project', 'GET', `/api/projects/${NOPE}`)
  await http(api, 'invalid-json', 'POST', '/api/tools/get_project', '{')
  await http(api, 'wrong-content-type', 'POST', '/api/tools/get_project', '{}', { 'Content-Type': 'text/plain' })
  await http(api, 'foreign-origin', 'POST', '/api/tools/get_project', {}, { Origin: 'http://evil.example' })
  await http(api, 'unknown-tool', 'POST', '/api/tools/nope', { projectId: 'demo' })
  // the lab's own wording for bad input: over MCP the SDK answers first
  const tools = (await (await fetch(`${api}/api/tools`)).json()) as Json[]
  for (const { name, inputSchema } of tools.filter((t) => Object.keys(t.inputSchema.properties ?? {}).length)) {
    const bad = Object.fromEntries(Object.keys(inputSchema.properties).map((k) => [k, null]))
    const res = await fetch(`${api}/api/tools/${name}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ projectId: 'demo', input: bad }) })
    calls.push({ via: 'http', tool: name, state: `${name}:bad-input`, refused: !res.ok })
    if (!res.ok) addText('http:error', `POST /api/tools/${name}`, 'bad-input', ((await res.json()) as Json).error)
  }
  await http(api, 'bad-start', 'POST', '/api/projects', { family: 'X', start: 'nope' })
  await http(api, 'bad-family', 'POST', '/api/projects', { family: '<', start: 'neutra' })
  await http(api, 'no-piece', 'POST', '/api/projects/from-piece', { family: 'X', composition: {} })
  await http(api, 'unfit-piece', 'POST', '/api/projects/from-piece', { family: 'X', composition: await (await fetch(`${api}/api/projects/demo/lettering/nasqa`)).json() })
  await http(api, 'unknown-start', 'GET', '/api/starts/nope/render.png')
  await http(api, 'bad-params', 'GET', '/api/projects/demo/render.png?params=x')
  await http(api, 'no-body', 'PUT', '/api/projects/demo', {})
  const demo = (await (await fetch(`${api}/api/projects/demo`)).json()) as Json
  await http(api, 'rev-conflict', 'PUT', '/api/projects/demo', { project: { ...demo, rev: 999 } })
  await http(api, 'bad-proposal', 'POST', '/api/projects/demo/proposals', {})
  await http(api, 'unknown-proposal', 'POST', '/api/proposals/demo~00000000/accept', {})
  await http(api, 'no-rev', 'POST', '/api/projects/demo/restore', {})
  await http(api, 'unknown-piece', 'GET', '/api/projects/demo/lettering/nope')
  await http(api, 'render-nothing', 'POST', '/api/projects/demo/lettering/render', {})
  await http(api, 'unknown-file', 'GET', '/files/demo/build/nope.ttf')
  await http(api, 'unknown-run', 'GET', '/api/agent/runs/nope')
}

const readOnlyAndOffline = async () => {
  const lab = await startLab({ apiPort: RO_PORT, web: 'none', readonly: true })
  temps.add(join(lab.projectsDir, '..'))
  const mcp = startMcp(lab.api)
  try {
    await mcp.init()
    for (const [name, args] of [
      ['set_meta', { meta: { designer: 'x' }, rationale: why }], ['compose_lettering', { name: 'nasqa', patch: { seed: 3 } }], ['build_release', {}], ['run_qa', {}], ['export_lettering', { name: 'nasqa' }],
      ['create_project', { family: 'Audit', start: 'neutra' }],
    ] as const) await call(mcp, 'read-only', name, args, 'refused')
    await http(lab.api, 'read-only', 'POST', '/api/projects', { family: 'X' })
    await http(lab.api, 'read-only', 'POST', '/api/projects/demo/release', {})
    await http(lab.api, 'read-only', 'GET', '/api/trash')
    await lab.stop()
    for (const [name, args] of [['list_projects', {}], ['use_project', { project: 'demo' }], ['list_starts', {}], ['create_project', { family: 'Audit', start: 'neutra' }], ['get_project', {}]] as const)
      await call(mcp, 'offline', name, args, 'refused')
  } finally {
    await mcp.stop()
    await lab.stop()
  }
}

// ---- report ---------------------------------------------------------------------------------

const SPANISH = new Set('el la los las de del que una con para por está están sin ya se y es como todavía hay pero sólo solo cada desde al su sus más un lo le ni muy aún dibujo glifo propio piel quitar completar alfabeto letra letras pieza nacida empieza lectura solo cursiva redonda trazo asta astas bisel filo pulso facetas azar cortes desliz hueco aire anillos grosor surco densidad gancho garras largo espinas agujas barbas calado cuernos rectos curvados hueso riesgo recorte condensada extendida corte plano redondeado adelgazamiento uniones evita manchas cobertura pedido'.split(' '))
const ENGLISH = new Set('the of to and is are with for on it this that by or be from not an as its they what when at if than only each your you every into one all no new default which how their but library axes masters glyph proposal'.split(' '))

/** Words of a text, without quoted spans and lists of ids, which are in no language. */
const wordsOf = (text: string) => text.replace(/«[^»]*»|"[^"]*"/g, ' ').replace(/(Available|Available projects|have|is not one of):?[^)\n]*/g, ' ').match(/\p{L}+/gu) ?? []

const marks = (text: string) => {
  const words = wordsOf(text)
  return {
    words,
    es: words.filter((w) => w !== w.toUpperCase() && SPANISH.has(w.toLowerCase()) || /[áéíóúñü]/i.test(w)).length + (/[¿¡]/.test(text) ? 1 : 0),
    en: words.filter((w) => ENGLISH.has(w.toLowerCase())).length,
  }
}

const language = (text: string) => {
  const { words, es, en } = marks(text)
  if (es && en) return es >= 2 && en >= 2 ? 'mixed' : es > en ? 'Spanish' : en > es ? 'English' : 'mixed'
  if (es) return 'Spanish'
  if (en) return 'English'
  // no marker word: a phrase is taken as English (the codebase's language), a lone token as neither
  return words.filter((w) => w.length > 2).length >= 2 ? 'English' : 'neutral'
}

const LANGUAGES = ['English', 'Spanish', 'mixed', 'neutral'] as const
const CHANNELS: Channel[] = ['mcp:instructions', 'mcp:tool-description', 'mcp:param-description', 'mcp:result', 'mcp:error', 'http:error']

const report = (all: Entry[], tools: Json[], offered: string[]) => {
  const row = (cells: (string | number)[]) => `| ${cells.join(' | ')} |`
  const table = (head: string[], rows: (string | number)[][]) => [row(head), row(head.map(() => '---')), ...rows.map(row)]
  const count = (xs: Entry[]) => [xs.length, new Set(xs.map((x) => x.text)).size, ...LANGUAGES.map((l) => xs.filter((x) => language(x.text) === l).length)]
  const texts = [...new Set(all.map((r) => r.text))]
  const unmarked = texts.filter((t) => { const { es, en } = marks(t); return !es && !en && language(t) === 'English' }).length
  const of = (via: 'mcp' | 'http', tool: string, refused: boolean) => calls.filter((c) => c.via === via && c.tool === tool && c.refused === refused).length
  return [
    '# Agent surface: what an agent receives from Font Lab',
    '',
    'Generated by `bun scripts/copy-audit/agent-surface.ts` against throwaway labs. Records are in `agent-surface.json`.',
    '',
    '## Records per channel',
    '',
    ...table(['channel', 'records', 'distinct texts', ...LANGUAGES], [...CHANNELS.map((ch) => [ch, ...count(all.filter((r) => r.channel === ch))]), ['total', ...count(all)], ['distinct texts', '', texts.length, ...LANGUAGES.map((l) => texts.filter((t) => language(t) === l).length)]]),
    '',
    'Language is a heuristic on marker words and accents, quoted spans and id lists left out. "neutral" is ids, enum values, numbers, image markers and other texts with no language to tell. The language columns count records, except the last row, which counts distinct texts.',
    `${unmarked} distinct texts had no marker word of either language and count as English because they are phrases; some may be short Spanish labels.`,
    '',
    '## Spanish values agents send or read',
    '',
    'Changing these changes a contract, not only wording. They count as neutral above.',
    '',
    '- `brief.intent` (set_brief, create_project): `texto`, `titular`, `experimental`.',
    '- list_starts: the start ids (`lienzo`, `neutra`, `humanista`, …) and their use (`propio`, `texto`, `titular`, `experimental`).',
    '- list_commissions status: `pedido`, `dibujado`, `descartado`.',
    '',
    '## Calls per tool',
    '',
    ...table(['tool', 'MCP valid', 'MCP refused', 'HTTP bad input refused'], tools.map(({ name }) => [name, of('mcp', name, false), of('mcp', name, true), of('http', name, true)])),
    '',
    '## Protocol notes',
    '',
    `- Server capabilities: ${offered.join(', ')}. Prompts ${offered.includes('prompts') ? 'were listed' : 'are not offered'}; resources ${offered.includes('resources') ? 'were listed' : 'are not offered'}.`,
    '- Tool results carry only `content` (text and images): no `structuredContent`, so the `data` of a tool (proposal rationales among it) never reaches an MCP agent.',
    '- Arguments that break the input schema are refused by the MCP SDK in its own words; the lab\'s `invalid input for …` wording is recorded over HTTP.',
    '- The `run_qa` lines are mostly output of Font Bakery and OTS, not text written in the lab.',
    '- `:auto` states come from a second MCP server run with `FONTLAB_MODE=auto`; only texts that differ from propose mode are added for instructions and descriptions.',
    '- `complete_alphabet` needs drawn letters: n, o, H and O were stored through the designer\'s `PUT /api/projects/:id` on the throwaway canvas project, which no agent tool does.',
    '- Images are recorded as `[image]`; SVG paths, strokes, point lists, parameter dumps and the fonts.css body are replaced by placeholders.',
    '',
    '## Accepted or answered although it looks wrong',
    '',
    '- `list_commissions` with a project that does not exist answers normally (the project is ignored).',
    '- `set_kerning` with glyph names that do not exist creates a proposal, with no warning.',
    '- `set_features` with `include()` creates a proposal although the description says it is not allowed; only the release compiler refuses it.',
    '- `solve_spacing` with an unknown master answers "Internal server error (see the server log)": nothing says how to fix the call.',
    '',
    '- A body that is not JSON answers "projectId is required": it is read as an empty object.',
    '- `restore` on an unknown project answers `rev 0 of "no-such-project" not found`.',
    '- `compose_lettering` with a source project that does not exist answers `[project demo] project "no-such-project" not found`.',
    '- `render_lettering` has `name` and `proposalId` both optional in its schema, and refuses a call with neither.',
    '- `create_project` with a bad family name answers in validator output (`family: ✖ …`).',
    '- "not found" for a composition, proposal or revision does not name the tool that lists them; `unknown letters` does not list the valid ones.',
    '',
    '## Not exercised',
    '',
    '- Accepting or rejecting proposals (the designer\'s gate): stale-proposal and "already accepted" errors are not recorded.',
    '- Deleting, restoring and erasing projects, italic and pairing routes (dashboard only, no tool).',
    '- The in-app agent (`/api/agent/*` runs): needs a provider key. Its system prompts and events are not on this surface.',
    '- Failures that need a broken machine or huge input: worker timeouts (503), missing Python pipeline, internal errors (500), render point budget (422), body too large.',
    '- QA FAIL lines and `error:` groups (the sample release passes OTS 12/12 and Font Bakery gives only WARN, no FAIL); checks that could not run.',
    '- MCP startup refusals (bad or non-loopback `FONTLAB_URL`) go to stderr before any agent connects.',
    '',
    ...(problems.length ? ['## Calls that did not go as written', '', ...problems.map((p) => `- ${normalize(p).replace(/\s+/g, ' ')}`), ''] : []),
  ].join('\n')
}

const main = async () => {
  const lab = await startLab({ apiPort: PORT, web: 'none' })
  temps.add(join(lab.projectsDir, '..'))
  const mcp = startMcp(lab.api), auto = startMcp(lab.api, { FONTLAB_MODE: 'auto' })
  const seen = await (async () => {
    try {
      const seen = await walk(lab.api, mcp, auto)
      await httpErrors(lab.api)
      return seen
    } finally {
      await Promise.all([mcp.stop(), auto.stop()])
      await lab.stop()
    }
  })()
  await readOnlyAndOffline()

  const key = (r: Entry) => [r.channel, r.where, r.text, r.state].join('\0')
  const all = [...records.values()].sort((a, b) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0))
  mkdirSync(OUT, { recursive: true })
  await Bun.write(join(OUT, 'agent-surface.json'), `${JSON.stringify(all, null, 2)}\n`)
  await Bun.write(join(OUT, 'agent-surface.md'), report(all, seen.tools, seen.offered))
  console.log(`${seen.tools.length} tools, ${all.length} records`)
  if (problems.length) console.log(`\nUnexpected:\n${problems.join('\n')}`)
}

await main()
