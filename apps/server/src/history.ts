import { readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { disk, flush, isFolder, readJson, readText, writeJson, writeWhole } from './disk'

export type HistoryEntry = {
  rev: number
  author: string
  message: string
  at: string
  /** The proposal this save applied: written with the save, so that whoever finds the proposal still open knows it was. */
  proposal?: string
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
 */
export const saveWithHistory = async (folder: string, entry: HistoryEntry, body: object, document: { path: string; data: unknown }) => {
  await writeJson(join(folder, `${entry.rev}.json`), { ...entry, ...body }, true)
  await flush(folder)
  await writeJson(document.path, document.data)
  await disk.append(indexOf(folder), JSON.stringify(entry) + '\n').catch(unlisted)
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
      if (isEntry(e) && e.rev === rev) found.push({ rev, author: e.author, message: e.message, at: e.at, ...(e.proposal && { proposal: e.proposal }) })
      else if (!said.has(path)) said.add(path), console.warn(`[font-lab] history: ${path} cannot be read, and neither can its line: that revision is not in the list`)
    }
    for (const e of found) now.all.set(e.rev, e)
    if (!readOnly && now.open && (now.torn || found.length)) {
      // the lines as they were written, those with no number first, and two of a revision in their order
      const place = (e: unknown) => (isEntry(e) ? e.rev : -Number.MAX_VALUE)
      const lines = [...now.kept, ...found.map((e) => ({ line: JSON.stringify(e), said: e }))].sort((a, b) => place(a.said) - place(b.said))
      await writeWhole(indexOf(folder), lines.map((l) => l.line + '\n').join('')).catch(unlisted)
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
  if (!Number.isInteger(rev)) return undefined
  const path = join(folder, `${rev}.json`)
  // a folder of that name is no save
  return readJson(path).catch(async (e) => {
    if (!(await isFolder(path))) throw e
  })
}
