import { AsyncLocalStorage } from 'node:async_hooks'
import { access, appendFile, constants, lstat, mkdir, open, readFile, readdir, rename, rm, rmdir, stat, unlink } from 'node:fs/promises'
import { dirname, join, resolve, sep } from 'node:path'
import { inReading, inWriting } from './errors'

/**
 * What touches the disk, by name: the tests listen in here, and refuse what another program could refuse.
 * `readFile` has closed the file when it answers. On Windows `Bun.file()` answers first and closes later, and until then nothing can take the file's place.
 */
export const disk = {
  open, rename, move: rename, append: appendFile, mkdir, rm, stat,
  list: (path: string) => readdir(path, { withFileTypes: true }),
  read: (path: string): Promise<Uint8Array<ArrayBuffer>> => readFile(path),
  // a Blob reads it as `Bun.file()` would, whatever editor saved it
  json: async (path: string): Promise<any> => new Blob([await disk.read(path)]).json(),
}

/** Whether the work under way has changed something that stays. Every document put in its place and every move counts, by itself. */
const work = new AsyncLocalStorage<{ changed: boolean }>()
export const watch = async <T>(fn: () => Promise<T>): Promise<{ out: T; changed: boolean }> => {
  const mine = { changed: false }, out = await work.run(mine, fn)
  return { out, changed: mine.changed }
}
export const changed = () => { const mine = work.getStore(); if (mine) mine.changed = true }
export const hasChanged = () => !!work.getStore()?.changed
/** What `fn` writes does not count: until something else is done it changes nothing, and done again it does no harm. Whoever calls this says `changed` when it comes to count. */
export const aside = <T>(fn: () => Promise<T>): Promise<T> => work.run({ changed: false }, fn)

const code = (e: unknown) => (e as NodeJS.ErrnoException)?.code ?? ''
/** Windows refuses to move or replace what an antivirus or an indexer has open, for as long as it looks. */
export const held = (e: unknown) => ['EPERM', 'EBUSY', 'EACCES'].includes(code(e))
export const absent = (e: unknown) => ['ENOENT', 'ENOTDIR'].includes(code(e))

type Turn = { paths: string[]; done: Promise<void> }
/** What the lab itself is reading, and what it is about to put in its place or move. Only what is under way is here. */
export const turns = { reads: new Set<Turn>(), moves: new Set<Turn>() }
const inside = (path: string, folder: string) => path === folder || path.startsWith(folder + sep)
const touches = (a: Turn, b: Turn) => a.paths.some((x) => b.paths.some((y) => inside(x, y) || inside(y, x)))

/**
 * Windows moves no file that is open, nor a folder with an open file in it, and the lab reads all the time.
 * So a read waits for the moves asked for before it, and a move for the reads and the moves asked for before it: nobody waits for whoever came later,
 * which leaves no way to wait in a circle nor for ever. `fn` is one call to the disk and takes no lock: the locks of the store are always outside.
 */
const inTurn = async <T>(kind: keyof typeof turns, paths: string[], fn: () => Promise<T>): Promise<T> => {
  const { promise, resolve: end } = Promise.withResolvers<void>()
  // the same file by another case, where the system takes them for one
  const mine: Turn = { paths: paths.map((p) => resolve(p).toLowerCase()), done: promise }
  const before = [...turns.moves, ...(kind === 'moves' ? turns.reads : [])].filter((t) => touches(t, mine))
  turns[kind].add(mine)
  try {
    for (const t of before) await t.done
    return await fn()
  } finally {
    turns[kind].delete(mine)
    end()
  }
}
/**
 * The last of the wait before trying again, up to these ms, is spent inside the turn. What looks at a file because the lab has just read it (an antivirus, or a close that comes late)
 * goes on for a moment, and with the lab reading all the time every try would meet the read before it. The rest is spent outside, so that nobody waits long for what another program holds.
 */
const QUIET = 40
const place = (paths: string[], quiet: number, fn: () => Promise<void>) => inTurn('moves', paths, async () => {
  if (quiet) await Bun.sleep(quiet)
  await fn()
})
/**
 * A project's folder, or a file that is made again, takes another name when nothing of it is being read here.
 * What other programs hold is for the caller to wait for, and to say that it comes `again`.
 */
