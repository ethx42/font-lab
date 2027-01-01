import { attempt } from './attempt'
import { useEffect, useMemo, useReducer, useRef, useState, useSyncExternalStore } from 'react'
import { create } from 'zustand'
import type { Project } from '@lab/engine'
import { ACCEPT_OUTDATED, compose, FINISHES, fontSource, isMaterial, newComposition, parseComposition, renderSvg, speciesOf, type Composition, type LetterSource, type PlacedLetter, type Scene, shownChars } from '@lab/lettering'
import { api, ApiError, isAbort, isReplaced, isTroubled, letteringPath, logApi, outcomeOf, type LetteringProposal, type LetteringSummary } from './api'
import { canKeep, dropOutdone, dropPiece, heldPieces, holdPiece, isAside, isOutdone, keepPiece, leftPieces, moveOwn, onHeld, outdo, ownAsides, ownPiece, rebase, takeHeld, windowId, type LeftPiece } from './copies'
import { useBroken } from './damaged'
import { later } from './later'
import { type Basis, asking, markOf, marked } from './mark'
import { isGone, openProject, settle } from './persistence'
import { type inOrder, inOrderOf } from './turns'
import { acceptOnce, sayNotAccepted } from './accepts'
import { acceptRefused, goToType, failedProposals, useStore, threeTries } from './store'
import { wayBack } from './way-back'
import { always, type About } from './messages'

type Entry = { comp: Composition; label: string }

type LState = {
  projectId: string | null
  list: LetteringSummary[]
  comp: Composition | null
  serverRev: number
  /** which piece of the lab this one is made on: the number alone is not enough. Null: there is none, or the lab did not say */
  serverMark: Basis
  past: Entry[]
  future: Entry[]
  gestureStart: Composition | null
  lastLabel: string
  dirty: boolean
  saving: boolean
  error: string | null
  /** the last save of this piece that failed, and whether another try is due; `error` is told from them */
  failure: Failure | null
  retrying: boolean
  /** the piece as the server is known to hold it: undoing back to it leaves nothing to save */
  saved: Composition | null
  /** What was sent of the piece since `saved` and got no answer: the lab may have it all the same. Only what the one on the table comes from (`within`), so no more than there are steps to undo. */
  unanswered: Composition[]
  /** the piece as this browser holds it in its copy */
  copied: Composition | null
  /** the last try to keep a copy failed */
  uncopied: boolean
  /** unsaved pieces found in this browser, waiting for an answer: the newest copy of each */
  left: LeftPiece[]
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
  /** Holds a step for a number half typed: none of it is in the piece. */
  hold: () => void
  /** the step held is for such a number, and nothing of it is in the piece: what others save of the piece is taken under it */
  drafting: boolean
  /** Give back the name of the step, when there was one. */
  undo: () => string | undefined
  redo: () => string | undefined
}

/** The name of the one step from what had been undone back to what was on screen, made as someone else's save arrives. */
const BACK_FROM_UNDONE = 'Volver atrás'

/** Separate from the font store: its own undo stack (one step per gesture) and its own autosave. */
export const useLettering = create<LState>()((set, get) => ({
  projectId: null,
  list: [],
  comp: null,
  serverRev: 0,
  serverMark: null,
  past: [],
  future: [],
  gestureStart: null,
  drafting: false,
  lastLabel: '',
  dirty: false,
  saving: false,
  error: null,
  failure: null,
  retrying: false,
  saved: null,
  unanswered: [],
  copied: null,
  uncopied: false,
  left: [],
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
      return set({ gestureStart: start, comp: recipe(start), lastLabel: label, drafting: false })
    }
    if (s.gestureStart) get().endGesture()
    const cur = get().comp!
    const next = recipe(cur)
    if (next === cur) return
    set({ comp: next, past: [...get().past, { comp: cur, label }].slice(-200), future: [], dirty: true, lastLabel: label })
  },
  hold: () => {
    // what an arrow still down has changed is a step of its own, and ends here
    if (midway(get())) get().endGesture()
    const { comp } = get()
    if (comp) set({ gestureStart: comp, drafting: true })
  },
  endGesture: (label) => {
    const s = get()
    if (!s.gestureStart) return
    // the piece may be gone from the table
    const changed = !!s.comp && s.gestureStart !== s.comp
    set({ gestureStart: null, ...(changed ? { past: [...s.past, { comp: s.gestureStart, label: label ?? s.lastLabel }].slice(-200), future: [], dirty: true } : {}) })
    if (s.comp && !changed && !s.dirty) backAtSaved()
  },
  // behind the «Componer con…» form the piece is out of sight: its keys must not change it
  undo: () => {
    if (get().composeWith) return
    get().endGesture()
    const { past, comp, future } = get()
    const e = past.at(-1)
    if (!e || !comp) return
    set({ comp: e.comp, past: past.slice(0, -1), future: [{ comp, label: e.label }, ...future], dirty: unsaved(e.comp), lastLabel: `Deshacer: ${e.label}` })
    if (!get().dirty) backAtSaved()
    return e.label
  },
  redo: () => {
    if (get().composeWith) return
    get().endGesture()
    const { past, comp, future } = get()
    const e = future[0]
    if (!e || !comp) return
    set({ comp: e.comp, future: future.slice(1), past: [...past, { comp, label: e.label }], dirty: unsaved(e.comp), lastLabel: `Rehacer: ${e.label}` })
    if (!get().dirty) backAtSaved()
    return e.label
  },
}))

const L = useLettering
/** Undo, redo or a gesture that changed nothing ends at the saved piece: nothing to keep, and a save by someone else that was ignored meanwhile shows. With no server there is nobody to ask. */
const backAtSaved = () => {
  // a word or a drag half way is in no save yet: this browser's copy of it stays
  if (!midway(L.getState())) forgetCopy()
  if (online()) void catchUpLettering()
}
/** Whether this state of the piece still has to be saved. A save on its way, or one that failed without an answer, may have left another on the server. */
const unsaved = (comp: Composition) => ((s) => comp !== s.saved || s.saving || !!s.error || !!s.conflict)(L.getState())
useStore.subscribe((s, was) => { if (s.mode !== was.mode) L.getState().endGesture() })
const toast = (text: string, tone?: 'error' | 'agent', about?: About) => useStore.getState().toast({ text, tone, about })
/** Which piece is here, and which document of the lab it is. */
const place = () => { const { projectId, comp, serverRev, serverMark } = L.getState(); return `${projectId} ${comp?.name} ${serverRev} ${serverMark}` }
const here = asking(place)
/** A piece by name, under which typeface: two typefaces may have one of the same name. */
export const whose = (s: { projectId: string | null; comp: Composition | null }) => JSON.stringify([s.projectId, s.comp?.name])
const online = () => useStore.getState().server === 'online'
const errText = (e: unknown) => (e instanceof Error ? e.message : String(e))
// a failure in plain words for the banner; only a timeout, no connection or a 5xx is worth retrying
const why = (e: unknown) => {
  const o = outcomeOf(e)
  // the lab says why it cannot open it, in a sentence of its own
  if (isTroubled(e)) return errText(e).replace(/^./, (c) => c.toLowerCase()).replace(/\.$/, '')
  return o === 'timeout' ? 'el servidor tardó demasiado' : o === 'network' ? 'no hay conexión con el servidor' : typeof o === 'number' && o >= 500 ? `el servidor falló (${o})` : `el servidor lo rechazó (${o}): ${errText(e).replace(/\.$/, '')}`
}
const transient = (e: unknown) => {
  const o = outcomeOf(e)
  return o === 'timeout' || o === 'network' || (typeof o === 'number' && o >= 500)
}

