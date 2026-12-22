/** The forms a letter can take, as choices the designer looks at: each is a patch of the letter's override, never geometry. */
import { organicVariants } from '../breed-organic'
import type { Project } from '../engine-adapter'
import { fontForms } from '../engine-adapter'
import { liquidVariants } from '../liquid/letter'
import { liquidStyle } from '../liquid/style'
import { hash } from '../rng'
import type { Composition, LetterOverride } from '../schema'

export type Form = { id: string; label: string; patch: Pick<LetterOverride, 'variant' | 'seed' | 'form'>; on: boolean }

/** Growths offered of each brush skeleton. */
const GROWTHS = 6
const range = (n: number) => Array.from({ length: n }, (_, i) => i)

/** The brush: every skeleton of the letter in a few growths; the first is the one the piece's own seed gives. */
export const organicForms = (c: Composition, char: string, index: number): Form[] => {
  const n = organicVariants(char), o = c.letters[index] ?? {}
  const strip = range(n).flatMap((v) =>
    range(GROWTHS).map((k): Form => {
      // from the piece's seed, not the letter's: the strip stays put while the designer picks
      const seed = k ? hash(`${c.seed}:${index}:${v}:${k}`) % 2 ** 30 : undefined
      return { id: `${v}.${k}`, label: n > 1 ? `Esqueleto ${v + 1}, brote ${k + 1}` : `Brote ${k + 1}`, patch: { variant: v || undefined, seed }, on: (o.variant ?? 0) % n === v && o.seed === seed }
    }))
  // a letter rolled by hand or bred is none of them: show it too
  return !n || strip.some((f) => f.on) ? strip : [{ id: 'own', label: 'La de ahora', patch: { variant: o.variant, seed: o.seed }, on: true }, ...strip]
}

export const liquidForms = (c: Composition, char: string, index: number): Form[] => {
  const n = liquidVariants(char, liquidStyle(c.liquid)), o = c.letters[index] ?? {}
  // without a choice the seed picks: the strip marks none
  return range(n).map((v) => ({ id: String(v), label: `Forma ${v + 1}`, patch: { variant: v }, on: o.variant !== undefined && o.variant % n === v }))
}

export const projectForms = (c: Composition, char: string, index: number, font: Project | undefined): Form[] => {
  const alts = font ? fontForms(font, char) : []
  if (!alts) return []
  const now = c.letters[index]?.form
  return [undefined, ...alts].map((form) => ({ id: form ?? 'base', label: form ?? 'Base', patch: { form }, on: form === (alts.includes(now ?? '') ? now : undefined) }))
}

/**
 * The piece that shows one form: the letter alone at its own index, so it grows as it will in the word. A species whose
 * letters only exist fused is drawn whole. No ornaments.
 */
export const formPiece = (c: Composition, index: number, patch: Form['patch'], whole = false): Composition => {
  const { rotate: _r, scale: _s, dx: _x, dy: _y, ...own } = c.letters[index] ?? {}
  const letters = whole ? Array.from({ length: Math.max(c.letters.length, index + 1) }, (_, i) => c.letters[i] ?? null) : range(index + 1).map(() => null)
  letters[index] = { ...own, ...patch }
  const chars = [...c.text]
  return {
    ...c,
    letters,
    text: whole ? c.text : chars.map((ch, i) => (i === index ? ch : ' ')).join(''),
    layout: whole ? c.layout : { ...c.layout, path: { kind: 'line' }, lead: 1, mirror: false },
    style: { ...c.style, sigils: 0 },
    canvas: { width: 600, height: 400, padding: 0.08 },
  }
}
