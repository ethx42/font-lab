import { z } from 'zod'
import { GENES, WMAX } from './cppn'
import { switchPrint } from './liquid-finish'
import { LiquidStyleSchema, startLiquid } from './liquid/style'

export const SCHEMA_VERSION = 1
/** Hard caps shared by the browser, the server and the MCP tools. */
export const LIMITS = { text: 40, canvas: 4000, minCanvas: 64, seed: 2 ** 31 - 1 } as const

const unit = z.number().min(0).max(1)
const seed = z.int().min(0).max(LIMITS.seed)
export const Hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'colour must be #rrggbb')
/** Composition and project names become file names: same rule as project ids. */
export const Name = z.string().regex(/^[a-z0-9][a-z0-9_-]{0,63}$/, 'lowercase letters, digits, - and _ (max 64)')
const Text = z
  .string()
  .min(1)
  .refine((s) => [...s].length <= LIMITS.text, `at most ${LIMITS.text} characters`)
  .refine((s) => !/[\p{Cc}\p{Cf}]/u.test(s), 'no control characters')
  .refine((s) => s.trim().length > 0, 'text is empty')

export const SourceSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('organic') }),
  /** Líquida: the liquid letter species (lowercase a–z), shaped by the `liquid` section */
  z.object({ kind: z.literal('liquid') }),
  z.object({
    kind: z.literal('font'),
    project: Name,
    location: z.record(z.string().regex(/^[A-Za-z]{1,4}$/), z.number().min(-10000).max(10000)).optional(),
  }),
])

/** Baseline path. Bezier controls are in chord space: x along the chord (0..1), y perpendicular (fraction of the chord). */
export const PathSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('line') }),
  z.object({ kind: z.literal('arc'), bend: z.number().min(-1).max(1).default(0.3) }),
  z.object({ kind: z.literal('diagonal'), angle: z.number().min(-70).max(70).default(24) }),
  z.object({
    kind: z.literal('bezier'),
    c1: z.tuple([z.number().min(-1).max(2), z.number().min(-1).max(1)]),
    c2: z.tuple([z.number().min(-1).max(2), z.number().min(-1).max(1)]),
  }),
])

export const LayoutSchema = z.object({
  path: PathSchema.default({ kind: 'line' }),
  /** extra space between letters, in letter-size units (negative = tighter, letters overlap) */
  tracking: z.number().min(-0.6).max(1).default(-0.04),
  /** scale of the first letter (the reference reads its first letter, the rest melt) */
  lead: z.number().min(0.5).max(2.5).default(1),
  case: z.enum(['as-is', 'upper', 'lower']).default('as-is'),
  /** emblem: the organism grown around the word is mirrored about the word's axis (the letters stay readable) */
  mirror: z.boolean().default(false),
})

export const StyleSchema = z.object({
  /** sober (bones only) → invaded (branches, threads, nests) */
  grow: unit.default(0.65),
  /** 0 = tendon bridges, 1 = whips that overshoot and hook around each other */
  interlock: unit.default(0.55),
  /** paired thorns and mirrored ornaments */
  symmetry: unit.default(0.35),
  /** jitter of bones, angles and lengths */
  chaos: unit.default(0.4),
  /** primary stroke width as a fraction of the x-height-ish letter size */
  weight: z.number().min(0.03).max(0.3).default(0.09),
  whip: unit.default(0.6),
  swell: unit.default(0.6),
  web: unit.default(0.5),
  drip: unit.default(0.45),
  hook: unit.default(0.65),
  sigils: z.int().min(0).max(12).default(2),
  /** counter field: how hard counters and apertures push growth, hairs and webs out of them (0 = off) */
  field: unit.default(0),
  /** how far the counter field reaches past each counter's rim, as a fraction of its radius */
  reach: unit.default(0.35),
  /** webs: 0 = the orb recipe in every counter; above 0 each counter spins the species its shape calls for (orb, sector,
   * sheet, tangle, lone strand or none), older (slack, torn, broken) as it rises */
  silk: unit.default(0),
  /** 0 = sine tremor and plane-wave bone warp; 1 = coherent noise varies the tremor's wavelength and amplitude and bends the bones */
  noise: unit.default(0),
  /** CPPN genotype (0 = off): how strongly a small network's continuous fields over the piece steer growth density,
   * branch and whip curl, the web species and the hatch phase. Bones, ends and connections stay as the seed draws them */
  cppn: unit.default(0),
  /** the CPPN's weights; absent = drawn from the seed. Mutated and crossed (cppn.ts) for selection */
  genome: z.array(z.number().min(-WMAX).max(WMAX)).length(GENES).optional(),
})

export const LetterOverrideSchema = z.object({
  seed: seed.optional(),
  scale: z.number().min(0.25).max(4).optional(),
  rotate: z.number().min(-180).max(180).optional(),
  dx: z.number().min(-3).max(3).optional(),
  dy: z.number().min(-3).max(3).optional(),
  variant: z.int().min(0).max(7).optional(),
  /** this letter's own growth and web budget (replace style.grow / style.web for it alone) */
  grow: z.number().min(0).max(1).optional(),
  web: z.number().min(0).max(1).optional(),
})

