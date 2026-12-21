export class HttpError extends Error {
  constructor(public status: 400 | 403 | 404 | 409 | 415 | 422 | 500 | 503, message: string, public extra: Record<string, unknown> = {}) {
    super(message)
  }
}

export const notFound = (what: string) => new HttpError(404, `${what} not found`)
export const badRequest = (msg: string) => new HttpError(400, msg)
export const readOnly = () => new HttpError(403, 'Solo lectura — demo pública: este servidor no acepta cambios.', { readOnly: true })
