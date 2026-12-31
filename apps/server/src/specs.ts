/**
 * Tool contracts shared by the in-app agent, the HTTP tool endpoint and the MCP server.
 * Side-effect free: only zod + engine constants (the MCP process imports this file).
 */
import { z } from 'zod'
export { z }
import { DRAWING_LIMITS as L, ENDS, FRAME_LIMITS as F, INTENTS, isLibrary, isSkin, MAX_AXES, NUMERIC_PARAMS, OWN_NAME, PARAM_SPECS, type Range } from '@lab/engine'

/** A number between the engine's own limits, which the editor checks too. */
const within = ([lo, hi]: Range) => z.number().min(lo).max(hi)

const paramField = (s: (typeof PARAM_SPECS)[number]) =>
  (s.options ? z.enum(s.options as [string, ...string[]]) : z.number().min(s.min!).max(s.max!)).describe(`${s.label} — ${s.hint}${s.options ? '' : ` [${s.min}..${s.max}]`}`).optional()

export const ParamsPatch = z.object(Object.fromEntries(PARAM_SPECS.map((s) => [s.key, paramField(s)]))).describe('Partial master params (design DNA)')

/** A sidebearing, or how far a point goes (units). */
const Side = within(L.side)
const Nudges = z.array(z.object({ stroke: z.int().min(0).max(1000), node: z.int().min(0).max(10_000), dx: Side, dy: Side })).max(L.nudges)
const Deltas = z.partialRecord(z.enum(NUMERIC_PARAMS as [string, ...string[]]), z.number())
const Strength = z.number().min(0).max(5), Kern = z.number().min(-5000).max(5000)

export const GlyphEditSchema = z.object({
  paramDeltas: Deltas.optional().describe('Per-glyph deltas added to the master params, e.g. {"weight": -4, "aperture": 0.05}'),
  nudges: Nudges.optional().describe('Move skeleton node `node` of stroke `stroke` by (dx, dy) font units; handles follow'),
  lsb: Side.optional().describe('Left sidebearing delta (units)'),
  rsb: Side.optional().describe('Right sidebearing delta (units)'),
  note: z.string().optional(),
})

// ---- drawn letters: what a project may store -------------------------------------------------

const Unit = within(L.coord)
const PathData = z.string().max(L.path)
const MasterId = z.string().min(1).max(64)
const StrokeSchema = z.object({
  d: PathData.min(1).describe('One SVG subpath: the centre line, in font units with y up. Close it with Z for a ring'),
  ws: z.array(within(L.pen)).max(L.pens).optional().describe('Pen multiplier per on-curve point (1 = the pen of the knobs)'),
  ends: z.tuple([z.enum(ENDS), z.enum(ENDS)]).optional().describe('What each end wears: auto (the family terminal), flat, round, serif (both sides), serif-l, serif-r. Serifs only show when the family has them'),
})
/** The knobs a skeleton was drawn with. */
const FrameSchema = z.object({
  xHeight: within(F.xHeight), capHeight: within(F.capHeight), ascender: within(F.ascender), descender: within(F.descender),
  width: within(F.width), weight: within(F.weight), slant: within(F.slant), spacing: within(F.spacing),
})
export const DrawingSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('outline'), masters: z.record(MasterId, z.object({ d: PathData, adv: within(L.advance), slant: within(L.slant).optional(), spacing: within(L.spacing).optional() })) }),
  z.object({ kind: z.literal('strokes'), strokes: z.array(StrokeSchema).min(1).max(L.strokes), ref: FrameSchema, lsb: Side, rsb: Side }),
])
const Moves = z.array(z.tuple([z.int().min(0), z.int().min(0), Unit, Unit])).max(L.moves)
export const RetouchSchema = z.object({ sig: z.string().max(L.signature).regex(/^[LC|]*$/), moves: Moves })
const OWN_CATEGORIES = ['lower', 'upper', 'figure', 'punct', 'symbol'] as const
const OwnName = z.string().max(63).regex(OWN_NAME, 'a glyph name like a.ss01, f_i or a.sc')
const CodePoint = z.int().min(0x20).max(0x10ffff).refine((u) => u < 0xd800 || u > 0xdfff, 'not a character')
const OwnGlyphSchema = z.object({ name: OwnName, unicode: CodePoint.optional(), category: z.enum(OWN_CATEGORIES) })
const Extra = z.array(OwnGlyphSchema).max(256).refine((xs) => new Set(xs.map((x) => x.name)).size === xs.length, 'repeated names')
const Kept = z.object({ kept: z.array(z.string().max(63).regex(/^[\w.]+$/)).max(4000) })

