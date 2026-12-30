import { flushSync } from 'react-dom'

/**
 * Marks a row of the page that comes and goes, and gives it its height at rest. For any row, two questions.
 * Does it say what is being looked at? Then it is part of the page: no mark.
 * If not: can it be sent away just by having read it, with nothing decided or mended? Then it is `passing`: it covers a little of the canvas and never moves the letter.
 * Otherwise it is `standing`: the letter is made room for while it stands. When it ends, a fitted letter is fitted again, so it is back exactly where it was
 * if its width did not change meanwhile; a view the person zoomed, moved or just edited comes back as it was left.
 * A row not marked counts as part of the page. The mark goes on an element that is always there, empty or not.
 * A marked row lies above or below the canvas, across its whole width: one beside it is not measured by this.
 */
export const passing = (rest = 0) => ({ 'data-passing': rest, style: { minHeight: rest } })
export const standing = (rest = 0) => ({ 'data-standing': rest, style: { minHeight: rest } })

type Box = { w: number; h: number; /** from the top of the window */ top: number }
/** A canvas; the same with every passing row at rest, which is what there is to fit to; and with the standing ones at rest too, which no row changes. */
export type Place = { size: Box; free: Box; room: Box }

const rows = (kind: 'passing' | 'standing') => [...document.querySelectorAll<HTMLElement>(`[data-${kind}]`)]
/** `box` with these rows at rest. `line`: where the canvas starts on the screen, which tells the rows above it from those below. */
const without = (box: Box, kind: 'passing' | 'standing', line: number) =>
  rows(kind).reduce((to, row) => {
    const at = row.getBoundingClientRect(), more = at.height - Number(row.dataset[kind])
    return { w: to.w, h: to.h + more, top: at.top < line ? to.top - more : to.top }
  }, box)
const measure = (canvas: HTMLElement): Place => {
  const { width: w, height: h, top } = canvas.getBoundingClientRect(), size = { w, h, top }, free = without(size, 'passing', top)
  return { size, free, room: without(free, 'standing', top) }
}

/** Tells where a canvas is, now and at each change of it or of a marked row: one row may go as another comes. What is told is drawn in the same frame. */
export const watchPlace = (canvas: HTMLElement, tell: (place: Place) => void) => {
  const seen = new ResizeObserver(() => flushSync(() => tell(measure(canvas))))
  for (const el of [canvas, ...rows('passing'), ...rows('standing')]) seen.observe(el)
  return () => seen.disconnect()
}
