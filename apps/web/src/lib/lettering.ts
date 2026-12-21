import { create } from 'zustand'
import type { Project } from '@lab/engine'
import { compose, fontSource, liquidSource, liquidStyle, newComposition, organicSource, parseComposition, renderSvg, type Composition, type LetterSource, type Scene } from '@lab/lettering'
import { api, ApiError, type LetteringProposal, type LetteringSummary } from './api'
import { useStore } from './store'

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
  loading: boolean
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
  loading: false,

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
  undo: () => {
    get().endGesture()
    const { past, comp, future } = get()
    const e = past.at(-1)
    if (!e || !comp) return
    set({ comp: e.comp, past: past.slice(0, -1), future: [{ comp, label: e.label }, ...future], dirty: true, lastLabel: `Deshacer: ${e.label}` })
  },
  redo: () => {
    get().endGesture()
    const { past, comp, future } = get()
    const e = future[0]
    if (!e || !comp) return
    set({ comp: e.comp, future: future.slice(1), past: [...past, { comp, label: e.label }], dirty: true, lastLabel: `Rehacer: ${e.label}` })
  },
}))

const L = useLettering
const toast = (text: string, tone?: 'error' | 'agent') => useStore.getState().toast({ text, tone })
const online = () => useStore.getState().server === 'online'
const errText = (e: unknown) => (e instanceof Error ? e.message : String(e))

export const loadLettering = async (projectId: string) => {
  if (!online()) return L.setState({ projectId, list: [], proposals: [] })
  const switched = L.getState().projectId !== projectId
  L.setState({ projectId, loading: true, ...(switched ? { comp: null, past: [], future: [], selected: null, previewProposal: null } : {}) })
  try {
    const [list, proposals] = await Promise.all([api.lettering.list(projectId), api.lettering.proposals(projectId).catch(() => [])])
    L.setState({ list, proposals, loading: false })
    if (!L.getState().comp && list[0]) await openComposition(list[0].name)
  } catch (e) {
    L.setState({ loading: false, error: errText(e) })
  }
}

export const openComposition = async (name: string) => {
  const { projectId } = L.getState()
  if (!projectId) return
  const comp = await api.lettering.get(projectId, name)
  L.setState({ comp, serverRev: comp.rev ?? 0, past: [], future: [], dirty: false, selected: null, conflict: null, error: null, previewProposal: null })
}

export const createComposition = (name: string, text: string) => {
  const comp = newComposition(name, text, { seed: Math.floor(Math.random() * 1e6), canvas: { width: 1600, height: 1000, padding: 0.08 } })
  L.setState({ comp, serverRev: 0, past: [], future: [], dirty: true, selected: null, conflict: null, previewProposal: null })
  void saveLettering()
}

export const saveLettering = async () => {
  const s = L.getState()
  if (!s.comp || !s.projectId || s.saving || !online() || useStore.getState().readOnly) return
  const sent = s.comp
  L.setState({ saving: true })
  try {
    const saved = await api.lettering.put(s.projectId, { ...sent, rev: s.serverRev }, s.lastLabel || 'Editar lettering')
    const now = L.getState()
    // edits made while saving stay dirty
    L.setState({ saving: false, serverRev: saved.rev ?? s.serverRev + 1, dirty: now.comp !== sent, error: null, ...(now.comp === sent ? { comp: { ...sent, rev: saved.rev } } : {}) })
    if (!now.list.some((x) => x.name === sent.name)) void api.lettering.list(s.projectId).then((list) => L.setState({ list }))
  } catch (e) {
    if (e instanceof ApiError && e.status === 409) {
      const remote = await api.lettering.get(s.projectId, sent.name).catch(() => null)
      return L.setState({ saving: false, conflict: remote })
    }
    L.setState({ saving: false, error: errText(e) })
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
  return L.subscribe((s, prev) => {
    const gestureEnded = !!prev.gestureStart && !s.gestureStart
    if ((s.comp === prev.comp && !gestureEnded) || !s.dirty || s.gestureStart || s.conflict) return
    clearTimeout(t)
    t = setTimeout(() => void saveLettering(), 900)
  })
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
  if (type.startsWith('lettering:proposal')) return void api.lettering.proposals(s.projectId).then((proposals) => L.setState({ proposals })).catch(() => {})
  if (type === 'lettering:updated') {
    void api.lettering.list(s.projectId).then((list) => L.setState({ list })).catch(() => {})
    if (s.comp?.name === data.name && Number(data.rev) > s.serverRev && !s.dirty && !s.saving) void openComposition(String(data.name))
  }
}

// ---- local render (fast path) -----------------------------------------------------------------

const fonts = new Map<string, LetterSource>()
const remote = new Map<string, Project | Promise<Project | null>>()

/** Letter source for a composition; a font source uses the live (unsaved) project when it is the open one. */
export const sourceFor = (comp: Composition, onReady: () => void): LetterSource | null => {
  if (comp.source.kind === 'organic') return organicSource()
  if (comp.source.kind === 'font') return fontFor(comp.source.project, comp.source.location, onReady)
  const { caption } = liquidStyle(comp.liquid)
  if (!caption) return liquidSource()
  const font = fontFor(caption.font, undefined, onReady)
  return font && liquidSource(font)
}

const fetchProject = (id: string, onReady?: () => void) => {
  const got = api.getProject(id).then((x) => (remote.set(id, x), onReady?.(), x)).catch(() => null)
  remote.set(id, got)
  return got
}
/** A project for a caption or a font source: the open one as it is now, else the server's (null if it cannot be had). */
export const projectFor = async (id: string): Promise<Project | null> => {
  const { project: live } = useStore.getState()
  return live.id === id ? live : (remote.get(id) ?? fetchProject(id))
}

const fontFor = (id: string, location: Record<string, number> | undefined, onReady: () => void): LetterSource | null => {
  const { project: live } = useStore.getState()
  let p: Project | undefined
  if (live.id === id) p = live
  else {
    const got = remote.get(id)
    if (!got) {
      fetchProject(id, onReady)
      return null
    }
    if (got instanceof Promise) return null
    p = got
  }
  const key = `${p.id}@${p.rev}@${JSON.stringify(location ?? null)}@${live.id === id ? fingerprint(p) : ''}`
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
