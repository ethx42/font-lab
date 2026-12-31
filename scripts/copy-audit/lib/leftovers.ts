// What a run that was killed outright (kill -9) left behind: its programs and its folders. Each run writes down its folders, and the next one clears them.
import { readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { folders } from './lab'

type Program = { pid: number; parent: number; group: number; started: string; command: string }
/** `owner`: the run itself. Numbers are used again, so it is the same one only with the same start and command. */
type Record = { owner: Program; dirs: string[] }
const NAME = /^fontlab-e2e-\d+\.json$/, OURS = /^fontlab-(audit|chrome)-\w{6}$/

// Windows has no `ps`: nothing is written down there, so nothing is cleared
const programs = (): Program[] =>
  process.platform === 'win32' ? [] : Bun.spawnSync(['ps', '-axww', '-o', 'pid=,ppid=,pgid=,lstart=,command='], { env: { ...process.env, LC_ALL: 'C', TZ: 'UTC' } }).stdout.toString().split('\n').flatMap((line) => {
    const [, pid, parent, group, started, command] = /^\s*(\d+)\s+(\d+)\s+(\d+)\s+(\w+\s+\w+\s+\d+\s+[\d:]+\s+\d+)\s+(.*)$/.exec(line) ?? []
    return command ? [{ pid: Number(pid), parent: Number(parent), group: Number(group), started: started!, command }] : []
  })

/** Writes down this process and the folders of what it starts, until it ends by itself. */
export const keepRecord = (place = tmpdir()) => {
  const owner = programs().find((p) => p.pid === process.pid), path = join(place, `fontlab-e2e-${process.pid}.json`)
  if (!owner) return
  folders.added = () => {
    // whole or not at all: this process may be killed while it writes
    writeFileSync(`${path}.new`, JSON.stringify({ owner, dirs: [...folders.all] } satisfies Record))
    renameSync(`${path}.new`, path)
  }
  folders.added()
  process.on('exit', () => [path, `${path}.new`].forEach((p) => rmSync(p, { force: true })))
}

const whole = (r: unknown): r is Record => {
  const { owner, dirs } = (r ?? {}) as Partial<Record>
  return Number.isInteger(owner?.pid) && typeof owner?.command === 'string' && !Number.isNaN(Date.parse(owner.started)) && Array.isArray(dirs) && dirs.every((d) => typeof d === 'string')
}

/** Ends and erases what runs that are gone wrote down; says what it did, and what it left because it is not certain whose it is. */
export const clearLeftovers = (place = tmpdir()): string[] =>
  readdirSync(place).filter((name) => NAME.test(name)).flatMap((name) => {
    const path = join(place, name)
    let left: unknown
    // gone since the folder was read: that run has just ended by itself
    try { left = JSON.parse(readFileSync(path, 'utf8')) } catch (e) { if ((e as { code?: string }).code === 'ENOENT') return [] }
    if (!whole(left)) return [`the record of an earlier run cannot be used, so nothing of it is touched: ${path}`]
    const all = programs(), { owner } = left
    if (!all.length || all.some((p) => p.pid === owner.pid && p.started === owner.started && p.command === owner.command)) return []
    const dirs = left.dirs.filter((d) => dirname(d) === tmpdir().replace(/\/$/, '') && OURS.test(d.split('/').at(-1)!))
    // each one leads a group of its own, was started by the run, so nobody is above it now, and says in its command a folder that only that run had
    const using = all.filter((p) => dirs.some((d) => p.command.includes(d))), found = using.filter((p) => p.pid === p.group && p.parent === 1 && Date.parse(p.started) >= Date.parse(owner.started))
    const ended = (p: Program) => found.some((f) => f.pid === p.group), others = using.filter((p) => !ended(p))
    for (const { pid } of found) try { process.kill(-pid, 'SIGKILL') } catch {}
    for (let i = 0; i < 40 && programs().some(ended); i++) Bun.sleepSync(50)
    if (others.length) return [`an earlier run was killed: its ${found.length} programs are ended, and its folders stay, because others use them: ${others.map((p) => p.pid).join(', ')}`]
    for (const dir of dirs) rmSync(dir, { recursive: true, force: true })
    rmSync(path, { force: true })
    return [`an earlier run was killed: cleared its ${found.length} programs and ${dirs.length} folders`]
  })
