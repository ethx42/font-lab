import { newProject, defaultMaster, wholePlaces, type Project } from '@lab/engine'
import { api, ApiError, connectEvents, isTroubled, type ProjectSummary } from './api'
import { download, dropLocal, dropPending, dropReferences, keepLocal, keepPending, keepSnapshot, localOf, orphans, pendingOf, signIn, snapshotsOf } from './copies'
import { type Basis, asking, fromLab, markOf, marked, ofThisBrowser } from './mark'
import { letterReason, refusal, wrongLetters } from './limits'
import { backUpPiece, catchUpLettering, forgetFailure, forgetFont, forgetFontsBut, guardPiece, keepPlaceholderPiece, onLetteringEvent, switchProject } from './lettering'
import { attempt } from './attempt'
import { useStore, failedProposals, closeGesture, letGo, threeTries, ls, hour, newSnapshot, snapshotName, type Conflict, type Snapshot, type TesterState, type Mode } from './store'
import { normalizeProposal, type Proposal } from './proposals'
import { wayBack } from './way-back'
import { always } from './messages'
import { inOrder, inOrderOf } from './turns'
import { askWork, forgetWork } from './work'

const S = useStore

const isProject = (p: unknown): p is Project => !!p && typeof p === 'object' && Array.isArray((p as Project).masters)

export const sanitize = (p: Project): Project => marked(wholePlaces({
  ...newProject(p.id, p.meta?.family),
  ...p,
  glyphEdits: p.glyphEdits ?? {},
  kerning: { ...{ auto: true, strength: 1, manual: {} }, ...(p.kerning ?? {}) },
  features: p.features ?? { extra: '' },
}), markOf(p))

export const proposalsInOrder = inOrderOf<Proposal[]>()
export const loadProposals = async (id: string) => {
  const { take } = proposalsInOrder(id).ask()
  try {
    const raw = await api.proposals(id), proposals = S.getState().project.id === id && take(raw.map(normalizeProposal).reverse())
    if (!proposals) return
    S.setState({ proposals })
    for (const pid of failedProposals()) if (proposals.some((p) => p.id === pid && p.status !== 'pending')) S.getState().settle(`proposal:${pid}`)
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
    ...(project.id !== S.getState().project.id && { proposals: [] }),
  })
  S.getState().replaceProject(project, 'Abrir proyecto', { asBaseline: true, serverRev: project.rev, history: false })
  // the offline placeholder must not become the project to reopen
  if (project.id !== 'local') ls.set('fontlab:lastProject', project.id)
  void snapshotsOf(project.id).then((old) => S.getState().project.id === project.id && S.setState((s) => ({ snapshots: [...s.snapshots.filter((x) => !old.some((o) => o.id === x.id)), ...old] })))
}

/** The work itself, without what every save changes. */
export const work = ({ rev: _, updatedAt: __, ...p }: Project) => JSON.stringify(p)
/** Puts a kept copy back as one more edit: undoing it returns to what there was. */
export const recoverSnapshot = (snap: Snapshot) => {
  closeGesture()
  const s = S.getState(), name = snapshotName(snap)
  // the lab's document, as this window last knew it; none after a start with no lab. A band offers this and nothing else
  const lab = s.conflict?.remote ?? (fromLab(s.saved) ? s.saved : null)
  // work the lab already has was made on nothing else
  if (snap.basis && !(lab && work(sanitize(snap.project)) === work(lab))) {
    const { rev, mark } = snap.basis, its = markOf(lab)
    // with no mark on one side there is only the number, and that is no proof: it stays unsaid, and the lab asks its history
    const another = lab && (mark && its ? mark !== its : rev !== (lab.rev ?? 0))
    // made on another document than the lab has, it waits for the designer to choose, as a piece does. With none known, the lab is met when it comes
    S.setState({ serverRev: rev, serverMark: mark ?? undefined, ...(another && { conflict: s.conflict ?? { remote: lab, reason: '409' } }) })
  }
  S.setState({ past: [...s.past, { project: s.project, label: `Recuperar «${name}»` }].slice(-300), future: [], project: { ...sanitize(snap.project), id: s.project.id }, dirty: true, lastLabel: `Recuperar «${name}»` })
}

