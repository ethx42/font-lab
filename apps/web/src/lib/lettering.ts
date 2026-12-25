import { useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { create } from 'zustand'
import type { Project } from '@lab/engine'
import { compose, FINISHES, fontSource, isMaterial, newComposition, parseComposition, renderSvg, speciesOf, type Composition, type LetterSource, type PlacedLetter, type Scene } from '@lab/lettering'
import { api, ApiError, isAbort, letteringPath, logApi, outcomeOf, type LetteringProposal, type LetteringSummary } from './api'
import { isGone, openProject, settle } from './persistence'
import { goToType, useStore } from './store'

type Entry = { comp: Composition; label: string }

type LState = {
  projectId: string | null
  list: LetteringSummary[]
  comp: Composition | null
  serverRev: number
  past: Entry[]
  future: Entry[]
  gestureStart: Composition | null
  lastLabel: string
  dirty: boolean
  saving: boolean
  error: string | null
  /** server copy after a 409 */
  conflict: Composition | null
  selected: number | null
  proposals: LetteringProposal[]
  previewProposal: string | null
  /** font project a new piece is being started with (the bridge from Tipografía) */
  composeWith: string | null
  loading: boolean
  /** the stage's latest render, for the letters column */
  stage: StageDrawing | null
  edit: (label: string, recipe: (c: Composition) => Composition, opts?: { transient?: boolean }) => void
  endGesture: (label?: string) => void
  undo: () => void
  redo: () => void
}

/** Separate from the font store: its own undo stack (one step per gesture) and its own autosave. */
export const useLettering = create<LState>()((set, get) => ({
  projectId: null,
  list: [],
  comp: null,
  serverRev: 0,
  past: [],
  future: [],
  gestureStart: null,
  lastLabel: '',
  dirty: false,
  saving: false,
  error: null,
  conflict: null,
  selected: null,
  proposals: [],
  previewProposal: null,
  composeWith: null,
  loading: false,
  stage: null,

  edit: (label, recipe, opts) => {
    const s = get()
    if (!s.comp) return
    if (opts?.transient) {
      const start = s.gestureStart ?? s.comp
      return set({ gestureStart: start, comp: recipe(start), lastLabel: label })
    }
    if (s.gestureStart) get().endGesture()
    const cur = get().comp!
    const next = recipe(cur)
    if (next === cur) return
    set({ comp: next, past: [...get().past, { comp: cur, label }].slice(-200), future: [], dirty: true, lastLabel: label })
  },
  endGesture: (label) => {
    const s = get()
    if (!s.gestureStart) return
    const changed = s.gestureStart !== s.comp
    set({ gestureStart: null, ...(changed ? { past: [...s.past, { comp: s.gestureStart, label: label ?? s.lastLabel }].slice(-200), future: [], dirty: true } : {}) })
  },
  // behind the «Componer con…» form the piece is out of sight: its keys must not change it
  undo: () => {
    if (get().composeWith) return
    get().endGesture()
    const { past, comp, future } = get()
    const e = past.at(-1)
    if (!e || !comp) return
    set({ comp: e.comp, past: past.slice(0, -1), future: [{ comp, label: e.label }, ...future], dirty: true, lastLabel: `Deshacer: ${e.label}` })
  },
  redo: () => {
    if (get().composeWith) return
    get().endGesture()
    const { past, comp, future } = get()
    const e = future[0]
    if (!e || !comp) return
    set({ comp: e.comp, future: future.slice(1), past: [...past, { comp, label: e.label }], dirty: true, lastLabel: `Rehacer: ${e.label}` })
  },
}))

const L = useLettering
useStore.subscribe((s, was) => { if (s.mode !== was.mode) L.getState().endGesture() })
const toast = (text: string, tone?: 'error' | 'agent') => useStore.getState().toast({ text, tone })
const online = () => useStore.getState().server === 'online'
const errText = (e: unknown) => (e instanceof Error ? e.message : String(e))
// a failure in plain words for the banner; only a timeout, no connection or a 5xx is worth retrying
const why = (e: unknown) => {
  const o = outcomeOf(e)
  return o === 'timeout' ? 'el servidor tardó demasiado' : o === 'network' ? 'no hay conexión con el servidor' : typeof o === 'number' && o >= 500 ? `el servidor falló (${o})` : `el servidor lo rechazó (${o}): ${errText(e)}`
}
const transient = (e: unknown) => {
  const o = outcomeOf(e)
  return o === 'timeout' || o === 'network' || (typeof o === 'number' && o >= 500)
}

// a newer load or open supersedes the one in flight: its abort is silent
let loadCtrl: AbortController | null = null
let openCtrl: AbortController | null = null
const supersede = (prev: AbortController | null) => (prev?.abort(), new AbortController())

export const loadLettering = async (projectId: string) => {
  if (!online()) return L.setState({ projectId, list: [], proposals: [] })
  const ctrl = (loadCtrl = supersede(loadCtrl))
  const switched = L.getState().projectId !== projectId
  if (switched) openCtrl?.abort()
  L.setState({ projectId, loading: true, ...(switched ? { comp: null, gestureStart: null, past: [], future: [], selected: null, previewProposal: null, composeWith: L.getState().composeWith === projectId ? projectId : null, error: null } : {}) })
  try {
    const [list, proposals] = await Promise.all([api.lettering.list(projectId, ctrl.signal), api.lettering.proposals(projectId, ctrl.signal).catch((e) => (isAbort(e) ? Promise.reject(e) : []))])
    // an error left by a failed save stays until the save goes through
    L.setState({ list, proposals, loading: false, ...(L.getState().dirty ? {} : { error: null }) })
    if (!L.getState().comp && list[0]) await openComposition(list[0].name)
  } catch (e) {
    if (!isAbort(e)) L.setState({ loading: false, error: `No se pudo cargar el lettering: ${why(e)}.` })
  }
}

/** Names the lettering routes keep for themselves. */
export const RESERVED = ['render', 'proposals']

/** A piece name taken from a family's, not in use yet. */
export const freeName = (family: string, taken: string[]) => {
  const base = family.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 56).replace(/^-+|-+$/g, '') || 'pieza'
  const used = new Set([...taken, ...RESERVED])
  // one more candidate than names in use: one of them is always free
  return [base, ...Array.from({ length: used.size + 1 }, (_, i) => `${base}-${i + 2}`)].find((x) => !used.has(x))!
}

