import { z } from 'zod'
import { allDefs, libraryOf, projectProblem, type Project } from '@lab/engine'
import '@lab/lettering'
import { badRequest } from './errors'
import { ProjectSchema } from './specs'

/** What only the library's own module knows of its knobs. */
const speciesProblem = (p: Project) => p.masters.map((m) => libraryOf(p.library)?.problem?.(m.params)).find(Boolean) ?? null

/** The door of every project that is stored or drawn from outside (client, patch, history, bin): 400 with the reason, or the same object untouched. */
export const checkProject = (p: Project, what = 'invalid project'): Project => {
  const r = ProjectSchema.safeParse(p), why = r.success ? projectProblem(p) ?? speciesProblem(p) : z.prettifyError(r.error)
  if (why) throw badRequest(`${what}: ${why}`)
  return p
}

export const hasGlyph = (p: Project, name: string) => allDefs(p).some((d) => d.name === name)
