/** What the first use of `Intl` costs in a new page: CHROME=<binary> bun shared/intl-cost.ts */
import { chromium } from 'playwright-core'
const s = Bun.serve({ port: 6251, hostname: '127.0.0.1', fetch: () => new Response('<!doctype html>', { headers: { 'content-type': 'text/html' } }) })
const out: Record<string, number[]> = {}
for (let r = 0; r < 15; r++) for (const rate of [1, 4]) {
  const b = await chromium.launch({ executablePath: process.env.CHROME }), page = await b.newPage(), cdp = await page.context().newCDPSession(page)
  await cdp.send('Emulation.setCPUThrottlingRate', { rate })
  await page.goto('http://127.0.0.1:6251/')
  const x = await page.evaluate(() => { const t = (f: () => unknown) => { const a = performance.now(); f(); return performance.now() - a }; return { pluralRules: t(() => new Intl.PluralRules('en').select(3)), numberFormat: t(() => new Intl.NumberFormat('en').format(1404)), again: t(() => { new Intl.PluralRules('en').select(3); new Intl.NumberFormat('en').format(1404) }) } })
  for (const [k, v] of Object.entries(x)) (out[`${k} | ${rate}x`] ??= []).push(v)
  await b.close()
}
s.stop(true)
const st = Object.fromEntries(Object.entries(out).map(([k, v]) => { v.sort((a, b) => a - b); return [k, { medianMs: +v[7].toFixed(2), minMs: +v[0].toFixed(2), maxMs: +v[14].toFixed(2), n: 15 }] }))
await Bun.write(`${import.meta.dir}/../results/intl.json`, JSON.stringify(st, null, 2)); console.log(st)
