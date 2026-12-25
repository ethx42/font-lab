import { access, appendFile, constants, mkdir, open, readFile, rename, rm, stat } from 'node:fs/promises'
import { dirname, resolve, sep } from 'node:path'

/**
 * What touches the disk, by name: the tests listen in here, and refuse what another program could refuse.
 * `readFile` has closed the file when it answers. On Windows `Bun.file()` answers first and closes later, and until then nothing can take the file's place.
 */
export const disk = {
  open, rename, move: rename, append: appendFile,
  read: (path: string): Promise<Uint8Array<ArrayBuffer>> => readFile(path),
  // a Blob reads it as `Bun.file()` would, whatever editor saved it
  json: async (path: string): Promise<any> => new Blob([await disk.read(path)]).json(),
}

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
/** A project's folder, or a file that is made again, takes another name when nothing of it is being read here. What other programs hold is for the caller to wait for. */
export const move = (from: string, to: string) => inTurn('moves', [from, to], () => disk.move(from, to))

/** Waits for a file that another program holds, as long as `again` says so: 10, 20, 40 ms and on. Eight waits are 2.5 s in all; four, 150 ms. */
const patiently = async <T>(waits: 4 | 8, again: (e: unknown) => boolean, fn: () => Promise<T>): Promise<T> => {
  for (let i = 0; ; i++) {
    try {
      return await fn()
    } catch (e) {
      if (!again(e) || i === waits) throw e
      await Bun.sleep(10 * 2 ** i)
    }
  }
}

/** A folder that may be written in and not looked at, or that this system opens for nobody. */
const shut = (e: unknown) => ['EACCES', 'EPERM', 'EISDIR'].includes(code(e))
/** What disks over the network, and those a program makes, say when they have no way to do it for a folder. */
const cannot = (e: unknown) => ['EINVAL', 'EBADF', 'ENOTSUP', 'EOPNOTSUPP', 'ENOSYS'].includes(code(e))
const unless = (expected: (e: unknown) => boolean) => (e: unknown) => { if (!expected(e)) throw e }
/**
 * The new names in a folder are safe from a power cut only when the folder is. Windows has no such call, and by then the files are whole either way.
 * Where it cannot be done the lab saves all the same, as well as that disk can. Any other failure is one of the disk, and whoever saves is told.
 */
export const flush = async (folder: string) => {
  if (process.platform === 'win32') return
  const f = await disk.open(folder, 'r').catch(unless(shut))
  if (!f) return
  try {
    await f.sync().catch(unless(cannot))
  } finally {
    await f.close()
  }
}

/** The one way of making a folder: with those above it that are missing, each a new name in the one before. */
export const makeFolder = async (path: string) => {
  const first = await mkdir(path, { recursive: true })
  if (!first) return
  for (let at = resolve(path), last = resolve(first); ; at = dirname(at)) {
    await flush(dirname(at))
    if (at === last || at === dirname(at)) return
  }
}

/**
 * The one way of writing a document: whole under another name, onto the disk, and then in its place.
 * Whoever reads it finds the one before or this one, never a part, wherever the lab stops.
 * What a stop leaves behind ends in `.tmp`, which nothing takes for a document.
 * `later`: whoever writes many in a folder calls `flush` for it once, at the end. What each file holds is on the disk before it takes its place, always.
 */
export const writeWhole = async (path: string, text: string, later = false) => {
  const next = `${path}.${crypto.randomUUID().slice(0, 8)}.tmp`, was = await stat(path).catch(() => null)
  // to put another file in its place asks nothing of a document its owner has locked: ask here
  if (was && !(was.mode & 0o200)) await access(path, constants.W_OK)
  await makeFolder(dirname(path))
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
    await patiently(8, held, () => inTurn('moves', [path], () => disk.rename(next, path)))
  } catch (e) {
    await rm(next, { force: true }).catch(() => {})
    throw e
  }
  if (!later) await flush(dirname(path))
}

/**
 * A read in its turn never meets the lab's own writes, so all it may wait for is another program that wants the file for itself, which is EBUSY.
 * Those look and go; a file still held after 150 ms is told, since a list waits for all of its typefaces. Whoever may not read a file is told at once.
 */
const read = <T>(path: string, how: (path: string) => Promise<T>) => patiently(4, (e) => code(e) === 'EBUSY', () => inTurn('reads', [path], () => how(path)))

/**
 * The one way of reading a document: undefined when there is none, and an error when what is there cannot be read.
 * Never `exists()` before reading the same Bun.file: the first keeps the size, and the second then reads that much of a newer file.
 */
export const readJson = (path: string): Promise<any> =>
  read(path, disk.json).catch((e) => {
    if (!absent(e)) throw e
  })

export const isFolder = (path: string) => stat(path).then((s) => s.isDirectory(), () => false)

/** The same for a file that is not a document. A folder is not a file, and neither is a name too long to be one. */
export const readBytes = (path: string) =>
  read(path, disk.read).catch(async (e) => {
    if (!absent(e) && code(e) !== 'ENAMETOOLONG' && !(await isFolder(path))) throw e
  })

/** The list of a history, which is lines and not a document: undefined when there is none. */
export const readText = (path: string) =>
  read(path, disk.read).then((bytes) => new Blob([bytes]).text(), (e) => {
    if (!absent(e)) throw e
  })

export const writeJson = (path: string, data: unknown, later = false) => writeWhole(path, JSON.stringify(data, null, 2), later)
