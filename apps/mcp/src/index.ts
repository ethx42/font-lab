/**
 * Font Lab MCP server (stdio): a thin client of the lab's HTTP API, exposing the same tool registry
 * as the in-app agent, plus list_projects / use_project to switch the session's project by asking.
 * Mode/author/URL come from env (harness config), never from the model. Works from any cwd: paths resolve from this file,
 * but harness entries pin `bun --cwd=<repo>` so a bunfig.toml or .env in the launching directory is never loaded.
 * stdout is the MCP channel: never console.log here.
 */
import { join, resolve } from 'node:path'
import { McpServer, type CallToolResult, type ServerContext } from '@modelcontextprotocol/server'
import { serveStdio } from '@modelcontextprotocol/server/stdio'
import { isLoopback, readDotenv } from '../../server/src/config'
import { LETTERING_TOOL_SPECS } from '../../server/src/lettering/specs'
import { BriefPatch, DRAWING_ADVICE, TOOL_SPECS, effectOf, hintsOf, z, type Effect, type ToolResult, type ToolSpec } from '../../server/src/specs'
import { failureOf, refusalOf, type Failure, type Refusal as Coded } from '../../../packages/lettering/src/refusals'
import { createLabClient, type Reply } from './lab'

const REPO = resolve(import.meta.dir, '../../..')
const dotenv = await readDotenv(join(REPO, '.env'))
const BASE = (process.env.FONTLAB_URL ?? `http://127.0.0.1:${dotenv.PORT ?? 4317}`).replace(/\/$/, '')
const baseUrl = URL.canParse(BASE) ? new URL(BASE) : undefined
const refused =
  !baseUrl || !['http:', 'https:'].includes(baseUrl.protocol) ? `FONTLAB_URL must be an http(s) URL, got "${BASE}".`
  : !isLoopback(baseUrl.hostname) && process.env.FONTLAB_ALLOW_REMOTE !== '1' ? `FONTLAB_URL ${baseUrl.origin} is not a loopback host. The lab API has no auth; set FONTLAB_ALLOW_REMOTE=1 in the harness config to use a remote lab.`
  : undefined
if (refused) {
  console.error(`font-lab MCP: ${refused}`)
  process.exit(1)
}
const MODE = process.env.FONTLAB_MODE === 'auto' ? 'auto' : 'propose'
const AUTHOR = process.env.FONTLAB_AUTHOR ?? 'agent:mcp'
/** Session-level active project: FONTLAB_PROJECT at start, then whatever use_project picks. */
let active = process.env.FONTLAB_PROJECT ?? 'demo'

const INSTRUCTIONS = `Font Lab: a parametric type design lab. The designer keeps authorship; you accelerate foundry work. Read AGENTS.md in the lab repo for roles and rules.
- Projects: list_projects shows them, use_project switches this session's active project (no file edits). Every tool also takes an optional "project". Active at start: "${active}".
- New typefaces: list_starts shows the starting points (drawn, if you ask for up to four), create_project starts one. Create only when the designer asks for a new typeface.
- Look before judging: call render_specimen (or generate_variations) and study the image before proposing changes to shapes, spacing or kerning, and render proposals ({"proposalId": ...}) to verify them.
- Glyphs come from a parametric engine: change params, per-glyph deltas, kerning, metadata and features through the tools. The designer may also draw letters, and so may you, with draw_glyph, add_glyph and complete_alphabet (the rest of the alphabet from n o H O): always as a proposal, whatever the mode. Never write project files by hand. Lettering pieces never store geometry.
- To draw: ${DRAWING_ADVICE.join(' ')}
- Lettering (one-off logotypes/titles, e.g. "nasqa"): list_lettering, compose_lettering (patch merged per section), reroll_letter, render_lettering, export_lettering. Always look at the returned preview before the next change.
- Mutating tools ${MODE === 'auto' ? 'apply immediately as new revisions when the lab allows auto mode; when it does not, they create proposals and the answer says so. Drawings, retouches and new glyphs are always proposals' : 'create proposals; the designer accepts or rejects them in the dashboard'}. Give a rationale that cites what you saw.
- Some calls take minutes (build_release, run_qa, a drawing). If your client stops waiting for one, it goes on in the lab. For a build, its checks or an export, make the same call again. For a change, look first at what it left (list_proposals, list_history, list_projects). If it is not there, it may still be at work: look again after a while, and only if it is still not there make the same call again, with the same arguments.
- Server: ${BASE}.`

