import { readdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { aside, erase as eraseAll, flush, held, makeFolder, move as moveInTurn, pause, readJson, there, writeJson } from './disk'
import { HttpError, diskCause, notFound } from './errors'
import { namesIn } from './names'
import type { Trouble } from './errors'
import { examine } from './gate'
import { glance, open, typefaceIn } from './repair'

/** Deleted projects, whole, beside the others: no project id starts with an underscore. */
export const TRASH = '_papelera'
/** An upright family and its italic share the token in their folders' pair.json. */
export type Half = 'upright' | 'italic'
export type Pair = { id: string; half: Half }
export const pairAt = async (dir: string): Promise<Pair | null> => {
  const p = await jsonAt(join(dir, 'pair.json'))
  return typeof p?.id === 'string' && (p.half === 'upright' || p.half === 'italic') ? { id: p.id, half: p.half } : null
}
export type TrashEntry = { entry: string; id: string; family: string; rev: number; deletedAt: string; pair?: Pair; /** it cannot be opened: a damaged one comes back as it is */ trouble?: Trouble }

/** On its way out: no longer an entry. */
const GOING = '.borrando'
const ENTRY = /^([a-z0-9][a-z0-9_-]{0,63})--(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)(\d{3})Z$/
/** No colons in the time: Windows does not take them in a name. */
const entryName = (id: string, at: Date) => `${id}--${at.toISOString().replace(/[-:.]/g, '')}`
const readEntry = (entry: string) => {
  const m = ENTRY.exec(entry)
  return m && { id: m[1], deletedAt: `${m[2]}-${m[3]}-${m[4]}T${m[5]}:${m[6]}:${m[7]}.${m[8]}Z` }
}
/** The entry that a folder on its way out was: one put back by hand and erased again goes beside what was left of it, with a number. */
const goingOf = (name: string) => { const entry = name.endsWith(GOING) ? name.slice(0, -GOING.length).replace(/\.\d+$/, '') : ''; return readEntry(entry) ? entry : null }

/** Another program holds the folder, and nothing has moved. */
class Held extends Error { constructor(readonly why: NodeJS.ErrnoException) { super(why.message) } }
/** One try at moving a folder. */
export type Move = (from: string, to: string) => Promise<void>
/**
 * Windows refuses to move a folder while an antivirus or an indexer looks into it: `step` is done again a little later, up to six times in 3 s, or until `signal`.
 * The wait is out here so that a step gives back its locks before it. Others may work meanwhile, so each step looks at everything again, and whoever must keep its place in a queue takes that one around all of this.
 */
export const insist = async <T>(step: (move: Move) => Promise<T>, signal?: AbortSignal): Promise<T> => {
  for (let i = 0; ; i++) {
    try {
      return await step((from, to) => moveInTurn(from, to, i > 0).catch((e) => { throw held(e) ? new Held(e) : e }))
    } catch (e) {
      if (!(e instanceof Held)) throw e
      // Windows says the same of a folder that is open and of one that may not be moved; the others do not
      if (i === 5 && process.platform !== 'win32' && e.why.code !== 'EBUSY') throw e.why
      if (i === 5) throw new HttpError(409, 'Otro programa tiene abierta la carpeta del proyecto. Ciérralo y vuelve a intentarlo.')
      await pause(100 * 2 ** i, signal)
      signal?.throwIfAborted()
    }
  }
}
/** For whoever has no lock that others wait for. */
export const move = (from: string, to: string, signal?: AbortSignal) => insist((once) => once(from, to), signal)

const jsonAt = (path: string) => readJson(path).catch(() => null)
/** For whoever writes back what it read. One that is damaged stays as it is; one that could not be read stops everything, and the entry stays in the trash. */
const toChange = (path: string) => readJson(path).catch((e) => { if (!(e instanceof SyntaxError)) throw e })

/** Sixteen at a time, and none left running when one fails. */
const each = async (files: string[], fn: (file: string) => Promise<void>) => {
  for (let i = 0; i < files.length; i += 16) {
    const failed = (await Promise.allSettled(files.slice(i, i + 16).map(fn))).find((r) => r.status === 'rejected')
    if (failed) throw failed.reason
  }
}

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
  await writeJson(join(dir, 'project.json'), { ...(await readJson(join(dir, 'project.json'))), id })
  // its paths lead to the folder of whoever has the old id now: the next release writes another
  for (const build of ['build', 'build.prev']) await moveInTurn(join(dir, build, 'release.json'), join(dir, build, `release.${was[0]}.json`)).catch(() => {})
  // hundreds of files, a few at a time: each is on the disk before it takes its place, and their folders once, at the end, before any of it leaves the trash
  const folders = new Set<string>(), write = (f: string, data: unknown) => (folders.add(dirname(f)), writeJson(f, data, true))
  await each([...(await readdir(join(dir, 'lettering'), { recursive: true }).catch(() => [] as string[])).filter((f) => f.endsWith('.json')).map((f) => join(dir, 'lettering', f)), join(dir, 'proposals.json')], async (f) => {
    const data = await toChange(f)
    if (data) await write(f, fix(data))
  })
  await each((await readdir(join(dir, 'history')).catch(() => [] as string[])).filter((x) => x.endsWith('.json')), async (f) => {
    const snap = await toChange(join(dir, 'history', f))
    if (snap?.project) await write(join(dir, 'history', f), { ...snap, project: { ...snap.project, id } })
  })
  for (const f of folders) await flush(f)
}