/** Before another piece or project takes the place of this one: false, and says why, while its edits are not safe on the server. */
export const leavePiece = async () => {
  if (useStore.getState().readOnly) return true
  L.getState().endGesture()
  for (let round = 0; round < 3 && L.getState().comp && (L.getState().dirty || L.getState().saving); round++) {
    if (L.getState().saving) await new Promise<void>((done) => {
      const off = L.subscribe((s) => s.saving || (off(), done()))
    })
    else if (L.getState().conflict) break
    else await saveLettering()
  }
  const { comp, dirty, saving, conflict } = L.getState()
  if (!comp || !(dirty || saving || conflict)) return true
  useStore.getState().toast({ text: `«${comp.name}» tiene cambios sin guardar: sigue abierta para no perderlos.`, tone: 'error' })
  return false
}

export const switchProject = async (id: string) => {
  try {
    if (useStore.getState().project.id === id) return true
    if (!(await leavePiece())) return false
    // an edit of the last second is not saved yet
    if (!isGone(useStore.getState().project.id) && (await settle()) === 'lost') return false
    return await openProject(id)
  } catch (e) {
    useStore.getState().toast({ text: `No se pudo abrir el proyecto: ${why(e)}.`, tone: 'error' })
    return false
  }
}

/** The bridges between the two spaces. */
export const composeWithFont = () => (L.setState({ composeWith: useStore.getState().project.id, previewProposal: null }), useStore.getState().setMode('lettering'))
export const openTypeface = async (id: string) => {
  if (await switchProject(id)) goToType()
}

