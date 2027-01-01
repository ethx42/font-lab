import type { Subprocess } from 'bun'
import { PIPELINE_DIR } from './config'
import type { Project } from '@lab/engine'
import type { Broken } from '@lab/lettering'
import { endTree, memoryOf, type Who } from './ending'
import { HttpError, abandoned, inWriting } from './errors'

export type Failed = { op: 'writing' | 'reading'; code: string; path: string }
export class WorkerError extends Error {
  /** `failed`: the operation on the disk that failed, when it was one, as the worker knows it. `unable`: the checks of a QA that could not be made. */
  constructor(message: string, public trace?: string, failed?: Failed | null, public unable?: string[]) {
    super(message)
    if (failed) Object.assign(this, { code: failed.code, [failed.op]: failed.path })
  }
}
/** It died, or cannot be heard any more, before it answered: another takes its place. One that answers with an error does so again for the same work. */
export class WorkerLost extends WorkerError {}
/** There was no memory for it in the computer, which passes: no limit of its own was reached. */
export class NoMemory extends WorkerError { constructor(cmd: string) { super(`${cmd}: MemoryError`) } }
/** It was ended because the job took more memory than its process may. */
export class OverLimit extends WorkerError { constructor(cmd: string) { super(`${cmd}: over its limit`) } }

/** The compiler does not take the feature code of the project. `below`: how many lines follow the faulty one, when it says which. */
export class FeaturesError extends HttpError {
  /** `message` is safe to show the client */
  constructor(message: string, readonly detail: string, readonly below: number | null) { super(400, message) }
  /** What is wrong in the code of the project, which goes last in what was compiled. */
  in(code: string): Broken {
    const line = this.below === null ? 0 : code.split('\n').length - this.below, glyphs = /missing from the glyph set: (.+)/.exec(this.detail)?.[1].split(' ')
    return { detail: this.detail, ...(line > 0 && { line }), ...(glyphs && { glyphs }) }
  }
}

/**
 * What is wrong with the feature code of the project when it is why the compiler did not make its font. Some code gets through the reading and breaks it later, and the compiler does not
 * say that it was the code: `problemOf` tells, and is asked only then.
 */
export const brokenBy = async (e: unknown, cmd: string, p: Project, problemOf?: (p: Project) => Promise<Broken | null>) =>
  e instanceof FeaturesError ? e.in(p.features.extra)
  : e instanceof WorkerError && !(e instanceof WorkerLost) && !('code' in e) && e.message.startsWith(`${cmd}: `) ? ((await problemOf?.(p).catch(() => null)) ?? null) : null

/** The work has no answer, and what was doing it is still there. */
const unended = (name: string) => new HttpError(503, `No se pudo detener el proceso que hacía el trabajo (${name}), y puede seguir en marcha. Si el ordenador va lento, reinícialo antes de repetirlo.`, 'still-running', { unended: true })

type Waiter = { resolve: (v: unknown) => void; reject: (e: Error) => void }
type Job = { cmd: string; payload: unknown; timeout: number; waiters: Waiter[] }
type Running = Job & { id: number; timer: ReturnType<typeof setTimeout> }

/** The line with which Python says who it is. To signal 0, or less, is to signal a whole group, and 1 is the system. */
const introduced = (line: string): Who | undefined => {
  const [, pid, job] = /^\{"pid": (\d+), "job": (true|false|null)\}\s*$/.exec(line) ?? []
  return Number.isSafeInteger(Number(pid)) && Number(pid) > 1 && Number(pid) !== process.pid ? { pid: Number(pid), job: JSON.parse(job) } : undefined
}

const WINDOWS = process.platform === 'win32'
const TIMEOUTS: Record<string, number> = { ping: 30_000, compile_preview: 30_000, check_features: 30_000, metrics: 30_000, build_release: 300_000, qa: 1_500_000 }

/**
 * Persistent client for `python -m fontlab.worker` (JSON lines). One request in flight at a time;
 * the rest wait in a queue. A timeout or crash kills the process, rejects that request and restarts on demand.
 * `most`: what one job may take of memory (bytes) before its process is ended with `OverLimit`. It has to have said who it is, so ask for a `ping` first.
 * Each job has then a process of its own, which has done no other: what one leaves behind would count against the next. Another is started at once, so that the next one seldom waits for it.
 * Windows does not tell without a cost: there it is a limit of its job, and Python says when it has nearly all of it. How long a job takes is of the computer, and no limit of the job.
 */
