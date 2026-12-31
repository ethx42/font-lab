import { create } from 'zustand'
import { newProject, defaultMaster, masterParams, placeAt, PARAM_LIMITS, PARAM_SPECS, type Project, type Params, type GlyphEdit, type NumericParam } from '@lab/engine'
import { dragState, type Missing } from './engine'
import { KERN, clampTo, refusal } from './limits'
import { download, keepSnapshot } from './copies'
import { type Basis, markOf } from './mark'
import { still } from './play'
import { after, always, type About } from './messages'
import type { Proposal } from './proposals'
import { NO_STEPS, goneTo, lookedAt, viewsAfter, type ViewSteps } from './view'
import type { ProjectSummary } from './api'

export type Mode = 'tester' | 'glyphs' | 'glyph' | 'rhythm' | 'variations' | 'release' | 'lettering'
export const MODES: { id: Mode; label: string; key: string }[] = [
  { id: 'tester', label: 'Tester', key: '1' },
  { id: 'glyphs', label: 'Glifos', key: '2' },
  { id: 'glyph', label: 'Glifo', key: '3' },
  { id: 'rhythm', label: 'Ritmo', key: '4' },
  { id: 'variations', label: 'Variaciones', key: '5' },
  { id: 'release', label: 'Release', key: '6' },
  { id: 'lettering', label: 'Composición', key: '7' },
]

export type TesterSection = 'text' | 'waterfall' | 'paragraphs' | 'ui' | 'spacing'
export type Renderer = 'auto' | 'engine' | 'font'
export type TesterState = {
  section: TesterSection
  text: string
  size: number
  lineHeight: number
  tracking: number
  renderer: Renderer
  missing: Missing
  lang: 'es' | 'en' | 'multi'
  compare: string | null
}

/** What a snapshot with a time in its name is: the lab replaced what was here, the work was never saved, or the designer took it. */
export type SnapshotKind = 'was' | 'unsaved' | 'taken'
/** `label`: the name as it was when it was made. It is what shows for one without a kind, those kept before there were kinds among them. */
/** `basis`: the document of the lab that work never saved was made on, its number and mark. A state the designer took, or one the lab replaced, has none. */
export type Snapshot = { id: string; label: string; project: Project; at: number; kind?: SnapshotKind; basis?: { rev: number; mark: Basis } }
/** The time alone while recent, the date too after. */
export const hour = (at: number) => new Date(at).toLocaleString('es', { hour: '2-digit', minute: '2-digit', ...(Date.now() - at > 43_200_000 && { day: 'numeric', month: 'short' }) })
/** The name of a snapshot, as of now. */
export const snapshotName = ({ kind, at, label }: Pick<Snapshot, 'kind' | 'at' | 'label'>) =>
  kind === 'was' ? `Lo que tenías aquí, ${hour(at)}` : kind === 'unsaved' ? `Sin guardar, ${hour(at)}` : kind === 'taken' ? `Instantánea ${hour(at)}` : label
export const newSnapshot = (project: Project, what: { kind: SnapshotKind } | { label: string }, at = Date.now()): Snapshot => ({
  id: `s${at.toString(36)}${Math.random().toString(36).slice(2, 6)}`, project, at,
  ...('kind' in what ? { kind: what.kind, label: snapshotName({ kind: what.kind, at, label: '' }) } : what),
})
export type PreviewState = { status: 'idle' | 'compiling' | 'ready' | 'error' | 'offline'; ms?: number; bytes?: number; family?: string; key?: string; error?: string; at?: number }
export type Toast = { id: number; text: string; /** the thing whose state it tells: the next one about it takes this one away */ about?: About; /** it must be read, such as where work went: it goes only once it was on show, and one with a button waits until the button can do its work */ keep?: true; tone?: 'info' | 'agent' | 'error'; action?: { label: string; /** `false`, and nothing else, says it did nothing: the message stays */ run: () => unknown; /** whether it can still do it. False is for good, unless the message is `keep`: then it is «not now». `always` says that nothing can end it */ can: () => boolean } }
type Entry = { project: Project; label: string }

