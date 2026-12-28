import { Database } from 'bun:sqlite'

/**
 * A lock between processes on the same files. It is the operating system's, through SQLite's own on an empty file: whoever holds it is alive,
 * even if busy or suspended, and it goes with its process however that ends. No process id is written, so none can be mistaken for another program's.
 * `busy`: someone else holds it. `unknown`: this folder cannot be locked (read-only, a network disk), so nobody can tell.
 */
export type FileLock = { free: () => void } | 'busy' | 'unknown'
export const tryLock = (path: string): FileLock => {
  let db: Database | undefined
  try {
    db = new Database(path)
    db.run('BEGIN EXCLUSIVE')
    const held = db
    return { free: () => held.close(true) }
  } catch (e) {
    db?.close(true)
    return String((e as { code?: string }).code).startsWith('SQLITE_BUSY') ? 'busy' : 'unknown'
  }
}

/** The same, for up to `ms` while someone else has it, or until `signal`. */
export const waitLock = async (path: string, ms: number, signal?: AbortSignal): Promise<FileLock> => {
  for (const end = Date.now() + ms; ; await Bun.sleep(20)) {
    signal?.throwIfAborted()
    const lock = tryLock(path)
    if (lock !== 'busy' || Date.now() > end) return lock
  }
}
