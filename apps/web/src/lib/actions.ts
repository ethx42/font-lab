import { create } from 'zustand'
import { ApiError, api, isReplaced, type QaResult, type ReleaseResult, type Stopped } from './api'
import { acceptRefused, useStore, threeTries } from './store'
import { expect, look, sanitize, saveNow } from './persistence'
import { normalizeProposal } from './proposals'

export type Work = 'qa' | 'release'
type Results = { qa: QaResult; release: ReleaseResult }
/** `status` and `says` are of the last one asked for. `result`, with `at`, `ms` and `rev`, is of the last one that finished: an earlier one, unless it is `done`. */
export type Job<T> = {
  status: 'idle' | 'running' | 'done' | 'stopped' | 'error'
  says?: string
  /** its name in the lab */
  key?: string
  /** the lab has been asked for it */
  sent?: boolean
  /** and to stop it */
  stopping?: boolean
  result?: T
  at?: number
  ms?: number
  rev?: number
  /** when the last one asked for ended without a result */
  ended?: number
  /** the last QA that finished, as the lab has it after one that did not */
  kept?: { rev: number; mark: string }
}
type Jobs = { [K in Work]: Record<string, Job<Results[K]>> }

/** By project: what one is doing says nothing of another. */
export const useJobs = create<Jobs>()(() => ({ qa: {}, release: {} }))
const IDLE: Job<never> = { status: 'idle' }
const jobOf = <K extends Work>(k: K, project: string): Job<Results[K]> => useJobs.getState()[k][project] ?? IDLE
const put = <K extends Work>(k: K, project: string, now: Partial<Job<Results[K]>>) => useJobs.setState((s) => ({ [k]: { ...s[k], [project]: { ...jobOf(k, project), ...now } } }))

/** True (and tells the visitor) when the server is a read-only public demo. */
export const readOnlyBlocked = (what: string) => {
  const s = useStore.getState()
  if (!s.readOnly) return false
  s.toast({ text: `Solo lectura — demo pública: ${what} no está disponible.` })
  return true
}

const NAMED = { qa: 'el QA', release: 'el release' }
/** Why it did not finish. An error that is not the lab's own (nobody answered, or a proxy did) does not say whether it did. */
const whyNot = (k: Work, sent: boolean | undefined, e: unknown) =>
  !sent || (e instanceof ApiError && typeof (e.body as { error?: unknown } | null)?.error === 'string') ? (e as Error).message
  : `Se perdió la conexión con el laboratorio y no se sabe cómo terminó ${NAMED[k]}. Comprueba que «bun run dev» sigue en marcha y vuelve a intentarlo.`

const run = async <K extends Work>(k: K, ask: (project: string, key: string) => Promise<Results[K] | Stopped>) => {
  if (readOnlyBlocked(NAMED[k])) return
  const project = useStore.getState().project.id, t0 = performance.now()
  if (jobOf(k, project).status === 'running') return
  // `randomUUID` is only there over https or on this computer
  const key = crypto.getRandomValues(new Uint32Array(4)).join('-')
  put(k, project, { status: 'running', key, sent: false, stopping: false, says: undefined, kept: undefined, ended: undefined })
  try {
    await saveNow()
    if (jobOf(k, project).stopping) return put(k, project, { status: 'stopped', ended: Date.now(), says: k === 'qa' ? 'El QA se detuvo antes de empezar. Puedes repetirlo cuando quieras.' : 'El release se detuvo antes de empezar. Puedes repetirlo cuando quieras.' })
    put(k, project, { sent: true })
    const answer = await ask(project, key)
    if ('stopped' in answer) {
      put(k, project, { status: 'stopped', ended: Date.now(), says: answer.message, kept: answer.kept })
      return showRelease(k, project, answer.release)
    }
    const late = jobOf(k, project).stopping ? (k === 'qa' ? 'El QA terminó antes de poder detenerlo. Este es su resultado.' : 'El release terminó antes de poder detenerlo. Estos son sus archivos.') : undefined
    put(k, project, { status: 'done', says: late, result: answer, at: Date.now(), ms: Math.round(performance.now() - t0), rev: answer.rev } as Partial<Job<Results[K]>>)
  } catch (e) {
    put(k, project, { status: 'error', ended: Date.now(), says: whyNot(k, jobOf(k, project).sent, e), kept: e instanceof ApiError ? (e.body as Job<never> | null)?.kept : undefined })
  }
}
/** The release there is after a stop, which the lab tells: a QA may have made one, and a page just opened knows of none. */
const showRelease = (k: Work, project: string, result?: ReleaseResult) => {
  if (k === 'release') return put(k, project, { result, rev: result?.rev })
  const { status, ended, result: shown } = jobOf('release', project)
  if (!result || status === 'running' || shown?.at === result.at) return
  // why the last one asked for did not finish stays, unless this one was made after it
  const earlier = !!ended && Date.parse(result.at ?? '') < ended
  put('release', project, { ...(!earlier && { status: 'done', says: undefined }), result, rev: result.rev })
}

/** The job as this project sees it. */
export const useJob = <K extends Work>(k: K): Job<Results[K]> => {
  const id = useStore((s) => s.project.id)
  return useJobs((s) => s[k][id]) ?? IDLE
}

export const runQa = () => run('qa', api.qa)
export const runRelease = () => run('release', api.release)

