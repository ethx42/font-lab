/** Knobs of the liquid species (Spanish labels in the dashboard). Every value scales lengths and radii continuously. */
import { z } from 'zod'

const unit = z.number().min(0).max(1)
const CaptionText = z
  .string()
  .max(48)
  .refine((s) => !/[\p{Cc}\p{Cf}]/u.test(s), 'no control characters')

export const LiquidCaptionSchema = z.object({
  /** two lines; the second follows a rule */
  lines: z.tuple([CaptionText, CaptionText]).default(['LETTERING · ESPECIE LÍQUIDA', 'FORMAS EN TENSIÓN']),
  /** short word before the rule */
  lead: CaptionText.default('Nº'),
  /** font project that sets it */
  font: z.string().regex(/^[a-z0-9][a-z0-9_-]{0,63}$/).default('demo'),
  /** 0–3 outlined pills */
  pills: z.array(CaptionText.max(8)).max(3).default(['FL', '26']),
})

export const LiquidStyleSchema = z.object({
  /** Tensión: swell/pinch contrast, drop size and eye size */
  tension: unit.default(0.75),
  /** Puntas: length and sharpness of tips, spikes and flame tails */
  tips: unit.default(0.6),
  /** Inclinación: lean to the right (tangent of the shear) */
  lean: z.number().min(-0.2).max(0.5).default(0.3),
  /** Extensión: horizontal stretch of the letterforms (strokes keep their weight) */
  extend: z.number().min(0.6).max(1.8).default(1.3),
  /** Entradas: entry swash of the first letter and exit of the last one */
  entries: unit.default(0.55),
  /** Fusión: width of the liquid blend between letters (0 = plain union) */
  fusion: unit.default(0.5),
  /** Solape: how far letters slide over each other */
  overlap: unit.default(0.5),
  /** Ritmo: how much letter heights vary */
  rhythm: unit.default(0.4),
  /** Pie: small technical caption under the word (null = none) */
  caption: LiquidCaptionSchema.nullable().default(null),
})
export type LiquidStyle = z.output<typeof LiquidStyleSchema>
export type LiquidStyleInput = z.input<typeof LiquidStyleSchema>
export type LiquidCaption = z.output<typeof LiquidCaptionSchema>
export const liquidStyle = (patch: LiquidStyleInput = {}): LiquidStyle => LiquidStyleSchema.parse(patch)
