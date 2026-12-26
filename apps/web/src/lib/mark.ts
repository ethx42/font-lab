const marks = new WeakMap<object, string>()

/** Which document this is, as the lab said with its answer; null when it did not. It goes beside the document and never inside: what is inside gets saved. */
export const markOf = (document: object | null | undefined) => (document && marks.get(document)) ?? null
export const marked = <T extends object>(document: T, mark: string | null | undefined): T => {
  if (mark) marks.set(document, mark)
  return document
}
