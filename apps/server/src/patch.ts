import { PARAM_SPECS, fillEdits, type Brief, type FillPatch, type Drawing, type GlyphEdit, type OwnGlyph, type Params, type Project, type Retouch, type Skin, isSkin } from '@lab/engine'
import { badRequest } from './errors'
import { hasGlyph, projectProblem } from './gate'

/** An edit as proposed: `drawing` and `retouch` stay as they are when absent and go when null. */
export type GlyphEditPatch = Omit<GlyphEdit, 'drawing' | 'retouch'> & { drawing?: Drawing | null; retouch?: Retouch | null }

/** Partial project changes an agent can propose. Applied onto the latest project at accept time. */
export type ProposalPatch = {
  masters?: { id: string; params: Partial<Params> }[]
  glyphEdits?: Record<string, GlyphEditPatch | null>
  /** own glyphs to add, or to replace by name */
  extra?: OwnGlyph[]
  /** letters of the knobs that join an empty canvas */
  blank?: { kept: string[] }
  /** a completion: it only fills letters nobody has drawn, and the drawn ones stay as they look */
  fill?: true
  kerning?: { auto?: boolean; strength?: number; manual?: Record<string, number | null> }
  meta?: Partial<Project['meta']>
  brief?: Partial<Brief>
  features?: Partial<Project['features']>
  /** the finish over every letter; null takes it off */
  skin?: Skin | null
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

/** Whether a patch draws or adds letters: those wait for the designer even in auto mode. */
export const draws = (patch: ProposalPatch) =>
  !!patch.fill || !!patch.extra?.length || !!patch.blank?.kept.length || Object.values(patch.glyphEdits ?? {}).some((e) => e?.drawing !== undefined || e?.retouch !== undefined)

/**
 * A patch about the knobs replaces deltas, nudges, sidebearings and note, as ever, and leaves drawing and retouch alone.
 * One that draws keeps everything of the designer's but what the drawing takes over: the retouch and the nudges, and with an outline the param deltas too.
 */
export const mergeEdit = (cur: GlyphEdit | undefined, { drawing, retouch, ...knobs }: GlyphEditPatch): GlyphEdit => {
  const { drawing: hadDrawing, retouch: hadRetouch, paramDeltas, nudges, ...rest } = cur ?? {}
  const shape = drawing ? drawing : drawing === undefined ? hadDrawing : undefined, points = retouch ?? (retouch === undefined && drawing === undefined ? hadRetouch : undefined)
  const kept = drawing === undefined && retouch === undefined ? {} : { ...rest, ...(paramDeltas && drawing?.kind !== 'outline' && { paramDeltas }), ...(nudges && !drawing && { nudges }) }
  return { ...kept, ...knobs, ...(points && { retouch: points }), ...(shape && { drawing: shape }) }
}

const withOwn = (had: OwnGlyph[] = [], add: OwnGlyph[]) => [...had.filter((o) => !add.some((x) => x.name === o.name)), ...add]

export const applyPatch = (p: Project, patch: ProposalPatch): Project => {
  for (const m of patch.masters ?? []) if (!p.masters.some((x) => x.id === m.id)) throw badRequest(`unknown master "${m.id}" (have: ${p.masters.map((x) => x.id).join(', ')})`)
  const shared = familyWide(patch)
  const masters = p.masters.map((m) => {
    const own = patch.masters?.find((x) => x.id === m.id)
    return own || Object.keys(shared).length ? { ...m, params: { ...m.params, ...(own ? clampParams(own.params) : {}), ...shared } } : m
  })
  const glyphEdits = patch.fill ? fillEdits(p, masters, (patch.glyphEdits ?? {}) as FillPatch['glyphEdits']) : { ...p.glyphEdits }
  if (!patch.fill) for (const [g, e] of Object.entries(patch.glyphEdits ?? {})) e ? (glyphEdits[g] = mergeEdit(glyphEdits[g], e)) : delete glyphEdits[g]
  const manual = { ...p.kerning.manual }
  for (const [pair, v] of Object.entries(patch.kerning?.manual ?? {})) v ? (manual[pair] = Math.round(v)) : delete manual[pair]
  const { auto = p.kerning.auto, strength = p.kerning.strength } = patch.kerning ?? {}
  if (patch.skin && !isSkin(patch.skin.id)) throw badRequest(`unknown skin "${patch.skin.id}"`)
  const { skin: worn, ...rest } = p, skin = patch.skin === undefined ? worn : patch.skin
  const next: Project = {
    ...rest,
    ...(skin && { skin }),
    masters,
    glyphEdits,
    kerning: { auto, strength, manual },
    meta: { ...p.meta, ...patch.meta },
    brief: { ...p.brief, ...patch.brief },
    features: { ...p.features, ...patch.features },
    ...(patch.extra?.length && { extra: withOwn(p.extra, patch.extra) }),
    ...(p.blank && patch.blank && { blank: { kept: [...new Set([...p.blank.kept, ...patch.blank.kept])] } }),
  }
  if (!draws(patch)) return next
  const stranger = Object.entries(patch.glyphEdits ?? {}).find(([g, e]) => (e?.drawing || e?.retouch) && !hasGlyph(next, g))
  const why = stranger ? `glyph "${stranger[0]}" is not in this typeface` : projectProblem(next)
  if (why) throw badRequest(why)
  return next
}