export const BriefPatch = z.object({
  intent: z.enum(INTENTS).describe('What it is for: texto, titular, or experimental (not judged on legibility or coverage)'),
  purpose: z.string(),
  useCases: z.array(z.string()),
  personality: z.array(z.string()),
  languages: z.array(z.string()),
  references: z.string(),
  constraints: z.string(),
}).partial()

/** The family name lands in font names and generated HTML/CSS: letters (accents too), digits, space, - _ . */
export const Family = z.string().max(64).regex(/^(?=.*[\p{L}0-9])[\p{L}\p{M}0-9 ._-]+$/u, 'letters, digits, spaces and - _ . only')
const FeaCode = z.string().max(100_000)

export const MetaPatch = z.object({
  family: Family,
  designer: z.string(),
  vendor: z.string().max(4),
  version: z.string().regex(/^\d+\.\d{3}$/),
  license: z.string(),
  licenseUrl: z.string(),
  description: z.string(),
}).partial()

const SkinKnobs = z.record(z.string().max(40), z.number()).refine((k) => Object.keys(k).length <= 40, 'at most 40 knobs')
const SkinSchema = z.object({ id: z.string().refine(isSkin, 'unknown skin'), seed: z.int().min(0).max(2 ** 32 - 1), knobs: SkinKnobs })

export const ProposalPatchSchema = z.object({
  masters: z.array(z.object({ id: z.string(), params: ParamsPatch })).optional(),
  glyphEdits: z.record(z.string(), GlyphEditSchema.extend({ drawing: DrawingSchema.nullable().optional(), retouch: RetouchSchema.nullable().optional() }).nullable()).optional(),
  extra: Extra.optional(),
  blank: Kept.optional(),
  fill: z.literal(true).optional().describe('A completion: only letters nobody has drawn take its edits, and the drawn ones keep their look'),
  kerning: z.object({ auto: z.boolean().optional(), strength: z.number().min(0).max(2).optional(), manual: z.record(z.string(), Kern.nullable()).optional() }).optional(),
  meta: MetaPatch.optional(),
  brief: BriefPatch.optional(),
  features: z.object({ extra: FeaCode }).partial().optional(),
  skin: SkinSchema.partial({ seed: true, knobs: true }).extend({ retune: z.literal(true).optional() }).nullable().optional().describe('null takes the skin off; over the same skin, the seed and knobs left out stay as they are'),
  restore: z.int().min(0).optional(),
})

/** What an axis of a font file can hold (16.16). */
const AxisValue = z.number().min(-32_768).max(32_767)
const Loc = z.record(z.string(), AxisValue)
/**
 * Structural checks on a whole project sent by a client (PUT, unsaved preview state): caps what the engine iterates
 * and types what the release HTML interpolates. Loose: unknown keys pass; callers keep the original object.
 */
export const ProjectSchema = z.looseObject({
  id: z.string(),
  rev: z.number(),
  library: z.string().refine(isLibrary, 'unknown glyph library').optional(),
  skin: SkinSchema.optional(),
  meta: z.looseObject({ family: Family }),
  axes: z.array(z.looseObject({ tag: z.string(), name: z.string(), min: AxisValue, default: AxisValue, max: AxisValue })).max(MAX_AXES),
  masters: z.array(z.looseObject({ id: z.string(), name: z.string(), location: Loc, params: z.record(z.string(), z.unknown()) })).min(1).max(2 ** MAX_AXES),
  instances: z.array(z.looseObject({ name: z.string(), location: Loc, weightClass: z.int().min(1).max(1000) })).max(64),
  features: z.looseObject({ extra: FeaCode }).optional(),
  brief: z.looseObject({ intent: z.enum(INTENTS).optional() }).optional(),
  glyphEdits: z.record(z.string(), z.looseObject({ paramDeltas: Deltas.optional(), nudges: Nudges.optional(), lsb: Side.optional(), rsb: Side.optional(), drawing: DrawingSchema.optional(), retouch: RetouchSchema.optional() })),
  kerning: z.looseObject({ auto: z.boolean(), strength: Strength, manual: z.record(z.string(), Kern) }),
  extra: Extra.optional(),
  blank: Kept.optional(),
  accepted: z.record(z.string().max(200), z.number()).optional(),
})

