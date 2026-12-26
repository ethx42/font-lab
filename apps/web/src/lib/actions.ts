import { create } from 'zustand'
import { api, type QaResult, type ReleaseResult, type Stopped } from './api'
import { useStore } from './store'
import { expect, meet, saveNow } from './persistence'
import { normalizeProposal } from './proposals'

type Work = 'qa' | 'release'
type Job<T> = { /** the lab has been asked to stop it */ stopping?: boolean; /** it was, and had nothing left to stop */ late?: boolean; status: 'idle' | 'running' | 'done' | 'error'; result?: T; error?: string; at?: number; ms?: number; rev?: number; /** the project it was asked for */ project?: string }

export const useJobs = create<{ qa: Job<QaResult>; release: Job<ReleaseResult> }>()(() => ({ qa: { status: 'idle' }, release: { status: 'idle' } }))

/** True (and tells the visitor) when the server is a read-only public demo. */
export const readOnlyBlocked = (what: string) => {
  const s = useStore.getState()
  if (!s.readOnly) return false
  s.toast({ text: `Solo lectura — demo pública: ${what} no está disponible.` })
  return true
}

/** The release that is there, when it is not the one on screen: a QA makes its own, and a stop leaves the previous one. */
const inPlace = (project: string, result?: ReleaseResult) => {
  const { release } = useJobs.getState()
  if (!result || release.status === 'running' || useStore.getState().project.id !== project || (release.project === project && release.result?.at === result.at)) return
  useJobs.setState({ release: { project, status: 'done', result, rev: result.rev, at: Date.parse(result.at ?? '') || undefined } })
}
/** What there was before is still what there is. */
const stopped = (k: Work, project: string, { error, release }: Pick<Stopped, 'error' | 'release'>, tone?: 'error') => {
  const now = useJobs.getState()[k]
  if (now.project === project) useJobs.setState({ [k]: { ...now, status: now.result ? 'done' : 'idle', stopping: false, late: false } } as never)
  inPlace(project, release)
  useStore.getState().toast({ text: error, tone })
}

const waits: Partial<Record<Work, { ctl: AbortController; /** the lab has it */ sent?: boolean }>> = {}
const run = async (k: Work, fn: (signal: AbortSignal) => Promise<(QaResult & { release?: ReleaseResult }) | ReleaseResult | Stopped>) => {
  if (readOnlyBlocked(k === 'qa' ? 'el QA' : 'el release')) return
  const t0 = performance.now(), project = useStore.getState().project.id
  // another project's answer says nothing of this one
  const last = useJobs.getState()[k].project === project ? useJobs.getState()[k] : {}, current = () => useJobs.getState()[k].project === project
  useJobs.setState({ [k]: { ...last, project, status: 'running', stopping: false, late: false, error: undefined } } as never)
  const wait: NonNullable<(typeof waits)[Work]> = (waits[k] = { ctl: new AbortController() }), { signal } = wait.ctl, left = Promise.withResolvers<never>()
  signal.addEventListener('abort', () => left.reject(signal.reason), { once: true })
  try {
    const answer = await Promise.race([saveNow().then(() => (signal.throwIfAborted(), (wait.sent = true), fn(signal))), left.promise])
    const now = useJobs.getState()[k], asked = current() && (now.stopping || now.late)
    if ('stopped' in answer) {
      if (asked) return stopped(k, project, answer)
      inPlace(project, answer.release)
      throw new Error(answer.error)
    }
    const { release, ...result } = answer as QaResult & { release?: ReleaseResult }
    if (asked) useStore.getState().toast({ text: k === 'qa' ? 'El QA terminó antes de poder detenerlo: este es su resultado.' : `El release terminó antes de poder detenerlo: ya está el nuevo (rev ${result.rev}).` })
    inPlace(project, release)
    if (current()) useJobs.setState({ [k]: { project, status: 'done', result, at: Date.now(), ms: Math.round(performance.now() - t0), rev: result.rev } } as never)
  } catch (e) {
    const now = useJobs.getState()[k]
    if (!current() || signal.aborted) return
    useJobs.setState({ [k]: { ...now, status: 'error', stopping: false, late: false, error: (e as Error).message, at: Date.now() } } as never)
  } finally {
    if (waits[k] === wait) delete waits[k]
  }
}

/** The job as this project sees it. */
export const useJob = <K extends 'qa' | 'release'>(k: K) => {
  const id = useStore((s) => s.project.id), job = useJobs((s) => s[k])
  return (job.project === id ? job : { status: 'idle' }) as ReturnType<typeof useJobs.getState>[K]
}

export const runQa = () => run('qa', (signal) => api.qa(useStore.getState().project.id, signal))
export const runRelease = () => run('release', (signal) => api.release(useStore.getState().project.id, signal))

/** The lab ends it, or says that it came too late: then its own answer is waited for. A lab that does not answer is not. */
export const stopWork = async (k: Work) => {
  const { project, status, stopping } = useJobs.getState()[k], wait = waits[k], name = k === 'qa' ? 'El QA' : 'El release'
  if (status !== 'running' || stopping || !project || !wait) return
  if (!wait.sent) return wait.ctl.abort(), stopped(k, project, { error: `${name} se detuvo. Puedes repetirlo cuando quieras.` })
  useJobs.setState({ [k]: { ...useJobs.getState()[k], stopping: true } } as never)
  const told = await api.stopWork(k, project).catch(() => null)
  // it has answered itself meanwhile, and that was told
  if (waits[k] !== wait) return
  if (told?.stopped === false) return useJobs.setState({ [k]: { ...useJobs.getState()[k], stopping: false, late: true } } as never)
  wait.ctl.abort()
  if (told) stopped(k, project, told)
  else stopped(k, project, { error: `${name} ya no se espera, pero el laboratorio no respondió y puede que siga con él. Si no vuelve, reinicia \`bun run dev\`.` }, 'error')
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

/** Accepting is one undo step: the server applies the patch on the latest rev and returns the project. */
export const acceptProposal = async (id: string) => {
  const s = useStore.getState()
  const pr = s.proposals.find((p) => p.id === id)
  if (readOnlyBlocked('aceptar propuestas')) return
  expect.accepting = true
  try {
    await saveNow()
    const res = await api.accept(id)
    resolveLocal(id, 'accepted')
    // an edit made while the lab accepted it is not in the answer
    if (res?.project) await meet(res.project, `Aceptar: ${pr?.title ?? 'propuesta'}`, pr?.role ?? '')
  } catch (e) {
    s.toast({ text: `No se pudo aceptar: ${(e as Error).message}`, tone: 'error' })
  } finally {
    expect.accepting = false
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
