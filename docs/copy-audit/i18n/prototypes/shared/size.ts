/** Builds every prototype and weighs it: bun shared/size.ts. The runtime alone is the entry with six calls, less the baseline's. */
import { brotliCompressSync, gzipSync, constants } from 'node:zlib'
import { cp, rm } from 'node:fs/promises'
const root = `${import.meta.dir}/..`
const weigh = (b: Buffer | Uint8Array) => ({ raw: b.length, gzip: gzipSync(b, { level: 9 }).length, brotli: brotliCompressSync(b, { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } }).length })
const build = async (dir: string, env: Record<string, string> = {}) => {
  const p = Bun.spawnSync(['bunx', 'vite', 'build', dir], { cwd: root, env: { ...process.env, ...env, NO_COLOR: '1' }, stdout: 'pipe', stderr: 'pipe' })
  if (p.exitCode) throw new Error(`${dir}: ${p.stderr}${p.stdout}`)
  return p
}
const js = async (at: string) => Promise.all([...new Bun.Glob('**/*.js').scanSync(at)].sort().map(async (f) => ({ f, bytes: Buffer.from(await Bun.file(`${at}/${f}`).arrayBuffer()) })))
const EN = 'ZZ-sentinel-only-in-english', ES = 'ZZ-centinela-solo-en-español'
const holds = (b: Buffer) => ({ english: b.includes(EN), spanish: b.includes(ES) || b.includes('ZZ-centinela') })
const all: Record<string, unknown> = {}
const jobs: [name: string, dir: string, env?: Record<string, string>, out?: string][] = [['baseline', 'baseline'], ['typed-catalog', 'typed-catalog'], ['typed-catalog-fn', 'typed-catalog-fn'], ['i18next', 'i18next'], ['paraglide', 'paraglide'], ['paraglide-per-locale', 'paraglide', { PER_LOCALE: '1', OUT: 'dist-per-locale' }, 'dist-per-locale']]
for (const [name, dir, env, out = 'dist'] of jobs) {
  await build(dir, env)
  const files = await js(`${root}/${dir}/${out}`)
  all[name] = files.map(({ f, bytes }) => ({ file: f.replace(/-[\w-]{8}\.js$/, '.js'), ...weigh(bytes), holds: holds(bytes) }))
}
// runtime alone
const small = `${root}/.small`, runtime: Record<string, ReturnType<typeof weigh>> = {}
for (const dir of ['baseline', 'typed-catalog', 'typed-catalog-fn', 'i18next', 'paraglide']) {
  await rm(small, { recursive: true, force: true })
  await cp(`${root}/${dir}`, `${small}/${dir}`, { recursive: true, filter: (f) => !/\/dist/.test(f) })
  await cp(`${root}/shared`, `${small}/shared`, { recursive: true })
  await Bun.$`ln -s ${root}/node_modules ${small}/node_modules`.quiet()
  const f = `${small}/${dir}/src/calls.ts`, src = await Bun.file(f).text(), from = src.indexOf('export const calls = [')
  await Bun.write(f, `${src.slice(0, from)}export const calls = [\n${src.slice(from).split('\n').slice(1, 7).join('\n')}\n]\n`)
  await build(`.small/${dir}`)
  const entry = (await js(`${small}/${dir}/dist`)).filter((x) => !/locale-/.test(x.f))
  runtime[dir] = weigh(Buffer.concat(entry.map((x) => x.bytes)))
}
await rm(small, { recursive: true, force: true })
const less = Object.fromEntries(Object.entries(runtime).map(([k, v]) => [k, { raw: v.raw - runtime.baseline.raw, gzip: v.gzip - runtime.baseline.gzip, brotli: v.brotli - runtime.baseline.brotli }]))
await Bun.write(`${root}/results/size.json`, JSON.stringify({ chunks: all, runtimeOverBaseline: less }, null, 2))
for (const [k, v] of Object.entries(all)) console.log(k, (v as { file: string; raw: number; gzip: number; brotli: number; holds: unknown }[]).map((x) => `\n   ${x.file} raw ${x.raw} gzip ${x.gzip} br ${x.brotli} ${JSON.stringify(x.holds)}`).join(''))
console.log('runtime over baseline', less)
