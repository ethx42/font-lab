import Anthropic from '@anthropic-ai/sdk'
import { z } from 'zod'
import { PARAM_SPECS } from '@lab/engine'
import { MODEL, resolveProvider, type Provider } from './config'
import { hasChanged, watch } from './disk'
import { HttpError, badRequest, unsaved } from './errors'
import type { Lab } from './lab'
import { DRAWING_ADVICE, TOOL_SPECS, type ToolName } from './specs'
import { runTool, type Mode } from './tools'

type BetaMessageParam = Anthropic.Beta.Messages.BetaMessageParam
type BetaTool = Anthropic.Beta.Messages.BetaTool
type BetaToolResult = Anthropic.Beta.Messages.BetaToolResultBlockParam

const READ: ToolName[] = ['get_project', 'render_specimen', 'list_history', 'list_proposals']

/** Foundry stages (design doc table). Each role gets a mission and the tools of its stage. */
export const ROLES = {
  'art-director': {
    label: 'Director de arte',
    mission: 'Translate the brief into the family DNA. Read the brief (set it if the goal provides one), study the current renders, then propose master params that express the brief, judged on the control glyphs (n o H O a e). Propose per master; keep weight progression light → bold coherent.',
    tools: [...READ, 'set_brief', 'propose_params', 'generate_variations', 'list_skins', 'set_skin', 'run_checks'],
  },
  explorer: {
    label: 'Explorador',
    mission: 'Explore the design space around the current direction. Generate variations, compare them visually against the current master and the brief, and propose the one or two strongest directions (adopt via propose_params, explaining what the contact sheet showed).',
    tools: [...READ, 'generate_variations', 'propose_params', 'list_skins', 'set_skin', 'run_checks'],
  },
  drafter: {
    label: 'Dibujante',
    mission: `Refine and draw individual glyphs. Reach first for per-glyph edits (param deltas, skeleton nudges, sidebearing deltas); move a few outline points with set_glyph_edit retouch; draw the letter (draw_glyph) or add one of the font's own (add_glyph: alternates, ligatures) when the knobs cannot give the form asked for. On a canvas with n o H O drawn, complete_alphabet proposes the rest in the same hand: look at its sheet, then correct the weakest letters one by one. Render the glyph in context (e.g. "nnXnn ooXoo") before and after each proposal.\n\nHow to draw\n${DRAWING_ADVICE.map((l) => `- ${l}`).join('\n')}`,
    tools: [...READ, 'get_outline', 'set_glyph_edit', 'draw_glyph', 'add_glyph', 'complete_alphabet', 'run_checks'],
  },
  spacer: {
    label: 'Espaciador / Kerner',
    mission: 'Even out rhythm: inspect spacing strings (nnonoo, HHOHOO, words) and problem pairs, then propose sidebearing deltas (set_glyph_edit lsb/rsb) and manual kerning. Kerning values stay modest (well under 40% of the advance).',
    tools: [...READ, 'solve_spacing', 'set_glyph_edit', 'set_kerning', 'run_checks'],
  },
  engineer: {
    label: 'Ingeniero',
    mission: 'Prepare a production release: correct metadata (family, designer, vendor ID, version, license), OpenType features where useful, then build the release and report the files and the generated CSS.',
    tools: [...READ, 'set_meta', 'set_features', 'build_release'],
  },
  qa: {
    label: 'Auditor QA',
    mission: 'Audit release readiness: run the lab checks and QA (OTS + Font Bakery universal), look at a specimen, and report blocking issues (FAIL) first with concrete fixes. Do not change the design yourself.',
    tools: [...READ, 'run_checks', 'build_release', 'run_qa'],
  },
} satisfies Record<string, { label: string; mission: string; tools: ToolName[] }>

export type Role = keyof typeof ROLES
const SHAPE_TOOLS = new Set<string>(['propose_params', 'set_skin', 'set_glyph_edit', 'draw_glyph', 'add_glyph', 'complete_alphabet', 'set_kerning'])
const LOOK_TOOLS = new Set<string>(['render_specimen', 'generate_variations', 'get_outline'])
const MAX_TURNS = 40
const MAX_TEXT = 20_000

const paramTable = PARAM_SPECS.map((s) => `- ${s.key} [${s.group}; ${s.options ? s.options.join(' | ') : `${s.min}..${s.max}`}${s.interpolable ? '' : '; family-wide'}]: ${s.hint}`).join('\n')

