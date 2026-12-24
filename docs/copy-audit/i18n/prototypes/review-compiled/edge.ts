import { chromium } from '../proto/node_modules/playwright-core'
import { build } from './build'
const root = `${process.cwd()}/study`, b = await chromium.launch({ executablePath: process.env.CHROME }), out: any = {}
for (const MODE of ['{"index":true}', '{"inline":"es"}']) for (const WORKER_PLUGIN of ['1', '0']) {
  const dist = await build(root, 'typed-compiled/edge', 'dist', { MODE, WORKER_PLUGIN }), s = Bun.serve({ port: 6302, hostname: '127.0.0.1', fetch: async (r) => { const p = new URL(r.url).pathname, f = Bun.file(`${root}/typed-compiled/edge/dist${p === '/' ? '/index.html' : p}`); return new Response(f, { headers: { 'content-type': f.type } }) } })
  const p = await b.newPage(), errors: string[] = []; p.on('pageerror', (e) => errors.push(e.message)); await p.goto('http://127.0.0.1:6302/'); await p.waitForFunction(() => (window as any).__notes, undefined, { timeout: 3000 }).catch(() => errors.push('no answer'))
  out[`${MODE} worker.plugins ${WORKER_PLUGIN}`] = { ...(await p.evaluate(() => ({ page: (window as any).__notes, worker: (window as any).__worker }))), errors, files: Object.keys(dist.chunks) }; s.stop(true); await p.close()
}
await b.close(); await Bun.write(`${root}/results/review-edge.json`, JSON.stringify(out, null, 1)); console.log(JSON.stringify(out, null, 1))
