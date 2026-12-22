/**
 * Sliders described next to the schema they belong to: the schema keeps the range, the registry the words. A registry of our
 * own (not `.meta()`) stays out of the JSON Schema the agents' tools publish.
 */
import { z } from 'zod'

export type KnobMeta = { label: string; hint: string; /** default 0.01 */ step?: number }
export type Knob = { key: string; label: string; hint: string; min: number; max: number; step: number }

export const knobMeta = z.registry<KnobMeta>()

const inner = (t: unknown): unknown => (t instanceof z.ZodDefault || t instanceof z.ZodOptional ? inner(t.unwrap()) : t)

/** Describe some fields of a schema and get their sliders, in the order given. */
export const describeKnobs = <S extends z.ZodRawShape>(schema: z.ZodObject<S>, words: { [K in keyof S]?: KnobMeta }): Knob[] =>
  Object.entries(words as Record<string, KnobMeta>).map(([key, meta]) => {
    const field = schema.shape[key] as unknown as z.ZodType, range = inner(field)
    if (!(range instanceof z.ZodNumber) || range.minValue === null || range.maxValue === null) throw new Error(`${key}: a knob needs a number with a range`)
    knobMeta.add(field, meta)
    return { key, label: meta.label, hint: meta.hint, min: range.minValue, max: range.maxValue, step: meta.step ?? 0.01 }
  })
