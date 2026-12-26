export class HttpError extends Error {
  constructor(public status: 400 | 403 | 404 | 409 | 415 | 422 | 500 | 503, message: string, public extra: Record<string, unknown> = {}) {
    super(message)
  }
}

export const notFound = (what: string) => new HttpError(404, `${what} not found`)
export const badRequest = (msg: string) => new HttpError(400, msg)
export const readOnly = () => new HttpError(403, 'Solo lectura — demo pública: este servidor no acepta cambios.', { readOnly: true })
/** The same methods, every one refusing: what a store that is read-only has for writing. */
export const refusing = <T extends object>(writes: T): T => Object.fromEntries(Object.keys(writes).map((name) => [name, async () => { throw readOnly() }])) as T
