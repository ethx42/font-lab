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

/** Waits for a file that another program holds, as long as `again` says so: 10, 20, 40 ms and on, 2.5 s in all. */
const patiently = async <T>(fn: () => Promise<T>, again: (e: unknown) => boolean): Promise<T> => {
  for (let i = 0; ; i++) {
    try {
      return await fn()
    } catch (e) {
      if (!again(e) || i === 8) throw e
      await Bun.sleep(10 * 2 ** i)
    }
  }
}

/** The new names in a folder are safe from a power cut only when the folder is. Windows has no such call, and by then the files are whole either way. */
export const flush = async (folder: string) => {
  if (process.platform === 'win32') return
  const f = await disk.open(folder, 'r').catch(() => null)
  await f?.sync().catch(() => {}).finally(() => f.close())
}

/**
 * The one way of writing a document: whole under another name, onto the disk, and then in its place.
 * Whoever reads it finds the one before or this one, never a part, wherever the lab stops.
 * What a stop leaves behind ends in `.tmp`, which nothing takes for a document.
 * `later`: whoever writes many at once leaves the wait for the disk to the end, and calls `flush` then.
 */
export const writeWhole = async (path: string, text: string, later = false) => {
  const next = `${path}.${crypto.randomUUID().slice(0, 8)}.tmp`, was = await stat(path).catch(() => null)
  // to put another file in its place asks nothing of a document its owner has locked: ask here
  if (was && !(was.mode & 0o200)) await access(path, constants.W_OK)
  // the folders it lacks are made, and the first of them is a new name in its own folder
  const made = await mkdir(dirname(path), { recursive: true })
  if (made) await flush(dirname(made))
  try {
    const f = await disk.open(next, 'wx')
    try {
      // it is another file: who may read the one it replaces stays as it was. Windows keeps that in the folder
      if (was && process.platform !== 'win32') await f.chmod(was.mode & 0o777).catch(() => {})
      await f.writeFile(text)
      if (!later) await f.sync()
    } finally {
      await f.close()
    }
    await patiently(() => inTurn('moves', [path], () => disk.rename(next, path)), held)
  } catch (e) {
    await rm(next, { force: true }).catch(() => {})
    throw e
  }
  if (!later) await flush(dirname(path))
}

/**
 * The one way of reading a document: undefined when there is none, and an error when what is there cannot be read.
 * Never `exists()` before reading the same Bun.file: the first keeps the size, and the second then reads that much of a newer file.
 */
export const readJson = (path: string): Promise<any> =>
  // the codes with which Windows says that another program has it
  patiently(() => inTurn('reads', [path], () => disk.json(path)), (e) => ['EBUSY', 'EPERM'].includes(code(e))).catch((e) => {
    if (!absent(e)) throw e
  })

export const isFolder = (path: string) => stat(path).then((s) => s.isDirectory(), () => false)

/** The same for a file that is not a document. A folder is not a file, and neither is a name too long to be one. */
export const readBytes = (path: string) =>
  inTurn('reads', [path], () => disk.read(path)).catch(async (e) => {
    if (!absent(e) && code(e) !== 'ENAMETOOLONG' && !(await isFolder(path))) throw e
  })

/** The list of a history, which is lines and not a document: undefined when there is none. */
export const readText = (path: string) =>
  inTurn('reads', [path], () => disk.read(path)).then((bytes) => new Blob([bytes]).text(), (e) => {
    if (!absent(e)) throw e
  })

export const writeJson = (path: string, data: unknown, later = false) => writeWhole(path, JSON.stringify(data, null, 2), later)
