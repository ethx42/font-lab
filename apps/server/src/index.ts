import { createApp } from './app'
import { HOST, oldBun, PORT, READONLY } from './config'
import { HttpError } from './errors'
import { createLab, LEAVING } from './lab'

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

/** SSE, releases, QA and what stops them can stay silent for minutes, and a drawing until its own limit (DRAW_LIMITS), whose answer has to arrive: no idle timeout on those. */
const LONG = /^\/api\/(events|projects\/[^/]+\/((release|qa)(\/stop)?|preview|render\.png)|starts\/[^/]+\/render\.png|tools\/[^/]+)$/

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

/**
 * One Ctrl-C comes in several copies: the terminal gives it to every program in front, and each `bun run` in between passes on its own. Nothing in a signal says which press it is of,
 * so what tells them apart is time: the copies are of one instant (up to 3 ms measured, also with every core busy), and no finger presses again within this (ms). It holds wherever keys are pressed by hand:
 * macOS and Linux send the copies, and Windows tells each program of a console once. Too long costs one more press; too short, a save.
 */
const ONE_PRESS = 200
let leaving = false, again = false
/** The work under way ends, and its answers leave; the pages that listen for news are let go, or they would hold the server for ever. */
const leave = async () => {
  const end = performance.now() + LEAVING.ms, answered = server.stop()
  await lab.stop()
  lab.bus.close()
  await Promise.race([answered, Bun.sleep(Math.max(0, end - performance.now()))])
}
const shutdown = () => {
  // asked twice, it does not wait
  if (again) process.exit(0)
  if (leaving) return
  leaving = true
  // two timers and not the clock: after a moment in which nothing was heard, the copies that waited are heard before the second
  setTimeout(() => setTimeout(() => (again = true), ONE_PRESS / 2), ONE_PRESS / 2)
  void leave().finally(() => process.exit(0))
}
process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
