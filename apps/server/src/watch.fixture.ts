import { basename, dirname, join } from 'node:path'
import { disk, turns } from './disk'

type Step = { what: string; path: string; from: number; to?: number; code?: string }
const named = (path: string) => join(basename(dirname(path)), basename(path)).replaceAll('\\', '/').replace(/\.[0-9a-f]{8}\.tmp$/, '.tmp')
const ms = (n: number) => n.toFixed(0)

/**
 * For a loop that asks all the time: `while (going.on)`, until somebody calls `off`.
 * Not `let on = true`: in Bun 1.3.10, whoever makes false a variable that has only been true, after some 5 s of waiting, is not heard by a loop that is
 * compiled by then. It goes on for ever, and a test that waits for it ends without a word. A signal is asked each time.
 */
export const going = () => {
  const told = new AbortController()
  return { get on() { return !told.signal.aborted }, off: () => told.abort() }
}

/** Listens to every call the lab makes to the disk, so that a test that runs out of time says which one it was waiting for, and since when. */
export const watchDisk = () => {
  const real = { ...disk }, t0 = performance.now(), past = () => performance.now() - t0
  const pending = new Set<Step>(), writes: Step[] = [], tries = { renames: 0, refused: {} as Record<string, number> }
  const seen = async <T>(what: string, path: string, ask: () => Promise<T>): Promise<T> => {
    const step: Step = { what, path: named(path), from: past() }
    pending.add(step)
    if (what !== 'read') writes.push(step)
    try {
      return await ask()
    } catch (e: any) {
      step.code = e?.code ?? e?.name
      throw e
    } finally {
      step.to = past()
      pending.delete(step)
    }
  }
  disk.read = (path) => seen('read', path, () => real.read(path))
  disk.append = ((path: string, line: string) => seen('append', path, () => real.append(path, line))) as typeof disk.append
  disk.rename = (async (from: string, to: string) => {
    tries.renames++
    await seen('rename', to, () => real.rename(from, to)).catch((e) => { tries.refused[e.code] = (tries.refused[e.code] ?? 0) + 1; throw e })
  }) as typeof disk.rename
  disk.open = (async (path: string, ...how: [string, number?]) => {
    const f = await seen('open', path, () => real.open(path, ...how)), { writeFile, sync, close } = f
    return Object.assign(f, {
      writeFile: (text: string) => seen('write', path, () => writeFile.call(f, text)), sync: () => seen('sync', path, () => sync.call(f)), close: () => seen('close', path, () => close.call(f)),
    })
  }) as typeof disk.open
  /** What was written from one moment to another, step by step: each with what it took, and before a rename the wait for its turn. */
  const steps = (from: number, to: number) => {
    const all = writes.filter((s) => s.from >= from && s.from <= to)
    return all.map((s, i) => `${s.what === 'rename' && i ? `its turn ${ms(s.from - (all[i - 1].to ?? s.from))}, ` : ''}${s.what} ${s.path} ${s.to === undefined ? 'without an answer' : ms(s.to - s.from)}${s.code ? ` (${s.code})` : ''}`).join(', ')
  }
  const waiting = () => [
    ...[...pending].map((s) => `${s.what} ${s.path} for ${ms(past() - s.from)} ms`),
    ...(['moves', 'reads'] as const).flatMap((kind) => [...turns[kind]].map((t) => `a turn of ${kind} for ${t.paths.map(named).join(' and ')}`)),
  ]
  return { past, tries, steps, waiting, restore: () => void Object.assign(disk, real) }
}

/** `call`, or an error that names it when `left` ms go by without an answer. */
export const within = async <T>(left: number, what: string, call: Promise<T>): Promise<T> => {
  const { promise, reject } = Promise.withResolvers<never>(), timer = setTimeout(() => reject(new Error(`no answer: ${what}`)), Math.max(0, left))
  try {
    return await Promise.race([call, promise])
  } finally {
    clearTimeout(timer)
  }
}
