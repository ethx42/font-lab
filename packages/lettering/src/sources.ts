import { sansSkeleton } from './engine-adapter'
import { organicPlan } from './organic/letter'
import { skeletonFor } from './organic/skeletons'
import type { LetterSource } from './types'

export { fontSource } from './engine-adapter'

/** Generative organic brush: hand-authored skeletons where they exist, sans-derived ones for every other character. */
export const organicSource = (): LetterSource => ({
  kind: 'organic',
  grown: true,
  spaceAdvance: 300,
  plan: (ctx) => {
    const sk = skeletonFor(ctx.char, ctx.override?.variant ?? 0) ?? sansSkeleton(ctx.char)
    return sk ? organicPlan(sk, ctx) : null
  },
})
