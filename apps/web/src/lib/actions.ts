import { Unanswered, acceptOnce } from './accepts'
import { ApiError, api, isReplaced, newKey, type AgentStatus } from './api'
import { acceptRefused, useStore, threeTries } from './store'
import { expect, here, look, proposalsInOrder, sanitize, saveNow, work } from './persistence'
import { normalizeProposal } from './proposals'
import { inOrder } from './turns'
import { askWork, jobOf, mark, NAMED, pageOf, seenOf, setPage, taken, unasked, type Work } from './work'

/** True (and tells the visitor) when the server is a read-only public demo. */
export const readOnlyBlocked = (what: string) => {
  const s = useStore.getState()
  if (!s.readOnly) return false
  s.toast({ text: `Solo lectura — demo pública: ${what} no está disponible.` })
  return true
}

/** Asks for it. How it goes and how it ends is for the lab to say, as of any other: this page only speaks for itself when it never began. */
const run = async (k: Work) => {
  if (readOnlyBlocked(NAMED[k])) return
  const project = useStore.getState().project.id
  if (jobOf(k, project).status === 'running') return
  const key = newKey(), mine = { key, seen: seenOf(k, project) }
  const never = (how: 'error' | 'stopped', says: string) => mark(k, project, key, { how, says })
  setPage(k, project, { mine, stop: undefined })
  let sent = false
  try {
    await saveNow()
    if (pageOf(k, project).stop) return never('stopped', k === 'qa' ? 'El QA se detuvo antes de empezar. Puedes repetirlo cuando quieras.' : 'El release se detuvo antes de empezar. Puedes repetirlo cuando quieras.')
    sent = true
    await api.begin(k, project, key)
    taken(k, project, key)
  } catch (e) {
    // an answer that is not the lab's own says nothing of whether it began
    if (!sent || (e instanceof ApiError && typeof (e.body as { error?: unknown } | null)?.error === 'string')) return never('error', (e as Error).message)
  }
  await askWork(project)
  // it has been asked for that one, and has told how things are since
  mark(k, project, key, { begun: true })
  if (pageOf(k, project).stop?.key === key && pageOf(k, project).mine) await order(k, project, key)
}
export const runQa = () => run('qa')
export const runRelease = () => run('release')

/** The lab has the order to stop that one, or this page says that it may not. */
const order = async (k: Work, project: string, key: string) => {
  if (await api.stopWork(k, project, key).then((r) => r?.asked === true, () => false)) return
  // the lab may have ended it, or not have it yet
  await askWork(project)
  unasked(k, project, key)
}
/** Asks the lab to stop the one that runs, whoever asked for it. How it ended is told as of any other. One that has not begun yet is stopped as soon as it does. */
export const stopWork = async (k: Work) => {
  const project = useStore.getState().project.id, { status, key, stopping } = jobOf(k, project), { mine } = pageOf(k, project)
  if (status !== 'running' || stopping || !key) return
  setPage(k, project, { stop: { key } })
  if (mine?.key !== key || mine.begun) await order(k, project, key)
}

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

const statusInOrder = inOrder<AgentStatus>()
let status: AgentStatus | null = null
/** How the lab's agents are, as far as is known by then; null when it did not say. */
export const checkAgent = async () => {
  const turn = statusInOrder.ask(), st = await api.agentStatus().catch(() => null)
  if (st ? turn.take(st) : !turn.late()) useStore.setState({ agentAvailable: !!(status = st)?.available })
  return status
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

const resolveLocal = (project: string, id: string, status: string) => {
  const s = useStore.getState(), change = proposalsInOrder(project).did((all) => all.map((p) => (p.id === id ? { ...p, status } : p)))
  if (s.project.id === project) useStore.setState({ proposals: change(s.proposals), previewProposal: s.previewProposal === id ? null : s.previewProposal })
}

/** Accepts over the typeface on screen. If the lab has another, that one is met first: when it had only gone on from here it is asked once more; when it is another, or it cannot be met, nothing is accepted (null) and why is on screen. Nothing else is announced from here, and nothing at all of a typeface that is no longer open. */
const acceptOn = async (project: string, id: string) => {
  for (let again = false; ; again = true) {
    expect.accepting = true
    let tried = false
    // a save that has just failed is not repeated at once
    await threeTries(() => useStore.getState().dirty && !(tried && useStore.getState().saveError), () => ((tried = true), saveNow()))
    // with something to choose, or work not saved, nothing is accepted: it would go over that work. Of work not saved, the banner or the status bar says why
    const now = useStore.getState()
    if (now.project.id === project && now.conflict) return acceptRefused('typeface', 'choose', id), null
    if (now.project.id === project && now.dirty) return null
    const still = here()
    try {
      return { res: await acceptOnce(id, (key) => api.accept(id, now.serverMark, key), async () => (await api.proposals(project)).find((p) => p.id === id)?.status), on: now.gestureStart ?? now.project, still }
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

/** A second press while the lab answers the first is the same one. */
const underway = new Set<string>()
/** Accepting is one undo step: the server applies the patch on the latest rev and returns the project. */
export const acceptProposal = async (id: string) => {
  const s = useStore.getState()
  const pr = s.proposals.find((p) => p.id === id)
  if (readOnlyBlocked('aceptar propuestas') || underway.has(id)) return
  underway.add(id)
  try {
    const accepted = await acceptOn(s.project.id, id)
    if (!accepted) return
    const { res, on, still } = accepted
    resolveLocal(s.project.id, id, 'accepted')
    useStore.getState().settle(`proposal:${id}`)
    const now = useStore.getState()
    if (now.project.id !== s.project.id) return
    // the answer takes the place only of what it was made on. With work done meanwhile, or another document of the lab here by now, what the lab has is met: the designer chooses, or the answer was of before
    const other = !still() || work(now.project) !== work(on)
    // with the answer lost, what the lab has is read, and it is the designer's own doing
    if (!res?.project) expect.quiet = true
    else if (!other) {
      now.replaceProject(sanitize(res.project), `Aceptar: ${pr?.title ?? 'propuesta'}`, { serverRev: res.project.rev })
      if (!now.conflict) return
      // that choice was between this document and one the lab had meanwhile, maybe a later one
      useStore.setState({ conflict: null })
    }
    expect.accepting = false
    await look(s.project.id, { reason: '409' })
  } catch (e) {
    const lost = e instanceof Unanswered
    s.toast({ about: `proposal:${id}`, text: lost ? e.message : `No se pudo aceptar «${pr?.title ?? 'propuesta'}»: ${(e as Error).message}`, tone: 'error' })
    if (!lost || useStore.getState().project.id !== s.project.id) return
    // what was told of a save while this waited was not heard
    expect.accepting = false
    await look(s.project.id, { reason: 'remote' })
  } finally {
    underway.delete(id)
    expect.accepting = expect.quiet = false
  }
}

export const rejectProposal = async (id: string) => {
  if (readOnlyBlocked('rechazar propuestas')) return
  const { id: project } = useStore.getState().project
  try {
    await api.reject(id)
    resolveLocal(project, id, 'rejected')
    useStore.getState().settle(`proposal:${id}`)
  } catch (e) {
    useStore.getState().toast({ about: `proposal:${id}`, text: `No se pudo rechazar: ${(e as Error).message}`, tone: 'error' })
  }
}

export { normalizeProposal }
