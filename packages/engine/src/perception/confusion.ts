import { type PerceptFont, isInked, layoutText, median, outlineHash, renderPlaced, round, runExtent } from './font'
import { type ViewingId, gaussianBlur, gridFor, psfSigma } from './raster'

/** Text sizes (ppem) and one display size (48 px). */
export const CONFUSION_SIZES = [9, 12, 16, 48]

/** Pairs every report lists: the classic confusions (Bouma 1971 and display practice) and the lab's known defects. */
export const DOCUMENTED_PAIRS: { a: string; b: string; source: 'bouma' | 'lab' }[] = [
  ...(
    [['c', 'e'], ['a', 's'], ['i', 'l'], ['i', '1'], ['l', '1'], ['I', 'l'], ['I', '1'], ['rn', 'm'], ['cl', 'd'], ['O', '0'], ['5', 'S'], ['6', 'b'], ['6', 'G'], ['E', '6'], ['i', 'j']] as const
  ).map(([a, b]) => ({ a, b, source: 'bouma' as const })),
  { a: '6', b: '5', source: 'lab' },
]

/** Letters and figures compared pairwise. */
const CANDIDATE = /^[A-Za-z0-9ÑñÇç]$/u

export type Silhouette = { text: string; w: number; h: number; img: Float32Array; center: number; s1: number; s2: number; pxPerUnit: number }

export type ConfusionOpts = { sizes?: number[]; viewing?: ViewingId; top?: number }

/** Raster px per em: text sizes are drawn at an integer oversample near 48 px/em so shifts are sub-pixel. */
export const oversample = (size: number) => Math.max(1, Math.round(48 / size))

/**
 * Window a reader identifies a letter in: the advance box horizontally, and the line vertically
 * (a quarter em below the baseline, a quarter em above the caps). Ink outside it (tendrils, hooks
 * reaching into the neighbours) still blurs into the window but is not compared.
 */
export const letterWindow = (font: PerceptFont): [number, number] => [Math.max(font.inkY[0], -250), Math.min(font.inkY[1], font.capBand[1] + 250)]

/**
 * Blurred silhouette of a character or a run, baseline-aligned in the font's common vertical frame and
 * cropped to its advance box. `center`: middle of the advance box (px), the alignment point of two silhouettes.
 */
export const silhouette = (font: PerceptFont, text: string, size: number, viewing: ViewingId = 'glance'): Silhouette => {
  const R = size * oversample(size)
  const scale = R / 1000
  const sigma = psfSigma(size, viewing, R)
  const pad = Math.ceil(3 * sigma) + 1
  const { placed, width } = layoutText(font, text, true)
  const [xa, xb] = runExtent(placed, width)
  const [y0, y1] = letterWindow(font)
  const grid = gridFor(xa, xb, Math.min(y0, font.inkY[0]), Math.max(y1, font.inkY[1]), scale, pad)
  const full = gaussianBlur(renderPlaced(placed, grid), grid.w, grid.h, sigma)
  const c0 = Math.round(-grid.x0 * scale), c1 = Math.max(c0 + 1, Math.round((width - grid.x0) * scale))
  const r0 = Math.round((grid.y1 - y1) * scale), r1 = Math.round((grid.y1 - y0) * scale)
  const w = c1 - c0, h = r1 - r0
  const img = new Float32Array(w * h)
  let s1 = 0, s2 = 0
  for (let r = 0; r < h; r++)
    for (let c = 0; c < w; c++) {
      const v = full[(r + r0) * grid.w + c + c0]
      img[r * w + c] = v
      s1 += v
      s2 += v * v
    }
  return { text, w, h, img, center: w / 2, s1, s2, pxPerUnit: scale }
}

/**
 * Normalized cross-correlation of two silhouettes with their advance boxes centred, best over a horizontal
 * shift of ±`reach` of the em (4 %). The frame is the union of both canvases; paper counts as 0.
 */
export const ncc = (A: Silhouette, B: Silhouette, reach = 0.04) => {
  const h = A.h
  const maxShift = Math.max(1, Math.round(reach * 1000 * A.pxPerUnit))
  const base = Math.round(A.center - B.center)
  let best = -Infinity, bestShift = 0
  for (let s = -maxShift; s <= maxShift; s++) {
    const off = base + s
    const j0 = Math.max(0, -off), j1 = Math.min(B.w, A.w - off)
    let ab = 0
    for (let r = 0; r < h; r++) {
      const ra = r * A.w + off, rb = r * B.w
      for (let j = j0; j < j1; j++) ab += A.img[ra + j] * B.img[rb + j]
    }
    const N = h * (Math.max(A.w, off + B.w) - Math.min(0, off))
    const va = A.s2 - (A.s1 * A.s1) / N, vb = B.s2 - (B.s1 * B.s1) / N
    const v = va > 0 && vb > 0 ? (ab - (A.s1 * B.s1) / N) / Math.sqrt(va * vb) : 0
    if (v > best) (best = v), (bestShift = s)
  }
  return { score: best, shift: bestShift / A.pxPerUnit }
}