/** The words of each kind of document a proposal is accepted on, with their demonstrative: the sentences take them as they are, so another gender needs no other sentence. */
const KINDS = { typeface: 'esta tipografía', piece: 'esta pieza' }
/** A proposal was not accepted because the lab has another document in the place of the one seen. `unread`: that one did not get here, and nothing is claimed of the screen. `changed`: it is on screen. Neither says when the other one got there, nor that it differs. `choose`: nothing was asked of the lab, for the band with both versions is up. */
export const acceptRefused = (kind: keyof typeof KINDS, why: 'unread' | 'changed' | 'choose', id: string) => {
  const of = KINDS[kind]
  useStore.getState().toast({ about: `proposal:${id}`, text: why === 'choose' ? `La propuesta no se aceptó porque hay dos versiones de ${of}. Elige primero cuál conservar y acepta otra vez.` : why === 'unread' ? `No se pudo aceptar: el laboratorio tiene otra versión de ${of} y no se pudo traer aquí. Vuelve a intentarlo.` : `No se pudo aceptar: el laboratorio tenía otra versión de ${of}. Ya está en pantalla: mírala y vuelve a aceptar.`, tone: 'error' })
}

/** The proposals of which a failure is still told: it is of no use once they are over, wherever that was done. */
export const failedProposals = () => useStore.getState().toasts.flatMap(({ about, tone }) => (tone === 'error' && about?.startsWith('proposal:') ? [about.slice('proposal:'.length)] : []))

export type Conflict = { remote: Project; author?: string; reason: '409' | 'remote' }

const ls = {
  get: <T>(k: string, d: T): T => {
    try {
      const v = localStorage.getItem(k)
      return v ? (JSON.parse(v) as T) : d
    } catch {
      return d
    }
  },
  set: (k: string, v: unknown) => {
    try {
      localStorage.setItem(k, JSON.stringify(v))
    } catch {
      /* quota */
    }
  },
  drop: (k: string) => {
    try {
      localStorage.removeItem(k)
    } catch {
      /* storage blocked */
    }
  },
}
export { ls }

const specOf = (k: keyof Params) => PARAM_SPECS.find((s) => s.key === k)!

/** Edit target master: 'all' applies the same delta to every master so the axis keeps its shape. */
export const applyParam = (base: Project, target: string, key: keyof Params, value: number | string): Project => {
  const spec = specOf(key)
  if (!spec.interpolable) return { ...base, masters: base.masters.map((m) => ({ ...m, params: { ...m.params, [key]: value } })) }
  const [lo, hi] = PARAM_LIMITS.get(key) ?? [-Infinity, Infinity], all = base.masters.map((m) => masterParams(m)[key] as number)
  if (target === 'all') {
    const ref = masterParams(defaultMaster(base))[key] as number
    const delta = clampTo([Math.min(0, lo - Math.min(...all)), Math.max(0, hi - Math.max(...all))], (value as number) - ref)
    return { ...base, masters: base.masters.map((m) => ({ ...m, params: { ...m.params, [key]: +((masterParams(m)[key] as number) + delta).toFixed(6) } })) }
  }
  return { ...base, masters: base.masters.map((m) => (m.id === target ? { ...m, params: { ...m.params, [key]: clampTo([lo, hi], value as number) } } : m)) }
}

const cleanEdit = (e: GlyphEdit): GlyphEdit | null => {
  const out: GlyphEdit = {}
  if (e.lsb) out.lsb = Math.round(e.lsb)
  if (e.rsb) out.rsb = Math.round(e.rsb)
  const nudges = (e.nudges ?? []).filter((n) => n.dx || n.dy)
  if (nudges.length) out.nudges = nudges
  const pd = Object.fromEntries(Object.entries(e.paramDeltas ?? {}).filter(([, v]) => v)) as GlyphEdit['paramDeltas']
  if (pd && Object.keys(pd).length) out.paramDeltas = pd
  const moves = (e.retouch?.moves ?? []).filter(([, , dx, dy]) => dx || dy)
  if (e.retouch && moves.length) out.retouch = moves.length === e.retouch.moves.length ? e.retouch : { ...e.retouch, moves }
  if (e.drawing) out.drawing = e.drawing
  if (e.note) out.note = e.note
  return Object.keys(out).length ? out : null
}

export const withGlyphEdit = (p: Project, name: string, e: GlyphEdit): Project => {
  const ge = { ...p.glyphEdits }
  const c = cleanEdit(e)
  if (c) ge[name] = c
  else delete ge[name]
  return { ...p, glyphEdits: ge }
}

