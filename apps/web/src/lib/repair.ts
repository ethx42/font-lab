import type { Composition } from '@lab/lettering'
import { api, ApiError, type Trouble } from './api'
import { aboutOf, askAgain, brokenType, isBroken, loadBroken, readBroken, useBroken, type Broken } from './damaged'
import { inLab, later, type Had } from './later'
import { adoptSaved, catchUpLettering, choosePiece, keepOnTable, recovery, switchProject, useLettering } from './lettering'
import { markOf } from './mark'
import { expect, isGone, look, readUrl, saveNow, syncProjects } from './persistence'
import { ls, useStore } from './store'

const S = useStore, L = useLettering

const onScreen = ({ project, piece }: Broken) => (piece ? L.getState().projectId === project && L.getState().comp?.name === piece : S.getState().project.id === project)
const open = async (broken: Broken) => {
  if (!broken.piece) return void (await switchProject(broken.project))
  if (S.getState().project.id === broken.project) await choosePiece(broken.piece)
  if (onScreen(broken)) L.setState({ composeWith: null })
}
/** `wanted`: whoever asked is still there. Closed meanwhile, it is not put over what they went on to. */
type Wanted = () => boolean

/** What is on screen, and what it was made on. */
type Shown = Had & { dirty: boolean }
export const shown = (broken: Broken): Shown | null => {
  if (!onScreen(broken)) return null
  const { gestureStart, serverRev, serverMark, dirty } = broken.piece ? L.getState() : S.getState()
  return { doc: gestureStart ?? (broken.piece ? L.getState().comp! : S.getState().project), serverRev, serverMark, dirty }
}

/** What was here stays, as work not saved: its save asks, or goes. */
const stay = (broken: Broken, had: Shown | null) => {
  const here = shown(broken)
  // another in its place came from the lab, which went on from this one
  if (!here || !had || had.dirty || here.dirty || here.doc !== had.doc) return
  if (broken.piece) keepOnTable()
  else S.setState({ dirty: true })
}

/**
 * The lists again, and the document on the table: the one way in for whatever the lab has after a recovery, whoever made it and however it was known.
 * `had`: what was on screen when it was asked for. This page may hold its only good copy, so when it is later than the lab's the designer chooses.
 * `heard`: from then on what others save is heard again.
 */
const bring = async (broken: Broken, wanted: Wanted, had: Shown | null, heard: () => void) => {
  const { project, piece } = broken
  if (piece) {
    if (L.getState().projectId !== project) return
    if (had && !had.dirty) {
      const now = await inLab(broken).now().catch(() => null)
      // not read: nothing takes the place of what is here
      if (!now) return stay(broken, had)
      await adoptSaved(piece, now.rev ?? 0, '', markOf(now) ?? undefined, now as Composition)
    }
    await catchUpLettering()
    return void (!onScreen(broken) && wanted() && (await open(broken)))
  }
  if (had && !had.dirty) {
    const now = await inLab(broken).now().catch(() => null)
    if (!now || (await later(broken, had, now))) stay(broken, had)
  }
  heard()
  await Promise.all([syncProjects(), loadBroken()])
  if (!onScreen(broken)) return void (wanted() && (await open(broken)))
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
const opening = (broken: Broken, wanted: Wanted) => (wanted() ? undefined : { label: 'Abrir', run: () => open(broken), can: () => !onScreen(broken) && !isGone(broken.project) && !isBroken(broken) && (!broken.piece || S.getState().project.id === broken.project) })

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
  toast(row ? { about: aboutOf(broken), text: `«${broken.label}» ya se puede abrir.`, action: opening(broken, wanted) } : { about: aboutOf(broken), text: `«${broken.label}» ya no está en el laboratorio.` })
  if (!row) heard()
  await (row ? bring(broken, wanted, had, heard) : broken.piece ? catchUpLettering() : Promise.all([syncProjects(), loadBroken()]))
  return null
}

/** From `rev`, as a new revision. An answer that never came may be of one that was done, so what is there is looked at. */
export const repair = async (broken: Broken, rev: number, wanted: Wanted = () => true, had = shown(broken)): Promise<Next> => {
  const { project, piece, label, trouble } = broken
  // the echo of the open typeface is met here, with what is on screen; what others save meanwhile, of anything else, is heard as ever.
  // That of a piece is met as it comes, by the same rule, and is only not announced
  const type = !!had && !piece, heard = () => { if (type) expect.accepting = false }
  if (type) expect.accepting = expect.quiet = true
  else if (had) recovery.quiet = true
  try {
    const { from, kept } = await (piece ? api.lettering.repair(project, piece, trouble.digest!, rev) : api.repair(project, trouble.digest!, rev))
    S.getState().toast({ about: aboutOf(broken), text: `«${label}» está de vuelta, como en su revisión ${from}.${kept ? ` El archivo dañado sigue en su carpeta: «${kept}».` : ''}`, keep: true, action: opening(broken, wanted) })
    await bring(broken, wanted, had, heard)
    return null
  } catch (e) {
    return await lookAgain(broken, wanted, { had, heard, error: said(e) })
  } finally {
    if (type) expect.accepting = expect.quiet = false
    else if (had) recovery.quiet = false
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
    if (p && projects.length) toast({ about: aboutOf(brokenType(p)), text: `«${brokenType(p).label}» no se puede abrir, así que se abrió otra tipografía.`, tone: 'error', action: askAgain(p) })
  }
  const stops = [
    S.subscribe((s, was) => {
      if (s.unsaved && s.unsaved !== was.unsaved) void loadBroken()
      // one of them can be opened by now: another window recovered it
      if (s.projects !== was.projects && useBroken.getState().types.some((t) => s.projects.some((p) => p.id === t.id))) void loadBroken()
      if (s.server === 'online' && was.server !== 'online') void tell(s.project.id === 'local' ? readUrl().project ?? ls.get<string | null>('fontlab:lastProject', null) : s.dirty ? null : s.project.id)
    }),
    L.subscribe((s, was) => { if (s.failure && s.failure !== was.failure) void relist() }),
  ]
  return () => stops.forEach((stop) => stop())
}
