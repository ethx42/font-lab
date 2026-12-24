/** Which plural forms the engines really return: CHROMES="<binary>,<binary>" bun shared/plurals.ts */
import { chromium } from 'playwright-core'
const ask = () => Object.fromEntries(['es', 'en', 'pl', 'ja'].map((l) => { const r = new Intl.PluralRules(l); return [l, { categories: r.resolvedOptions().pluralCategories, ...Object.fromEntries([0, 1, 2, 1000, 1_000_000, 1_500_000, 2_000_000, 1.5].map((n) => [n, r.select(n)])) }] }))
const out: Record<string, unknown> = { [`Bun ${Bun.version}`]: ask() }
for (const executablePath of process.env.CHROMES!.split(',')) {
  const b = await chromium.launch({ executablePath, headless: true }), p = await b.newPage()
  out[`${/headless/i.test(executablePath) ? 'Headless Chromium' : 'Google Chrome'} ${b.version()}`] = await p.evaluate(ask)
  await b.close()
}
await Bun.write(`${import.meta.dir}/../results/plurals.json`, JSON.stringify(out, null, 2))
for (const [k, v] of Object.entries(out)) console.log(k, JSON.stringify(v))
