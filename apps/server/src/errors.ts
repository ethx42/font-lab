import { constants, existsSync } from 'node:fs'
import { access, stat } from 'node:fs/promises'
import { dirname, isAbsolute, join, relative, sep } from 'node:path'
import type { What } from '@lab/lettering'

type Extra = Record<string, unknown>
/** A failure of the lab (5xx) says what happened (`FAILURES`), or null when its words are not for the designer. */
export class HttpError extends Error {
  readonly what: What | null
  readonly extra: Extra
  constructor(status: 400 | 403 | 404 | 409 | 415 | 422, message: string, extra?: Extra)
  constructor(status: 500 | 503, message: string, what: What | null, extra?: Extra)
  constructor(readonly status: 400 | 403 | 404 | 409 | 415 | 422 | 500 | 503, message: string, ...[one, two]: [Extra?] | [What | null, Extra?]) {
    super(message)
    const failed = status === 500 || status === 503
    this.what = failed ? (one as What | null) : null
    this.extra = (failed ? two : (one as Extra | undefined)) ?? {}
  }
  /** The same one, with more to say. */
  saying(message: string, extra = this.extra) {
    const { status, what } = this
    return status === 500 || status === 503 ? new HttpError(status, message, what, extra) : new HttpError(status, message, extra)
  }
}

/** Whoever asked has gone, and nobody reads it. */
export const abandoned = () => new HttpError(503, 'Request abandoned', null)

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
  constructor(readonly trouble: Trouble, readonly title: string, readonly last?: unknown, /** 503: it may be read in a moment */ status: 422 | 503 = 422) { super(status as 503, trouble.why, (status === 503 ? { code: 'unreadable', again: true } : { trouble }) as What, { trouble }) }
}

/** What failed on the disk, said by the operation itself and never guessed from the code or the text: the lab was `writing` there (a file, a folder, another name, a removal) or `reading`. */
type Refusal = { code?: string; writing?: string; reading?: string; /** what does not let the lab write, when it can be told */ shut?: { path: string; file: boolean } }
const codeOf = (e: unknown) => (e as Refusal | null)?.code ?? ''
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
  if (e instanceof Error && !('shut' in e) && !('reading' in e)) Object.assign(e, { writing: (e as Refusal).writing ?? path, shut: denied(codeOf(e)) ? await shutOf(suspects.length ? suspects : [path]) : undefined })
  throw e
}
/** Says of a failure that it was in reading there. */
export const inReading = (path: string) => (e: unknown): never => {
  if (e instanceof Error && !('writing' in e) && !('reading' in e)) Object.assign(e, { reading: path })
  throw e
}

const ofTypeface = (id: string) => `el laboratorio no tiene permiso para escribir en la carpeta de esta tipografía («${id}», dentro de la carpeta de proyectos). Da permiso de escritura a esa carpeta y vuelve a intentarlo.`
/** For what a change has to look at before it writes: when the folder is shut, it is one of writing there. Any other failure stays one of reading. */
export const behind = (folder: string) => async (e: unknown): Promise<never> => {
  const shut = denied(codeOf(e)) && await shutOf([folder])
  throw shut ? Object.assign(e as Error, { writing: folder, shut }) : e
}
/**
 * Why the disk did not take what was written, or did not let the lab read, and the way out: in the folder of the typeface `id`, or in `root`, the projects folder.
 * Undefined for any other failure, and for one of permission outside the projects folder.
 */
