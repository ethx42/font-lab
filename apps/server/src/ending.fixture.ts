// Run as a program: it ends a worker of `worker-ends.test.ts` as on Windows, whatever the system. Its first argument says what is odd in it.
const [does, file, noted] = process.argv.slice(2), spawn = Bun.spawn, end = process.kill.bind(process)
Object.defineProperty(process, 'platform', { value: 'win32' })

/** What was ended, in its order: `itself`, the process that the lab started, by its handle; or another, by its number. */
const told: (string | number)[] = []
const noting = (p: { kill: (signal?: number) => void }) => { const kill = p.kill.bind(p); return Object.assign(p, { kill: (signal?: number) => { told.push('itself'); kill(signal) } }) }
process.kill = (pid, signal) => { if (signal) told.push(pid); return does !== 'is deaf' && signal ? true : end(pid, signal) }
/** One that nobody sees running, whose output breaks once it has said a number that is another's: it ends if it is told. */
const madeUp = () => {
  const { promise, resolve } = Promise.withResolvers<number>()
  const stdout = new ReadableStream({ start: (c) => { c.enqueue(new TextEncoder().encode(`{"pid": ${process.ppid}, "job": true}\n`)); setTimeout(() => c.error(new Error('broken pipe')), 20) } })
  return { stdin: { write: () => {}, flush: () => {}, end: () => {} }, stdout, exited: promise, exitCode: null, signalCode: null, kill() { Object.assign(this, { exitCode: 0 }); resolve(0) } }
}
/** One that says a number that cannot be its own, and whose output stays open for a while once it is ended. */
const wrong = (pid: number) => {
  const { promise, resolve } = Promise.withResolvers<number>()
  let c: ReadableStreamDefaultController
  const stdout = new ReadableStream({ start: (x) => { c = x; c.enqueue(new TextEncoder().encode(`{"pid": ${pid}, "job": true}\n`)) } })
  return { stdin: { write: () => {}, flush: () => {}, end: () => {} }, stdout, exited: promise, exitCode: null, signalCode: null, kill() { Object.assign(this, { exitCode: 0 }); resolve(0); setTimeout(() => c.close(), 500) } }
}
Object.assign(Bun, { spawn: (cmd: string[], opts: object) => noting(cmd[0] === 'made up' ? madeUp() : cmd[0] === 'wrong' ? wrong(Number(cmd[1])) : spawn(cmd, opts)) })

const { createWorker } = await import('./worker'), { existsSync } = await import('node:fs')
if (does === 'is not seen') {
  const w = createWorker('roto', { cmd: ['made up'] })
  await w.request('a').catch(() => {})
  console.log(JSON.stringify({ stopped: await w.stop(), told }))
  process.exit(0)
}
if (does === 'says a wrong number') {
  const stopped: boolean[] = []
  for (const pid of [0, -7, 1, process.pid]) {
    const w = createWorker('ajeno', { cmd: ['wrong', String(pid)] })
    void w.request('a').catch(() => {})
    await Bun.sleep(50)
    stopped.push(await w.stop())
  }
  console.log(JSON.stringify({ stopped, told }))
  process.exit(0)
}
const w = createWorker('ventana', { cmd: ['uv', 'run', '--quiet', 'python', '-u', file] }), order = new AbortController()
const lost = w.request('qa', { paths: ['x/a.ttf'], otsPaths: [] }, 90_000, order.signal, true).catch((e) => e)
while (!existsSync(noted)) await Bun.sleep(20)
let last = performance.now(), still = 0
const beat = () => { const now = performance.now(); still = Math.max(still, now - last); last = now }, clock = setInterval(beat, 10), t = last
order.abort()
const said = await lost
beat()
clearInterval(clock)
// before anything else ends: this program leaving would end some of them
console.log(JSON.stringify({ stopped: said === order.signal.reason, ms: Math.round(performance.now() - t), still: Math.round(still), told }))
await new Promise(() => {})
export {}
