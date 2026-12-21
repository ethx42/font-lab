import type { Glyph } from '../build'
import { type PerceptFont, OUTLIER_Z, isInked, mean, outlineHash, robustZ, round } from './font'
import { type Grid, type ViewingId, gaussianBlur, gridFor, opening, psfSigma, rasterize } from './raster'

/**
 * Perceived white between two glyphs: inside the band (x-height for anything lowercase, cap height
 * otherwise), per row, the paper between the left glyph's right ink edge and the right glyph's left ink edge,
 * weighted by how white it looks after the eye's blur (1 − blurred ink). Open sides count only to a depth
 * below the glyph's outermost ink in the band (HT Letterspacer's depth, 15 % of the x-height), so the arms
 * of T or r do not count their whole undercut. Reported as a mean gap width in font units.
 * Figures are their own system: measured against 0, and tabular figures (one advance) only for centring.
 * `body`: measure the letter body only, without ornament thinner than BODY_WIDTH of the font's stem
 * (organic tendrils, webs, thorns); the ornament neither bounds the gap nor darkens it.
 */
export type WhiteOpts = { ppem?: number; viewing?: ViewingId; rasterPpem?: number; depth?: number; top?: number; body?: boolean }

export const WHITE_DEPTH = 0.15
/** Control-pair disagreement from which the white measure is not trusted on a font. */
export const UNRELIABLE_NOISE = 0.25
/** Body mode drops features narrower than this fraction of the font's dominant stem. */
export const BODY_WIDTH = 0.6

type Prepared = { g: Glyph; grid: Grid; blur: Float32Array; left: Float64Array; right: Float64Array }
export type Band = 'x' | 'cap' | 'fig'

/** Control pairs: the reference rhythm of each band (figures against 0). */
export const CONTROL_PAIRS = { x: ['nn', 'oo'], cap: ['HH', 'OO'], fig: ['00'] } as const
const PARTNERS = { x: ['n', 'o'], cap: ['H', 'O'], fig: ['0'] } as const

export const isLower = (ch: string) => ch !== ch.toUpperCase() && ch === ch.toLowerCase()
const isFigure = (ch: string) => /^[0-9]$/.test(ch)
export const bandOfChar = (ch: string): Band => (isFigure(ch) ? 'fig' : isLower(ch) ? 'x' : 'cap')

/** Ink-weighted median run of ink across the middle of a glyph's band: its dominant stem width, in units. */
const stemWidth = (raw: Float32Array, grid: Grid, band: [number, number]) => {
  const runs: number[] = []
  for (let r = 0; r < grid.h; r++) {
    const y = grid.y1 - (r + 0.5) / grid.scale
    if (y < band[0] + 0.2 * (band[1] - band[0]) || y > band[0] + 0.8 * (band[1] - band[0])) continue
    let run = 0
    for (let c = 0; c <= grid.w; c++) {
      if (c < grid.w && raw[r * grid.w + c] >= 0.5) run++
      else if (run) runs.push(run), (run = 0)
    }
  }
  const sorted = runs.sort((a, b) => a - b), total = sorted.reduce((a, b) => a + b, 0)
  let acc = 0
  for (const v of sorted) if ((acc += v) >= total / 2) return v / grid.scale
  return 0
}

/**
 * The white measuring engine of one master: `white(left, right, band, kerned, extra)` is the mean perceived gap
 * (units) of a glyph pair with the right glyph moved `extra` units away (a sidebearing delta).
 */
