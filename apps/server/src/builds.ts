import { basename, dirname, join } from 'node:path'
import { aside, changed, erase, flush, flushFile, listed, makeFolder, readBytes, refuses, sizeOf, there } from './disk'
import { HttpError, notFound } from './errors'
import { tryLock, waitLock, type FileLock } from './file-lock'
import { move } from './trash'

/**
 * A release is made beside the one there is, in build.next-…, and takes its place whole: build → build.prev, build.next-… → build, and build.prev goes.
 * A cut between the first two leaves the old one in build.prev, where it is read until `settle` puts it back.
 */

/** One at a time in the build folder, and only for a moment: to export, or to change the release. */
const SHORT = '.build.lock'
/** Held for as long as a release is being made or checked: while it is, what is in build.next-… belongs to someone alive. */
const LONG = '.release.lock'
/** Held while a damaged document of the typeface is repaired: the next one to try finds it whole. */
const MEND = '.repair.lock'

/** How work is stopped: from `signal` on nobody waits for the disk, and `later` keeps count of the call that was under way, which nothing can cut. */
export type Leave = { signal: AbortSignal; later: Later }
/** Who keeps count of what is under way and nobody waits for, so that a lab that stops does. */
type Later = (run: Promise<unknown>) => unknown
/** One call to the disk that changes nothing anybody reads. Once stopped it does not begin; if it had, it ends behind. */
const soon = async <T>(call: () => Promise<T>, leave?: Leave): Promise<T> => {
  if (!leave) return call()
  const { signal, later } = leave
  signal.throwIfAborted()
  const { promise, resolve, reject } = Promise.withResolvers<T>(), run = call()
  const left = () => { later(run.then(() => {}, () => {})); reject(signal.reason) }
  signal.addEventListener('abort', left, { once: true })
  run.then(resolve, reject).finally(() => signal.removeEventListener('abort', left))
  return promise
}
/** Work that waits for something before it calls `begin`. Stopped by then it never begins, and nobody waits for what it waited for; from then on its end is its own. */
export const unlessBegun = <T>(signal: AbortSignal | undefined, start: (begin: <R>(fn: () => Promise<R>) => Promise<R>) => Promise<T>) => new Promise<T>((resolve, reject) => {
  let begun = false
  const stopped = () => { if (!begun) reject(signal!.reason) }
  signal?.addEventListener('abort', stopped, { once: true })
  start(async (fn) => { signal?.throwIfAborted(); begun = true; return fn() }).then(resolve, reject).finally(() => signal?.removeEventListener('abort', stopped))
  if (signal?.aborted) stopped()
})

type Kind = typeof SHORT | typeof LONG | typeof MEND
/** Beside the typefaces and never inside one: Windows does not move a folder with a file open in it, so whoever deletes one could not hold its lock until it is gone. */
export const lockOf = (dir: string, kind: Kind) => join(dirname(dir), '.locks', `${basename(dir)}${kind}`)
const waitTurn = async (dir: string, kind: Kind, ms: number, leave?: Leave) => {
  const path = lockOf(dir, kind)
  // where it cannot be made nothing can be locked either, and the lock says so
  await soon(() => makeFolder(dirname(path)), leave).catch(() => {})
  return waitLock(path, ms, leave?.signal)
}
const free = (lock: FileLock) => { if (typeof lock === 'object') lock.free() }

/** Deleted while its turn was waited for: nothing brings its folder back. */
const present = async (dir: string, leave?: Leave) => { if (!(await soon(() => there(dir), leave))) throw notFound(`project "${basename(dir)}"`) }

const turns = new Map<string, Promise<unknown>>()
/** Inside this server, where the folder may be one that cannot be locked. */
const inTurn = <T>(dir: string, fn: () => Promise<T>): Promise<T> => {
  const run = (turns.get(dir) ?? Promise.resolve()).then(fn), done = run.catch(() => {}).then(() => { if (turns.get(dir) === done) turns.delete(dir) })
  turns.set(dir, done)
  return run
}

