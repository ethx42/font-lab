import { z } from 'zod'
import { CanvasSchema, FinishSchema, LayoutSchema, LetterOverrideSchema, LIMITS, Name, SourceSchema, StyleSchema, CompositionSchema } from '@lab/lettering'

/** Every field optional and default-free (zod 4 fills defaults inside .partial(), which would clobber the merge). */
const sparse = <S extends z.ZodRawShape>(o: z.ZodObject<S>) =>
  z.object(Object.fromEntries(Object.entries(o.shape).map(([k, v]) => [k, (v instanceof z.ZodDefault ? (v.unwrap() as z.ZodType) : (v as z.ZodType)).optional()]))) as unknown as z.ZodObject<{
    [K in keyof S]: z.ZodOptional<S[K] extends z.ZodDefault<infer T> ? T : S[K]>
  }>

const why = {
  title: z.string().max(120).optional().describe('One line shown to the designer'),
  rationale: z.string().max(2000).default('').describe('Why, judged against the brief / references'),
}

export const CompositionPatch = z.object({
  text: CompositionSchema.shape.text.optional(),
  seed: z.int().min(0).max(LIMITS.seed).optional().describe('Global seed: same seed = same composition'),
  source: SourceSchema.optional().describe('{"kind":"organic"} (generative brush) or {"kind":"font","project":"<id>","location":{"wght":700}}'),
  layout: sparse(LayoutSchema).optional().describe('path: line | arc {bend -1..1} | diagonal {angle} | bezier; tracking (em), lead (first-letter scale), case, mirror (emblem: ornament mirrored about the word axis)'),
  style: sparse(StyleSchema).optional().describe('0..1 knobs: grow, interlock, symmetry, chaos, whip, swell, web, drip, hook; weight (stroke, em fraction); sigils (count); silk (0 = recipe orb webs; above 0 each counter spins the web its shape calls for, fastened on ink, older as it rises); field (counters push growth out, 0 = off), reach (its falloff past the rim), noise (0 = sine tremor, 1 = coherent noise); cppn (0 = off: a genotype\'s fields steer where growth goes, curl, web species and hatch phase) with genome (its weights, default drawn from the seed; small edits give small changes)'),
  finish: sparse(FinishSchema).optional().describe('kind mono | engrave (Grabado) | silver (Plata: airbrushed graphite) | chrome (Cromo: polished tubes), intensity, ink/background #rrggbb, grain, texture (hatch | rd: reaction-diffusion striae that follow the strokes, Plata and Grabado, seconds per render)'),
  canvas: sparse(CanvasSchema).optional().describe(`width/height px (${LIMITS.minCanvas}..${LIMITS.canvas}), padding`),
  letters: z.array(LetterOverrideSchema.nullable()).max(LIMITS.text).optional().describe('Per-letter overrides by index: seed, scale, rotate, dx, dy (em), variant, grow and web (this letter\'s own budget)'),
})
export type CompositionPatch = z.output<typeof CompositionPatch>

const Width = z.int().min(200).max(2000).default(1200).describe('Output width in px')

export const LETTERING_TOOL_SPECS = {
  list_lettering: {
    description: 'Lettering compositions of this project (one-off logotypes/titles): name, text, source, finish, rev.',
    input: z.object({}),
    mutating: false,
  },
  compose_lettering: {
    description:
      'Create or change a lettering composition (merged per section over the current one, or over defaults when new — then `text` is required). Lands as a lettering proposal unless the caller runs in auto mode. Returns a rendered preview: look at it before iterating.',
    input: z.object({ name: Name.describe('Composition id, e.g. "nasqa"'), patch: CompositionPatch, ...why }),
    mutating: true,
  },
  reroll_letter: {
    description: 'Re-seed (and optionally scale/rotate/offset) ONE letter by index; neighbours re-grow only where they connect to it. Same proposal flow as compose_lettering.',
    input: z.object({
      name: Name,
      index: z.int().min(0).max(LIMITS.text - 1).describe('0-based index into the (case-transformed) text, spaces included'),
      seed: z.int().min(0).max(LIMITS.seed).optional().describe('Default: a fresh seed derived from the current one'),
      override: sparse(LetterOverrideSchema.omit({ seed: true })).optional(),
      ...why,
    }),
    mutating: true,
  },
  render_lettering: {
    description: 'Render a saved composition, a pending lettering proposal, or a saved composition with a hypothetical patch, to a PNG you can look at.',
    input: z.object({
      name: Name.optional(),
      proposalId: z.string().max(80).optional(),
      patch: CompositionPatch.optional().describe('Applied over the named composition for this render only'),
      width: Width,
    }),
    mutating: false,
  },
  export_lettering: {
    description: 'Write a saved composition to the project build dir (build/lettering/<name>.svg|png|pdf) and return the file URLs. SVG is self-contained and sanitized.',
    input: z.object({
      name: Name,
      formats: z.array(z.enum(['svg', 'png', 'pdf'])).min(1).max(3).default(['svg', 'png']),
      width: z.int().min(200).max(4000).optional().describe('Raster width (default: canvas width)'),
    }),
    mutating: false,
  },
} as const

export type LetteringToolName = keyof typeof LETTERING_TOOL_SPECS
export const isLetteringTool = (name: string): name is LetteringToolName => name in LETTERING_TOOL_SPECS
