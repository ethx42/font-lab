import type { Project } from '@lab/engine'
import { parseComposition, type Composition } from '@lab/lettering'
import { api, ApiError, type Trouble } from './api'
import { askAgain, brokenType, loadBroken, readBroken, type Broken } from './damaged'
import { catchUpLettering, choosePiece, switchProject, useLettering } from './lettering'
import { markOf, type Basis } from './mark'
import { expect, look, readUrl, sanitize, saveNow, syncProjects } from './persistence'
import { ls, useStore } from './store'

const S = useStore, L = useLettering
type Lettering = ReturnType<typeof L.getState>

const onScreen = ({ project, piece }: Broken) => (piece ? L.getState().projectId === project && L.getState().comp?.name === piece : S.getState().project.id === project)
const open = async (broken: Broken) => {
  if (!broken.piece) return void (await switchProject(broken.project))
  if (S.getState().project.id === broken.project) await choosePiece(broken.piece)
  if (onScreen(broken)) L.setState({ composeWith: null })
}
/** `wanted`: whoever asked is still there. Closed meanwhile, it is not put over what they went on to. */
type Wanted = () => boolean

/** What is on screen, and what it was made on. */
type Shown = { doc: object; comp?: Composition | null; saved?: Composition | null; past?: Lettering['past']; future?: Lettering['future']; serverRev: number; serverMark: Basis; dirty: boolean }
export const shown = (broken: Broken): Shown | null => {
  if (!onScreen(broken)) return null
  if (!broken.piece) return (({ project, gestureStart, serverRev, serverMark, dirty }) => ({ doc: gestureStart ?? project, serverRev, serverMark, dirty }))(S.getState())
  return (({ comp, gestureStart, saved, past, future, serverRev, serverMark, dirty }) => ({ doc: gestureStart ?? comp!, comp, saved, past, future, serverRev, serverMark, dirty }))(L.getState())
}

/** What was on screen when the designer was asked: recovered by another window since, the lab's piece took its place by itself. A typeface went to a snapshot, with its notice. */
export const since = (broken: Broken, asked: Shown | null) => {
  const now = shown(broken)
  return broken.piece && asked && !asked.dirty && now && !now.dirty && now.doc !== asked.doc && markOf(now.doc) ? asked : now
}

const plain = ({ rev: _, updatedAt: __, ...work }: { rev?: number; updatedAt?: string }) => JSON.stringify(work)
/** The lab's side of either. */
const inLab = ({ project, piece }: Broken) => piece
  ? { now: () => api.lettering.get(project, piece), history: () => api.lettering.history(project, piece), save: (rev: number) => api.lettering.revision(project, piece, rev), work: (d: object) => plain(parseComposition(d)) }
  : { now: () => api.getProject(project), history: () => api.history(project), save: (rev: number) => api.revision(project, rev), work: (d: object) => plain(sanitize(d as Project)) }

/** Whether what was here, saved, is later than what the lab has now: the lab lost it, or went back to before it. What cannot be told counts as later, since then the designer is asked. */
const later = async (broken: Broken, had: Shown, now: Project | Composition) => {
  const { history, save, work } = inLab(broken)
  if (had.serverMark && had.serverMark === markOf(now)) return false
  try {
    if (work(had.doc) === work(now)) return false
    if ((now.rev ?? 0) <= had.serverRev) return true
    if ((await history()).some((e) => e.rev > had.serverRev && e.recovers !== undefined && e.recovers < had.serverRev)) return true
    // asked for last: after a recovery it is the damaged one
    return work(await save(had.serverRev)) !== work(had.doc)
  } catch {
    return true
  }
}

/** What was here stays, as work not saved, with the lab's as the other choice. Without `now`, which could not be read, its save asks. */
const stay = (broken: Broken, had: Shown | null, now?: Project | Composition | null) => {
  const here = shown(broken)
  if (!here || !had || had.dirty || here.dirty) return
  if (!broken.piece) return void (here.doc === had.doc && S.setState({ dirty: true }))
  // straight from the lab: another save took its place, which is in the lab. Anything else is of the designer, and stays
  const { comp, gestureStart } = L.getState(), came = here.doc !== had.doc
  if (came && (gestureStart || !markOf(comp))) return
  const conflict = came && (comp!.rev ?? 0) > (now?.rev ?? 0) ? comp : (now as Composition | null | undefined)
  // a new object, so that this browser keeps its copy and the autosave sends it
  const again = came || !gestureStart || gestureStart === comp ? { ...(had.comp as Composition) } : comp!
  L.setState({ ...(came && { saved: had.saved, past: had.past, future: had.future, serverRev: had.serverRev, serverMark: had.serverMark, selected: null }), comp: again, ...(gestureStart && gestureStart === comp && { gestureStart: again }), dirty: true, ...(conflict && { conflict }) })
}

/**
 * The lists again, and the document on the table: the one way in for whatever the lab has after a recovery, whoever made it and however it was known.
 * `had`: what was on screen when it was asked for. This page may hold its only good copy, so when it is later than the lab's the designer chooses.
 * `heard`: from then on what others save is heard again.
 */