export const move = (from: string, to: string, again = false) => place([from, to], again ? QUIET : 0, async () => {
  try {
    await disk.move(from, to)
    changed()
  } finally {
    // it may come back as the same folder, by a link that is new; and what was inside may be erased, and its numbers given again
    for (const at of links.keys()) if ([from, to].some((p) => inside(at, resolve(p)))) links.delete(at)
  }
  // the folders around it have to let it go and take it in, and a folder that changes place has to let its own way up be changed
}).catch(inWriting(from, dirname(from), dirname(to), ...(dirname(from) === dirname(to) ? [] : [from])))

const aborted = (signal: AbortSignal) => new Promise<void>((r) => { if (signal.aborted) r(); else signal.addEventListener('abort', () => r(), { once: true }) })
/** Some ms, or less if `until` is aborted. */
export const pause = (ms: number, until?: AbortSignal) => (until ? Promise.race([Bun.sleep(ms), aborted(until)]) : Bun.sleep(ms))
/** Waits for a file that another program holds, as long as `again` says so: 10, 20, 40 ms and on. Eight waits are 2.5 s in all; four, 150 ms. Up to `inside` of each is for `fn` to wait. It gives up when `until` is aborted. */
const patiently = async <T>(waits: 4 | 8, again: (e: unknown) => boolean, fn: (quiet: number) => Promise<T>, inside = 0, until?: AbortSignal): Promise<T> => {
  for (let i = 0, quiet = 0; ; i++) {
    try {
      return await fn(quiet)
    } catch (e) {
      if (!again(e) || i === waits) throw e
      const wait = 10 * 2 ** i
      quiet = Math.min(inside, wait)
      await pause(wait - quiet, until)
      if (until?.aborted) throw e
    }
  }
}

/** A file takes another name in its folder, as patiently as one takes its place. */
export const setAside = (from: string, to: string) => patiently(8, held, (quiet) => place([from, to], quiet, () => disk.rename(from, to)), QUIET).then(changed).catch(inWriting(from, dirname(from)))
/** A folder that may be written in and not looked at, or that this system opens for nobody. */
const shut = (e: unknown) => ['EACCES', 'EPERM', 'EISDIR'].includes(code(e))
/** What disks over the network, and those a program makes, say when they have no way to do it for a folder. */
const cannot = (e: unknown) => ['EINVAL', 'EBADF', 'ENOTSUP', 'EOPNOTSUPP', 'ENOSYS'].includes(code(e))
const unless = (expected: (e: unknown) => boolean) => (e: unknown) => { if (!expected(e)) throw e }
/**
 * The new names in a folder are safe from a power cut only when the folder is. Windows has no such call, and by then the files are whole either way.
 * Where it cannot be done the lab saves all the same, as well as that disk can. Any other failure is one of the disk, and whoever saves is told.
 */
export const flush = (folder: string) => flushed(folder).catch(inWriting(folder))
const flushed = async (folder: string) => {
  if (process.platform === 'win32') return
  const f = await disk.open(folder, 'r').catch(unless(shut))
  if (!f) return
  try {
    await f.sync().catch(unless(cannot))
  } finally {
    await f.close()
  }
}

/** What another program wrote, down to the disk. */
export const flushFile = async (path: string) => {
  const f = await disk.open(path, 'r+').catch(inWriting(path))
  await f.sync().finally(() => f.close()).catch(inWriting(path))
}

/**
 * The folders whose name in the one above is on the disk, or on its way there, as far as this process knows: which folder it was, and the flush.
 * Only what this process flushed is here. Whoever made a folder may have failed or stopped before flushing it, so that it is there proves nothing.
 */
const links = new Map<string, { which: string; flushed: Promise<void> }>()
/** How far up the lab answers for: its projects folder, and what it made to have it. What is above belongs to others. */
const tops = new Set<string>()
export const answerFor = (root: string) => void tops.add(resolve(root))
/** Whoever finds the flush under way waits for that one: it began when the folder already had its name. */
const linked = (at: string, which: string) => {
  const known = links.get(at)
  if (known?.which === which) return known.flushed
  const link = { which, flushed: flush(dirname(at)) }
  links.set(at, link)
  link.flushed.catch(() => { if (links.get(at) === link) links.delete(at) })
  return link.flushed
}
/** Removed and made again it is another folder, also when it gets the same number. */
const identity = async (at: string) => {
  const { dev, ino, birthtimeNs } = await disk.stat(at, { bigint: true }).catch(inReading(at))
  return `${dev} ${ino} ${birthtimeNs}`
}