const offered = new Set<string>()
/** Work that a window closed or broken left unsaved becomes a snapshot, and is offered. */
export const recover = async (id: string) => {
  const left = await orphans(id)
  for (const { window, project, at, mark } of left) {
    const s = S.getState()
    if (s.project.id !== id) return
    if (work(sanitize(project)) === work(s.saved)) { await dropPending(id, window); continue }
    // the same id whoever finds it: two windows, or this one twice
    const snap = { ...newSnapshot(project, { kind: 'unsaved' }, at), id: `s${at.toString(36)}${window}`, basis: { rev: project.rev, mark } }
    if (!(await keepSnapshot(id, snap))) continue
    await dropPending(id, window)
    if (S.getState().project.id !== id) return
    if (offered.has(snap.id)) continue
    offered.add(snap.id)
    S.setState((x) => ({ snapshots: [snap, ...x.snapshots.filter((y) => y.id !== snap.id)] }))
    S.getState().toast({ text: `Hay cambios de las ${hour(at)} que no llegaron a guardarse. Están en las instantáneas del Tester.`, keep: true, action: { label: 'Recuperar', can: () => S.getState().project.id === id, run: () => { if (S.getState().project.id === id) recoverSnapshot(snap) } } })
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
/** The dev server restarts on every source change (bun --watch): wait a restart out before falling back to local. */
const GRACE_MS = 8000
/** Only a restart is worth waiting for: no response, or the dev proxy's 5xx. A 403 or 409 is an answer. */
const transient = (err: unknown) => !(err instanceof ApiError) || err.status >= 500
/** Asked once more, by the same rule, by whoever has an answer for a failure. */
export const AGAIN = { ms: 300 }
export const twice = <T>(run: () => Promise<T>): Promise<T> => run().catch(async (err) => { if (!transient(err)) throw err; await sleep(AGAIN.ms); return run() })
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

// ---------- the lab has another document ----------

/** How much of a history is looked through, and for how long, before what was here is taken for lost. */
const PAST = { saves: 20, ms: 5000 }
type Had = { project: Project; rev: number; mark: Basis }
const same = (a: Project, b: Project) => work(sanitize(a)) === work(sanitize(b))
/** Whether the lab went on from what was here: it is further on, and what was here is one of its saves. A lab that went back may still have the file of a later one, until it writes over it. */
const wentOn = async (had: Had, now: Project) => {
  const until = Date.now() + PAST.ms
  // the copy in this browser may carry the number of before its last save
  for (let rev = had.rev; rev < Math.min(now.rev, had.rev + PAST.saves); rev++) {
    try {
      const save = await api.revision(now.id, rev, Math.max(1, until - Date.now()))
      if ((had.mark && markOf(save) === had.mark) || same(save, had.project)) return true
    } catch (e) {
      if (!(e instanceof ApiError && e.status === 404)) return false
    }
    if (Date.now() >= until) return false
  }
  return false
}
const wasHere = (p: Project) => newSnapshot(p, { kind: 'was' })
const sayReplaced = (was: Project) => S.getState().toast({ text: `El laboratorio tiene ahora otra versión de «${was.meta.family}». La que tenías aquí está entre las instantáneas de este navegador, que solo guarda las 20 últimas.`, keep: true })

/** What this browser has of a typeface about to open, when the lab has something else and did not go on from it. Work not saved yet is not looked at: it has its own offer. */
const leftBehind = async (id: string, now: Project): Promise<{ was: Project; shown: boolean } | null> => {
  const { saved, serverRev, serverMark, dirty } = S.getState(), shown = saved.id === id
  if (shown && dirty) return null
  const copy = shown ? null : await localOf(id)
  if (!shown && !isProject(copy)) return null
  const had: Had = shown ? { project: saved, rev: serverRev, mark: serverMark } : { project: copy!, rev: copy!.rev ?? 0, mark: markOf(copy) }
  // an older lab sends no marks: with it, as always
  if (!markOf(now) || had.mark === markOf(now) || same(had.project, now)) return null
  if (!shown && (await pendingOf(id)).some((p) => same(p, had.project))) return null
  return (await wentOn(had, now)) ? null : { was: had.project, shown }
}

let opening = 0, underWay = 0
/** Copies of before that this browser could not keep, by typeface: the copy under `local/` is the only other one, and is not written over until this is kept. */
const owed = new Map<string, Snapshot>()
/** The last one asked for is the one that opens. False: another was, or what is here could not be left. */
export const openProject = async (id: string): Promise<boolean> => {
  underWay++
  try {
    return await readAndOpen(id)
  } finally {
    underWay--
  }
}
const readAndOpen = async (id: string): Promise<boolean> => {
  const turn = ++opening, still = here()
  const p = await api.getProject(id)
  const left = await leftBehind(id, p), snap = left && wasHere(left.was), kept = !snap || (await keepSnapshot(id, snap))
  // what is on screen is nowhere else: it stays
  if (!kept && left!.shown) return offerCopy(onlyHere(left!.was)), false
  // an edit made while it was loading
  if (S.getState().dirty && !isGone(S.getState().project.id) && (await settle()) === 'lost') return false
  // nor a piece of no typeface that is only in this window: it has none to come back to
  if (!(await keepPlaceholderPiece())) return false
  if (turn !== opening) return false
  // the same one, saved or replaced while it was read
  if (S.getState().project.id === id && !still()) return openProject(id)
  if (snap && kept) owed.delete(id)
  else if (snap) owed.set(id, snap)
  adopt(p)
  const due = owed.get(id)
  // not in the browser yet: this window has it in its list
  if (due) S.setState((s) => ({ snapshots: [due, ...s.snapshots] }))
  if (snap && kept) sayReplaced(left!.was)
  else if (snap) S.getState().toast({ text: 'La instantánea dura lo que esta ventana: este navegador no pudo guardarla.', tone: 'error', action: { label: 'Descargar copia', can: always, run: () => download(snap.project) } })
  void recover(id)
  await loadProposals(id)
  return true
}

/** `accepting`: set while a proposal's accept is out, its project:updated echo is applied by the accept response instead. `quiet`: a refused accept says what happened itself, so what it meets is not announced. */
export const expect = { accepting: false, quiet: false }
let healthTimer: ReturnType<typeof setInterval> | undefined
let stopEvents: (() => void) | null = null
/** Whether the page is to listen to a lab: since it started, or a boot or a reconnection was asked for, and until `stopListening()`. Work under way when that is
 * called cannot be taken back, so whatever opens the line or begins the search looks here as it does so, not as it sets out. */
let listening = false
const listen = () => { if (listening) stopEvents ??= startEvents() }
/** The line to the lab, and the search for one that went away, end here, also for the work under way: only a page that starts, or a boot or a reconnection asked for, begins them again. */
export const stopListening = () => {
  listening = false
  clearInterval(healthTimer)
  healthTimer = undefined
  stopEvents?.()
  stopEvents = null
}

export const goOffline = async (reason?: string) => {
  if (!S.getState().booted) {
    // this tab's own project first: fontlab:lastProject is shared by every tab
    const lastId = readUrl().project ?? ls.get<string>('fontlab:lastProject', 'local')
    const [left] = await orphans(lastId), local = left?.project ?? (await localOf(lastId)) ?? (await localOf('local'))
    adopt(isProject(local) ? marked(local, left?.mark) : newProject('local', 'Lab Sans'))
    ofThisBrowser(S.getState().saved)
    if (!markOf(S.getState().saved)) S.setState({ serverMark: undefined })
    if (left) {
      S.setState({ dirty: true, lastLabel: 'Trabajo sin conexión' })
      if (await keepPending(left.project, left.mark)) await dropPending(lastId, left.window)
    }
  }
  S.setState({ server: 'offline', booted: true, preview: { status: 'offline' } })
  S.getState().settle('lab')
  if (reason) console.info('[font-lab] offline:', reason)
  clearInterval(healthTimer)
  healthTimer = undefined
  if (!listening) return
  healthTimer = setInterval(async () => {
    try {
      await api.health()
      // nobody looks for it any more
      if (healthTimer === undefined) return
      clearInterval(healthTimer)
      healthTimer = undefined
      await reconnect()
      // an answer to /health is not a lab: said once it is back, and a reconnection that failed has gone offline again by itself
      if (S.getState().server === 'online') S.getState().toast({ about: 'lab', text: 'Servidor disponible: reconectado.' })
    } catch {
      /* still offline */
    }
  }, 2500)
}

const projectsInOrder = inOrder<ProjectSummary[]>()
/** Taken as a list is asked for. It takes the answer: null, and nothing is done, when one asked for later is already in; else what
 * was read of typeface copies under the older list is dropped, and the caller publishes the one given back. */
const listTurn = () => {
  const { take } = projectsInOrder.ask()
  return (answer: ProjectSummary[]) => {
    const list = take(answer)
    if (list) forgetFontsBut(list)
    return list
  }
}
const listed = (change: (all: ProjectSummary[]) => ProjectSummary[]) => S.setState((s) => ({ projects: projectsInOrder.did(change)(s.projects) }))
/** A typeface made or brought back here, or deleted from here. */
export const enlist = (made: ProjectSummary) => listed((all) => [...all.filter((p) => p.id !== made.id), made])
export const delist = (id: string) => listed((all) => all.filter((p) => p.id !== id))

/** Stays booted: a failed retry must not swap the open project for a local fallback. */
export const reconnect = () => (listening = true, comeBack())
const comeBack = async (): Promise<void> => {
  letGo()
  // whatever the typeface has, its open piece must not be lost on the way
  if (!(await keepPlaceholderPiece())) return
  const { dirty, project: { id } } = S.getState()
  if (!dirty) return bootOnce()
  if (id !== 'local') return resume(id)
  if ((await stash({ label: 'Trabajo sin conexión' })) === 'lost') return offerCopy('No se cambió de tipografía: lo que hiciste sin conexión solo está en esta ventana.')
  offerCopy('Lo que hiciste sin conexión no pertenece a ninguna tipografía del laboratorio. Descárgalo si quieres conservarlo.')
  S.setState({ dirty: false })
  await bootOnce()
}

/** The server is back and the open project has work it never saw: that is saved, or compared if someone else saved first. */
const resume = async (id: string) => {
  S.setState({ server: 'connecting' })
  const still = here()
  try {
    let take!: ReturnType<typeof listTurn>
    const [answered, health, remote] = await retrying(() => (take = listTurn(), Promise.all([api.listProjects(), api.health().catch(() => null), api.getProject(id).catch((e) => { if (e instanceof ApiError && e.status === 404) return null; if (isTroubled(e)) return undefined; throw e })])))
    const readOnly = !!health?.readOnly, projects = take(answered) ?? S.getState().projects
    S.setState({ projects, server: 'online', readOnly, saveError: null })
    if (remote && (await meet(remote, still, { reason: '409' })) === 'stale') await look(id, { reason: '409' })
    if (!readOnly) listen()
    // damaged there, its save is refused, and the page says why: what is here stays as work not saved
    await (remote === null ? syncProjects() : saveNow())
  } catch (err) {
    await goOffline(err instanceof Error ? err.message : String(err))
  }
}

/** Nothing to open: the gallery asks where to begin, but never over the list of what cannot be opened. */
const emptyLab = async () => {
  adopt(newProject('local', 'Lab Sans'))
  S.setState({ proposals: [] })
  const broken = await api.brokenProjects().catch(() => [])
  if (S.getState().project.id === 'local') S.setState({ startsOpen: !broken.length })
}

let booting: Promise<void> | null = null
/** One at a time: of two, the later one's request would win, and the first would say it is over with nothing open. A call while one is under way is that one. */
export const boot = () => (listening = true, bootOnce())
const bootOnce = (): Promise<void> => (booting ??= start().finally(() => (booting = null)))
const start = async (): Promise<void> => {
  if (S.getState().dirty && S.getState().project.id !== 'local') return resume(S.getState().project.id)
  S.setState({ server: 'connecting' })
  try {
    let take!: ReturnType<typeof listTurn>
    const [answered, health] = await retrying(() => (take = listTurn(), Promise.all([api.listProjects(), api.health().catch(() => null)])))
    const readOnly = !!health?.readOnly, list = take(answered) ?? S.getState().projects
    S.setState({ projects: list, server: 'online', readOnly })
    const want = readUrl().project ?? ls.get<string | null>('fontlab:lastProject', null)
    const id = list.find((p) => p.id === want)?.id ?? list[0]?.id
    // false: another was asked for meanwhile, and that one opens, or what is here stays, with its offer. Nothing else is opened in its place
    if (id) await retrying(() => openProject(id))
    else if (readOnly) throw new Error('no projects on a read-only server')
    else await emptyLab()
    S.setState({ booted: true })
    // Cloudflare quick tunnels do not carry SSE, and a read-only demo has no remote edits to follow
    if (!readOnly) listen()
  } catch (err) {
    await goOffline(err instanceof Error ? err.message : String(err))
  }
}

// ---------- saving ----------

let saveTimer: ReturnType<typeof setTimeout> | undefined
/** The page went, and none has started since: what would wait for a moment is done at once, because no timer is set after it. */
let ended = false
let inflight: Promise<void> | null = null
/** What can be sent goes in a moment. `saveNow` is the one that says what can. */
const saveSoon = () => {
  clearTimeout(saveTimer)
  saveTimer = setTimeout(() => (saveTimer = undefined, void saveNow()), 900)
}

/** `again`: the lab had moved in a way that asks nothing of the designer, and it is sent once more. */
export const saveNow = async (again = false): Promise<void> => {
  const s = S.getState()
  if (s.server !== 'online' || s.readOnly || !s.dirty || s.gestureStart || s.conflict || s.project.id === 'local' || gone.has(s.project.id)) return
  if (inflight) return inflight
  const project = { ...s.project, rev: s.serverRev, updatedAt: new Date().toISOString() }
  S.setState({ saving: true, saveError: null })
  let resend = false, went = false
  inflight = (async () => {
    try {
      const { rev, mark = null } = await retrying(() => api.putProject(project, s.lastLabel || 'Edición del diseñador', s.serverMark))
      went = true
      const now = S.getState()
      const same = now.project === s.project
      // the lab's document now, which says which one it is, as one that was read does
      const saved = marked({ ...s.project, rev }, mark)
      // work made on another document was put here while this was on its way: the answer says what the lab has, and nothing of what that work was made on
      const moved = now.serverRev !== s.serverRev || now.serverMark !== s.serverMark
      if (now.project.id === project.id) S.setState(moved ? { saved, ...(now.conflict && { conflict: { ...now.conflict, remote: saved } }) } : { serverRev: rev, serverMark: mark, saved, unsaved: null, dirty: same ? false : now.dirty })
      S.setState({ saving: false })
      // the copy in this browser says which document it is now, and what is still pending which one it is made on
      if (now.project.id === project.id) await backUp()
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) {
        S.setState({ saving: false, readOnly: true })
        S.getState().toast({ text: 'Solo lectura — demo pública: tus cambios se quedan en este navegador.' })
      } else if (err instanceof ApiError && err.status === 409) {
        const body = err.body as { project?: Project } | Project
        let still = here(), remote = isProject(body) ? body : isProject((body as { project?: Project })?.project) ? (body as { project: Project }).project : await api.getProject(project.id).catch(() => null)
        // nothing is sent with a band up, so one that is here was put up while this save was out: it stays, whatever could be read
        S.setState({ saving: false })
        let met = remote && (await meet(remote, still, { reason: '409', refused: true }))
        // what is offered to choose is what the lab has now, not what was read for another place
        for (let i = 0; again && met === 'stale' && i < 2 && S.getState().project.id === project.id; i++) {
          still = here()
          remote = await api.getProject(project.id).catch(() => null)
          met = remote && (await meet(remote, still, { reason: '409', refused: true }))
        }
        if (S.getState().project.id === project.id) {
          if (!again) resend = met === 'send' || met === 'stale'
          else if (met === 'send') S.setState({ conflict: { remote: sanitize(remote!), reason: '409' } })
          // it could not be read, or did not hold still: nothing to offer, and the work stays unsaved
          if (!met || (again && met === 'stale')) S.setState({ saveError: 'Conflicto de revisión' })
        }
      } else if (err instanceof ApiError && err.status === 404) {
        S.setState({ saving: false })
        void syncProjects()
      } else if (err instanceof ApiError) {
        console.warn('[font-lab] save refused:', err.message)
        const kept = await keepPending(project, s.serverMark)
        S.setState({ saving: false, ...(S.getState().project.id === project.id && { saveError: err.status >= 500 ? 'el laboratorio falló' : 'el laboratorio no aceptó el cambio', unsaved: { ...explain(s.project, S.getState().saved, err.status), kept } }) })
      } else {
        S.setState({ saving: false, saveError: 'Sin conexión con el servidor' })
        await goOffline('save failed')
      }
    } finally {
      inflight = null
    }
    if (resend) await saveNow(true)
    // a call that came while this one was out joined it and sent nothing: what it did not carry is asked for again. After a save that did not go in, nothing is
    else if (went && S.getState().dirty) ended ? await saveNow() : saveSoon()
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

export const offerCopy = (text: string) => { const { project, toast } = S.getState(); toast({ text, tone: 'error', action: { label: 'Descargar copia', can: always, run: () => download(project) } }) }
const onlyHere = (p: Project) => `No se puede dejar «${p.meta.family}»: lo último no está guardado ni en el laboratorio ni en este navegador.`
let stashed: Project | null = null
/** The open project into a snapshot of this browser. */
const stash = async (what: Parameters<typeof newSnapshot>[1]): Promise<'kept' | 'lost'> => {
  const { project, serverRev, serverMark } = S.getState(), snap = { ...newSnapshot(project, what), ...(project.id !== 'local' && { basis: { rev: serverRev, mark: serverMark } }) }
  if (!(await keepSnapshot(project.id, snap))) return 'lost'
  if (S.getState().project.id === project.id) S.setState((s) => ({ snapshots: [snap, ...s.snapshots] }))
  stashed = project
  await dropPending(project.id)
  return 'kept'
}

/** Everything of the open project on the server, or in a snapshot when it cannot be. When it is in neither, says so: nobody should leave it then. */
export const settle = async (): Promise<'saved' | 'kept' | 'lost'> => {
  letGo()
  await threeTries(() => S.getState().dirty || !!inflight, () => saveNow())
  const { dirty, project } = S.getState()
  if (!dirty) return 'saved'
  if (project === stashed) return 'kept'
  const at = await stash({ kind: 'unsaved' })
  if (at === 'lost') offerCopy(onlyHere(project))
  else S.getState().toast({ text: `Lo último de «${project.meta.family}» no se pudo guardar en el laboratorio. Está en sus instantáneas, en este navegador.`, keep: true })
  return at
}

/** Another typeface in the place of one that is gone: the next in the list, or the gallery when none is left. */
export const openAnother = async (id: string) => {
  const { projects } = S.getState(), i = projects.findIndex((p) => p.id === id), rest = projects.filter((p) => p.id !== id)
  delist(id)
  S.setState({ conflict: null })
  const next = rest[Math.min(Math.max(i, 0), rest.length - 1)]
  S.setState({ dirty: false })
  // a boot under way may be what brought us here: waiting for another from inside it would be waiting for itself
  await (next ? openProject(next.id).catch(() => (booting ? void booting.then(bootOnce) : bootOnce())) : emptyLab())
}

/** The list again, after typefaces came or went elsewhere. The open one may be among them. */
export const syncProjects = async () => {
  // a lone failure would leave a typeface that is there marked missing until the next event: read through a short one, then give up
  let take!: ReturnType<typeof listTurn>
  const answer = await retrying(() => (take = listTurn(), api.listProjects())).catch(() => null), list = answer && take(answer)
  if (!list) return
  S.setState({ projects: list })
  const { id, meta } = S.getState().project
  if (gone.has(id) || list.some((p) => p.id === id)) return
  // one already being opened was asked for: the first of the list does not take its place
  if (id === 'local') return void (list[0] && !underWay && (await openProject(list[0].id)))
  // the list may be older than a typeface just created: only a 404 says it is gone
  const lost = await api.getProject(id).then(() => false, (e) => e instanceof ApiError && e.status === 404)
  if (!lost || gone.has(id) || S.getState().project.id !== id) return
  letGo()
  if (S.getState().dirty && (await stash({ label: 'Antes de eliminarse' })) === 'lost') {
    S.setState({ unsaved: { why: `«${meta.family}» se eliminó desde otra ventana, y lo último que hiciste solo está aquí.`, letters: [], kept: false, gone: true } })
    return
  }
  // a typeface in the trash keeps nothing more: its open piece first
  await backUpPiece()
  forget(id)
  dropReferences(id)
  await openAnother(id)
  S.getState().toast({ text: `«${meta.family}» se eliminó desde otra ventana. Está en la papelera.`, keep: true })
}

/** The «Usar la del servidor» under way. One at a time: a second click would keep the same work twice. */
let taking: object | null = null
export const resolveConflict = async (choice: 'mine' | 'theirs') => {
  const s = S.getState()
  const c = s.conflict
  if (!c) return
  if (choice === 'mine') {
    // it keeps nothing, so it waits for nothing: one still waiting for the browser is left behind, and takes nothing when it ends
    taking = null
    S.setState({ conflict: null, ...held(c.remote), dirty: true })
    return saveNow()
  }
  if (taking) return
  const turn = (taking = {})
  try {
    await takeTheirs(c.remote.id, () => taking === turn)
  } finally {
    if (taking === turn) taking = null
  }
}
/** The lab's version in the place of what is here, which is kept first as it is when it is written: an edit made while the browser was writing means writing again. */
const takeTheirs = async (id: string, wanted: () => boolean) => {
  let snap: Snapshot | undefined
  for (;;) {
    closeGesture()
    const { project, conflict } = S.getState()
    if (project.id !== id || !conflict) return
    // the same id each time: one entry, whatever it takes
    snap = snap ? { ...snap, project } : wasHere(project)
    const written = await keepSnapshot(id, snap)
    if (!wanted()) return
    if (!written) return offerCopy(onlyHere(project))
    const now = S.getState()
    if (now.project !== project) continue
    // the lab may have saved again meanwhile
    const remote = now.conflict?.remote
    if (!remote) return
    now.replaceProject(remote, `Usar versión del servidor (rev ${remote.rev})`, { serverRev: remote.rev })
    return S.setState({ conflict: null, snapshots: [snap, ...now.snapshots] })
  }
}

// ---------- remote changes ----------

/** What the lab holds of the open typeface: its number, its mark and the work, always the three together. */
const held = (remote: Project) => ({ serverRev: remote.rev ?? 0, serverMark: markOf(remote), saved: remote })
/** `follows`: whether that document was made on the one here, as far as an event tells. Without it, its history is asked. `refused`: the lab has just said no to what is here, so that is not sent again as it is. */
type How = { reason: Conflict['reason']; author?: string; follows?: (now: Project, mark: Basis, rev: number) => boolean; refused?: boolean }
/** `send`: there is nothing to choose, and what is not saved can go. `taken`: what is here is what the lab has. `forward`: the lab had gone on, and its document is here.
 * `replaced`: another one is here, and what there was in a snapshot. `conflict`: the designer chooses. `refused`: it could not be kept, so it stays. `stale`: something changed meanwhile, ask again. */
type Met = 'send' | 'taken' | 'forward' | 'replaced' | 'conflict' | 'refused' | 'stale'

/**
 * The one rule for a document that comes from the lab and is not the answer to a save: after a reconnection, a 409, or an event.
 * A revision number says nothing by itself: another folder, a branch or a backup may have it with other work.
 */
const compare = async (remote: Project, how: How): Promise<Met> => {
  const s = S.getState(), now = sanitize(remote), working = s.dirty || !!s.gestureStart
  if (s.project.id !== now.id) return 'stale'
  // work that does not say what it was made on goes to the lab as it is, once, if the number is its own: the lab asks its history. What was read here is no answer
  const unsaid = working && s.serverMark === undefined
  if (unsaid && now.rev === s.serverRev && !how.refused && !s.conflict) return S.setState({ saved: now }), void backUp(), 'send'
  // `saved` is the lab's document as last known, and only says «the same as here» when it is the one the work was made on
  if ((markOf(now) && markOf(now) === s.serverMark) || (!unsaid && markOf(s.saved) === (s.serverMark ?? null) && work(now) === work(s.saved))) return S.setState({ ...held(now), conflict: null }), void backUp(), working ? 'send' : 'taken'
  if (work(now) === work(s.project) && !s.gestureStart) return S.setState({ ...held(now), dirty: false, conflict: null, unsaved: null, saveError: null }), void backUp(), 'taken'
  if (working) {
    if (!s.conflict || work(s.conflict.remote) !== work(now)) S.setState({ conflict: { remote: now, author: how.author, reason: how.reason } })
    return 'conflict'
  }
  const had = { project: s.project, rev: s.serverRev, mark: s.serverMark }, follows = how.follows?.(now, had.mark, had.rev) || (await wentOn(had, now)), snap = follows ? null : wasHere(s.project)
  if (snap && !(await keepSnapshot(now.id, snap))) return offerCopy(onlyHere(s.project)), 'refused'
  const then = S.getState()
  if (then.project !== s.project || then.dirty || then.gestureStart || then.serverRev !== s.serverRev || then.serverMark !== s.serverMark) return 'stale'
  then.replaceProject(now, `Cambio remoto (${how.author || 'agente'})`, { serverRev: now.rev })
  if (snap) return S.setState({ snapshots: [snap, ...then.snapshots] }), sayReplaced(s.project), 'replaced'
  if (!expect.quiet) then.toast({ about: `saves:${now.id}`, text: `${how.author || 'Un agente'} actualizó el proyecto (rev ${now.rev}).`, tone: 'agent', action: wayBack(S, (s) => s.project.id) })
  return 'forward'
}
/** Which document of the lab is here. */
const place = () => { const { project, serverRev, serverMark } = S.getState(); return `${project.id} ${serverRev} ${serverMark}` }
export const here = asking(place)
let meeting: Promise<unknown> = Promise.resolve()
/** One at a time: two events in a row are two questions about the same place. `still`: whether the place `remote` was asked for is here. If it is another when its turn comes, what was read says nothing any more. */
const meet = (remote: Project, still: () => boolean, how: How): Promise<Met> => {
  const met = meeting.then(() => (still() ? compare(remote, how) : 'stale'))
  meeting = met.catch(() => {})
  return met
}
/** Reads what the lab has now, and meets it. Null: it could not be read. `gone`: it is not the one to ask about any more. `stale`: it did not stop changing long enough to be met. */
export const look = async (id: string, how: How): Promise<Met | 'gone' | null> => {
  const away = () => S.getState().project.id !== id
  for (let i = 0; i < 3; i++) {
    const still = here(), remote = await api.getProject(id).catch(() => null)
    if (!remote) return away() ? 'gone' : null
    // what the server holds may be our own save, not answered yet
    if (inflight) await inflight
    if (away() || expect.accepting) return 'gone'
    const met = await meet(remote, still, how)
    if (met !== 'stale') return met
  }
  return 'stale'
}

/** `rev`: Infinity when nobody told of a save. `marks`: of the document that was saved, and of the one it was made on; a lab that is older sends none. */
const applyRemote = async (id: string, rev: number, author: string, marks?: { mark: string; from: string | null }) => {
  const s = S.getState()
  // our own save echoes back before the PUT resolves: skip designer events while saving (other tabs still apply)
  if (id !== s.project.id || (marks ? marks.mark === s.serverMark : rev <= s.serverRev) || (author === 'designer' && s.saving) || expect.accepting) return
  const follows: How['follows'] = marks ? (now, mark) => !!mark && marks.from === mark && markOf(now) === marks.mark : (now, _, had) => rev !== Infinity && now.rev > had
  if ((await look(id, { author, reason: 'remote', follows })) === 'send') await saveNow()
}

/** What changed while no events arrived. */
export const catchUp = async () => {
  const { id } = S.getState().project
  if (id === 'local' && !S.getState().projects.length) return syncProjects()
  void loadProposals(id)
  void askWork(id)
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
        listed((all) => all.map((p) => (p.id === data.id ? { ...p, rev: Number(data.rev), fixed: data.fixed === true } : p)))
        return void applyRemote(String(data.id ?? data.projectId), Number(data.rev), String(data.author ?? ''), typeof data.mark === 'string' ? { mark: data.mark, from: typeof data.from === 'string' ? data.from : null } : undefined)
      }
      if (type === 'work:changed') return void (pid === s.project.id && askWork(pid))
      if (type.startsWith('project:')) return void (type === 'project:deleted' ? forgetWork(pid) : pid === s.project.id && askWork(pid), forgetFont(pid), syncProjects())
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
/** The copy under `local/`, after the snapshot of what it had before, when that is owed. */
const keepCopy = async (copy: Project, mark: Basis) => {
  const due = owed.get(copy.id)
  if (due) {
    if (!(await keepSnapshot(copy.id, due))) return
    owed.delete(copy.id)
  }
  return keepLocal(copy, mark)
}
/** This browser's copy of the open project; as a pending one too while the server does not have it. */
export const backUp = async () => {
  const { project, serverRev, serverMark, dirty } = S.getState()
  if (gone.has(project.id)) return
  const copy = { ...project, rev: serverRev }, [, kept] = await Promise.all([keepCopy(copy, serverMark), dirty && project.id !== 'local' ? keepPending(copy, serverMark) : true])
  if (kept) backed = project
  // saved while the copy was being written
  if (!S.getState().dirty) await dropPending(project.id)
}

export const startPersistence = () => {
  listening = true
  ended = false
  let backup: ReturnType<typeof setTimeout> | undefined
  signIn()
  const hidden = () => { if (document.visibilityState === 'hidden') void (letGo(), backUp(), saveNow(), guardPiece()) }
  const leaving = (e: BeforeUnloadEvent) => { if (guardPiece()) e.preventDefault(); const s = S.getState(); if (s.dirty && !s.readOnly && backed !== s.project) { void backUp(); void saveNow(); e.preventDefault() } }
  document.addEventListener('visibilitychange', hidden)
  window.addEventListener('beforeunload', leaving)
  window.addEventListener('hashchange', followUrl)
  // the end of a gesture can go unheard: the window left behind mid-drag, a slider that went away under the pointer
  const ends = ['blur', 'pagehide', 'pointerup', 'pointercancel'] as const
  ends.forEach((e) => window.addEventListener(e, closeGesture))
  const stop = S.subscribe((s, prev) => {
    if (s.project !== prev.project) {
      clearTimeout(backup)
      backup = setTimeout(() => (backup = undefined, void backUp()), 400)
    }
    if (s.dirty && !s.gestureStart && s.server === 'online' && !s.readOnly && !s.conflict && (s.project !== prev.project || s.dirty !== prev.dirty || s.gestureStart !== prev.gestureStart)) {
      saveSoon()
    }
    if (s.theme !== prev.theme) ls.set('fontlab:theme', s.theme)
    if (s.agentOpen !== prev.agentOpen) ls.set('fontlab:agentOpen', s.agentOpen)
    if (s.tester !== prev.tester || s.mode !== prev.mode || s.location !== prev.location || s.glyph !== prev.glyph || s.project.id !== prev.project.id) writeUrl()
  })
  return () => {
    // still heard: what was in hand is an edit now, and is saved with the rest
    attempt(letGo)
    stop()
    stopListening()
    ended = true
    document.removeEventListener('visibilitychange', hidden)
    window.removeEventListener('beforeunload', leaving)
    window.removeEventListener('hashchange', followUrl)
    ends.forEach((e) => window.removeEventListener(e, closeGesture))
    // what was waiting for its moment is done now, not dropped: a page also goes when it breaks as it draws an edit, and that edit is work
    if (backup !== undefined) (clearTimeout(backup), void backUp())
    if (saveTimer !== undefined) (clearTimeout(saveTimer), saveTimer = undefined, void saveNow())
    if (urlTimer !== undefined) (clearTimeout(urlTimer), attempt(putUrl))
  }
}

// ---------- shareable URL ----------

/** Hash keys that are not design axes. */
const URL_KEYS = new Set(['p', 'm', 'g', 's', 't', 'px', 'lh', 'tr', 'r', 'lang'])

type UrlState = { project?: string; mode?: Mode; glyph?: string; location?: Record<string, number>; tester?: Partial<TesterState> }

export const readUrl = (hash = location.hash): UrlState => {
  const q = new URLSearchParams(hash.replace(/^#\/?/, ''))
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
  if (ended) return putUrl()
  urlTimer = setTimeout(putUrl, 250)
}
const putUrl = () => {
  urlTimer = undefined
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
}

export const applyUrlToStore = (u = readUrl()) => {
  const s = S.getState()
  S.setState({
    ...(u.mode ? { mode: u.mode } : {}),
    ...(u.glyph ? { glyph: u.glyph } : {}),
    ...(u.location ? { location: u.location } : {}),
    tester: { ...s.tester, ...u.tester },
  })
}

export const shareUrl = () => location.href

let wanted: string | undefined, following: Promise<void> | undefined
/** The address was edited, or a link followed, with the lab open: what it names is what is shown and edited. One at a time, and the last one asked for wins. */
export const followUrl = () => {
  wanted = location.hash
  return (following ??= follow().finally(() => { following = undefined }))
}
const follow = async () => {
  while (wanted !== undefined) {
    const u = readUrl(wanted)
    wanted = undefined
    const there = !u.project || u.project === S.getState().project.id || (await switchProject(u.project))
    if (wanted !== undefined) continue
    if (there) applyUrlToStore(u)
    writeUrl()
  }
}
