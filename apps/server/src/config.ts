import { join, resolve } from 'node:path'
import { packageManager } from '../../../package.json'
import { readBytes } from './disk'

export const REPO = resolve(import.meta.dir, '../../..')
export const PIPELINE_DIR = join(REPO, 'pipeline')
export const PROJECTS_DIR = process.env.FONTLAB_PROJECTS_DIR ?? join(REPO, 'projects')
export const PORT = Number(process.env.PORT ?? 4317)
/** What to say when the lab starts on a Bun older than the one it is tested on (`packageManager`, bun@x.y.z). A canary counts as the release it is named after. */
export const oldBun = (has = Bun.version, wants = packageManager.split('@')[1]) =>
  Bun.semver.order(has.split('-')[0]!, wants) < 0
    ? `[font-lab] Tu Bun es el ${has} y el laboratorio necesita el ${wants} o uno posterior: con el tuyo puede dar resultados equivocados. Actualízalo como lo instalaste («bun upgrade» si fue con el instalador de Bun, «brew upgrade bun» si fue con Homebrew) y vuelve a arrancar el laboratorio.`
    : undefined
/** The API has no auth: loopback only unless HOST says otherwise. */
export const HOST = process.env.HOST ?? '127.0.0.1'
/** Agents may apply changes directly (mode auto) only when the server opts in. Without it, a run of the app is refused and a tool leaves a proposal (runTool). */
export const ALLOW_AUTO = process.env.FONTLAB_ALLOW_AUTO === '1'
/** Public demo: every mutating route answers 403 (preview, render and read-only tools keep working). */
export const READONLY = process.env.FONTLAB_READONLY === '1'
export const MODEL = process.env.FONTLAB_MODEL ?? 'claude-opus-5-5'
/** Browser origins allowed to call the API (and to mutate): the dashboard on loopback (Vite dev 5317, preview 5318) + FONTLAB_CORS. */
export const CORS_ORIGINS = [
  ...['localhost', '127.0.0.1', '[::1]'].flatMap((host) => [5317, 5318].map((port) => `http://${host}:${port}`)),
  ...(process.env.FONTLAB_CORS?.split(',').map((o) => o.trim()).filter(Boolean) ?? []),
]