/**
 * The one way of making a folder, with those above it that are missing. It answers when every name from the projects folder down to this one is on the disk:
 * the first time this process writes in a folder it flushes those above, and from then on it only looks whether they are the same. In Windows there is nothing to flush.
 * `above` is false for a folder inside one that was there: if that one has gone meanwhile it does not come back.
 */
export const makeFolder = (path: string, above = true) => folderAt(path, above).catch(inWriting(path))
const folderAt = async (path: string, recursive: boolean) => {
  const first = await disk.mkdir(path, { recursive })
  if (process.platform === 'win32') return
  const above = (folder: string) => [...tops].filter((top) => inside(resolve(folder), top))
  if (first && !above(first).length) answerFor(first)
  const [top] = above(path).sort((a, b) => a.length - b.length)
  if (!top) return
  const chain = [resolve(path)]
  while (chain.at(-1) !== top) chain.push(dirname(chain.at(-1)!))
  const which = await Promise.all(chain.map(identity))
  for (const [i, at] of chain.entries()) await linked(at, which[i]!)
}

/**
 * The one way of writing a document: whole under another name, onto the disk, and then in its place.
 * Whoever reads it finds the one before or this one, never a part, wherever the lab stops.
 * What a stop leaves behind ends in `.tmp`, which nothing takes for a document.
 * It fails only when the document was not written. Once it is in its place it is written: that its folder could not be flushed is said in the console, since an error would have
 * whoever saves try again over its own save.
 * `later`: whoever writes many in a folder, or needs to know before going on, calls `flush` for it. What each file holds is on the disk before it takes its place, always.
 * `made`: the folder was there, and if it has gone meanwhile it does not come back.
 */
export const writeWhole = (path: string, text: string | Uint8Array, later = false, made = false) => wholeAt(path, text, later, made).then(changed).catch(inWriting(path, dirname(path)))
const wholeAt = async (path: string, text: string | Uint8Array, later: boolean, made: boolean) => {
  const next = `${path}.${crypto.randomUUID().slice(0, 8)}.tmp`, was = await disk.stat(path).catch(() => null)
  // to put another file in its place asks nothing of a document its owner has locked: ask here
  if (was && !(was.mode & 0o200)) await access(path, constants.W_OK).catch(inWriting(path))
  if (!made) await makeFolder(dirname(path))
  try {
    // it is another file: from its first moment nobody may read it who could not read the one it replaces
    const f = await disk.open(next, 'wx', was ? was.mode & 0o777 : 0o666)
    try {
      // and those who could still can. Windows keeps that in the folder
      if (was && process.platform !== 'win32') await f.chmod(was.mode & 0o777).catch(() => {})
      await f.writeFile(text)
      await f.sync()
    } finally {
      await f.close()
    }
    await patiently(8, held, (quiet) => place([path], quiet, () => disk.rename(next, path)), QUIET)
  } catch (e) {
    await disk.rm(next, { force: true }).catch(() => {})
    throw e
  }
  if (!later) await flush(dirname(path)).catch((e) => console.warn(`[font-lab] ${path} is written, but its folder could not be flushed to the disk, and a power cut now may lose it: ${e instanceof Error ? e.message : e}`))
}

/**
 * A read in its turn never meets the lab's own writes, so all it may wait for is another program that wants the file for itself, which is EBUSY.
 * Those look and go; a file still held after 150 ms is told, since a list waits for all of its typefaces. Whoever may not read a file is told at once.
 *
 * It ends with a turn of Bun's loop. Bun 1.3.10 goes back to its loop only when no answer of `readFile` is waiting, so whoever reads without a pause would stop
 * the timers, the requests and, on Windows, the opening and closing of files: every save, that is, for seconds.
 */
const read = async <T>(path: string, how: (path: string) => Promise<T>) => {
  try {
    return await patiently(4, (e) => code(e) === 'EBUSY', () => inTurn('reads', [path], () => how(path))).catch(inReading(path))
  } finally {
    await new Promise<void>((r) => setImmediate(r))
  }
}

/** There is nothing to read there. A folder of that name is no file: each system has its own error for opening one, so it is asked what it is. */
const unlessNone = (path: string) => async (e: unknown): Promise<undefined> => {
  if (!absent(e) && !(await disk.stat(path).then((s) => s.isDirectory(), () => false))) throw e
}

