/**
 * Font Lab MCP server (stdio): a thin client of the lab's HTTP API, exposing the same tool registry
 * as the in-app agent. Mode/author/project come from env (see .mcp.json), never from the model.
 * stdout is the MCP channel: never console.log here.
 */
import { McpServer } from '@modelcontextprotocol/server'
import { serveStdio } from '@modelcontextprotocol/server/stdio'
import { TOOL_SPECS, z, type ToolResult } from '../../server/src/specs'

const BASE = (process.env.FONTLAB_URL ?? 'http://localhost:4317').replace(/\/$/, '')
const PROJECT = process.env.FONTLAB_PROJECT ?? 'demo'
const MODE = process.env.FONTLAB_MODE === 'auto' ? 'auto' : 'propose'
const AUTHOR = process.env.FONTLAB_AUTHOR ?? 'agent:claude-code'

const INSTRUCTIONS = `Font Lab: a parametric type design lab. The designer keeps authorship; you accelerate foundry work.
- Look before judging: call render_specimen (or generate_variations) and study the image before proposing changes to shapes, spacing or kerning, and render proposals ({"proposalId": ...}) to verify them.
- Mutating tools ${MODE === 'auto' ? 'apply immediately as new revisions (auto mode)' : 'create proposals; the designer accepts or rejects them in the dashboard'}. Give a rationale that cites what you saw.
- Default project: "${PROJECT}" (pass projectId to target another). Server: ${BASE}.`

const text = (t: string, isError = false) => ({ content: [{ type: 'text' as const, text: t }], isError })

const call = async (name: string, projectId: string, input: unknown) => {
  const res = await fetch(`${BASE}/api/tools/${name}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ projectId, input, mode: MODE, author: AUTHOR }),
  }).catch(() => null)
  if (!res) return text(`Font Lab server is not reachable at ${BASE}. Start it from the repo root with \`bun run server\` (or \`bun run dev\`).`, true)
  const body = (await res.json().catch(() => ({ error: `HTTP ${res.status}` }))) as ToolResult & { error?: string }
  if (!res.ok) return text(body.error ?? `HTTP ${res.status}`, true)
  return {
    content: [{ type: 'text' as const, text: body.text }, ...(body.images ?? []).map((i) => ({ type: 'image' as const, data: i.data, mimeType: i.mimeType }))],
  }
}

const build = () => {
  const server = new McpServer({ name: 'font-lab', version: '0.1.0' }, { instructions: INSTRUCTIONS })
  for (const [name, spec] of Object.entries(TOOL_SPECS)) {
    server.registerTool(
      name,
      {
        description: spec.mutating ? `${spec.description} (${MODE === 'auto' ? 'applies immediately' : 'creates a proposal for the designer'})` : spec.description,
        inputSchema: spec.input.extend({ projectId: z.string().optional().describe(`Project id (default "${PROJECT}")`) }),
        annotations: { readOnlyHint: !spec.mutating, openWorldHint: false },
      },
      async (args: Record<string, unknown>) => {
        const { projectId, ...input } = args
        return call(name, typeof projectId === 'string' ? projectId : PROJECT, input)
      },
    )
  }
  return server
}

serveStdio(build)
