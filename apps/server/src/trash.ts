import { mkdir, readdir, rename, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { HttpError, notFound } from './errors'
import { checkProject } from './gate'

/** Deleted projects, whole, beside the others: no project id starts with an underscore. */
export const TRASH = '_papelera'
/** An upright family and its italic share the token in their folders' pair.json. */
export type Half = 'upright' | 'italic'
export type Pair = { id: string; half: Half }
export const pairAt = async (dir: string): Promise<Pair | null> => {
  const p = await jsonAt(join(dir, 'pair.json'))
  return typeof p?.id === 'string' && (p.half === 'upright' || p.half === 'italic') ? { id: p.id, half: p.half } : null
}
export type TrashEntry = { entry: string; id: string; family: string; rev: number; deletedAt: string; pair?: Pair }

/** On its way out: no longer an entry. */
const GOING = '.borrando'
const ENTRY = /^([a-z0-9][a-z0-9_-]{0,63})--(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)(\d{3})Z$/
/** No colons in the time: Windows does not take them in a name. */
const entryName = (id: string, at: Date) => `${id}--${at.toISOString().replace(/[-:.]/g, '')}`
const readEntry = (entry: string) => {
  const m = ENTRY.exec(entry)
  return m && { id: m[1], deletedAt: `${m[2]}-${m[3]}-${m[4]}T${m[5]}:${m[6]}:${m[7]}.${m[8]}Z` }
}

/** Windows refuses to move a folder while an antivirus or an indexer looks into it: wait a little before giving up. */
const move = async (from: string, to: string) => {
  for (let i = 0; ; i++) {
    try {
      return await rename(from, to)
    } catch (e) {
      if (!['EPERM', 'EBUSY', 'EACCES'].includes((e as NodeJS.ErrnoException).code ?? '')) throw e
      if (i === 5) throw new HttpError(409, 'Otro programa tiene abierta la carpeta del proyecto. Ciérralo y vuelve a intentarlo.')
      await Bun.sleep(100 * 2 ** i)
    }
  }
}

const jsonAt = (path: string) => Bun.file(path).json().catch(() => null)

/** Everything inside that names its own project takes the new id: the project and its past, its proposals, and the pieces set in its letters. */
const relabel = async (dir: string, was: string[], id: string) => {
  const own = (v: string) => was.find((w) => v.startsWith(`${w}~`))
  const fix = (v: unknown, key = ''): unknown =>
    Array.isArray(v) ? v.map((x) => fix(x))
    : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fix(x, k)]))
    : typeof v !== 'string' ? v
    : was.includes(v) && ['project', 'projectId', 'font'].includes(key) ? id
    : key === 'id' && own(v) ? `${id}${v.slice(own(v)!.length)}`
    : v
  // first, so that a try cut short is known by its id and finished by the next one
  await Bun.write(join(dir, 'project.json'), JSON.stringify({ ...(await jsonAt(join(dir, 'project.json'))), id }, null, 2))
  // its paths lead to the folder of whoever has the old id now: the next release writes another
  await rename(join(dir, 'build', 'release.json'), join(dir, 'build', `release.${was[0]}.json`)).catch(() => {})
  const files = [...(await readdir(join(dir, 'lettering'), { recursive: true }).catch(() => [] as string[])).filter((f) => f.endsWith('.json')).map((f) => join(dir, 'lettering', f)), join(dir, 'proposals.json')]
  for (const f of files) {
    const data = await jsonAt(f)
    if (data) await Bun.write(f, JSON.stringify(fix(data), null, 2))
  }
  for (const f of (await readdir(join(dir, 'history')).catch(() => [] as string[])).filter((x) => x.endsWith('.json'))) {
    const snap = await jsonAt(join(dir, 'history', f))
    if (snap?.project) await Bun.write(join(dir, 'history', f), JSON.stringify({ ...snap, project: { ...snap.project, id } }, null, 2))
  }
}

/** The folder work of the bin; the store holds the locks. */
export const trashOf = (root: string) => {
  const bin = join(root, TRASH)
  const describe = async (entry: string): Promise<TrashEntry | null> => {
    const at = readEntry(entry), p = at && (await jsonAt(join(bin, entry, 'project.json')))
    if (!at || !p) return null
    const pair = await pairAt(join(bin, entry))
    return { entry, ...at, family: p.meta?.family ?? at.id, rev: p.rev ?? 0, ...(pair && { pair }) }
  }
  const list = async () =>
    (await Promise.all((await readdir(bin).catch(() => [] as string[])).map(describe))).filter((e): e is TrashEntry => !!e).sort((a, b) => b.deletedAt.localeCompare(a.deletedAt))
  /** The ids waiting here for their typeface to come back. From the folder names alone: no file is opened, and what cannot be read keeps its id. */
  const ids = async () => {
    // only a trash that is not there is an empty one: not knowing what it holds, no id is safe to give
    const names = await readdir(bin).catch((e: NodeJS.ErrnoException) => {
      if (e.code === 'ENOENT') return [] as string[]
      console.error(`[font-lab] ${bin}: ${e.message}`)
      throw new HttpError(503, 'The trash (_papelera, in the projects folder) cannot be read, so no id can be given out without risking one that it holds. Check that the server may read that folder, then try again.')
    })
    return new Set(names.flatMap((entry) => readEntry(entry)?.id ?? []))
  }
  const put = async (id: string): Promise<TrashEntry> => {
    const entry = entryName(id, new Date())
    await mkdir(bin, { recursive: true })
    await move(join(root, id), join(bin, entry))
    return (await describe(entry))!
  }
  /** `free` finds the id it comes back with. */
  const take = async (entry: string, free: (id: string) => Promise<string>) => {
    const e = await describe(entry)
    if (!e) throw notFound(`trash entry "${entry}"`)
    const id = await free(e.id), from = join(bin, entry), inside: string = checkProject(await jsonAt(join(from, 'project.json')), 'not restored').id
    if (id !== e.id || id !== inside) await relabel(from, [e.id, inside], id)
    await move(from, join(root, id))
    return { ...e, id }
  }
  /** For good. Out of the list in one step, so what cannot be erased whole is still there to restore; what an earlier try left behind goes too. */
  const erase = async (entry: string) => {
    const e = await describe(entry)
    if (!e) throw notFound(`trash entry "${entry}"`)
    await move(join(bin, entry), join(bin, `${entry}${GOING}`))
    for (const f of await readdir(bin)) if (f.endsWith(GOING) && readEntry(f.slice(0, -GOING.length))) await rm(join(bin, f), { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }).catch(() => {})
    return e
  }
  return { list, ids, put, take, erase }
}