const Location = z.union([z.number(), z.record(z.string(), z.number())]).describe('Design location: a wght value (e.g. 550) or {"wght": 550}')
const why = {
  title: z.string().max(120).optional().describe('Short title for the proposal / history entry'),
  rationale: z.string().min(1).describe('Design reasoning, citing what you saw in the renders'),
}

/** How a model draws a letter well: the drafter's prompt and the MCP instructions share it. */
export const DRAWING_ADVICE = [
  'Start from get_outline of the letter, or of a related one (n for h m u, o for c e d, H for E, O for Q). Keep its structure when you can: you may then draw one master and pass "like", and the other weights follow.',
  'Put few points, at the extremes of each curve (leftmost, rightmost, top, bottom), with handles exactly horizontal or vertical there and about 55% of the way to the next extreme. Corners only where the form turns.',
  'Take stems from n (or H) and curves from o (or O): the same thickness, the same overshoot past the baseline and the x-height. Copy numbers from get_outline instead of guessing them.',
  'When a letter needs a new structure, prefer "strokes" (a skeleton): thickness, terminals and every weight come from the knobs.',
  'Look at the image of every proposal beside n o H O, on every master, read what the proof marks, and propose a corrected one until it holds. Say which proposal replaces which.',
]

/**
 * `mutating`: it changes the design, as a proposal or, in auto mode and if the lab allows it, at once. `gated`: it draws, so it only ever proposes, whatever the mode.
 * `builds`: it leaves the design alone and writes files in the project's build folder, over the ones it left there before.
 */
export type ToolSpec = { description: string; input: z.ZodObject; mutating: boolean; gated?: boolean; builds?: boolean }

/** What a call leaves on the disk: nothing; something beside what there was (a proposal, a typeface); or something in the place of what there was (a revision in auto mode, the files of a build). */
export type Effect = 'reads' | 'adds' | 'replaces'
export const effectOf = ({ mutating, gated, builds }: Pick<ToolSpec, 'mutating' | 'gated' | 'builds'>, mode: 'propose' | 'auto' = 'propose'): Effect =>
  builds ? 'replaces' : !mutating ? 'reads' : mode === 'auto' && !gated ? 'replaces' : 'adds'
/** The same, as the hints a harness reads to decide whether to ask before a call. */
export const hintsOf = (effect: Effect) => ({ readOnlyHint: effect === 'reads', ...(effect !== 'reads' && { destructiveHint: effect === 'replaces' }), openWorldHint: false })

const drawn = {
  masters: z.record(MasterId, z.object({ d: PathData.min(1), adv: within(L.advance).describe('Advance width') })).optional()
    .describe('Outline: closed SVG path per master id (M L H V C S Q T Z, font units, y up), same commands in the same order on every master. With only some masters, the others follow the weights of the current letter (or of "like") when the structure is the same'),
  strokes: z.array(StrokeSchema).min(1).max(L.strokes).optional().describe('Skeleton instead of an outline: centre lines. Thickness, contrast, terminals and serifs come from the knobs, so every weight comes by itself'),
  master: MasterId.optional().describe('Strokes only: the master whose heights and widths you drew on (default: the default master)'),
  lsb: Side.optional().describe('Strokes only: left sidebearing (default: that of a straight stem)'),
  rsb: Side.optional().describe('Strokes only: right sidebearing'),
  like: z.string().max(63).optional().describe('Outline with missing masters: the glyph whose outline you started from; the missing weights change as it does'),
}