export type State = {
  project: Project
  baseline: Project
  serverRev: number
  /** Which document of the lab this work is made on: the number alone is not enough, since another folder counts its own. Null: the lab did not say. Undefined: this came from a copy that does not say either. */
  serverMark: Basis
  past: Entry[]
  future: Entry[]
  gestureStart: Project | null
  dirty: boolean
  lastLabel: string
  saving: boolean
  saveError: string | null
  /** The open project as the server holds it. */
  saved: Project
  /** The server refused the last save, or has no such project any more: why, the letters behind it, and whether this browser holds a copy. */
  unsaved: { why: string; letters: string[]; kept: boolean; gone?: boolean } | null
  conflict: Conflict | null
  server: 'connecting' | 'online' | 'offline'
  /** Public demo (FONTLAB_READONLY): edits stay in this browser, nothing is saved or run on the server. */
  readOnly: boolean
  events: boolean
  projects: ProjectSummary[]
  booted: boolean

  mode: Mode
  glyph: string
  location: Record<string, number>
  target: string
  theme: 'dark' | 'light'
  leftOpen: boolean
  agentOpen: boolean
  paletteOpen: boolean
  helpOpen: boolean
  /** the gallery of starting points for a new typeface */
  startsOpen: boolean
  tester: TesterState
  /** What the person did with `tester`, `location` and `target` since the last thing done to the typeface. In memory only. */
  views: ViewSteps
  snapshots: Snapshot[]
  preview: PreviewState
  proposals: Proposal[]
  previewProposal: string | null
  agentRunning: boolean
  agentNeedsKey: boolean
  agentLog: { at: number; text: string; tone?: 'error' | 'agent'; stream?: boolean }[]
  agentRun: string | null
  agentAvailable: boolean | null
  toasts: Toast[]

  /** False when it was refused (and said why): the project stays as it was. */
  edit: (label: string, recipe: (base: Project) => Project, opts?: { transient?: boolean; refused?: string }) => boolean
  endGesture: (label: string) => void
  /** Give back the name of the step, when there was one. */
  undo: () => string | undefined
  redo: () => string | undefined
  setParam: (key: keyof Params, value: number | string, transient?: boolean) => void
  resetParam: (key: keyof Params) => void
  setGlyphEdit: (name: string, recipe: (e: GlyphEdit) => GlyphEdit, label: string, transient?: boolean) => void
  setKern: (pair: string, value: number, transient?: boolean) => void
  replaceProject: (p: Project, label: string, opts?: { asBaseline?: boolean; serverRev?: number; history?: boolean }) => void
  set: (partial: Partial<State>) => void
  setTester: (partial: Partial<TesterState>) => void
  /** The person goes to a point of the axes, or to a place with a name: that ends the animation, also exactly where it stands. When the lab itself moves there, `set` is enough: that is no step of theirs. */
  setLocation: (at: Record<string, number>) => void
  setPlace: (at: Record<string, number>) => void
  setMaster: (id: string) => void
  setMode: (m: Mode) => void
  stepGlyph: (dir: 1 | -1, names: string[]) => void
  toast: (t: Omit<Toast, 'id'>) => void
  dismissToast: (id: number) => void
  /** It went well, and what is on the page already says so: what was said of it before goes. */
  settle: (about: About) => void
  takeSnapshot: (label?: string) => Snapshot
}

const initial = newProject('local', 'Lab Sans')
let toastId = 0

