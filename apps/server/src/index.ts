import { createApp } from './app'
import { HOST, oldBun, PORT, READONLY } from './config'
import { HttpError } from './errors'
import { createLab } from './lab'

const old = oldBun()
if (old) console.warn(old)

const lab = createLab()
const firstTypeface = async () => {
  if (!(await lab.store.list()).length) await lab.store.create('Lab Sans', 'demo')
}
// a refusal of the lab (a folder it cannot read) is said and the server starts all the same: the typefaces can wait
if (!READONLY)
  await firstTypeface().catch((e) => {
    if (!(e instanceof HttpError)) throw e
    console.error(`[font-lab] no first typeface: ${e.message}`)
  })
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

// nobody waits for it: a release left halfway is read where it is
if (!READONLY) void lab.releaser.settle().catch((e) => console.warn(`[font-lab] releases not looked into: ${e instanceof Error ? e.message : e}`))

console.log(`Font Lab server on http://${server.hostname}:${server.port}${READONLY ? ' (solo lectura: FONTLAB_READONLY=1)' : ''}`)

let leaving = false
const shutdown = () => {
  // asked twice, it does not wait
  if (leaving) process.exit(0)
  leaving = true
  // no new work while the last one ends
  void server.stop()
  void lab.stop().finally(() => process.exit(0))
}
process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