/**
 * The one way of reading a document: undefined when there is none, and an error when what is there cannot be read.
 * Never `exists()` before reading the same Bun.file: the first keeps the size, and the second then reads that much of a newer file.
 */
export const readJson = (path: string): Promise<any> =>
  read(path, disk.json).catch(unlessNone(path))

/** The same for a file that is not a document. A name too long to be one is no file either. */
export const readBytes = (path: string) =>
  read(path, disk.read).catch((e) => {
    if (code(e) !== 'ENAMETOOLONG') return unlessNone(path)(e)
  })

/** Its first bytes, for whoever needs no more: a history may be hundreds of large files. */
export const readHead = (path: string, size: number) =>
  read(path, async () => {
    const f = await disk.open(path, 'r')
    try {
      const { buffer, bytesRead } = await f.read(new Uint8Array(size), 0, size, 0)
      return buffer.subarray(0, bytesRead)
    } finally {
      await f.close()
    }
  }).catch(unlessNone(path))

/** The list of a history, which is lines and not a document: undefined when there is none. */
export const readText = (path: string) =>
  read(path, disk.read).then((bytes) => new Blob([bytes]).text(), (e) => {
    if (!absent(e)) throw e
  })

export const writeJson = (path: string, data: unknown, later = false, made = false) => writeWhole(path, JSON.stringify(data, null, 2), later, made)

/** Whether something is there. */
export const there = (path: string) => disk.stat(path).then(() => true, (e) => { if (absent(e)) return false; return inReading(path)(e) })
/** How long a file is; null when it is not there. */
export const sizeOf = (path: string) => disk.stat(path).then((s) => s.size, (e) => { if (absent(e)) return null; return inReading(path)(e) })
/** What a folder holds. */
export const listed = (folder: string) => disk.list(folder).catch(inReading(folder))
/** Takes away what it can, one by one, and throws what the first that does not go says; what is already gone is no failure. */
const eraseEach = async (path: string): Promise<void> => {
  const is = await lstat(path).catch(unless(absent)).catch(inWriting(path, dirname(path)))
  if (!is) return
  if (!is.isDirectory()) return unlink(path).catch(unless(absent)).catch(inWriting(path, dirname(path), path))
  const names = await readdir(path).catch((e) => absent(e) ? [] : rmdir(path).then(() => [], () => inReading(path)(e))), refused: unknown[] = []
  for (const name of names) await eraseEach(join(path, name)).catch((e) => refused.push(e))
  if (refused.length) throw refused[0]
  await rmdir(path).catch(unless(absent)).catch(inWriting(path, dirname(path), path))
}
/**
 * A folder, or a file, goes with all it holds. A refusal inside it is told by Bun 1.3 as EACCES and by 1.5 as ENOTEMPTY, both of the folder that was asked for,
 * so what did not go is looked for. If nothing refuses by itself it is asked once more: what is gone is no failure, and what was put in meanwhile goes too.
 * Links are not followed, with one limit: Bun gives no way to hold on to a folder, so one that another program changes for a link between looking at it and emptying it is emptied where the link leads.
 *
 * Windows takes away nothing that is open, be it by an antivirus, an indexer or a process that is ending, and says so with any of four codes. There it is tried again for 2.5 s, and then told, with the place that refused. Not when `patient` is false, for what somebody waits for without needing it; and with a signal, until then.
 * The wait is this one because Bun has none: `rm` takes `maxRetries` and `retryDelay`, and neither 1.3.10 nor 1.5.0 looks at them (measured: EBUSY at once; oven-sh/bun#47879).
 */
export const erase = (path: string, patient: boolean | AbortSignal = true) => patiently(8, (e) => !!patient && process.platform === 'win32' && refuses(e), () => eraseOnce(path), 0, patient instanceof AbortSignal ? patient : undefined).catch(inWriting(path, dirname(path), path))
export const refuses = (e: unknown) => ['EBUSY', 'EPERM', 'ENOTEMPTY', 'EACCES'].includes(code(e))
const eraseOnce = (path: string) => disk.rm(path, { recursive: true, force: true }).catch(async (e) => {
  if (!refuses(e)) throw e
  await eraseEach(path)
  await disk.rm(path, { recursive: true, force: true })
})
