import type { Toast } from './store'

/** Whether a message waits when another takes its place. A notice says what is so now, and goes; what this does not know waits. */
export const waits = (t: Toast) => t.tone === 'error' || !!t.action || !!t.keep || !(t.tone === undefined || t.tone === 'info' || t.tone === 'agent')
/** How long a message is on show, in ms, while nobody uses the row. */
export const shownFor = (t: Toast) => (t.tone === 'error' ? 20_000 : t.action ? 9000 : 4500)
/** For how long a button has to have been where it is before it takes a press, in ms: the longest usual double click. */
export const SETTLES = 500
/** How many offers wait. Errors and what was asked to be kept have no limit: they go when they were on show. */
const OFFERS = 4

/** What makes two messages the same one. */
export const sameAs = (t: Toast) => (t.action ? t.id : `${t.tone ?? ''} ${t.text}`)

/** What the row knows: the message on show, the newest it has shown, and whether someone is using it. */
export type Row = { on: number | null; seen: number; inUse: boolean }

/** What the row shows and which messages go. In use, the one on show stays; if not, the newest is shown. */
export const arrange = (toasts: Toast[], { on, seen, inUse }: Row) => {
  const now = toasts.find((t) => t.id === on)
  // a new one may come up without its action; one that comes back without it is old news. In use, a new one comes up only if the one on show was taken away
  const fit = toasts.filter((t) => t === now || (t.id > seen && (!(inUse && now) || sameAs(t) === sameAs(now))) || (waits(t) && (t.tone === 'error' || (t.action?.can?.() ?? true))))
  // said again, the last one stands for all: in use too, so that whoever tries again is answered
  const shown = (inUse && now && fit.filter((t) => sameAs(t) === sameAs(now)).at(-1)) || fit.at(-1)
  // said again it is one message; with a button it is not, since each button has its own work
  const again = (t: Toast) => fit.some((x) => x.id > t.id && sameAs(x) === sameAs(t))
  const waiting = fit.filter((t) => t !== shown && waits(t) && !again(t)), offers = waiting.filter((t) => t.tone !== 'error' && !t.keep).slice(0, -OFFERS)
  const stay = waiting.filter((t) => !offers.includes(t))
  return { shown, gone: toasts.filter((t) => t !== shown && !stay.includes(t)), errors: stay.filter((t) => t.tone === 'error').length }
}