export const openComposition = async (name: string) => {
  const { projectId } = L.getState()
  if (!projectId) return
  const ctrl = (openCtrl = supersede(openCtrl))
  try {
    const comp = await api.lettering.get(projectId, name, ctrl.signal)
    L.setState({ comp, serverRev: comp.rev ?? 0, past: [], future: [], dirty: false, gestureStart: null, selected: null, conflict: null, error: null, previewProposal: null })
  } catch (e) {
    if (!isAbort(e)) L.setState({ error: `No se pudo abrir «${name}»: ${why(e)}.` })
  }
}

/** The open piece as someone else saved it. Only while the designer is not on it, checked again when the answer arrives: an edit made meanwhile stays, and its save reports the conflict. */
const adoptSaved = async (name: string, rev: number) => {
  const { projectId, comp } = L.getState()
  const idle = () => ((s) => s.projectId === projectId && s.comp === comp && rev > s.serverRev && !s.dirty && !s.saving && !s.gestureStart)(L.getState())
  if (!projectId || comp?.name !== name || !idle()) return
  const saved = await api.lettering.get(projectId, name).catch(() => null)
  if (saved && idle()) L.setState({ comp: saved, serverRev: saved.rev ?? rev, past: [], future: [], selected: null, conflict: null, error: null, previewProposal: null })
}

/** The last request wins: a slow old answer never replaces a newer one, nor lands on another project. */
const latest = <T>(ask: (projectId: string) => Promise<T>, put: (v: T) => void) => {
  let last = 0
  return async (projectId: string) => {
    const mine = ++last, v = await ask(projectId).catch(() => null)
    if (v === null || mine !== last || L.getState().projectId !== projectId) return null
    put(v)
    return v
  }
}
const refreshList = latest((id) => api.lettering.list(id), (list) => L.setState({ list }))
const refreshProposals = latest((id) => api.lettering.proposals(id), (proposals) => L.setState({ proposals }))

export const createComposition = (name: string, text: string, source?: Composition['source']) => {
  const comp = newComposition(name, text, { ...(source && { source }), seed: Math.floor(Math.random() * 1e6), canvas: { width: 1600, height: 1000, padding: 0.08 } })
  L.setState({ comp, serverRev: 0, past: [], future: [], dirty: true, selected: null, conflict: null, previewProposal: null, composeWith: null })
  void saveLettering()
}

/** A save without an answer (timeout, no connection, 5xx) is sent again after `ms`, up to `max` more times; then it gives up, edits kept. */
export const SAVE_RETRY = { ms: 5000, max: 3 }
let retry: ReturnType<typeof setTimeout> | undefined
// never mid-gesture: the autosave sends it when the gesture ends
const resave = (attempt = 1) => {
  const s = L.getState()
  if (s.dirty && !s.gestureStart && !s.conflict) void saveLettering(attempt)
}
const sameContent = (a: Composition, b: Composition) => {
  const strip = (c: Composition) => JSON.stringify({ ...parseComposition(c), rev: 0, updatedAt: undefined })
  try {
    return strip(a) === strip(b)
  } catch {
    return false
  }
}