export const whiteMeter = (font: PerceptFont, opts: WhiteOpts = {}) => {
  const ppem = opts.ppem ?? 12
  const R = opts.rasterPpem ?? 100
  const scale = R / 1000
  const sigma = psfSigma(ppem, opts.viewing ?? 'reading', R)
  const pad = Math.ceil(3 * sigma) + 1
  const [y0, y1] = font.inkY
  const depth = (opts.depth ?? WHITE_DEPTH) * font.xBand[1]
  const bands: Record<Band, [number, number]> = { x: font.xBand, cap: font.capBand, fig: font.capBand }
  const cache = new Map<string, Prepared>()

  // every glyph shares the row grid of the font frame: rows are comparable across glyphs
  const frame = gridFor(0, 1, y0, y1, scale, pad)
  const rasterOf = (g: Glyph) => {
    const grid: Grid = { ...gridFor(Math.min(0, g.xMin), Math.max(g.advance, g.xMax), 0, 1, scale, pad), y1: frame.y1, h: frame.h }
    return { grid, raw: rasterize(g.contours, grid) }
  }
  const control = [font.byChar.get('H'), font.byChar.get('n')].find(isInked)
  const stem = control ? (({ grid, raw }) => stemWidth(raw, grid, control === font.byChar.get('H') ? font.capBand : font.xBand))(rasterOf(control)) : 0
  const bodyR = opts.body && stem > 0 ? (BODY_WIDTH * stem * scale) / 2 : 0

  /** The body: ink kept by the opening, plus its antialiased fringe. */
  const bodyOf = (raw: Float32Array, w: number, h: number) => {
    const kept = opening(raw, w, h, bodyR)
    const out = new Float32Array(raw.length)
    for (let i = 0; i < raw.length; i++) {
      const x = i % w
      const near = kept[i] || (raw[i] < 0.5 && ((x > 0 && kept[i - 1]) || (x + 1 < w && kept[i + 1]) || (i >= w && kept[i - w]) || (i + w < raw.length && kept[i + w])))
      if (near) out[i] = raw[i]
    }
    return out
  }

  const prepare = (g: Glyph): Prepared => {
    const hit = cache.get(g.name)
    if (hit) return hit
    const r = rasterOf(g)
    const shared = r.grid
    const raw = bodyR > 0 ? bodyOf(r.raw, shared.w, shared.h) : r.raw
    const blur = gaussianBlur(raw, shared.w, shared.h, sigma)
    const left = new Float64Array(shared.h).fill(NaN), right = new Float64Array(shared.h).fill(NaN)
    for (let row = 0; row < shared.h; row++) {
      const o = row * shared.w
      let a = -1, b = -1
      for (let c = 0; c < shared.w; c++) if (raw[o + c] > 0.01) {
        if (a < 0) a = c
        b = c
      }
      if (a < 0) continue
      left[row] = shared.x0 + (a + 1 - Math.min(1, raw[o + a])) / scale
      right[row] = shared.x0 + (b + Math.min(1, raw[o + b])) / scale
    }
    const p = { g, grid: shared, blur, left, right }
    cache.set(g.name, p)
    return p
  }

  const sample = (p: Prepared, r: number, x: number) => {
    const c = (x - p.grid.x0) * scale - 0.5
    const i = Math.floor(c)
    if (i < -1 || i >= p.grid.w) return 0
    const t = c - i
    const a = i >= 0 ? p.blur[r * p.grid.w + i] : 0
    const b = i + 1 < p.grid.w ? p.blur[r * p.grid.w + i + 1] : 0
    return a + (b - a) * t
  }

  const rowsOf = (band: [number, number]) => {
    const rows: number[] = []
    for (let r = 0; r < frame.h; r++) {
      const y = frame.y1 - (r + 0.5) / scale
      if (y > band[0] && y < band[1]) rows.push(r)
    }
    return rows
  }

  /** Mean gap width (units) of a pair inside a band; null when a side has no ink in the band. `region` collects the measured rows. */
  const white = (lg: Glyph, rg: Glyph, band: Band, kerned: boolean, extra = 0, region?: { y: number; x0: number; x1: number }[]): number | null => {
    if (!isInked(lg) || !isInked(rg)) return null
    const L = prepare(lg), Rp = prepare(rg)
    const rows = rowsOf(bands[band])
    const lExt = Math.max(...rows.map((r) => L.right[r]).filter(Number.isFinite))
    const rExt = Math.min(...rows.map((r) => Rp.left[r]).filter(Number.isFinite))
    if (!Number.isFinite(lExt) || !Number.isFinite(rExt)) return null
    const off = lg.advance + (kerned ? font.kern(lg.name, rg.name) : 0) + extra
    const step = 1 / scale
    let total = 0
    for (const r of rows) {
      const xr = Number.isFinite(L.right[r]) ? Math.max(L.right[r], lExt - depth) : lExt - depth
      const xl = (Number.isFinite(Rp.left[r]) ? Math.min(Rp.left[r], rExt + depth) : rExt + depth) + off
      region?.push({ y: frame.y1 - (r + 0.5) / scale, x0: xr, x1: xl })
      for (let x = xr; x < xl; x += step) {
        const w = Math.min(step, xl - x), xm = x + w / 2
        total += w * (1 - Math.min(1, sample(L, r, xm) + sample(Rp, r, xm - off)))
      }
    }
    return total / rows.length
  }

  const glyph = (ch: string) => font.byChar.get(ch)
  const pairBand = (a: string, b: string): Band => (isLower(a) || isLower(b) ? 'x' : isFigure(a) && isFigure(b) ? 'fig' : 'cap')
  const pairWhite = (a: string, b: string, kerned: boolean, extra = 0, region?: { y: number; x0: number; x1: number }[]) => {
    const ga = glyph(a), gb = glyph(b)
    return ga && gb ? white(ga, gb, pairBand(a, b), kerned, extra, region) : null
  }

  // reference per band: the mean of its control pairs
  const ref = (band: Band, kerned: boolean) => mean(CONTROL_PAIRS[band].map(([a, b]) => pairWhite(a, b, kerned)).filter((v): v is number => v !== null))
  const refs = Object.fromEntries((['x', 'cap', 'fig'] as const).map((b) => [b, { kerned: ref(b, true), raw: ref(b, false) }])) as Record<Band, { kerned: number; raw: number }>
  // no white at all between the controls (outer ink of each letter reaches into its neighbour on every row): nothing to compare against
  const blind = [refs.x.kerned, refs.x.raw, refs.cap.kerned, refs.cap.raw].some((r) => !(r >= 1))

  /** The white a glyph's side makes against the partners of its band (n o, H O or 0), moved `extra` units out. */
  const side = (g: Glyph, which: 'left' | 'right', band: Band, kerned: boolean, extra = 0) => {
    const vs = PARTNERS[band]
      .map((c) => glyph(c))
      .filter(isInked)
      .map((P) => (which === 'left' ? white(P, g, band, kerned, extra) : white(g, P, band, kerned, extra)))
      .filter((v): v is number => v !== null)
    return vs.length ? mean(vs) : null
  }

  const figures = [...new Set('0123456789'.split('').map(glyph).filter(isInked))]
  const tabular = figures.length >= 5 && figures.every((g) => Math.abs(g.advance - figures[0].advance) < 0.5)

  return { ppem, depth, bands, refs, blind, stem, body: bodyR > 0, tabular, white, pairWhite, pairBand, side, glyph }
}

