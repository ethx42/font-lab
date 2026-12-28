import { constants, existsSync, statSync } from 'node:fs'
import { access, stat } from 'node:fs/promises'
import { dirname, join, relative, sep } from 'node:path'

export class HttpError extends Error {
  constructor(public status: 400 | 403 | 404 | 409 | 415 | 422 | 500 | 503, message: string, public extra: Record<string, unknown> = {}) {
    super(message)
  }
}

/** Where a damaged document can go back to. With `choices` its files do not tell which one it was at, and the designer says. `passed`: newer ones that cannot be read. */
export type Choice = { rev: number; at: string; message: string; /** it was the document's, for certain */ sure: boolean }
export type Good = { rev: number; at: string }
export type Recover = { rev: number; at: string; choices?: Choice[]; passed?: number[] }
/**
 * Why a document that is there cannot be opened, in the words of the designer:
 *   - `damaged`: what its file holds is no document of any lab. `lost`: it has a past and no file. Only these two are repaired, by whoever sends back the `digest` they were told;
 *   - `newer`: it says that it needs something this lab does not have. `unclear`: whole, not understood, and nothing in it says why. `unreadable`: the disk did not let it be read. These three are left alone.
 * `reads`: when there is nothing to recover, or nothing that may be, the newest revision that this lab reads well: the work is not lost.
 */
export type Trouble = { kind: 'damaged' | 'lost' | 'newer' | 'unclear' | 'unreadable'; why: string; digest?: string; recover?: Recover; reads?: Good }
/** `title` and `last`: its name, and the last of it that can be read, for the lists. */
export class Unopenable extends HttpError {
  constructor(readonly trouble: Trouble, readonly title: string, readonly last?: unknown, /** 503: it may be read in a moment */ status: 422 | 503 = 422) { super(status, trouble.why, { trouble }) }
}

type Refusal = { code?: string; path?: string; /** where it was writing */ writing?: string; /** what does not let the lab write, when it can be told */ shut?: { path: string; file: boolean } }
const codeOf = (e: unknown) => (e as Refusal | null)?.code ?? { 1: 'EPERM', 13: 'EACCES', 28: 'ENOSPC', 30: 'EROFS', 69: 'EDQUOT', 122: 'EDQUOT' }[/\[Errno (\d+)\]/.exec(String(e))?.[1] ?? ''] ?? ''
const denied = (code: string) => ['EACCES', 'EPERM'].includes(code)
/** The first of them that does not let the lab write; of one that is not there, the folder that would hold it. Windows tells it only of a file. */
const shutOf = async (paths: string[]): Promise<Refusal['shut']> => {
  for (let path of paths) {
    let is = await stat(path).catch(() => null)
    while (!is && dirname(path) !== path) is = await stat(path = dirname(path)).catch(() => null)
    const file = !!is && !is.isDirectory()
    if (is && await access(path, file ? constants.W_OK : constants.W_OK | constants.X_OK).then(() => false, (e) => denied(codeOf(e)))) return { path, file }
  }
}
/** Says of a failure that it was in writing there, and which of the `suspects` refused. Not to be allowed is said the same way of a read, and that one is no save lost. */
export const inWriting = (path: string, ...suspects: string[]) => async (e: unknown): Promise<never> => {
  if (e instanceof Error && !('writing' in e)) Object.assign(e, { writing: path, ...(denied(codeOf(e)) && { shut: await shutOf(suspects.length ? suspects : [path]) }) })
  throw e
}