export const saveLettering = async (attempt = 1) => {
  clearTimeout(retry)
  const s = L.getState()
  if (!s.comp || !s.projectId || s.saving || !online() || useStore.getState().readOnly || isGone(s.projectId)) return
  const sent = s.comp
  L.setState({ saving: true })
  const done = (rev: number) => {
    const now = L.getState()
    // edits made while saving stay dirty, and go out next
    L.setState({ saving: false, serverRev: rev, dirty: now.comp !== sent, error: null, ...(now.comp === sent ? { comp: { ...sent, rev } } : {}) })
    if (now.comp !== sent) resave()
    return now
  }
  const t0 = performance.now()
  try {
    const saved = await api.lettering.put(s.projectId, { ...sent, rev: s.serverRev }, s.lastLabel || 'Editar lettering', attempt)
    const now = done(saved.rev ?? s.serverRev + 1)
    if (!now.list.some((x) => x.name === sent.name)) void api.lettering.list(s.projectId).then((list) => L.setState({ list })).catch(() => {})
  } catch (e) {
    const line = { method: 'PUT', path: letteringPath(s.projectId, sent.name), status: outcomeOf(e), ms: performance.now() - t0, attempt }
    if (e instanceof ApiError && e.status === 409) {
      const remote = await api.lettering.get(s.projectId, sent.name).catch(() => null)
      // a save that timed out here can still have landed: the server already holds exactly these changes
      if (remote && sameContent(remote, sent)) return void (logApi('warn', 'save adopted: an earlier attempt had landed', line), done(remote.rev ?? s.serverRev + 1))
      logApi('error', 'save conflict', line)
      return L.setState({ saving: false, conflict: remote })
    }
    const again = transient(e) && attempt <= SAVE_RETRY.max
    if (again) {
      logApi('warn', 'save retry scheduled', line)
      retry = setTimeout(() => resave(attempt + 1), SAVE_RETRY.ms)
    } else if (attempt > 1 || transient(e)) logApi('error', 'save gave up', line)
    L.setState({
      saving: false,
      error: again ? `No se pudo guardar: ${why(e)}. Reintentando…` : `No se pudo guardar${attempt > 1 ? ` tras ${attempt} intentos` : ''}: ${why(e)}. Los cambios siguen sin guardar; pulsa Guardar para reintentar.`,
    })
  }
}

export const resolveLetteringConflict = (keep: 'mine' | 'theirs') => {
  const { conflict, comp } = L.getState()
  if (!conflict || !comp) return
  if (keep === 'theirs') return L.setState({ comp: conflict, serverRev: conflict.rev ?? 0, conflict: null, dirty: false, past: [], future: [] })
  L.setState({ serverRev: conflict.rev ?? 0, conflict: null, dirty: true })
  void saveLettering()
}

/** Debounced autosave after the last committed edit (never mid-gesture). */
export const startLetteringAutosave = () => {
  let t: ReturnType<typeof setTimeout> | undefined
  const close = () => L.getState().endGesture(), ends = ['blur', 'pagehide', 'pointercancel'] as const
  ends.forEach((e) => window.addEventListener(e, close))
  const stop = L.subscribe((s, prev) => {
    const gestureEnded = !!prev.gestureStart && !s.gestureStart
    if ((s.comp === prev.comp && !gestureEnded) || !s.dirty || s.gestureStart || s.conflict) return
    clearTimeout(t)
    t = setTimeout(() => void saveLettering(), 900)
  })
  return () => (stop(), ends.forEach((e) => window.removeEventListener(e, close)))
}

export const acceptLetteringProposal = async (pid: string) => {
  try {
    const r = await api.lettering.accept(pid)
    toast('Propuesta de lettering aceptada.')
    const { projectId } = L.getState()
    if (projectId) await loadLettering(projectId)
    if (r.composition) await openComposition(r.composition.name)
  } catch (e) {
    toast(errText(e), 'error')
  }
}

export const rejectLetteringProposal = async (pid: string) => {
  await api.lettering.reject(pid).catch((e) => toast(errText(e), 'error'))
  const { projectId, previewProposal } = L.getState()
  if (previewProposal === pid) L.setState({ previewProposal: null })
  if (projectId) L.setState({ proposals: await api.lettering.proposals(projectId).catch(() => []) })
}

