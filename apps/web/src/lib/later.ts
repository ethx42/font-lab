import type { Project } from '@lab/engine'
import { parseComposition, type Composition } from '@lab/lettering'
import { api, ApiError } from './api'
import { markOf, type Basis } from './mark'
import { sanitize } from './persistence'

/** A typeface, or a `piece` of it. */
export type Doc = { project: string; piece?: string }
/** A document of the lab, as it was here. */
export type Had = { doc: object; serverRev: number; serverMark: Basis }

const plain = ({ rev: _, updatedAt: __, ...work }: { rev?: number; updatedAt?: string }) => JSON.stringify(work)
/** The lab's side of either. */
export const inLab = ({ project, piece }: Doc) => piece
  ? { now: () => api.lettering.get(project, piece), history: () => api.lettering.history(project, piece), save: (rev: number) => api.lettering.revision(project, piece, rev), work: (d: object) => plain(parseComposition(d)) }
  : { now: () => api.getProject(project), history: () => api.history(project), save: (rev: number) => api.revision(project, rev), work: (d: object) => plain(sanitize(d as Project)) }

/** Whether what was here, saved, is later than what the lab has now: the lab lost it, or went back to before it. What cannot be told counts as later, since then the designer is asked. */
export const later = async (it: Doc, had: Had, now: Project | Composition) => {
  const { history, save, work } = inLab(it)
  if (had.serverMark && had.serverMark === markOf(now)) return false
  try {
    if (work(had.doc) === work(now)) return false
    if ((now.rev ?? 0) < had.serverRev) return true
    const saves = await history().catch((e) => { if (e instanceof ApiError && e.status === 404) return null; throw e })
    // a lab that keeps no history of it says nothing of having gone back
    if (!saves?.length) return false
    if (now.rev === had.serverRev || saves.some((e) => e.rev > had.serverRev && e.recovers !== undefined && e.recovers < had.serverRev)) return true
    // asked for last: after a recovery it is the damaged one
    return work(await save(had.serverRev)) !== work(had.doc)
  } catch {
    return true
  }
}
