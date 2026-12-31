import { api, ApiError, type Trouble } from './api'
import { askAgain, brokenType, loadBroken, readBroken, type Broken } from './damaged'
import { catchUpLettering, choosePiece, switchProject, useLettering } from './lettering'
import { markOf } from './mark'
import { expect, look, readUrl, saveNow, syncProjects } from './persistence'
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

/**
 * The lists again, and the document on the table. What is on screen and not saved goes over it or is compared with it: the page's one rule for a document that comes from the lab.
 * `had`: the piece that was here, saved at a later revision than the one it went back to. This page may hold its only good copy, so the designer chooses.
 */
const bring = async (broken: Broken, wanted: Wanted, had?: ReturnType<typeof L.getState>) => {
  const { project, piece } = broken
  if (piece) {
    if (L.getState().projectId !== project) return
    if (had && !L.getState().dirty) {
      const conflict = await api.lettering.get(project, piece).catch(() => null)
      const { comp, dirty, gestureStart, serverMark } = L.getState()
      // still the piece that was here, or what its recovery put in its place: anything else came later, and stays
      if (conflict && onScreen(broken) && !dirty && !gestureStart && (comp === had.comp || serverMark === markOf(conflict))) L.setState({ comp: had.comp, conflict, dirty: true })
    }
    await catchUpLettering()
  } else await Promise.all([syncProjects(), loadBroken()])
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
export const lookAgain = async (broken: Broken, wanted: Wanted = () => true, error = `«${broken.label}» sigue sin poderse abrir.`): Promise<Next> => {
  const { toast } = S.getState()
  let row: { trouble?: Trouble } | undefined
  try {
    row = await rowOf(broken)
  } catch (e) {
    return { trouble: broken.trouble, error: said(e) }
  }
  if (row?.trouble) return { trouble: row.trouble, error }
  toast(row ? { text: `«${broken.label}» ya se puede abrir.`, action: opening(broken, wanted) } : { text: `«${broken.label}» ya no está en el laboratorio.` })
  await (row ? bring(broken, wanted) : broken.piece ? catchUpLettering() : Promise.all([syncProjects(), loadBroken()]))
  return null
}

/** From `rev`, as a new revision. An answer that never came may be of one that was done, so what is there is looked at. */
export const repair = async (broken: Broken, rev: number, wanted: Wanted = () => true): Promise<Next> => {
  const { project, piece, label, trouble } = broken, here = onScreen(broken), had = L.getState()
  // the echo of the open typeface is met here, with what is on screen; what others save meanwhile, of anything else, is heard as ever
  if (here && !piece) expect.accepting = expect.quiet = true
  try {
    const { from, kept } = await (piece ? api.lettering.repair(project, piece, trouble.digest!, rev) : api.repair(project, trouble.digest!, rev))
    expect.accepting = false
    // saved here at a later revision, which the lab does not have any more: it is work that is only here
    if (here && !piece && onScreen(broken) && S.getState().serverRev > from) S.setState({ dirty: true })
    S.getState().toast({ text: `«${label}» está de vuelta, como en su revisión ${from}.${kept ? ` El archivo dañado sigue en su carpeta: «${kept}».` : ''}`, keep: true, action: opening(broken, wanted) })
    await bring(broken, wanted, here && piece && !had.dirty && had.serverRev > from ? had : undefined)
    return null
  } catch (e) {
    expect.accepting = false
    return await lookAgain(broken, wanted, said(e))
  } finally {
    expect.accepting = expect.quiet = false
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