export const createWorker = (name: string, opts: { cwd?: string; cmd?: string[]; most?: { memory: number } } = {}) => {
  const cmd = opts.cmd ?? ['uv', 'run', '--quiet', 'python', '-u', '-m', 'fontlab.worker']
  let proc: Subprocess<'pipe', 'pipe', 'inherit'> | null = null
  /** Its output closed: Python is gone too, and not only the `uv` in between. */
  let over: Promise<void> = Promise.resolve()
  let who: () => Who | undefined = () => undefined
  let current: Running | null = null
  let nextId = 1
  let stopped = false
  const queue: Job[] = []
  /** Processes left that are not gone yet. */
  const endings = new Set<Promise<boolean>>()

  const settle = (job: Job, f: (w: Waiter) => void) => job.waiters.forEach(f)

  const fail = (err: Error) => {
    const job = current
    if (!job) return
    current = null
    clearTimeout(job.timer)
    settle(job, (w) => w.reject(err))
  }

  /** The only way a process is left, whatever the reason, with all that it started. False: some of it is still there. */
  const kill = async () => {
    const p = proc
    proc = null
    if (!p) return true
    const ending = endTree(p, over, who)
    endings.add(ending)
    const gone = await ending.finally(() => endings.delete(ending))
    if (!gone) console.error(`[${name}] process ${p.pid}, or what it started, could not be ended`)
    return gone
  }
  /** For the next job, when each has its own. */
  const renew = () => {
    void kill()
    if (!stopped) try { start() } catch {} // whoever asks next is told
  }
  /** Ends the work at hand with its process; whoever waits is told once it is gone, or that it could not be. */
  const cut = (why: Error) => {
    const job = current
    if (!job) return
    current = null
    clearTimeout(job.timer)
    void kill().then((gone) => settle(job, (w) => w.reject(gone ? why : unended(name))))
    pump()
  }

  /** It is looked at from outside: Python hears nothing while one long operation of its own lasts. Most jobs are over before the first look. */
  const watch = async (id: number, { memory }: { memory: number }) => {
    for (;;) {
      await Bun.sleep(200)
      const pid = who()?.pid
      if (current?.id !== id) return
      const used = pid && (await memoryOf(pid))
      if (current?.id !== id) return
      if (!used || used <= memory) continue
      const { cmd } = current
      console.error(`[${name}] ${cmd} took ${Math.round(used / 2 ** 20)} MB: restarting`)
      return cut(new OverLimit(cmd))
    }
  }

  const onLine = (line: string) => {
    let msg: { id: number; ok: boolean; result?: unknown; error?: string; trace?: string; features?: { detail: string; below: number | null }; disk?: Failed; memory?: boolean }
    try {
      msg = JSON.parse(line)
    } catch {
      return console.error(`[${name}] non-JSON output: ${line.slice(0, 200)}`)
    }
    const job = current
    if (!job || msg.id !== job.id) return
    if (msg.memory && opts.most) return console.error(`[${name}] ${job.cmd} took all the memory it may: restarting`), cut(new OverLimit(job.cmd))
    current = null
    clearTimeout(job.timer)
    settle(job, (w) => (msg.ok ? w.resolve(msg.result) : w.reject(msg.features ? new FeaturesError(msg.error!, msg.features.detail, msg.features.below) : msg.memory === false ? new NoMemory(job.cmd) : new WorkerError(`${job.cmd}: ${msg.error}`, msg.trace, msg.disk))))
    if (opts.most && job.cmd !== 'ping') renew()
    pump()
  }

  /** Nothing more can be heard from it, though it may be alive: another takes its place now, not when the limit of its job is up. */
  const mute = async (p: NonNullable<typeof proc>) => {
    // one that is ending says why with its code
    if (proc === p && current) await Promise.race([p.exited, Bun.sleep(250)])
    if (proc !== p) return
    console.error(`[${name}] output ended`)
    fail(new WorkerLost(`${name} worker stopped`))
    void kill()
    if (!stopped) pump()
  }

  const start = () => {
    const p = Bun.spawn(cmd, { cwd: opts.cwd ?? PIPELINE_DIR, stdin: 'pipe', stdout: 'pipe', stderr: 'inherit', ...(opts.most && { env: { ...process.env, FONTLAB_MEMORY: String(opts.most.memory) } }) })
    let said: Who | undefined
    proc = p
    who = () => said
    over = (async () => {
      const dec = new TextDecoder()
      let buf = ''
      try {
        for await (const chunk of p.stdout) {
          const seen = buf.length
          buf += dec.decode(chunk, { stream: true })
          for (let i = buf.indexOf('\n', seen); i >= 0; i = buf.indexOf('\n')) {
            const line = buf.slice(0, i)
            buf = buf.slice(i + 1)
            const me = said ? undefined : introduced(line)
            if (me) said = me
            else if (proc === p && line.trim()) onLine(line)
          }
        }
      } finally {
        await mute(p)
      }
    })().catch((e) => console.error(e))
    void p.exited.then((code) => {
      if (proc !== p) return
      void kill()
      fail(new WorkerLost(`${name} worker exited with code ${code}`))
      if (!stopped) pump()
    })
  }

  const pump = () => {
    if (current || stopped || !queue.length) return
    try {
      if (!proc) start()
    } catch (e) {
      // whoever waits is told, and nothing stays to be done by a compiler that starts later
      const why = Bun.which(cmd[0]) ? new WorkerError(`${name} worker did not start: ${e}`)
      : new HttpError(503, 'Falta uv, el programa que pone en marcha el compilador de fuentes. Instálalo (https://docs.astral.sh/uv/), ejecuta «bun run setup» y vuelve a arrancar el laboratorio.', 'not-set-up')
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
        cut(new HttpError(503, `Tardó más de ${job.timeout / 1000} s y se detuvo (${name}); el laboratorio sigue en marcha. Si se repite, deshaz el último cambio de parámetros o de glifo.`, 'timed-out'))
      }, job.timeout),
    }
    try {
      proc!.stdin.write(JSON.stringify({ id, cmd: job.cmd, payload: job.payload }) + '\n')
      void proc!.stdin.flush()
      if (opts.most && !WINDOWS) void watch(id, opts.most)
    } catch (e) {
      fail(new WorkerLost(`${name} worker write failed: ${e}`))
      void kill()
      pump()
    }
  }

  const enqueue = (request: Omit<Job, 'waiters'>, signal?: AbortSignal, ends = false) =>
    new Promise<unknown>((resolve, reject) => {
      if (stopped) return reject(new WorkerLost(`${name} worker stopped`))
      const job: Job = { ...request, waiters: [{ resolve, reject }] }, abandon = () => {
        const i = queue.indexOf(job)
        if (i >= 0) return queue.splice(i, 1), reject(ends ? signal!.reason : abandoned())
        if (!ends || current?.waiters !== job.waiters) return
        cut(signal!.reason)
      }
      queue.push(job)
      if (signal?.aborted) return abandon()
      signal?.addEventListener('abort', abandon, { once: true })
      pump()
    })

  /** Ends the process and what it was asked; the next request starts another. It answers once the process is gone, and any other that was ending. */
  const rest = () => {
    queue.splice(0).forEach((j) => settle(j, (w) => w.reject(new WorkerLost(`${name} worker stopped`))))
    fail(new WorkerLost(`${name} worker stopped`))
    void kill()
    return Promise.all(endings).then((gone) => gone.every(Boolean))
  }

  return {
    name,
    /** `signal`: whoever asked is gone; the job leaves the queue, unless it had started. With `ends` one that had is ended, and it is rejected, with the reason of the signal, once its process is gone. */
    request: async <T>(cmd: string, payload: unknown = {}, timeout = TIMEOUTS[cmd] ?? 60_000, signal?: AbortSignal, ends = false) => (await enqueue({ cmd, payload, timeout }, signal, ends).catch((e) => { if (e.writing) return inWriting(e.writing)(e); throw e })) as T,
    get busy() {
      return !!current || queue.length > 0
    },
    stop: () => {
      stopped = true
      return rest()
    },
    rest,
  }
}

export type Worker = ReturnType<typeof createWorker>
