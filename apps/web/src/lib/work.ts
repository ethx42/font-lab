import { create } from 'zustand'
import { api, type LabWork, type QaResult, type ReleaseResult, type Told } from './api'
import { useStore } from './store'

export type Work = keyof LabWork
type Results = { qa: QaResult; release: ReleaseResult }
/** The one this page asked for. Until it is `begun` only the page knows of it; `how` and `says`: it never began. `seen`: the last that the lab told of when it was asked for. */
type Mine = { key: string; begun?: boolean; how?: 'error' | 'stopped'; says?: string; seen?: string }
/** The one this page asked to stop, and why that could not be asked. */
type Stop = { key: string; says?: string }
type Page = { mine?: Mine; stop?: Stop }
/** `lab` is what it last said of each project; `lost`: it did not answer since, so nothing is known to be running. */
type State = { lab: Record<string, LabWork & { lost?: boolean }>; page: Record<string, { [K in Work]?: Page }> }
export const useWork = create<State>()(() => ({ lab: {}, page: {} }))

/** `status` and `says` are of the last one that anybody asked for; `result` is the one there is in the lab: an earlier one, unless it is `done`. */
export type Job<T> = { status: 'idle' | 'running' | 'done' | 'stopped' | 'error'; says?: string; key?: string; /** in the lab */ since?: string; stopping?: boolean; result?: T; ms?: number }

export const pageOf = (k: Work, id: string): Page => useWork.getState().page[id]?.[k] ?? {}
export const setPage = (k: Work, id: string, now: Page) => useWork.setState((s) => ({ page: { ...s.page, [id]: { ...s.page[id], [k]: { ...s.page[id]?.[k], ...now } } } }))

const LATE = { qa: 'El QA terminó antes de poder detenerlo. Este es su resultado.', release: 'El release terminó antes de poder detenerlo. Estos son sus archivos.' }
export const NAMED = { qa: 'el QA', release: 'el release' }
/** Nobody answered, or a proxy did: that does not say whether it ended. */
const lostWith = (k: Work) => `Se perdió la conexión con el laboratorio y no se sabe cómo terminó ${NAMED[k]}. Comprueba que «bun run dev» sigue en marcha y vuelve a intentarlo.`
const jobIn = <K extends Work>(s: State, k: K, id: string): Job<Results[K]> => {
  const lab = s.lab[id], told = lab?.[k], { mine, stop } = s.page[id]?.[k] ?? {}, last = told?.last, result = told?.result as Results[K] | undefined
  const all = lab?.lost ? [] : told?.running ?? []
  const one: { key: string; at?: string } | undefined = all.find((r) => r.key === mine?.key) ?? (mine && !mine.begun && !mine.how ? mine : all[0])
  const asked = stop && stop.key === (one ?? last)?.key ? stop : undefined
  if (one) return { status: 'running', key: one.key, since: one.at, stopping: !!asked && !asked.says, says: asked?.says, result }
  // the lab knows nothing of the one asked for here: that is what there is to say, until another ends
  if (mine) return { status: mine.how ?? 'error', says: mine.says ?? lostWith(k), result }
  if (last && last.how !== 'done') return { status: last.how === 'failed' ? 'error' : 'stopped', says: last.message, result }
  return result ? { status: 'done', says: asked && !asked.says ? LATE[k] : undefined, result, ms: last?.ms } : { status: 'idle' }
}
export const jobOf = <K extends Work>(k: K, id: string) => jobIn(useWork.getState(), k, id)
/** The job as the project on screen has it. */
export const useJob = <K extends Work>(k: K) => {
  const id = useStore((s) => s.project.id)
  return jobIn(useWork(), k, id)
}

/** The one asked for here has ended, or another since: from then on what the lab tells is all there is. */
const heard = ({ last, running }: Told<unknown>, mine?: Mine) =>
  !!mine && !!last && (last.key === mine.key || (last.at !== mine.seen && (mine.begun || !!mine.how) && !running.some((r) => r.key === mine.key)))

/** The lab has been asked for that one, and has told how things are since. */
export const begun = (k: Work, id: string, mine: Mine) => {
  const lab = useWork.getState().lab[id], now = { ...mine, begun: true }
  if (pageOf(k, id).mine) setPage(k, id, { mine: lab && !lab.lost && heard(lab[k], now) ? undefined : now })
}
/** The order to stop that one may not have reached the lab: the button is given back, unless it has ended. By its own name, since the lab may be telling nothing at the moment. */
export const unasked = (k: Work, id: string, key: string) => {
  if (pageOf(k, id).stop?.key !== key || useWork.getState().lab[id]?.[k].last?.key === key) return
  setPage(k, id, { stop: { key, says: `No se pudo confirmar que el laboratorio recibiera la orden de detener ${NAMED[k]}. Vuelve a intentarlo.` } })
}

// answers may come in another order than they were asked for
let turns = 0
const applied: Record<string, number> = {}
/** Asks the lab how the releases and the QA of a project are: on opening it, each time the line with the lab opens, and when `work:changed` says that something did. */
export const askWork = async (id: string) => {
  const turn = ++turns, said = await api.work(id).then((all) => (all?.qa && all.release ? all : undefined), () => undefined)
  if (turn < (applied[id] ?? 0)) return
  applied[id] = turn
  if (said) for (const k of ['qa', 'release'] as const) if (heard(said[k], pageOf(k, id).mine)) setPage(k, id, { mine: undefined })
  useWork.setState((s) => ({ lab: { ...s.lab, [id]: said ?? { ...(s.lab[id] ?? { qa: { running: [] }, release: { running: [] } }), lost: true } } }))
}
