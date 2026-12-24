/** Changes the language in place in the production builds and looks for text left behind: CHROME=<binary> bun shared/switch.ts */
import { chromium } from 'playwright-core'
import { portOf, serveAll } from './serve'
serveAll()
const browser = await chromium.launch({ executablePath: process.env.CHROME }), out: Record<string, unknown> = {}
for (const name of ['typed-catalog', 'typed-catalog-fn', 'i18next', 'paraglide']) {
  // the server compresses a file the first time it is asked for
  for (const f of new Bun.Glob('*.js').scanSync(`${import.meta.dir}/../${name}/dist/assets`)) await (await fetch(`http://127.0.0.1:${portOf(name)}/assets/${f}`)).arrayBuffer()
  const page = await (await browser.newContext({ locale: 'en-US' })).newPage()
  await page.goto(`http://127.0.0.1:${portOf(name)}/`)
  await page.waitForFunction(() => (window as any).__seen.length)
  const got = await page.evaluate(async () => {
    const w = window as any, texts = () => [...document.querySelectorAll('h1, button')].map((e) => e.textContent), en = texts()
    const ms: number[] = [], change = async (l: string) => { const t0 = performance.now(); await w.__switch(l); while (!document.querySelector('h1')!.textContent!.startsWith(l === 'es' ? 'Elegida' : 'Chosen')) await new Promise<void>((d) => { const c = new MessageChannel(); c.port1.onmessage = () => d(); c.port2.postMessage(0) }); return performance.now() - t0 }
    const first = await change('es'), es = texts()
    for (let i = 0; i < 20; i++) ms.push(await change(i % 2 ? 'es' : 'en'))
    ms.sort((a, b) => a - b)
    return { firstMs: +first.toFixed(1), laterMedianMs: +ms[10].toFixed(1), sameAsEnglish: es.filter((t, i) => t === en[i]).length, of: es.length, backToTheSame: texts().every((t, i) => t!.replace(/\d+/g, '') === es[i]!.replace(/\d+/g, '')) }
  })
  await page.reload(); await page.waitForFunction(() => (window as any).__seen.length)
  out[name] = { ...got, sameAsAfterReload: await page.evaluate(() => document.querySelector('h1')!.textContent) }
}
await browser.close()
await Bun.write(`${import.meta.dir}/../results/switch.json`, JSON.stringify(out, null, 2))
console.log(out)
process.exit(0)
