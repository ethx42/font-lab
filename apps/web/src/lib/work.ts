import { create } from 'zustand'
import { api, type LabWork, type QaResult, type ReleaseResult } from './api'
import { useStore } from './store'

export type Work = keyof LabWork
type Results = { qa: QaResult; release: ReleaseResult }
/** What only this page knows of one it asked for: until the lab has answered, or when nobody can say how it ended (`says`). `seen`: the last that the lab told of by then. */
type Mine = { key: string; sent?: boolean; how?: 'error' | 'stopped'; says?: string; seen?: string }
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
const jobIn = <K extends Work>(s: State, k: K, id: string): Job<Results[K]> => {
  const lab = s.lab[id], told = lab?.[k], { mine, stop } = s.page[id]?.[k] ?? {}, last = told?.last, result = told?.result as Results[K] | undefined
  const all = lab?.lost ? [] : told?.running ?? [], one = mine && !mine.how ? { key: mine.key, at: all.find((r) => r.key === mine.key)?.at } : all[0]
  const asked = stop && stop.key === (one ?? last)?.key ? stop : undefined
  if (one) return { status: 'running', key: one.key, since: one.at, stopping: !!asked && !asked.says, says: asked?.says, result }
  // until another ends
  if (mine?.how && (!last || last.at === mine.seen)) return { status: mine.how, says: mine.says, result }
  if (last && last.how !== 'done') return { status: last.how === 'failed' ? 'error' : 'stopped', says: last.message, result }
  return result ? { status: 'done', says: asked && LATE[k], result, ms: last?.ms } : { status: 'idle' }
}
export const jobOf = <K extends Work>(k: K, id: string) => jobIn(useWork.getState(), k, id)
/** The job as the project on screen has it. */
export const useJob = <K extends Work>(k: K) => {
  const id = useStore((s) => s.project.id)
  return jobIn(useWork(), k, id)
}

// answers may come in another order than they were asked for
let turns = 0
const applied: Record<string, number> = {}
/** Asks the lab how the releases and the QA of a project are: on opening it, each time the line with the lab opens, and when `work:changed` says that something did. */
export const askWork = async (id: string) => {
  const turn = ++turns, said = await api.work(id).catch(() => undefined)
  if (turn < (applied[id] ?? 0)) return
  applied[id] = turn
  useWork.setState((s) => ({ lab: { ...s.lab, [id]: said ?? { ...(s.lab[id] ?? { qa: { running: [] }, release: { running: [] } }), lost: true } } }))
}
/** Whether the lab knows that one, at work or as the last to end; undefined when it does not answer. */
export const knows = (k: Work, id: string, key: string) => {
  const lab = useWork.getState().lab[id]
  return !lab || lab.lost ? undefined : lab[k].last?.key === key || lab[k].running.some((r) => r.key === key)
}