/** Nothing is written in the build folder before this, so what is held is waited for, until it is stopped. A move or an erasure that began is waited for: the only release may be there, and whoever takes the lock next counts on these names. */
const settle = async (dir: string, leave?: Leave) => {
  const build = join(dir, 'build'), prev = join(dir, 'build.prev')
  if (!(await soon(() => there(prev), leave))) return
  if (await soon(() => there(build), leave)) await drop(build, prev, leave ?? true)
  else await move(prev, build, leave?.signal)
}
/** The old release goes, but not the pieces exported beside it. What is held is never swept behind anybody's back, as `build.next-…` is: by then this place may hold the only release there is. */
const drop = async (build: string, prev: string, patient: boolean | Leave) => {
  const kept = join(prev, 'lettering'), to = join(build, 'lettering'), leave = typeof patient === 'object' ? patient : undefined
  if ((await soon(() => there(kept), leave)) && !(await soon(() => there(to), leave))) await move(kept, to, leave?.signal)
  leave?.signal.throwIfAborted()
  await erase(prev, leave?.signal ?? !!patient)
}

/** `fn` while nobody else changes the build folder, in this server or in another. */
const inFolder = <T>(dir: string, fn: () => Promise<T>, leave?: Leave) => unlessBegun(leave?.signal, (begin) => inTurn(dir, () => begin(async () => {
  const lock = await waitTurn(dir, SHORT, 10_000, leave)
  if (lock === 'busy') throw new HttpError(503, 'Otro laboratorio abierto sobre esta misma carpeta está usando el release. Vuelve a intentarlo en un momento.', 'busy')
  try {
    await present(dir, leave)
    return await fn()
  } finally {
    free(lock)
  }
})))
/** Every write into a project's build folder goes through here: a change of release cut short is put right first, and none happens meanwhile. `leave` stops it before `fn` and never in the middle. */
export const inBuild = <T>(dir: string, fn: (build: string) => Promise<T>, leave?: Leave) => inFolder(dir, async () => {
  await aside(() => settle(dir, leave)).catch((e) => { leave?.signal.throwIfAborted(); throw e })
  leave?.signal.throwIfAborted()
  return fn(join(dir, 'build'))
}, leave)

/** A file of the release there is, also in the middle of a change. It takes no lock and writes nothing: the read-only lab looks here too. */
export const readBuilt = async (dir: string, name: string) => {
  const build = join(dir, 'build'), read = () => readBytes(join(build, name)), found = await read()
  if (found || (await there(build))) return found ?? read()
  return (await readBytes(join(dir, 'build.prev', name))) ?? read()
}

const warn = (e: unknown) => console.warn(`[font-lab] release: ${e}`)
/** What nobody has a use for goes now if nothing holds it. If something does, whoever is waiting goes on, and it is tried for a while behind their back. */
const sweep = (path: string, later: Later) => erase(path, false).catch((e) => {
  if (!refuses(e)) throw e
  later(erase(path).catch(warn))
})
const clear = async (dir: string, later: Later, leave?: Leave) => { for (const { name: f } of await soon(() => listed(dir), leave)) if (f.startsWith('build.next')) await soon(() => sweep(join(dir, f), later), leave) }
/** What a cut release left goes, unless one is being made now, here or in another server. */
export const settleBuild = async (dir: string, later: Later) => {
  if (!(await listed(dir)).some((f) => f.name.startsWith('build.'))) return
  await inBuild(dir, async () => {})
  const lock = tryLock(lockOf(dir, LONG))
  if (typeof lock === 'object') await clear(dir, later).finally(lock.free)
}

/** `fn` while no other lab makes or checks a release of this typeface. */
export const alone = async <T>(dir: string, fn: (sure: boolean) => Promise<T>, leave?: Leave) => {
  const lock = await waitTurn(dir, LONG, 3000, leave)
  if (lock === 'busy') throw new HttpError(409, 'Otro laboratorio abierto sobre esta misma carpeta está haciendo o revisando un release de esta tipografía. Espera a que termine y vuelve a intentarlo.')
  try {
    await present(dir, leave)
    return await fn(lock !== 'unknown')
  } finally {
    free(lock)
  }
}

