/** Knobs of the liquid species (Spanish labels in the dashboard). Every value scales lengths and radii continuously. */
import { z } from 'zod'
import { describeKnobs } from '../knobs'
import { visible } from '../visible'

const unit = z.number().min(0).max(1)
/** The longest line of a caption, in UTF-16 units, as `max` counts: the schema and the field that types one share it. */
export const CAPTION_LIMIT = 48
const CaptionText = z
  .string()
  .max(CAPTION_LIMIT)
  .refine((s) => visible(s) === s, 'no control characters')

/** A line as typed or pasted, made into one a caption can hold, by whole characters; `cut`: some of it did not fit. */
export const typedCaption = (typed: string) => {
  const all = visible(typed)
  let text = ''
  for (const c of all) {
    if (text.length + c.length > CAPTION_LIMIT) break
    text += c
  }
  return { text, cut: text !== all }
}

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
  /** forms and rhythm of the species: 2 = beats on every channel, webs and reworked letters; 3 = the same letters plus Spanish, figures and signs; absent = the first edition, frozen */
  edition: z.literal([2, 3]).optional(),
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
  fusion: z.number().min(0).max(2).default(0.5),
  /** Solape: how far letters slide over each other */
  overlap: unit.default(0.5),
  /** Ritmo: how much letters differ (first edition: heights only) */
  rhythm: z.number().min(0).max(2).default(0.4),
  /** Pie: small technical caption under the word (null = none) */
  caption: LiquidCaptionSchema.nullable().default(null),
})
export const LIQUID_SLIDERS = describeKnobs(LiquidStyleSchema, {
  tension: { label: 'Tensión', hint: 'Contraste: bajo, trazo parejo; alto, vientres hinchados y cuellos de hilo.' },
  tips: { label: 'Puntas', hint: 'Largo y filo de puntas, púas y llamas.' },
  lean: { label: 'Inclinación', hint: 'Cuánto se tumban las letras a la derecha.' },
  extend: { label: 'Extensión', hint: 'Estira las letras a lo ancho; el trazo conserva su peso.' },
  entries: { label: 'Entradas', hint: 'Rúbrica de entrada de la primera letra y salida de la última.' },
  fusion: { label: 'Fusión', hint: 'Cuánto se derriten las letras vecinas. Por encima de 1 también salva los huecos pequeños entre ellas.' },
  overlap: { label: 'Solape', hint: 'Cuánto se montan unas letras en otras; muy alto resta lectura.' },
  rhythm: { label: 'Ritmo', hint: 'Cuánto difieren las letras: ancho, peso, inclinación, altura y ojo, con contraste entre vecinas. 1 iguala la variación de referencia; hasta 2 la exagera y resta lectura.' },
})
export type LiquidStyle = z.output<typeof LiquidStyleSchema>
export type LiquidStyleInput = z.input<typeof LiquidStyleSchema>
export type LiquidCaption = z.output<typeof LiquidCaptionSchema>
export const liquidStyle = (patch: LiquidStyleInput = {}): LiquidStyle => LiquidStyleSchema.parse(patch)

/** What a piece starts from when it becomes liquid. The schema's own defaults stay frozen: older pieces that omit a knob depend on them. */
export const LIQUID_START = liquidStyle({ edition: 3, tension: 0.35, tips: 0.6, lean: 0.3, extend: 1.3, entries: 0.55, fusion: 1, overlap: 0.3, rhythm: 1 })
/** One-click starting points, picked from a sweep of ink mass × variation (propuestas/liquido-ritmo.png). The caption is left alone. */
export const LIQUID_PRESETS: { id: string; label: string; hint: string; style: Omit<LiquidStyle, 'caption'> }[] = [
  { id: 'equilibrada', label: 'Equilibrada', hint: 'El punto de partida: ritmo claro y buena lectura.', style: { edition: 3, tension: 0.35, tips: 0.6, lean: 0.3, extend: 1.3, entries: 0.55, fusion: 1, overlap: 0.3, rhythm: 1 } },
  { id: 'hilo', label: 'Hilo', hint: 'Trazo fino y parejo, tumbado y suelto; la más ligera.', style: { edition: 3, tension: 0.05, tips: 0.8, lean: 0.38, extend: 1.6, entries: 0.8, fusion: 0.8, overlap: 0.12, rhythm: 0.6 } },
  { id: 'mercurio', label: 'Mercurio', hint: 'Masa hinchada, ojos pequeños y puntas cortas; la más negra.', style: { edition: 3, tension: 0.8, tips: 0.25, lean: 0.12, extend: 1.05, entries: 0.3, fusion: 1.3, overlap: 0.3, rhythm: 0.7 } },
  { id: 'vaiven', label: 'Vaivén', hint: 'Letras de pie y estrechas con el ritmo casi al máximo: pesadas y finas, tumbadas y rectas. La que más cuesta leer.', style: { edition: 3, tension: 0.6, tips: 0.45, lean: 0.02, extend: 1, entries: 0.4, fusion: 0.8, overlap: 0.15, rhythm: 1.8 } },
  { id: 'puas', label: 'Púas', hint: 'Muy extendida y tumbada, con puntas y rúbricas largas y letras que apenas se tocan.', style: { edition: 3, tension: 0.6, tips: 1, lean: 0.45, extend: 1.8, entries: 1, fusion: 0.6, overlap: 0.1, rhythm: 1.2 } },
  { id: 'fundida', label: 'Fundida', hint: 'Las letras se derriten en una sola masa, inclinada hacia atrás.', style: { edition: 3, tension: 0.3, tips: 0.4, lean: -0.1, extend: 1.2, entries: 0.4, fusion: 2, overlap: 0.4, rhythm: 1 } },
]
/** The value each knob resets to, by edition. */
export const liquidDefaults = (st: Pick<LiquidStyle, 'edition'>): LiquidStyle => (st.edition ? LIQUID_START : liquidStyle())
/**
 * The `liquid` section an edit adds: a piece that turns liquid, or gets its first knobs, starts from LIQUID_START. One that
 * already is liquid gets nothing, even with no section stored: it keeps rendering as it did. When such a piece leaves,
 * its first-edition knobs are written down, or it would come back as a new one.
 */
export const startLiquid = (was: { liquid: boolean; section?: LiquidStyleInput }, now: { liquid: boolean; section?: LiquidStyleInput }): { liquid?: LiquidStyleInput } =>
  was.liquid && !now.liquid && !now.section ? { liquid: liquidStyle() }
  : was.liquid || was.section || !(now.liquid || now.section) ? {} : { liquid: { ...LIQUID_START, ...now.section } }
