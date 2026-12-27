import type { Context } from 'hono'
import { z } from 'zod'
import { badRequest } from './errors'
import { Replaced, markOf } from './history'

/** Where an answer says which document it brings. In a header: the body of a typeface is the document itself, and a field there would end up saved. */
export const MARK = 'X-Document-Mark'
export const Mark = z.string().regex(/^[0-9a-f]{32}$/)

/** `basedOn` of a request: the mark of the document the change was made on, or nothing. */
export const markIn = (said: unknown) => {
  const mark = Mark.optional().safeParse(said)
  if (!mark.success) throw badRequest(`basedOn: ${z.prettifyError(mark.error)}`)
  return mark.data
}
/** What a request that takes `basedOn` asks for. Refused because another document is there, and with no mark said, the answer adds how to say it: read again and sent the same way, it would be refused for ever. Whoever has no way of sending a mark, as an agent's tool, does not come through here. */
export const withBasis = <M extends string | null | undefined, T>(basedOn: M, run: (mark: M) => Promise<T>): Promise<T> =>
  run(basedOn).catch((e) => {
    if (!(e instanceof Replaced) || basedOn !== undefined) throw e
    throw new Replaced(e.status, `${e.message} Esta petición no dijo sobre cuál se hizo: al repetirla, manda en basedOn la marca del documento que leíste, que viene en la cabecera ${MARK} de esa lectura.`, e.extra)
  })
/** The answer, with the mark of the document in it. */
export const withMark = (c: Context, answer: object, document: unknown) => c.json(answer, 200, document ? { [MARK]: markOf(document) } : {})
