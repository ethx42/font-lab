import { createApp } from './app'
import { HOST, PORT, READONLY } from './config'
import { createLab } from './lab'

const lab = createLab()
if (!READONLY && !(await lab.store.list()).length) await lab.store.create('Lab Sans', 'demo')
const app = createApp(lab)

/** SSE, releases and QA can stay silent for minutes, and a drawing until its own limit (DRAW_LIMITS), whose answer has to arrive: no idle timeout on those. */
const LONG = /^\/api\/(events|projects\/[^/]+\/(release|qa|preview|render\.png)|starts\/[^/]+\/render\.png|tools\/[^/]+)$/

const server = Bun.serve({
  port: PORT,
  hostname: HOST,
  idleTimeout: 30,
  fetch: (req, srv) => {
    if (LONG.test(new URL(req.url).pathname)) srv.timeout(req, 0)
    return app.fetch(req, srv)
  },
})

console.log(`Font Lab server on http://${server.hostname}:${server.port}${READONLY ? ' (solo lectura: FONTLAB_READONLY=1)' : ''}`)

const shutdown = () => {
  lab.stop()
  process.exit(0)
}
process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