const SPECS: Record<string, ToolSpec> = { ...TOOL_SPECS, ...LETTERING_TOOL_SPECS }
const text = (t: string, isError = false) => ({ content: [{ type: 'text' as const, text: t }], isError })
const OFFLINE = `The Font Lab server does not answer at ${BASE}. Ask the designer to start it, with \`bun run dev\` (or \`bun run server\`) from the root of the lab repo, and call the tool again. Do not start a second copy.`

/** The call of a tool that a request is for. It may need several, some at once: `said`, the last progress told of it, is of the call, because it may only grow. */
type Asked = { name: string; effect: Effect; ctx: ServerContext; began: number; said: number }
const asking = (name: string, effect: Effect, ctx: ServerContext): Asked => ({ name, effect, ctx, began: performance.now(), said: 0 })
/** Where an agent sees whether a change was made. */
const placesOf = (name: string) =>
  name === 'create_project' ? 'list_projects' : MODE === 'propose' ? 'list_proposals' : name in LETTERING_TOOL_SPECS ? 'list_lettering and list_proposals' : 'list_history and list_proposals'
/** The lab was reached and its answer was not: what is known of the call, and what to do. `known`: the lab has it by its key. `gone`: it is not there any more. */
const lost = ({ name, effect }: Asked, { known, gone } = { known: false, gone: false }) =>
  `The answer to ${name} did not arrive: the connection to the lab was cut, or the lab went silent. ${
    effect === 'reads' ? 'It changes nothing: call it again.'
    : SPECS[name]?.builds ? 'Its files may be half made: call it again to have them whole.'
    : known ? `It may have been done all the same. Look with ${placesOf(name)} before anything else: if it is there, do not repeat it. Only if it is not, call it again with the same arguments: the lab knows this call and does not do it twice, also while the first is still at work.`
    : `The change may have been made all the same. Look with ${placesOf(name)} before you call it again: if it is there, do not repeat it.${gone ? '' : ' If it is not, it may still be at work: look again after a while before you call it.'}`
  }${gone ? ' The lab is not running now: ask the designer to start it first.' : ''}`
/** Said before an answer that was owed. */
const owed = (minutes: number, rev?: number) =>
  `This answers the same call from ${minutes < 1 ? 'less than a minute' : `${Math.round(minutes)} min`} ago, whose answer did not reach you.${rev === undefined ? '' : ` It is of rev ${rev}.`} The project may have changed since: call it again if you want it done anew.\n`

const lab = createLabClient(BASE)
const ask = (path: string, init: RequestInit | undefined, asked: Asked): Promise<Reply> => {
  const { _meta, signal, notify } = asked.ctx.mcpReq, progressToken = _meta?.progressToken
  // a client that asked for progress sees that the call is alive; one may also start its time limit again
  const onBeat = () => {
    const seconds = Math.round((performance.now() - asked.began) / 1000)
    if (progressToken === undefined || seconds <= asked.said) return
    asked.said = seconds
    void notify({ method: 'notifications/progress', params: { progressToken, progress: seconds, message: `Waiting for ${asked.name}: ${seconds} s so far` } }).catch(() => {})
  }
  return lab(path, init, { signal, onBeat }, !!init && asked.effect !== 'reads')
}

