import { z } from 'zod'
import { allDefs, projectProblem, wholePlaces, type Project } from '@lab/engine'
import { LiquidStyleSchema } from '@lab/lettering'
import { badRequest } from './errors'
import { ProjectSchema } from './specs'

/** What only the library's own module knows of its knobs. */
const speciesProblem = (p: Project): string | null => {
  if (p.library !== 'liquid') return null
  const r = p.masters.map((m) => m.params.species && LiquidStyleSchema.safeParse(m.params.species.style)).find((x) => x?.error)
  return r?.error ? `species.style: ${z.prettifyError(r.error)}` : null
}

/** The door of every project that is stored or drawn from outside (client, patch, history, bin): 400 with the reason, or the typeface with its places whole, which is the same object when they already were. */
export const checkProject = (p: Project, what = 'invalid project'): Project => {
  const r = ProjectSchema.safeParse(p), whole = r.success ? wholePlaces(p) : p, why = r.success ? projectProblem(whole) ?? speciesProblem(whole) : z.prettifyError(r.error)
  if (why) throw badRequest(`${what}: ${why}`)
  return whole
}

export const hasGlyph = (p: Project, name: string) => allDefs(p).some((d) => d.name === name)
