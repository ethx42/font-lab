import type { Toast } from './store'

/** What a message is about: a key that is only compared, never shown. */
export type About = 'undo' | 'lab' | `${'saves' | 'trash' | 'proposal' | 'copy' | 'reference' | 'breed' | 'sketch' | 'open' | 'leave' | 'export' | 'order'}:${string}`
/** For an offer that nothing can end. */
export const always = () => true

/** Whether a message waits when another takes its place. One that nobody has seen always does (`arrange`); once on show, a notice says what is so now, and goes. What this does not know waits. */
export const waits = (t: Toast) => t.tone === 'error' || !!t.action || !!t.keep || !(t.tone === undefined || t.tone === 'info' || t.tone === 'agent')
/** Whether there is something to press in it now. An offer that no longer holds is a notice. */
export const offers = (t: Toast) => !!t.action && (t.action.can?.() ?? true)
/** How long a message is on show, in ms, from when it comes up, while nobody uses the row. */
export const shownFor = (t: Toast) => (t.tone === 'error' ? 20_000 : offers(t) ? 9000 : 4500)
/** For how long a button has to have been where it is before it takes a press, in ms: the longest usual double click. */
export const SETTLES = 500
/** How many offers wait, and how many notices that nobody has seen. Errors and what was asked to be kept have no limit: they go when they were on show. */
const FEW = 4

/** What makes two messages the same one. */
export const sameAs = (t: Toast) => (t.action ? t.id : `${t.tone ?? ''} ${t.text}`)

/** What the row knows: the message on show, those on the page that have been on show, and whether someone is using it. */
export type Row = { on: number | null; seen: ReadonlySet<number>; inUse: boolean }

/** What the row shows and which messages go. In use, the one on show stays; if not, the newest is shown. */
export const arrange = (toasts: Toast[], { on, seen, inUse }: Row) => {
  const now = toasts.find((t) => t.id === on)
  // nothing goes before it was on show: what came while the row was in use may be the answer to a press in it.
  // One nobody has seen may come up without its action; one that comes back without it is old news
  const unseen = (t: Toast) => !seen.has(t.id)
  const fit = toasts.filter((t) => t === now || unseen(t) || (waits(t) && (t.tone === 'error' || !t.action || offers(t))))
  // said again, the last one stands for all: in use too, so that whoever tries again is answered
  const shown = (inUse && now && fit.filter((t) => sameAs(t) === sameAs(now)).at(-1)) || fit.at(-1)
  // said again it is one message; with a button it is not, since each button has its own work
  const again = (t: Toast) => fit.some((x) => x.id > t.id && sameAs(x) === sameAs(t))
  const waiting = fit.filter((t) => t !== shown && (unseen(t) || waits(t)) && !again(t))
  // counted apart: no number of notices takes a way back from anyone
  const old = [true, false].flatMap((offer) => waiting.filter((t) => t.tone !== 'error' && !t.keep && offers(t) === offer).slice(0, -FEW))
  const stay = waiting.filter((t) => !old.includes(t))
  return { shown, gone: toasts.filter((t) => t !== shown && !stay.includes(t)), errors: stay.filter((t) => t.tone === 'error').length }
}