const bring = async (broken: Broken, wanted: Wanted, had: Shown | null, heard: () => void) => {
  const { project, piece } = broken
  if (piece && L.getState().projectId !== project) return
  if (had && !had.dirty) {
    const now = await inLab(broken).now().catch(() => null)
    if (!now || (await later(broken, had, now))) stay(broken, had, now)
    // not read: nothing takes the place of what is here
    if (!now && piece) return
  }
  heard()
  await (piece ? catchUpLettering() : Promise.all([syncProjects(), loadBroken()]))
  if (!onScreen(broken)) return void (wanted() && (await open(broken)))
  if (piece) return
  const met = await look(project, { reason: '409' })
  if (met === 'send') return saveNow()
  // the echo of the recovery may have put the choice up first, as if somebody else had saved
  if (met === 'conflict') S.setState((s) => ({ conflict: s.conflict && { remote: s.conflict.remote, reason: '409' } }))
}

/** As the lab has it by now: with its trouble, without it, or undefined when it is not there any more. */
const rowOf = async ({ project, piece }: Broken): Promise<{ trouble?: Trouble } | undefined> =>
  piece ? (await api.lettering.list(project)).find((x) => x.name === piece) : [...(await readBroken()), ...(await api.listProjects())].find((p) => p.id === project)

const NO_ANSWER = 'El laboratorio no respondió. Comprueba que sigue en marcha y vuelve a intentarlo.'
/** The words of the lab, when it was the lab that answered. */
const said = (e: unknown) => (e instanceof ApiError && (e.body as { error?: unknown } | null)?.error ? e.message : NO_ANSWER)

/** What the dialog says next, or null once the document is on the table. */
export type Next = { trouble: Trouble; error: string } | null

/** The way to it, for whoever closed the dialog. */
const opening = (broken: Broken, wanted: Wanted) => (wanted() ? undefined : { label: 'Abrir', run: () => open(broken), can: () => !onScreen(broken) && (!broken.piece || S.getState().project.id === broken.project) })

/** Looked at again: it may be put right by now, or have a way back. `error`: what to say when it is as it was. */
export const lookAgain = async (broken: Broken, wanted: Wanted = () => true, { had = shown(broken), heard = () => {}, error = `«${broken.label}» sigue sin poderse abrir.` }: { had?: Shown | null; heard?: () => void; error?: string } = {}): Promise<Next> => {
  const { toast } = S.getState()
  let row: { trouble?: Trouble } | undefined
  try {
    row = await rowOf(broken)
  } catch (e) {
    return stay(broken, had), { trouble: broken.trouble, error: said(e) }
  }
  // it may be put right yet, after this was told, with something earlier than what is here
  if (row?.trouble) return stay(broken, had), { trouble: row.trouble, error }
  toast(row ? { text: `«${broken.label}» ya se puede abrir.`, action: opening(broken, wanted) } : { text: `«${broken.label}» ya no está en el laboratorio.` })
  if (!row) heard()
  await (row ? bring(broken, wanted, had, heard) : broken.piece ? catchUpLettering() : Promise.all([syncProjects(), loadBroken()]))
  return null
}

/** From `rev`, as a new revision. An answer that never came may be of one that was done, so what is there is looked at. */
export const repair = async (broken: Broken, rev: number, wanted: Wanted = () => true, had = shown(broken)): Promise<Next> => {
  const { project, piece, label, trouble } = broken
  // the echo of the open typeface is met here, with what is on screen; what others save meanwhile, of anything else, is heard as ever
  const mine = !!had && !piece, heard = () => { if (mine) expect.accepting = false }
  if (mine) expect.accepting = expect.quiet = true
  try {
    const { from, kept } = await (piece ? api.lettering.repair(project, piece, trouble.digest!, rev) : api.repair(project, trouble.digest!, rev))
    S.getState().toast({ text: `«${label}» está de vuelta, como en su revisión ${from}.${kept ? ` El archivo dañado sigue en su carpeta: «${kept}».` : ''}`, keep: true, action: opening(broken, wanted) })
    await bring(broken, wanted, had, heard)
    return null
  } catch (e) {
    return await lookAgain(broken, wanted, { had, heard, error: said(e) })
  } finally {
    if (mine) expect.accepting = expect.quiet = false
  }
}

/** The piece's list, after a save that failed: it is what tells that its file broke. */
const relist = async () => {
  const { projectId, list: was } = L.getState(), list = projectId && (await api.lettering.list(projectId).catch(() => null))
  if (list && L.getState().list === was) L.setState({ list })
}

/** What cannot be opened is looked for when the lab answers, and when it does not take a save. One that was to open, and gave its place to another, is said. */
export const startBroken = () => {
  const tell = async (id: string | null) => {
    const p = (await loadBroken())?.find((x) => x.id === id), { projects, toast } = S.getState()
    // with none that opens, the page lists them all
    if (p && projects.length) toast({ text: `«${brokenType(p).label}» no se puede abrir, así que se abrió otra tipografía.`, tone: 'error', action: askAgain(p) })
  }
  const stops = [
    S.subscribe((s, was) => {
      if (s.unsaved && s.unsaved !== was.unsaved) void loadBroken()
      if (s.server === 'online' && was.server !== 'online') void tell(s.project.id === 'local' ? readUrl().project ?? ls.get<string | null>('fontlab:lastProject', null) : s.dirty ? null : s.project.id)
    }),
    L.subscribe((s, was) => { if (s.failure && s.failure !== was.failure) void relist() }),
  ]
  return () => stops.forEach((stop) => stop())
}