/** SSE from the server: agent proposals and saves by others. */
export const onLetteringEvent = (type: string, data: Record<string, unknown>) => {
  const s = L.getState()
  if (!s.projectId || String(data.projectId ?? '') !== s.projectId) return
  // the designer's own proposals (the Criadero) already announce themselves
  if (type === 'lettering:proposal' && data.author !== 'designer') toast(`${String(data.author ?? 'Un agente')} propone lettering: ${String(data.title ?? '')}`, 'agent')
  if (type.startsWith('lettering:proposal')) return void refreshProposals(s.projectId)
  if (type === 'lettering:updated') {
    void refreshList(s.projectId)
    void adoptSaved(String(data.name), Number(data.rev))
  }
}

/** The same, for whatever happened while no events arrived. */
export const catchUpLettering = async () => {
  const { projectId } = L.getState()
  if (!projectId) return
  void refreshProposals(projectId)
  const saved = (await refreshList(projectId))?.find((x) => x.name === L.getState().comp?.name)
  if (saved) await adoptSaved(saved.name, saved.rev)
}

// ---- local render (fast path) -----------------------------------------------------------------

const fonts = new Map<string, LetterSource>()
/** Typefaces read for pieces: the copy, the read on its way, or null for one that failed. */
const remote = new Map<string, Project | Promise<Project | null> | null>()

/** Letter source for a composition; a font source uses the live (unsaved) project when it is the open one. */
export const sourceFor = (comp: Composition): LetterSource | null => {
  const species = speciesOf(comp), got = species.needs(comp).map((f) => fontFor(f.project, f.location))
  return got.some((f) => !f) ? null : species.source(comp, got as LetterSource[])
}

/** Read again the next time a piece needs it: a deleted typeface may come back, and another may have its id by then. */
export const forgetFont = (id: string) => void remote.delete(id)
/** A failed read is kept, so that a change of the piece asks for nothing; this drops it and leaves a good copy. */
export const forgetFailure = (id: string) => { if (remote.get(id) === null) forgetFont(id) }
/** For each read of the list (`projects` as the lab gives it): drops every failure, and the copies of those that left it or that it dates otherwise. */
export const forgetFontsBut = (projects: { id: string; updatedAt?: string }[]) => {
  for (const [id, got] of remote) {
    const listed = projects.find((p) => p.id === id)
    if (!listed || got === null || (!(got instanceof Promise) && listed.updatedAt && listed.updatedAt !== got.updatedAt)) forgetFont(id)
  }
}

const fetchProject = (id: string) => {
  // forgotten while it was on its way: neither the copy nor the failure is kept
  const mine = () => remote.get(id) === got
  const got: Promise<Project | null> = api.getProject(id).then((x) => { if (mine()) remote.set(id, x); return x }, () => { if (mine()) remote.set(id, null); return null })
  remote.set(id, got)
  return got
}
/** Not in the lab, as far as the list tells: in the trash, or erased. */
const unlisted = (id: string) => {
  const { projects } = useStore.getState()
  return !!projects.length && !projects.some((x) => x.id === id)
}
/** A typeface a piece takes letters from that is not in the lab: its source, or only that of its caption. */
export type Lack = { id: string; caption: boolean }
/** The typeface the piece lacks, if any: never the open one, and none while the list is unread. Nothing is drawn or asked for then. */
export const lacking = (comp: Composition): Lack | null => {
  const need = speciesOf(comp).needs(comp).find(({ project }) => project !== useStore.getState().project.id && unlisted(project))
  return need ? { id: need.project, caption: comp.source.kind !== 'font' } : null
}
/** `lacking` for a component: it is drawn again when the list or the open typeface changes. */
export const useLacking = (comp: Composition) => {
  useStore((s) => s.projects)
  useStore((s) => s.project.id)
  return lacking(comp)
}
/** What the stage, and every control it disables, says of a typeface the lab does not have. */
export const lackSays = ({ id, caption }: Lack) =>
  caption
    ? `El pie de esta pieza usa “${id}”, que no está en el laboratorio. Si la eliminaste, recupérala desde la Papelera.`
    : `Esta pieza toma sus letras de “${id}”, que no está en el laboratorio. Si la eliminaste, recupérala desde la Papelera.`
