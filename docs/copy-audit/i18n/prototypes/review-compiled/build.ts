/** Builds one variant of the typed catalog and weighs it: bun build.ts <root> <name> '<mode json>' ; prints files with raw/gzip/brotli */
import { brotliCompressSync, gzipSync } from 'node:zlib'
import { cp, rm, symlink } from 'node:fs/promises'
export const weigh = (b: Uint8Array) => ({ raw: b.length, gzip: gzipSync(b, { level: 9 }).length, brotli: brotliCompressSync(b).length })
export const files = async (dist: string) => Object.fromEntries(await Promise.all([...new Bun.Glob('**/*.js').scanSync(dist)].sort().map(async (f) => [f.split('/').at(-1)!.replace(/-[\w-]{8}\.js$/, ''), await Bun.file(`${dist}/${f}`).bytes()] as const)))
export const build = async (root: string, dir: string, out: string, env: Record<string, string> = {}) => {
  const t = performance.now(), p = Bun.spawnSync(['bunx', 'vite', 'build', dir], { cwd: root, env: { ...process.env, ...env, OUT: out }, stdout: 'pipe', stderr: 'pipe' })
  if (p.exitCode) throw new Error(`${dir} ${out}: ${p.stderr}${p.stdout}`)
  return { ms: Math.round(performance.now() - t), chunks: await files(`${root}/${dir}/${out}`) }
}
/** typed-catalog with the plugin in its config. */
export const compiledDir = async (root: string) => {
  const d = `${root}/typed-compiled`
  await rm(d, { recursive: true, force: true })
  await cp(`${root}/typed-catalog`, d, { recursive: true, filter: (f) => !/\/dist/.test(f) })
  await cp(`${import.meta.dir}/plugin.ts`, `${d}/plugin.ts`)
  await Bun.write(`${d}/vite.config.ts`, `import { config } from '../shared/vite'
import { messages } from './plugin'
import { messages as en } from './src/locales/locale-en'
import { messages as es } from './src/locales/locale-es'
process.env.RUNTIME = import.meta.dirname + '/src/runtime.ts'
export default config(import.meta.dirname, { plugins: [messages({ mode: JSON.parse(process.env.MODE!), en, all: { en, es } })] })
`)
}
