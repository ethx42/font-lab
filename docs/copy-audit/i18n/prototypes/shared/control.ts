/**
 * Everything against the control `hardcoded`, in one run and in random order: CHROME=<binary> bun shared/control.ts [runs]
 * The control is served twice, as two builds that are the same: what differs between them is noise.
 */
import { cp, rm, symlink } from 'node:fs/promises'
import { readdirSync } from 'node:fs'
import { brotliCompressSync, gzipSync } from 'node:zlib'
import { chromium } from 'playwright-core'
const root = `${import.meta.dir}/..`, at = `${root}/.control`, runs = Number(process.argv[2] ?? 20)
await rm(at, { recursive: true, force: true })
const edit = async (f: string, from: string, to: string) => { const s = await Bun.file(f).text(); if (!s.includes(from)) throw new Error(`${f}: not found: ${from}`); await Bun.write(f, s.replace(from, to)) }
const make = async (name: string, dir: string, langs: string[], patch: (h: string) => Promise<void> = async () => {}, env: Record<string, string> = {}) => {
  const here = `${at}/${name.replace(/\W+/g, '-')}`
  for (const d of [dir, 'shared']) await cp(`${root}/${d}`, `${here}/${d}`, { recursive: true, filter: (f) => !/\/dist/.test(f) })
  await symlink(`${root}/node_modules`, `${here}/node_modules`)
  await patch(here)
  const p = Bun.spawnSync(['bunx', 'vite', 'build', dir], { cwd: here, env: { ...process.env, ...env }, stdout: 'pipe', stderr: 'pipe' })
  if (p.exitCode) throw new Error(`${name}: ${p.stderr}`)
  const dist = `${here}/${dir}/dist`
  return { name, dist, langs, at: (l: string) => (env.PER_LOCALE ? `/__paraglide/${readdirSync(`${dist}/__paraglide`).find((d) => d.startsWith(`${l}-`))}/` : '/') }
}
const early = async (h: string) => {
  await edit(`${h}/shared/vite.ts`, 'document.head.append(e)}', 'document.head.append(e)}window.__early=${JSON.stringify(files)}[l]&&import(${JSON.stringify(files)}[l][0])')
  await edit(`${h}/typed-catalog/src/runtime.ts`, '(await load[locale]()).messages', '(await ((!current && (globalThis as any).__early) || load[locale]())).messages')
}
const both = ['en', 'es']
const builds = [
  await make('control', 'hardcoded', ['es']), await make('control again', 'hardcoded', ['es']), await make('inline English', 'baseline', ['en']),
  await make('typed: chunk, modulepreload', 'typed-catalog', both),
  await make('typed: chunk, early import', 'typed-catalog', both, early),
  await make('typed: early import, no NumberFormat', 'typed-catalog', both, async (h) => { await early(h); await edit(`${h}/typed-catalog/src/format.ts`, ', numbers = new Intl.NumberFormat(locale)', ', numbers = { format: String }') }),
  await make('typed: English in the entry', 'typed-catalog', both, async (h) => {
    await edit(`${h}/typed-catalog/src/runtime.ts`, "import type { messages as source } from './locales/locale-en'", "import { messages as source } from './locales/locale-en'")
    await edit(`${h}/typed-catalog/src/runtime.ts`, "() => import('./locales/locale-en')", '() => ({ messages: source }) as never')
  }),
  await make('typed-fn: chunk, modulepreload', 'typed-catalog-fn', both), await make('i18next: chunk, modulepreload', 'i18next', both),
  await make('paraglide', 'paraglide', both), await make('paraglide per-locale', 'paraglide', both, undefined, { PER_LOCALE: '1' }),
]
const PORT = 6261
const servers = builds.map(({ dist }, i) => { const cache = new Map<string, Uint8Array<ArrayBuffer>>(); return Bun.serve({ port: PORT + i, hostname: '127.0.0.1', fetch: async (req) => {
  let path = new URL(req.url).pathname
  if (path.endsWith('/')) path += 'index.html'
  const f = Bun.file(`${dist}${path}`)
  if (!(await f.exists())) return new Response('', { status: 404 })
  if (!cache.has(path)) cache.set(path, new Uint8Array(brotliCompressSync(await f.bytes())))
  return new Response(cache.get(path), { headers: { 'content-type': f.type, 'content-encoding': 'br', 'cache-control': 'no-store' } })
} }) })
const shuffled = <T,>(xs: T[]) => xs.map((x) => [Math.random(), x] as const).sort((a, b) => a[0] - b[0]).map(([, x]) => x)
const browser = await chromium.launch({ executablePath: process.env.CHROME })
const open = async (i: number, l: string, cpu = 1, latency = 0) => {
  const context = await browser.newContext({ locale: 'en-US' }), page = await context.newPage(), cdp = await context.newCDPSession(page)
  await page.addInitScript((v) => localStorage.setItem('locale', v), l)
  await cdp.send('Network.enable')
  if (latency) await cdp.send('Network.emulateNetworkConditions', { offline: false, latency, downloadThroughput: 1.25e6, uploadThroughput: 1.25e6 })
  if (cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu })
  await page.goto(`http://127.0.0.1:${PORT + i}${builds[i].at(l)}`)
  await page.waitForFunction(() => (window as any).__seen.length && performance.getEntriesByName('first-contentful-paint').length)
  return { context, page }
}
const samples: Record<string, { title: number[]; fcp: number[] }> = {}, titles = new Set<string>(), first: Record<string, { files: string[]; transferBrotli: number }> = {}
const CONDITIONS = { 'loopback, 1x': [1, 0], 'loopback, 4x': [4, 0], '40 ms, 1x': [1, 40], '40 ms, 4x': [4, 40] } as const
const jobs = builds.flatMap((b, i) => b.langs.flatMap((l) => Object.entries(CONDITIONS).map(([c, [cpu, latency]]) => ({ i, l, c, cpu, latency }))))
for (let r = 0; r <= runs; r++) for (const j of shuffled(jobs)) {
  const { context, page } = await open(j.i, j.l, j.cpu, j.latency)
  const x = await page.evaluate(() => ({ seen: (window as any).__seen, fcp: performance.getEntriesByName('first-contentful-paint')[0].startTime, files: performance.getEntriesByType('resource').map((e) => [e.name.split('/').at(-1), (e as PerformanceResourceTiming).encodedBodySize] as const), html: (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming).encodedBodySize }))
  if (r) {
    const s = (samples[`${builds[j.i].name} | ${j.l} | ${j.c}`] ??= { title: [], fcp: [] })
    s.title.push(+x.seen[0].at.toFixed(1)); s.fcp.push(+x.fcp.toFixed(1)); titles.add(x.seen.map((t: any) => `${t.lang}: ${t.text}`).join(' > '))
    first[`${builds[j.i].name} | ${j.l}`] = { files: x.files.map(([f]) => String(f).replace(/-[\w-]{8}\.js$/, '.js')), transferBrotli: x.html + x.files.reduce((n, [, b]) => n + b, 0) }
  }
  await context.close()
}
const rerender: Record<string, number[]> = {}
for (let r = 0; r < 8; r++) for (const { i, l } of shuffled(builds.flatMap((b, i) => b.langs.map((l) => ({ i, l }))))) {
  const { context, page } = await open(i, l)
  await page.evaluate(() => (window as any).__rerender(5, 50))
  ;(rerender[`${builds[i].name} | ${l}`] ??= []).push(...(await page.evaluate(() => (window as any).__rerender(5, 100)) as number[]).map((x) => +x.toFixed(4)))
  await context.close()
}
await browser.close()
servers.forEach((s) => s.stop(true))
// bytes: the entry with all it imports at once, and all that a first visit loads
const size = (bs: Buffer[]) => ({ raw: bs.reduce((n, b) => n + b.length, 0), gzip: bs.reduce((n, b) => n + gzipSync(b, { level: 9 }).length, 0), brotli: bs.reduce((n, b) => n + brotliCompressSync(b).length, 0) })
const bytes: Record<string, unknown> = {}
for (const b of builds) for (const l of b.langs) {
  const dir = `${b.dist}${b.at(l)}assets`, all = await Promise.all(readdirSync(dir).filter((f) => f.endsWith('.js')).map(async (f) => ({ f, b: Buffer.from(await Bun.file(`${dir}/${f}`).arrayBuffer()) })))
  const loaded = first[`${b.name} | ${l}`].files, name = (f: string) => f.replace(/-[\w-]{8}\.js$/, '.js')
  bytes[`${b.name} | ${l}`] = { entry: size(all.filter((x) => /^index-/.test(x.f)).map((x) => x.b)), firstVisitJs: size(all.filter((x) => loaded.includes(name(x.f))).map((x) => x.b)), firstVisitTransferBrotli: first[`${b.name} | ${l}`].transferBrotli, files: loaded, spanishInEntry: all.some((x) => /^index-/.test(x.f) && x.b.includes('ZZ-centinela')), englishInEntry: all.some((x) => /^index-/.test(x.f) && x.b.includes('ZZ-sentinel')) }
}
await rm(at, { recursive: true, force: true })
// difference of medians with a 95 % bootstrap interval
const med = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b), h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2 }
const spread = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b), q = (p: number) => s[Math.floor(p * (s.length - 1))]; return { median: +med(s).toFixed(3), p10: +q(0.1).toFixed(3), p90: +q(0.9).toFixed(3), min: s[0], max: s.at(-1), n: s.length } }
const diff = (xs: number[], ys: number[]) => { const pick = (v: number[]) => med(v.map(() => v[Math.floor(Math.random() * v.length)])), d = Array.from({ length: 4000 }, () => pick(xs) - pick(ys)).sort((a, b) => a - b); return { ms: +(med(xs) - med(ys)).toFixed(3), low: +d[100].toFixed(3), high: +d[3899].toFixed(3) } }
const start = Object.fromEntries(Object.entries(samples).map(([k, v]) => { const c = samples[`control | es | ${k.split(' | ')[2]}`]; return [k, { title: spread(v.title), titleLessControl: diff(v.title, c.title), fcp: spread(v.fcp), fcpLessControl: diff(v.fcp, c.fcp) }] }))
const again = Object.fromEntries(Object.entries(rerender).map(([k, v]) => [k, { ms: spread(v), lessControl: diff(v, rerender['control | es']) }]))
await Bun.write(`${root}/results/control.json`, JSON.stringify({ runs, titlesSeen: [...titles], bytes, start, rerender200: again, samples }, null, 1))
console.log([...titles]); console.log(JSON.stringify(bytes))
for (const [k, v] of Object.entries(start)) console.log(k, 'title', v.title.median, `[${v.title.p10}-${v.title.p90}]`, 'diff', Object.values(v.titleLessControl).join(' / '), 'fcp', Object.values(v.fcpLessControl).join(' / '))
for (const [k, v] of Object.entries(again)) console.log(k, v.ms.median, Object.values(v.lessControl).join(' / '))
console.log('FINISHED')
