/**
 * Print (or with --write, install) the Font Lab MCP server entry for an agent harness, with absolute paths for this machine.
 *   bun run mcp:config <harness> [--write] [--project <id>] [--mode propose|auto] [--url <lab api> [--allow-remote]]
 * stdout carries only the snippet (pipe it anywhere); notes go to stderr.
 * Entries run `bun --cwd=<repo> --no-env-file`: a bunfig.toml (preload) or .env in the harness's launch directory is never loaded.
 */
import { copyFile, mkdir } from 'node:fs/promises'
import { homedir, platform } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { isLoopback, readDotenv } from '../apps/server/src/config'

const REPO = resolve(import.meta.dir, '..')
const SCRIPT = join(REPO, 'apps/mcp/src/index.ts')
const NAME = 'font-lab'
const home = homedir()

const argv = process.argv.slice(2)
const flag = (name: string) => { const i = argv.indexOf(`--${name}`); return i >= 0 ? argv[i + 1] : undefined }
const ALIASES: Record<string, string> = { claude: 'claude-code', grok: 'cursor', 'grok-build': 'cursor', copilot: 'vscode', windsurf: 'devin', agy: 'antigravity', deepseek: 'dsh', 'deepseek-harness': 'dsh' }
const wanted = argv.find((a, i) => !a.startsWith('--') && !argv[i - 1]?.match(/^--(project|mode|url)$/))
const harness = wanted ? (ALIASES[wanted] ?? wanted) : undefined

const url = flag('url') ?? `http://127.0.0.1:${(await readDotenv(join(REPO, '.env'))).PORT ?? 4317}`
const parsed = URL.canParse(url) ? new URL(url) : undefined
const remote = !!parsed && !isLoopback(parsed.hostname)
const env = (h: string): Record<string, string> => ({
  FONTLAB_URL: url,
  ...(remote ? { FONTLAB_ALLOW_REMOTE: '1' } : {}),
  FONTLAB_PROJECT: flag('project') ?? 'demo',
  FONTLAB_MODE: flag('mode') === 'auto' ? 'auto' : 'propose',
  FONTLAB_AUTHOR: `agent:${h}`,
})
const bun = process.execPath // GUI apps often lack ~/.bun/bin on PATH
const LAUNCH = [`--cwd=${REPO}`, '--no-env-file', SCRIPT]
const stdio = (h: string, typed = true) => ({ ...(typed ? { type: 'stdio' } : {}), command: bun, args: LAUNCH, env: env(h) })
const dshHome = process.env.DSH_HOME ?? join(home, '.dsh')
const desktopConfig =
  platform() === 'darwin' ? join(home, 'Library/Application Support/Claude/claude_desktop_config.json')
  : platform() === 'win32' ? join(process.env.APPDATA ?? home, 'Claude/claude_desktop_config.json')
  : join(home, '.config/Claude/claude_desktop_config.json')

type Target = { file?: string; format: 'json' | 'toml' | 'yaml'; path?: string[]; entry: unknown; note: string }

/** Formats from each harness's docs, Dec 2026 (sources in README "Use with your agent harness"). */
const TARGETS: Record<string, () => Target> = {
  'claude-code': () => ({ format: 'json', path: [], entry: stdio('claude-code'), note: `Project scope is already committed (.mcp.json). User scope: claude mcp add-json --scope user ${NAME} '<the JSON above>'` }),
  codex: () => ({ file: join(home, '.codex/config.toml'), format: 'toml', entry: stdio('codex', false), note: 'Trusted projects also read the committed .codex/config.toml.' }),
  cursor: () => ({ file: join(home, '.cursor/mcp.json'), format: 'json', path: ['mcpServers'], entry: stdio('cursor'), note: 'Cursor / Grok Build. The repo also commits .cursor/mcp.json (project scope).' }),
  vscode: () => ({ format: 'json', path: ['mcpServers'], entry: stdio('vscode'), note: 'VS Code / Copilot read the committed root .mcp.json. For user scope, add this entry with "MCP: Add Server" or your Copilot mcp-config.json.' }),
  gemini: () => ({ file: join(home, '.gemini/settings.json'), format: 'json', path: ['mcpServers'], entry: stdio('gemini', false), note: 'The repo also commits .gemini/settings.json (project scope, reads AGENTS.md).' }),
  antigravity: () => ({ file: join(home, '.gemini/config/mcp_config.json'), format: 'json', path: ['mcpServers'], entry: stdio('antigravity', false), note: 'The repo also commits .agents/mcp_config.json (workspace scope).' }),
  opencode: () => ({ format: 'json', path: ['mcp', 'servers'], entry: { type: 'local', command: [bun, ...LAUNCH], environment: env('opencode') }, note: 'The repo also commits opencode.jsonc (project scope). For every project: opencode mcp add --global, or paste this under mcp.servers in your global config.' }),
  cline: () => ({ file: join(home, '.cline/data/settings/cline_mcp_settings.json'), format: 'json', path: ['mcpServers'], entry: stdio('cline', false), note: 'Cline has no project-level MCP config.' }),
  devin: () => ({ file: join(home, '.config/devin/mcp_config.json'), format: 'json', path: ['mcpServers'], entry: stdio('devin', false), note: 'Devin (formerly Windsurf). The repo also commits .devin/mcp_config.json (project scope).' }),
  'claude-desktop': () => ({ file: desktopConfig, format: 'json', path: ['mcpServers'], entry: stdio('claude-desktop', false), note: 'Restart Claude Desktop afterwards.' }),
  zed: () => ({ format: 'json', path: ['context_servers'], entry: stdio('zed', false), note: 'Paste under context_servers in Zed settings.json (JSONC, so it is not written automatically).' }),
  dsh: () => ({ file: join(dshHome, 'cordis.patch.yml'), format: 'yaml', entry: stdio('dsh', false), note: 'DeepSeek Harness home patch (applies to every profile). Per run instead: dsh web --patch .dsh/font-lab.patch.yml from the repo root.' }),
}

