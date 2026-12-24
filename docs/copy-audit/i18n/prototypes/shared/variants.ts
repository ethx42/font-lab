/**
 * Where the first load goes with the typed catalog, in three ways of getting the English messages: CHROME=<binary> bun shared/variants.ts [runs]
 * chunk: `import()` from the entry, preloaded (typed-catalog as it is). early: the script in <head> starts the `import()` itself. entry: English is
 * inside the entry, and Spanish comes on demand.
 */
import { cp, rm, symlink } from 'node:fs/promises'
import { brotliCompressSync } from 'node:zlib'
import { chromium } from 'playwright-core'
const root = `${import.meta.dir}/..`, at = `${root}/.variants`, runs = Number(process.argv[2] ?? 15)
await rm(at, { recursive: true, force: true })
const edit = async (f: string, from: string, to: string) => { const s = await Bun.file(f).text(); if (!s.includes(from)) throw new Error(`${f}: not found: ${from}`); await Bun.write(f, s.replace(from, to)) }
const make = async (name: string, dir: string, patch: (at: string) => Promise<void> = async () => {}) => {
  const here = `${at}/${name}`
  for (const d of [dir, 'shared']) await cp(`${root}/${d}`, `${here}/${d}`, { recursive: true, filter: (f) => !/\/dist/.test(f) })
  await symlink(`${root}/node_modules`, `${here}/node_modules`)
  await patch(here)
  const p = Bun.spawnSync(['bunx', 'vite', 'build', dir], { cwd: here, stdout: 'pipe', stderr: 'pipe' })
  if (p.exitCode) throw new Error(`${name}: ${p.stderr}`)
  return { name, dist: `${here}/${dir}/dist` }
}
const builds = [
  await make('baseline', 'baseline'),
  await make('chunk', 'typed-catalog'),
  await make('early', 'typed-catalog', async (h) => {
    await edit(`${h}/shared/vite.ts`, "document.head.append(e)}", "document.head.append(e)}window.__early=${JSON.stringify(files)}[l]&&import(${JSON.stringify(files)}[l][0])")
    await edit(`${h}/typed-catalog/src/runtime.ts`, '(await load[locale]()).messages', '(await ((!current && (globalThis as any).__early) || load[locale]())).messages')
  }),
  await make('entry', 'typed-catalog', async (h) => {
    await edit(`${h}/typed-catalog/src/runtime.ts`, "import type { messages as source } from './locales/locale-en'", "import { messages as source } from './locales/locale-en'")
    await edit(`${h}/typed-catalog/src/runtime.ts`, "() => import('./locales/locale-en')", '() => ({ messages: source }) as never')
  }),
]
const servers = builds.map(({ dist }, i) => { const cache = new Map<string, Uint8Array<ArrayBuffer>>(); return Bun.serve({ port: 6241 + i, hostname: '127.0.0.1', fetch: async (req) => {
  const path = new URL(req.url).pathname, f = Bun.file(`${dist}${path === '/' ? '/index.html' : path}`)
  if (!(await f.exists())) return new Response('', { status: 404 })
  if (!cache.has(path)) cache.set(path, new Uint8Array(brotliCompressSync(await f.bytes())))
  return new Response(cache.get(path), { headers: { 'content-type': f.type, 'content-encoding': 'br', 'cache-control': 'no-store' } })
} }) })
const browser = await chromium.launch({ executablePath: process.env.CHROME }), got: Record<string, { title: number; fcp: number }[]> = {}
const jobs = builds.flatMap((b, i) => (b.name === 'baseline' ? ['en'] : ['en', 'es']).flatMap((l) => [[1, 0], [4, 0], [1, 40], [4, 40]].map(([cpu, latency]) => ({ name: b.name, port: 6241 + i, l, cpu, latency }))))
for (let r = 0; r <= runs; r++) for (const j of jobs.map((x) => [Math.random(), x] as const).sort((a, b) => a[0] - b[0]).map(([, x]) => x)) {
  const context = await browser.newContext({ locale: 'en-US' }), page = await context.newPage(), cdp = await context.newCDPSession(page)
  await page.addInitScript((v) => localStorage.setItem('locale', v), j.l)
  await cdp.send('Network.enable')
  if (j.latency) await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: j.latency, downloadThroughput: 1.25e6, uploadThroughput: 1.25e6 })
  if (j.cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: j.cpu })
  await page.goto(`http://127.0.0.1:${j.port}/`)
  await page.waitForFunction(() => (window as any).__seen.length && performance.getEntriesByName('first-contentful-paint').length)
  const x = await page.evaluate(() => ({ title: (window as any).__seen[0].at, fcp: performance.getEntriesByName('first-contentful-paint')[0].startTime }))
  if (r) (got[`${j.name} | ${j.l} | ${j.latency ? '40 ms, 10 Mbit/s' : 'loopback'} | ${j.cpu}x`] ??= []).push(x)
  await context.close()
}
await browser.close()
servers.forEach((s) => s.stop(true))
const st = (xs: number[]) => { const s = xs.sort((a, b) => a - b); return { median: +s[s.length >> 1].toFixed(1), min: +s[0].toFixed(1), max: +s.at(-1)!.toFixed(1), n: s.length } }
const out = Object.fromEntries(Object.entries(got).sort().map(([k, v]) => [k, { firstTitle: st(v.map((x) => x.title)), fcp: st(v.map((x) => x.fcp)) }]))
await Bun.write(`${root}/results/variants.json`, JSON.stringify(out, null, 2))
for (const [k, v] of Object.entries(out)) console.log(k, 'title', v.firstTitle.median, `[${v.firstTitle.min}-${v.firstTitle.max}]`, 'fcp', v.fcp.median)
await rm(at, { recursive: true, force: true })
