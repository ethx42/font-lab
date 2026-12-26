/**
 * Font Lab MCP server (stdio): a thin client of the lab's HTTP API, exposing the same tool registry
 * as the in-app agent, plus list_projects / use_project to switch the session's project by asking.
 * Mode/author/URL come from env (harness config), never from the model. Works from any cwd: paths resolve from this file,
 * but harness entries pin `bun --cwd=<repo>` so a bunfig.toml or .env in the launching directory is never loaded.
 * stdout is the MCP channel: never console.log here.
 */
import { join, resolve } from 'node:path'
import { McpServer } from '@modelcontextprotocol/server'
import { serveStdio } from '@modelcontextprotocol/server/stdio'
import { isLoopback, readDotenv } from '../../server/src/config'
import { LETTERING_TOOL_SPECS } from '../../server/src/lettering/specs'
import { BriefPatch, DRAWING_ADVICE, TOOL_SPECS, z, type ToolResult, type ToolSpec } from '../../server/src/specs'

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
- Mutating tools ${MODE === 'auto' ? 'apply immediately as new revisions (auto mode), except drawings, retouches and new glyphs, which are always proposals' : 'create proposals; the designer accepts or rejects them in the dashboard'}. Give a rationale that cites what you saw.
- Server: ${BASE}.`

const text = (t: string, isError = false) => ({ content: [{ type: 'text' as const, text: t }], isError })
const OFFLINE = `Font Lab server is not reachable at ${BASE}. Start it from the lab repo root with \`bun run dev\` (or \`bun run server\`).`

// a connection of its own for each request: on one used before, Bun's fetch sends the request again by itself when the lab closes it, and a change is made twice
const ONCE = { keepalive: false } as const

const api = async <T>(path: string, init?: RequestInit): Promise<{ ok: true; body: T } | { ok: false; error: string }> => {
  const res = await fetch(`${BASE}${path}`, { ...init, ...ONCE }).catch(() => null)
  if (!res) return { ok: false, error: OFFLINE }
  const body = (await res.json().catch(() => ({ error: `HTTP ${res.status}` }))) as T & { error?: string }
  return res.ok ? { ok: true, body } : { ok: false, error: body.error ?? `HTTP ${res.status}` }
}

