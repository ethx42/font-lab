/** Serves the production builds, brotli, no cache: bun shared/serve.ts. One port per build from 6201. */
import { brotliCompressSync } from 'node:zlib'
const root = `${import.meta.dir}/..`
export const BUILDS: [name: string, dir: string][] = [
  ['baseline', 'baseline/dist'], ['typed-catalog', 'typed-catalog/dist'], ['typed-catalog-fn', 'typed-catalog-fn/dist'], ['i18next', 'i18next/dist'], ['paraglide', 'paraglide/dist'],
  ['typed-catalog, no preload', 'typed-catalog/dist-no-preload'], ['i18next, no preload', 'i18next/dist-no-preload'], ['paraglide-per-locale', 'paraglide/dist-per-locale'],
]
export const portOf = (name: string) => 6201 + BUILDS.findIndex(([n]) => n === name)
export const serveAll = () => BUILDS.map(([, dir], i) => {
  const cache = new Map<string, Uint8Array<ArrayBuffer>>()
  return Bun.serve({ port: 6201 + i, hostname: '127.0.0.1', fetch: async (req) => {
    let path = new URL(req.url).pathname
    if (path.endsWith('/')) path += 'index.html'
    const file = Bun.file(`${root}/${dir}${path}`)
    if (!(await file.exists())) return new Response('', { status: 404 })
    if (!cache.has(path)) cache.set(path, new Uint8Array(brotliCompressSync(await file.bytes())))
    return new Response(cache.get(path), { headers: { 'content-type': file.type, 'content-encoding': 'br', 'cache-control': 'no-store' } })
  } })
})
if (import.meta.main) { serveAll(); console.log(BUILDS.map(([n]) => `${n}: http://127.0.0.1:${portOf(n)}`).join('\n')) }