const systemPrompt = (role: Role) => `You are the ${ROLES[role].label} (${role}) in Font Lab, a type foundry lab where a human type designer keeps authorship and agents accelerate foundry work.

How fonts are made here
- Letters are parametric skeletons expanded into strokes, and the designer may retouch or draw any of them; the drawing is stored in the font and stands on its own when the knobs move. Agents may draw too, only as a proposal, even in auto mode. You shape the font through: master params (the DNA, per master along the wght axis), per-glyph edits (param deltas, skeleton nudges, sidebearing deltas), kerning, metadata and OpenType features.
- Masters sit on the weight axis (typically light / regular / bold); every instance interpolates between them, so params must stay coherent across masters.
- Discrete params (terminal, serif) are family-wide because they change outline topology.
- Not every param applies to every library: deco ignores serif, stress, joinThin and terminalCut (and its monoline Sigilo construction also contrast, squareness, aperture, roundComp, cutWidth, stencil); elastic only reads proportions, weight, width, slant and spacing. propose_params warns when a change has no effect.

Params (key [group; range]: meaning)
${paramTable}

Working rules
1. Look before you judge. Call render_specimen (or generate_variations) and study the image before proposing any change to shapes, spacing or kerning. Never assess letterforms from numbers alone. After proposing, render the proposal with render_specimen {"proposalId": ...} and check it does what you intended; withdraw nothing silently, say so if it did not work.
2. Changes are proposals. Unless the run is in auto mode, mutating tools create proposals the designer accepts or rejects; drawings, retouches and new glyphs always do. Make few, well-argued proposals; every rationale cites what you saw in the renders and how it serves the brief.
3. Prefer small, coherent moves within the param ranges over many simultaneous changes.
4. Build on the designer's existing direction and brief rather than replacing it. Never redraw a letter the designer drew unless the goal asks for it.
5. End with a concise report in the language of the goal: what you looked at, what you saw, what you proposed (with proposal ids), and what the designer should check.

Your stage
${ROLES[role].mission}`

const jsonSchema = (name: ToolName) => {
  const { $schema: _, ...schema } = z.toJSONSchema(TOOL_SPECS[name].input) as Record<string, unknown>
  return schema
}

const toolDefs = (role: Role): BetaTool[] =>
  ROLES[role].tools.map((name) => ({ name, description: TOOL_SPECS[name].description, input_schema: jsonSchema(name) as BetaTool['input_schema'], eager_input_streaming: true }))

/** Same registry as OpenAI-style function tools (no `strict`: optional fields would break it). */
const functionDefs = (role: Role) =>
  ROLES[role].tools.map((name) => ({ type: 'function' as const, function: { name, description: TOOL_SPECS[name].description, parameters: jsonSchema(name) } }))

const firstMessage = (run: { projectId: string; mode: Mode; goal: string }) =>
  `Project id: ${run.projectId}\nMode: ${run.mode === 'auto' ? 'auto (changes apply immediately as new revisions, except drawings, which are always proposals)' : 'propose (changes become proposals for the designer)'}\n\nGoal: ${run.goal}`

type Image = { mimeType: 'image/png'; data: string }
type Outcome = { ok: boolean; text: string; images: Image[] }

// ---- OpenAI-style Chat Completions (DeepSeek, OpenAI, OpenRouter, Ollama, any compatible server) -----------------

type ToolCall = { id: string; type?: 'function'; function: { name: string; arguments?: string } }
type ChatMessage = { role: 'assistant'; content?: string | null; tool_calls?: ToolCall[]; reasoning_content?: string; reasoning?: string; reasoning_details?: unknown }
type ChatCompletion = { choices?: { message?: ChatMessage; finish_reason?: string }[] }
const RETRY = new Set([408, 409, 429, 500, 502, 503, 504])

/** Echo the assistant turn back with its reasoning: DeepSeek requires reasoning_content once tools are involved, OpenRouter accepts reasoning(_details). */
const echo = ({ content, tool_calls, reasoning_content, reasoning, reasoning_details }: ChatMessage) =>
  Object.fromEntries(Object.entries({ role: 'assistant', content: content ?? null, tool_calls: tool_calls?.length ? tool_calls : undefined, reasoning_content, reasoning, reasoning_details }).filter(([, v]) => v !== undefined))

