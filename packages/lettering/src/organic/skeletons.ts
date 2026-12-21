/**
 * Organic letter skeletons: bones (centerline control points) with free or joined ends, counters (where nests live)
 * and the advance. Units: em 1000, baseline 0, x-height 520, written y-up here and flipped on load (y-down inside).
 * Hand-authored for the letters that carry the hero work (n a s q, plus the vowels most brand words need); every other
 * character is derived from the sans skeletons through the engine adapter.
 */
import type { Pt } from '../geom'

export type End = 'free' | 'join'
export type Bone = {
  pts: Pt[]
  /** dense polyline (derived skeletons) instead of spline control points */
  dense?: boolean
  closed?: boolean
  a: End
  b: End
  /** width multiplier */
  w?: number
  /** whip heading offset at each end, degrees (+ = clockwise on screen) */
  ha?: number
  hb?: number
  /** whip hook direction: +1 clockwise, −1 counter-clockwise (default: random) */
  ca?: 1 | -1
  cb?: 1 | -1
  /** whip length multiplier */
  la?: number
  lb?: number
  /** whip curl (radians, signed) and wave overrides */
  ka?: number
  kb?: number
  wa?: number
  wb?: number
  /** keep this end's own whip: connectors never take it */
  xa?: boolean
  xb?: boolean
  /** branch density multiplier */
  br?: number
  /** width profile multipliers sampled evenly along the bone (overrides the node→waist→node default) */
  prof?: number[]
}
export type Counter = { c: Pt; rx: number; ry: number }
/** `open`: keep-out zones over the counters and their apertures (s): a branch that would grow into one turns to the other side, or is dropped */
export type Skel = { adv: number; bones: Bone[]; counters: Counter[]; dots?: { c: Pt; r: number }[]; open?: Counter[] }

export const XH = 520
export const CAP = 720
export const ASC = 760
export const DSC = 300

type RawBone = Omit<Bone, 'pts' | 'a' | 'b'> & { p: number[]; a?: End; b?: End }
const flip = (xs: number[]): Pt[] => Array.from({ length: xs.length / 2 }, (_, i) => ({ x: xs[2 * i], y: -xs[2 * i + 1] }))
const ell = ([x, y, rx, ry]: number[]): Counter => ({ c: { x, y: -y }, rx, ry })
const skel = (adv: number, bones: RawBone[], counters: number[][] = [], open: number[][] = []): Skel => ({
  adv,
  open: open.map(ell),
  bones: bones.map(({ p, a = 'free', b = 'free', ...rest }) => ({ ...rest, pts: flip(p), a, b })),
  counters: counters.map(ell),
})

/** Variants per character; `variant` in a letter override picks one (mod length). */
export const SKELETONS: Record<string, Skel[]> = {
  n: [
    skel(430, [
      { p: [80, -24, 70, 150, 76, 340, 94, 522], ha: 18, ca: 1, hb: -38, cb: -1, la: 0.9, lb: 1.1 },
      { p: [88, 400, 150, 498, 258, 536, 344, 474, 366, 300, 356, 110, 346, -14], a: 'join', hb: -8, cb: 1, w: 0.94 },
    ], [[218, 230, 82, 188]]),
  ],
  a: [
    // double-storey: hooked top terminal, bowl joined to the back
    skel(410, [
      { p: [70, 418, 128, 502, 236, 530, 322, 470, 338, 300, 332, 110, 358, -8], ha: -40, ca: -1, hb: 12, cb: 1, la: 0.75 },
      { p: [334, 292, 214, 304, 98, 244, 70, 124, 128, 16, 246, 8, 332, 82], a: 'join', b: 'join', w: 0.9 },
    ], [[204, 150, 78, 82], [214, 404, 66, 46]]),
    // single-storey: open bowl, the stem spikes above the x-height
    skel(410, [
      { p: [346, 586, 336, 310, 338, 70, 362, -8], ha: -10, ca: -1, hb: 14, cb: 1, la: 1.2 },
      { p: [336, 446, 244, 526, 122, 494, 62, 322, 74, 122, 170, 10, 272, 28, 336, 140], a: 'join', b: 'join', w: 0.9 },
    ], [[202, 266, 92, 168]]),
  ],
  s: [
    skel(390, [
      {
        p: [352, 440, 300, 516, 190, 540, 88, 500, 56, 412, 84, 350, 166, 292, 250, 228, 318, 160, 344, 88, 296, 20, 188, -8, 82, 10, 30, 74],
        ha: -110, ca: -1, hb: 20, cb: 1, la: 1.05, lb: 1.15,
        prof: [0.32, 0.6, 0.88, 1.12, 1.3, 1.12, 0.88, 0.6, 0.32],
      },
    ], [[196, 436, 70, 56], [196, 100, 72, 54]], [[196, 436, 84, 70], [310, 320, 78, 72], [196, 100, 86, 68], [66, 226, 72, 80]]),
  ],
  q: [
    skel(430, [
      { p: [350, 566, 342, 380, 340, 120, 344, -110, 362, -232, 404, -318], ha: -24, ca: -1, hb: 34, cb: 1, la: 0.5, lb: 1.6, br: 1.2 },
      { p: [340, 452, 242, 532, 120, 502, 60, 332, 70, 130, 160, 14, 272, 26, 338, 112], a: 'join', b: 'join', w: 0.9 },
    ], [[202, 266, 88, 168]]),
  ],
  o: [
    skel(430, [
      { p: [214, 528, 92, 470, 54, 260, 106, 56, 224, -8, 336, 60, 374, 262, 330, 462, 214, 528], closed: true },
    ], [[214, 260, 92, 170]]),
  ],
  e: [
    skel(410, [
      { p: [70, 270, 220, 276, 344, 300, 330, 440, 222, 528, 98, 470, 56, 260, 106, 66, 226, -8, 352, 60], a: 'free', ha: 30, hb: -20, cb: -1 },
    ], [[212, 400, 70, 50]]),
  ],
  i: [
    skel(220, [{ p: [108, -10, 100, 200, 104, 360, 118, 522], ha: 14, hb: -30 }], []),
  ],
}

export const skeletonFor = (ch: string, variant = 0): Skel | undefined => {
  const vs = SKELETONS[ch]
  return vs?.[variant % vs.length]
}
