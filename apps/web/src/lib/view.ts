import { placeAt, sameAt } from '@lab/engine'
import type { State, TesterState } from './store'

/** What the person looks with, and no document holds: values typed or slid. A button that is on or off is its own way back. */
const VALUES: Partial<Record<keyof TesterState, { label: string }>> = { text: { label: 'Texto de prueba' }, size: { label: 'Tamaño' }, lineHeight: { label: 'Interlínea' }, tracking: { label: 'Tracking' } }

/** `target`: the master the knobs write on, with every place, so that going back never leaves them on the master of another. */
type Look = { tester?: Partial<TesterState>; location?: Record<string, number>; target?: string }
export type ViewStep = { label: string; was: Look; now: Look }
/** `open`: the visit that made the last step goes on, and what it changes next is the same step. `began`: that step, when the typeface changed under the visit and the steps went:
 * what is changed next still counts from where the visit began. */
export type ViewSteps = { past: ViewStep[]; future: ViewStep[]; open: boolean; began?: ViewStep }
export const NO_STEPS: ViewSteps = { past: [], future: [], open: false }

const changed = (a: object = {}, b: object = {}) => Object.entries(b).some(([k, v]) => (a as Record<string, unknown>)[k] !== v)

const stepped = ({ past, open, began }: ViewSteps, label: string, was: Look, now: Look): ViewSteps => {
  const last = open && past.at(-1)?.label === label ? past.at(-1) : undefined, from = last ?? (began?.label === label ? began : undefined)
  return { past: [...(last ? past.slice(0, -1) : past), { label, was: from?.was ?? was, now }].slice(-100), future: [], open: true }
}

/** What the person sets in the Tester, with its step when it is a value. */
export const lookedAt = ({ tester, views }: State, partial: Partial<TesterState>): Partial<State> => {
  const key = (Object.keys(partial) as (keyof TesterState)[]).find((k) => VALUES[k] && partial[k] !== tester[k])
  return { tester: { ...tester, ...partial }, ...(key && { views: stepped(views, VALUES[key]!.label, { tester: { [key]: tester[key] } }, { tester: { [key]: partial[key] } }) }) }
}
/** The point of the axes the person goes to and the master they take in hand there: one step, named for the master when that is what changes.
 * The place is written as it is given whenever the location does not hold it key for key, also where the page already is. */
export const goneTo = ({ location, project: { axes, masters }, target: was, views }: State, to: Record<string, number>, target = was): Partial<State> => {
  const moves = !sameAt(axes, location, to)
  if (!moves && target === was) return {}
  const here = placeAt(axes, location), there = placeAt(axes, to), taken = masters.find((m) => m.id === target)
  const label = target === was ? axes.filter((a) => there[a.tag] !== here[a.tag]).map((a) => a.name).join(', ') : taken ? `Master ${taken.name}` : 'Todos los masters'
  return { ...((changed(location, to) || changed(to, location)) && { location: to }), target, views: stepped(views, label, { location: here, target: was }, { location: there, target }) }
}

/** A move that is nobody's, a frame of the animation: it neither makes a step nor ends one. `viewsAfter` drops the steps when the place changes and `views` is still the same object,
 * since then no one has accounted for the move; a copy, with the same steps in it, says that this one is accounted for. */
export const drifted = ({ views }: State, location: Record<string, number>): Partial<State> => ({ location, views: { ...views } })

/** The visit is over. One that ended where it began leaves nothing to take back. */
export const settled = (views: ViewSteps): ViewSteps => {
  const { past, future, open } = views, last = past.at(-1)
  if (!open) return views
  return { past: !last || changed(last.was.tester, last.now.tester) || changed(last.was.location, last.now.location) || last.was.target !== last.now.target ? past : past.slice(0, -1), future, open: false }
}
/** The browser goes back in a field, maybe past what was typed in this visit: into the one before. */
export const reopened = (views: ViewSteps): ViewSteps => ({ ...settled(views), open: true, began: views.began })

/** The view one step back or forward; nothing when the last thing done was something else. */
export const viewStep = ({ views, tester }: State, way: 'undo' | 'redo'): Partial<State> | null => {
  const { past, future } = settled(views), one = way === 'undo' ? past.at(-1) : future[0]
  if (!one) return null
  const to = way === 'undo' ? one.was : one.now
  // to do a choice of one master again is to choose it: it goes to its place
  const moved = changed(one.was.location, one.now.location) || (way === 'redo' && to.target !== one.was.target && to.target !== 'all')
  return {
    // a choice that did not move the page does not move it back: the animation may have taken it elsewhere since
    ...(to.location ? { ...(moved && { location: to.location }), target: to.target } : { tester: { ...tester, ...to.tester } }),
    views: { open: false, ...(way === 'undo' ? { past: past.slice(0, -1), future: [one, ...future] } : { past: [...past, one], future: future.slice(1) }) },
  }
}

/** The steps that stay after a change: none once the person did something else, or what shows these values is gone. */
export const viewsAfter = (s: State, was: State): ViewSteps => {
  const { views } = s
  if (!views.past.length && !views.future.length && !views.began) return views
  if (s.project.id !== was.project.id || s.mode !== was.mode || s.tester.section !== was.tester.section || ((s.target !== was.target || s.location !== was.location) && views === was.views)) return NO_STEPS
  if (s.past === was.past) return views
  return views.open ? { ...NO_STEPS, open: true, began: views.past.at(-1) ?? views.began } : NO_STEPS
}
