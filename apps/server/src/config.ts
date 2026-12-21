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

/** The Anthropic key is read from the repo's own .env only (never from the global environment). */
export const anthropicKey = async (): Promise<string | undefined> => {
  const file = Bun.file(join(REPO, '.env'))
  if (!(await file.exists())) return undefined
  const line = (await file.text()).split('\n').find((l) => /^\s*ANTHROPIC_API_KEY\s*=/.test(l))
  const value = line?.split('=').slice(1).join('=').trim().replace(/^['"]|['"]$/g, '')
  return value || undefined
}

const SYSTEM_SANS = ['/System/Library/Fonts/Supplemental/Arial.ttf', '/Library/Fonts/Arial.ttf', 'C:/Windows/Fonts/arial.ttf', '/usr/share/fonts/truetype/msttcorefonts/Arial.ttf']
let arialPath: Promise<string | undefined> | undefined
export const findArial = () => (arialPath ??= (async () => {
  for (const p of SYSTEM_SANS) if (await Bun.file(p).exists()) return p
})())
