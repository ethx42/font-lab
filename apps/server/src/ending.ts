import type { Subprocess } from 'bun'

/** What a process that was told to end has to do it by itself, and then what it has once it is ended by force (ms). */
export const GRACE = { itself: 2_000, forced: 3_000 }
const WINDOWS = process.platform === 'win32'

type Row = { parent: number; since: string }
/** Every process there is, without those that ended and wait to be collected. `since` tells one from a later one with its number. Empty if the system does not say. */
const processes = (): Map<number, Row> => {
  const cmd = ['ps', '-A', '-o', 'pid=,ppid=,stat=,lstart=']
  try {
    const { stdout } = Bun.spawnSync(cmd, { stdin: 'ignore', stderr: 'ignore', timeout: 2_000 })
    return new Map(stdout.toString().split('\n').map((l) => /^\s*(\d+)\s+(\d+)\s+(\S+)\s+(.+?)\s*$/.exec(l)).filter((m) => m && !m[3].startsWith('Z')).map((m) => [Number(m![1]), { parent: Number(m![2]), since: m![4] }]))
  } catch {
    return new Map()
  }
}
const withChildren = (roots: number[], all: Map<number, Row>) => {
  const found = new Set(roots)
  // a set that grows while it is read
  for (const pid of found) for (const [child, { parent }] of all) if (parent === pid) found.add(child)
  return found
}
const signal = (pid: number, name: 'SIGKILL' | 0) => { try { process.kill(pid, name); return true } catch (e) { return (e as { code?: string }).code === 'EPERM' } }
/** Windows ends a process with all it started only while that one is alive. */
const taskkill = (pid: number) => {
  const cmd = ['taskkill', '/PID', String(pid), '/T', '/F']
  try { Bun.spawnSync(cmd, { stdin: 'ignore', stdout: 'ignore', stderr: 'ignore', timeout: 5_000 }) } catch {}
}

/**
 * Ends a process and all that it started, and answers whether they are gone: by asking first, and by force those that do not listen.
 * What it started is looked for before it is told, because the one in between (`uv`) may go first and leave the rest without a parent.
 * `over`: its output closed. Nothing but its own descendants is touched: a number used again by another program is not one of them.
 */
export const endTree = async (p: Subprocess<'pipe', 'pipe', 'inherit'>, over: Promise<unknown>): Promise<boolean> => {
  const running = p.exitCode === null && p.signalCode === null, all = running && !WINDOWS ? processes() : new Map<number, Row>()
  let left = running && !WINDOWS ? [...withChildren([p.pid], all)].map((pid) => ({ pid, since: all.get(pid)?.since })) : []
  try {
    void Promise.resolve(p.stdin.end()).catch(() => {})
  } catch {}
  if (running && WINDOWS) taskkill(p.pid)
  p.kill()
  let closed = false
  void Promise.allSettled([over, p.exited]).then(() => (closed = true))
  const gone = async (ms: number) => {
    for (const end = performance.now() + ms; ; await Bun.sleep(5)) {
      left = left.filter(({ pid }) => signal(pid, 0))
      if (closed && !left.length) return true
      if (performance.now() > end) return false
    }
  }
  if (await gone(GRACE.itself)) return true
  const now = WINDOWS ? new Map<number, Row>() : processes()
  // the same ones, and what they started since
  if (now.size) left = left.filter(({ pid, since }) => since !== undefined && now.get(pid)?.since === since)
  else left = left.filter(({ pid }) => pid === p.pid && p.exitCode === null && p.signalCode === null)
  left = [...withChildren(left.map(({ pid }) => pid), now)].map((pid) => ({ pid, since: now.get(pid)?.since }))
  left.forEach(({ pid }) => signal(pid, 'SIGKILL'))
  if (WINDOWS && p.exitCode === null && p.signalCode === null) taskkill(p.pid)
  if (await gone(GRACE.forced)) return true
  // one that ended and that nobody collects is over too
  const last = WINDOWS ? now : processes()
  return closed && last.size > 0 && left.every(({ pid, since }) => last.get(pid)?.since !== since)
}