/** The folder work of the bin; the store holds the locks, and gives the `move` of its try. */
export const trashOf = (root: string, under: <T>(what: string, run: Promise<T>) => Promise<T>) => {
  const bin = join(root, TRASH)
  const describe = async (entry: string): Promise<TrashEntry | null> => {
    const at = readEntry(entry), seen = at && (await glance(open(typefaceIn(join(bin, entry), at.id!))))
    if (!at || !seen) return null
    const { content: p, title, trouble } = seen, pair = await pairAt(join(bin, entry))
    return { entry, id: at.id!, deletedAt: at.deletedAt, family: p?.meta.family ?? title ?? at.id!, rev: p?.rev ?? 0, ...(pair && { pair }), ...(trouble && { trouble }) }
  }
  const list = async () =>
    (await Promise.all((await readdir(bin).catch(() => [] as string[])).map(describe))).filter((e): e is TrashEntry => !!e).sort((a, b) => b.deletedAt.localeCompare(a.deletedAt))
  /** The ids waiting here for their typeface to come back. From the folder names alone: no file is opened, and what cannot be read keeps its id. */
  const ids = async () => {
    const names = await namesIn(bin, 'The trash (_papelera, in the projects folder) cannot be read, so no id can be given out without risking one that it holds. Check that the server may read that folder, then try again.')
    return new Set(names.flatMap((entry) => readEntry(entry)?.id ?? []))
  }
  const put = async (id: string, move: Move): Promise<TrashEntry> => {
    const entry = entryName(id, new Date())
    await makeFolder(bin)
    await move(join(root, id), join(bin, entry))
    return (await describe(entry))!
  }
  /** `free` finds the id it comes back with. What it answers is one try, to be done again while the folder is held: the files are told of a new id once, since writing them is what brings an antivirus. */
  const take = (entry: string, free: (id: string) => Promise<string>) => {
    let told: string | undefined
    return async (move: Move) => {
      const e = await describe(entry)
      if (!e) throw notFound(`trash entry "${entry}"`)
      // one that is whole and not understood stays where it is, with the reason the list gives
      if (e.trouble && ['newer', 'unclear'].includes(e.trouble.kind)) throw new HttpError(422, `${e.trouble.why} Sigue en la papelera.`, { trouble: e.trouble })
      const id = await free(e.id), from = join(bin, entry)
      if (e.trouble) {
        // what cannot be read cannot be told of a new id
        if (id !== e.id) throw new HttpError(409, `«${e.family}» no se puede abrir, y otra tipografía ocupa su sitio, «${e.id}». Manda la otra a la papelera y vuelve a intentarlo.`)
        await move(from, join(root, id))
        return e
      }
      // under its own id it goes back as it was, whatever it lacks: it opened there. Only one that has to be written again passes the door
      const raw = await readJson(join(from, 'project.json')), inside: string = raw.id
      if ((id !== e.id || id !== inside) && !(told === id && inside === id)) {
        const seen = examine(raw)
        if ('why' in seen) throw new HttpError(409, id !== e.id ? `El sitio de «${e.family}», «${e.id}», está ocupado, y para volver con otro nombre este laboratorio tendría que entender todo su archivo: no le encaja «${seen.fields[0]}». Manda a la papelera la que lo ocupa, o quita su carpeta si está vacía, y vuelve a intentarlo. «${e.family}» sigue en la papelera.`
          : `El archivo de «${e.family}» dice que es «${inside}», y para devolverla a su sitio, «${e.id}», este laboratorio tendría que entenderlo todo: no le encaja «${seen.fields[0]}». Prueba a actualizar el laboratorio. «${e.family}» sigue en la papelera.`, { reason: seen.why })
        await aside(() => relabel(from, [e.id, inside], id))
      }
      told = id
      await move(from, join(root, id))
      return { ...e, id }
    }
  }
  /** What earlier tries left behind is tried once, and nobody waits for it: what is still held stays for the next time. */
  let sweeping = false
  const sweep = async (left: string[]) => {
    if (sweeping) return
    sweeping = true
    for (const f of left) await eraseAll(join(bin, f), false).catch(() => {})
    sweeping = false
  }
  /** On their way out now, each by whoever asked for it. */
  const mine = new Set<string>()
  /** For good. Out of the list in one step, so what cannot leave it is still there to restore; what an earlier try left behind goes too. Asked again for one that did not go whole, it goes on. The step needs the lock of the store, and what `rest` does, which may wait for what another program holds, does not. */
  const erase = async (entry: string, move: Move) => {
    const first = `${entry}${GOING}`, begun = !!readEntry(entry) && (await there(join(bin, first))), e = await describe(entry)
    // a trash that cannot be listed still says whether the first is there
    const names = [...new Set([...(begun ? [first] : []), ...(await readdir(bin).catch(() => [] as string[])).filter((f) => goingOf(f) === entry)])]
    if (!names.length && !e) throw notFound(`trash entry "${entry}"`)
    if (e) {
      // one that is there again takes a name of its own: what is left of it may be held, and nobody waits for that here
      let going = first
      for (let n = 2; await there(join(bin, going)); n++) going = `${entry}.${n}${GOING}`
      await move(join(bin, entry), join(bin, going))
      names.push(going)
    }
    for (const f of names) mine.add(f)
    const rest = async () => {
      const went = await Promise.allSettled(names.map((f) => eraseAll(join(bin, f))))
      for (const f of names) mine.delete(f)
      const left = (await readdir(bin).catch(() => [] as string[])).filter((f) => !mine.has(f) && !names.includes(f) && goingOf(f))
      void under(TRASH, sweep(left))
      const x = went.find((r) => r.status === 'rejected')?.reason
      if (x) {
        const cause = diskCause(x, root)
        throw cause ? new HttpError(500, `Ya no está en la papelera ni se puede recuperar, pero parte de sus archivos sigue en el disco: ${cause}`, 'erased-in-part') : x
      }
      return e ?? { entry, ...readEntry(entry)!, family: readEntry(entry)!.id, rev: 0 }
    }
    return { rest }
  }
  return { list, ids, put, take, erase }
}
