import { flushSync } from 'react-dom'

/**
 * Marks a row of the page as passing, and gives it its height at rest. What is fitted to a canvas does not move for a passing row: the row covers a little of it.
 * A row is passing when it tells something and goes when that is over: a message, a warning. One that says what is being looked at, and stays for as long as that
 * is looked at, is not: the canvas is what it leaves. Not marked, a row counts as part of the page, and what is fitted is fitted again.
 * On an element that is always there, empty or not.
 */
export const passing = (rest = 0) => ({ 'data-passing': rest, style: { minHeight: rest } })

type Box = { w: number; h: number; /** from the top of the window */ top: number }
/** A canvas, and its room: the same as it would be with every passing row at rest. */
export type Place = { size: Box; room: Box }

const rows = () => [...document.querySelectorAll<HTMLElement>('[data-passing]')]
const measure = (canvas: HTMLElement): Place => {
  const { width: w, height: h, top } = canvas.getBoundingClientRect(), room = { w, h, top }
  for (const row of rows()) {
    const at = row.getBoundingClientRect(), more = Math.max(0, at.height - Number(row.dataset.passing))
    room.h += more
    if (at.top < top) room.top -= more
  }
  return { size: { w, h, top }, room }
}

/** Tells where a canvas is, now and at each change of it or of a passing row: one row may go as another comes. What is told is drawn in the same frame. */
export const watchPlace = (canvas: HTMLElement, tell: (place: Place) => void) => {
  const seen = new ResizeObserver(() => flushSync(() => tell(measure(canvas))))
  for (const el of [canvas, ...rows()]) seen.observe(el)
  return () => seen.disconnect()
}