/** The one way to a typeface that is not open. One that is not in the list is never asked for. */
const remoteOf = (id: string) => {
  if (unlisted(id)) return null
  const got = remote.get(id)
  return got === undefined ? fetchProject(id) : got
}
/** A project for a caption or a font source: the open one as it is now, else the server's (null if it cannot be had). */
export const projectFor = async (id: string): Promise<Project | null> => {
  const { project: live } = useStore.getState()
  return live.id === id ? live : remoteOf(id)
}

/** The project behind a font source and the key of its letters (null while it loads, and when it cannot be had). */
const fontProject = (id: string, location: Record<string, number> | undefined): { p: Project; key: string } | null => {
  const { project: live } = useStore.getState()
  let p: Project | undefined
  if (live.id === id) p = live
  else {
    const got = remoteOf(id)
    if (!got || got instanceof Promise) return null
    p = got
  }
  return { p, key: `${p.id}@${p.rev}@${p.updatedAt}@${JSON.stringify(location ?? null)}@${live.id === id ? fingerprint(p) : ''}` }
}

const fontFor = (id: string, location: Record<string, number> | undefined): LetterSource | null => {
  const got = fontProject(id, location)
  if (!got) return null
  const { p, key } = got
  if (!fonts.has(key)) {
    if (fonts.size > 6) fonts.delete(fonts.keys().next().value!)
    fonts.set(key, fontSource(p, location))
  }
  return fonts.get(key)!
}

/** Unsaved edits change the masters object identity: key the font cache on it. */
const ids = new WeakMap<object, number>()
let nextId = 1
const fingerprint = (p: Project) => {
  if (!ids.has(p.masters)) ids.set(p.masters, nextId++)
  return ids.get(p.masters)
}

export type LocalRender = { scene: Scene; svg: string; ms: number } | { error: string }

export const renderLocal = (comp: Composition, source: LetterSource, fast: boolean): LocalRender => {
  const t0 = performance.now()
  try {
    const scene = compose(comp, source, { fast })
    const svg = renderSvg(scene, { finish: comp.finish, fast, title: comp.text })
    return { scene, svg, ms: Math.round(performance.now() - t0) }
  } catch (e) {
    return { error: errText(e) }
  }
}

// ---- stage render (off the main thread) -----------------------------------------------------

/** A font a piece needs, as plain data for a worker, which keeps its source under `key`. */
export type FontData = { key: string; project: Project; location?: Record<string, number> }
/** What the stage draws and hit-tests: the fast SVG, the letters' quads and the scale. */
/** `pixels`: Plata and Cromo, already shaded at the canvas's size (there is no better picture to wait for). */
export type StageDrawing = { svg: string; pixels?: Blob; letters: PlacedLetter[]; unit: number; ms: number; chars: string[] }
export type StageRender = StageDrawing | { error: string }
export type StageJob = { comp: Composition; fonts: FontData[] }
/** One letter of a piece, for the strip of forms. */
export type FormJob = StageJob & { letter: number }

/** The fonts of a piece as plain data (null while one loads, and when one cannot be had). */
export const fontsFor = (comp: Composition): FontData[] | null => {
  const got = speciesOf(comp).needs(comp).map(({ project, location }) => ((f) => f && { key: f.key, project: f.p, location })(fontProject(project, location)))
  return got.some((f) => !f) ? null : (got as FontData[])
}

/** Calls `tell` as each read the piece is waiting for arrives or fails; returns how to stop listening.
 * A read holds its listeners until it settles, which the API's timeout sees to. */
const whenRead = (comp: Composition, tell: () => void) => {
  let listening = true
  for (const id of new Set(speciesOf(comp).needs(comp).map((f) => f.project))) {
    const got = remote.get(id)
    if (got instanceof Promise) void got.then(() => { if (listening) tell() })
  }
  return () => void (listening = false)
}