const chat = async (p: Provider, body: object, signal: AbortSignal): Promise<ChatCompletion> => {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(`${p.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(p.apiKey ? { Authorization: `Bearer ${p.apiKey}` } : {}) },
      body: JSON.stringify(body),
      signal,
      timeout: 10 * 60_000,
    }).catch((e) => {
      if (signal.aborted || attempt >= 2) throw e
      return undefined
    })
    if (res?.ok) return (await res.json()) as ChatCompletion
    if (res && (!RETRY.has(res.status) || attempt >= 2)) {
      const raw = await res.text()
      const message = (() => { try { const j = JSON.parse(raw); return j.error?.message ?? j.message ?? j.error } catch { return raw } })()
      throw new Error(`${p.name} API ${res.status}: ${String(message || res.statusText).slice(0, 400)}`)
    }
    await Bun.sleep(1000 * 2 ** attempt)
  }
}

type RunStatus = 'running' | 'done' | 'error' | 'stopped'
type Run = {
  id: string
  projectId: string
  role: Role
  mode: Mode
  goal: string
  status: RunStatus
  startedAt: string
  endedAt?: string
  summary?: string
  error?: string
  log: { event: string; data: unknown }[]
  controller: AbortController
}

/** `key` pins the Anthropic provider (tests); `provider` injects any resolved provider; default: resolve from the repo .env per call. */
export const createAgents = (lab: Lab, opts: { key?: () => Promise<string | undefined>; provider?: () => Promise<Provider>; allowAuto?: boolean } = {}) => {
  const withKey = opts.key
  const resolve =
    opts.provider ??
    (withKey
      ? async (): Promise<Provider> => {
          const apiKey = await withKey()
          return { name: 'anthropic', api: 'anthropic', model: MODEL, apiKey, vision: true, error: apiKey ? undefined : "In-app agent unavailable: ANTHROPIC_API_KEY is not set in this repo's .env (copy .env.example)." }
        }
      : resolveProvider)
  const allowAuto = opts.allowAuto ?? lab.allowAuto
  const runs = new Map<string, Run>()
  const view = ({ controller: _, log, ...r }: Run) => ({ ...r, events: log.length })

  const emit = (run: Run, event: string, data: Record<string, unknown> = {}) => {
    const payload = { runId: run.id, projectId: run.projectId, role: run.role, ...data }
    run.log.push({ event, data: payload })
    lab.bus.emit(event, payload)
  }

  const finish = (run: Run, status: RunStatus, extra: Partial<Run> = {}) => {
    Object.assign(run, { status, endedAt: new Date().toISOString() }, extra)
    emit(run, status === 'done' ? 'agent:done' : status === 'stopped' ? 'agent:stopped' : 'agent:error', { status, summary: run.summary, error: run.error })
  }

  /** Role allow-list and look-first gate, then the shared tool registry. Provider-agnostic. */
  const execute = async (run: Run, name: string, input: unknown, looked: boolean) => (await watch(() => carryOut(run, name, input, looked))).out
  const carryOut = async (run: Run, name: string, input: unknown, looked: boolean): Promise<Outcome> => {
    const fail = (text: string): Outcome => ({ ok: false, text, images: [] })
    if (!ROLES[run.role].tools.includes(name as ToolName)) return fail(`Tool ${name} is not available to the ${run.role} role.`)
    if (SHAPE_TOOLS.has(name) && !looked) return fail('Look first: call render_specimen (or generate_variations) and study the image before proposing shape, spacing or kerning changes.')
    emit(run, 'agent:tool', { tool: name, input })
    try {
      const r = await runTool({ lab, projectId: run.projectId, mode: run.mode, author: `agent:${run.role}` }, name, input)
      const text = r.text.length > MAX_TEXT ? `${r.text.slice(0, MAX_TEXT)}\n…(truncated)` : r.text
      emit(run, 'agent:tool_result', { tool: name, ok: true, text: text.slice(0, 600), images: r.images?.length ?? 0, data: (r.data as { proposalId?: string })?.proposalId ? r.data : undefined })
      return { ok: true, text, images: r.images ?? [] }
    } catch (e) {
      const message = unsaved(e, lab.store.root, hasChanged(), true)?.message ?? (e instanceof Error ? e.message : String(e))
      emit(run, 'agent:tool_result', { tool: name, ok: false, text: message.slice(0, 600) })
      return fail(message)
    }
  }

  const toolResult = (id: string, o: Outcome): BetaToolResult =>
    o.ok
      ? { type: 'tool_result', tool_use_id: id, content: [{ type: 'text', text: o.text }, ...o.images.map((i) => ({ type: 'image' as const, source: { type: 'base64' as const, media_type: i.mimeType, data: i.data } }))] }
      : { type: 'tool_result', tool_use_id: id, is_error: true, content: o.text }

  const loop = async (run: Run, client: Anthropic, model: string) => {
    const system = systemPrompt(run.role)
    const tools = toolDefs(run.role)
    const messages: BetaMessageParam[] = [{ role: 'user', content: firstMessage(run) }]
    let looked = false
    let retries = 0
    for (let turn = 0; turn < MAX_TURNS; turn++) {
      if (run.controller.signal.aborted) return finish(run, 'stopped')
      const stream = client.beta.messages.stream(
        {
          model,
          max_tokens: 32_000,
          system,
          tools,
          messages,
          thinking: { type: 'adaptive', display: 'summarized' },
          output_config: { effort: 'high' },
          cache_control: { type: 'ephemeral' },
          betas: ['server-side-fallback-2026-07-01'],
          fallbacks: 'default',
        },
        { signal: run.controller.signal },
      )
      stream.on('text', (delta) => emit(run, 'agent:text', { delta }))
      stream.on('thinking', (delta) => emit(run, 'agent:thinking', { delta }))
      let msg: Anthropic.Beta.Messages.BetaMessage
      try {
        msg = await stream.finalMessage()
        retries = 0
      } catch (e) {
        // unparseable eager tool input or a dropped connection: re-issue the turn; API errors end the run
        if (run.controller.signal.aborted) return finish(run, 'stopped')
        if (e instanceof Anthropic.APIError || retries++ >= 2) throw e
        continue
      }
      messages.push({ role: 'assistant', content: msg.content })
      const text = msg.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('\n').trim()
      if (text) run.summary = text
      if (msg.stop_reason === 'refusal') return finish(run, 'error', { error: `The model declined (${msg.stop_details?.category ?? 'policy'}).` })
      const uses = msg.content.filter((b): b is Anthropic.Beta.Messages.BetaToolUseBlock => b.type === 'tool_use')
      if (msg.stop_reason === 'pause_turn') continue
      if (!uses.length) return finish(run, 'done')
      if (msg.stop_reason === 'max_tokens') return finish(run, 'error', { error: 'Tool input truncated at max_tokens.' })
      // the gate opens only after the model has seen a render in a previous turn
      const results: BetaToolResult[] = []
      for (const use of uses) results.push(toolResult(use.id, await execute(run, use.name, use.input, looked)))
      if (uses.some((u, i) => LOOK_TOOLS.has(u.name) && !results[i].is_error)) looked = true
      messages.push({ role: 'user', content: results })
    }
    finish(run, 'error', { error: `Stopped after ${MAX_TURNS} turns.` })
  }

  /** Same loop over Chat Completions: tool messages are text-only, so renders go in a user message after them. */
  const loopChat = async (run: Run, p: Provider) => {
    const tools = functionDefs(run.role)
    const messages: object[] = [
      { role: 'system', content: systemPrompt(run.role) },
      { role: 'user', content: firstMessage(run) },
    ]
    let looked = false
    for (let turn = 0; turn < MAX_TURNS; turn++) {
      if (run.controller.signal.aborted) return finish(run, 'stopped')
      const choice = (await chat(p, { model: p.model, messages, tools }, run.controller.signal)).choices?.[0]
      if (!choice?.message) throw new Error(`${p.name} API returned no message`)
      const msg = choice.message
      const reasoning = msg.reasoning_content ?? msg.reasoning
      if (reasoning) emit(run, 'agent:thinking', { delta: reasoning })
      const text = typeof msg.content === 'string' ? msg.content.trim() : ''
      if (text) {
        emit(run, 'agent:text', { delta: text })
        run.summary = text
      }
      messages.push(echo(msg))
      const calls = msg.tool_calls ?? []
      if (choice.finish_reason === 'content_filter') return finish(run, 'error', { error: 'The model declined (content_filter).' })
      if (!calls.length) return finish(run, 'done')
      if (choice.finish_reason === 'length') return finish(run, 'error', { error: 'Tool input truncated at the output token limit.' })
      const outcomes: Outcome[] = []
      for (const call of calls) {
        const input = (() => { try { return JSON.parse(call.function.arguments || '{}') as unknown } catch { return undefined } })()
        outcomes.push(input === undefined ? { ok: false, text: `Invalid JSON in the arguments of ${call.function.name}; send a JSON object matching its schema.`, images: [] } : await execute(run, call.function.name, input, looked))
      }
      if (calls.some((c, i) => LOOK_TOOLS.has(c.function.name) && outcomes[i].ok)) looked = true
      const omitted = (o: Outcome) => (o.images.length && !p.vision ? `\n(${o.images.length} image(s) omitted: FONTLAB_VISION=0)` : '')
      messages.push(...calls.map((c, i) => ({ role: 'tool', tool_call_id: c.id, content: (outcomes[i].ok ? outcomes[i].text : `Error: ${outcomes[i].text}`) + omitted(outcomes[i]) })))
      const shown = p.vision ? calls.flatMap((c, i) => outcomes[i].images.map((img) => ({ name: c.function.name, img }))) : []
      if (shown.length)
        messages.push({
          role: 'user',
          content: [
            { type: 'text', text: `Image(s) returned by ${[...new Set(shown.map((s) => s.name))].join(', ')} above. Study them before you judge.` },
            ...shown.map(({ img }) => ({ type: 'image_url', image_url: { url: `data:${img.mimeType};base64,${img.data}` } })),
          ],
        })
    }
    finish(run, 'error', { error: `Stopped after ${MAX_TURNS} turns.` })
  }

  const start = async (body: { projectId?: string; goal?: string; mode?: string; role?: string }) => {
    if (body.mode === 'auto' && !allowAuto) throw new HttpError(403, 'Auto mode is off: start the server with FONTLAB_ALLOW_AUTO=1 to let agent runs apply changes directly (propose mode works as usual).')
    const provider = await resolve()
    if (provider.error) throw new HttpError(503, provider.name === 'none' ? provider.error : `${provider.error} Everything else works, and any MCP harness (Claude Code, Codex, Cursor, opencode…) can drive the lab without a key.`, 'not-set-up')
    if (!body.projectId || !body.goal?.trim()) throw badRequest('projectId and goal are required')
    await lab.store.get(body.projectId)
    const role: Role = body.role && body.role in ROLES ? (body.role as Role) : 'art-director'
    const run: Run = {
      id: crypto.randomUUID().slice(0, 12),
      projectId: body.projectId,
      role,
      mode: body.mode === 'auto' ? 'auto' : 'propose',
      goal: body.goal.trim(),
      status: 'running',
      startedAt: new Date().toISOString(),
      log: [],
      controller: new AbortController(),
    }
    runs.set(run.id, run)
    emit(run, 'agent:start', { mode: run.mode, goal: run.goal, provider: provider.name, model: provider.model })
    const running = provider.api === 'anthropic' ? loop(run, new Anthropic({ apiKey: provider.apiKey, baseURL: provider.baseUrl }), provider.model ?? MODEL) : loopChat(run, provider)
    void running.catch((e) =>
      run.controller.signal.aborted
        ? finish(run, 'stopped')
        : finish(run, 'error', { error: e instanceof Anthropic.APIError ? `Anthropic API ${e.status}: ${e.message}` : e instanceof Error ? e.message : String(e) }),
    )
    return view(run)
  }

  const get = (id: string) => {
    const run = runs.get(id)
    if (!run) throw new HttpError(404, `agent run "${id}" not found`)
    return run
  }

  return {
    start,
    status: async () => {
      const p = await resolve()
      return { available: !p.error, provider: p.name, model: p.model, reason: p.error, roles: Object.entries(ROLES).map(([id, r]) => ({ id, label: r.label, tools: r.tools })) }
    },
    list: () => [...runs.values()].map(view).reverse(),
    get: (id: string) => {
      const run = get(id)
      return { ...view(run), log: run.log }
    },
    stop: (id: string) => {
      const run = get(id)
      run.controller.abort()
      return view(run)
    },
  }
}

export type Agents = ReturnType<typeof createAgents>