/** `note` goes before the answer; `before`: its work had ended when the call was made again. */
type Outcome<T> = { ok: true; body: T; note: string; before: boolean } | Refusal
type Refusal = { ok: false; error: string; failure?: Failure; coded?: Coded }
const api = async <T>(path: string, asked: Asked, init?: RequestInit): Promise<Outcome<T>> => {
  const r = await ask(path, init, asked)
  if (r.state !== 'answered') return { ok: false, error: r.state === 'offline' ? OFFLINE : lost(asked, r) }
  const { status, since, before } = r
  let body: T & { error?: string; restarted?: boolean; done?: boolean; data?: { rev?: number }; forgotten?: boolean }
  try {
    body = JSON.parse(new TextDecoder().decode(r.bytes))
  } catch {
    return { ok: false, error: status < 400 ? lost(asked) : `HTTP ${status}` }
  }
  // the lab started again, or has forgotten so old a key, and cannot know: neither can we
  if (body.restarted || body.forgotten) return { ok: false, error: lost(asked) }
  // a refusal did nothing, and what it refused may be right by now: it is not given back, the call is made anew
  if (since !== undefined && status >= 400 && status < 500 && !body.done) return api(path, asked, init)
  const note = since === undefined || body.done ? '' : owed(since, body.data?.rev)
  return status < 400 ? { ok: true, body, note, before } : { ok: false, error: note + (body.error ?? `HTTP ${status}`), ...(status >= 500 ? { failure: failureOf(body) } : { coded: refusalOf(body) }) }
}
/** What the agent gets of a failure: its words, and for one of the lab with a code, what it may do about it. The three of the lab go beside the words too, for a program. */
const advice = ({ code, again }: Failure) => (again ? `(${code}) Nothing was changed. The same call may work if you make it again.` : `(${code}) Do not just make the same call again: tell the designer first.`)
const refusal = ({ error, failure, coded }: Refusal, said = error): CallToolResult => ({
  ...text(`${said}${failure ? `\n${advice(failure)}` : ''}`, true),
  ...((failure ?? coded) && { structuredContent: failure ?? coded }),
})
const post = (body: object): RequestInit => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })

/** The ids in the lab, as a line to add to an error about one that is not among them. */
const available = async (asked: Asked) => {
  const r = await api<Summary[]>('/api/projects?all=1', asked), ids = r.ok ? r.body.flatMap((p) => (p.trouble ? [] : [p.id])) : []
  return ids.length ? `\nAvailable projects: ${ids.join(', ')}` : ''
}

const GONE = 'The missing typeface may have been deleted; only the designer deletes or recovers one, in the dashboard.'
/** Whether the call's own patch asks for letters of `id`, as the piece's source or as its caption. */
const asksFor = (input: unknown, id: string) => {
  const patch = (input as { patch?: { source?: { project?: unknown }; liquid?: { caption?: { font?: unknown } | null } } }).patch
  return patch?.source?.project === id || patch?.liquid?.caption?.font === id
}
/**
 * What to add when the lab answers that a typeface is not in it. For the one the call was made on: which are, and how to switch.
 * For another, that letters are taken from: which one it is, since switching would not bring it back, and which there are.
 * One the call itself asks for was never taken from anywhere: the id is as likely a slip.
 */
const aboutMissing = async (asked: Asked, projectId: string, input: unknown, error: string) => {
  const missing = error.match(/^project "(.*)" not found$/)?.[1]
  if (missing === undefined) return ''
  if (asked.name === 'list_commissions') return `\nThe commissioned letters come from "${missing}", which is not in the lab. ${GONE}`
  const ids = await available(asked)
  if (missing === projectId) return `${ids}\n${ids ? 'Switch with use_project, or pass "project". ' : ''}${GONE}`
  if (asksFor(input, missing)) return `\nThe letters would come from "${missing}", which is not in the lab.${ids}`
  return `\nThis piece of "${projectId}" takes its letters from "${missing}", which is not in the lab. ${GONE}${ids}`
}

