import { create } from 'zustand'
import { api, ApiError, type LabWork, type QaResult, type ReleaseResult, type Told } from './api'
import { useStore } from './store'

export type Work = keyof LabWork
type Results = { qa: QaResult; release: ReleaseResult }
/** The one this page asked for. Until it is `begun` only the page knows of it; `how` and `says`: it never began. `seen`: the last that the lab told of when it was asked for, null when there was none; without it that is not known yet. `had`: the turn of the last question when the lab said that it has it. */
type Mine = { key: string; begun?: boolean; had?: number; how?: 'error' | 'stopped'; says?: string; seen?: string | null }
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
const lostWith = (k: Work) => `No se sabe cómo terminó ${NAMED[k]}: el laboratorio no respondió o se reinició. Comprueba que «bun run dev» sigue en marcha y vuelve a intentarlo.`
const jobIn = <K extends Work>(s: State, k: K, id: string): Job<Results[K]> => {
  const lab = s.lab[id], told = lab?.[k], { mine, stop } = s.page[id]?.[k] ?? {}, last = told?.last, result = told?.result as Results[K] | undefined
  const all = lab?.lost ? [] : told?.running ?? []
  const one: { key: string; at?: string } | undefined = all.find((r) => r.key === mine?.key) ?? (mine && !mine.begun && !mine.how ? mine : all[0])
  const asked = stop && stop.key === (one ?? last)?.key ? stop : undefined
  if (one) return { status: 'running', key: one.key, since: one.at, stopping: !!asked && !asked.says, says: asked?.says, result }
  // the lab knows nothing of the one asked for here: that is what there is to say, until another ends
  if (mine) return { status: mine.how ?? 'error', says: mine.says ?? lostWith(k), result }
  if (last && last.how !== 'done') return { status: last.how === 'failed' ? 'error' : 'stopped', says: last.message, result }
  // one of files that have been replaced since says nothing of those there are
  return result && !(result as QaResult).earlier ? { status: 'done', says: asked && !asked.says ? LATE[k] : undefined, result, ms: last?.ms } : { status: 'idle', result }
}
export const jobOf = <K extends Work>(k: K, id: string) => jobIn(useWork.getState(), k, id)
/** The job as the project on screen has it. */
export const useJob = <K extends Work>(k: K) => {
  const id = useStore((s) => s.project.id)
  return jobIn(useWork(), k, id)
}

/** How long until it is asked again after no answer, and twice as long each time, up to `most`. */
export const AGAIN = { ms: 500, most: 16_000 }
// answers may come in another order than they were asked for: `last` is the turn of the last question, `heard` that of the newest answer
let turns = 0
const asks: Record<string, { last: number; heard: number; again?: ReturnType<typeof setTimeout> }> = {}, asksOf = (id: string) => (asks[id] ??= { last: 0, heard: 0 })
/** The one asked for here has ended, or another since: from then on what the lab tells is all there is. `turn`: that of the question that this answers. Asked when the lab had it already, one that is not at work has ended, and before the last did. */
const heard = ({ last, running }: Told<unknown>, mine: Mine, turn: number) =>
  !!last && (last.key === mine.key || (!running.some((r) => r.key === mine.key) && (turn > (mine.had ?? Infinity) || (mine.seen !== undefined && last.at !== mine.seen && (mine.begun || !!mine.how)))))
const lastOf = (told: Told<unknown>) => told.last?.at ?? null
/** What the lab told of by now, for one that is asked for: nothing is known of a lab that has not been heard, or no longer answers. */
export const seenOf = (k: Work, id: string) => { const lab = useWork.getState().lab[id]; return lab && !lab.lost ? lastOf(lab[k]) : undefined }

/** What became of the one with that key, while it is still the one asked for here. */
export const mark = (k: Work, id: string, key: string, now: Partial<Mine>) => {
  const { mine } = pageOf(k, id), lab = useWork.getState().lab[id]
  if (mine?.key !== key) return
  const then = { ...mine, ...now }
  setPage(k, id, { mine: lab && !lab.lost && heard(lab[k], then, asksOf(id).heard) ? undefined : then })
}
/** The lab says that it has that one. */
export const taken = (k: Work, id: string, key: string) => mark(k, id, key, { had: turns })
/** The order to stop that one may not have reached the lab: the button is given back, unless it has ended. By its own name, since the lab may be telling nothing at the moment. */
export const unasked = (k: Work, id: string, key: string) => {
  if (pageOf(k, id).stop?.key !== key || useWork.getState().lab[id]?.[k].last?.key === key) return
  setPage(k, id, { stop: { key, says: `No se pudo confirmar que el laboratorio recibiera la orden de detener ${NAMED[k]}. Vuelve a intentarlo.` } })
}

/** Asks the lab how the releases and the QA of a project are: on opening it, each time the line with the lab opens, and when `work:changed` says that something did. With no answer it asks again by itself, while the project is open and the lab is there. */
export const askWork = async (id: string, wait = AGAIN.ms) => {
  const turn = ++turns, ask = asksOf(id)
  clearTimeout(ask.again)
  ask.last = turn
  let refused = false
  const all = await api.work(id).catch((e) => void (refused = e instanceof ApiError && e.status < 500)), said = all?.qa && all.release ? all : undefined
  if (said) {
    if (turn < ask.heard) return
    ask.heard = turn
    for (const k of ['qa', 'release'] as const) {
      const { mine } = pageOf(k, id)
      if (mine && heard(said[k], mine, turn)) setPage(k, id, { mine: undefined })
      else if (mine && mine.seen === undefined) setPage(k, id, { mine: { ...mine, seen: lastOf(said[k]) } })
    }
    return useWork.setState((s) => ({ lab: { ...s.lab, [id]: said } }))
  }
  // what is asked since will say
  if (turn < ask.last || turn < ask.heard) return
  useWork.setState((s) => ({ lab: { ...s.lab, [id]: { ...(s.lab[id] ?? { qa: { running: [] }, release: { running: [] } }), lost: true } } }))
  if (!refused) ask.again = setTimeout(() => { const s = useStore.getState(); if (s.server === 'online' && s.project.id === id) void askWork(id, Math.min(wait * 2, AGAIN.most)) }, wait)
}

/** All that is known of the work of a project, and what was asked before. */
export const forgetWork = (id: string) => {
  const ask = asksOf(id)
  clearTimeout(ask.again)
  ask.last = ask.heard = ++turns
  const without = <T>({ [id]: _, ...rest }: Record<string, T>) => rest
  useWork.setState((s) => ({ lab: without(s.lab), page: without(s.page) }))
}
// the lab no longer has it: another may be born with its name
useStore.subscribe((s, was) => { if (s.projects !== was.projects) for (const { id } of was.projects) if (!s.projects.some((p) => p.id === id)) forgetWork(id) })
