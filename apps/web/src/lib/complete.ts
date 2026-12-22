import { completeFrom, completionPatches, drawnNames, type Completion, type CompletionGroup, type Project } from '@lab/engine'
import { applyPatch } from './proposals'

/** The letters that say most about the rest: two with stems and two round ones, one pair per case. */
export const FIRST = ['n', 'o', 'H', 'O']
export const lackingFirst = (p: Project) => { const drawn = new Set(drawnNames(p)); return FIRST.filter((n) => !drawn.has(n)) }

const landed = (p: Project, groups: CompletionGroup[]) => groups.reduce((q, g) => applyPatch(q, g.patch), p)
/** The project with those letters of a completion in it, by the same patches an agent would propose. */
export const completed = (p: Project, c: Completion, names?: string[]) => landed(p, completionPatches(p, c, names))
/** Whether taking those letters changes the knobs of the family too. */
export const movesKnobs = (p: Project, c: Completion, names: string[]) => completionPatches(p, c, names).some((g) => g.patch.masters?.length)

export { completeFrom, drawnNames, type Completion }
