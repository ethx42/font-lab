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

  const kill = () => {
    const p = proc
    proc = null
    p?.kill()
  }

  const onLine = (line: string) => {
    let msg: { id: number; ok: boolean; result?: unknown; error?: string; trace?: string; user?: boolean }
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
    settle(job, (w) => (msg.ok ? w.resolve(msg.result) : w.reject(msg.user ? new HttpError(400, msg.error!) : new WorkerError(`${job.cmd}: ${msg.error}`, msg.trace))))
    pump()
  }

  const start = () => {
    const p = Bun.spawn(cmd, { cwd: opts.cwd ?? PIPELINE_DIR, stdin: 'pipe', stdout: 'pipe', stderr: 'inherit' })
    proc = p
    void (async () => {
      const dec = new TextDecoder()
      let buf = ''
      for await (const chunk of p.stdout) {
        buf += dec.decode(chunk, { stream: true })
        for (let i = buf.indexOf('\n'); i >= 0; i = buf.indexOf('\n')) {
          const line = buf.slice(0, i)
          buf = buf.slice(i + 1)
          if (proc === p && line.trim()) onLine(line)
        }
      }
    })()
    void p.exited.then((code) => {
      if (proc !== p) return
      proc = null
      fail(new WorkerError(`${name} worker exited with code ${code}`))
      if (!stopped) pump()
    })
  }

  const pump = () => {
    if (current || stopped || !queue.length) return
    if (!proc) start()
    const job = queue.shift()!
    const id = nextId++
    current = {
      ...job,
      id,
      timer: setTimeout(() => {
        if (current?.id !== id) return
        fail(new WorkerError(`${name} worker timeout: ${job.cmd} exceeded ${job.timeout} ms (restarting)`))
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

  const enqueue = (job: Omit<Job, 'waiters'>) =>
    new Promise<unknown>((resolve, reject) => {
      if (stopped) return reject(new WorkerError(`${name} worker stopped`))
      queue.push({ ...job, waiters: [{ resolve, reject }] })
      pump()
    })

  return {
    name,
    request: async <T>(cmd: string, payload: unknown = {}, timeout = TIMEOUTS[cmd] ?? 60_000) => (await enqueue({ cmd, payload, timeout })) as T,
    get busy() {
      return !!current || queue.length > 0
    },
    stop: () => {
      stopped = true
      queue.splice(0).forEach((j) => settle(j, (w) => w.reject(new WorkerError(`${name} worker stopped`))))
      fail(new WorkerError(`${name} worker stopped`))
      kill()
    },
  }
}

export type Worker = ReturnType<typeof createWorker>
