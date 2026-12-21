import { join, resolve } from 'node:path'

export const REPO = resolve(import.meta.dir, '../../..')
export const PIPELINE_DIR = join(REPO, 'pipeline')
export const PROJECTS_DIR = process.env.FONTLAB_PROJECTS_DIR ?? join(REPO, 'projects')
export const PORT = Number(process.env.PORT ?? 4317)
/** The API has no auth: loopback only unless HOST says otherwise. */
export const HOST = process.env.HOST ?? '127.0.0.1'
/** In-app agent runs may apply changes directly (mode auto) only when the server opts in. */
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
  const file = Bun.file(path)
  if (!(await file.exists())) return {}
  return Object.fromEntries(
    (await file.text()).split('\n').flatMap((l) => {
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
  anthropic: { api: 'anthropic', keyEnv: 'ANTHROPIC_API_KEY', model: 'claude-opus-5-5' },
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

/**
 * Keys come only from the repo's .env file (never the process environment, where a global export would look the same).
 * Non-secret settings (FONTLAB_PROVIDER, FONTLAB_MODEL, FONTLAB_BASE_URL, FONTLAB_VISION) come from .env, then the environment.
 */
export const providerFrom = (dotenv: Record<string, string>, env: Record<string, string | undefined> = {}): Provider => {
  const setting = (k: string) => dotenv[k] ?? env[k] ?? undefined
  const requested = setting('FONTLAB_PROVIDER')?.toLowerCase()
  const name = (requested ??
    (Object.keys(PROVIDERS) as ProviderName[]).find((n) => { const p = PROVIDERS[n]; return 'keyEnv' in p && dotenv[p.keyEnv] }) ??
    (setting('FONTLAB_BASE_URL') ? 'openai-compatible' : undefined)) as ProviderName | undefined
  const vision = setting('FONTLAB_VISION') !== '0'
  if (!name) return { name: 'none', api: 'anthropic', vision, error: NO_PROVIDER }
  if (!(name in PROVIDERS)) return { name: 'invalid', api: 'anthropic', vision, error: `Unknown FONTLAB_PROVIDER "${requested}" (use ${Object.keys(PROVIDERS).join(', ')}).` }
  const preset: { api: 'anthropic' | 'openai'; keyEnv?: string; baseUrl?: string; model?: string } = PROVIDERS[name]
  const apiKey = (preset.keyEnv && dotenv[preset.keyEnv]) || dotenv.FONTLAB_API_KEY || undefined
  const model = setting('FONTLAB_MODEL') ?? preset.model
  const baseUrl = preset.api === 'openai' ? (setting('FONTLAB_BASE_URL') ?? preset.baseUrl)?.replace(/\/$/, '') : undefined
  const error =
    preset.keyEnv && !apiKey ? `In-app agent unavailable: ${preset.keyEnv} is not set in this repo's .env (copy .env.example).`
    : preset.api === 'openai' && !baseUrl ? 'FONTLAB_BASE_URL is required for an openai-compatible provider (e.g. http://localhost:1234/v1).'
    : !model ? `FONTLAB_MODEL is required for ${name}: pick a model with tool calling and image input.`
    : undefined
  return { name, api: preset.api, model, baseUrl, apiKey, vision, error }
}

export const resolveProvider = async (): Promise<Provider> => providerFrom(await readDotenv(), process.env)

const SYSTEM_SANS = ['/System/Library/Fonts/Supplemental/Arial.ttf', '/Library/Fonts/Arial.ttf', 'C:/Windows/Fonts/arial.ttf', '/usr/share/fonts/truetype/msttcorefonts/Arial.ttf']
let arialPath: Promise<string | undefined> | undefined
export const findArial = () => (arialPath ??= (async () => {
  for (const p of SYSTEM_SANS) if (await Bun.file(p).exists()) return p
})())