export const FinishSchema = z.object({
  /** liquid (Cromo líquido): a high-key chrome printed in flat tones, dark reflections in `ink`, light ones in `background` */
  kind: z.enum(['mono', 'engrave', 'silver', 'chrome', 'liquid']).default('silver'),
  intensity: unit.default(0.7),
  ink: Hex.default('#eef0f2'),
  background: Hex.default('#000000'),
  grain: unit.default(0.5),
  /** striations of Plata and Grabado: 'hatch' = offset lines per stroke; 'rd' = a reaction-diffusion field over the
   * ink whose striae follow the strokes and flow through joins (slower: seconds per render) */
  texture: z.enum(['hatch', 'rd']).default('hatch'),
  /** Cromo líquido: how far letters melt into each other (smooth union; 0 = the plain union) */
  fusion: unit.default(0.4),
  /** Cromo líquido: volume of the pillow (thin rim → fat balloon) */
  inflate: unit.default(0.4),
  /** Cromo líquido: the black-and-white surroundings the chrome reflects */
  env: z.enum(['horizon', 'studio', 'strips']).default('horizon'),
  /** Cromo líquido: flat tones of the print (ink, [a mid tone,] background) */
  tones: z.int().min(2).max(3).default(2),
  /** Cromo líquido, absent = 0 = the clean print of older pieces (new pieces take LIQUID_PRINT): solid blacks in
   * bulges and joins, dry photocopied tone edges, reflections that drift along the word */
  blacks: unit.optional(),
  dryness: unit.optional(),
  variation: unit.optional(),
})

export const CanvasSchema = z.object({
  width: z.int().min(LIMITS.minCanvas).max(LIMITS.canvas).default(1600),
  height: z.int().min(LIMITS.minCanvas).max(LIMITS.canvas).default(1000),
  /** margin around the fitted composition, fraction of the shorter side */
  padding: z.number().min(0).max(0.4).default(0.08),
})

export const CompositionSchema = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION),
  name: Name,
  text: Text,
  seed: seed.default(1),
  source: SourceSchema.default({ kind: 'organic' }),
  layout: LayoutSchema.default(LayoutSchema.parse({})),
  style: StyleSchema.default(StyleSchema.parse({})),
  /** knobs of the liquid species (source.kind 'liquid'); absent = its defaults */
  liquid: LiquidStyleSchema.optional(),
  letters: z.array(LetterOverrideSchema.nullable()).max(LIMITS.text).default([]),
  finish: FinishSchema.default(FinishSchema.parse({})),
  canvas: CanvasSchema.default(CanvasSchema.parse({})),
  /** owned by the server */
  rev: z.int().min(0).optional(),
  updatedAt: z.string().max(40).optional(),
})

export type Composition = z.output<typeof CompositionSchema>
export type CompositionInput = z.input<typeof CompositionSchema>
export type Source = z.output<typeof SourceSchema>
export type BaselinePath = z.output<typeof PathSchema>
export type Style = z.output<typeof StyleSchema>
export type Finish = z.output<typeof FinishSchema>
export type LetterOverride = z.output<typeof LetterOverrideSchema>

/** Older documents are upgraded here, one version at a time (none yet: v1 is the first). */
export const migrate = (raw: unknown): unknown => {
  if (!raw || typeof raw !== 'object') return raw
  const v = (raw as { schemaVersion?: unknown }).schemaVersion
  if (v === undefined) return { ...raw, schemaVersion: SCHEMA_VERSION }
  return raw
}

export class CompositionError extends Error {}

/** Validate (after migration) and fill defaults; throws CompositionError with a readable message. */
export const parseComposition = (raw: unknown): Composition => {
  const r = CompositionSchema.safeParse(migrate(raw))
  if (!r.success) throw new CompositionError(z.prettifyError(r.error))
  return r.data
}

export const newComposition = (name: string, text: string, patch: Partial<CompositionInput> = {}): Composition => {
  const c = parseComposition({ schemaVersion: SCHEMA_VERSION, name, text, ...patch, ...startLiquid({ liquid: false }, { liquid: patch.source?.kind === 'liquid', section: patch.liquid }) })
  return { ...c, finish: switchPrint(undefined, c.finish) }
}

/** Shallow-per-section merge used by agents and the UI: `{style: {grow: 0.8}}` keeps the other style fields. */
export const mergeComposition = (base: Composition, patch: Record<string, unknown>): Composition => {
  const out: Record<string, unknown> = { ...base }
  for (const [k, v] of Object.entries(patch)) {
    if (v === undefined) continue
    const cur = (base as Record<string, unknown>)[k]
    out[k] = v && typeof v === 'object' && !Array.isArray(v) && cur && typeof cur === 'object' && !Array.isArray(cur) && k !== 'source' && k !== 'path' ? { ...cur, ...v } : v
  }
  if (patch.layout && typeof patch.layout === 'object' && 'path' in (patch.layout as object)) (out.layout as Record<string, unknown>).path = (patch.layout as { path: unknown }).path
  Object.assign(out, startLiquid({ liquid: base.source.kind === 'liquid', section: base.liquid }, { liquid: (out.source as Source).kind === 'liquid', section: out.liquid as Composition['liquid'] }))
  const next = parseComposition(out)
  return { ...next, finish: switchPrint(base.finish.kind, next.finish) }
}