/** Whether what was built then is of the typeface as it is now. Not asked of a piece: it may take its letters from anywhere, and is soon exported again. */
const stillOf = async (asked: Asked, projectId: string, data: unknown) => {
  const { rev, companion } = (data ?? {}) as { rev?: number; companion?: { id: string; rev: number } }
  if (asked.name in LETTERING_TOOL_SPECS) return false
  const now = await Promise.all([{ id: projectId, rev }, ...(companion ? [companion] : [])].map(async (made) => {
    const p = await api<{ rev: number }>(`/api/projects/${encodeURIComponent(made.id)}`, asked)
    return p.ok && p.body.rev === made.rev
  }))
  return now.every(Boolean)
}

const call = async (asked: Asked, projectId: string, input: unknown): Promise<CallToolResult> => {
  const r = await api<ToolResult>(`/api/tools/${asked.name}`, asked, post({ projectId, input, mode: MODE, author: AUTHOR }))
  if (!r.ok) return refusal(r, `[project ${projectId}] ${r.error}${await aboutMissing(asked, projectId, input, r.error)}`)
  if (r.note && r.before && SPECS[asked.name].builds && !(await stillOf(asked, projectId, r.body.data))) return call(asked, projectId, input)
  return {
    content: [{ type: 'text' as const, text: r.note + r.body.text }, ...(r.body.images ?? []).map((i) => ({ type: 'image' as const, data: i.data, mimeType: i.mimeType }))],
  }
}

/** A PNG of the lab as base64, or what the lab said when it could not be drawn, if it said why. */
const image = async (path: string, asked: Asked): Promise<{ data?: string; failure?: Failure }> => {
  const r = await ask(path, undefined, asked)
  if (r.state !== 'answered') return {}
  if (r.status < 400) return { data: Buffer.from(r.bytes).toString('base64') }
  try { return { failure: failureOf(JSON.parse(new TextDecoder().decode(r.bytes))) } } catch { return {} }
}

type Start = { id: string; use: string; note: string; library: string; axes: { tag: string }[]; masters: string[] }
type Summary = { id: string; family: string; rev: number; updatedAt?: string; trouble?: { kind: string; why: string } }

