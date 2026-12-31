import { create } from 'zustand'
import { api, isReplaced, type QaResult, type ReleaseResult } from './api'
import { acceptRefused, useStore, threeTries } from './store'
import { expect, look, sanitize, saveNow } from './persistence'
import { normalizeProposal } from './proposals'

type Job<T> = { status: 'idle' | 'running' | 'done' | 'error'; result?: T; error?: string; at?: number; ms?: number; rev?: number; /** the project it was asked for */ project?: string }

export const useJobs = create<{ qa: Job<QaResult>; release: Job<ReleaseResult> }>()(() => ({ qa: { status: 'idle' }, release: { status: 'idle' } }))

/** True (and tells the visitor) when the server is a read-only public demo. */
export const readOnlyBlocked = (what: string) => {
  const s = useStore.getState()
  if (!s.readOnly) return false
  s.toast({ text: `Solo lectura — demo pública: ${what} no está disponible.` })
  return true
}

const run = async <K extends 'qa' | 'release'>(k: K, fn: () => Promise<K extends 'qa' ? QaResult : ReleaseResult>) => {
  if (readOnlyBlocked(k === 'qa' ? 'el QA' : 'el release')) return
  const t0 = performance.now(), project = useStore.getState().project.id
  // another project's answer says nothing of this one
  const last = useJobs.getState()[k].project === project ? useJobs.getState()[k] : {}, current = () => useJobs.getState()[k].project === project
  useJobs.setState({ [k]: { ...last, project, status: 'running', error: undefined } } as never)
  try {
    await saveNow()
    const result = await fn()
    if (current()) useJobs.setState({ [k]: { project, status: 'done', result, at: Date.now(), ms: Math.round(performance.now() - t0), rev: result.rev } } as never)
  } catch (e) {
    if (current()) useJobs.setState({ [k]: { ...useJobs.getState()[k], status: 'error', error: (e as Error).message, at: Date.now() } } as never)
  }
}

/** The job as this project sees it. */
export const useJob = <K extends 'qa' | 'release'>(k: K) => {
  const id = useStore((s) => s.project.id), job = useJobs((s) => s[k])
  return (job.project === id ? job : { status: 'idle' }) as ReturnType<typeof useJobs.getState>[K]
}

export const runQa = () => run('qa', () => api.qa(useStore.getState().project.id))
export const runRelease = () => run('release', () => api.release(useStore.getState().project.id))

/** `of`: the typeface what is copied belongs to, the open one unless said; null for what belongs to no document. */
export const copyText = async (text: string, what: string, of: string | null = useStore.getState().project.id) => {
  const about = of === null ? (`copy:${what}` as const) : (`copy:${what}:${of}` as const)
  try {
    await navigator.clipboard.writeText(text)
    useStore.getState().toast({ about, text: `${what} copiado al portapapeles.` })
  } catch {
    useStore.getState().toast({ about, text: `No se pudo copiar ${what.toLowerCase()}.`, tone: 'error' })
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
      if (!met || met === 'stale') return acceptRefused('typeface', 'unread', id), null
      if (again) return acceptRefused('typeface', 'changed', id), null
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
    useStore.getState().settle(`proposal:${id}`)
    if (res?.project && useStore.getState().project.id === s.project.id) useStore.getState().replaceProject(sanitize(res.project), `Aceptar: ${pr?.title ?? 'propuesta'}`, { serverRev: res.project.rev })
  } catch (e) {
    s.toast({ about: `proposal:${id}`, text: `No se pudo aceptar: ${(e as Error).message}`, tone: 'error' })
  } finally {
    expect.accepting = expect.quiet = false
  }
}

export const rejectProposal = async (id: string) => {
  if (readOnlyBlocked('rechazar propuestas')) return
  try {
    await api.reject(id)
    resolveLocal(id, 'rejected')
    useStore.getState().settle(`proposal:${id}`)
  } catch (e) {
    useStore.getState().toast({ about: `proposal:${id}`, text: `No se pudo rechazar: ${(e as Error).message}`, tone: 'error' })
  }
}

export { normalizeProposal }
