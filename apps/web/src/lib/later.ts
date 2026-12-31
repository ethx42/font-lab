import type { Project } from '@lab/engine'
import { parseComposition, type Composition } from '@lab/lettering'
import { api, type HistoryEntry } from './api'
import { markOf, type Basis } from './mark'
import { sanitize, twice } from './persistence'

/** A typeface, or a `piece` of it. */
export type Doc = { project: string; piece?: string }
/** A document of the lab, as it was here. */
export type Had = { doc: object; serverRev: number; serverMark: Basis }

const plain = ({ rev: _, updatedAt: __, ...work }: { rev?: number; updatedAt?: string }) => JSON.stringify(work)
/** The lab's side of either. */
export const inLab = ({ project, piece }: Doc): { now: () => Promise<Project | Composition>; history: () => Promise<HistoryEntry[]>; save: (rev: number) => Promise<Project | Composition>; work: (d: object) => string } => piece
  ? { now: () => api.lettering.get(project, piece), history: () => api.lettering.history(project, piece), save: (rev) => api.lettering.revision(project, piece, rev), work: (d) => plain(parseComposition(d)) }
  : { now: () => api.getProject(project), history: () => api.history(project), save: (rev) => api.revision(project, rev), work: (d) => plain(sanitize(d as Project)) }

/** Whether what was here, saved, is later than what the lab has now: the lab lost it, or went back to before it. What cannot be told counts as later, since then the designer is asked. */
export const later = async (it: Doc, had: Had, now: Project | Composition) => {
  const { history, save, work } = inLab(it)
  if (had.serverMark && had.serverMark === markOf(now)) return false
  try {
    if (work(had.doc) === work(now)) return false
    if ((now.rev ?? 0) <= had.serverRev) return true
    const saves = await twice(history)
    // one that does not name it, or names nothing, cannot tell
    if (!saves.some((e) => e.rev === had.serverRev) || saves.some((e) => e.rev > had.serverRev && e.recovers !== undefined && e.recovers < had.serverRev)) return true
    // asked for last: after a recovery it is the damaged one
    return work(await twice(() => save(had.serverRev))) !== work(had.doc)
  } catch {
    return true
  }
}
