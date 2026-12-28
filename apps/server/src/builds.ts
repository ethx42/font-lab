import { readdir, rm, stat } from 'node:fs/promises'
import { basename, dirname, join } from 'node:path'
import { absent, aside, changed, flush, flushFile, makeFolder, readBytes } from './disk'
import { HttpError, inWriting, notFound } from './errors'
import { tryLock, waitLock, type FileLock } from './file-lock'
import { move } from './trash'

/**
 * A release is made beside the one there is, in build.next-…, and takes its place whole: build → build.prev, build.next-… → build, and build.prev goes.
 * A cut between the first two leaves the old one in build.prev, where it is read until `settle` puts it back.
 */
const there = (path: string) => stat(path).then(() => true, (e) => { if (absent(e)) return false; throw e })

/** One at a time in the build folder, and only for a moment: to export, or to change the release. */
const SHORT = '.build.lock'
/** Held for as long as a release is being made or checked: while it is, what is in build.next-… belongs to someone alive. */
const LONG = '.release.lock'
/** Held while a damaged document of the typeface is repaired: the next one to try finds it whole. */
const MEND = '.repair.lock'
type Kind = typeof SHORT | typeof LONG | typeof MEND
/** Beside the typefaces and never inside one: Windows does not move a folder with a file open in it, so whoever deletes one could not hold its lock until it is gone. */
export const lockOf = (dir: string, kind: Kind) => join(dirname(dir), '.locks', `${basename(dir)}${kind}`)
const waitTurn = async (dir: string, kind: Kind, ms: number, signal?: AbortSignal) => {
  const path = lockOf(dir, kind)
  // where it cannot be made nothing can be locked either, and the lock says so
  await makeFolder(dirname(path)).catch(() => {})
  return waitLock(path, ms, signal)
}
const free = (lock: FileLock) => { if (typeof lock === 'object') lock.free() }

/** Deleted while its turn was waited for: nothing brings its folder back. */
const present = async (dir: string) => { if (!(await there(dir))) throw notFound(`project "${basename(dir)}"`) }

const turns = new Map<string, Promise<unknown>>()
/** Inside this server, where the folder may be one that cannot be locked. */
const inTurn = <T>(dir: string, fn: () => Promise<T>): Promise<T> => {
  const run = (turns.get(dir) ?? Promise.resolve()).then(fn), done = run.catch(() => {}).then(() => { if (turns.get(dir) === done) turns.delete(dir) })
  turns.set(dir, done)
  return run
}

const settle = async (dir: string) => {
  const build = join(dir, 'build'), prev = join(dir, 'build.prev')
  if (!(await there(prev))) return
  if (await there(build)) await drop(build, prev)
  else await move(prev, build)
}
/** The old release goes, but not the pieces exported beside it. */
const drop = async (build: string, prev: string) => {
  const kept = join(prev, 'lettering'), to = join(build, 'lettering')
  if ((await there(kept)) && !(await there(to))) await move(kept, to)
  await rm(prev, { recursive: true, force: true })
}

/** `fn` while nobody else changes the build folder, in this server or in another. */
const inFolder = <T>(dir: string, fn: () => Promise<T>, signal?: AbortSignal) => inTurn(dir, async () => {
  const lock = await waitTurn(dir, SHORT, 10_000, signal)
  if (lock === 'busy') throw new HttpError(503, 'Otro laboratorio abierto sobre esta misma carpeta está usando el release. Vuelve a intentarlo en un momento.')
  try {
    await present(dir)
    return await fn()
  } finally {
    free(lock)
  }
})
/** Every write into a project's build folder goes through here: a change of release cut short is put right first, and none happens meanwhile. `signal` stops it before `fn` and never in the middle. */
export const inBuild = <T>(dir: string, fn: (build: string) => Promise<T>, signal?: AbortSignal) => inFolder(dir, async () => {
  await aside(() => settle(dir))
  signal?.throwIfAborted()
  return fn(join(dir, 'build'))
}, signal)

/** A file of the release there is, also in the middle of a change. It takes no lock and writes nothing: the read-only lab looks here too. */
export const readBuilt = async (dir: string, name: string) => {
  const build = join(dir, 'build'), read = () => readBytes(join(build, name)), found = await read()
  if (found || (await there(build))) return found ?? read()
  return (await readBytes(join(dir, 'build.prev', name))) ?? read()
}

const clear = async (dir: string) => { for (const f of await readdir(dir)) if (f.startsWith('build.next')) await rm(join(dir, f), { recursive: true, force: true }).catch(inWriting(join(dir, f), dir)) }
/** What a cut release left goes, unless one is being made now, here or in another server. */
export const settleBuild = async (dir: string) => {
  if (!(await readdir(dir)).some((f) => f.startsWith('build.'))) return
  await inBuild(dir, async () => {})
  const lock = tryLock(lockOf(dir, LONG))
  if (typeof lock === 'object') await clear(dir).finally(lock.free)
}

/** `fn` while no other lab makes or checks a release of this typeface. */
export const alone = async <T>(dir: string, fn: (sure: boolean) => Promise<T>, signal?: AbortSignal) => {
  const lock = await waitTurn(dir, LONG, 3000, signal)
  if (lock === 'busy') throw new HttpError(409, 'Otro laboratorio abierto sobre esta misma carpeta está haciendo o revisando un release de esta tipografía. Espera a que termine y vuelve a intentarlo.')
  try {
    await present(dir)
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
const whole = async (next: string, files: Files) => {
  for (const { name, bytes } of files) {
    const size = await stat(join(next, name)).then((s) => s.size, () => null)
    if (size !== bytes) throw new Error(`release not whole: ${name} ${size === null ? 'is missing' : `has ${size} bytes of ${bytes}`}`)
  }
}
/** Down to the disk, before the old one goes. */
const keep = async (folder: string) => {
  for (const f of await readdir(folder, { withFileTypes: true })) {
    const path = join(folder, f.name)
    if (f.isDirectory()) await keep(path)
    else await flushFile(path)
  }
  await flush(folder)
}

/** `fill` writes a whole release into an empty folder and says which files it has; only if all of them are there, and nobody stopped it with `signal`, does it become the release. */
export const replaceBuild = <T extends { files: Files }>(dir: string, fill: (next: string) => Promise<T>, signal?: AbortSignal): Promise<T> => aside(() => alone(dir, async (sure) => {
  if (sure) await clear(dir)
  // a name of its own: the compiler of a server that was cut may still be writing in the last one
  const next = join(dir, `build.next-${crypto.randomUUID().slice(0, 8)}`), prev = join(dir, 'build.prev')
  try {
    await makeFolder(next)
    const out = await fill(next)
    await whole(next, out.files)
    await keep(next)
    await inBuild(dir, async (build) => {
      const old = await there(build)
      if (old) await move(build, prev)
      try {
        await move(next, build)
      } catch (e) {
        if (old) await move(prev, build)
        throw e
      }
      // it is in its place: nothing after this makes it a release that failed
      await flush(dir).then(async () => { if (old) await drop(build, prev) }).catch((e) => console.warn(`[font-lab] release: ${e}`))
    }, signal)
    return out
  } finally {
    await rm(next, { recursive: true, force: true }).catch((e) => console.warn(`[font-lab] release: ${e}`))
  }
}, signal)).then((out) => { changed(); return out })