/** Horizontal and vertical bands of the shape descriptor. */
export const SHAPE_BANDS = 10
/**
 * Smallest size (ppem) at which the build joins the ranking. Under the glance blur a 12 px letter is a few pixels a
 * side, so its band profile is quantization: there it moved Cubierta's 6/5 from #5 to #19. Text sizes rank by NCC.
 */
export const SHAPE_MIN_SIZE = 24

/**
 * Structure of a blurred silhouette, thresholded at half its darkest value (a hairline face at 12 px never reaches
 * 0.5, yet its build is still seen): how far paper reaches in from
 * each side, band by band (left and right per row band, top and bottom per column band, as a share of the window),
 * and its closed counters (paper not reaching the frame, ≥ 1 % of it). Thin ornament falls under the threshold, so
 * the descriptor sees the letter's build where pixel correlation also sees the tendrils.
 */
export const shapeOf = (S: Silhouette) => {
  const { w, h, img } = S
  const ink = 0.5 * img.reduce((m, v) => Math.max(m, v), 0) || 1
  const on = (r: number, c: number) => img[r * w + c] >= ink
  const sides = { L: [] as number[], R: [] as number[], T: [] as number[], B: [] as number[] }
  for (let k = 0; k < SHAPE_BANDS; k++) {
    const r0 = Math.floor((k * h) / SHAPE_BANDS), r1 = Math.max(r0 + 1, Math.floor(((k + 1) * h) / SHAPE_BANDS))
    let l = w, r = w
    for (let y = r0; y < r1; y++) {
      for (let x = 0; x < w; x++) if (on(y, x)) { l = Math.min(l, x); break }
      for (let x = w - 1; x >= 0; x--) if (on(y, x)) { r = Math.min(r, w - 1 - x); break }
    }
    sides.L.push(Math.min(1, l / w)), sides.R.push(Math.min(1, r / w))
    const c0 = Math.floor((k * w) / SHAPE_BANDS), c1 = Math.max(c0 + 1, Math.floor(((k + 1) * w) / SHAPE_BANDS))
    let t = h, b = h
    for (let x = c0; x < c1; x++) {
      for (let y = 0; y < h; y++) if (on(y, x)) { t = Math.min(t, y); break }
      for (let y = h - 1; y >= 0; y--) if (on(y, x)) { b = Math.min(b, h - 1 - y); break }
    }
    sides.T.push(Math.min(1, t / h)), sides.B.push(Math.min(1, b / h))
  }
  const seen = new Uint8Array(w * h)
  let holes = 0
  for (let i = 0; i < w * h; i++) {
    if (seen[i] || img[i] >= ink) continue
    let open = false, n = 0
    const stack = [i]
    seen[i] = 1
    while (stack.length) {
      const j = stack.pop()!, x = j % w, y = Math.floor(j / w)
      n++
      if (x === 0 || y === 0 || x === w - 1 || y === h - 1) open = true
      for (const k of [x > 0 ? j - 1 : -1, x < w - 1 ? j + 1 : -1, j - w, j + w]) if (k >= 0 && k < w * h && !seen[k] && img[k] < ink) (seen[k] = 1), stack.push(k)
    }
    if (!open && n >= 0.01 * w * h) holes++
  }
  return { ...sides, holes }
}
export type Shape = ReturnType<typeof shapeOf>

/** Mean side-profile difference (0 = same build) plus 0.1 per closed counter of difference. */
export const shapeDistance = (a: Shape, b: Shape) => {
  let s = 0
  for (const k of ['L', 'R', 'T', 'B'] as const) for (let i = 0; i < SHAPE_BANDS; i++) s += Math.abs(a[k][i] - b[k][i])
  return s / (4 * SHAPE_BANDS) + 0.1 * Math.abs(a.holes - b.holes)
}

/** Same letter, whatever the case or diacritic: not a confusion. */
export const letterKey = (ch: string) => ch.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

/**
 * One representative character per distinct drawing: aliases of one glyph and glyphs with identical outlines
 * (unicase lowercase copied from the caps) collapse to the first character in code point order.
 */
export const confusionCandidates = (font: PerceptFont) => {
  const seen = new Map<string, string>()
  for (const ch of [...font.byChar.keys()].filter((c) => CANDIDATE.test(c)).sort()) {
    const g = font.byChar.get(ch)!
    if (!isInked(g)) continue
    const key = outlineHash([g], false)
    if (!seen.has(key)) seen.set(key, ch)
  }
  return [...seen.values()].sort()
}

