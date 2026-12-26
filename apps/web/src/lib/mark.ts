const marks = new WeakMap<object, string>()

/**
 * What the work here says it was made on, and what a save sends:
 *   - a mark: of the document its writer had;
 *   - null: there was none, or the lab that brought it sends no marks;
 *   - undefined: unsaid. Unsaved work kept without its mark, by an older page. Only a save that goes in, or the designer's choice, says it:
 *     never the mark of what the lab has now, which its writer may not have seen. It is sent saying nothing, and the lab asks its history.
 */
export type Basis = string | null | undefined

/** Which document this is, as the lab said with its answer; null when it did not. It goes beside the document and never inside: what is inside gets saved. */
export const markOf = (document: object | null | undefined) => (document && marks.get(document)) ?? null
export const marked = <T extends object>(document: T, mark: string | null | undefined): T => {
  if (mark) marks.set(document, mark)
  return document
}

/**
 * Documents this browser put where the lab's goes, with no lab to read: its copy of the last state seen, work that was not saved, or a new one.
 * Their mark says what they were made on, not that the lab has them, so none is offered as the lab's.
 */
const browserOwn = new WeakSet<object>()
export const ofThisBrowser = (document: object) => void browserOwn.add(document)
export const fromLab = (document: object) => !browserOwn.has(document)

/**
 * An answer is about the place it was asked for: which document is here, of the lab's. Taken before asking; what it returns tells whether that place is still here when the answer comes.
 * If it is not, what was read is out of date, and is asked for again or let go: it is never written over what came after.
 */
export const asking = (place: () => string) => () => { const asked = place(); return () => place() === asked }
