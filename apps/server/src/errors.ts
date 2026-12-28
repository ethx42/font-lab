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

/** Why the disk did not take what was written in a typeface's folder, and the way out. Undefined for any other failure. The compiler tells the system's errors by their number. */
export const diskCause = (e: unknown, id: string) => {
  const code = (e as { code?: string }).code ?? { 1: 'EPERM', 13: 'EACCES', 28: 'ENOSPC', 30: 'EROFS' }[/\[Errno (\d+)\]/.exec(String(e))?.[1] ?? '']
  return code === 'ENOSPC' ? 'el disco está lleno. Libera espacio y vuelve a intentarlo.'
  : ['EACCES', 'EPERM', 'EROFS'].includes(code ?? '') ? `el laboratorio no tiene permiso para escribir en la carpeta de esta tipografía («${id}», dentro de la carpeta de proyectos). Da permiso de escritura a esa carpeta y vuelve a intentarlo.`
  : undefined
}

export const notFound = (what: string) => new HttpError(404, `${what} not found`)
export const badRequest = (msg: string) => new HttpError(400, msg)
export const readOnly = () => new HttpError(403, 'Solo lectura — demo pública: este servidor no acepta cambios.', { readOnly: true })
/** The same methods, every one refusing: what a store that is read-only has for writing. */
export const refusing = <T extends object>(writes: T): T => Object.fromEntries(Object.keys(writes).map((name) => [name, async () => { throw readOnly() }])) as T
