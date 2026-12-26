import { newProject, defaultMaster, type Project } from '@lab/engine'
import { api, ApiError, connectEvents } from './api'
import { download, dropLocal, dropPending, dropReferences, keepLocal, keepPending, keepSnapshot, localOf, orphans, signIn, snapshotsOf } from './copies'
import { askRepair, brokenType, isDamaged, wordsOf } from './damaged'
import { letterReason, refusal, wrongLetters } from './limits'
import { backUpPiece, catchUpLettering, forgetFailure, forgetFont, forgetFontsBut, guardPiece, keepPlaceholderPiece, onLetteringEvent } from './lettering'
import { useStore, closeGesture, letGo, ls, type Snapshot, type TesterState, type Mode } from './store'
import { titleOf } from './pair'
import { normalizeProposal } from './proposals'

const S = useStore

const isProject = (p: unknown): p is Project => !!p && typeof p === 'object' && Array.isArray((p as Project).masters)

export const sanitize = (p: Project): Project => ({
  ...newProject(p.id, p.meta?.family),
  ...p,
  glyphEdits: p.glyphEdits ?? {},
  kerning: { ...{ auto: true, strength: 1, manual: {} }, ...(p.kerning ?? {}) },
  features: p.features ?? { extra: '' },
})

const loadProposals = async (id: string) => {
  try {
    const raw = await api.proposals(id)
    if (S.getState().project.id === id) S.setState({ proposals: raw.map(normalizeProposal).reverse() })
  } catch {
    /* endpoint not ready yet */
  }
}

/** Projects in the trash: nothing of theirs is saved again, here or on the server, until one is opened anew. */
const gone = new Set<string>()
export const isGone = (id: string) => gone.has(id)
export const forget = (id: string) => {
  gone.add(id)
  dropLocal(id)
  void dropPending(id)
  if (ls.get('fontlab:lastProject', '') === id) ls.drop('fontlab:lastProject')
}
export const keep = (id: string) => void gone.delete(id)

const adopt = (p: Project) => {
  const project = sanitize(p)
  keep(project.id)
  const dm = defaultMaster(project)
  const urlState = readUrl()
  S.setState({
    snapshots: [],
    conflict: null,
    // the hash may still describe the previous project: only its axes, and only when it names this project
    location: { ...dm.location, ...(urlState.project === project.id ? Object.fromEntries(project.axes.filter((a) => urlState.location?.[a.tag] !== undefined).map((a) => [a.tag, urlState.location![a.tag]])) : {}) },
    target: dm.id,
    glyph: urlState.glyph && project ? urlState.glyph : S.getState().glyph,
    // a preview belongs to the project it was opened in
    previewProposal: null,
  })
  S.getState().replaceProject(project, 'Abrir proyecto', { asBaseline: true, serverRev: project.rev, history: false })
  // the offline placeholder must not become the project to reopen
  if (project.id !== 'local') ls.set('fontlab:lastProject', project.id)
  void snapshotsOf(project.id).then((old) => S.getState().project.id === project.id && S.setState((s) => ({ snapshots: [...s.snapshots.filter((x) => !old.some((o) => o.id === x.id)), ...old] })))
}

/** The work itself, without what every save changes. */
const work = ({ rev: _, updatedAt: __, ...p }: Project) => JSON.stringify(p)
export const hour = (at: number) => new Date(at).toLocaleString('es', { hour: '2-digit', minute: '2-digit', ...(Date.now() - at > 43_200_000 && { day: 'numeric', month: 'short' }) })
const asSnapshot = (project: Project, label: string, at = Date.now()): Snapshot => ({ id: `s${at.toString(36)}${Math.random().toString(36).slice(2, 6)}`, label, project, at })

/** Puts a kept copy back as one more edit: undoing it returns to what there was. */
export const recoverSnapshot = (snap: Snapshot) => {
  closeGesture()
  const s = S.getState()
  S.setState({ past: [...s.past, { project: s.project, label: `Recuperar «${snap.label}»` }].slice(-300), future: [], project: { ...sanitize(snap.project), id: s.project.id }, dirty: true, lastLabel: `Recuperar «${snap.label}»` })
}