export const diskCause = (e: unknown, root: string, id?: string) => {
  // Windows says EBUSY of what another program has open: for the designer it is one more that may not be touched
  const said = codeOf(e), code = said === 'EBUSY' ? 'EPERM' : said, { shut, writing, reading } = (e ?? {}) as Refusal, path = shut?.path ?? writing ?? reading
  // as it is seen from the projects folder; '' is that folder. A release being made is a folder nobody sees
  const name = path && relative(root, path).split(sep).join('/').replace(/\/build\.next.*/, ''), outside = !!name && (name.startsWith('..') || isAbsolute(name))
  if (code === 'ENOSPC') return 'el disco está lleno. Libera espacio y vuelve a intentarlo.'
  if (code === 'EDQUOT') return 'se acabó el espacio que tu usuario tiene asignado en el disco. Borra archivos tuyos o pide más espacio, y vuelve a intentarlo.'
  if (outside) return
  if (code === 'EROFS') return id === undefined ? 'el laboratorio no tiene permiso para escribir en la carpeta de proyectos: su disco es de solo lectura. Haz que se pueda escribir en ese disco, o lleva la carpeta a otro, y vuelve a intentarlo.'
    : `el laboratorio no tiene permiso para escribir en la carpeta de esta tipografía («${id}», dentro de la carpeta de proyectos): su disco es de solo lectura. Haz que se pueda escribir en ese disco, o lleva la carpeta de proyectos a otro, y vuelve a intentarlo.`
  if (!denied(code) || name === undefined) return
  const place = name ? `«${name}», dentro de la carpeta de proyectos` : 'la carpeta de proyectos'
  if (!writing) return `el laboratorio no pudo leer ${place}. Da permiso de lectura en ese lugar y vuelve a intentarlo.`
  if (!shut) return `el sistema dice que el laboratorio no tiene permiso para escribir en ${place}, y no dice qué lo impide. Revisa los permisos de ese lugar y que ningún otro programa lo tenga abierto, y vuelve a intentarlo.`
  return shut.file ? `el laboratorio no tiene permiso para cambiar el archivo «${name}», dentro de la carpeta de proyectos. Da permiso de escritura a ese archivo y vuelve a intentarlo.`
  : !name ? 'el laboratorio no tiene permiso para escribir en la carpeta de proyectos. Da permiso de escritura a esa carpeta y vuelve a intentarlo.'
  : /^[a-z0-9][^/]*$/.test(name) ? ofTypeface(name)
  : `el laboratorio no tiene permiso para escribir en la carpeta «${name}», dentro de la carpeta de proyectos. Da permiso de escritura a esa carpeta y vuelve a intentarlo.`
}
/** What that is called: only of a failure that has a cause. */
export const diskCode = (e: unknown): What => (['ENOSPC', 'EDQUOT'].includes(codeOf(e)) ? 'disk-full' : { code: 'disk-refused', again: codeOf(e) === 'EBUSY' })

/** What whoever asked for a change is told when the disk stopped it. Undefined for any other failure. `part`: something of what was asked had gone in before. `reads`: it asked for no change, so a read that is refused loses none. */
export const unsaved = (e: unknown, root: string, part = false, reads = false) => {
  const { writing, reading } = (e ?? {}) as Refusal
  if (e instanceof HttpError || (reads && !writing)) return
  const id = relative(root, writing ?? reading ?? root).split(sep)[0]!, cause = diskCause(e, root, /^[a-z0-9]/.test(id) && existsSync(join(root, id)) ? id : undefined)
  if (cause) return (part ? new HttpError(500, `Se guardó solo una parte: ${cause} Antes de repetirlo, mira lo que ya quedó.`, 'saved-in-part') : new HttpError(500, `No se guardó: ${cause}`, diskCode(e)))
}
/** A proposal is in the document, and the disk did not take the note that says so. */
export const unnoted = (root: string, id: string, rev?: number) => (e: unknown): never => {
  const cause = rev === undefined ? undefined : diskCause(e, root, id)
  throw cause ? new HttpError(500, `La propuesta se aplicó (revisión ${rev}), pero no se pudo anotar como aceptada: ${cause} No se aplicará dos veces.`, 'applied-not-noted') : e
}

/** For whoever looks for a proposal in `file`: without its typeface there is none, and a list that cannot be read does not say that. */
export const unlisted = (file: string) => (e: unknown): never[] => {
  if (e instanceof HttpError && e.status === 404) return []
  throw e instanceof SyntaxError ? new HttpError(422, `No se guardó: «${file}», dentro de la carpeta de proyectos, está dañado y no se puede leer. Repón una copia de seguridad de ese archivo y vuelve a intentarlo.`) : e
}

export const notFound = (what: string) => new HttpError(404, `${what} not found`)
export const badRequest = (msg: string) => new HttpError(400, msg)
export const readOnly = () => new HttpError(403, 'Solo lectura — demo pública: este servidor no acepta cambios.', { readOnly: true })
/** The same methods, every one refusing: what a store that is read-only has for writing. */
export const refusing = <T extends object>(writes: T): T => Object.fromEntries(Object.keys(writes).map((name) => [name, async () => { throw readOnly() }])) as T
