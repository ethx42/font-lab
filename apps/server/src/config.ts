import { join, resolve } from 'node:path'

export const REPO = resolve(import.meta.dir, '../../..')
export const PIPELINE_DIR = join(REPO, 'pipeline')
export const PROJECTS_DIR = process.env.FONTLAB_PROJECTS_DIR ?? join(REPO, 'projects')
export const PORT = Number(process.env.PORT ?? 4317)
/** Public demo: every mutating route answers 403 (preview, render and read-only tools keep working). */
export const READONLY = process.env.FONTLAB_READONLY === '1'
export const MODEL = process.env.FONTLAB_MODEL ?? 'claude-opus-5-5'
export const CORS_ORIGINS = ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:5317', 'http://127.0.0.1:5317', ...(process.env.FONTLAB_CORS?.split(',') ?? [])]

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