/** `fontsFor` for a component: it is drawn again as each typeface it waits for is read, whoever asked for it first, and when the list changes. */
export const useFonts = (comp: Composition, live: unknown): FontData[] | null => {
  const [tick, bump] = useReducer((x: number) => x + 1, 0), projects = useStore((s) => s.projects)
  const read = [comp, live, tick, projects]
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const fonts = useMemo(() => fontsFor(comp), read)
  useEffect(() => {
    if (fonts) return
    // one may have arrived between drawing and here, with nobody yet listening
    if (fontsFor(comp)) return bump()
    return whenRead(comp, bump)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, read)
  return fonts
}

/** The key of a render: the piece and the keys of its typefaces, so that one that comes back or is replaced is drawn again. */
export const renderKey = (comp: Composition, fonts: FontData[] | null) => `${fonts?.map((f) => f.key).join() ?? ''}#${JSON.stringify({ ...comp, rev: 0, updatedAt: '' })}`

// renders kept across visits to the tab, keyed by content
const stageCache = new Map<string, StageRender>()
let stageWorker: Worker | null = null
let stageBusy = false
let stageNext: (StageJob & { key: string; done: () => void }) | null = null

const runStage = () => {
  if (stageBusy || !stageNext) return
  const job = stageNext
  stageNext = null
  stageBusy = true
  const settle = (r: StageRender) => {
    if (stageCache.size > 12) stageCache.delete(stageCache.keys().next().value!)
    stageCache.set(job.key, r)
    stageBusy = false
    job.done()
    runStage()
  }
  stageWorker ??= new Worker(new URL('./lettering.worker.ts', import.meta.url), { type: 'module' })
  stageWorker.onmessage = ({ data }: MessageEvent<StageRender>) => settle(data)
  stageWorker.onerror = (e) => (e.preventDefault(), (stageWorker = null), settle({ error: e.message || 'worker' }))
  stageWorker.postMessage({ comp: job.comp, fonts: job.fonts } satisfies StageJob)
}

/** The stage's fast render, drawn in a worker: the cached one for this exact piece, else the last one shown until it arrives
 * (null at first, and while a typeface of the piece is not in the lab). While a render runs, only the latest piece waits; the ones in between are skipped. With it, the fonts. */
export const useStageRender = (comp: Composition, live: unknown): [StageRender | null, FontData[] | null] => {
  const [, drawn] = useReducer((x: number) => x + 1, 0), fonts = useFonts(comp, live)
  const key = fonts && renderKey(comp, fonts)
  const hit = key ? stageCache.get(key) : undefined
  const last = useRef<StageRender | null>(null)
  // the last drawing stands in for one on its way, never for one of a typeface that is gone
  if (hit) last.current = hit
  else if (lacking(comp)) last.current = null
  useEffect(() => {
    if (!fonts || !key || stageCache.has(key)) return
    stageNext = { comp, fonts, key, done: drawn }
    runStage()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  return [hit ?? last.current, fonts]
}

// ---- full render -------------------------------------------------------------------------------

export type HeavyState = 'idle' | 'busy' | 'done' | 'local' | 'error'
/** The last full render, so coming back to the tab shows it at once instead of asking the server again. */
let lastHeavy: { key: string; blob: Blob } | null = null

/** The stage's full render of the piece keyed `key`, `pxWidth` wide: the last image, how it is going and whether that image is this piece's.
 * Heavy Cromo líquido: server resvg on a debounce (matches the export); offline → full SVG rendered by the browser. */
export const useFullRender = (comp: Composition, key: string, pxWidth: number) => {
  const projectId = useStore((s) => s.project.id), server = useStore((s) => s.server), events = useStore((s) => s.events)
  const gone = !!useLacking(comp)
  const [again, askAgain] = useReducer((x: number) => x + 1, 0)
  const twoPass = FINISHES[comp.finish.kind].heavy && !isMaterial(comp.finish)
  const [heavy, setHeavy] = useState(() => lastHeavy)
  const [heavyState, setHeavyState] = useState<HeavyState>('idle')
  // re-render the heavy image only when the needed width changes by a 200 px step
  const widthStep = Math.ceil(pxWidth / 200)
  // the lab is back: what failed while it was away is asked again
  useEffect(() => {
    if (events && heavyState === 'error') askAgain()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [events])
  useEffect(() => {
    if (!twoPass) return setHeavyState('idle')
    if (gone) return
    if (heavy?.key === key) return setHeavyState(server === 'online' ? 'done' : 'local')
    setHeavyState('busy')
    const ctrl = new AbortController()
    const t = setTimeout(async () => {
      try {
        if (server !== 'online') {
          const src = sourceFor(comp)
          const r = src && renderLocal(comp, src, false)
          if (!r || 'error' in r) throw new Error('local')
          setHeavy((lastHeavy = { key, blob: new Blob([r.svg], { type: 'image/svg+xml' }) }))
          return setHeavyState('local')
        }
        const { blob } = await api.lettering.render(projectId, { composition: comp, format: 'png', width: pxWidth }, ctrl.signal)
        setHeavy((lastHeavy = { key, blob }))
        setHeavyState('done')
      } catch {
        if (!ctrl.signal.aborted) setHeavyState('error')
      }
    }, 450)
    return () => (clearTimeout(t), ctrl.abort())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, server, projectId, widthStep, gone, again])
  // a typeface the lab does not have is not asked of it, and is no error of the render: the stage says it
  return { heavy, heavyState: gone ? ('idle' as const) : heavyState, showHeavy: !gone && !!heavy && heavy.key === key && twoPass }
}

/** What a render left out: every character that is not a space and got no letter, once each. */
export const missingChars = ({ chars, letters }: Pick<StageDrawing, 'chars' | 'letters'>) => {
  const drawn = new Set(letters.map((l) => l.index))
  return [...new Set(chars.filter((ch, i) => !drawn.has(i) && !/\s/u.test(ch)))]
}

/** Where each undrawn character would go: a small box over the joint of its neighbours, inside the canvas. Canvas px. */
export const missingMarks = ({ chars, letters }: Pick<StageDrawing, 'chars' | 'letters'>, width: number) => {
  if (!letters.length) return []
  const at = new Map(letters.map((l) => [l.index, l.box])), order = [...at.keys()].sort((a, b) => a - b)
  const size = 0.24 * Math.max(...letters.map((l) => l.box.y1 - l.box.y0)), step = size * 1.15
  const runs = new Map<string, { prev?: number; next?: number; own: number[] }>()
  chars.forEach((ch, i) => {
    if (at.has(i) || /\s/u.test(ch)) return
    const prev = order.filter((k) => k < i).at(-1), next = order.find((k) => k > i), key = `${prev}:${next}`
    runs.set(key, { prev, next, own: [...(runs.get(key)?.own ?? []), i] })
  })
  return [...runs.values()].flatMap(({ prev, next, own }) => {
    const a = prev === undefined ? undefined : at.get(prev), b = next === undefined ? undefined : at.get(next)
    const mid = a && b ? (a.x1 + b.x0) / 2 : a ? a.x1 : b!.x0, span = step * own.length
    const x0 = Math.max(0, Math.min(width - span, mid - span / 2)), y = Math.max(0, Math.min(a?.y0 ?? Infinity, b?.y0 ?? Infinity) - size * 1.2)
    return own.map((index, k) => ({ index, char: chars[index], x: x0 + k * step, y, size }))
  })
}

export const validComposition = (raw: unknown) => {
  try {
    return parseComposition(raw)
  } catch {
    return null
  }
}

export const download = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob)
  const a = Object.assign(document.createElement('a'), { href: url, download: filename })
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
