import type { Subprocess } from 'bun'
import { PIPELINE_DIR } from './config'
import { HttpError } from './errors'

export class WorkerError extends Error {
  constructor(message: string, public trace?: string) {
    super(message)
  }
}

type Waiter = { resolve: (v: unknown) => void; reject: (e: Error) => void }
type Job = { cmd: string; payload: unknown; timeout: number; waiters: Waiter[] }
type Running = Job & { id: number; timer: ReturnType<typeof setTimeout> }

const TIMEOUTS: Record<string, number> = { ping: 30_000, compile_preview: 30_000, metrics: 30_000, build_release: 300_000, qa: 1_500_000 }

/**
 * Persistent client for `python -m fontlab.worker` (JSON lines). One request in flight at a time;
 * the rest wait in a queue. A timeout or crash kills the process, rejects that request and restarts on demand.
 */
export const createWorker = (name: string, opts: { cwd?: string; cmd?: string[] } = {}) => {
  const cmd = opts.cmd ?? ['uv', 'run', '--quiet', 'python', '-u', '-m', 'fontlab.worker']
  let proc: Subprocess<'pipe', 'pipe', 'inherit'> | null = null
  let current: Running | null = null
  let nextId = 1
  let stopped = false
  const queue: Job[] = []

  const settle = (job: Job, f: (w: Waiter) => void) => job.waiters.forEach(f)

  const fail = (err: Error) => {
    const job = current
    if (!job) return
    current = null
    clearTimeout(job.timer)
    settle(job, (w) => w.reject(err))
  }

  /**
   * The only way a process is left, whatever the reason. Closing its input is what ends the Python worker: `kill` reaches the process that was
   * started, which is `uv`, and on Windows it ends without telling Python, that would go on writing beside the next one.
   */
  const kill = () => {
    const p = proc
    proc = null
    if (!p) return
    try {
      void Promise.resolve(p.stdin.end()).catch(() => {})
    } catch {}
    p.kill()
  }

  const onLine = (line: string) => {
    let msg: { id: number; ok: boolean; result?: unknown; error?: string; trace?: string; user?: boolean; features?: object }
    try {
      msg = JSON.parse(line)
    } catch {
      return console.error(`[${name}] non-JSON output: ${line.slice(0, 200)}`)
    }
    const job = current
    if (!job || msg.id !== job.id) return
    current = null
    clearTimeout(job.timer)
    // `user`: the request's own input was rejected (e.g. feature code) with a message safe to show the client
    settle(job, (w) => (msg.ok ? w.resolve(msg.result) : w.reject(msg.user ? new HttpError(400, msg.error!, msg.features && { features: msg.features }) : new WorkerError(`${job.cmd}: ${msg.error}`, msg.trace))))
    pump()
  }

  /** Nothing more can be heard from it, though it may be alive: another takes its place now, not when the limit of its job is up. */
  const mute = async (p: NonNullable<typeof proc>) => {
    // one that is ending says why with its code
    if (proc === p && current) await Promise.race([p.exited, Bun.sleep(250)])
    if (proc !== p) return
    console.error(`[${name}] output ended`)
    fail(new WorkerError(`${name} worker stopped`))
    kill()
    if (!stopped) pump()
  }

  const start = () => {
    const p = Bun.spawn(cmd, { cwd: opts.cwd ?? PIPELINE_DIR, stdin: 'pipe', stdout: 'pipe', stderr: 'inherit' })
    proc = p
    void (async () => {
      const dec = new TextDecoder()
      let buf = ''
      try {
        for await (const chunk of p.stdout) {
          const seen = buf.length
          buf += dec.decode(chunk, { stream: true })
          for (let i = buf.indexOf('\n', seen); i >= 0; i = buf.indexOf('\n')) {
            const line = buf.slice(0, i)
            buf = buf.slice(i + 1)
            if (proc === p && line.trim()) onLine(line)
          }
        }
      } finally {
        await mute(p)
      }
    })().catch((e) => console.error(e))
    void p.exited.then((code) => {
      if (proc !== p) return
      kill()
      fail(new WorkerError(`${name} worker exited with code ${code}`))
      if (!stopped) pump()
    })
  }

  const pump = () => {
    if (current || stopped || !queue.length) return
    try {
      if (!proc) start()
    } catch (e) {
      const why = new WorkerError(`the font compiler (${name}) did not start, because "${cmd[0]}" could not be run: ${e instanceof Error ? e.message : e}`)
      return queue.splice(0).forEach((job) => settle(job, (w) => w.reject(why)))
    }
    const job = queue.shift()!
    const id = nextId++
    current = {
      ...job,
      id,
      timer: setTimeout(() => {
        if (current?.id !== id) return
        console.error(`[${name}] ${job.cmd} exceeded ${job.timeout} ms: restarting`)
        fail(new HttpError(503, `Tardó más de ${job.timeout / 1000} s y se detuvo (${name}); el laboratorio sigue en marcha. Si se repite, deshaz el último cambio de parámetros o de glifo.`))
        kill()
        pump()
      }, job.timeout),
    }
    try {
      proc!.stdin.write(JSON.stringify({ id, cmd: job.cmd, payload: job.payload }) + '\n')
      void proc!.stdin.flush()
    } catch (e) {
      fail(new WorkerError(`${name} worker write failed: ${e}`))
      kill()
      pump()
    }
  }

  const enqueue = (request: Omit<Job, 'waiters'>, signal?: AbortSignal, begun = false) =>
    new Promise<unknown>((resolve, reject) => {
      if (stopped) return reject(new WorkerError(`${name} worker stopped`))
      const job: Job = { ...request, waiters: [{ resolve, reject }] }, abandon = () => {
        const i = queue.indexOf(job)
        if (i >= 0) return queue.splice(i, 1), reject(new HttpError(503, 'Request abandoned'))
        if (!begun || current?.waiters !== job.waiters) return
        fail(new HttpError(503, 'Request abandoned'))
        kill()
        pump()
      }
      queue.push(job)
      if (signal?.aborted) return abandon()
      signal?.addEventListener('abort', abandon, { once: true })
      pump()
    })

  /** Ends the process and what it was asked; the next request starts another. */
  const rest = () => {
    queue.splice(0).forEach((j) => settle(j, (w) => w.reject(new WorkerError(`${name} worker stopped`))))
    fail(new WorkerError(`${name} worker stopped`))
    kill()
  }

  return {
    name,
    /** `signal`: whoever asked is gone; the job leaves the queue, unless it had started. With `begun` one that had is ended too, and its process with it. */
    request: async <T>(cmd: string, payload: unknown = {}, timeout = TIMEOUTS[cmd] ?? 60_000, signal?: AbortSignal, begun = false) => (await enqueue({ cmd, payload, timeout }, signal, begun)) as T,
    get busy() {
      return !!current || queue.length > 0
    },
    stop: () => {
      stopped = true
      rest()
    },
    rest,
  }
}

export type Worker = ReturnType<typeof createWorker>