export const useStore = create<State>()((set, get) => ({
  project: initial,
  baseline: initial,
  serverRev: 0,
  serverMark: null,
  past: [],
  future: [],
  gestureStart: null,
  dirty: false,
  lastLabel: '',
  saving: false,
  saveError: null,
  saved: initial,
  unsaved: null,
  conflict: null,
  server: 'connecting',
  readOnly: false,
  events: false,
  projects: [],
  booted: false,

  mode: 'tester',
  glyph: 'n',
  location: { wght: 400 },
  target: 'regular',
  theme: ls.get<'dark' | 'light'>('fontlab:theme', 'dark'),
  leftOpen: true,
  agentOpen: ls.get('fontlab:agentOpen', false),
  paletteOpen: false,
  helpOpen: false,
  startsOpen: false,
  tester: { section: 'text', text: 'Handgloves Hamburgefonstiv', size: 96, lineHeight: 1.25, tracking: 0, renderer: 'auto', missing: 'box', lang: 'es', compare: null },
  views: NO_STEPS,
  snapshots: [],
  preview: { status: 'idle' },
  proposals: [],
  previewProposal: null,
  agentRunning: false,
  agentNeedsKey: false,
  agentLog: [],
  agentRun: null,
  agentAvailable: null,
  toasts: [],

  edit: (label, recipe, opts) => {
    const s = get()
    if (opts?.transient) {
      const start = s.gestureStart ?? s.project
      dragState.active = true
      set({ gestureStart: start, project: recipe(start), lastLabel: label })
      return true
    }
    if (s.gestureStart) get().endGesture(s.lastLabel)
    const cur = get().project
    const next = recipe(cur)
    if (next === cur) return true
    const why = refusal(cur, next)
    if (why) return get().toast({ text: `${opts?.refused ?? 'No se hizo'}: ${why}`, tone: 'error' }), false
    set({ project: next, past: [...get().past, { project: cur, label }].slice(-300), future: [], dirty: true, lastLabel: label })
    return true
  },
  endGesture: (label) => {
    const s = get()
    dragState.active = false
    if (!s.gestureStart) return
    const changed = s.gestureStart !== s.project, why = changed && refusal(s.gestureStart, s.project)
    if (why) return set({ project: s.gestureStart, gestureStart: null }), s.toast({ text: `No se hizo: ${why}`, tone: 'error' })
    set({
      gestureStart: null,
      ...(changed ? { past: [...s.past, { project: s.gestureStart, label }].slice(-300), future: [], dirty: true, lastLabel: label } : {}),
    })
  },
  undo: () => {
    const s = get()
    if (s.gestureStart) s.endGesture(s.lastLabel)
    const { past, project, future } = get()
    const e = past[past.length - 1]
    if (!e) return
    set({ project: e.project, past: past.slice(0, -1), future: [{ project, label: e.label }, ...future], dirty: true, lastLabel: `Deshacer: ${e.label}` })
    return e.label
  },
  redo: () => {
    const s = get()
    if (s.gestureStart) s.endGesture(s.lastLabel)
    const { past, project, future } = get()
    const e = future[0]
    if (!e) return
    set({ project: e.project, future: future.slice(1), past: [...past, { project, label: e.label }], dirty: true, lastLabel: `Rehacer: ${e.label}` })
    return e.label
  },
  setParam: (key, value, transient) => {
    if (typeof value === 'number' && !Number.isFinite(value)) return
    const spec = specOf(key), range = PARAM_LIMITS.get(key)
    if (!transient && range && typeof value === 'number' && clampTo(range, value) !== value) get().toast({ text: `${spec.label} va de ${range[0]} a ${range[1]}: se queda en el extremo.` })
    const t = get().target
    const who = !spec.interpolable || t === 'all' ? 'todos los masters' : get().project.masters.find((m) => m.id === t)?.name
    get().edit(`${spec.label} → ${typeof value === 'number' ? +value.toFixed(3) : value} (${who})`, (base) => applyParam(base, t, key, value), { transient })
  },
  resetParam: (key) => {
    const { baseline, target } = get()
    const spec = specOf(key)
    get().edit(`Restablecer ${spec.label}`, (base) => {
      if (!spec.interpolable || target !== 'all') {
        const m = baseline.masters.find((x) => x.id === target) ?? defaultMaster(baseline)
        return applyParam(base, target === 'all' ? 'all' : target, key, masterParams(m)[key] as number | string)
      }
      return { ...base, masters: base.masters.map((m) => ({ ...m, params: { ...m.params, [key]: masterParams(baseline.masters.find((b) => b.id === m.id) ?? m)[key] } })) }
    })
  },
  setGlyphEdit: (name, recipe, label, transient) => get().edit(label, (base) => withGlyphEdit(base, name, recipe(base.glyphEdits[name] ?? {})), { transient }),
  setKern: (pair, value, transient) =>
    get().edit(`Kerning ${pair.replace(' ', '·')} ${value > 0 ? '+' : ''}${Math.round(value)}`, (base) => {
      const manual = { ...base.kerning.manual }
      const v = clampTo(KERN, Math.round(value))
      if (v) manual[pair] = v
      else delete manual[pair]
      return { ...base, kerning: { ...base.kerning, manual } }
    }, { transient }),
  replaceProject: (p, label, opts = {}) => {
    const s = get()
    set({
      project: p,
      ...(opts.history === false ? { past: [], future: [] } : { past: [...s.past, { project: s.project, label }].slice(-300), future: [] }),
      ...(opts.asBaseline ? { baseline: p } : {}),
      ...(opts.serverRev !== undefined ? { serverRev: opts.serverRev, serverMark: markOf(p), saved: p, unsaved: null, saveError: null } : {}),
      dirty: false,
      gestureStart: null,
    })
  },
  set: (partial) => set(partial),
  setTester: (partial) => set((s) => lookedAt(s, partial)),
  setLocation: (at) => (still(), set((s) => goneTo(s, { ...s.location, ...at }))),
  /** Goes to a place with a name, an instance's or a master's: an axis it leaves out goes to its default, where `setLocation` would leave it as it was. */
  setPlace: (at) => (still(), set((s) => goneTo(s, placeAt(s.project.axes, at)))),
  /** Takes a master in hand and goes where it is; `all` of them are taken in hand from where the person is. */
  setMaster: (id) => {
    const { project: { axes, masters } } = get(), m = masters.find((x) => x.id === id)
    if (m) still()
    set((s) => goneTo(s, m ? placeAt(axes, m.location) : s.location, id))
  },
  setMode: (mode) => set({ mode }),
  stepGlyph: (dir, names) => {
    const i = names.indexOf(get().glyph)
    const n = names[(i + dir + names.length) % names.length]
    if (n) set({ glyph: n })
  },
  toast: (t) => {
    const mine = { ...t, id: ++toastId }
    set({ toasts: [...after(get().toasts, mine), mine] })
  },
  settle: (about) => { if (get().toasts.some((t) => t.about === about)) set({ toasts: get().toasts.filter((t) => t.about !== about) }) },
  dismissToast: (id) => { if (get().toasts.some((t) => t.id === id)) set({ toasts: get().toasts.filter((t) => t.id !== id) }) },
  takeSnapshot: (label) => {
    const s = get()
    const snap = newSnapshot(s.project, label === undefined ? { kind: 'taken' } : { label })
    const snapshots = [snap, ...s.snapshots].slice(0, 20)
    set({ snapshots })
    void keepSnapshot(s.project.id, snap).then((ok) => ok || get().toast({ text: 'La instantánea dura lo que esta ventana: este navegador no pudo guardarla.', tone: 'error', action: { label: 'Descargar copia', can: always, run: () => download(snap.project) } }))
    return snap
  },
}))