/** The ids in the lab, as a line to add to an error about one that is not among them. */
const available = async () => {
  const r = await api<Summary[]>('/api/projects')
  return r.ok && r.body.length ? `\nAvailable projects: ${r.body.map((p) => p.id).join(', ')}` : ''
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
const aboutMissing = async (name: string, projectId: string, input: unknown, error: string) => {
  const missing = error.match(/^project "(.*)" not found$/)?.[1]
  if (missing === undefined) return ''
  if (name === 'list_commissions') return `\nThe commissioned letters come from "${missing}", which is not in the lab. ${GONE}`
  const ids = await available()
  if (missing === projectId) return `${ids}\n${ids ? 'Switch with use_project, or pass "project". ' : ''}${GONE}`
  if (asksFor(input, missing)) return `\nThe letters would come from "${missing}", which is not in the lab.${ids}`
  return `\nThis piece of "${projectId}" takes its letters from "${missing}", which is not in the lab. ${GONE}${ids}`
}

const call = async (name: string, projectId: string, input: unknown) => {
  const r = await api<ToolResult>(`/api/tools/${name}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ projectId, input, mode: MODE, author: AUTHOR }),
  })
  if (!r.ok) return text(`[project ${projectId}] ${r.error}${await aboutMissing(name, projectId, input, r.error)}`, true)
  return {
    content: [{ type: 'text' as const, text: r.body.text }, ...(r.body.images ?? []).map((i) => ({ type: 'image' as const, data: i.data, mimeType: i.mimeType }))],
  }
}

/** A PNG of the lab as base64, or null when it could not be drawn. */
const image = async (path: string) => {
  const res = await fetch(`${BASE}${path}`, ONCE).catch(() => null)
  const bytes = res?.ok ? await res.arrayBuffer().catch(() => null) : null
  return bytes && Buffer.from(bytes).toString('base64')
}

type Start = { id: string; use: string; note: string; library: string; axes: { tag: string }[]; masters: string[] }
type Summary = { id: string; family: string; rev: number; updatedAt?: string }

const build = () => {
  const server = new McpServer({ name: 'font-lab', version: '0.2.0' }, { instructions: INSTRUCTIONS })

  server.registerTool(
    'list_projects',
    { description: 'List the lab projects (id, family, revision) and mark the active one.', inputSchema: z.object({}), annotations: { readOnlyHint: true, openWorldHint: false } },
    async () => {
      const r = await api<Summary[]>('/api/projects')
      if (!r.ok) return text(r.error, true)
      return text(r.body.map((p) => `${p.id === active ? '* ' : '  '}${p.id} · ${p.family} · rev ${p.rev}`).join('\n') + `\n(* = active project; switch with use_project)`)
    },
  )

  server.registerTool(
    'use_project',
    {
      description: 'Make a project the active one for the rest of this session (tools without "project" target it). Does not edit any file.',
      inputSchema: z.object({ project: z.string().min(1).describe('Project id from list_projects') }),
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ project }: { project: string }) => {
      const r = await api<{ id: string; rev: number; library?: string; meta: { family: string }; masters: { id: string }[]; axes: { tag: string; min: number; max: number }[] }>(`/api/projects/${encodeURIComponent(project)}`)
      if (!r.ok) return text(`${r.error}${await available()}`, true)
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
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ draw, text: sample }: { draw: string[]; text?: string }) => {
      const r = await api<Start[]>('/api/starts')
      if (!r.ok) return text(r.error, true)
      const unknown = draw.filter((id) => !r.body.some((s) => s.id === id))
      if (unknown.length) return text(`Unknown starting point: ${unknown.join(', ')}. Available: ${r.body.map((s) => s.id).join(', ')}`, true)
      const drawn = await Promise.all(draw.map((id) => image(`/api/starts/${id}/render.png${sample ? `?text=${encodeURIComponent(sample)}` : ''}`)))
      const list = r.body.map((s) => `${s.id} · ${s.use} · ${s.note} (library ${s.library}; axes ${s.axes.map((a) => a.tag).join(', ') || 'none'}; masters ${s.masters.join(', ')})`).join('\n')
      const failed = draw.filter((_, i) => !drawn[i])
      return { content: [{ type: 'text' as const, text: `${list}${failed.length ? `\nCould not draw: ${failed.join(', ')}` : ''}` }, ...drawn.flatMap((data) => (data ? [{ type: 'image' as const, data, mimeType: 'image/png' }] : []))] }
    },
  )

  server.registerTool(
    'create_project',
    {
      description: 'Create a new typeface project from a starting point and make it the active one. Existing projects are never touched: a taken name, or one held by a deleted typeface in the trash, gets a new id. Only when the designer asked for a new typeface.',
      inputSchema: z.object({ family: z.string().min(1).describe('Family name'), start: z.string().describe('Starting point id from list_starts'), brief: BriefPatch.optional().describe('What it is for, in the designer\'s words') }),
      annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
    },
    async (input: { family: string; start: string; brief?: unknown }) => {
      const r = await api<{ id: string; library?: string; meta: { family: string } }>('/api/projects', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...input, author: AUTHOR }) })
      if (!r.ok) return text(r.error, true)
      active = r.body.id
      return text(`Created and active: ${r.body.id} (${r.body.meta.family}, library ${r.body.library ?? 'sans'}). Look at it with render_specimen, then propose changes.`)
    },
  )

  for (const [name, spec] of Object.entries<ToolSpec>({ ...TOOL_SPECS, ...LETTERING_TOOL_SPECS })) {
    server.registerTool(
      name,
      {
        description: spec.mutating ? `${spec.description} (${spec.gated ? 'always a proposal for the designer' : MODE === 'auto' ? 'applies immediately' : 'creates a proposal for the designer'})` : spec.description,
        // loose: an older client may still send `projectId`
        inputSchema: spec.input.extend({ project: z.string().optional().describe('Project id (default: the active project; see list_projects / use_project)') }).loose(),
        annotations: { readOnlyHint: !spec.mutating, openWorldHint: false },
      },
      async (args: Record<string, unknown>) => {
        const { project, projectId, ...input } = args
        const target = [project, projectId].find((v): v is string => typeof v === 'string' && v.length > 0) ?? active
        return call(name, target, input)
      },
    )
  }
  return server
}

serveStdio(build)
