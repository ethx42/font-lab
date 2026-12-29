/** Brings a note under its field into view. Only the nearest box around it that the person can scroll is moved, and only up or down: `scrollIntoView` also moves boxes that only a script can,
 * the app itself among them, and no wheel brings those back. By the least that shows the note, and the field comes first: never so far that its top leaves the box. */
export const showNote = (note: Element, field: Element) => {
  const page = note.ownerDocument, view = page.defaultView
  for (let box = note.parentElement; box && box !== page.body && box !== page.documentElement; box = box.parentElement) {
    if (!/^(auto|scroll)$/.test(view?.getComputedStyle?.(box).overflowY ?? '') || box.scrollHeight <= box.clientHeight) continue
    const top = box.getBoundingClientRect().top + box.clientTop
    const by = Math.min(Math.max(note.getBoundingClientRect().bottom - top - box.clientHeight, 0), field.getBoundingClientRect().top - top)
    if (by) box.scrollTop += by
    return
  }
}
