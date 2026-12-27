import { ApiError } from './api'
import { markOf } from './mark'
class LabDocument<T> {
  readonly #lab = true
  private constructor(readonly doc: T, readonly rev: number, readonly mark: string | null) {}
  static of<T>(doc: T, rev: number, mark: string | null) { return new LabDocument(doc, rev, mark) }
  static is(x: unknown) { return typeof x === 'object' && x !== null && #lab in x }
}
export type Given<T> = LabDocument<T>
const given = <T extends object & { rev?: number }>(doc: T): Given<T> => LabDocument.of(doc, doc.rev ?? 0, markOf(doc))
export const isGiven = (x: unknown) => LabDocument.is(x)
/** The document a refusal of the lab carries. */
export const documentIn = <T extends object & { rev?: number }>(e: ApiError) => given((e.body as { project: T }).project)
/** The same document, by the object that is on screen: undo compares by object. */
export const seenAs = <T>(by: Given<T>, body: T, same: (a: T, b: T) => boolean): Given<T> => (same(by.doc, body) ? LabDocument.of(body, by.rev, by.mark) : by)
