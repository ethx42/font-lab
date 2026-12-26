import type { Context } from 'hono'
import { z } from 'zod'
import { badRequest } from './errors'
import { markOf } from './history'

/** Where an answer says which document it brings. In a header: the body of a typeface is the document itself, and a field there would end up saved. */
export const MARK = 'X-Document-Mark'
export const Mark = z.string().regex(/^[0-9a-f]{32}$/)

/** `basedOn` of a request: the mark of the document the change was made on, or nothing. */
export const markIn = (said: unknown) => {
  const mark = Mark.optional().safeParse(said)
  if (!mark.success) throw badRequest(`basedOn: ${z.prettifyError(mark.error)}`)
  return mark.data
}
/** The answer, with the mark of the document in it. */
export const withMark = (c: Context, answer: object, document: unknown) => c.json(answer, 200, document ? { [MARK]: markOf(document) } : {})
