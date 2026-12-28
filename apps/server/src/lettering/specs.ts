import { z } from 'zod'
import { CanvasSchema, FinishSchema, LayoutSchema, LetterOverrideSchema, LIMITS, LIQUID_PRESETS, LiquidStyleSchema, Name, SourceSchema, StyleSchema, CompositionSchema } from '@lab/lettering'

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
  source: SourceSchema.optional().describe('{"kind":"organic"} (generative brush), {"kind":"liquid"} (Líquida: tension-driven liquid letterforms, a-z only: capitals are lowered, anything else is skipped; shaped by the `liquid` section) or {"kind":"font","project":"<id>","location":{"wght":700}}'),
  layout: sparse(LayoutSchema).optional().describe('path: line | arc {bend -1..1} | diagonal {angle} | bezier; tracking (em), lead (first-letter scale), case, mirror (emblem: ornament mirrored about the word axis)'),
  style: sparse(StyleSchema).optional().describe('0..1 knobs: grow, interlock, symmetry, chaos, whip, swell, web, drip, hook; weight (stroke, em fraction); sigils (count); silk (0 = recipe orb webs; above 0 each counter spins the web its shape calls for, fastened on ink, older as it rises); field (counters push growth out, 0 = off), reach (its falloff past the rim), noise (0 = sine tremor, 1 = coherent noise); cppn (0 = off: a genotype\'s fields steer where growth goes, curl, web species and hatch phase) with genome (its weights, default drawn from the seed; small edits give small changes)'),
  liquid: sparse(LiquidStyleSchema).optional().describe('Only with source liquid, which ignores `style`, `layout` (it lays its own band out) and the letter overrides rotate, grow, web. tension 0..1 (even strokes to swollen bellies and hairline necks), tips 0..1 (length and sharpness of points), lean -0.2..0.5, extend 0.6..1.8 (horizontal stretch), entries 0..1 (entry and exit swashes), fusion 0..2 (how neighbours melt; past 1 it also bridges small gaps between them), overlap 0..1 (how far they slide over each other: the knob that costs most legibility), rhythm 0..2 (how much letters differ in width, weight, lean, counter and height, with contrast between neighbours and between copies; past 1 it costs legibility), caption (null, or a small technical line under the word: lead, lines [2], pills up to 3, font project). edition 3 = current: a–z, Spanish, figures and signs; 2 = the same a–z without the rest: a piece that turns liquid gets it with the current starting values; one without it is an older piece that keeps its look (there rhythm only varies heights), and {"edition":3} moves either over. Starting points: ' + LIQUID_PRESETS.map((p) => `${p.label} ${JSON.stringify(p.style)}`).join('; ') + '. Its natural finish is liquid with finish.fusion 0'),
  finish: sparse(FinishSchema).optional().describe('kind mono | engrave (Grabado) | silver (Plata: airbrushed graphite) | chrome (Cromo: polished tubes) | liquid (Cromo líquido: high-key chrome printed in flat tones, black reflections in `ink` on bodies in `background`, so give it a dark ink on a light background, e.g. #111111 on #f2f0eb), intensity (liquid: amount of black), ink/background #rrggbb, grain, texture (hatch | rd: reaction-diffusion striae that follow the strokes, Plata and Grabado, seconds per render); liquid only: fusion 0..1 (letters melt together: 0 = plain union, 1 = one mass; helps with tight or negative tracking), inflate 0..1 (volume: thin rim to balloon), env (horizon: black pools under each curve | studio: even black rims | strips: dark body with light bands), tones 2 | 3, blacks 0..1 (solid black in bulges, joins and the side away from the light; 0 = clean outline), dryness 0..1 (worn photocopy: tone edges feather and scratch along the stroke), variation 0..1 (the light drifts along the word). New liquid pieces start at blacks 0.75, dryness 0.5, variation 0.5; older ones have none stored = 0, and keep their look until you set them'),
  canvas: sparse(CanvasSchema).optional().describe(`width/height px (${LIMITS.minCanvas}..${LIMITS.canvas}), padding`),
  letters: z.array(LetterOverrideSchema.nullable()).max(LIMITS.text).optional().describe('Per-letter overrides by index: seed, scale, rotate, dx, dy (em), variant, form (source font: an alternate by glyph suffix, e.g. ss01, v1, swsh), grow and web (this letter\'s own budget)'),
})
export type CompositionPatch = z.output<typeof CompositionPatch>

const Width = z.int().min(200).max(2000).default(1200).describe('Output width in px')

export const LETTERING_TOOL_SPECS = {
  list_lettering: {
    description: 'Lettering compositions of this project (one-off logotypes/titles): name, text, source, finish, rev.',
    input: z.object({}),
    mutating: false,
  },
  list_commissions: {
    description: 'Characters that saved lettering pieces asked for and their letters do not draw yet (the designer\'s «encargos»), with the pieces that want them and their status: pedido (wanted), dibujado (drawn since), descartado (the designer dropped it).',
    input: z.object({ letters: z.string().max(80).default('liquid').describe('liquid, organic, or font-<project id>') }),
    mutating: false,
  },
  compose_lettering: {
    description:
      'Create or change a lettering composition (merged per section over the current one, or over defaults when new — then `text` is required). Lands as a lettering proposal unless the caller runs in auto mode and the lab allows it. Returns a rendered preview: look at it before iterating. The patch goes over the saved piece, not over an open proposal, and a proposal holds the whole piece, not only your change: put every change in one patch, and when a proposal corrects another, say which one it replaces.',
    input: z.object({ name: Name.describe('Composition id, e.g. "nasqa"'), patch: CompositionPatch, ...why }),
    mutating: true,
  },
  reroll_letter: {
    description: 'Re-seed (and optionally scale/rotate/offset) ONE letter by index; neighbours re-grow only where they connect to it. Same proposal flow as compose_lettering: it starts from the saved piece, and the proposal holds the whole piece.',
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
    description: 'Write a saved composition to the project build dir (build/lettering/<name>.svg|png|pdf) and return the file URLs. SVG is self-contained and sanitized. Plata and Cromo are shaded pixel by pixel, so their SVG and PDF hold that image at print size; use mono or engrave for vector outlines.',
    input: z.object({
      name: Name,
      formats: z.array(z.enum(['svg', 'png', 'pdf'])).min(1).max(3).default(['svg', 'png']),
      width: z.int().min(200).max(4000).optional().describe('Raster width (default: canvas width)'),
    }),
    mutating: false,
    builds: true,
  },
} as const

export type LetteringToolName = keyof typeof LETTERING_TOOL_SPECS
export const isLetteringTool = (name: string): name is LetteringToolName => name in LETTERING_TOOL_SPECS
