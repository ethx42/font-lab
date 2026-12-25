/** Cold start with Vite's dev server, as the lab is run today, and a change of language in place: CHROME=<binary> bun shared/dev.ts [runs] */
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
const root = `${import.meta.dir}/..`, runs = Number(process.argv[2] ?? 10)
const browser = await chromium.launch({ executablePath: process.env.CHROME, headless: true })
const mid = (xs: number[]) => { const s = xs.sort((a, b) => a - b); return { median: +s[s.length >> 1].toFixed(1), min: +s[0].toFixed(1), max: +s.at(-1)!.toFixed(1), n: s.length } }
const out: Record<string, unknown> = {}
let port = 6221
for (const dir of ['baseline', 'typed-catalog', 'typed-catalog-fn', 'i18next', 'paraglide']) {
  const server = await createServer({ root: `${root}/${dir}`, configFile: `${root}/${dir}/vite.config.ts`, logLevel: 'error', server: { port: port++, host: '127.0.0.1', strictPort: true } })
  await server.listen()
  const url = `http://127.0.0.1:${port - 1}/`
  for (const l of dir === 'baseline' ? ['en'] : ['en', 'es']) {
    const at: number[] = [], seen = new Set<string>(); let files = 0
    for (let r = 0; r <= runs; r++) {
      const context = await browser.newContext(), page = await context.newPage()
      await page.addInitScript((v) => localStorage.setItem('locale', v), l)
      await page.goto(url)
      await page.waitForFunction(() => (window as any).__seen?.length, null, { timeout: 60_000 })
      const x = await page.evaluate(() => ({ s: (window as any).__seen, n: performance.getEntriesByType('resource').length }))
      if (r) { at.push(x.s[0].at); x.s.forEach((s: any) => seen.add(`${s.lang}: ${s.text}`)); files = x.n }
      if (r === runs && l === 'en' && dir !== 'baseline') {
        const sw = await page.evaluate(async () => { Object.assign(window, { stays: 1 }); const t0 = performance.now(); await (window as any).__switch('es'); await new Promise((d) => requestAnimationFrame(() => setTimeout(d))); return { ms: performance.now() - t0, h1: document.querySelector('h1')!.textContent, lang: document.documentElement.lang } }).catch((e) => ({ reloaded: String(e).slice(0, 80) }))
        out[`${dir} | change to Spanish, dev`] = sw
      }
      await context.close()
    }
    out[`${dir} | ${l}`] = { firstTitle: mid(at), titles: [...seen], requests: files }
  }
  await server.close()
}
await browser.close()
await Bun.write(`${root}/results/dev.json`, JSON.stringify(out, null, 2))
console.log(JSON.stringify(out, null, 1))
process.exit(0)
