/**
 * Ritmo, edition 2: one beat per letter over every channel (width, height, mass, lean, offset, gap). Each channel is a
 * sequence that seeks contrast with the letter before it, opens and closes strong, keeps copies of a letter apart and is
 * normalised over the word, so a word of similar letters (nasqa) gets as much variation as one of blades and rounds.
 * The knob only scales the sequences: a small change of Ritmo is a small change of every letter.
 */
import { clamp } from '../geom'
import { type Rng, stream } from '../rng'

export type Beat = {
  /** factors on width, height and stroke mass */
  w: number
  h: number
  mass: number
  /** added to Inclinación (tangent of the shear) */
  lean: number
  /** units, y-down */
  dy: number
  /** added to the gap before the letter (units) */
  gap: number
  /** amplitude factor of the seeded warp */
  warp: number
}
export type BeatLetter = { char: string; index: number; adv: number; blade: boolean; seed?: number }

type Channels = { width: number; height: number; mass: number; lean: number; drop: number; gap: number }
const KEYS = ['width', 'height', 'mass', 'lean', 'drop', 'gap'] as const
/** how strongly each channel opens and closes the phrase, and how far apart it keeps two copies of a letter */
const ENDS: Channels = { width: 1, height: 0.5, mass: 0.7, lean: 0.3, drop: 0, gap: 0 }
const APART: Channels = { width: 0.9, height: 0.7, mass: 1.1, lean: 1.3, drop: 0.5, gap: 0 }

/** v, bending smoothly below a limit. */
const soft = (v: number, max: number) => v / (1 + (v / max) ** 8) ** 0.125
/** Linear up to 1, gentler up to 2: past 1 the letters keep changing but stay letters. */
const amount = (rhythm: number) => (rhythm <= 1 ? rhythm : 1 + (rhythm - 1) * 0.7)

/** Steps (in units of `apart`) a copy may take away from its first draw, nearest first. */
const SHIFTS = [0, 0.35, -0.35, 0.7, -0.7, 1, -1, 1.4, -1.4]

const sequence = (rnd: Rng, letters: BeatLetter[], ends: number, apart: number, [open, close]: [number, number]) => {
  const n = letters.length, x: number[] = []
  const copies = new Map<string, number[]>()
  for (let i = 0; i < n; i++) {
    let v = rnd.range(-1, 1) * 0.7 - (i ? 0.85 * x[i - 1] : 0)
    // a copy moves to the nearest value clear of every earlier copy, or to the clearest there is
    const seen = copies.get(letters[i].char) ?? [], room = apart / Math.sqrt(seen.length || 1)
    const clear = (u: number) => Math.min(room, ...seen.map((s) => Math.abs(u - s)))
    v = SHIFTS.map((s) => v + s * apart).filter((u) => Math.abs(u) < 1.6 || u === v).reduce((a, b) => (clear(b) > clear(a) + 1e-9 ? b : a))
    if (i === 0) v += ends * open
    if (i === n - 1 && n > 1) v += ends * close
    copies.set(letters[i].char, [...seen, v])
    x.push(v)
  }
  if (n < 2) return x.map((v) => clamp(v, -1, 1))
  const mean = x.reduce((a, b) => a + b, 0) / n, sd = Math.sqrt(x.reduce((a, b) => a + (b - mean) ** 2, 0) / n) || 1
  return x.map((v) => clamp((v - mean) / sd, -1.7, 1.7))
}

export const beatsOf = (letters: BeatLetter[], seed: number, rhythm: number, extend = 1.3): Beat[] => {
  const phrase = stream(seed, 'liquid-phrase'), ends: [number, number] = [phrase.range(0.4, 1.5), phrase.range(0.4, 1.5)]
  const seqs = Object.fromEntries(KEYS.map((k) => [k, sequence(stream(seed, 'liquid-beat', k), letters, ENDS[k], APART[k], ends)])) as Record<keyof Channels, number[]>
  const R = amount(rhythm)
  const beats = letters.map((l, i): Beat => {
    // a rerolled letter draws its own beat; the others keep theirs
    const own = l.seed === undefined ? null : stream(l.seed, 'liquid-beat', l.index)
    const at = (k: keyof Channels) => (own ? own.range(-1.5, 1.5) : seqs[k][i])
    const width = at('width'), height = at('height'), mass = at('mass'), lean = at('lean'), drop = at('drop'), gap = at('gap')
    // narrow letters open up and very wide ones close a little, so the contrast belongs to the word and not to the alphabet
    const many = l.adv > 1000, w = Math.exp(R * (0.22 * (many ? Math.max(-0.6, width) : width) - 0.3 * Math.log(l.adv / 780)))
    return {
      w,
      h: Math.exp(R * (0.08 * height - 0.03 * width)),
      // heavy goes with narrow (small eyes next to open bowls), except in letters of several stems, which would clog
      // and never past what the letter's width can hold open
      mass: soft(Math.exp(R * (0.42 * (many ? Math.min(0.3, mass) : mass) - 0.18 * width)), 1.35 * w * extend),
      lean: R * (l.blade ? 0.12 * lean - 0.03 : 0.2 * lean - 0.17),
      dy: R * 34 * drop,
      gap: R * 34 * gap,
      warp: 1 + 0.7 * R,
    }
  })
  // a blade keeps up with its neighbours: its dot or ascender has to clear them
  return beats.map((b, i) => (letters[i].blade ? { ...b, h: Math.max(1, b.h, beats[i - 1]?.h ?? 0, beats[i + 1]?.h ?? 0) } : b))
}
