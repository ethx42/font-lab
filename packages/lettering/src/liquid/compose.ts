/**
 * composition + liquid knobs → Scene: lay the word out as a band, build each letter's distance field, blend neighbours
 * with a smooth-min (Fusión), trace the contours and fit the band (and its caption) to the canvas.
 * `fills` carry the ink (one fused word outline, or one entry per letter), so every existing finish renders it.
 */
import { BudgetError } from '../compose'
import type { Blob } from '../brush'
import { type Box, type Outline, type Pt, boxValid, clamp, emptyBox, growBox, polyArea } from '../geom'
import type { Composition } from '../schema'
import type { LetterSource, PlacedLetter, Scene } from '../types'
import { captionBlobs } from './caption'
import { BIG, type Grid, type Layer, carve, join, patchFor, softenRadius, stamp, stampPoly, trace } from './field'
import { BODY, type LiquidLetter, layoutWord } from './letter'
import { type LiquidStyle, liquidStyle } from './style'

/** Grid cells for the whole word: bounds memory and time (≈ 5 bytes and ≈ 60 ns per cell with strokes). */
export const MAX_CELLS = 3_000_000
/** Contour points after simplification: the same order as compose's point budget. */
export const MAX_LIQUID_POINTS = 200_000

export type LiquidLetterOpts = {
  /** real font for the caption (Lab Sans through the engine adapter) */
  caption?: LetterSource
  /** coarser field for the dashboard's instant preview */
  fast?: boolean
  /** 'word': one fused outline (default); 'letters': one fill per letter, for a finish that fuses by itself */
  fills?: 'word' | 'letters'
}
export type LiquidScene = Scene & {
  liquid: { word: Pt[][]; letters: { index: number; char: string; contours: Pt[][] }[]; components: number; missing: string[]; ms: Record<string, number> }
}

/** Radius that caps every blend width: a blend wider than the stamped margin would be cut off as a step. */
const WIDE = BODY * 1.6
/** Blend radius of a web: just enough to round its corners into the strokes. */
const WEB_R = 14
/** Reach (units) over which the blend radius is smoothed before a join. */
const SOFT = 30

const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now())
/** Smooth-min width inside a letter: joins get a fillet about as wide as the thinner stroke. */
export const joinWidth = (ra: number, rb: number) => 1.8 * Math.min(ra, rb, WIDE)
/** Units of even blend that Fusión adds per step past 1. */
const MELT = 120
/**
 * Smooth-min width between letters (Fusión): follows the thinner stroke, so hairlines never blob. Past 1 it adds an even
 * blend, which bridges gaps; scaling the radius term further would magnify its jumps into steps on the outline.
 */
export const fuseWidth = (fusion: number) => (ra: number, rb: number) => Math.min(fusion, 1) * 3.4 * Math.min(Math.max(ra, 6), Math.max(rb, 6), WIDE) + Math.max(0, fusion - 1) * MELT

/** One letter's field on the word grid: strokes joined in order, eyes carved last. */
export const letterLayer = (g: Grid, l: LiquidLetter, margin: number): Layer | null => {
  const ink = l.spines.filter((s) => !s.cut)
  const L = patchFor(g, ink, margin)
  if (!L) return null
  const parts = ink.map((s) => {
    const p = patchFor(g, [s], margin)
    return p && softenRadius(stamp(g, p, s, margin), Math.round(SOFT / g.c), WIDE * 1.8)
  })
  for (const p of parts) if (p) join(L, p, joinWidth)
  for (const web of l.webs) {
    const p = patchFor(g, [{ pts: web, r: web.map(() => 0) }], WEB_R * 4)
    if (p) join(L, stampPoly(g, p, web, WEB_R), joinWidth)
  }
  for (const s of l.spines)
    if (s.cut) {
      const p = patchFor(g, [s], margin)
      if (p) carve(L, stamp(g, p, s, margin))
    }
  return L
}

/** Connected ink pieces: outer loops (they wind like the biggest one, holes the other way). */
export const components = (contours: Pt[][]) => {
  if (!contours.length) return 0
  const areas = contours.map(polyArea)
  const outer = Math.sign(areas.reduce((m, a) => (Math.abs(a) > Math.abs(m) ? a : m), 0))
  return areas.filter((a) => Math.sign(a) === outer).length
}

export type WordField = { grid: Grid; word: Layer; letters: { l: LiquidLetter; layer: Layer }[] }

/** The word's fields in world units. `cell` is the sampling step (units); a fixed `at` grid makes two settings comparable. */
export const wordField = (letters: LiquidLetter[], fusion: number, cell: number, at?: Grid): WordField | null => {
  const box = emptyBox()
  for (const l of letters) for (const s of l.spines) if (!s.cut) s.pts.forEach((p, i) => growBox(box, p, s.r[i]))
  if (!boxValid(box)) return null
  const margin = Math.max(3 * cell, WIDE * Math.max(1.8, fusion * 3.4))
  const c = Math.max(cell, Math.sqrt(((box.x1 - box.x0 + 2 * margin) * (box.y1 - box.y0 + 2 * margin)) / MAX_CELLS))
  // samples sit on multiples of the cell: a wider margin (more Fusión) must not resample the needles
  const x0 = Math.floor((box.x0 - margin) / c) * c, y0 = Math.floor((box.y0 - margin) / c) * c
  const grid: Grid = at ?? { x0, y0, c, w: Math.ceil((box.x1 + margin - x0) / c), h: Math.ceil((box.y1 + margin - y0) / c) }
  const word: Layer = { i0: 0, j0: 0, w: grid.w, h: grid.h, d: new Float32Array(grid.w * grid.h).fill(BIG), r: new Float32Array(grid.w * grid.h) }
  const out: WordField['letters'] = []
  const width = fuseWidth(fusion), soft = 1 + 2 * Math.max(0, fusion - 1)
  for (const l of letters) {
    const layer = letterLayer(grid, l, margin)
    if (!layer) continue
    out.push({ l, layer })
    join(word, softenRadius(layer, Math.round((SOFT * soft) / c), WIDE * 1.8 * soft), width)
  }
  return { grid, word, letters: out }
}