/** `score`: NCC of the silhouettes; `shape`: their shape distance; `z`: the combined robust z the pair is ranked by. */
export type ConfusionPair = { a: string; b: string; score: number; shape: number; z: number; rank: number; shift: number }
export type DocumentedPair = { a: string; b: string; source: string; status: 'ok' | 'missing' | 'same-glyph' } & Partial<Omit<ConfusionPair, 'a' | 'b'>>
export type ConfusionAtSize = { size: number; viewing: ViewingId; pairs: number; median: number; top: ConfusionPair[]; documented: DocumentedPair[] }

/**
 * Confusion matrix of a master: every pair of letters and figures (distinct glyphs, different letters) at each size,
 * plus the documented pairs, runs included (rn/m). Two views of each pair, as robust z against all pairs of the
 * master: the pixel correlation of their blurred silhouettes (NCC) and the likeness of their build (shapeOf). From
 * SHAPE_MIN_SIZE up a pair ranks by max(z_ncc, (z_ncc + z_shape)/√2): what the pixels already confuse stays, and a
 * pair whose build agrees while its texture differs (ornament, cobwebs) climbs. Below it, by z_ncc alone.
 */
export const confusionMatrix = (font: PerceptFont, opts: ConfusionOpts = {}) => {
  const sizes = opts.sizes ?? CONFUSION_SIZES
  const viewing = opts.viewing ?? 'glance'
  const topN = opts.top ?? 24
  const chars = confusionCandidates(font)
  const pairs: [string, string][] = []
  for (let i = 0; i < chars.length; i++) for (let j = i + 1; j < chars.length; j++) if (letterKey(chars[i]) !== letterKey(chars[j])) pairs.push([chars[i], chars[j]])
  const glyphOf = (t: string) => [...t].map((c) => font.byChar.get(c))
  const perSize: ConfusionAtSize[] = sizes.map((size) => {
    const sil = new Map<string, Silhouette>()
    const shapes = new Map<string, Shape>()
    const get = (t: string) => sil.get(t) ?? sil.set(t, silhouette(font, t, size, viewing)).get(t)!
    const shape = (t: string) => shapes.get(t) ?? shapes.set(t, shapeOf(get(t))).get(t)!
    const scored = pairs.map(([a, b]) => ({ a, b, ...ncc(get(a), get(b)), shape: shapeDistance(shape(a), shape(b)) }))
    // robust z against the pairs of this master and size (the documented pairs reuse the same centre and scale)
    const zFor = (xs: number[]) => {
      const m = median(xs)
      const mad = Math.max(median(xs.map((x) => Math.abs(x - m))), Math.abs(m) * 0.02, 1e-9)
      return (x: number) => (x - m) / (1.4826 * mad)
    }
    const zN = zFor(scored.map((s) => s.score)), zS = zFor(scored.map((s) => -s.shape))
    const combined = (score: number, dist: number) => (size >= SHAPE_MIN_SIZE ? Math.max(zN(score), (zN(score) + zS(-dist)) / Math.SQRT2) : zN(score))
    const ranked = scored.map((s) => ({ ...s, z: combined(s.score, s.shape) })).sort((p, q) => q.z - p.z || (p.a + p.b < q.a + q.b ? -1 : 1))
    const rankOf = (z: number) => 1 + ranked.filter((r) => r.z > z).length
    const fmt = (p: { a: string; b: string; score: number; shape: number; shift: number; z: number }, rank: number): ConfusionPair => ({ a: p.a, b: p.b, score: round(p.score), shape: round(p.shape), z: round(p.z, 2), rank, shift: Math.round(p.shift) })
    const documented: DocumentedPair[] = DOCUMENTED_PAIRS.map(({ a, b, source }) => {
      const ga = glyphOf(a), gb = glyphOf(b)
      if (ga.some((g) => !g) || gb.some((g) => !g)) return { a, b, source, status: 'missing' }
      if (ga.length === gb.length && ga.every((g, i) => g === gb[i])) return { a, b, source, status: 'same-glyph' }
      const r = ncc(get(a), get(b)), d = shapeDistance(shape(a), shape(b)), z = combined(r.score, d)
      return { ...fmt({ a, b, ...r, shape: d, z }, rankOf(z)), source, status: 'ok' }
    })
    return {
      size,
      viewing,
      pairs: ranked.length,
      median: round(median(scored.map((s) => s.score))),
      top: ranked.slice(0, topN).map((p, i) => fmt(p, i + 1)),
      documented,
    }
  })
  return { candidates: chars.join(''), sizes: perSize }
}
