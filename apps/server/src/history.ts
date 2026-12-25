import { readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { absent, disk, readJson, writeJson, writeWhole } from './disk'

export type HistoryEntry = {
  rev: number
  author: string
  message: string
  at: string
  /** The proposal this save applied: written with the save, so that whoever finds the proposal still open knows it was. */
  proposal?: string
}
type Alone = <T>(fn: () => Promise<T>) => Promise<T>

const isEntry = (e: any): e is HistoryEntry => Number.isInteger(e?.rev) && [e.author, e.message, e.at].every((x) => typeof x === 'string')
const parse = (line: string): unknown => {
  try {
    return JSON.parse(line)
  } catch {
    return null
  }
}
const indexOf = (folder: string) => join(folder, 'index.jsonl')
/** The list can wait: what it says is in the saves too. */
const unlisted = (e: unknown) => console.warn(`[font-lab] history index: ${e instanceof Error ? e.message : e}`)

/**
 * Saves a document and its past. The save is done when `document` is in its place, and only then:
 *   1. history/<rev>.json, the whole of what is being saved, so that nothing is ever replaced by something kept nowhere;
 *   2. the document;
 *   3. a line of history/index.jsonl, a shorter way of reading what 1 already says. Missing or torn, `readHistory` makes it good.
 */
export const saveWithHistory = async (folder: string, entry: HistoryEntry, body: object, document: { path: string; data: unknown }) => {
  await writeJson(join(folder, `${entry.rev}.json`), { ...entry, ...body })
  await writeJson(document.path, document.data)
  await disk.append(indexOf(folder), JSON.stringify(entry) + '\n').catch(unlisted)
}

const look = async (folder: string, upTo: number) => {
  const [text, files] = await Promise.all([Bun.file(indexOf(folder)).text().catch((e) => (absent(e) ? '' : null)), readdir(folder).catch(() => [] as string[])])
  const lines = (text ?? '').split('\n').filter((l) => l.trim()).map(parse), good = lines.filter(isEntry)
  // a save cut short leaves its number to the next one: the last line is the one that counts
  const all = new Map(good.map((e) => [e.rev, e]))
  const missing = files.flatMap((f) => /^(\d+)\.json$/.exec(f)?.[1] ?? []).map(Number).filter((rev) => rev <= upTo && !all.has(rev))
  // a list that is there and cannot be opened just now is not written over
  return { all, missing, torn: good.length < lines.length, open: text !== null }
}

/** Said once each, and not every time somebody looks. */
const said = new Set<string>()

/**
 * Every save up to `upTo`, the newest first. That is the revision of the document: a save that got as far as its first step and no further was never made.
 * A line that is not there, or cannot be read, is taken from its save, and the list is written again so that it is paid for once.
 * `alone` is the lock of whoever saves here: only what must be made good waits for it.
 * `readOnly`: the list is as whole, and nothing is written.
 */
export const readHistory = async (folder: string, upTo: number, alone: Alone, readOnly: boolean): Promise<HistoryEntry[]> => {
  const made = ({ all }: { all: Map<number, HistoryEntry> }) => [...all.values()].filter((e) => e.rev <= upTo).sort((a, b) => b.rev - a.rev)
  const seen = await look(folder, upTo)
  if (!seen.missing.length && !seen.torn) return made(seen)
  return alone(async () => {
    const now = await look(folder, upTo), before = now.all.size
    for (const rev of now.missing) {
      const path = join(folder, `${rev}.json`), e: unknown = await readJson(path).catch(() => null)
      if (isEntry(e) && e.rev === rev) now.all.set(rev, { rev, author: e.author, message: e.message, at: e.at, ...(e.proposal && { proposal: e.proposal }) })
      else if (!said.has(path)) said.add(path), console.warn(`[font-lab] history: ${path} cannot be read, and neither can its line: that revision is not in the list`)
    }
    if (!readOnly && now.open && (now.torn || now.all.size > before)) {
      const lines = [...now.all.values()].sort((a, b) => a.rev - b.rev).map((e) => JSON.stringify(e) + '\n')
      await writeWhole(indexOf(folder), lines.join('')).catch(unlisted)
    }
    return made(now)
  })
}

const own = (id?: string) => id?.split('~')[1]
/** The revision that applied a proposal, if one did. Its project may have another id by now: what follows the ~ is the proposal's own. */
export const appliedIn = (saves: HistoryEntry[], proposal: string) => saves.find((e) => e.proposal && own(e.proposal) === own(proposal))?.rev

/** One save, or undefined when there is none. A damaged file is not looked into here: whoever asked for it gets the error, or what the file says. */
export const readSave = async (folder: string, rev: number) => (Number.isInteger(rev) ? readJson(join(folder, `${rev}.json`)) : undefined)
