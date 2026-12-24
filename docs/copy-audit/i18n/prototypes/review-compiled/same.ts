/** Every compiled variant writes the same 1,600+ sentences as the study's run-time formatter, and shows one heading only: CHROME=.. bun same.ts <root> */
import { chromium } from '../proto/node_modules/playwright-core'
import { brotliCompressSync } from 'node:zlib'
const root = `${process.cwd()}/${process.argv[2]}`, browser = await chromium.launch({ executablePath: process.env.CHROME })
export const serve = (dist: string, port: number) => { const c = new Map<string, Uint8Array<ArrayBuffer>>(); return Bun.serve({ port, hostname: '127.0.0.1', fetch: async (r) => { let p = new URL(r.url).pathname; if (p.endsWith('/')) p += 'index.html'; const f = Bun.file(dist + p); if (!(await f.exists())) return new Response('', { status: 404 }); if (!c.has(p)) c.set(p, new Uint8Array(brotliCompressSync(await f.bytes()))); return new Response(c.get(p), { headers: { 'content-type': f.type, 'content-encoding': 'br', 'cache-control': 'no-store' } }) } }) }
const builds: [string, string, string[]][] = [['study', 'typed-catalog/dist', ['es', 'en']], ['index', 'typed-compiled/dist-index', ['es', 'en']], ['inline es', 'typed-compiled/dist-inline-es', ['es']], ['inline en', 'typed-compiled/dist-inline-en', ['en']], ['exports', 'exports/dist', ['es', 'en']], ['exports build es', 'exports/dist-es', ['es']]]
const reference: Record<string, string[]> = {}
for (const [name, dir, langs] of builds) { const s = serve(`${root}/${dir}`, 6301); for (const l of langs) {
  const c = await browser.newContext({ locale: 'en-US' }), p = await c.newPage(), errors: string[] = []; p.on('pageerror', (e) => errors.push(e.message))
  await p.addInitScript((v) => localStorage.setItem('locale', v), l); await p.goto('http://127.0.0.1:6301/'); await p.waitForFunction(() => (window as any).__seen.length, undefined, { timeout: 5000 }).catch(() => {})
  const x = await p.evaluate(() => ({ all: (window as any).__all?.() as string[], seen: (window as any).__seen, files: performance.getEntriesByType('resource').map((e) => e.name.split('/').at(-1)) }))
  reference[l] ??= x.all
  const off = x.all?.map((t, i) => [t, reference[l][i]]).filter(([a, b]) => a !== b) ?? ['nothing drawn']
  console.log(name, l, 'texts', x.all?.length, 'different', off.length, JSON.stringify(off.slice(0, 2)), 'headings', x.seen.map((t: any) => `${t.lang}:${t.text}`).join(' > '), x.files.join(' '), errors.join('; ')); await c.close()
} s.stop(true) }
await browser.close()