export const TOOL_SPECS = {
  get_project: {
    description: 'Read the project: meta, brief, axes, masters (params per master), instances, glyph edits (drawings summarised: read one with get_outline), kerning, features, glyph list and how many proposals are open (those for lettering pieces are counted apart). On an empty canvas, "glyphs" is what is drawn and "toDraw" the rest.',
    input: z.object({}),
    mutating: false,
  },
  set_brief: {
    description: 'Update the design brief (purpose, use cases, personality, languages, references, constraints).',
    input: z.object({ brief: BriefPatch, ...why }),
    mutating: true,
  },
  propose_params: {
    description: 'Change the design DNA of one master (partial params, within PARAM_SPECS ranges). Discrete params (terminal, serif) apply to every master. Look at render_specimen first.',
    input: z.object({ master: z.string().describe('Master id, e.g. "light" | "regular" | "bold"'), params: ParamsPatch, ...why }),
    mutating: true,
  },
  list_skins: {
    description: 'Skins: finishes that dress every letter of the project, whatever its skeleton (knobs, own skeletons, outlines). Id, what each does, its knobs with range and default, and whether it is static (one font per master, no variable axis), and a caution where it draws poorly on this typeface. Also the one the project wears.',
    input: z.object({}),
    mutating: false,
  },
  set_skin: {
    description: 'Put a skin on the project, retune the one it wears, or take it off (id null). The letters underneath are not touched. Same id: seed and knobs you leave out stay as they are. See list_skins; render the proposal to judge it.',
    input: z.object({
      id: z.string().max(40).nullable().describe('Skin id from list_skins; null = no skin'),
      seed: z.int().min(0).max(2 ** 32 - 1).optional().describe('Another seed = another draw of what the skin leaves to chance'),
      knobs: SkinKnobs.optional().describe('Only the knobs to move; values are clamped to their range'),
      ...why,
    }),
    mutating: true,
  },
  generate_variations: {
    description: 'Explore: N seeded param sets for one master, sampled within PARAM_SPECS ranges around its current params and biased by the brief. Returns the param sets and a contact-sheet PNG (one labelled row per variant). Adopt one with propose_params.',
    input: z.object({
      n: z.int().min(2).max(12).default(6),
      seed: z.int().optional().describe('Same seed + same project = same variants'),
      spread: z.number().min(0.05).max(1).default(0.35).describe('Fraction of each param range to explore'),
      master: z.string().optional().describe('Master id (default: the default master)'),
      lock: z.array(z.string()).optional().describe('Param keys to keep fixed'),
      text: z.string().max(80).optional(),
    }),
    mutating: false,
  },
  get_outline: {
    description: 'Read a letter as a drawing: SVG path (font units, y up), advance, the lines it stands on, its points with their roles ("contour:point"), how it is made (knobs, retouch, skeleton or outline) and its skeleton when it has one. With an image of the letter, its points and lines, beside n and o (or H and O). Start any drawing here, from the letter itself or a related one.',
    input: z.object({ glyph: z.string().max(63).describe('Glyph name, e.g. "a"'), master: MasterId.optional().describe('Master id (default: the default master; the others are added when they fit)') }),
    mutating: false,
  },
  draw_glyph: {
    description: 'Draw a letter: an outline per master, or a skeleton. It keeps the designer\'s sidebearing deltas and note. Coordinates are those of get_outline. Few points, at the extremes, with straight handles. Returns the letter in context on every master and what a proof would mark (kinks, missing extremes, stems and overshoot against n o / H O). Look at it, correct it and propose again.',
    input: z.object({ glyph: z.string().max(63).describe('Glyph name, e.g. "a"'), ...drawn, ...why }),
    mutating: true,
    gated: true,
  },
  add_glyph: {
    description: 'Add a glyph of the font\'s own, with its drawing: an alternate (a.ss01 … a.ss20, a.salt, a.swsh), a ligature (f_i), a small cap (a.sc) or a new character (give its unicode). The name turns its OpenType feature on. Without a drawing it starts as a copy of the letters in "from".',
    input: z.object({
      name: OwnName,
      unicode: CodePoint.optional().describe('Code point as a number, only for a new character'),
      category: z.enum(OWN_CATEGORIES).optional().describe('Default: that of its base letter'),
      from: z.array(z.string().max(63)).min(1).max(6).optional().describe('Glyphs to start from, side by side (default: the parts of the name)'),
      ...drawn,
      ...why,
    }),
    mutating: true,
    gated: true,
  },
  complete_alphabet: {
    description: 'Finish the alphabet in the hand of the letters the designer has drawn (n o H O first): it reads the knobs from them, builds what shares their parts (h m u r b d p q, E F L T, C D G Q…) and leaves the rest to those knobs. It never touches a drawn letter. Creates one proposal for the knobs with the letters they draw and one per kind of letter made of parts; each can be accepted or rejected alone, in any order. Returns a contact sheet (drawn, from parts, from knobs) and how and why of each letter. With dryRun it only shows it.',
    input: z.object({
      letters: z.array(z.string().min(1).max(63)).min(1).max(400).optional().describe('Only these: characters or glyph names (default: everything missing)'),
      dryRun: z.boolean().default(false).describe('Look without proposing'),
      ...why,
    }),
    mutating: true,
    gated: true,
  },
  set_glyph_edit: {
    description: 'Set (or clear with null) the per-glyph edit: param deltas, skeleton nudges, sidebearing deltas. Stored as deltas so all masters stay compatible. A drawn letter keeps its drawing and its retouch, also with null. With "retouch", points of the current outline move by (dx, dy) on every weight, the rest of the edit stays, and it is always a proposal.',
    input: z.object({
      glyph: z.string().describe('Glyph name, e.g. "a"'),
      edit: GlyphEditSchema.extend({ retouch: z.object({ moves: Moves.min(1).describe('[contour, point, dx, dy], with the indices of get_outline') }).nullable().optional().describe('Move outline points from where they are; null removes the retouch') }).nullable(),
      ...why,
    }),
    mutating: true,
  },
  set_kerning: {
    description: 'Manual kerning deltas per pair (added on top of auto class kerning) and auto-kerning settings. Pair keys are "left right" glyph or class names (@KR_x / @KL_x); null removes a pair.',
    input: z.object({ manual: z.record(z.string(), z.number().nullable()).optional(), auto: z.boolean().optional(), strength: z.number().min(0).max(2).optional(), ...why }),
    mutating: true,
  },
  solve_spacing: {
    description:
      'White equilibrium spacing: measure the perceived white of every letter and figure side against the control pairs (nn oo / HH OO / 00) on every master, and propose sidebearing deltas for the perceptual outliers, one proposal per coherent group (e.g. "lower:overhang", "upper:round", "figures"). The controls never move. Sans projects are calibrated on professionally spaced fonts by default (straight and round sides spaced like their own control n o / H O, open sides looser): a side is proposed only when it is unusual both against that and to the eye; other libraries use pure white equalisation unless calibrated is true. Tabular figures keep their cell: past a minimum offset their ink is re-centred (lsb +o, rsb −o, the advance stays); figures "proportional" measures and spaces the pnum alternates instead. A move that would bring a pair too close over the full height, even after autoKern, is cut back or blocked and reported. Render the proposals before trusting them.',
    input: z.object({
      groups: z.array(z.string()).optional().describe('Group ids to propose (default: every group); run with dryRun first to see them'),
      masters: z.array(z.string()).optional().describe('Master ids to measure (default: all)'),
      all: z.boolean().optional().describe('Also propose sides past the control spread that are not perceptual outliers (|z| < 3.5)'),
      calibrated: z.boolean().optional().describe('Targets from professional spacing (default: on for sans, off for deco, elastic, fractura, organic); false = pure white equalisation'),
      figures: z.enum(['tabular', 'proportional']).optional().describe('Figures to measure: the default tabular ones (centring in the cell) or the proportional pnum alternates, as text set with pnum on'),
      dryRun: z.boolean().optional().describe('Report the solution only; create no proposal'),
    }),
    mutating: true,
  },
  set_meta: {
    description: 'Update font metadata (family, designer, vendor ID, version "1.000", license, licenseUrl, description).',
    input: z.object({ meta: MetaPatch, ...why }),
    mutating: true,
  },
  set_features: {
    description: 'Replace the extra OpenType feature code (AFDKO .fea syntax, appended after kern; include() is not allowed). Code that does not compile, or that names a glyph the font does not have, is refused with the line and the reason.',
    input: z.object({ extra: FeaCode, ...why }),
    mutating: true,
  },
  render_specimen: {
    description: 'Render text with the engine to a PNG you can look at. Rows: one per location (default: every instance). Characters the font does not have yet are listed and drawn as faint guides. Write a glyph without a character as /name and a space, e.g. "nn/a.ss01 nn". Optionally render a pending proposal or a hypothetical param set. Always look at this before judging shapes or spacing.',
    input: z.object({
      text: z.string().max(400).optional().describe('Lines separated by \\n (default: control words the charset supports)'),
      size: z.number().min(16).max(320).optional().describe('Font size in px (default 96)'),
      locations: z.array(Location).max(8).optional(),
      proposalId: z.string().optional().describe('Render the project with this proposal applied'),
      params: ParamsPatch.optional().describe('Render a hypothetical param set (one row): these params over the master below'),
      master: z.string().optional().describe('Master id whose params `params` overrides (default: the default master)'),
    }),
    mutating: false,
  },
  run_checks: {
    description: 'Run the lab checks (outline, spacing and kerning heuristics) from the engine. With a proposalId: what that proposal makes worse and better against the font as it is now, in the words the designer sees on its card (letters and runs that look more or less alike, counters that close, letters darker or lighter than the line, weights that meet), and the checks it adds or settles. Run it on every proposal that changes shapes or margins; it compares shapes, not readers, so say "more alike", never "less legible". Notices the designer marked "Lo quiero así" are listed apart: leave them alone.',
    input: z.object({ proposalId: z.string().max(200).optional().describe('Compare the font as it is now with this open proposal applied') }),
    mutating: false,
  },
  build_release: {
    description: 'Compile the release: static TTF + WOFF2 per master, variable TTF/WOFF2, latin subsets, fonts.css (@font-face + metric-matched fallback) and specimen.html. An empty canvas releases only what is drawn and lists what is missing. An upright and its italic (two linked projects) go out together as one family.',
    input: z.object({}),
    mutating: false,
    builds: true,
  },
  run_qa: {
    description: 'OpenType Sanitizer (browsers) + Font Bakery universal on the release binaries (builds first if there is no release of the current revision). Slow (minutes).',
    input: z.object({}),
    mutating: false,
    builds: true,
  },
  list_history: {
    description: 'Revision history (newest first): rev, author, message, time.',
    input: z.object({ limit: z.int().min(1).max(200).default(30) }),
    mutating: false,
  },
  list_proposals: {
    description: 'Proposals for this project and their status (open / accepted / rejected), for the typeface and for its lettering pieces. One for a piece says the revision it was made on and the one the piece has now: when they differ it is out of date. Look at it with render_lettering (MCP only).',
    input: z.object({ status: z.enum(['open', 'accepted', 'rejected']).optional() }),
    mutating: false,
  },
  restore: {
    description: 'Restore a previous revision (creates a new revision with that content). If it changes drawn letters it is always a proposal, also in auto mode.',
    input: z.object({ rev: z.int().min(0), ...why }),
    mutating: true,
  },
} satisfies Record<string, ToolSpec>

export type ToolName = keyof typeof TOOL_SPECS
export const TOOL_NAMES = Object.keys(TOOL_SPECS) as ToolName[]
export type ToolInput<N extends ToolName> = z.output<(typeof TOOL_SPECS)[N]['input']>

/** What every tool returns; MCP maps it to text + image content blocks, the agent to tool_result blocks. */
export type ToolResult = { text: string; data?: unknown; images?: { mimeType: 'image/png'; data: string }[] }
