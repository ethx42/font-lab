import { lstat, readdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { absent, aside, disk, flush, readJson, readText, setAside, writeJson, writeWhole } from './disk'
import { HttpError, Unopenable, behind, type Trouble } from './errors'

export type HistoryEntry = {
  rev: number
  author: string
  message: string
  at: string
  /** The proposal this save applied: written with the save, so that whoever finds the proposal still open knows it was. */
  proposal?: string
  /** The revision this save brought back, when it repaired a damaged document. */
  recovers?: number
}
type Alone = <T>(fn: () => Promise<T>) => Promise<T>

/**
 * A whole number of revision is all a line needs to be listed, as it is written: `author`, `message` and `at` are what
 * whoever saved sent, and PUT takes them as they come.
 */
const isEntry = (e: any): e is HistoryEntry => Number.isInteger(e?.rev)
/** undefined for a line that does not parse, which no JSON says. */
const parse = (line: string): unknown => {
  try {
    return JSON.parse(line)
  } catch {
    return undefined
  }
}
const indexOf = (folder: string) => join(folder, 'index.jsonl')
/** The list can wait: what it says is in the saves too. */
const unlisted = (e: unknown) => console.warn(`[font-lab] history index: ${e instanceof Error ? e.message : e}`)

/**
 * Saves a document and its past. The save is done when `document` is in its place, and only then:
 *   1. history/<rev>.json, the whole of what is being saved, so that nothing is ever replaced by something kept nowhere. If its folder cannot be flushed the save stops here, with nothing changed;
 *   2. the document;
 *   3. a line of history/index.jsonl, a shorter way of reading what 1 already says. Missing or torn, `readHistory` makes it good.
 * No save is ever written over another: see `keepOther`.
 */
export const saveWithHistory = async (folder: string, entry: HistoryEntry, body: object, document: { path: string; data: unknown }) => {
  const save = { ...entry, ...body }
  // without its document it is no save, and the same one sent again takes its place
  await aside(async () => {
    await keepOther(join(folder, `${entry.rev}.json`), save)
    await writeJson(join(folder, `${entry.rev}.json`), save, true)
    await flush(folder)
  })
  await writeJson(document.path, document.data)
  await disk.append(indexOf(folder), JSON.stringify(entry) + '\n').catch(unlisted)
}

/** What a save says, without its dates. */
const says = ({ at: _, ...save }: Record<string, unknown>) => Object.fromEntries(Object.entries(save).map(([k, v]) => [k, v && typeof v === 'object' ? work(v) : v]))
/**
 * A save that did not get to its document leaves its number to the next one, and may be all there is of that work: what is there under that number stays beside it, under a name that nothing reads. After a document is set back by hand, it can be a revision that was one.
 * Only the very same work, sent again, takes its place.
 */
const keepOther = async (path: string, save: object) => {
  if (!(await lstat(path).then(() => true, (e) => { if (absent(e)) return false; return behind(dirname(path))(e) }))) return
  const was = await readJson(path).catch(() => undefined)
  if (was && typeof was === 'object' && Bun.deepEquals(says(was), says(JSON.parse(JSON.stringify(save))))) return
  await setAside(path, `${path}.${new Date().toISOString().replace(/\W/g, '')}-${crypto.randomUUID().slice(0, 8)}.cortada`)
}

/** Which document this is: two with the same mark are the same, number and date included. Worked out from what was read, and stored nowhere. */
export const markOf = (document: unknown) => new Bun.CryptoHasher('sha256').update(JSON.stringify(document)).digest('hex').slice(0, 32)

/**
 * The document that a change was made on, as whoever asks for it knows it. A revision number is not enough: two folders, two branches or two labs count from 1 each.
 *   - `mark`: of the document they had; null when they had none.
 *   - `number`: its revision, compared too when it is given, and refused with `outdated` when that says it better.
 *   - `damaged`: there is a file and no document in it, or a past and no file: the digest of what the designer was told about (`Trouble`). Any other basis is refused by whoever reads it.
 *   - `unsaid`: they cannot tell. It goes on whatever is there, unless its own history says that something else was saved under that number.
 * One of `mark`, `damaged` and `unsaid` is always there: a number by itself is not a basis.
 */
export type Basis = { outdated?: string } & (
  | { mark: string | null; number?: number; unsaid?: undefined; damaged?: undefined }
  | { unsaid: true; number?: number; mark?: undefined; damaged?: undefined }
  | { damaged: string; number?: undefined; mark?: undefined; unsaid?: undefined }
)

/** Another document took the place of the one a change was made on, and nothing was written. */
export class Replaced extends HttpError {}

type Versioned = { rev?: number; updatedAt?: string }
const work = ({ rev: _, updatedAt: __, ...rest }: Versioned) => rest

/**
 * The only way to put a document in the place of another, and of putting the first one there: whoever calls it says what the change was made on.
 * Inside the turn of whoever saves here, so nothing comes between the comparison and the save. `emit` is told the marks of both.
 */
export const replace = async <T extends Versioned>({ folder, path, basedOn, read, kept, next, entry, emit }: {
  folder: string
  path: string
  basedOn: Basis
  /** The document there now, or null. One that cannot be opened throws `Unopenable`: it is never null. */
  read: () => Promise<T | null>
  /** The document inside a save of the history, and the other way round. */
  kept: { of: (save: any) => T | undefined; as: (document: T) => object }
  next: (cur: T | null) => T | Promise<T>
  entry: (document: T) => HistoryEntry
  emit?: (document: T, marks: { mark: string; from: string | null }) => void
}): Promise<T> => {
  const cur = basedOn.damaged === undefined ? await read() : await stillDamaged(read, basedOn.damaged), rev = cur?.rev ?? 0, from = cur && markOf(cur)
  if (basedOn.number !== undefined && basedOn.number !== rev) throw new HttpError(409, basedOn.outdated ?? `rev conflict: you sent rev ${basedOn.number}, current is ${rev}`, { rev })
  if (basedOn.mark !== undefined ? basedOn.mark !== from : basedOn.unsaid && cur && (await denied(folder, cur, kept.of).catch(behind(folder))))
    throw new Replaced(409, 'Esto se hizo sobre otra versión del documento. Vuelve a leerlo antes de guardar. No se cambió nada.', { rev, mark: from })
  const document = await next(cur)
  await saveWithHistory(folder, entry(document), kept.as(document), { path, data: document })
  emit?.(document, { mark: markOf(document), from })
  return document
}
/** The damaged file is not the one the designer was told about. `now`: how it is, unless it can be opened. */
export const changedSince = (now?: Trouble) => new Replaced(409, 'El archivo dañado cambió después de que lo miraras. Vuelve a mirarlo antes de recuperarlo. No se cambió nada.', now && { trouble: now })
/** Nothing took the place of the damaged file the designer was told about: neither a document nor other damage. */
const stillDamaged = async (read: () => Promise<unknown>, digest: string) => {
  const now = await read().then(() => undefined, (e) => { if (e instanceof Unopenable) return e.trouble; throw e })
  if (now?.digest !== digest) throw changedSince(now)
  return null
}
/** The history has another document under this one's number. A save that is not there, or is damaged, says nothing; one that cannot be read stops the change. */
const denied = async <T extends Versioned>(folder: string, cur: T, of: (save: any) => T | undefined) => {
  const save = await readSave(folder, cur.rev ?? 0).catch((e) => { if (!(e instanceof SyntaxError)) throw e })
  const was = save && of(save)
  return !!was && !Bun.deepEquals(work(was), work(cur))
}

const look = async (folder: string, upTo: number) => {
  const [text, files] = await Promise.all([readText(indexOf(folder)).then((t) => t ?? '', () => null), readdir(folder).catch(() => [] as string[])])
  const lines = (text ?? '').split('\n').filter((l) => l.trim()).map((line) => ({ line, said: parse(line) }))
  const kept = lines.filter((l) => l.said !== undefined)
  // a save cut short leaves its number to the next one: the last line is the one that counts
  const all = new Map(kept.map((l) => l.said).filter(isEntry).map((e) => [e.rev, e]))
  const missing = files.flatMap((f) => /^(\d+)\.json$/.exec(f)?.[1] ?? []).map(Number).filter((rev) => rev <= upTo && !all.has(rev))
  // a list that is there and cannot be opened just now is not written over
  return { all, kept, missing, torn: kept.length < lines.length, open: text !== null }
}

/** Said once each, and not every time somebody looks. */
const said = new Set<string>()

/**
 * Every save up to `upTo`, the newest first. That is the revision of the document: a save that got as far as its first step and no further was never made.
 * A line that is not there, or does not parse, is taken from its save, and the list is written again so that it is paid for once.
 * No line that parses is ever taken out of it.
 * `alone` is the lock of whoever saves here: only what must be made good waits for it.
 * `readOnly`: the list is as whole, and nothing is written.
 */
export const readHistory = async (folder: string, upTo: number, alone: Alone, readOnly: boolean): Promise<HistoryEntry[]> => {
  const made = ({ all }: { all: Map<number, HistoryEntry> }) => [...all.values()].filter((e) => e.rev <= upTo).sort((a, b) => b.rev - a.rev)
  const seen = await look(folder, upTo)
  if (!seen.missing.length && !seen.torn) return made(seen)
  return alone(async () => {
    const now = await look(folder, upTo), found: HistoryEntry[] = []
    for (const rev of now.missing) {
      const path = join(folder, `${rev}.json`), e: unknown = await readJson(path).catch(() => null)
      if (isEntry(e) && e.rev === rev) found.push({ rev, author: e.author, message: e.message, at: e.at, ...(e.proposal && { proposal: e.proposal }), ...(e.recovers !== undefined && { recovers: e.recovers }) })
      else if (!said.has(path)) said.add(path), console.warn(`[font-lab] history: ${path} cannot be read, and neither can its line: that revision is not in the list`)
    }
    for (const e of found) now.all.set(e.rev, e)
    if (!readOnly && now.open && (now.torn || found.length)) {
      // the lines as they were written, those with no number first, and two of a revision in their order
      const place = (e: unknown) => (isEntry(e) ? e.rev : -Number.MAX_VALUE)
      const lines = [...now.kept, ...found.map((e) => ({ line: JSON.stringify(e), said: e }))].sort((a, b) => place(a.said) - place(b.said))
      await aside(() => writeWhole(indexOf(folder), lines.map((l) => l.line + '\n').join(''))).catch(unlisted)
    }
    return made(now)
  })
}

// a line is listed as it is written, so what stands there may be anything
const own = (id: unknown) => (typeof id === 'string' ? id.split('~')[1] : undefined)
/** The revision that applied a proposal, if one did. Its project may have another id by now: what follows the ~ is the proposal's own. */
export const appliedIn = (saves: HistoryEntry[], proposal: string) => saves.find((e) => own(e.proposal) !== undefined && own(e.proposal) === own(proposal))?.rev

/** One save, or undefined when there is none. A damaged file is not looked into here: whoever asked for it gets the error, or what the file says. */
export const readSave = async (folder: string, rev: number) => {
  if (Number.isInteger(rev)) return readJson(join(folder, `${rev}.json`))
}