export const masterValue = (p: Project, target: string, key: keyof Params) =>
  masterParams(target === 'all' ? defaultMaster(p) : p.masters.find((m) => m.id === target) ?? defaultMaster(p))[key]

export type { NumericParam }

// two spaces: the typeface (every mode but the last) and the pieces composed with letters; each returns to where it was
let typeMode: Mode = 'tester'
useStore.subscribe((s) => void (s.mode !== 'lettering' && (typeMode = s.mode)))
export const goToType = () => useStore.getState().setMode(typeMode)

/** Ends the gesture under way, whoever started it, and keeps what it did. */
export const closeGesture = () => { const s = useStore.getState(); if (s.gestureStart) s.endGesture(s.lastLabel) }
/** What is not saved goes before anything is done over it: up to three saves, for what is edited while one is out. Whether it all went is for the caller to see. */
export const threeTries = async (pending: () => boolean, save: () => Promise<unknown>) => {
  for (let round = 0; round < 3 && pending(); round++) await save()
}
/** What is in hand and not in the project yet (a path under the pen): put there before the project is left. */
export const inHand = new Set<() => void>()
export const letGo = () => (closeGesture(), inHand.forEach((put) => put()))
// a gesture belongs to what was on screen when it began
useStore.subscribe((s, was) => { if (s.gestureStart && (s.glyph !== was.glyph || s.mode !== was.mode || s.previewProposal !== was.previewProposal)) closeGesture() })
useStore.subscribe((s, was) => { const views = viewsAfter(s, was); if (views !== s.views) useStore.setState({ views }) })
