// Run as a program: it ends the worker of `worker-ends.test.ts` as on Windows, whatever the system, with a `taskkill` that does what its first argument says.
const [does, file, noted] = process.argv.slice(2), real = { platform: process.platform, spawn: Bun.spawn, spawnSync: Bun.spawnSync }
Object.defineProperty(process, 'platform', { value: 'win32' })

/** The list of processes as PowerShell gives it, where there is none: the start in ms. */
const LIST = `const { stdout } = Bun.spawnSync(['ps', '-A', '-o', 'pid=,ppid=,lstart=']); for (const l of stdout.toString().split('\\n')) { const m = /^\\s*(\\d+)\\s+(\\d+)\\s+(.+)$/.exec(l); if (m) console.log(m[1], m[2], Date.parse(m[3])) }`
const instead = (cmd: string[]) =>
  cmd[0] === 'taskkill' ? [process.execPath, '-e', does === 'does not end' ? 'setTimeout(() => {}, 60000)' : 'process.exit(1)']
  : cmd[0] !== 'powershell' ? cmd
  : does === 'fails, as the list does' ? [process.execPath, '-e', 'process.exit(1)']
  : real.platform === 'win32' ? cmd : [process.execPath, '-e', LIST]
/** When the worker's own process was told to end, by its handle (ms since the order). */
const told: number[] = []
let t = 0
const noting = (p: { kill: (signal?: number) => void }) => { const kill = p.kill.bind(p); return Object.assign(p, { kill: (signal?: number) => { told.push(Math.round(performance.now() - t)); kill(signal) } }) }
/** One that nobody sees running, whose output breaks: it ends if it is told. */
const madeUp = () => {
  const { promise, resolve } = Promise.withResolvers<number>()
  return { stdin: { write: () => {}, flush: () => {} }, stdout: new ReadableStream({ start: (c) => void setTimeout(() => c.error(new Error('broken pipe')), 20) }), exited: promise, kill: () => resolve(0) }
}
Object.assign(Bun, { spawn: (cmd: string[], opts: object) => cmd[0] === 'made up' ? noting(madeUp()) : cmd[0] === 'uv' ? noting(real.spawn(cmd, opts)) : real.spawn(instead(cmd), opts), spawnSync: (cmd: string[], opts: object) => real.spawnSync(instead(cmd), opts) })

const { createWorker } = await import('./worker'), { existsSync } = await import('node:fs')
if (does === 'is not seen') {
  const w = createWorker('roto', { cmd: ['made up'] })
  t = performance.now()
  await w.request('a').catch(() => {})
  const stopped = await w.stop()
  console.log(JSON.stringify({ stopped, told: told.length }))
  process.exit(0)
}
const w = createWorker('ventana', { cmd: ['uv', 'run', '--quiet', 'python', '-u', file] }), order = new AbortController()
await w.request('ping')
const lost = w.request('qa', { paths: ['x/a.ttf'], otsPaths: [] }, 90_000, order.signal, true).catch((e) => e)
while (!existsSync(noted)) await Bun.sleep(20)
let last = performance.now(), still = 0
const beat = () => { const now = performance.now(); still = Math.max(still, now - last); last = now }, clock = setInterval(beat, 10)
t = performance.now()
order.abort()
const said = await lost
beat()
clearInterval(clock)
// before anything else ends: this program leaving would end some of them
console.log(JSON.stringify({ stopped: said === order.signal.reason, ms: Math.round(performance.now() - t), still: Math.round(still), told }))
await new Promise(() => {})
export {}