/**
 * Asks the lab to stop the work of this page. How it ended is for the answer of the work itself to say, whatever the order in which the two arrive.
 * A stop may overtake the request it is meant for, and then finds nothing: it is asked again until that one is answered.
 */
export const stopWork = async (k: Work) => {
  const project = useStore.getState().project.id, { status, key, sent, stopping } = jobOf(k, project)
  if (status !== 'running' || stopping || !key) return
  const going = () => { const now = jobOf(k, project); return now.key === key && now.status === 'running' }
  put(k, project, { stopping: true, says: undefined })
  if (!sent) return
  try {
    while (going() && !(await api.stopWork(k, project, key)).stopped) await new Promise((r) => setTimeout(r, 200))
  } catch {
    if (going()) put(k, project, { stopping: false, says: `No se pudo confirmar que el laboratorio recibiera la orden de detener ${NAMED[k]}. Vuelve a intentarlo.` })
  }
}

export const copyText = async (text: string, what: string) => {
  try {
    await navigator.clipboard.writeText(text)
    useStore.getState().toast({ text: `${what} copiado al portapapeles.` })
  } catch {
    useStore.getState().toast({ text: `No se pudo copiar ${what.toLowerCase()}.`, tone: 'error' })
  }
}

export type AgentMode = 'propose' | 'auto'

export const checkAgent = async () => {
  try {
    const st = await api.agentStatus()
    useStore.setState({ agentAvailable: !!st.available })
    return st
  } catch {
    useStore.setState({ agentAvailable: false })
    return null
  }
}

const log = (text: string, tone: 'agent' | 'error' = 'agent') => useStore.setState({ agentLog: [...useStore.getState().agentLog, { at: Date.now(), text, tone }].slice(-80) })

export const runAgent = async (goal: string, mode: AgentMode = 'propose', role?: string) => {
  const s = useStore.getState()
  if (!goal.trim() || readOnlyBlocked('el agente')) return
  useStore.setState({ agentOpen: true })
  if (s.server !== 'online') return log('El servidor no está en marcha: arranca `bun run dev` para usar agentes.', 'error')
  useStore.setState({ agentRunning: true })
  try {
    await saveNow()
    const res = await api.agentRun(s.project.id, goal.trim(), mode, role)
    useStore.setState({ agentRun: String(res?.id ?? '') || null, agentAvailable: true })
  } catch (e) {
    const err = e as Error & { status?: number }
    useStore.setState({ agentRunning: false, agentAvailable: err.status === 503 ? false : useStore.getState().agentAvailable })
    log(err.message, 'error')
  }
}

export const stopAgent = async () => {
  const id = useStore.getState().agentRun
  if (id) await api.agentStop(id).catch(() => {})
}

const resolveLocal = (id: string, status: string) => {
  const s = useStore.getState()
  useStore.setState({ proposals: s.proposals.map((p) => (p.id === id ? { ...p, status } : p)), previewProposal: s.previewProposal === id ? null : s.previewProposal })
}

/** Accepts over the typeface on screen. If the lab has another, that one is met first: when it had only gone on from here it is asked once more; when it is another, or it cannot be met, nothing is accepted (null) and why is on screen. Nothing else is announced from here, and nothing at all of a typeface that is no longer open. */
const acceptOn = async (project: string, id: string) => {
  for (let again = false; ; again = true) {
    expect.accepting = true
    let tried = false
    // a save that has just failed is not repeated at once
    await threeTries(() => useStore.getState().dirty && !(tried && useStore.getState().saveError), () => ((tried = true), saveNow()))
    // with something to choose, or work not saved, nothing is accepted: it would go over that work. The band, the banner or the status bar says why
    const now = useStore.getState()
    if (now.project.id === project && (now.conflict || now.dirty)) return null
    try {
      return await api.accept(id, useStore.getState().serverMark)
    } catch (e) {
      if (!isReplaced(e)) throw e
      expect.accepting = false
      expect.quiet = true
      const met = await look(project, { reason: '409' })
      if (met === 'replaced' || met === 'refused' || met === 'conflict' || met === 'gone' || useStore.getState().project.id !== project) return null
      // `stale`: it was still changing after every try to read it
      if (!met || met === 'stale') return acceptRefused('typeface', 'unread'), null
      if (again) return acceptRefused('typeface', 'changed'), null
    }
  }
}

/** Accepting is one undo step: the server applies the patch on the latest rev and returns the project. */
export const acceptProposal = async (id: string) => {
  const s = useStore.getState()
  const pr = s.proposals.find((p) => p.id === id)
  if (readOnlyBlocked('aceptar propuestas')) return
  try {
    const res = await acceptOn(s.project.id, id)
    if (!res) return
    resolveLocal(id, 'accepted')
    if (res?.project && useStore.getState().project.id === s.project.id) useStore.getState().replaceProject(sanitize(res.project), `Aceptar: ${pr?.title ?? 'propuesta'}`, { serverRev: res.project.rev })
  } catch (e) {
    s.toast({ text: `No se pudo aceptar: ${(e as Error).message}`, tone: 'error' })
  } finally {
    expect.accepting = expect.quiet = false
  }
}

export const rejectProposal = async (id: string) => {
  if (readOnlyBlocked('rechazar propuestas')) return
  try {
    await api.reject(id)
    resolveLocal(id, 'rejected')
  } catch (e) {
    useStore.getState().toast({ text: `No se pudo rechazar: ${(e as Error).message}`, tone: 'error' })
  }
}

export { normalizeProposal }
