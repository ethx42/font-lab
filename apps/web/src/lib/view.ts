import type { State, TesterState } from './store'

/** What the person looks with, and no document holds: values typed or slid. A button that is on or off is its own way back. */
const VALUES: Partial<Record<keyof TesterState, { label: string }>> = { text: { label: 'Texto de prueba' }, size: { label: 'Tamaño' }, lineHeight: { label: 'Interlínea' }, tracking: { label: 'Tracking' } }

type Look = { tester?: Partial<TesterState>; location?: Record<string, number> }
export type ViewStep = { label: string; was: Look; now: Look }
/** `open`: the visit that made the last step goes on, and what it changes next is the same step. */
export type ViewSteps = { past: ViewStep[]; future: ViewStep[]; open: boolean }
export const NO_STEPS: ViewSteps = { past: [], future: [], open: false }

const changed = (a: object = {}, b: object = {}) => Object.entries(b).some(([k, v]) => (a as Record<string, unknown>)[k] !== v)

const stepped = ({ past, open }: ViewSteps, label: string, was: Look, now: Look): ViewSteps => {
  const last = open && past.at(-1)?.label === label ? past.at(-1) : undefined
  return { past: [...(last ? past.slice(0, -1) : past), { label, was: last?.was ?? was, now }].slice(-100), future: [], open: true }
}

/** What the person sets in the Tester, with its step when it is a value. */
export const lookedAt = ({ tester, views }: State, partial: Partial<TesterState>): Partial<State> => {
  const key = (Object.keys(partial) as (keyof TesterState)[]).find((k) => VALUES[k] && partial[k] !== tester[k])
  return { tester: { ...tester, ...partial }, ...(key && { views: stepped(views, VALUES[key]!.label, { tester: { [key]: tester[key] } }, { tester: { [key]: partial[key] } }) }) }
}
/** The point of the axes the person goes to, with its step. */
export const goneTo = ({ location, project, views }: State, at: Record<string, number>): Partial<State> => {
  if (!changed(location, at)) return {}
  const names = project.axes.filter((a) => a.tag in at && at[a.tag] !== location[a.tag]).map((a) => a.name)
  return { location: { ...location, ...at }, views: stepped(views, names.join(', '), { location }, { location: { ...location, ...at } }) }
}

/** The visit is over. One that ended where it began leaves nothing to take back. */
export const settled = (views: ViewSteps): ViewSteps => {
  const last = views.past.at(-1)
  if (!views.open || !last) return views
  return { ...views, open: false, past: changed(last.was.tester, last.now.tester) || changed(last.was.location, last.now.location) ? views.past : views.past.slice(0, -1) }
}

/** The view one step back or forward; nothing when the last thing done was something else. */
export const viewStep = ({ views, tester }: State, way: 'undo' | 'redo'): Partial<State> | null => {
  const { past, future } = settled(views), one = way === 'undo' ? past.at(-1) : future[0]
  if (!one) return null
  const to = way === 'undo' ? one.was : one.now
  return {
    ...(to.location ? { location: to.location } : { tester: { ...tester, ...to.tester } }),
    views: { open: false, ...(way === 'undo' ? { past: past.slice(0, -1), future: [one, ...future] } : { past: [...past, one], future: future.slice(1) }) },
  }
}

/** The person did something else, or what shows these values is gone. */
export const viewOver = (s: State, was: State) =>
  s.past !== was.past || s.project.id !== was.project.id || s.mode !== was.mode || s.target !== was.target || s.tester.section !== was.tester.section || (s.location !== was.location && s.views === was.views)