// a newer load or open supersedes the one in flight: its abort is silent
let loadCtrl: AbortController | null = null
let openCtrl: AbortController | null = null
const supersede = (prev: AbortController | null) => (prev?.abort(), new AbortController())

type Order<T> = ReturnType<typeof inOrder<T>>
const listInOrder = inOrderOf<LetteringSummary[]>(), proposalsInOrder = inOrderOf<LetteringProposal[]>()

/** Nothing on the table: the piece, its steps and what it was made on go together, for they are of one typeface. */
const BARE = { comp: null, saved: null, unanswered: [], copied: null, serverRev: 0, serverMark: null, dirty: false, conflict: null, gestureStart: null, past: [], future: [], lastLabel: '', selected: null, previewProposal: null, error: null } satisfies Partial<LState>
type Table = Pick<LState, keyof typeof BARE>
/** The table of each typeface left while there is no lab to read it from, with its steps. `aside`: the copy that work became as it left, let go when it is back. */
const tables = new Map<string, { on: Table; aside: LeftPiece | null }>()
/** What later states took the place of goes from the browser. The window's own copy stays while its piece is on the table, which writes it and forgets it. */
const sweep = (projectId: string, name: string) => ((s) => dropOutdone(projectId, name, s.projectId !== projectId || s.comp?.name !== name))(L.getState())
/** Work that leaves the table, and that this browser has no copy of: one of its own, in memory at once, and until the browser takes it. The copy of before is an older state of it. */
const setAside = ({ projectId, comp, copied, dirty, saving, serverRev, serverMark }: LState) => {
  if (!projectId || !comp || !dirty || copied === comp) return null
  const aside = holdPiece(projectId, { at: Date.now(), comp: { ...comp, rev: serverRev }, mark: serverMark })
  leaving.set(comp, aside)
  if (saving && sending && sending.comp !== comp && sending.of === whose({ projectId, comp })) overSave.set(sending.comp, aside)
  // one being written now is of before too
  outdo(aside), drops++
  if (!isGone(projectId)) void takeHeld(aside).then(() => inMemory(aside) || sweep(projectId, comp.name))
  return aside
}
const letGo = (c: LeftPiece) => dropPiece(c.project, c.comp.name, c.window)
const inMemory = (c: LeftPiece) => heldPieces().some((x) => sameCopy(x, c))
/** Whether closing the page loses it, until the browser takes it. */
export const useInMemory = (c?: LeftPiece) => { const now = () => !!c && inMemory(c); return useSyncExternalStore(onHeld, now, now) }
/** The work of a copy is on the table: it goes once the table has its own, or if it was in no safer place. */
const tabled = async (c: LeftPiece) => { if ((await backUpPiece()) || inMemory(c)) await letGo(c) }
/** The copy that a piece became as it left: a save of it that was on its way makes it safe. */
const leaving = new WeakMap<Composition, LeftPiece>()
/** The save on its way, and what left the table made over one: it stands on what that save leaves. */
let sending: { comp: Composition; of: string } | null = null
const overSave = new WeakMap<Composition, LeftPiece>()
/** What changes with the typeface: nothing of the one before stays in view, and its unsaved work is kept for it. */
const turnTo = (projectId: string): Partial<LState> => {
  if (online()) tables.clear()
  const { projectId: from, comp } = L.getState()
  // made before any was open, with no lab: it goes on in the first one
  if (from === projectId || (from === null && comp && !online())) return {}
  openCtrl?.abort()
  L.getState().endGesture()
  const was = L.getState(), aside = setAside(was), back = tables.get(projectId)
  tables.delete(projectId)
  // once it is there
  if (back?.aside) queueMicrotask(() => void tabled(back.aside!))
  if (!online() && from && was.comp) tables.set(from, { aside, on: Object.fromEntries(Object.keys(BARE).map((k) => [k, was[k as keyof Table]])) as Table })
  return { ...BARE, list: [], proposals: [], left: [], composeWith: was.composeWith === projectId ? projectId : null, ...back?.on }
}