const nest = (path: string[], value: unknown): Record<string, unknown> => path.reduceRight<unknown>((acc, k) => ({ [k]: acc }), value) as Record<string, unknown>
const toml = (e: ReturnType<typeof stdio>) =>
  `[mcp_servers.${NAME}]\ncommand = ${JSON.stringify(e.command)}\nargs = ${JSON.stringify(e.args)}\nenv = { ${Object.entries(e.env).map(([k, v]) => `${k} = ${JSON.stringify(v)}`).join(', ')} }\n`
const yaml = (e: ReturnType<typeof stdio>) =>
  [
    '- insert:',
    `    - id: mcp-${NAME}`,
    "      name: '@deepseek-ai/dsh-mcp-client'",
    '      config:',
    `        serverName: ${NAME}`,
    '        transport: stdio',
    `        command: ${JSON.stringify(e.command)}`,
    `        args: [${e.args.map((a) => JSON.stringify(a)).join(', ')}]`,
    '        env:',
    ...Object.entries(e.env).map(([k, v]) => `          ${k}: ${JSON.stringify(v)}`),
  ].join('\n') + '\n'

const render = (t: Target) =>
  t.format === 'toml' ? toml(t.entry as ReturnType<typeof stdio>)
  : t.format === 'yaml' ? yaml(t.entry as ReturnType<typeof stdio>)
  : `${JSON.stringify(t.path!.length ? nest([...t.path!, NAME], t.entry) : t.entry, null, 2)}\n`

const fail = (msg: string): never => {
  console.error(msg)
  process.exit(1)
}

if (!harness || !(harness in TARGETS))
  fail(`Usage: bun run mcp:config <harness> [--write] [--project <id>] [--mode propose|auto] [--url <lab api> [--allow-remote]]\nHarnesses: ${Object.keys(TARGETS).join(', ')} (aliases: ${Object.keys(ALIASES).join(', ')})`)

if (!parsed || !['http:', 'https:'].includes(parsed.protocol)) fail(`--url must be an http(s) URL, got "${url}".`)
if (remote && !argv.includes('--allow-remote'))
  fail(`--url ${url} is not a loopback host. The lab API has no auth; add --allow-remote to write FONTLAB_ALLOW_REMOTE=1 into the entry.`)

const target = TARGETS[harness!]()
const optIn = flag('mode') === 'auto' ? '\n# --mode auto applies changes only if the server of the lab, the one that `bun run dev` starts, has FONTLAB_ALLOW_AUTO=1; without it they stay proposals. In this entry that variable does nothing.' : ''
const snippet = render(target)

if (!argv.includes('--write')) {
  process.stdout.write(snippet)
  console.error(`\n# ${harness}: ${target.note}${target.file ? `\n# User config: ${target.file} (merge it there, or rerun with --write)` : ''}${optIn}`)
  process.exit(0)
}

if (!target.file) fail(`--write is not supported for ${harness}: ${target.note}`)
const file = target.file!
const f = Bun.file(file)
const existing = (await f.exists()) ? await f.text() : ''

let next: string
if (target.format === 'json') {
  let data: Record<string, unknown>
  try {
    data = existing.trim() ? JSON.parse(existing) : {}
  } catch {
    fail(`${file} is not plain JSON (comments?). Nothing written; paste this instead:\n${snippet}`)
  }
  let node = data!
  for (const k of target.path!) node = (node[k] ??= {}) as Record<string, unknown>
  node[NAME] = target.entry
  next = `${JSON.stringify(data!, null, 2)}\n`
} else if (target.format === 'toml') {
  // replace our table if present (up to the next table header), else append
  const lines = existing.split('\n')
  const start = lines.findIndex((l) => l.trim() === `[mcp_servers.${NAME}]`)
  if (start < 0) next = `${existing}${existing && !existing.endsWith('\n') ? '\n' : ''}${existing ? '\n' : ''}${snippet}`
  else {
    const end = lines.findIndex((l, i) => i > start && /^\s*\[/.test(l) && !l.trim().startsWith(`[mcp_servers.${NAME}.`))
    next = [...lines.slice(0, start), ...snippet.trimEnd().split('\n'), ...(end < 0 ? [] : ['', ...lines.slice(end)])].join('\n').replace(/\n*$/, '\n')
  }
} else {
  if (existing.includes(`id: mcp-${NAME}`)) fail(`${file} already has an mcp-${NAME} row. Remove that block and rerun to regenerate it; nothing written.`)
  next = `${existing}${existing && !existing.endsWith('\n') ? '\n' : ''}${snippet}`
}
await mkdir(dirname(file), { recursive: true })
if (existing) await copyFile(file, `${file}.bak`)
await Bun.write(file, next)
console.error(`Wrote ${NAME} to ${file}${existing ? ` (previous version: ${file}.bak)` : ''}. ${target.note}${optIn}`)
