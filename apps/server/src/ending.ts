import type { Subprocess } from 'bun'

type Process = Subprocess<'pipe', 'pipe', 'inherit'>
/** `job`: whether the system ends with it what it started; null where there is no such thing. */
export type Who = { pid: number; job: boolean | null }
/**
 * What a process that was told to end has to do it by itself, and then what it has once it is ended by force (ms).
 * `windows`: for all of it there.
 */
export const GRACE = { itself: 2_000, forced: 3_000, windows: 10_000 }
/** For the output of one that has ended to close (ms). */
const CLOSES = 100
const WINDOWS = process.platform === 'win32'

/** Another program, without stopping the lab meanwhile. `code` is null if it did not start or did not end in time. */
const run = async (cmd: string[], ms: number): Promise<{ code: number | null; said: string }> => {
  try {
    const p = Bun.spawn(cmd, { stdin: 'ignore', stdout: 'pipe', stderr: 'ignore' })
    let late: ReturnType<typeof setTimeout>
    const out = Promise.all([p.exited, new Response(p.stdout).text()]).then(([code, said]) => ({ code, said }))
    const limit = new Promise<{ code: null; said: string }>((resolve) => { late = setTimeout(() => { p.kill(9); resolve({ code: null, said: '' }) }, ms) })
    return await Promise.race([out, limit]).finally(() => clearTimeout(late))
  } catch {
    return { code: null, said: '' }
  }
}

type Row = { parent: number; since: string }
type Rows = Map<number, Row>
const rowsOf = (said: string, line: RegExp): Rows =>
  new Map(said.split('\n').map((l) => line.exec(l)).filter((m) => m !== null).map((m) => [Number(m[1]), { parent: Number(m[2]), since: m[3] }]))
/** Every process there is, without those that ended and wait to be collected. `since` tells one from a later one with its number. Empty if the system does not say. */
const processes = async (ms: number): Promise<Rows> => {
  const cmd = ['ps', '-A', '-o', 'pid=,ppid=,stat=,lstart=']
  return rowsOf((await run(cmd, ms)).said, /^\s*(\d+)\s+(\d+)\s+[^Z\s]\S*\s+(.+?)\s*$/)
}
/** What a process has of memory (bytes) and has had of the processor (s); undefined if the system does not say. */
export const usageOf = async (pid: number): Promise<{ memory: number; cpu: number } | undefined> => {
  const cmd = ['ps', '-o', 'rss=,time=', '-p', String(pid)]
  const [, kb, days, time] = /^\s*(\d+)\s+(?:(\d+)-)?([\d:.]+)\s*$/.exec((await run(cmd, GRACE.itself)).said) ?? []
  return time ? { memory: Number(kb) * 1024, cpu: Number(days ?? 0) * 86_400 + time.split(':').reduce((s, x) => s * 60 + Number(x), 0) } : undefined
}
/** Those and their descendants, each with its start. */
const withChildren = (roots: Iterable<[number, string | undefined]>, all: Rows) => {
  const found = new Map(roots)
  // a map that grows while it is read
  for (const [pid] of found) for (const [other, row] of all) if (!found.has(other) && row.parent === pid) found.set(other, row.since)
  return found
}
const signal = (pid: number, name: 'SIGKILL' | 0) => { try { process.kill(pid, name); return true } catch (e) { return (e as { code?: string }).code === 'EPERM' } }
const runs = (p: Process) => p.exitCode === null && p.signalCode === null
const closeInput = (p: Process) => {
  try {
    void Promise.resolve(p.stdin.end()).catch(() => {})
  } catch {}
}
const until = async (is: () => boolean, ms: number) => {
  for (const end = performance.now() + ms; !is(); await Bun.sleep(5)) if (performance.now() > end) return false
  return true
}

/** What it started is looked for before it is told, because the one in between (`uv`) may go first and leave the rest without a parent. */
const endUnix = async (p: Process, closed: () => boolean) => {
  const all = runs(p) ? await processes(GRACE.itself) : new Map<number, Row>()
  let left = runs(p) ? [...withChildren([[p.pid, all.get(p.pid)?.since]], all)] : []
  const gone = () => { left = left.filter(([pid]) => signal(pid, 0)); return closed() && !left.length }
  closeInput(p)
  p.kill()
  if (await until(gone, GRACE.itself)) return true
  const now = await processes(GRACE.itself)
  // the same ones, and what they started since
  left = now.size ? left.filter(([pid, since]) => since !== undefined && now.get(pid)?.since === since) : left.filter(([pid]) => pid === p.pid && runs(p))
  left = [...withChildren(left, now)]
  left.forEach(([pid]) => signal(pid, 'SIGKILL'))
  if (await until(gone, GRACE.forced)) return true
  // one that ended and that nobody collects is over too
  const last = await processes(GRACE.itself)
  return closed() && last.size > 0 && left.every(([pid, since]) => last.get(pid)?.since !== since)
}

/**
 * Whatever the worker started is in a job of the system that ends with it (`pipeline/fontlab/job.py`), so to end Python is to end it all; another Bun's children end with it in the same way.
 * `uv run` does not pass on that it is ended (0.12.18 only waits for its child), so Python says its number and is ended by it, never while that could be another's:
 * once ours in between is ended by its handle, whoever has the output open is Python, or the launcher that waits for it, and until both are gone the system gives its number to nobody.
 */
const endWindows = async (p: Process, isClosed: () => boolean, who: () => Who | undefined) => {
  const last = performance.now() + GRACE.windows - GRACE.forced
  /** Without its job nobody knows what became of what it started. */
  const all = () => isClosed() && who()?.job !== false
  closeInput(p)
  // it ends by itself, once what it started is gone. One without a number has started nothing, and will find its input closed
  if (who() && (await until(isClosed, GRACE.itself))) return all()
  p.kill('SIGKILL')
  if (!(await until(() => !runs(p), GRACE.itself))) return false
  if (await until(() => isClosed() || !!who(), last - performance.now()) && !isClosed() && !(await until(isClosed, CLOSES))) {
    signal(who()!.pid, 'SIGKILL')
    if (await until(isClosed, GRACE.forced)) await Bun.sleep(CLOSES) // the system has ended the rest with it: their numbers go a moment later
  }
  return all()
}

const ending = new Set<Process>()
// a lab that leaves without waiting tells them at least
process.on('exit', () => ending.forEach((p) => p.kill()))

/**
 * Ends a process and all that it started, and answers whether they are gone: by asking first, and by force those that do not listen. The lab goes on meanwhile.
 * `over`: its output closed. Nothing but its own descendants is touched: a number used again by another program is not one of them.
 * `who`: the process that does the work, once it has said so, when it is not `p`.
 */
export const endTree = async (p: Process, over: Promise<unknown>, who: () => Who | undefined = () => undefined): Promise<boolean> => {
  let closed = false
  void Promise.allSettled([over, p.exited]).then(() => (closed = true))
  ending.add(p)
  return (WINDOWS ? endWindows(p, () => closed, who) : endUnix(p, () => closed)).finally(() => ending.delete(p))
}