export const loadLettering = async (projectId: string) => {
  if (!online()) {
    // one that is out would land over what is shown without a lab, and maybe under another typeface
    loadCtrl?.abort()
    // without the list, a piece made with no typeface could take the name of a saved one: its offer waits
    search++
    const turned = turnTo(projectId)
    L.setState((s) => ({ projectId, list: [], proposals: [], loading: false, left: s.left.filter((x) => x.project === projectId), ...turned }))
    if (useStore.getState().server !== 'offline') return
    if (!L.getState().comp) await openLeft(projectId)
    // a piece is open and untouched: whether this browser keeps anything is asked all the same
    else if (!L.getState().dirty) L.setState({ uncopied: !(await canKeep()) })
    return
  }
  const ctrl = (loadCtrl = supersede(loadCtrl)), turned = turnTo(projectId)
  L.setState({ projectId, loading: true, ...turned })
  const pieces = listInOrder(projectId).ask(), offers = proposalsInOrder(projectId).ask()
  try {
    const [all, offered] = await Promise.all([api.lettering.list(projectId, ctrl.signal), api.lettering.proposals(projectId, ctrl.signal).catch((e) => (isAbort(e) ? Promise.reject(e) : null))])
    if (ctrl.signal.aborted) return
    const list = pieces.take(all) ?? L.getState().list, proposals = offered ? offers.take(offered) : offers.late() ? null : []
    // an error left by a failed save stays until the save goes through
    L.setState({ list, proposals: proposals ?? L.getState().proposals, loading: false, ...(L.getState().dirty ? {} : { error: null }) })
    const first = list.find((x) => !x.trouble)
    if (!L.getState().comp && first) await openComposition(first.name)
    // edits made while there was no server
    resave()
    await findLeft(projectId)
  } catch (e) {
    if (!isAbort(e) && !ctrl.signal.aborted) L.setState({ loading: false, error: `No se pudo cargar el lettering: ${why(e)}.` })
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
  L.getState().endGesture()
  if (useStore.getState().readOnly) {
    let comp: Composition | null, kept: boolean
    // what was typed while the copy was written goes in another one
    do { comp = L.getState().comp; kept = await backUpPiece() } while (kept && L.getState().comp !== comp)
    return kept || confirm(`«${L.getState().comp?.name}» tiene cambios sin guardar, y este navegador no pudo guardar una copia. ¿Salir y perderlos?`)
  }
  // with something to choose nothing is sent, so there is nothing to try
  await threeTries(() => ((s) => !!s.comp && (s.saving || ((s.dirty || midway(s)) && !s.conflict)))(L.getState()), () => L.getState().saving ? saveLanded() : saveHeld())
  const s = L.getState(), { comp, dirty, saving, conflict } = s
  const about = `leave:${whose(s)}` as const
  if (!comp || !(dirty || saving || conflict || midway(s))) return useStore.getState().settle(about), true
  useStore.getState().toast({ about, text: `«${comp.name}» tiene cambios sin guardar: sigue abierta para no perderlos.`, tone: 'error' })
  return false
}

/** Somebody is typing or dragging on the open piece: nothing asked for before takes its place, now or later. */
const inHand = () => !!L.getState().gestureStart

/** What a person chooses in the list: a piece, or none of them, to make another. The last choice wins. */
export const choosePiece = async (name: string | null) => {
  openCtrl?.abort()
  const mine = (openCtrl = new AbortController())
  if (!(await leavePiece()) || inHand() || mine.signal.aborted) return
  if (name === null) L.setState({ comp: null })
  else await openComposition(name)
}

export const switchProject = async (id: string) => {
  try {
    if (useStore.getState().project.id === id) return true
    if (!(await leavePiece())) return false
    // an edit of the last second is not saved yet
    if (!isGone(useStore.getState().project.id) && (await settle()) === 'lost') return false
    const opened = await openProject(id)
    if (opened) useStore.getState().settle(`open:${id}`)
    return opened
  } catch (e) {
    useStore.getState().toast({ about: `open:${id}`, text: `No se pudo abrir el proyecto: ${why(e)}.`, tone: 'error' })
    return false
  }
}

/** The bridges between the two spaces. */
export const composeWithFont = () => (L.setState({ composeWith: useStore.getState().project.id, previewProposal: null }), useStore.getState().setMode('lettering'))
export const openTypeface = async (id: string) => {
  if (await switchProject(id)) goToType()
}

/** The saved piece, with what this browser has of it and never got saved over it: `left`, this window's own copy, or what it set aside, if that was made on the very version the lab has: the rest is offered. True once it is on the table: not when another request took its place, nor when it could not be read. */
export const openComposition = async (name: string, left?: LeftPiece) => {
  const { projectId } = L.getState()
  if (!projectId) return false
  const ctrl = (openCtrl = supersede(openCtrl))
  try {
    let saved: Composition, own: Awaited<ReturnType<typeof ownPiece>>, asides: LeftPiece[]
    for (;;) {
      const was = L.getState().comp, still = here()
      ;[saved, own, asides] = await Promise.all([api.lettering.get(projectId, name, ctrl.signal), left ? null : ownPiece(projectId, name), left ? [] : ownAsides(projectId, name)])
      if (ctrl.signal.aborted || inHand()) return false
      const { comp, dirty, saving, gestureStart } = L.getState()
      // the same piece, saved or replaced while it was read: what was read is the one of before
      if (comp?.name === name && !still() && !(dirty || saving || gestureStart)) continue
      if (comp === was || !(dirty || saving || gestureStart)) break
      // the piece on the table was edited while this one was read: it is left as any other is, and then this one is read again
      if (!(await leavePiece()) || ctrl.signal.aborted) return false
    }
    const its = markOf(saved), aside = !own && its ? asides.find((c) => c.mark === its) : undefined, mine = left ?? own ?? aside
    const kept = left?.comp ?? (mine && validComposition(mine.comp)), over = kept && !sameContent(kept, saved) ? kept : null, { comp } = L.getState()
    // recovered over the piece that is open: its undo steps stay
    const open = left && over && comp?.name === name
    L.setState({ ...(open ? { saved: sameContent(comp, saved) ? comp : saved } : { comp: saved, saved, past: [], future: [] }), copied: null, unanswered: [], serverRev: saved.rev ?? 0, serverMark: markOf(saved), dirty: false, gestureStart: null, selected: null, conflict: null, error: null, previewProposal: null })
    if (over) putBack(over, saved, mine?.mark)
    // nothing of it is written yet: what the window's own name still holds is of before
    else if (!left) dropOutdone(projectId, name, true)
    if (own && over) L.setState({ copied: over })
    else if (own && kept) forgetCopy()
    if (aside && kept) outdo(aside, aside.window), void tabled(aside)
    // what is on the table is no longer on offer, and other work of its name may be
    const offered = L.getState().left, rest = offered.filter((x) => left || !kept || x.project !== projectId || x.comp.name !== name || x.window !== (aside?.window ?? windowId))
    if (rest.length < offered.length) L.setState({ left: rest }), void lookAgain()
    return true
  } catch (e) {
    if (!isAbort(e)) L.setState({ error: `No se pudo abrir «${name}»: ${why(e)}.` })
    return false
  }
}

/** While a proposal is being accepted: its answer brings the piece, so the echo of that save is not adopted and no edit goes out over it. */
let accepting = false
/** While an Accept is still saving or opening its piece, before its request goes out: every other Accept is ignored. Saves do not wait on it. */
let preparing = false

/** Another piece in the place of the open one, as one undo step: undoing it makes the old one the piece again, and saves it. */
const replacePiece = (next: Composition, label: string) => {
  // a number half typed stays in hand over the piece that comes, and its letter stays chosen while it is the same letter there
  const before = L.getState(), drafted = onlyDrafted(before), i = before.selected
  const letter = drafted && i !== null && !!before.comp && shownChars(next)[i] === shownChars(before.comp)[i] ? i : null
  L.getState().endGesture()
  const { comp, past } = L.getState()
  L.setState({ comp: next, saved: next, unanswered: [], serverRev: next.rev ?? 0, serverMark: markOf(next), past: comp ? [...past, { comp, label }].slice(-200) : [], future: [], dirty: false, conflict: null, error: null, selected: letter, previewProposal: null, gestureStart: drafted ? next : null })
  forgetCopy()
}

/** `quiet`: set while a recovery of the open piece, asked for here, is under way: what it brings is the designer's own, and is not announced as somebody's. */
export const recovery = { quiet: false }
/** The piece on the table stays, as work not saved, with the lab's as the other choice. Without `theirs`, its save asks. */
export const keepOnTable = (theirs?: Composition | null) => {
  // a new object, so that this browser keeps its copy and the autosave sends it
  const { comp, gestureStart } = L.getState(), again = { ...comp! }
  L.setState({ comp: again, ...(gestureStart === comp && { gestureStart: again }), dirty: true, ...(theirs && { conflict: theirs }) })
}

/** Set while a refused accept meets the lab's piece: it says what happened itself. */
let hushed = false
/** The open piece as someone else saved it. Only while the designer is not on it, checked again when the answer arrives: an edit made meanwhile stays, and its save reports the conflict.
 * It takes the place of the one here only when the lab went on from that one: if not, that one may be nowhere else, and the designer chooses. `from`: the mark of the one it was made on, as an event tells. */
export const adoptSaved = async (name: string, rev: number, author = '', mark?: string, read?: Composition, from?: string): Promise<void> => {
  const { projectId, comp, serverRev, serverMark } = L.getState(), still = here()
  // what is here already, as far as it can be told: a lab that sends no marks has only numbers
  if (mark ? mark === serverMark : !serverMark && rev <= serverRev) return
  const idle = () => !accepting && still() && ((s) => s.comp === comp && !s.dirty && !s.saving && (!s.gestureStart || onlyDrafted(s)))(L.getState())
  if (!projectId || comp?.name !== name || !idle()) return
  const get = () => api.lettering.get(projectId, name).catch(() => null)
  let saved = read ?? (await get())
  if (!saved) return
  const follows = !!serverMark && from === serverMark && markOf(saved) === mark
  const lost = !follows && !sameContent(saved, comp) && (await later({ project: projectId, piece: name }, { doc: comp, serverRev, serverMark }, saved))
  // what is offered to choose is what the lab has by now
  if (lost) saved = (await get()) ?? saved
  const now = saved.rev ?? rev, its = markOf(saved)
  // another one was brought while this one was read, and which is the later cannot be told from here: it is read again
  if (!still() && ((s) => !accepting && s.projectId === projectId && s.comp?.name === name && !s.dirty && !s.saving && (!s.gestureStart || onlyDrafted(s)))(L.getState())) return adoptSaved(name, rev, author, mark, undefined, from)
  if (!idle()) return
  if (its && its === serverMark) return
  // the same work, saved again or brought by another folder: only its number and its mark are new
  if (sameContent(saved, comp)) return L.setState({ serverRev: now, serverMark: its })
  const theirs = marked({ ...saved, rev: now }, its)
  if (lost) return keepOnTable(theirs)
  // theirs takes the place of the piece, which would drop the steps there are to redo. They become steps to undo, and one more step goes from
  // the last of them back to what is on screen: undoing theirs puts back the screen, and undoing on goes to all that could be redone
  L.setState(({ comp, past, future }) => {
    const last = future.at(-1)
    if (!comp || !last) return {}
    const redone = future.map((e, i) => ({ comp: i ? future[i - 1]!.comp : comp, label: e.label }))
    return { past: [...past, ...redone, { comp: last.comp, label: BACK_FROM_UNDONE }] }
  })
  replacePiece(theirs, `Cambio remoto (${author || 'agente'})`)
  if (!hushed && !(recovery.quiet && (!author || author === 'designer'))) useStore.getState().toast({ about: `saves:${whose(L.getState())}`, text: `${author || 'Un agente'} actualizó la pieza (rev ${now}).`, tone: 'agent', action: wayBack(L, whose) })
}

/** Reads one of the two lists again, unless another project took its place. Gives what is known by then, or null when neither this nor a later one was read. */
const refresh = <K extends 'list' | 'proposals'>(key: K, order: (projectId: string) => Order<LState[K]>, ask: (projectId: string) => Promise<LState[K]>) => async (projectId: string) => {
  const turn = order(projectId).ask(), answer = await ask(projectId).catch(() => null)
  if (L.getState().projectId !== projectId) return null
  const now = answer && turn.take(answer)
  if (now) L.setState({ [key]: now } as Pick<LState, K>)
  return now || turn.late() ? L.getState()[key] : null
}
const readList = refresh('list', listInOrder, (id) => api.lettering.list(id))
/** The project whose open piece could not be told from its list after a time with no events: the next list read tells. */
let behind: string | null = null
export const refreshList = async (projectId: string, meets = false) => {
  const list = await readList(projectId)
  if (!list) return void (meets && (behind = projectId))
  if (!meets && behind !== projectId) return
  behind = null
  const saved = list.find((x) => x.name === L.getState().comp?.name)
  if (saved) await adoptSaved(saved.name, saved.rev)
}
const readProposals = refresh('proposals', proposalsInOrder, (id) => api.lettering.proposals(id))
export const refreshProposals = async (projectId: string) => {
  const open = await readProposals(projectId)
  // the list has the open ones only: of one that is not there, the lab says how it ended
  for (const pid of open ? failedProposals() : []) if (pid.startsWith(`${projectId}~`) && !open!.some((p) => p.id === pid) && !useStore.getState().proposals.some((p) => p.id === pid))
    void api.lettering.stands(projectId, pid).then((how) => { if (how && how !== 'open') useStore.getState().settle(`proposal:${pid}`) }, () => {})
  return open
}
/** One that was accepted or rejected here. */
const resolved = (projectId: string, pid: string) => {
  const change = proposalsInOrder(projectId).did((all) => all.filter((p) => p.id !== pid))
  if (L.getState().projectId === projectId) L.setState((s) => ({ proposals: change(s.proposals) }))
}

export const createComposition = async (name: string, text: string, source?: Composition['source']) => {
  openCtrl?.abort()
  const { projectId, comp: was, list, composeWith } = L.getState()
  let free = name
  // read-only, a copy is all there is of a piece: a new one never takes the name of one this browser holds
  if (useStore.getState().readOnly && projectId) {
    // one that does not answer keeps nobody waiting: work of that name goes to a place of its own all the same
    const taken = [...list.map((x) => x.name), ...(await Promise.race([namesKept(projectId), new Promise<string[]>((no) => setTimeout(no, 1000, []))]))], now = L.getState()
    if (now.projectId !== projectId || now.comp !== was || now.composeWith !== composeWith) return
    if (taken.includes(name)) free = freeName(name, taken)
  }
  // the copy of another work of its name, which this one takes the place of
  if (projectId) void moveOwn(projectId, free).then((any) => { if (any) return lookAgain() })
  const comp = newComposition(free, text, { ...(source && { source }), seed: Math.floor(Math.random() * 1e6), canvas: { width: 1600, height: 1000, padding: 0.08 } })
  L.setState({ comp, saved: null, unanswered: [], copied: null, serverRev: 0, serverMark: null, past: [], future: [], dirty: true, selected: null, conflict: null, previewProposal: null, composeWith: null, gestureStart: null })
  void saveLettering()
}

/** A save without an answer (timeout, no connection, 5xx) is sent again after `ms`, up to `max` more times; then it gives up, edits kept. */
export const SAVE_RETRY = { ms: 5000, max: 3 }
let retry: ReturnType<typeof setTimeout> | undefined
/** A word or a drag half way. A step that is held and has changed nothing, as the one Ctrl+S leaves, is not. */
const midway = ({ gestureStart, comp }: LState) => !!gestureStart && gestureStart !== comp
/** A number half typed holds the step, and nothing else is in hand. */
const onlyDrafted = ({ drafting, gestureStart, comp }: LState) => drafting && !!gestureStart && gestureStart === comp
// never half of a gesture: the autosave sends it when the gesture ends. One that is held and has changed nothing holds nothing back
const resave = (attempt = 1) => {
  const s = L.getState()
  if (s.dirty && !midway(s) && !s.conflict) void saveLettering(attempt)
}
/** What is on the table is not all in the lab: something waits to be saved, or is still in hand. */
export const unsent = (s: LState) => s.dirty || midway(s)
/** `of`: the piece it was a save of (`whose`). */
type Failure = { why: string; attempt: number; of: string }
/** What the page says of a save that failed. It is told from what is so, never kept: nothing once that piece has nothing to save, has versions to choose between or is not on the table, and that it is being tried
 * only while a try is due or on its way. */
const failed = (s: LState) => {
  const { failure: f } = s
  if (!f || !s.dirty || s.conflict || f.of !== whose(s)) return null
  return s.retrying || s.saving ? `No se pudo guardar: ${f.why}. Reintentando…` : `No se pudo guardar${f.attempt > 1 ? ` tras ${f.attempt} intentos` : ''}: ${f.why}. Los cambios siguen sin guardar; pulsa Guardar para reintentar.`
}
L.subscribe((s, was) => {
  const now = failed(s), before = failed(was)
  // over for good: work done later on the same piece did not fail
  if (s.failure && !now) return L.setState({ failure: null, retrying: false, error: s.error === before ? null : s.error })
  // what was said meanwhile of something else stays
  if ((now !== before || s.failure !== was.failure) && (now || s.error === before)) L.setState({ error: now })
})
/** The try that is owed. While there is no way to send it, it goes on being owed. */
const tryLater = (attempt: number) => {
  const { failure } = L.getState()
  clearTimeout(retry)
  // over as it was said: a clash is on screen
  if (!failure) return
  retry = setTimeout(() => {
    if (L.getState().failure !== failure) return
    if (accepting || !online()) return tryLater(attempt)
    resave(attempt)
    // sent, or with more in hand: then it goes out when that is let go, and none is due
    L.setState({ retrying: false })
  }, SAVE_RETRY.ms)
}
/** Of what was never answered, what the piece on the table goes on from. What was undone here is no longer ours: if the lab has the same, it may be another's. */
const within = ({ unanswered, comp, gestureStart, past }: LState) => {
  const from = new Set([comp, gestureStart, ...past.map((e) => e.comp)])
  return unanswered.filter((c) => from.has(c))
}
const sameContent = (a: Composition, b: Composition) => {
  const strip = (c: Composition) => JSON.stringify({ ...parseComposition(c), rev: 0, updatedAt: undefined })
  try {
    return strip(a) === strip(b)
  } catch {
    return false
  }
}

/** Where a piece sits: the same through a change of name, so that the field being typed in stays; another for whatever is called so later. */
const seats = new Map<string, string>()
let moves = 0
const seatOf = (projectId: string, name: string) => seats.get(`${projectId}/${name}`) ?? `${projectId}/${name}`
export const useSeat = () => useLettering((s) => (s.projectId && s.comp ? seatOf(s.projectId, s.comp.name) : ''))
const keepSeat = (projectId: string, was: string, now: string) => {
  seats.set(`${projectId}/${now}`, seatOf(projectId, was))
  seats.set(`${projectId}/${was}`, `${projectId}/${was}#${++moves}`)
}

const tellRenamed = (was: string, now: string) => toast(`Ya había otra pieza llamada «${was}»: la tuya ahora se llama «${now}».`)

/** The pieces this browser has work of: another is not given their name. */
const namesKept = async (projectId: string) => (await leftPieces(projectId)).flatMap((c) => c.comp?.name ?? [])
/** The open piece was never saved, and the server has another of its name: it takes a free one, in all its steps, and is saved under it. */
const saveRenamed = async (projectId: string, old: string, listed: LetteringSummary[], take: (all: LetteringSummary[]) => LetteringSummary[] | null, attempt: number): Promise<void> => {
  const others = await namesKept(projectId)
  // another piece or typeface took its place meanwhile
  if (L.getState().projectId !== projectId || L.getState().comp?.name !== old) return L.setState({ saving: false }), resave()
  // the old name counts as taken even by a list that lacks it: the save never goes to it again
  const name = freeName(old, [...listed.map((x) => x.name), old, ...others])
  // one renamed piece for each there was: what was one object, as a piece and the start of a gesture that changed nothing are, stays one, and that is how the store tells them apart
  const renamed = new Map<Composition, Composition>()
  const as = (c: Composition) => (c.name === old ? (renamed.get(c) ?? renamed.set(c, { ...c, name }).get(c)!) : c), steps = (all: Entry[]) => all.map((e) => ({ ...e, comp: as(e.comp) }))
  keepSeat(projectId, old, name)
  const list = take(listed)
  L.setState((s) => ({ list: list ?? s.list, comp: s.comp && as(s.comp), gestureStart: s.gestureStart && as(s.gestureStart), past: steps(s.past), future: steps(s.future), copied: null }))
  tellRenamed(old, name)
  // the copy under the old name goes once there is one under the new, or once the piece is saved
  const kept = await backUpPiece()
  L.setState({ saving: false })
  if (kept) void dropPiece(projectId, old)
  await saveLettering(attempt)
  if (!kept && !L.getState().dirty) await dropPiece(projectId, old)
}

/** The sending, which takes nothing that is in hand, and is only the store's own: the autosave and its retry (`resave`), the resend after a clash over the same work or
 * a name taken, a piece just made, and `saveByHand` once it has ended the step. Whatever a person does that saves asks `saveByHand`: `components/save-door.test.ts`. */
export const saveLettering = async (attempt = 1): Promise<void> => {
  const s = L.getState()
  // while there is something to choose nothing is sent, as with a typeface: choosing sends it
  if (!s.comp || !s.projectId || s.saving || s.conflict || accepting || !online() || useStore.getState().readOnly || isGone(s.projectId)) return
  // A save carries everything but what is in hand: that is saved when it is let go, or by a save by hand, which first ends the step. So a save by hand
  // that had to wait leaves what one that did not leaves. Meant for every caller: today only the save by hand that waited and the resend after a 409
  // get here with something in hand
  const sent = s.gestureStart ?? s.comp, onTable = () => ((now) => now.projectId === s.projectId && now.comp?.name === sent.name)(L.getState())
  // this is the try that was due
  clearTimeout(retry)
  L.setState({ saving: true, retrying: false })
  sending = { comp: sent, of: whose(s) }
  const done = (rev: number, mark: string | null) => {
    const now = L.getState(), kept = { ...sent, rev }
    // it left meanwhile, and that very work is safe now
    const aside = leaving.get(sent), later = overSave.get(sent), table = tables.get(s.projectId!)
    if (aside) void letGo(aside), sweep(s.projectId!, sent.name)
    if (later) rebase(later, rev, mark)
    if (table?.on.comp === sent) Object.assign(table.on, { comp: kept, saved: kept, unanswered: [], serverRev: rev, serverMark: mark, dirty: false })
    // another piece took its place: this is saved, and says nothing of that one
    if (!onTable()) return L.setState({ saving: false }), resave(), now
    const as = <T extends Composition | null>(c: T) => (c === sent ? kept : c)
    // edits made while saving stay dirty, and go out next; those of a gesture in course count when it ends, if it changes anything
    L.setState({ saving: false, serverRev: rev, serverMark: mark, dirty: (now.gestureStart ?? now.comp) !== sent, error: null, failure: null, saved: kept, unanswered: [], comp: as(now.comp), gestureStart: as(now.gestureStart) })
    // the copy says which revision its edits were made on
    if (now.comp !== sent) void backUpPiece(), (queued && openSeat() === asked) || resave()
    else forgetCopy()
    return now
  }
  const t0 = performance.now()
  try {
    const saved = await api.lettering.put(s.projectId, { ...sent, rev: s.serverRev }, s.lastLabel || 'Editar lettering', attempt, s.serverMark ?? (s.serverRev ? undefined : null))
    const now = done(saved.rev ?? s.serverRev + 1, markOf(saved))
    if (onTable() && !now.list.some((x) => x.name === sent.name)) void refreshList(s.projectId)
  } catch (e) {
    const line = { method: 'PUT', path: letteringPath(s.projectId, sent.name), status: outcomeOf(e), ms: performance.now() - t0, attempt }
    let failure = e
    if (e instanceof ApiError && e.status === 409) {
      const remote = await api.lettering.get(s.projectId, sent.name).catch(() => null)
      // another piece or typeface took its place while it was read: none of this is about what is on the table, and what waited behind is sent
      if (!onTable()) return L.setState({ saving: false }), resave()
      // a save that was never answered can still have landed: the server holds exactly these changes, or those of an earlier try, and the work goes on from them
      const landed = remote && [sent, ...within(L.getState())].find((c) => sameContent(remote, c))
      if (landed) logApi('warn', 'save adopted: an earlier attempt had landed', line)
      if (landed === sent) return void done(remote!.rev ?? s.serverRev + 1, markOf(remote!))
      if (landed) return L.setState({ saving: false, saved: remote, unanswered: [], serverRev: remote!.rev ?? 0, serverMark: markOf(remote!) }), saveLettering(attempt)
      // the lab holds the very work these edits were made on, under another number or date: there is nothing to choose. Unsaid, nothing tells what they were made on
      if (remote && s.saved && s.serverMark !== undefined && sameContent(remote, s.saved) && attempt <= SAVE_RETRY.max) return L.setState({ saving: false, serverRev: remote.rev ?? 0, serverMark: markOf(remote) }), saveLettering(attempt + 1)
      // never saved: theirs is another piece, so there is nothing to choose between
      if (remote && !s.saved && !s.serverRev && !sent.rev) {
        // without a fresh list no name is known to be free, and no more names are tried than a save is sent: both are a failed save
        const { take } = listInOrder(s.projectId).ask(), listed = await api.lettering.list(s.projectId).catch((err) => ((failure = err), null))
        if (listed && attempt <= SAVE_RETRY.max) return (logApi('warn', 'name taken: saved under another', line), saveRenamed(s.projectId, sent.name, listed, take, attempt + 1))
      } else {
        logApi('error', 'save conflict', line)
        const conflict = remote ?? L.getState().conflict
        return L.setState({ saving: false, conflict, failure: null, error: conflict ? null : 'Conflicto de revisión' })
      }
    }
    // it is not on the table any more: this browser has its copy, which is offered when its typeface opens. What is there now may be waiting
    if (!onTable()) return L.setState({ saving: false }), resave()
    if (transient(e)) L.setState((s) => ({ unanswered: [...within(s).filter((c) => c !== sent), sent] }))
    const again = transient(failure) && attempt <= SAVE_RETRY.max
    if (again) logApi('warn', 'save retry scheduled', line)
    else if (attempt > 1 || transient(failure)) logApi('error', 'save gave up', line)
    L.setState({ saving: false, retrying: again, failure: { why: why(failure), attempt, of: whose(s) } })
    if (again) tryLater(attempt + 1)
  }
}

export const resolveLetteringConflict = (keep: 'mine' | 'theirs') => {
  const { conflict, comp } = L.getState()
  if (!conflict || !comp) return
  // the other side may have saved again while the strip was open
  if (keep === 'theirs') return replacePiece(conflict, `Usar versión del servidor (rev ${conflict.rev})`), void catchUpLettering()
  L.setState({ serverRev: conflict.rev ?? 0, serverMark: markOf(conflict), saved: conflict, unanswered: [], conflict: null, dirty: true })
  void saveByHand()
}

/** Saves by hand, the word being typed and the value being dragged too. The step ends when this is asked, whether or not the sending has to wait:
 * Escape goes back to here, and undo to what was before. With nothing to save it only looks for what others saved. */
export const saveByHand = (): Promise<void> => {
  if (!L.getState().saving) return saveHeld()
  endStepHeld()
  asked = openSeat()
  return (queued ??= afterSave())
}
/** The save by hand that waits for the one on its way: pressed again meanwhile, it is the same one. */
let queued: Promise<void> | undefined, asked: string | null = null
const openSeat = () => (({ projectId, comp }) => (projectId && comp ? seatOf(projectId, comp.name) : null))(L.getState())
const afterSave = async () => {
  // a save on its way does not carry what was done since it left, and nothing else sends it while a step is held
  while (L.getState().saving) await saveLanded()
  queued = undefined
  // only for the piece it was asked for; what goes is what that one has then, less what is in hand
  if (openSeat() === asked) return send()
}
/** What is in hand becomes a step, and whoever held it still does: a new one starts there, so that what others save goes on waiting. */
const endStepHeld = () => {
  const s = L.getState(), { gestureStart, lastLabel } = s
  s.endGesture()
  if (!gestureStart) return
  if (onlyDrafted(s)) L.getState().hold()
  else L.getState().edit(lastLabel, (c) => c, { transient: true })
}
const send = async (): Promise<void> => (L.getState().dirty ? saveLettering() : void backAtSaved())
/** What is in hand is saved, and stays in hand. */
const saveHeld = () => (endStepHeld(), send())
/** When the save on its way is over, however it ends. */
const saveLanded = () => new Promise<void>((done) => {
  const off = L.subscribe((s) => s.saving || (off(), done()))
})

/** What a text field does to the open piece while it is typed in, as one undo step. `put` gives back the same piece when its text is already that one. */
export const typing = (label: string, put: (c: Composition, text: string) => Composition) => ({
  send: (text: string) => L.getState().edit(label, (c) => put(c, text), { transient: true }),
  hold: () => L.getState().edit(label, (c) => c, { transient: true }),
  done: () => L.getState().endGesture(label),
})

// ---- this browser's copy of what is not saved --------------------------------------------------

/** Copies dropped so far: one that was being written meanwhile may be gone too. */
let drops = 0
/** This window's copy of the open piece goes, and is forgotten: going back to what it held is unsaved work again. */
const forgetCopy = () => {
  const { projectId, comp } = L.getState()
  drops++
  L.setState({ copied: null })
  if (projectId && comp) void dropPiece(projectId, comp.name)
}

/** The open piece's unsaved edits into this browser, those of a gesture in course too. False when they could not be kept. */
export const backUpPiece = async () => {
  const { projectId, comp, serverRev, serverMark, dirty, gestureStart } = L.getState(), before = drops
  if (!projectId || !comp || !(dirty || gestureStart) || isGone(projectId)) return true
  // a step that has changed nothing over a saved piece holds nothing to lose, and what a copy kept of it has been taken back
  if (!dirty && gestureStart === comp) return forgetCopy(), true
  // from here on the copy may be this one: going back to what it held is unsaved work until that is told
  if (L.getState().copied !== comp) L.setState({ copied: null })
  const kept = await keepPiece(projectId, { ...comp, rev: serverRev }, serverMark), now = L.getState()
  if (now.projectId !== projectId || now.comp?.name !== comp.name) return kept
  L.setState({ uncopied: !kept, ...(kept && before === drops ? { copied: comp } : {}) })
  // saved, or undone, while the copy was being written
  if (!now.dirty && !now.gestureStart) forgetCopy()
  return kept
}

/** The window may go: the piece is copied and sent. True while its edits are neither on the server nor in this browser. */
export const guardPiece = () => {
  L.getState().endGesture()
  // what left the table and is only in memory
  const held = heldPieces()
  held.forEach((c) => isGone(c.project) || void takeHeld(c))
  const { comp, copied, dirty } = L.getState()
  if (!comp || !dirty) return !!held.length
  const risk = copied !== comp
  if (risk) void backUpPiece()
  resave()
  return risk || !!held.length
}

/** A piece of the placeholder typeface goes on to another only in this browser's copy. False, and says so, when it could not be kept. */
export const keepPlaceholderPiece = async () => {
  const { projectId, comp } = L.getState()
  if (projectId !== 'local' || !comp || (await backUpPiece())) return true
  const run = () => download(new Blob([JSON.stringify(comp, null, 1)], { type: 'application/json' }), `${comp.name}.json`)
  useStore.getState().toast({ text: `No se cambió de tipografía: la pieza «${comp.name}» solo está en esta ventana.`, tone: 'error', action: { label: 'Descargar copia', can: always, run } })
  return false
}

/** The copies that can still be read; the others stay where they are, and the console says so. */
const readable = async (projectId: string) =>
  (await leftPieces(projectId)).flatMap((c) => {
    const comp = validComposition(c.comp)
    if (!comp) console.warn(`[font-lab] unreadable copy of a piece: ${projectId}/${c.window}`)
    return comp ? [{ ...c, comp }] : []
  })

/** A copy over the piece as saved, as one more edit. Made on another document than the saved one, it waits for the designer to choose instead of being saved. */
const putBack = (comp: Composition, saved: Composition, mark: Basis) => {
  const its = markOf(saved)
  // with no mark on one side there is only the number, and that is no proof: the copy stays unsaid, and the lab asks its history
  const another = mark && its ? mark !== its : (comp.rev ?? 0) !== (saved.rev ?? 0)
  L.setState({ serverRev: comp.rev ?? 0, serverMark: mark ?? undefined, ...(another && { conflict: saved }) })
  L.getState().edit('Recuperar lo que no se guardó', () => comp)
}

const sameCopy = (a: LeftPiece, b: LeftPiece) => a.project === b.project && a.window === b.window && a.comp.name === b.comp.name

/** An offer is answered: that copy goes, and with `older` the older ones of the same piece too. */
const answered = async (left: LeftPiece, older: boolean) => {
  const { projectId, comp } = L.getState(), name = left.comp.name
  // a look for copies on its way may still hold this one
  search++
  held()
  L.setState((s) => ({ left: s.left.filter((x) => !sameCopy(x, left)) }))
  // the copy of what is on the table is not an old one
  const inUse = (c: LeftPiece) => c.window === windowId && projectId === left.project && comp?.name === name && L.getState().dirty
  await Promise.all((await leftPieces(left.project, name)).filter((c) => ((older && !isAside(c) && !isAside(left)) || c.window === left.window) && c.at <= left.at && !inUse(c)).map((c) => dropPiece(left.project, name, c.window)))
}
/** What is left to offer, looked at again: the look on its way was given up. */
const lookAgain = async () => {
  const { projectId } = L.getState()
  if (projectId) await findLeft(projectId)
}
/** An answer to an offer is taken unless one, or an Accept, was just taken: a second click lands on what took its place, which nobody has read. */
const takeAnswer = () => {
  if (Date.now() - ACCEPT_HOLD.at < ACCEPT_HOLD.ms) return false
  held()
  return true
}
/** The hold counts from now: when the click is taken, and again when what it changes shows, however long that took. */
const held = () => void (ACCEPT_HOLD.at = Date.now())

/** Only the copy that was offered goes: the next one of the piece, different work nobody has seen, is offered then. */
export const discardLeft = async (left: LeftPiece) => {
  if (!takeAnswer()) return
  await answered(left, false)
  await lookAgain()
  held()
}

/** Puts a copy on the table: over the saved piece, or whole when the server does not have it. */
export const recoverLeft = async (left: LeftPiece) => {
  const { projectId } = L.getState()
  if (!projectId || !takeAnswer()) return
  openCtrl?.abort()
  // a name of its own is not that of other work this browser has
  const kept = await namesKept(projectId)
  if (!(await leavePiece()) || inHand()) return
  if (L.getState().projectId !== projectId || (left.project !== projectId && !online())) return
  const { list } = L.getState(), names = list.map((x) => x.name), own = left.project === projectId
  // never saved, so a saved piece of its name is another one: it does not go over it
  const another = own && !left.comp.rev && !!list.find((x) => x.name === left.comp.name)?.rev
  if (own && names.includes(left.comp.name) && !another) {
    // another piece took its place, or it could not be opened: the copy and the offer stay
    if (!(await openComposition(left.comp.name, left))) return
    L.setState({ composeWith: null })
  } else {
    // made with no typeface open, or never saved: it never takes the place of a saved piece
    const comp = own && !another ? left.comp : { ...left.comp, name: freeName(left.comp.name, [...names, ...kept]) }
    // with no server, or before the list is in, nothing says what was saved: the piece keeps the revision it was made on
    const serverRev = own && (!online() || L.getState().loading) ? comp.rev ?? 0 : 0
    L.setState({ comp, saved: null, unanswered: [], copied: null, serverRev, serverMark: serverRev ? left.mark ?? undefined : null, past: [], future: [], gestureStart: null, dirty: true, conflict: null, error: null, selected: null, previewProposal: null, composeWith: null })
    if (another) tellRenamed(left.comp.name, comp.name)
  }
  if (await backUpPiece()) {
    // under another name it is another piece: the older copies of that name are not its own
    await answered(left, !another)
    // read-only, the piece left to recover this one is offered too, and so is other work of its name
    void lookAgain()
  } else {
    // nothing more can be kept: the copy stays, and a look on its way does not bring the offer back
    search++
    held()
    L.setState((s) => ({ left: s.left.filter((x) => !sameCopy(x, left)) }))
    // one that was only in memory is on the table now
    if (inMemory(left)) await letGo(left).then(lookAgain)
  }
  resave()
}

let search = 0
/** Unsaved pieces of this project in this browser, or made with no typeface open. What the server already has is let go. */
const findLeft = async (projectId: string): Promise<void> => {
  const mine = ++search, before = drops, found: LeftPiece[] = []
  // with no server, a piece made with no typeface could take the name of a saved one: its offer waits
  for (const c of [...(await readable(projectId)), ...(projectId === 'local' || !online() ? [] : await readable('local'))]) {
    // replaced by a later look: nothing more is asked
    if (mine !== search) return
    const s = L.getState(), name = c.comp.name, own = c.project === projectId
    // what is on the table is already in view
    if (c.window === windowId && own && s.comp?.name === name) continue
    if (found.some((x) => x.project === c.project && x.comp.name === name)) continue
    const saved = own && s.list.some((x) => x.name === name) ? await api.lettering.get(projectId, name).catch(() => null) : null
    if (saved && sameContent(saved, c.comp)) await dropPiece(projectId, name, c.window)
    else found.push(c)
  }
  // this window's own may have been forgotten since it was read
  if (mine === search && before !== drops && found.some((c) => c.window === windowId)) return findLeft(projectId)
  // one that came back to the table meanwhile is not left
  if (mine === search && L.getState().projectId === projectId) L.setState({ left: found.filter((c) => !isOutdone(c)) })
}

/** No server and nothing open: the last unsaved piece opens, and is saved when the server is back. */
const openLeft = async (projectId: string) => {
  const [left] = await readable(projectId)
  if (L.getState().comp || L.getState().projectId !== projectId) return
  if (!left) return L.setState({ uncopied: !(await canKeep()) })
  // what is on the table is no longer on offer
  L.setState((s) => ({ comp: left.comp, saved: null, unanswered: [], copied: null, serverRev: left.comp.rev ?? 0, serverMark: left.comp.rev ? left.mark ?? undefined : null, past: [], future: [], gestureStart: null, dirty: true, conflict: null, error: null, selected: null, left: s.left.filter((x) => x.project !== projectId || x.comp.name !== left.comp.name) }))
  // nobody has answered anything: the older copies of the piece stay, to be offered
  if (left.window !== windowId) await tabled(left)
}

/** Debounced autosave after the last committed edit (never mid-gesture). */
export const startLetteringAutosave = () => {
  let t: ReturnType<typeof setTimeout> | undefined
  const close = () => L.getState().endGesture(), ends = ['blur', 'pagehide', 'pointercancel'] as const
  ends.forEach((e) => window.addEventListener(e, close))
  let copy: ReturnType<typeof setTimeout> | undefined
  const stop = L.subscribe((s, prev) => {
    // read-only, a piece is left with its copy: it is on offer from then on
    if (prev.comp && s.comp?.name !== prev.comp.name && s.projectId === prev.projectId && s.projectId && useStore.getState().readOnly && online()) void findLeft(s.projectId)
    if (s.comp !== prev.comp && (s.dirty || s.gestureStart)) {
      clearTimeout(copy)
      copy = setTimeout(() => (copy = undefined, void backUpPiece()), 400)
    }
    const gestureEnded = !!prev.gestureStart && !s.gestureStart
    if ((s.comp === prev.comp && !gestureEnded) || !s.dirty || s.gestureStart || s.conflict) return
    clearTimeout(t)
    t = setTimeout(() => (t = undefined, resave()), 900)
  })
  // what could not go while there was no lab to take it goes once there is, whether or not a view is there to ask for it. A piece of no typeface has nowhere to go
  const takes = (s: { server: string; readOnly: boolean }) => s.server === 'online' && !s.readOnly
  const back = useStore.subscribe((s, was) => { if (takes(s) && !takes(was) && L.getState().projectId !== 'local') resave() })
  return () => {
    attempt(close)
    stop()
    back()
    ends.forEach((e) => window.removeEventListener(e, close))
    const owed = t !== undefined || copy !== undefined
    clearTimeout(t)
    clearTimeout(copy)
    clearTimeout(retry)
    if (owed) guardPiece()
  }
}

/** The piece on the table is not the one this proposal was made on: accepting replaces what changed since, too. */
export const outdated = (p: LetteringProposal, s: Pick<LState, 'serverRev' | 'dirty'>) => s.dirty || s.serverRev !== p.baseRev

const NOT_SAVED = 'La propuesta no se aceptó porque la pieza no se pudo guardar. Guárdala y acéptala otra vez.'
/** After an Accept that did something, or an answer to an offer, the next of either is ignored for `ms`: the second half of a double click lands on what took its place. */
export const ACCEPT_HOLD = { ms: 1000, at: 0 }

/** Where the note that goes with a proposal's Accept is: none if nothing is replaced or there are versions to choose between, the strip over the canvas while it is in preview, else under the proposal. */
export const acceptNoteId = (p: LetteringProposal, s: Pick<LState, 'comp' | 'list' | 'previewProposal' | 'composeWith' | 'conflict'>) => {
  // nothing is accepted before that choice is made
  if (s.conflict) return undefined
  if (s.comp?.name !== p.name && !s.list.some((x) => x.name === p.name)) return undefined
  return s.previewProposal === p.id && !s.composeWith ? 'accept-note' : `accept-note-${p.id}`
}

/** Accepting is one undo step, over the piece as the designer has it: what is open is saved first, and the server refuses if that is no longer the saved one. */
export const acceptLetteringProposal = async (pid: string) => {
  const { proposals, projectId } = L.getState(), prop = proposals.find((p) => p.id === pid)
  if (!prop) return L.setState({ previewProposal: null })
  if (preparing || accepting || Date.now() - ACCEPT_HOLD.at < ACCEPT_HOLD.ms) return
  preparing = true
  try {
    if (!(await leavePiece())) return L.getState().conflict ? acceptRefused('piece', 'choose', pid) : toast(NOT_SAVED, 'error', `proposal:${pid}`)
    if (L.getState().comp?.name !== prop.name && L.getState().list.some((x) => x.name === prop.name)) {
      await openComposition(prop.name)
      // nobody has looked at what was saved since: the piece is shown as saved, and accepting takes another click
      if (L.getState().comp?.name === prop.name && outdated(prop, L.getState())) return (ACCEPT_HOLD.at = Date.now()), toast(ACCEPT_OUTDATED, 'error', `proposal:${pid}`)
    }
  } finally {
    preparing = false
  }
  const { comp, serverRev, serverMark, list } = L.getState(), open = comp?.name === prop.name
  // another typeface took its place; it could not be opened, and the error is already in view; somebody was typing on the open piece when it arrived,
  // which says nothing and leaves the proposal to be accepted again; or this is the second click
  if (L.getState().projectId !== projectId || accepting || (!open && list.some((x) => x.name === prop.name))) return
  accepting = true
  let refused = false, done = false
  const still = here()
  try {
    const answer = await acceptOnce(pid, (key) => api.lettering.accept(pid, open ? serverRev : 0, open ? serverMark ?? undefined : null, key), () => api.lettering.stands(projectId!, pid)), now = L.getState()
    done = !answer
    resolved(projectId!, pid)
    toast('Propuesta de lettering aceptada.', undefined, `proposal:${pid}`)
    // still on the table: another piece opened meanwhile, or this one opened again, is not replaced
    const same = open ? still() : now.comp === comp && !now.dirty && !now.gestureStart
    if (now.projectId !== projectId || !same) return
    // the answer is lost: what is on the table meets the lab's below, and what is not is opened
    if (!answer) return void (open || (await openComposition(prop.name)))
    const { composition } = answer
    // work done while the lab answered is not covered: the designer chooses, as with a typeface
    if (open && !sameContent(now.comp!, comp)) return L.setState({ conflict: composition })
    if (!open) L.setState({ comp: null })
    replacePiece(composition, `Aceptar: ${prop.title}`)
  } catch (e) {
    // another piece in the place of the one seen, told by its mark or by its number
    refused = isReplaced(e) || (e instanceof ApiError && e.status === 409 && e.message === ACCEPT_OUTDATED)
    if (!refused) sayNotAccepted(pid, prop.title, e)
  } finally {
    accepting = false
    // from the answer: that is when the proposal's row leaves the list
    ACCEPT_HOLD.at = Date.now()
    hushed = refused || done
    try {
      if (refused) await meetRefused(projectId!, prop.name, comp, pid)
      await catchUpLettering()
    } finally {
      hushed = false
    }
  }
}

/** After a refused accept: the lab's piece is read and put on the table, and only then said. `on`: what was on it when the accept was sent. */
const meetRefused = async (projectId: string, name: string, on: Composition | null, pid: string) => {
  const open = on?.name === name
  const onTable = () => ((s) => s.projectId === projectId && (open ? s.comp?.name === name : s.comp === on))(L.getState())
  let still: () => boolean, read: Composition | null
  // an event may bring a later one while this one is read
  do {
    still = here()
    read = await api.lettering.get(projectId, name).catch(() => null)
    if (!onTable()) return
  } while (read && open && !still())
  if (!read) return acceptRefused('piece', 'unread', pid)
  // not opened, or a choice to make: that is on screen already
  if (!open) return void ((await openComposition(name)) && !L.getState().conflict && acceptRefused('piece', 'changed', pid))
  await adoptSaved(name, read.rev ?? 0, '', markOf(read) ?? undefined, read)
  const s = L.getState()
  if (s.projectId !== projectId || s.comp?.name !== name) return
  // edited meanwhile: the edit stays, and which of the two is the designer's choice
  if (!s.saved || !sameContent(read, s.saved)) return void L.setState({ conflict: read })
  acceptRefused('piece', 'changed', pid)
}

export const rejectLetteringProposal = async (pid: string) => {
  const { projectId: own } = L.getState()
  await api.lettering.reject(pid).then(() => (own && resolved(own, pid), useStore.getState().settle(`proposal:${pid}`)), (e) => toast(errText(e), 'error', `proposal:${pid}`))
  const { projectId, previewProposal } = L.getState()
  if (previewProposal === pid) L.setState({ previewProposal: null })
  if (projectId) await refreshProposals(projectId)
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
    void adoptSaved(String(data.name), Number(data.rev), String(data.author ?? ''), typeof data.mark === 'string' ? data.mark : undefined, undefined, typeof data.from === 'string' ? data.from : undefined)
  }
}

/** The same, for whatever happened while no events arrived. */
export const catchUpLettering = async () => {
  const { projectId } = L.getState()
  if (!projectId) return
  // edits that ran out of retries while the server was away
  resave()
  void refreshProposals(projectId)
  await refreshList(projectId, true)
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
  useBroken((s) => s.types)
  return lacking(comp)
}
/** What the stage, and every control it disables, says of a typeface the lab does not have. */
export const lackSays = ({ id, caption }: Lack) => {
  const shut = useBroken.getState().types.some((t) => t.id === id)
  if (caption) return shut
    ? `El pie de esta pieza usa “${id}”, que no se puede abrir. En el menú de tipografías pone por qué.`
    : `El pie de esta pieza usa “${id}”, que no está en el laboratorio. Si la eliminaste, recupérala desde la Papelera.`
  return shut
    ? `Esta pieza toma sus letras de “${id}”, que no se puede abrir. En el menú de tipografías pone por qué.`
    : `Esta pieza toma sus letras de “${id}”, que no está en el laboratorio. Si la eliminaste, recupérala desde la Papelera.`
}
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
