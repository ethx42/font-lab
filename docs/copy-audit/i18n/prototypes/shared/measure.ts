/** Cold start and cost per call in headless Chromium: CHROME=<binary> node_modules/.bin/... bun shared/measure.ts [runs] */
import { chromium } from 'playwright-core'
import { BUILDS, portOf, serveAll } from './serve'
import { readdirSync } from 'node:fs'
const root = `${import.meta.dir}/..`, runs = Number(process.argv[2] ?? 15)
const servers = serveAll()
const browser = await chromium.launch({ executablePath: process.env.CHROME, headless: true })
const stats = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b), at = (p: number) => s[Math.min(s.length - 1, Math.floor(p * s.length))]; return { median: +at(0.5).toFixed(2), min: +s[0].toFixed(2), p90: +at(0.9).toFixed(2), max: +s.at(-1)!.toFixed(2), n: s.length } }
const perLocale = (l: string) => readdirSync(`${root}/paraglide/dist-per-locale/__paraglide`).find((d) => d.startsWith(`${l}-`))!
const urlOf = (name: string, l: string) => `http://127.0.0.1:${portOf(name)}/${name === 'paraglide-per-locale' ? `__paraglide/${perLocale(l)}/` : ''}`
const NET = { loopback: null, '40 ms, 10 Mbit/s': { offline: false, latency: 40, downloadThroughput: 1.25e6, uploadThroughput: 1.25e6 } }
const CONDITIONS = [['loopback', 1], ['loopback', 4], ['40 ms, 10 Mbit/s', 1], ['40 ms, 10 Mbit/s', 4]] as const
type Load = { title: number; fcp: number; seen: { text: string; lang: string }[]; files: string[] }
const loads: Record<string, Load[]> = {}
// one load of each per round, in a new order each time, so neither the order nor a slow moment of the machine favours any
const jobs = CONDITIONS.flatMap(([net, cpu]) => BUILDS.flatMap(([name]) => (name === 'baseline' ? ['en'] : ['en', 'es']).map((l) => ({ net, cpu, name, l }))))
const shuffled = <T,>(xs: T[]) => xs.map((x) => [Math.random(), x] as const).sort((a, b) => a[0] - b[0]).map(([, x]) => x)
for (let r = 0; r <= runs; r++) for (const { net, cpu, name, l } of shuffled(jobs)) {
  const context = await browser.newContext({ locale: 'en-US' }), page = await context.newPage(), cdp = await context.newCDPSession(page)
  await page.addInitScript((v) => localStorage.setItem('locale', v), l)
  await cdp.send('Network.enable')
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true })
  if (NET[net]) await cdp.send('Network.emulateNetworkConditions', NET[net])
  if (cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu })
  await page.goto(urlOf(name, l))
  await page.waitForFunction(() => (window as any).__seen.length && performance.getEntriesByName('first-contentful-paint').length)
  await page.waitForTimeout(60)
  const load = await page.evaluate(() => ({ title: (window as any).__seen[0].at, fcp: performance.getEntriesByName('first-contentful-paint')[0].startTime, seen: (window as any).__seen.map((s: any) => ({ text: s.text, lang: s.lang })), files: performance.getEntriesByType('resource').map((e) => e.name.split('/').at(-1)!) }))
  // the first round warms the browser and is left out
  if (r) (loads[`${name} | ${l} | ${net} | ${cpu}x`] ??= []).push(load)
  await context.close()
}
const cold = Object.fromEntries(Object.entries(loads).map(([k, v]) => [k, { firstTitle: stats(v.map((x) => x.title)), fcp: stats(v.map((x) => x.fcp)), titlesSeen: [...new Set(v.map((x) => x.seen.map((s) => `${s.lang}: ${s.text}`).join(' > ')))], files: [...new Set(v.map((x) => x.files.map((f) => f.replace(/-[\w-]{8}\.js$/, '.js')).join(', ')))] }]))
const cost: Record<string, unknown> = {}
for (const [name] of BUILDS.filter(([n]) => !/no preload/.test(n))) for (const l of name === 'baseline' ? ['en'] : ['en', 'es']) {
  const context = await browser.newContext(), page = await context.newPage()
  await page.addInitScript((v) => localStorage.setItem('locale', v), l)
  await page.goto(urlOf(name, l))
  await page.waitForFunction(() => (window as any).__seen.length)
  const bench = (await page.evaluate(() => (window as any).__bench(15, 100_000))) as Record<string, number[]>
  await page.evaluate(() => (window as any).__rerender(5, 50))
  const again = (await page.evaluate(() => (window as any).__rerender(25, 50))) as number[]
  cost[`${name} | ${l}`] = { nsPerCall: Object.fromEntries(Object.entries(bench).map(([k, v]) => [k, stats(v)])), rerender200ms: stats(again) }
  await context.close()
}
await Bun.write(`${root}/results/browser.json`, JSON.stringify({ browser: browser.version(), runs, cold, cost }, null, 2))
await browser.close()
servers.forEach((s) => s.stop(true))
for (const [k, v] of Object.entries(cold)) console.log(k, 'title', v.firstTitle.median, `[${v.firstTitle.min}-${v.firstTitle.p90}]`, 'fcp', v.fcp.median, '|', v.titlesSeen.join(' || '), /loopback \| 1x/.test(k) ? `| ${v.files}` : '')
for (const [k, v] of Object.entries(cost) as any) console.log(k, Object.entries(v.nsPerCall).map(([n, s]: any) => `${n} ${s.median}`).join('  '), '| rerender', v.rerender200ms.median, `[${v.rerender200ms.min}-${v.rerender200ms.p90}]`)