export type WhiteMeter = ReturnType<typeof whiteMeter>

export const perceivedWhite = (font: PerceptFont, opts: WhiteOpts = {}) => {
  const m = whiteMeter(font, opts)
  const { refs, blind } = m
  const dev = (v: number, band: Band, kerned: boolean) => v / refs[band][kerned ? 'kerned' : 'raw'] - 1

  const controls = (['x', 'cap', 'fig'] as const).flatMap((band) =>
    CONTROL_PAIRS[band].map((pair) => {
      const k = m.pairWhite(pair[0], pair[1], true), r = m.pairWhite(pair[0], pair[1], false)
      return { pair, band, white: k === null ? null : round(k, 1), dev: k === null || blind ? null : round(dev(k, band, true)), devRaw: r === null || blind ? null : round(dev(r, band, false)) }
    }),
  )
  // the figure reference is one pair: it measures, it does not add noise
  const noise = blind ? null : Math.max(0, ...controls.filter((c) => c.band !== 'fig').map((c) => Math.abs(c.dev ?? 0)))

  // letters and figures, one character per distinct drawing
  const seen = new Map<string, string>()
  for (const ch of [...font.byChar.keys()].filter((c) => /^[A-Za-z0-9ÑñÇç]$/u.test(c)).sort()) {
    const g = m.glyph(ch)!
    if (isInked(g) && !seen.has(outlineHash([g], false))) seen.set(outlineHash([g], false), ch)
  }
  const chars = blind ? [] : [...seen.values()].sort()
  const figRef = refs.fig.raw >= 1

  // sides: each glyph against the control glyphs of its band (Tracy's method: nXn, oXo / HXH, OXO / 0X0)
  const sides = chars.flatMap((ch) => {
    const band = bandOfChar(ch)
    if (band === 'fig' && !figRef) return []
    const g = m.glyph(ch)!
    return (['left', 'right'] as const).flatMap((s) => {
      const k = m.side(g, s, band, true), r = m.side(g, s, band, false)
      return k === null || r === null ? [] : [{ glyph: ch, side: s, band, white: k, whiteRaw: r, dev: dev(k, band, true), devRaw: dev(r, band, false), tabular: band === 'fig' && m.tabular }]
    })
  })
  // tabular figures sit in a fixed cell: their white is the cell's, not a spacing choice; they are judged on centring
  const ranked = sides.filter((s) => !s.tabular)
  const zs = robustZ(ranked.map((s) => s.dev)), zr = robustZ(ranked.map((s) => s.devRaw))
  const zOf = new Map(ranked.map((s, i) => [s, [zs[i], zr[i]]]))
  const sideRows = sides
    .map((s) => ({ glyph: s.glyph, side: s.side, band: s.band, white: round(s.white, 1), dev: round(s.dev), devRaw: round(s.devRaw), z: zOf.has(s) ? round(zOf.get(s)![0], 2) : null, zRaw: zOf.has(s) ? round(zOf.get(s)![1], 2) : null, tabular: s.tabular }))
    .sort((a, b) => Math.abs(b.z ?? 0) - Math.abs(a.z ?? 0) || (a.glyph + a.side < b.glyph + b.side ? -1 : 1))
  const centring = m.tabular
    ? chars.filter(isFigureChar).map((ch) => {
        const l = sides.find((s) => s.glyph === ch && s.side === 'left'), r = sides.find((s) => s.glyph === ch && s.side === 'right')
        // moving the ink right by `offset` units evens the white on both sides
        return { glyph: ch, offset: l && r ? round((l.whiteRaw - r.whiteRaw) / -2, 1) : null }
      })
    : []

  // every pair of letters and figures (pairs with a tabular figure are cells, not spacing)
  const all: { pair: string; band: Band; white: number; dev: number; devRaw: number }[] = []
  for (const a of chars)
    for (const b of chars) {
      if (m.tabular && (isFigureChar(a) || isFigureChar(b))) continue
      const band = m.pairBand(a, b)
      if (band === 'fig' && !figRef) continue
      const k = m.pairWhite(a, b, true), r = m.pairWhite(a, b, false)
      if (k !== null && r !== null) all.push({ pair: a + b, band, white: k, dev: dev(k, band, true), devRaw: dev(r, band, false) })
    }
  const pz = robustZ(all.map((p) => p.dev))
  const pairs = all
    .map((p, i) => ({ pair: p.pair, band: p.band, white: round(p.white, 1), dev: round(p.dev), devRaw: round(p.devRaw), z: round(pz[i], 2) }))
    .sort((a, b) => Math.abs(b.z) - Math.abs(a.z) || (a.pair < b.pair ? -1 : 1))

  return {
    ppem: m.ppem,
    depth: Math.round(m.depth),
    /** body mode: ornament thinner than BODY_WIDTH × stem dropped before measuring */
    body: m.body ? { stem: round(m.stem, 1), minWidth: round(BODY_WIDTH * m.stem, 1) } : null,
    reference: { x: round(refs.x.kerned, 1), cap: round(refs.cap.kerned, 1), fig: round(refs.fig.kerned, 1), xRaw: round(refs.x.raw, 1), capRaw: round(refs.cap.raw, 1), figRaw: round(refs.fig.raw, 1) },
    controls,
    /** largest |deviation| among the letter control pairs: the measure's noise floor on this font; null when the controls show no white */
    noise: noise === null ? null : round(noise),
    /** false when the controls disagree by ≥ 25 % (controls of unlike shapes) or show no white (sides and pairs are then empty) */
    reliable: noise !== null && noise < UNRELIABLE_NOISE,
    figures: { system: !figRef ? null : m.tabular ? ('tabular' as const) : ('proportional' as const), centring },
    sides: sideRows,
    sideOutliers: sideRows.filter((s) => Math.abs(s.z ?? 0) >= OUTLIER_Z || Math.abs(s.zRaw ?? 0) >= OUTLIER_Z).length,
    pairs: pairs.slice(0, opts.top ?? 30),
    pairCount: pairs.length,
    pairOutliers: pairs.filter((p) => Math.abs(p.z) >= OUTLIER_Z).length,
    /** for drawing (functions are left out of JSON): the white of any pair and the rows it was measured on, in pair units */
    measure: (a: string, b: string, kerned = true) => m.pairWhite(a, b, kerned),
    region: (a: string, b: string, kerned = true) => {
      const rows: { y: number; x0: number; x1: number }[] = []
      m.pairWhite(a, b, kerned, 0, rows)
      return rows
    },
  }
}

const isFigureChar = isFigure
