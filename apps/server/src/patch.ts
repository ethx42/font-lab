import { isDeepStrictEqual } from 'node:util'
import { PARAM_SPECS, draws, isSkin, mergeEdit, patchLetters, skinDef, type Brief, type GlyphEditPatch, type LettersPatch, type Params, type Project } from '@lab/engine'
import { badRequest } from './errors'
import { checkProject, hasGlyph } from './gate'

export { draws, mergeEdit, type GlyphEditPatch }

/** Partial project changes an agent can propose. Applied onto the latest project at accept time. */
export type ProposalPatch = LettersPatch & {
  masters?: { id: string; params: Partial<Params> }[]
  kerning?: { auto?: boolean; strength?: number; manual?: Record<string, number | null> }
  meta?: Partial<Project['meta']>
  brief?: Partial<Brief>
  features?: Partial<Project['features']>
  /** restore a history snapshot instead of patching */
  restore?: number
}

export type Proposal = {
  id: string
  projectId: string
  author: string
  title: string
  rationale: string
  patch: ProposalPatch
  status: 'open' | 'accepted' | 'rejected'
  baseRev: number
  createdAt: string
  resolvedAt?: string
  appliedRev?: number
}

/** What the designer decides about: drawings, retouches, own glyphs, and the letters of an empty canvas. */
const drawnIn = (p: Project) => ({
  letters: Object.fromEntries(Object.entries(p.glyphEdits).flatMap(([n, { drawing, retouch }]) => (drawing || retouch ? [[n, { drawing, retouch }]] : []))),
  extra: p.extra ?? [],
  blank: p.blank ?? null,
})
/** Whether going from one state to the other changes any of it. */
export const redraws = (from: Project, to: Project) => !isDeepStrictEqual(drawnIn(from), drawnIn(to))

const specOf = new Map(PARAM_SPECS.map((s) => [s.key, s]))

/** Drop unknown keys, clamp numbers to PARAM_SPECS ranges, reject invalid options. */
export const clampParams = (params: Partial<Params>): Partial<Params> =>
  Object.fromEntries(
    Object.entries(params).flatMap(([k, v]) => {
      const spec = specOf.get(k as keyof Params)
      if (!spec) return []
      if (spec.options) return spec.options.includes(v as string) ? [[k, v]] : []
      if (typeof v !== 'number' || !Number.isFinite(v)) return []
      return [[k, Math.min(spec.max ?? v, Math.max(spec.min ?? v, v))]]
    }),
  )

/** Discrete params (`terminal`, `serif`) change topology, so they are family-wide. */
const familyWide = (patch: ProposalPatch): Partial<Params> =>
  Object.fromEntries((patch.masters ?? []).flatMap((m) => Object.entries(clampParams(m.params)).filter(([k]) => !specOf.get(k as keyof Params)?.interpolable)))

export const applyPatch = (p: Project, patch: ProposalPatch): Project => {
  for (const m of patch.masters ?? []) if (!p.masters.some((x) => x.id === m.id)) throw badRequest(`unknown master "${m.id}" (have: ${p.masters.map((x) => x.id).join(', ')})`)
  const shared = familyWide(patch)
  const masters = p.masters.map((m) => {
    const own = patch.masters?.find((x) => x.id === m.id)
    return own || Object.keys(shared).length ? { ...m, params: { ...m.params, ...(own ? clampParams(own.params) : {}), ...shared } } : m
  })
  const manual = { ...p.kerning.manual }
  for (const [pair, v] of Object.entries(patch.kerning?.manual ?? {})) v ? (manual[pair] = Math.round(v)) : delete manual[pair]
  const { auto = p.kerning.auto, strength = p.kerning.strength } = patch.kerning ?? {}
  if (patch.skin && !isSkin(patch.skin.id)) throw badRequest(`unknown skin "${patch.skin.id}"`)
  if (patch.skin?.retune && p.skin?.id !== patch.skin.id) throw badRequest(`la propuesta ajusta la piel «${skinDef(patch.skin.id).label}», que ya no está puesta`)
  const next: Project = {
    ...patchLetters(p, patch, masters),
    kerning: { auto, strength, manual },
    meta: { ...p.meta, ...patch.meta },
    brief: { ...p.brief, ...patch.brief },
    features: { ...p.features, ...patch.features },
  }
  const stranger = Object.entries(patch.glyphEdits ?? {}).find(([g, e]) => (e?.drawing || e?.retouch) && !hasGlyph(next, g))
  if (stranger) throw badRequest(`glyph "${stranger[0]}" is not in this typeface`)
  return checkProject(next, 'the change does not fit')
}