const offered = new Set<string>()
/** Work that a window closed or broken left unsaved becomes a snapshot, and is offered. */
export const recover = async (id: string) => {
  const left = await orphans(id)
  for (const { window, project, at } of left) {
    const s = S.getState()
    if (s.project.id !== id) return
    if (work(sanitize(project)) === work(s.saved)) { await dropPending(id, window); continue }
    // the same id whoever finds it: two windows, or this one twice
    const snap = { ...asSnapshot(project, `Sin guardar, ${hour(at)}`, at), id: `s${at.toString(36)}${window}` }
    if (!(await keepSnapshot(id, snap))) continue
    await dropPending(id, window)
    if (S.getState().project.id !== id) return
    if (offered.has(snap.id)) continue
    offered.add(snap.id)
    S.setState((x) => ({ snapshots: [snap, ...x.snapshots.filter((y) => y.id !== snap.id)] }))
    S.getState().toast({ text: `Hay cambios de las ${hour(at)} que no llegaron a guardarse. Están en las instantáneas del Tester.`, action: { label: 'Recuperar', run: () => S.getState().project.id === id && recoverSnapshot(snap) } })
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
/** The dev server restarts on every source change (bun --watch): wait a restart out before falling back to local. */
const GRACE_MS = 8000
/** Only a restart is worth waiting for: no response, or the dev proxy's 5xx. A 403 or 409 is an answer. */
const transient = (err: unknown) => !(err instanceof ApiError) || err.status >= 500
const retrying = async <T>(run: () => Promise<T>): Promise<T> => {
  const until = Date.now() + GRACE_MS
  for (let wait = 300; ; wait = Math.min(wait * 1.6, 2000)) {
    try {
      return await run()
    } catch (err) {
      if (!transient(err) || Date.now() + wait > until) throw err
    }
    await sleep(wait)
  }
}

export const openProject = async (id: string) => {
  const p = await api.getProject(id)
  // an edit made while it was loading
  if (S.getState().dirty && !isGone(S.getState().project.id) && (await settle()) === 'lost') return false
  adopt(p)
  void recover(id)
  await loadProposals(id)
  return true
}

/** Set while accepting a proposal: its project:updated echo is applied by the accept response instead. */
export const expect = { accepting: false }
let healthTimer: ReturnType<typeof setInterval> | undefined
let stopEvents: (() => void) | null = null

export const goOffline = async (reason?: string) => {
  if (!S.getState().booted) {
    // this tab's own project first: fontlab:lastProject is shared by every tab
    const lastId = readUrl().project ?? ls.get<string>('fontlab:lastProject', 'local')
    const [left] = await orphans(lastId), local = left?.project ?? (await localOf(lastId)) ?? (await localOf('local'))
    adopt(isProject(local) ? local : newProject('local', 'Lab Sans'))
    if (left) {
      S.setState({ dirty: true, lastLabel: 'Trabajo sin conexión' })
      if (await keepPending(left.project)) await dropPending(lastId, left.window)
    }
  }
  S.setState({ server: 'offline', booted: true, preview: { status: 'offline' } })
  if (reason) console.info('[font-lab] offline:', reason)
  clearInterval(healthTimer)
  // one at a time: an answer may take longer than the wait between them
  let asking = false
  healthTimer = setInterval(async () => {
    if (asking) return
    asking = true
    try {
      await api.health()
      clearInterval(healthTimer)
      await reconnect()
      // an answer to /health is not a lab: said once it is back, and a reconnection that failed has gone offline again by itself
      if (S.getState().server === 'online') S.getState().toast({ text: 'Servidor disponible: reconectado.' })
    } catch {
      /* still offline */
    } finally {
      asking = false
    }
  }, 2500)
}

// Lists may answer in another order than they were asked for, and an older one must not undo what a newer one told.
let listsAsked = 0, listApplied = 0
/** Taken as a list is asked for. It takes the answer: false, and nothing is done, when one asked for later is already in; else what
 * was read of typeface copies under the older list is dropped, and the caller publishes this one. */
const listTurn = () => {
  const turn = ++listsAsked
  return (list: { id: string; updatedAt?: string }[]) => {
    if (turn < listApplied) return false
    listApplied = turn
    forgetFontsBut(list)
    return true
  }
}

/** Stays booted: a failed retry must not swap the open project for a local fallback. */
export const reconnect = async () => {
  letGo()
  // whatever the typeface has, its open piece must not be lost on the way
  if (!(await keepPlaceholderPiece())) return
  const { dirty, project: { id } } = S.getState()
  if (!dirty) return boot()
  if (id !== 'local') return resume(id)
  if ((await stash('Trabajo sin conexión')) === 'lost') return offerCopy('No se cambió de tipografía: lo que hiciste sin conexión solo está en esta ventana.')
  offerCopy('Lo que hiciste sin conexión no pertenece a ninguna tipografía del laboratorio. Descárgalo si quieres conservarlo.')
  S.setState({ dirty: false })
  await boot()
}

/** The server is back and the open project has work it never saw: that is saved, or compared if someone else saved first. */
export const resume = async (id: string) => {
  S.setState({ server: 'connecting' })
  try {
    let take!: ReturnType<typeof listTurn>
    const [answered, health, remote] = await retrying(() => (take = listTurn(), Promise.all([api.listProjects(), api.health().catch(() => null), api.getProject(id).catch((e) => { if (e instanceof ApiError && e.status === 404) return null; if (isDamaged(e)) return undefined; throw e })])))
    const readOnly = !!health?.readOnly, mine = S.getState(), projects = take(answered) ? answered : mine.projects
    S.setState({ projects, server: 'online', readOnly, saveError: null, ...(remote && (remote.rev ?? 0) > mine.serverRev && ![mine.saved, mine.project].some((p) => work(p) === work(sanitize(remote))) ? { conflict: { remote: sanitize(remote), reason: '409' as const, author: undefined } } : remote ? { serverRev: remote.rev ?? mine.serverRev, saved: sanitize(remote) } : {}) })
    if (!readOnly) stopEvents ??= startEvents()
    // damaged there: the try to save tells why, and the work stays here
    await (remote === null ? syncProjects() : saveNow())
  } catch (err) {
    await goOffline(err instanceof Error ? err.message : String(err))
  }
}

/** Nothing to open: the gallery asks where to begin, unless there is something to recover. */
const emptyLab = () => {
  adopt(newProject('local', 'Lab Sans'))
  S.setState({ proposals: [], startsOpen: !S.getState().projects.length })
}

export const boot = async (): Promise<void> => {
  if (S.getState().dirty && S.getState().project.id !== 'local') return resume(S.getState().project.id)
  S.setState({ server: 'connecting' })
  try {
    let take!: ReturnType<typeof listTurn>
    const [answered, health] = await retrying(() => (take = listTurn(), Promise.all([api.listProjects(), api.health().catch(() => null)])))
    const readOnly = !!health?.readOnly, list = take(answered) ? answered : S.getState().projects
    S.setState({ projects: list, server: 'online', readOnly })
    const want = readUrl().project ?? ls.get<string | null>('fontlab:lastProject', null)
    const wanted = list.find((p) => p.id === want), sound = list.filter((p) => !p.damaged), id = sound.find((p) => p === wanted)?.id ?? sound[0]?.id
    if (id) await retrying(() => openProject(id))
    else if (readOnly) throw new Error('no projects on a read-only server')
    else emptyLab()
    S.setState({ booted: true })
    const notice = wanted?.damaged && `«${titleOf(wanted)}» no se pudo abrir: ${wordsOf(wanted).why}.`
    if (id && notice && !S.getState().toasts.some((t) => t.text === notice)) S.getState().toast({ text: notice, tone: 'error', action: { label: `${wordsOf(wanted).label}…`, run: () => askRepair(brokenType(wanted)) } })
    // Cloudflare quick tunnels do not carry SSE, and a read-only demo has no remote edits to follow
    if (!readOnly) stopEvents ??= startEvents()
  } catch (err) {
    await goOffline(err instanceof Error ? err.message : String(err))
  }
}

// ---------- saving ----------

let saveTimer: ReturnType<typeof setTimeout> | undefined
let inflight: Promise<void> | null = null

export const saveNow = async (): Promise<void> => {
  const s = S.getState()
  if (s.server !== 'online' || s.readOnly || !s.dirty || s.gestureStart || s.conflict || s.project.id === 'local' || gone.has(s.project.id)) return
  if (inflight) return inflight
  const project = { ...s.project, rev: s.serverRev, updatedAt: new Date().toISOString() }
  S.setState({ saving: true, saveError: null })
  inflight = (async () => {
    try {
      const { rev } = await retrying(() => api.putProject(project, s.lastLabel || 'Edición del diseñador'))
      const now = S.getState()
      const same = now.project === s.project
      if (now.project.id === project.id) S.setState({ serverRev: rev, saved: s.project, unsaved: null, dirty: same ? false : now.dirty })
      S.setState({ saving: false })
      if (same) await dropPending(project.id)
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) {
        S.setState({ saving: false, readOnly: true })
        S.getState().toast({ text: 'Solo lectura — demo pública: tus cambios se quedan en este navegador.' })
      } else if (err instanceof ApiError && err.status === 409) {
        const body = err.body as { project?: Project } | Project
        const remote = isProject(body) ? body : isProject((body as { project?: Project })?.project) ? (body as { project: Project }).project : await api.getProject(project.id).catch(() => null)
        S.setState({ saving: false, conflict: remote ? { remote: sanitize(remote), reason: '409', author: undefined } : null, saveError: remote ? null : 'Conflicto de revisión' })
      } else if (err instanceof ApiError && err.status === 404) {
        S.setState({ saving: false })
        void syncProjects()
      } else if (err instanceof ApiError) {
        const broken = isDamaged(err)
        console.warn('[font-lab] save refused:', err.message)
        // the list says it too, and offers to recover it
        if (broken) void syncProjects()
        const kept = await keepPending(project)
        S.setState({ saving: false, ...(S.getState().project.id === project.id && { saveError: broken ? wordsOf(err.body as object).why : err.status >= 500 ? 'el laboratorio falló' : 'el laboratorio no aceptó el cambio', unsaved: { ...(broken ? { why: `${err.message} Tus cambios siguen aquí.`, letters: [] } : explain(s.project, S.getState().saved, err.status)), kept } }) })
      } else {
        S.setState({ saving: false, saveError: 'Sin conexión con el servidor' })
        await goOffline('save failed')
      }
    } finally {
      inflight = null
    }
  })()
  return inflight
}

/** What kept a save out: the letters behind it and why, as far as it can be told from here. */
const explain = (p: Project, saved: Project, status: number) => {
  if (status >= 500) return { why: 'El laboratorio falló al guardar. Tus cambios siguen aquí.', letters: [] }
  const changed = [...new Set([...Object.keys(p.glyphEdits), ...Object.keys(saved.glyphEdits)])].filter((n) => p.glyphEdits[n] !== saved.glyphEdits[n]), wrong = wrongLetters(p).filter((n) => changed.includes(n))
  if (wrong.length) return { why: letterReason(p, wrong[0]), letters: wrong }
  const why = refusal(saved, p)
  if (why) return { why, letters: [] }
  return changed.length === 1 ? { why: `El laboratorio no aceptó el último cambio de «${changed[0]}».`, letters: changed } : { why: `El laboratorio no aceptó los últimos cambios${changed.length ? ` (${changed.slice(0, 6).map((n) => `«${n}»`).join(', ')}${changed.length > 6 ? '…' : ''})` : ''}.`, letters: [] }
}
/** Back to what the server holds: only those letters, or everything. One more edit, so it can be undone. */
export const backToSaved = (letters?: string[]) => {
  closeGesture()
  const { project, saved, past } = S.getState(), label = letters ? `Volver a lo guardado: ${letters.join(', ')}` : 'Volver a lo último guardado'
  const glyphEdits = { ...project.glyphEdits }
  letters?.forEach((n) => { if (saved.glyphEdits[n]) glyphEdits[n] = saved.glyphEdits[n]; else delete glyphEdits[n] })
  S.setState({ past: [...past, { project, label }].slice(-300), future: [], project: letters ? { ...project, glyphEdits } : saved, dirty: !!letters, unsaved: null, saveError: null, lastLabel: label })
  if (!letters) void dropPending(project.id)
}

export const offerCopy = (text: string) => { const { project, toast } = S.getState(); toast({ text, tone: 'error', action: { label: 'Descargar copia', run: () => download(project) } }) }
let stashed: Project | null = null
/** The open project into a snapshot of this browser. */
const stash = async (label: string): Promise<'kept' | 'lost'> => {
  const { project } = S.getState(), snap = asSnapshot(project, label)
  if (!(await keepSnapshot(project.id, snap))) return 'lost'
  if (S.getState().project.id === project.id) S.setState((s) => ({ snapshots: [snap, ...s.snapshots] }))
  stashed = project
  await dropPending(project.id)
  return 'kept'
}

/** Everything of the open project on the server, or in a snapshot when it cannot be. When it is in neither, says so: nobody should leave it then. */
export const settle = async (): Promise<'saved' | 'kept' | 'lost'> => {
  letGo()
  for (let round = 0; round < 3 && (S.getState().dirty || inflight); round++) await saveNow()
  const { dirty, project } = S.getState()
  if (!dirty) return 'saved'
  if (project === stashed) return 'kept'
  const at = await stash(`Sin guardar, ${hour(Date.now())}`)
  if (at === 'lost') offerCopy(`No se puede dejar «${project.meta.family}»: lo último no está guardado ni en el laboratorio ni en este navegador.`)
  else S.getState().toast({ text: `Lo último de «${project.meta.family}» no se pudo guardar en el laboratorio. Está en sus instantáneas, en este navegador.` })
  return at
}

/** Another typeface in the place of one that is gone: the next in the list, or the gallery when none is left. */
export const openAnother = async (id: string) => {
  const { projects } = S.getState(), i = projects.findIndex((p) => p.id === id), rest = projects.filter((p) => p.id !== id)
  S.setState({ projects: rest, conflict: null })
  const next = [...rest.slice(Math.max(i, 0)), ...rest.slice(0, Math.max(i, 0)).reverse()].find((p) => !p.damaged)
  S.setState({ dirty: false })
  await (next ? openProject(next.id).catch(boot) : emptyLab())
}

/** The list again, after typefaces came or went elsewhere. The open one may be among them. */
export const syncProjects = async () => {
  // a lone failure would leave a typeface that is there marked missing until the next event: read through a short one, then give up
  let take!: ReturnType<typeof listTurn>
  const list = await retrying(() => (take = listTurn(), api.listProjects())).catch(() => null)
  if (!list || !take(list)) return
  S.setState({ projects: list })
  const { id, meta } = S.getState().project
  if (gone.has(id) || list.some((p) => p.id === id)) return
  const first = list.find((p) => !p.damaged)
  if (id === 'local') return void (first && (await openProject(first.id)))
  // the list may be older than a typeface just created: only a 404 says it is gone
  const lost = await api.getProject(id).then(() => false, (e) => e instanceof ApiError && e.status === 404)
  if (!lost || gone.has(id) || S.getState().project.id !== id) return
  letGo()
  if (S.getState().dirty && (await stash('Antes de eliminarse')) === 'lost') {
    S.setState({ unsaved: { why: `«${meta.family}» se eliminó desde otra ventana, y lo último que hiciste solo está aquí.`, letters: [], kept: false, gone: true } })
    return
  }
  // a typeface in the trash keeps nothing more: its open piece first
  await backUpPiece()
  forget(id)
  dropReferences(id)
  await openAnother(id)
  S.getState().toast({ text: `«${meta.family}» se eliminó desde otra ventana. Está en la papelera.` })
}

export const resolveConflict = async (choice: 'mine' | 'theirs') => {
  const s = S.getState()
  const c = s.conflict
  if (!c) return
  if (choice === 'theirs') {
    s.replaceProject(c.remote, `Usar versión del servidor (rev ${c.remote.rev})`, { serverRev: c.remote.rev })
    S.setState({ conflict: null })
  } else {
    S.setState({ conflict: null, serverRev: c.remote.rev, saved: c.remote, dirty: true })
    await saveNow()
  }
}

// ---------- remote changes ----------

/** What the lab holds now takes the place of what is on screen, unless there is work here that it lacks: then the designer chooses. */
export const meet = async (remote: Project, label: string, author: string) => {
  // what it holds may be our own save, not answered yet
  if (inflight) await inflight
  const now = S.getState()
  if (now.project.id !== remote.id || (remote.rev ?? 0) <= now.serverRev) return false
  if (now.dirty || now.gestureStart || now.saving || now.conflict) {
    S.setState({ conflict: { remote: sanitize(remote), author, reason: 'remote' } })
    return false
  }
  now.replaceProject(sanitize(remote), label, { serverRev: remote.rev })
  return true
}

const applyRemote = async (id: string, rev: number, author: string) => {
  const s = S.getState()
  // our own save echoes back before the PUT resolves: skip designer events while saving (other tabs still apply)
  if (id !== s.project.id || rev <= s.serverRev || (author === 'designer' && s.saving) || expect.accepting) return
  const remote = await api.getProject(id).catch(() => null)
  if (!remote || expect.accepting || !(await meet(remote, `Cambio remoto (${author || 'agente'})`, author))) return
  S.getState().toast({ text: `${author || 'Un agente'} actualizó el proyecto (rev ${remote.rev ?? rev}).`, tone: 'agent', action: { label: 'Deshacer', run: () => S.getState().undo() } })
}

/** What changed while no events arrived. */
export const catchUp = async () => {
  const { id } = S.getState().project
  if (id === 'local' && S.getState().projects.every((p) => p.damaged)) return syncProjects()
  void loadProposals(id)
  void catchUpLettering()
  void syncProjects()
  await applyRemote(id, Infinity, '')
}

export const startEvents = () =>
  connectEvents(
    ({ type, data }) => {
      const s = S.getState()
      const pid = String(data.projectId ?? data.id ?? '')
      if (type.startsWith('lettering:')) return onLetteringEvent(type, data)
      if (type === 'project:updated' && s.projects.some((p) => p.id === data.id)) {
        // the list is not read here: a failed read of this typeface for a piece is dropped by hand
        forgetFailure(String(data.id))
        S.setState({ projects: s.projects.map((p) => (p.id === data.id ? { ...p, rev: Number(data.rev), fixed: data.fixed === true } : p)) })
        return void applyRemote(String(data.id ?? data.projectId), Number(data.rev), String(data.author ?? ''))
      }
      if (type.startsWith('project:')) return void (forgetFont(pid), syncProjects())
      if (type.startsWith('proposal') || type === 'agent:proposal') return void loadProposals(s.project.id)
      if (type.startsWith('agent:')) {
        if (pid && pid !== s.project.id) return
        const log = s.agentLog
        const last = log.at(-1)
        const push = (text: string, tone: 'agent' | 'error' = 'agent', extra: Partial<typeof s> = {}) => S.setState({ agentLog: [...log, { at: Date.now(), text, tone }].slice(-80), ...extra })
        if (type === 'agent:text') {
          const delta = String(data.delta ?? '')
          // stream text into one growing entry per turn
          return last?.stream ? S.setState({ agentLog: [...log.slice(0, -1), { ...last, text: last.text + delta }] }) : S.setState({ agentLog: [...log, { at: Date.now(), text: delta, tone: 'agent' as const, stream: true }].slice(-80) })
        }
        if (type === 'agent:start') return push(`${String(data.role ?? 'agente')} empezó: ${String(data.goal ?? '')}`, 'agent', { agentRunning: true, agentRun: String(data.runId ?? '') })
        if (type === 'agent:tool') return push(`→ ${String(data.tool)}`)
        if (type === 'agent:tool_result') return data.ok === false ? push(`✕ ${String(data.tool)}: ${String(data.text ?? '')}`, 'error') : undefined
        if (type === 'agent:done' || type === 'agent:stopped' || type === 'agent:error') {
          push(type === 'agent:error' ? String(data.error ?? 'Error del agente') : type === 'agent:stopped' ? 'Detenido.' : String(data.summary ?? 'Terminado.'), type === 'agent:error' ? 'error' : 'agent', { agentRunning: false, agentRun: null })
          return void loadProposals(s.project.id)
        }
      }
    },
    (open) => {
      S.setState({ events: open })
      // the first time too: the project may have loaded well before the connection opened
      if (open && S.getState().server === 'online') void catchUp()
    },
  )

// ---------- autosave + local backup ----------

let backed: Project | null = null
/** This browser's copy of the open project; as a pending one too while the server does not have it. */
export const backUp = async () => {
  const { project, serverRev, dirty } = S.getState()
  if (gone.has(project.id)) return
  const copy = { ...project, rev: serverRev }, [, kept] = await Promise.all([keepLocal(copy), dirty && project.id !== 'local' ? keepPending(copy) : true])
  if (kept) backed = project
  // saved while the copy was being written
  if (!S.getState().dirty) await dropPending(project.id)
}

export const startPersistence = () => {
  let backup: ReturnType<typeof setTimeout> | undefined
  signIn()
  const hidden = () => { if (document.visibilityState === 'hidden') void (letGo(), backUp(), saveNow(), guardPiece()) }
  const leaving = (e: BeforeUnloadEvent) => { if (guardPiece()) e.preventDefault(); const s = S.getState(); if (s.dirty && !s.readOnly && backed !== s.project) { void backUp(); void saveNow(); e.preventDefault() } }
  document.addEventListener('visibilitychange', hidden)
  window.addEventListener('beforeunload', leaving)
  // the end of a gesture can go unheard: the window left behind mid-drag, a slider that went away under the pointer
  const ends = ['blur', 'pagehide', 'pointerup', 'pointercancel'] as const
  ends.forEach((e) => window.addEventListener(e, closeGesture))
  const stop = S.subscribe((s, prev) => {
    if (s.project !== prev.project) {
      clearTimeout(backup)
      backup = setTimeout(() => void backUp(), 400)
    }
    if (s.dirty && !s.gestureStart && s.server === 'online' && !s.readOnly && !s.conflict && (s.project !== prev.project || s.dirty !== prev.dirty || s.gestureStart !== prev.gestureStart)) {
      clearTimeout(saveTimer)
      saveTimer = setTimeout(() => void saveNow(), 900)
    }
    if (s.theme !== prev.theme) ls.set('fontlab:theme', s.theme)
    if (s.agentOpen !== prev.agentOpen) ls.set('fontlab:agentOpen', s.agentOpen)
    if (s.tester !== prev.tester || s.mode !== prev.mode || s.location !== prev.location || s.glyph !== prev.glyph || s.project.id !== prev.project.id) writeUrl()
  })
  return () => (stop(), document.removeEventListener('visibilitychange', hidden), window.removeEventListener('beforeunload', leaving), ends.forEach((e) => window.removeEventListener(e, closeGesture)))
}

// ---------- shareable URL ----------

/** Hash keys that are not design axes. */
const URL_KEYS = new Set(['p', 'm', 'g', 's', 't', 'px', 'lh', 'tr', 'r', 'lang'])

type UrlState = { project?: string; mode?: Mode; glyph?: string; location?: Record<string, number>; tester?: Partial<TesterState> }

export const readUrl = (): UrlState => {
  const q = new URLSearchParams(location.hash.replace(/^#\/?/, ''))
  const num = (k: string) => (q.has(k) ? Number(q.get(k)) : undefined)
  const tester: Partial<TesterState> = {}
  if (q.has('s')) tester.section = q.get('s') as TesterState['section']
  if (q.has('t')) tester.text = q.get('t')!
  if (num('px')) tester.size = num('px')
  if (num('lh')) tester.lineHeight = num('lh')
  if (q.has('tr')) tester.tracking = num('tr')
  if (q.has('r')) tester.renderer = q.get('r') as TesterState['renderer']
  if (q.has('lang')) tester.lang = q.get('lang') as TesterState['lang']
  return {
    project: q.get('p') ?? undefined,
    mode: (q.get('m') as Mode) ?? undefined,
    glyph: q.get('g') ?? undefined,
    location: (() => {
      const loc = Object.fromEntries([...q.keys()].filter((k) => !URL_KEYS.has(k) && Number.isFinite(num(k))).map((k) => [k, num(k)!]))
      return Object.keys(loc).length ? loc : undefined
    })(),
    tester,
  }
}

let urlTimer: ReturnType<typeof setTimeout> | undefined
const writeUrl = () => {
  clearTimeout(urlTimer)
  urlTimer = setTimeout(() => {
    const s = S.getState()
    const q = new URLSearchParams()
    // offline placeholder: keep naming the project this tab wants back
    const p = s.project.id === 'local' ? readUrl().project : s.project.id
    if (p) q.set('p', p)
    q.set('m', s.mode)
    if (s.mode === 'glyph' || s.mode === 'rhythm') q.set('g', s.glyph)
    for (const [k, v] of Object.entries(s.location)) q.set(k, String(Math.round(v)))
    if (s.mode === 'tester') {
      q.set('s', s.tester.section)
      q.set('t', s.tester.text)
      q.set('px', String(s.tester.size))
      q.set('lh', String(s.tester.lineHeight))
      q.set('tr', String(s.tester.tracking))
      q.set('r', s.tester.renderer)
      q.set('lang', s.tester.lang)
    }
    history.replaceState(null, '', `#/${q.toString()}`)
  }, 250)
}

export const applyUrlToStore = () => {
  const u = readUrl()
  const s = S.getState()
  S.setState({
    ...(u.mode ? { mode: u.mode } : {}),
    ...(u.glyph ? { glyph: u.glyph } : {}),
    ...(u.location ? { location: u.location } : {}),
    tester: { ...s.tester, ...u.tester },
  })
}

export const shareUrl = () => location.href