/** Moves the whole folder of a typeface away with `put`; 'busy' when another lab makes or checks its release, and nothing moved. */
export const putAway = async <T>(dir: string, put: () => Promise<T>): Promise<T | 'busy'> => {
  const lock = await waitTurn(dir, LONG, 1000)
  if (lock === 'busy') return lock
  // both are held until the folder is gone: whoever waits to release or to export finds nothing there
  return inFolder(dir, put).finally(() => free(lock))
}

/** `fn` while no other lab repairs a document of this typeface. */
export const mending = async <T>(dir: string, fn: () => Promise<T>) => {
  const lock = await waitTurn(dir, MEND, 10_000)
  if (lock === 'busy') throw new HttpError(409, 'Otro laboratorio abierto sobre esta misma carpeta está recuperando un archivo de esta tipografía. Espera a que termine y vuelve a mirarlo.')
  return fn().finally(() => free(lock))
}

type Files = { name: string; bytes: number }[]
/** Every file a release says it has, whole. */
const whole = async (next: string, files: Files, leave?: Leave) => {
  for (const { name, bytes } of files) {
    const size = await soon(() => sizeOf(join(next, name)), leave)
    if (size !== bytes) throw new Error(`release not whole: ${name} ${size === null ? 'is missing' : `has ${size} bytes of ${bytes}`}`)
  }
}
/** Down to the disk, before the old one goes. */
const keep = async (folder: string, leave?: Leave) => {
  for (const f of await soon(() => listed(folder), leave)) {
    const path = join(folder, f.name)
    if (f.isDirectory()) await keep(path, leave)
    else await soon(() => flushFile(path), leave)
  }
  await soon(() => flush(folder), leave)
}

/** `fill` writes a whole release into an empty folder, each file of its own with `write`, and says which files it has; only if all of them are there, and nobody stopped it with `leave`, does it become the release. What is left of one that does not is nobody's wait: `later` has what something holds and, of one that was stopped, all of it, which goes after the call that was under way. */
export const replaceBuild = <T extends { files: Files }>(dir: string, fill: (next: string, write: (call: () => Promise<void>) => Promise<void>) => Promise<T>, later: Later, leave?: Leave): Promise<T> => aside(() => alone(dir, async (sure) => {
  if (sure) await clear(dir, later, leave)
  // a name of its own: the compiler of a server that was cut may still be writing in the last one
  const next = join(dir, `build.next-${crypto.randomUUID().slice(0, 8)}`), prev = join(dir, 'build.prev')
  let left: Promise<unknown> = Promise.resolve()
  const mine = leave && { signal: leave.signal, later: (run: Promise<unknown>) => { left = run; leave.later(run) } }
  const goes = () => left.then(() => sweep(next, later)).catch(warn)
  try {
    await soon(() => makeFolder(next, false), mine)
    const out = await fill(next, (call) => soon(call, mine))
    await whole(next, out.files, mine)
    await keep(next, mine)
    await inBuild(dir, async (build) => {
      const old = await soon(() => there(build), mine)
      // the change begins with the first move that is done
      if (old) await move(build, prev, leave?.signal)
      try {
        await move(next, build, old ? undefined : leave?.signal)
      } catch (e) {
        if (old) await move(prev, build)
        throw e
      }
      // it is in its place: nothing after this makes it a release that failed, nor one to wait for. What is held of the old one goes before the next
      await flush(dir).then(async () => { if (old) await drop(build, prev, false) }).catch((e) => console.warn(`[font-lab] release: ${e}`))
    }, leave)
    return out
  } finally {
    if (leave?.signal.aborted) later(goes())
    else await soon(goes, leave).catch(() => {})
  }
}, leave)).then((out) => { changed(); return out })
