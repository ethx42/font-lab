import type { Subprocess } from 'bun'

type Process = Subprocess<'pipe', 'pipe', 'inherit'>
/**
 * What a process that was told to end has to do it by itself, and then what it has once it is ended by force (ms).
 * `windows`: for all of it there, where each step is another program that has to start.
 */
export const GRACE = { itself: 2_000, forced: 3_000, windows: 10_000 }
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
  if (!WINDOWS) {
    const cmd = ['ps', '-A', '-o', 'pid=,ppid=,stat=,lstart=']
    return rowsOf((await run(cmd, ms)).said, /^\s*(\d+)\s+(\d+)\s+[^Z\s]\S*\s+(.+?)\s*$/)
  }
  const cmd = ['powershell', '-NoProfile', '-NonInteractive', '-Command', "Get-CimInstance Win32_Process -Property ProcessId,ParentProcessId,CreationDate | ForEach-Object { '{0} {1} {2}' -f $_.ProcessId, $_.ParentProcessId, $_.CreationDate.Ticks }"]
  return rowsOf((await run(cmd, ms)).said, /^(\d+) (\d+) (\d+)\s*$/)
}
/** Windows keeps the number of a parent that ended, and another program may have it now: a child is not older than its parent. */
const isChild = (child: Row, pid: number, since: string | undefined) => child.parent === pid && (!WINDOWS || (since !== undefined && BigInt(child.since) >= BigInt(since)))
/** Those and their descendants, each with its start. */
const withChildren = (roots: Iterable<[number, string | undefined]>, all: Rows) => {
  const found = new Map(roots)
  // a map that grows while it is read
  for (const [pid, since] of found) for (const [other, row] of all) if (!found.has(other) && isChild(row, pid, since)) found.set(other, row.since)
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
 * `taskkill` ends the whole tree, but only while the one in between is alive. So that one is never ended alone: if `taskkill` fails, or takes long,
 * the tree is still there to be looked for, and each of its processes is ended by its number. Only when there is nothing to look for, or no time left, is it told by itself.
 */
const endWindows = async (p: Process, closed: () => boolean) => {
  const end = performance.now() + GRACE.windows, left = () => Math.max(0, end - performance.now())
  if (runs(p)) {
    const cmd = ['taskkill', '/PID', String(p.pid), '/T', '/F'], since = performance.now()
    let code: number | null | undefined
    void run(cmd, GRACE.windows).then((r) => {
      code = r.code
      if (code) console.error(`[font-lab] taskkill ended with ${code} after ${Math.round(performance.now() - since)} ms`)
    })
    await until(() => closed() || !!code || code === null, GRACE.itself)
    // it says 0 once it has ended them all
    if (code === 0 && (await until(closed, GRACE.itself))) return true
  } else p.kill()
  closeInput(p)
  /** Those of the tree, by number, with their start. */
  let tree = new Map<number, string | undefined>()
  while (left() > 0) {
    if (closed() && !tree.size) return true
    if (!runs(p) && !tree.size) return until(closed, left())
    const now = await processes(left()), root = now.get(p.pid)
    if (!now.size) { await Bun.sleep(100); continue }
    if (runs(p) && root) tree.set(p.pid, root.since)
    // a number that is another program's now leads to nothing of ours
    tree = withChildren([...tree].filter(([pid, since]) => !now.has(pid) || now.get(pid)!.since === since), now)
    const here = [...tree].filter(([pid]) => now.has(pid))
    if (!here.length && closed()) return true
    here.forEach(([pid]) => signal(pid, 'SIGKILL'))
    await until(() => here.every(([pid]) => !signal(pid, 0)), Math.min(500, left()))
  }
  p.kill()
  return false
}

const ending = new Set<Process>()
// a lab that leaves without waiting tells them at least
process.on('exit', () => ending.forEach((p) => p.kill()))

/**
 * Ends a process and all that it started, and answers whether they are gone: by asking first, and by force those that do not listen. The lab goes on meanwhile.
 * `over`: its output closed. Nothing but its own descendants is touched: a number used again by another program is not one of them.
 */
export const endTree = async (p: Process, over: Promise<unknown>): Promise<boolean> => {
  let closed = false
  void Promise.allSettled([over, p.exited]).then(() => (closed = true))
  ending.add(p)
  return (WINDOWS ? endWindows : endUnix)(p, () => closed).finally(() => ending.delete(p))
}
