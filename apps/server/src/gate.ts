import { z } from 'zod'
import { allDefs, projectFault, wholePlaces, type Project } from '@lab/engine'
import { LiquidStyleSchema } from '@lab/lettering'
import { badRequest } from './errors'
import { ProjectSchema } from './specs'

/** What only the library's own module knows of its knobs. */
const speciesFault = (p: Project) => {
  if (p.library !== 'liquid') return null
  const r = p.masters.map((m) => m.params.species && LiquidStyleSchema.safeParse(m.params.species.style)).find((x) => x?.error)
  return r?.error ? { fields: ['masters.params.species'], why: `species.style: ${z.prettifyError(r.error)}` } : null
}

/** The typeface with its places whole, or what keeps it from being stored: the parts of it that do not fit, as its file names them, and why, in English. */
export const examine = (p: Project): { whole: Project } | { fields: string[]; why: string } => {
  const r = ProjectSchema.safeParse(p)
  if (!r.success) return { fields: r.error.issues.map((i) => i.path.join('.')), why: z.prettifyError(r.error) }
  const whole = wholePlaces(p), fault = projectFault(whole)
  return fault ? { fields: [fault.field], why: fault.why } : speciesFault(whole) ?? { whole }
}

/** The door of every project that is stored or drawn from outside (client, patch, history, bin): 400 with the reason, or the typeface with its places whole, which is the same object when they already were. */
export const checkProject = (p: Project, what = 'invalid project'): Project => {
  const seen = examine(p)
  if ('why' in seen) throw badRequest(`${what}: ${seen.why}`)
  return seen.whole
}

export const hasGlyph = (p: Project, name: string) => allDefs(p).some((d) => d.name === name)
