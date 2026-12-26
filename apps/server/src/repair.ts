import { readdir, rm } from 'node:fs/promises'
import { basename, dirname, join } from 'node:path'
import type { Project } from '@lab/engine'
import { readBytes, readJson, readText, writeWhole } from './disk'
import { HttpError } from './errors'
import { checkProject } from './gate'
import { appliedIn, saveWithHistory, type HistoryEntry } from './history'
import { move } from './trash'

/** A document that cannot be read, and what its own past says of where it was. Reading here writes nothing. */

/** The file of a project is all there, as far as listing and opening it goes. What the schema asks is asked at the door (`checkProject`), not of what is stored. */
export const isProject = (p: any): p is Project => typeof p?.id === 'string' && Number.isInteger(p.rev) && typeof p.meta?.family === 'string' && Array.isArray(p.masters) && p.masters.length > 0
/** null when what is there does not parse. Any other failure to read says nothing of the file, and is thrown. */
const parsed = (path: string) => readJson(path).catch((e) => { if (e instanceof SyntaxError) return null; throw e })

const namesOf = (folder: string) => readdir(folder).catch(() => [] as string[])
const revsOf = (names: string[]) => names.flatMap((f) => /^(\d+)\.json$/.exec(f)?.[1] ?? []).map(Number)

/** The lab may not read the file, which says nothing against it: nothing is offered in its place, and nothing is written over it. */
const unreadable = (path: string, e: unknown) => {
  const code = (e as { code?: string }).code ?? '', file = basename(path), where = `«${file}», en la carpeta «${basename(dirname(path))}»`
  return new HttpError(422, ['EACCES', 'EPERM'].includes(code)
    ? `El laboratorio no tiene permiso para leer el archivo ${where}. No se ha cambiado nada: da permiso de lectura a ese archivo y a su carpeta, y vuelve a abrirlo.`
    : `El disco no dejó leer el archivo ${where}${code && ` (${code})`}. No se ha cambiado nada: comprueba que el disco está conectado y vuelve a abrirlo.`, { damaged: true, unreadable: true })
}

/** A document: null when there is none, `damaged` when its file does not hold one, or is lost and its history is there. It throws when the file cannot be read. */
export const documentAt = async <T>({ path, folder }: { path: string; folder: string }, as: (raw: any) => T | null): Promise<T | 'damaged' | null> => {
  const read = () => parsed(path).catch((e) => { throw unreadable(path, e) }), raw = await read()
  if (raw !== undefined) return as(raw) ?? 'damaged'
  // a project comes from the bin and goes to it in one step, so one look at the folder tells a file that is lost from one that was not here yet
  const names = await readdir(dirname(path)).catch(() => null)
  if (!names) return null
  if (!names.includes(basename(path))) return revsOf(await namesOf(folder)).length ? 'damaged' : null
  const late = await read()
  return late === undefined ? null : as(late) ?? 'damaged'
}
export const projectAt = (dir: string) => documentAt(projectPast(dir), (p) => (isProject(p) ? p : null))

export type Choice = { rev: number; at: string; message: string; /** it was applied, for certain */ sure: boolean }
/** Where a damaged document can go back to. With `choices` its files do not tell which one it was at, and the designer says. */
export type Recover = { rev: number; at: string; choices?: Choice[] }
/** `read` makes the document out of one of its saves, or null. */
export type Kept<T> = { path: string; folder: string; proposals: string; read: (save: any) => T | null }

/** The revision the file says it is at, however damaged what follows is. */
const revOf = async (path: string) => {
  const bytes = await readBytes(path).catch(() => undefined), said = bytes && /^ {2}"rev": (\d+),?\r?\n/m.exec(new TextDecoder().decode(bytes))?.[1]
  return said ? Number(said) : undefined
}

const stampOf = (at: string) => at.replace(/[-:.]/g, '')
/** A revision that a recovery passed over, out of the history under a name nothing reads. */
const ASIDE = /^(\d+)\.json\.(\w+)\.descartada$/

type Known = { line: boolean; proposal?: string; /** a recovery: the revision it brought back */ recovers?: number; at?: string }
/**
 * Whether each revision was the document's. A save goes to the history, then into the document, then into the list, so it was if it has its line, if the document says so,
 * if another was saved on top of it, or if its proposal is noted as accepted by it. It was not, if the document says so, if its proposal went in as another, or if a recovery passed it over.
 * What is left is `maybe`: the last save before a stop, with nothing to tell whether it reached the document. That its proposal was rejected tells nothing: it can be while the document cannot be read.
 */
