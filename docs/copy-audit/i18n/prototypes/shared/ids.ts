/** How much of the size is ids: the typed catalog as it is, and with every id cut to a few characters. bun shared/ids.ts */
import { cp, rm, symlink } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
const root = `${import.meta.dir}/..`, at = `${root}/.ids`, out: Record<string, unknown> = {}
const { messages } = await import('../typed-catalog/src/locales/locale-en.ts')
const short = new Map(Object.keys(messages).map((k, i) => [k, i.toString(36)]))
for (const cut of [false, true]) {
  await rm(at, { recursive: true, force: true })
  for (const d of ['typed-catalog', 'shared']) await cp(`${root}/${d}`, `${at}/${d}`, { recursive: true, filter: (f) => !/\/dist/.test(f) })
  await symlink(`${root}/node_modules`, `${at}/node_modules`)
  if (cut) for (const f of new Bun.Glob('typed-catalog/src/**/*.ts').scanSync(at)) { const s = await Bun.file(`${at}/${f}`).text(); await Bun.write(`${at}/${f}`, s.replace(/(["'])([a-z]+\.\w+)\1/g, (all, _, k) => (short.has(k) ? `'${short.get(k)}'` : all))) }
  const p = Bun.spawnSync(['bunx', 'vite', 'build', 'typed-catalog'], { cwd: at, stdout: 'pipe', stderr: 'pipe' })
  if (p.exitCode) throw new Error(String(p.stderr))
  const dist = `${at}/typed-catalog/dist/assets`
  let raw = 0, gzip = 0
  for (const f of new Bun.Glob('*.js').scanSync(dist)) if (!/locale-es/.test(f)) { const b = await Bun.file(`${dist}/${f}`).bytes(); raw += b.length; gzip += gzipSync(b, { level: 9 }).length }
  out[cut ? 'short ids' : 'as it is'] = { raw, gzip }
}
await rm(at, { recursive: true, force: true })
await Bun.write(`${root}/results/ids.json`, JSON.stringify(out, null, 2)); console.log(out)