/** The repo's own .env, re-read on every call so a new key or model applies without a restart. */
export const readDotenv = async (path = join(REPO, '.env')): Promise<Record<string, string>> => {
  const bytes = await readBytes(path)
  if (!bytes) return {}
  return Object.fromEntries(
    new TextDecoder().decode(bytes).split('\n').flatMap((l) => {
      const m = l.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/)
      const raw = m?.[2].trim() ?? ''
      // quoted values are taken verbatim; unquoted ones drop a trailing " # comment"
      const value = /^(['"]).*\1$/.test(raw) ? raw.slice(1, -1) : raw.replace(/(^|\s+)#.*$/, '')
      return m && value ? [[m[1], value]] : []
    }),
  )
}

/** The Anthropic key is read from the repo's own .env only (never from the global environment). */
export const anthropicKey = async (): Promise<string | undefined> => (await readDotenv()).ANTHROPIC_API_KEY

/**
 * In-app agent providers. `anthropic` uses the Messages API; the rest speak OpenAI-style Chat Completions.
 * Auto-detection walks this list in order and picks the first provider whose key is in .env.
 */
export const PROVIDERS = {
  anthropic: { api: 'anthropic', keyEnv: 'ANTHROPIC_API_KEY', baseUrl: 'https://api.anthropic.com', model: 'claude-opus-5-5' },
  deepseek: { api: 'openai', keyEnv: 'DEEPSEEK_API_KEY', baseUrl: 'https://api.deepseek.com', model: 'deepseek-flash' },
  openai: { api: 'openai', keyEnv: 'OPENAI_API_KEY', baseUrl: 'https://api.openai.com/v1', model: 'gpt-6.3-astra' },
  openrouter: { api: 'openai', keyEnv: 'OPENROUTER_API_KEY', baseUrl: 'https://openrouter.ai/api/v1', model: '~anthropic/claude-sonnet-latest' },
  groq: { api: 'openai', keyEnv: 'GROQ_API_KEY', baseUrl: 'https://api.groq.com/openai/v1' },
  mistral: { api: 'openai', keyEnv: 'MISTRAL_API_KEY', baseUrl: 'https://api.mistral.ai/v1' },
  ollama: { api: 'openai', baseUrl: 'http://localhost:11434/v1' },
  'openai-compatible': { api: 'openai' },
} satisfies Record<string, { api: 'anthropic' | 'openai'; keyEnv?: string; baseUrl?: string; model?: string }>

export type ProviderName = keyof typeof PROVIDERS
/** A resolved provider; `error` says why the agent cannot run (missing key, model or base URL). */
export type Provider = { name: ProviderName | 'none' | 'invalid'; api: 'anthropic' | 'openai'; model?: string; baseUrl?: string; apiKey?: string; vision: boolean; error?: string }

const NO_PROVIDER = `No agent provider configured: add one key to this repo's .env (${Object.values(PROVIDERS).flatMap((p) => ('keyEnv' in p ? [p.keyEnv] : [])).join(', ')}), or set FONTLAB_PROVIDER=ollama / FONTLAB_BASE_URL for a local or other OpenAI-compatible server. Everything else works without a key, and any MCP harness can drive the lab.`

/** Loopback hosts (WHATWG-normalized `URL.hostname`): the only ones that may take plain http with a key, or serve the lab API by default. */
export const isLoopback = (hostname: string) => hostname === 'localhost' || hostname === '[::1]' || /^127\.\d+\.\d+\.\d+$/.test(hostname)
const parseUrl = (url: string) => (URL.canParse(url) ? new URL(url) : undefined)

/**
 * Keys come only from the repo's .env file (never the process environment, where a global export would look the same).
 * Each vendor key goes only to its preset's origin. FONTLAB_BASE_URL (read from .env only) alone selects openai-compatible,
 * whose only key is FONTLAB_API_KEY. Other settings (FONTLAB_PROVIDER, FONTLAB_MODEL, FONTLAB_VISION) come from .env, then the environment.
 */
export const providerFrom = (dotenv: Record<string, string>, env: Record<string, string | undefined> = {}): Provider => {
  const setting = (k: string) => dotenv[k] ?? env[k] ?? undefined
  const requested = setting('FONTLAB_PROVIDER')?.toLowerCase()
  const customUrl = dotenv.FONTLAB_BASE_URL
  const name = (requested ??
    (customUrl ? 'openai-compatible' : undefined) ??
    (Object.keys(PROVIDERS) as ProviderName[]).find((n) => { const p = PROVIDERS[n]; return 'keyEnv' in p && dotenv[p.keyEnv] })) as ProviderName | undefined
  const vision = setting('FONTLAB_VISION') !== '0'
  if (!name) return { name: 'none', api: 'anthropic', vision, error: NO_PROVIDER }
  if (!(name in PROVIDERS)) return { name: 'invalid', api: 'anthropic', vision, error: `Unknown FONTLAB_PROVIDER "${requested}" (use ${Object.keys(PROVIDERS).join(', ')}).` }
  const preset: { api: 'anthropic' | 'openai'; keyEnv?: string; baseUrl?: string; model?: string } = PROVIDERS[name]
  const model = setting('FONTLAB_MODEL') ?? preset.model
  const url = parseUrl(customUrl ?? preset.baseUrl ?? '')
  const presetOrigin = preset.baseUrl && new URL(preset.baseUrl).origin
  const apiKey = (preset.keyEnv ? dotenv[preset.keyEnv] : name === 'openai-compatible' ? dotenv.FONTLAB_API_KEY : undefined) || undefined
  const baseUrl = url?.href.replace(/\/$/, '')
  const error =
    customUrl && !url ? `FONTLAB_BASE_URL is not a valid URL: "${customUrl}".`
    : customUrl && presetOrigin && url!.origin !== presetOrigin ? `FONTLAB_BASE_URL (${url!.origin}) does not match the ${name} host (${presetOrigin}). For another server, remove FONTLAB_PROVIDER (or set it to openai-compatible) and put its key, if any, in FONTLAB_API_KEY.`
    : preset.keyEnv && !apiKey ? `In-app agent unavailable: ${preset.keyEnv} is not set in this repo's .env (copy .env.example).`
    : !url ? 'FONTLAB_BASE_URL is required for an openai-compatible provider (e.g. http://localhost:1234/v1).'
    : !['http:', 'https:'].includes(url.protocol) ? `FONTLAB_BASE_URL must be http(s): "${customUrl}".`
    : apiKey && url.protocol !== 'https:' && !isLoopback(url.hostname) ? `FONTLAB_BASE_URL must use https to send a key to a non-loopback host (${url.host}).`
    : !model ? `FONTLAB_MODEL is required for ${name}: pick a model with tool calling and image input.`
    : undefined
  return { name, api: preset.api, model, baseUrl, apiKey: error ? undefined : apiKey, vision, error }
}

export const resolveProvider = async (): Promise<Provider> => providerFrom(await readDotenv(), process.env)

const SYSTEM_SANS = ['/System/Library/Fonts/Supplemental/Arial.ttf', '/Library/Fonts/Arial.ttf', 'C:/Windows/Fonts/arial.ttf', '/usr/share/fonts/truetype/msttcorefonts/Arial.ttf']
let arialPath: Promise<string | undefined> | undefined
export const findArial = () => (arialPath ??= (async () => {
  for (const p of SYSTEM_SANS) if (await Bun.file(p).exists()) return p
})())