const toOutline = (poly: Pt[]): Outline => ({ start: poly[0], segs: poly.slice(1).map((p1) => ({ kind: 'L' as const, p1 })) })

export const composeLiquid = (comp: Composition, style: LiquidStyle, opts: LiquidLetterOpts = {}): LiquidScene => {
  const t0 = now()
  const chars = [...(comp.layout.case === 'upper' ? comp.text.toUpperCase() : comp.layout.case === 'lower' ? comp.text.toLowerCase() : comp.text)].map((char, index) => ({ char, index }))
  const { letters, missing } = layoutWord(chars, comp.seed, style, comp.letters)
  const { width: W, height: H, padding } = comp.canvas
  // sampling step: about one canvas pixel, from the word's nominal width, within sane bounds
  const nominal = letters.reduce((s, l) => Math.max(s, l.x + l.adv), 0) + 600
  const cell = clamp(nominal / Math.max(1, W * (1 - 2 * padding * (Math.min(W, H) / W))) * (opts.fast ? 2.6 : 1), 1.6, 9)
  const field = wordField(letters, style.fusion, cell)
  const t1 = now()
  const word = field ? trace(field.grid, field.word) : []
  const perLetter = field ? field.letters.map(({ l, layer }) => ({ index: l.index, char: l.char, contours: trace(field.grid, layer) })) : []
  const count = components(word)
  const t2 = now()

  const band = emptyBox()
  for (const p of word) for (const q of p) growBox(band, q)
  const box: Box = boxValid(band) ? band : { x0: 0, y0: -1000, x1: 1000, y1: 0 }
  const bandH = box.y1 - box.y0, bandW = box.x1 - box.x0
  const cap = style.caption && opts.caption ? captionBlobs(style.caption, opts.caption, comp.style, { width: bandW * 0.5, height: bandH * 0.105 }) : null
  // the caption hangs under the band, centred on it, a little gap away
  const gap = cap ? bandH * 0.12 : 0
  const full: Box = cap ? { x0: Math.min(box.x0, box.x0 + bandW / 2 - cap.width / 2), x1: Math.max(box.x1, box.x0 + bandW / 2 + cap.width / 2), y0: box.y0, y1: box.y1 + gap + cap.height } : box
  const pad = Math.min(W, H) * padding
  const k = Math.min((W - 2 * pad) / Math.max(1, full.x1 - full.x0), (H - 2 * pad) / Math.max(1, full.y1 - full.y0))
  const ox = W / 2 - ((full.x0 + full.x1) / 2) * k, oy = H / 2 - ((full.y0 + full.y1) / 2) * k
  const map = (p: Pt): Pt => ({ x: p.x * k + ox, y: p.y * k + oy })
  const mapAll = (ps: Pt[][]) => ps.map((poly) => poly.map(map))

  const wordPx = mapAll(word)
  const lettersPx = perLetter.map((l) => ({ ...l, contours: mapAll(l.contours) }))
  const fills =
    (opts.fills ?? 'word') === 'letters'
      ? lettersPx.filter((l) => l.contours.length).map((l) => ({ outlines: l.contours.map(toOutline), letter: l.index }))
      : wordPx.length ? [{ outlines: wordPx.map(toOutline), letter: -1 }] : []
  const cx = box.x0 + bandW / 2 - (cap?.width ?? 0) / 2, cy = box.y1 + gap
  const blobs: Blob[] = cap ? cap.polys.map((poly) => ({ poly: poly.map((p) => map({ x: p.x + cx, y: p.y + cy })), level: 3, kind: 'dot', letter: -1 })) : []

  const points = fills.reduce((s, f) => s + f.outlines.reduce((t, o) => t + o.segs.length + 1, 0), 0) + blobs.reduce((s, b) => s + b.poly.length, 0)
  if (points > MAX_LIQUID_POINTS) throw new BudgetError(`liquid lettering too complex (${points} points, max ${MAX_LIQUID_POINTS}): shorten the text`)
  const placed: PlacedLetter[] = letters.map((l) => {
    const x0 = l.x, x1 = l.x + l.adv, top = -1000 * l.sy
    const quad = [{ x: x0, y: top }, { x: x1, y: top }, { x: x1, y: 0 }, { x: x0, y: 0 }].map(map)
    const b = emptyBox()
    quad.forEach((p) => growBox(b, p))
    return { index: l.index, char: l.char, quad, center: map({ x: (x0 + x1) / 2, y: top / 2 }), box: b }
  })
  return {
    width: W,
    height: H,
    unit: k,
    ribbons: [],
    blobs,
    fills,
    letters: placed,
    stats: { ribbons: 0, points, blobs: blobs.length, letters: placed.length, ms: Math.round(now() - t0) },
    liquid: { word: wordPx, letters: lettersPx, components: count, missing, ms: { field: Math.round(t1 - t0), trace: Math.round(t2 - t1), total: Math.round(now() - t0) } },
  }
}

/** The species as a letter source: `compose` hands the whole word over, since these letters only exist fused. */
export const liquidSource = (caption?: LetterSource): LiquidSource => ({
  kind: 'liquid',
  spaceAdvance: 420,
  plan: () => null,
  whole: (comp, { fast }) => composeLiquid(comp, liquidStyle(comp.liquid), { caption, fast }),
  caption,
})
export type LiquidSource = LetterSource & { caption?: LetterSource }