const judge = async <T>({ path, folder, proposals: list }: Kept<T>) => {
  const [at, text, names, proposals] = await Promise.all([revOf(path), readText(join(folder, 'index.jsonl')), namesOf(folder), parsed(list).catch(() => null)])
  const files = new Map(revsOf(names).map((rev) => [rev, `${rev}.json`]))
  // a line cut short was begun all the same, once the document was in its place
  const lines = new Set([...(text ?? '').matchAll(/^\{"rev":(\d+),/gm)].map((m) => Number(m[1])))
  const known = new Map<number, Known>()
  const learn = (revs: Iterable<number>) => Promise.all([...revs].map(async (rev) => {
    const save = await parsed(join(folder, files.get(rev) ?? `${rev}.json`)).catch(() => null)
    known.set(rev, { line: lines.has(rev), proposal: save?.proposal, at: String(save?.at ?? ''), ...(Number.isInteger(save?.recovers) && { recovers: save.recovers }) })
  }))
  const weigh = () => {
    const was = new Set<number>(), passed = new Set<number>(), copies = new Map<number, number>()
    for (const [rev, { line, recovers }] of [...known].sort(([a], [b]) => b - a)) {
      // one that did not get to its end tells nothing of the others
      if (recovers !== undefined && !line && rev !== at && !was.has(rev)) copies.set(rev, recovers)
      else {
        const from = recovers ?? rev - 1
        was.add(from)
        for (let r = from + 1; r < rev; r++) passed.add(r)
      }
    }
    return { was, passed, copies }
  }
  await learn(new Set([...lines, ...files.keys()]))
  const { copies: cut } = weigh(), saved = [...known].flatMap(([rev, k]) => (k.recovers !== undefined && !cut.has(rev) ? [k.at!] : []))
  // a recovery that got to its end is in the list, or is one of the saves; what another took out of the history is still in doubt
  const ended = new Set([...[...(text ?? '').matchAll(/"at":"([^"]+)"/g)].map((m) => m[1]), ...saved].map(stampOf)), aside = new Map<number, string>()
  for (const name of names) {
    const [, rev, stamp] = ASIDE.exec(name) ?? []
    if (rev && !files.has(Number(rev)) && !ended.has(stamp)) aside.set(Number(rev), name)
  }
  for (const [rev, name] of aside) files.set(rev, name)
  await learn(aside.keys())
  const { was, passed, copies } = weigh()
  const furthest = Math.max(-1, ...was, ...lines)
  const verdict = (rev: number): 'yes' | 'no' | 'maybe' => {
    const { line, proposal } = known.get(rev)!, behind = at !== undefined && rev > at
    if (rev === at || was.has(rev)) return 'yes'
    // labs of before wrote the line first
    if (line) return behind ? 'maybe' : 'yes'
    const p = proposal && Array.isArray(proposals) ? proposals.find((x) => appliedIn([{ rev, proposal } as HistoryEntry], String(x?.id)) !== undefined) : undefined
    if (p?.status === 'accepted') return p.appliedRev === rev ? 'yes' : 'no'
    return passed.has(rev) || (behind && at >= furthest) ? 'no' : 'maybe'
  }
  return { files: new Map([...files].sort(([a], [b]) => b - a)), aside, copies, verdict, lines, next: Math.max(-1, at ?? -1, ...lines, ...files.keys()) + 1 }
}

/** The newest revision that was the document's and can be read, and with it the newer ones that may have been. Null when none can. */
export const lastGood = async <T>(kept: Kept<T>) => {
  const { files, copies, verdict, ...known } = await judge(kept), all: (Choice & { content: T })[] = []
  for (const [rev, name] of files) {
    const told = verdict(rev), save = told === 'no' ? null : await parsed(join(kept.folder, name)).catch(() => null), content = save && kept.read(save)
    if (!content) continue
    all.push({ rev, at: String(save.at ?? ''), message: String(save.message ?? ''), sure: told === 'yes', content })
    if (told === 'yes') break
  }
  // a recovery cut short is worth something only when what it brought back is lost
  const found = all.filter((x) => !all.some((y) => y.rev === copies.get(x.rev))), best = found.find((x) => x.sure) ?? found[0]
  if (!best) return null
  const recover: Recover = { rev: best.rev, at: best.at, ...(found.some((x) => !x.sure) && { choices: found.map(({ content: _, ...c }) => c) }) }
  return { ...known, content: best.content, recover, found, never: (rev: number) => [...files.keys()].filter((r) => r !== rev && !known.lines.has(r) && verdict(r) !== 'yes') }
}

/**
 * A document as the lists tell of it, or null when there is none. One with `damaged` cannot be opened until the designer recovers it, and without `recover` there is nothing to go back to.
 * `unreadable`: its file may be good, and this is why it cannot be read.
 */
export type Glance<T> = { content?: T; flags: { damaged?: true; recover?: Recover; unreadable?: string } }
export const glance = async <T>(look: () => Promise<T | 'damaged' | null>, kept: Kept<T>): Promise<Glance<T> | null> => {
  let unreadable: string | undefined
  const state = await look().catch((e) => {
    if (!(e instanceof HttpError) || !e.extra.unreadable) return null
    unreadable = e.message
    return 'damaged' as const
  })
  if (!state) return null
  if (state !== 'damaged') return { content: state, flags: {} }
  const last = await lastGood(kept).catch(() => null)
  return { content: last?.content, flags: { damaged: true, ...(unreadable ? { unreadable } : last && { recover: last.recover }) } }
}

/** The way back, in the words of the error. */
const wayBack = ({ rev, choices }: Recover) =>
  !choices ? `vuelve a su revisión ${rev}, la última que se puede leer.`
  : choices.length === 1 ? `puede volver a su revisión ${rev}, aunque no se sabe si llegó a guardarse.`
  : `elige entre su ${choices.map((c) => `revisión ${c.rev}`).join(' y su ')}, porque no se sabe si la última llegó a guardarse.`
/** Only the designer's «Recuperar» brings it back. */
const damaged = (message: string) => new HttpError(422, message, { damaged: true })
export const damagedProject = (id: string, last: { content: Project; recover: Recover } | null) => damaged(last
  ? `El archivo de «${last.content.meta.family}» está dañado y no se puede abrir. En el laboratorio, abre el menú de tipografías y pulsa «Recuperar…»: ${wayBack(last.recover)}`
  : `El archivo de «${id}» está dañado y ninguna de sus revisiones se puede leer. No se ha borrado nada: su carpeta sigue en el disco, por si tienes una copia de seguridad de project.json.`)
export const damagedPiece = (name: string, last: { recover: Recover } | null) => damaged(last
  ? `El archivo de la pieza «${name}» está dañado y no se puede abrir. En Composición, pulsa «Recuperar…»: ${wayBack(last.recover)}`
  : `El archivo de la pieza «${name}» está dañado y ninguna de sus revisiones se puede leer. No se ha borrado nada: sigue en la carpeta lettering de su tipografía.`)

const sound = (p: unknown) => {
  try {
    return isProject(p) ? checkProject(p) : null
  } catch (e) {
    if (e instanceof HttpError) return null
    throw e
  }
}
export const projectPast = (dir: string): Kept<Project> => ({ path: join(dir, 'project.json'), folder: join(dir, 'history'), proposals: join(dir, 'proposals.json'), read: (save) => sound(save.project) })

/** The bytes of a file beside it, on the disk, under a name nothing reads. Null when there is no file. */
const copyAside = async (path: string, stamp: string) => {
  const bytes = await readBytes(path), copy = `${path}.${stamp}.danado`
  if (!bytes) return null
  await writeWhole(copy, bytes)
  return basename(copy)
}

/**
 * The document goes on from one of its revisions, as a new one: nothing is written over, and the damaged file stays beside it.
 * What was in doubt and not chosen, or never was, leaves the history for a name nothing reads: a revision below the document's is taken for one of its own.
 * `as` is the document at its new number, and `wrap` how its history holds it. The caller has the lock.
 */
export const recover = async <T>(kept: Kept<T>, last: NonNullable<Awaited<ReturnType<typeof lastGood<T>>>>, chosen: number | undefined, as: (content: T, rev: number, at: string) => T, wrap: (doc: T) => object) => {
  if (chosen === undefined && last.recover.choices) throw new HttpError(409, `No se sabe cuál fue la última revisión que se guardó. Abre «Recuperar…» y elige una.`, { recover: last.recover })
  const back = last.found.find((x) => x.rev === (chosen ?? last.recover.rev))
  if (!back) throw new HttpError(409, `La revisión ${chosen} no es una de las que se pueden recuperar. Vuelve a abrir «Recuperar…» y elige otra.`, { recover: last.recover })
  const at = new Date().toISOString(), stamp = stampOf(at), file = await copyAside(kept.path, stamp), doc = as(back.content, last.next, at)
  const entry: HistoryEntry = { rev: last.next, author: 'designer', message: `Recuperada de la revisión ${back.rev}`, at }, moved: [string, string][] = []
  try {
    // back to where they were before a recovery that was cut
    for (const [rev, name] of last.aside) await move(join(kept.folder, name), join(kept.folder, `${rev}.json`))
    for (const rev of last.never(back.rev)) {
      const from = join(kept.folder, `${rev}.json`), to = `${from}.${stamp}.descartada`
      await move(from, to)
      moved.push([from, to])
    }
    await saveWithHistory(kept.folder, entry, { ...wrap(doc), recovers: back.rev }, { path: kept.path, data: doc })
  } catch (e) {
    if (file) await rm(join(dirname(kept.path), file), { force: true }).catch(() => {})
    for (const [from, to] of moved) await move(to, from).catch((x) => console.error(`[font-lab] ${to}: ${x}`))
    throw e
  }
  return { doc, entry, from: back.rev, kept: file }
}