const ofTypeface = (id: string) => `el laboratorio no tiene permiso para escribir en la carpeta de esta tipografía («${id}», dentro de la carpeta de proyectos). Da permiso de escritura a esa carpeta y vuelve a intentarlo.`
/** For what a change has to look at before it writes: when the folder is shut, it is one of writing there. Any other failure stays one of reading. */
export const behind = (folder: string) => async (e: unknown): Promise<never> => {
  if (!denied(codeOf(e)) || !(await shutOf([folder]))) throw e
  return inWriting(folder)(e)
}
/** The compiler says of a file that it may not have it, and not what for. One that is not there it was making. */
const making = (e: unknown) => {
  const path = /\[Errno 13\][^'"]*(['"])(.+?)\1/.exec(String(e))?.[2]
  try {
    return !!path && !statSync(path, { throwIfNoEntry: false })
  } catch {
    return false
  }
}
/**
 * Why the disk did not take what was written, and the way out: in the folder of the typeface `id`, or in `root`, the projects folder. Undefined for any other failure.
 * The compiler tells the system's errors by their number, and a quota has one on each system.
 */
export const diskCause = (e: unknown, root: string, id?: string) => {
  const code = codeOf(e), { shut, writing } = (e ?? {}) as Refusal
  if (code === 'ENOSPC') return 'el disco está lleno. Libera espacio y vuelve a intentarlo.'
  if (code === 'EDQUOT') return 'se acabó el espacio que tu usuario tiene asignado en el disco. Borra archivos tuyos o pide más espacio, y vuelve a intentarlo.'
  if (code === 'EROFS') return id === undefined ? 'el laboratorio no tiene permiso para escribir en la carpeta de proyectos: su disco es de solo lectura. Haz que se pueda escribir en ese disco, o lleva la carpeta a otro, y vuelve a intentarlo.'
    : `el laboratorio no tiene permiso para escribir en la carpeta de esta tipografía («${id}», dentro de la carpeta de proyectos): su disco es de solo lectura. Haz que se pueda escribir en ese disco, o lleva la carpeta de proyectos a otro, y vuelve a intentarlo.`
  if (!denied(code) || (!writing && !making(e))) return
  // as it is seen from the projects folder; '' is that folder
  const at = relative(root, shut?.path ?? writing ?? join(root, id ?? '')).split(sep).join('/'), name = at.startsWith('..') ? '' : at
  if (!shut || name !== at) return `el sistema dice que el laboratorio no tiene permiso para escribir en ${name ? `«${name}», dentro de la carpeta de proyectos` : 'la carpeta de proyectos'}, y no dice qué lo impide. Revisa los permisos de ese lugar y que ningún otro programa lo tenga abierto, y vuelve a intentarlo.`
  return shut.file ? `el laboratorio no tiene permiso para cambiar el archivo «${name}», dentro de la carpeta de proyectos. Da permiso de escritura a ese archivo y vuelve a intentarlo.`
  : !name ? 'el laboratorio no tiene permiso para escribir en la carpeta de proyectos. Da permiso de escritura a esa carpeta y vuelve a intentarlo.'
  : /^[a-z0-9][^/]*$/.test(name) ? ofTypeface(name)
  : `el laboratorio no tiene permiso para escribir en la carpeta «${name}», dentro de la carpeta de proyectos. Da permiso de escritura a esa carpeta y vuelve a intentarlo.`
}

/** What whoever asked for a change is told when the disk did not take it. Undefined for any other failure. `part`: something of what was asked had gone in before. */
export const unsaved = (e: unknown, root: string, part = false) => {
  const { writing, path } = (e ?? {}) as Refusal
  if (e instanceof HttpError || (!writing && !['ENOSPC', 'EDQUOT', 'EROFS'].includes(codeOf(e)))) return
  const id = relative(root, writing ?? path ?? root).split(sep)[0]!, cause = diskCause(e, root, /^[a-z0-9]/.test(id) && existsSync(join(root, id)) ? id : undefined)
  return cause && (part ? `Se guardó solo una parte: ${cause} Antes de repetirlo, mira lo que ya quedó.` : `No se guardó: ${cause}`)
}
/** A proposal is in the document, and the disk did not take the note that says so. */
export const unnoted = (root: string, id: string, rev?: number) => (e: unknown): never => {
  const cause = rev === undefined ? undefined : diskCause(e, root, id)
  throw cause ? new HttpError(500, `La propuesta se aplicó (revisión ${rev}), pero no se pudo anotar como aceptada: ${cause} No se aplicará dos veces.`) : e
}

export const notFound = (what: string) => new HttpError(404, `${what} not found`)
export const badRequest = (msg: string) => new HttpError(400, msg)
export const readOnly = () => new HttpError(403, 'Solo lectura — demo pública: este servidor no acepta cambios.', { readOnly: true })
/** The same methods, every one refusing: what a store that is read-only has for writing. */
export const refusing = <T extends object>(writes: T): T => Object.fromEntries(Object.keys(writes).map((name) => [name, async () => { throw readOnly() }])) as T
