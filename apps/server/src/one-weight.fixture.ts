import { newProject, type Project } from '@lab/engine'

/** A new typeface with its first weight alone: its release has no variable font, so the search for its supports, which takes over a second a time, is not made. For what is not about the drawing. */
export const oneWeight = (id: string, family: string): Project => {
  const p = newProject(id, family)
  return { ...p, axes: [], instances: [], masters: p.masters.slice(0, 1).map((m) => ({ ...m, location: {} })) }
}