const build = () => {
  const server = new McpServer({ name: 'font-lab', version: '0.2.0' }, { instructions: INSTRUCTIONS })

  server.registerTool(
    'list_projects',
    { description: 'List the lab projects (id, family, revision) and mark the active one.', inputSchema: z.object({}), annotations: hintsOf('reads') },
    async (_: object, ctx: ServerContext) => {
      const r = await api<Summary[]>('/api/projects?all=1', asking('list_projects', 'reads', ctx))
      if (!r.ok) return refusal(r)
      return text(r.body.map((p) => `${p.id === active ? '* ' : '  '}${p.id} · ${p.family} · ${p.trouble ? `cannot be opened (${p.trouble.kind}): ${p.trouble.why}` : `rev ${p.rev}`}`).join('\n') + `\n(* = active project; switch with use_project)`)
    },
  )

  server.registerTool(
    'use_project',
    {
      description: 'Make a project the active one for the rest of this session (tools without "project" target it). Does not edit any file.',
      inputSchema: z.object({ project: z.string().min(1).describe('Project id from list_projects') }),
      annotations: hintsOf('reads'),
    },
    async ({ project }: { project: string }, ctx: ServerContext) => {
      const asked = asking('use_project', 'reads', ctx)
      const r = await api<{ id: string; rev: number; library?: string; meta: { family: string }; masters: { id: string }[]; axes: { tag: string; min: number; max: number }[] }>(`/api/projects/${encodeURIComponent(project)}`, asked)
      if (!r.ok) return refusal(r, `${r.error}${await available(asked)}`)
      active = r.body.id
      const p = r.body
      return text(`Active project: ${p.id} (${p.meta.family}, library ${p.library ?? 'sans'}, rev ${p.rev}; masters ${p.masters.map((m) => m.id).join(', ')}; axes ${p.axes.map((a) => `${a.tag} ${a.min}–${a.max}`).join(', ') || 'none'}).`)
    },
  )

  server.registerTool(
    'list_starts',
    {
      description: 'List the starting points for a new typeface (id, use, library, axes), from text faces to experimental ones. Pass up to four ids in "draw" to see them set in your text before choosing. Creates nothing.',
      inputSchema: z.object({ draw: z.array(z.string()).max(4).default([]), text: z.string().max(60).optional().describe('Text to draw, e.g. the name the typeface is for') }),
      annotations: hintsOf('reads'),
    },
    async ({ draw, text: sample }: { draw: string[]; text?: string }, ctx: ServerContext) => {
      const asked = asking('list_starts', 'reads', ctx), r = await api<Start[]>('/api/starts', asked)
      if (!r.ok) return refusal(r)
      const unknown = draw.filter((id) => !r.body.some((s) => s.id === id))
      if (unknown.length) return text(`Unknown starting point: ${unknown.join(', ')}. Available: ${r.body.map((s) => s.id).join(', ')}`, true)
      const drawn = await Promise.all(draw.map((id) => image(`/api/starts/${id}/render.png${sample ? `?text=${encodeURIComponent(sample)}` : ''}`, asked)))
      const list = r.body.map((s) => `${s.id} · ${s.use} · ${s.note} (library ${s.library}; axes ${s.axes.map((a) => a.tag).join(', ') || 'none'}; masters ${s.masters.join(', ')})`).join('\n')
      const failed = draw.flatMap((id, i) => (drawn[i].data ? [] : [{ id, failure: drawn[i].failure }])), why = failed.flatMap(({ id, failure }) => (failure ? [{ id, ...failure }] : []))
      // the list is good all the same, so this is no error: the three of the lab go in the words, and apart for a program, where they hide nothing
      return { content: [{ type: 'text' as const, text: `${list}${failed.length ? `\nCould not draw: ${failed.map((f) => f.id).join(', ')}` : ''}${[...new Set(why.map((f) => `\n${f.error}\n${advice(f)}`))].join('')}` }, ...drawn.flatMap(({ data }) => (data ? [{ type: 'image' as const, data, mimeType: 'image/png' }] : []))], ...(why.length && { _meta: { 'font-lab/failed': why } }) }
    },
  )

  server.registerTool(
    'create_project',
    {
      description: 'Create a new typeface project from a starting point and make it the active one. Existing projects are never touched: a taken name, or one held by a deleted typeface in the trash, gets a new id. Only when the designer asked for a new typeface.',
      inputSchema: z.object({ family: z.string().min(1).describe('Family name'), start: z.string().describe('Starting point id from list_starts'), brief: BriefPatch.optional().describe('What it is for, in the designer\'s words') }),
      annotations: hintsOf('adds'),
    },
    async (input: { family: string; start: string; brief?: unknown }, ctx: ServerContext) => {
      const r = await api<{ id: string; library?: string; meta: { family: string } }>('/api/projects', asking('create_project', 'adds', ctx), post({ ...input, author: AUTHOR }))
      if (!r.ok) return refusal(r)
      active = r.body.id
      return text(`${r.note}Created and active: ${r.body.id} (${r.body.meta.family}, library ${r.body.library ?? 'sans'}). Look at it with render_specimen, then propose changes.`)
    },
  )

  for (const [name, spec] of Object.entries(SPECS)) {
    const effect = effectOf(spec, MODE)
    server.registerTool(
      name,
      {
        description: spec.mutating ? `${spec.description} (${spec.gated ? 'always a proposal for the designer' : MODE === 'auto' ? 'applies immediately if the lab allows auto mode; if not, creates a proposal for the designer' : 'creates a proposal for the designer'})` : spec.description,
        // loose: an older client may still send `projectId`
        inputSchema: spec.input.extend({ project: z.string().optional().describe('Project id (default: the active project; see list_projects / use_project)') }).loose(),
        annotations: hintsOf(effect),
      },
      async (args: Record<string, unknown>, ctx: ServerContext) => {
        const { project, projectId, ...input } = args
        const target = [project, projectId].find((v): v is string => typeof v === 'string' && v.length > 0) ?? active
        return call(asking(name, effect, ctx), target, input)
      },
    )
  }
  return server
}

serveStdio(build)
