import type { Glyph } from '../build'
import { type PerceptFont, type Placed, OUTLIER_Z, isInked, layoutText, mean, median, outlineHash, renderPlaced, robustZ, round, runExtent, variance } from './font'
import { letterWindow, oversample } from './confusion'
import { type Grid, type ViewingId, gaussianBlur, gridFor, psfSigma, rasterize } from './raster'

/** Real-word sample: Spanish and English pangrams plus figures. */
export const COLOUR_SAMPLE = 'Jovencillo emponzoñado de whisky: ¡qué figurota exhibe! The quick brown fox jumps over the lazy dog 1965'

export type ColourOpts = { ppem?: number; sample?: string; counterSizes?: number[] }

type Group = 'lower' | 'upper' | 'figure'
const groupOf = (ch: string): Group | null => (/\p{N}/u.test(ch) ? 'figure' : /\p{Ll}/u.test(ch) ? 'lower' : /\p{Lu}/u.test(ch) ? 'upper' : null)
const CONTEXT: Record<Group, [string, string]> = { lower: ['n', 'o'], upper: ['H', 'O'], figure: ['H', 'O'] }

/** One character per distinct drawing among letters and figures (accented letters included). */
const colourChars = (font: PerceptFont) => {
  const seen = new Map<string, string>()
  for (const ch of [...font.byChar.keys()].filter((c) => groupOf(c)).sort()) {
    const g = font.byChar.get(ch)!
    const key = outlineHash([g], false)
    if (isInked(g) && !seen.has(key)) seen.set(key, ch)
  }
  return [...seen.values()].sort()
}

export type RunMap = { grid: Grid; placed: Placed[]; cells: [number, number][]; read: Float32Array; squint: Float32Array; width: number }

/**
 * A laid-out run as the reader sees it: coverage blurred by the reading PSF and by the squint PSF (strokes
 * merge into colour). Each glyph owns a cell: its advance with each kern split between the two neighbours,
 * so the cells tile the line.
 */
export const runMap = (font: PerceptFont, text: string, ppem = 12, rasterPpem = ppem * oversample(ppem)): RunMap => {
  const scale = rasterPpem / 1000
  const sq = psfSigma(ppem, 'squint', rasterPpem)
  const { placed, width } = layoutText(font, text, true)
  const [xa, xb] = runExtent(placed, width)
  const [y0, y1] = letterWindow(font)
  const grid = gridFor(xa, xb, Math.min(y0, font.inkY[0]), Math.max(y1, font.inkY[1]), scale, Math.ceil(3 * sq) + 1)
  const raw = renderPlaced(placed, grid)
  const cells = placed.map((p, i): [number, number] => {
    const kl = i > 0 ? p.x - (placed[i - 1].x + placed[i - 1].g.advance) : 0
    const kr = i + 1 < placed.length ? placed[i + 1].x - (p.x + p.g.advance) : 0
    return [p.x - kl / 2, p.x + p.g.advance + kr / 2]
  })
  return { grid, placed, cells, width, read: gaussianBlur(raw, grid.w, grid.h, psfSigma(ppem, 'reading', rasterPpem)), squint: gaussianBlur(raw, grid.w, grid.h, sq) }
}

/** Mean of an image over a box in units (cell × band). */
const boxMean = (img: Float32Array, g: Grid, x0: number, x1: number, y0: number, y1: number) => {
  const c0 = Math.max(0, Math.round((x0 - g.x0) * g.scale)), c1 = Math.min(g.w, Math.round((x1 - g.x0) * g.scale))
  const r0 = Math.max(0, Math.round((g.y1 - y1) * g.scale)), r1 = Math.min(g.h, Math.round((g.y1 - y0) * g.scale))
  let s = 0
  for (let r = r0; r < r1; r++) for (let c = c0; c < c1; c++) s += img[r * g.w + c]
  return c1 > c0 && r1 > r0 ? s / ((c1 - c0) * (r1 - r0)) : 0
}

const boxMax = (img: Float32Array, g: Grid, x0: number, x1: number, y0: number, y1: number) => {
  const c0 = Math.max(0, Math.round((x0 - g.x0) * g.scale)), c1 = Math.min(g.w, Math.round((x1 - g.x0) * g.scale))
  const r0 = Math.max(0, Math.round((g.y1 - y1) * g.scale)), r1 = Math.min(g.h, Math.round((g.y1 - y0) * g.scale))
  let m = 0
  for (let r = r0; r < r1; r++) for (let c = c0; c < c1; c++) m = Math.max(m, img[r * g.w + c])
  return m
}

/** Lightest point of a counter below this (paper = 1, ink = 0): the counter reads as ink. */
export const CLOSED = 0.5

/**
 * Counters as the reader sees them: white regions fully enclosed by ink (found on a fine raster), and how
 * white their lightest point stays under the reading PSF at a given size. Below 0.5 the counter reads as ink.
 */
export const counters = (g: Glyph, ppem: number, viewing: ViewingId = 'reading') => {
  if (!isInked(g)) return []
  const R = 96 * Math.max(1, Math.round(12 / ppem))
  const scale = R / 1000
  const sigma = psfSigma(ppem, viewing, R)
  const grid = gridFor(g.xMin, g.xMax, g.yMin, g.yMax, scale, Math.ceil(3 * sigma) + 2)
  const raw = rasterize(g.contours, grid)
  const blur = gaussianBlur(raw, grid.w, grid.h, sigma)
  const { w, h } = grid
  const label = new Int32Array(w * h).fill(-1) // -1 unvisited white or ink, 0 outside, k>0 counter k
  const white = (i: number) => raw[i] < 0.5
  const fill = (start: number, id: number) => {
    const stack = [start]
    label[start] = id
    const px: number[] = []
    while (stack.length) {
      const i = stack.pop()!
      px.push(i)
      const x = i % w, y = (i - x) / w
      const nb = [x > 0 ? i - 1 : -1, x + 1 < w ? i + 1 : -1, y > 0 ? i - w : -1, y + 1 < h ? i + w : -1]
      for (const j of nb) if (j >= 0 && label[j] === -1 && white(j)) (label[j] = id), stack.push(j)
    }
    return px
  }
  for (let x = 0; x < w; x++) for (const i of [x, (h - 1) * w + x]) if (label[i] === -1 && white(i)) fill(i, 0)
  for (let y = 0; y < h; y++) for (const i of [y * w, y * w + w - 1]) if (label[i] === -1 && white(i)) fill(i, 0)
  const minArea = (0.02 * R) ** 2 // ignore specks smaller than 2 % of the em squared
  const out: { area: number; lightest: number; y: number }[] = []
  let id = 1
  for (let i = 0; i < w * h; i++) {
    if (label[i] !== -1 || !white(i)) continue
    const px = fill(i, id++)
    if (px.length < minArea) continue
    // a counter is at least ~3 % of the em wide somewhere; hairline slits (deco cuts, crossing tendrils) are not
    const k = id - 1
    if (!px.some((j) => [j - 1, j + 1, j - w, j + w].every((n) => label[n] === k))) continue
    let lightest = 0, cy = 0
    for (const j of px) {
      lightest = Math.max(lightest, 1 - blur[j])
      cy += Math.floor(j / w)
    }
    out.push({ area: Math.round(px.length / (scale * scale)), lightest: round(lightest, 3), y: Math.round(grid.y1 - (cy / px.length + 0.5) / scale) })
  }
  return out.sort((a, b) => a.lightest - b.lightest || b.area - a.area)
}

/**
 * Typographic colour of a master: per glyph, perceived ink density in context (nXn and oXo for lowercase,
 * HXH and OXO for capitals and figures) inside its band, the squint peak (local dark spots), the marks of
 * accented letters against their siblings, and how its counters survive at text sizes.
 */
export const typographicColour = (font: PerceptFont, opts: ColourOpts = {}) => {
  const ppem = opts.ppem ?? 12
  const chars = colourChars(font)
  const [ly0, ly1] = letterWindow(font)
  const bandTop = (grp: Group) => (grp === 'lower' ? font.xBand[1] : font.capBand[1])

  const rows = chars.flatMap((ch) => {
    const grp = groupOf(ch)!
    const ctx = CONTEXT[grp].filter((c) => font.byChar.get(c))
    if (!ctx.length) return []
    const per = ctx.map((c) => {
      const m = runMap(font, `${c}${c}${ch}${c}${c}`, ppem)
      const [x0, x1] = m.cells[2]
      const top = bandTop(grp)
      return {
        band: boxMean(m.read, m.grid, x0, x1, 0, top),
        body: boxMean(m.read, m.grid, x0, x1, ly0, ly1),
        peak: boxMax(m.squint, m.grid, x0, x1, ly0, ly1),
        above: boxMax(m.squint, m.grid, x0, x1, top, ly1),
        below: boxMax(m.squint, m.grid, x0, x1, ly0, 0),
        aboveInk: boxMean(m.read, m.grid, x0, x1, top, ly1),
        belowInk: boxMean(m.read, m.grid, x0, x1, ly0, 0),
        windows: { [`${c}${ch}${c}`]: round(boxMean(m.read, m.grid, x0, x1, 0, top)) },
      }
    })
    const avg = (k: 'band' | 'body' | 'peak' | 'above' | 'below' | 'aboveInk' | 'belowInk') => mean(per.map((p) => p[k]))
    return [{ char: ch, group: grp, band: avg('band'), body: avg('body'), peak: avg('peak'), above: avg('above'), below: avg('below'), aboveInk: avg('aboveInk'), belowInk: avg('belowInk'), windows: Object.assign({}, ...per.map((p) => p.windows)) as Record<string, number> }]
  })

  // the real-word sample: per glyph, the mean band density over its occurrences
  const sample = runMap(font, opts.sample ?? COLOUR_SAMPLE, ppem)
  const inText = new Map<string, number[]>()
  const charOf = new Map(chars.map((c) => [outlineHash([font.byChar.get(c)!], false), c]))
  sample.placed.forEach((p, i) => {
    const ch = charOf.get(outlineHash([p.g], false))
    if (!ch) return
    const [x0, x1] = sample.cells[i]
    inText.set(ch, [...(inText.get(ch) ?? []), boxMean(sample.read, sample.grid, x0, x1, 0, bandTop(groupOf(ch)!))])
  })

  const groups = (['lower', 'upper', 'figure'] as const).map((grp) => {
    const rs = rows.filter((r) => r.group === grp)
    const bz = robustZ(rs.map((r) => r.band)), pz = robustZ(rs.map((r) => r.peak))
    const m = mean(rs.map((r) => r.band))
    rs.forEach((r, i) => Object.assign(r, { dev: r.band / m - 1, z: bz[i], peakZ: pz[i] }))
    return { group: grp, n: rs.length, mean: round(m), sd: round(Math.sqrt(variance(rs.map((r) => r.band)))), variance: round(variance(rs.map((r) => r.band)), 6), cv: round(m ? Math.sqrt(variance(rs.map((r) => r.band))) / m : 0) }
  }).filter((g) => g.n)

  // marks: an accented letter's ink above the body (or below the baseline) against its siblings of the same case
  const letterKey = (ch: string) => ch.normalize('NFD').replace(/\p{M}/gu, '')
  const marks = rows.flatMap((r) => {
    const base = letterKey(r.char)
    if (base === r.char) return []
    const b = rows.find((x) => x.char === base)
    const zone: 'above' | 'below' = r.aboveInk - (b?.aboveInk ?? 0) >= r.belowInk - (b?.belowInk ?? 0) ? 'above' : 'below'
    return [{ char: r.char, base, group: r.group, zone, peak: r[zone], ink: r[`${zone}Ink`] - (b?.[`${zone}Ink`] ?? 0) }]
  })
  const markRows = (['lower', 'upper'] as const).flatMap((grp) => {
    const ms = marks.filter((m) => m.group === grp)
    const pz = robustZ(ms.map((m) => m.peak)), iz = robustZ(ms.map((m) => m.ink))
    return ms.map((m, i) => ({ char: m.char, base: m.base, zone: m.zone, peak: round(m.peak), ink: round(m.ink), peakZ: round(pz[i], 2), inkZ: round(iz[i], 2) }))
  })

  const counterSizes = opts.counterSizes ?? [9, 12]
  const counterRows = chars.flatMap((ch) => {
    const g = font.byChar.get(ch)!
    const per = counterSizes.map((s) => ({ size: s, cs: counters(g, s) }))
    if (!per[0].cs.length) return []
    return [{ char: ch, counters: per[0].cs.length, lightest: Object.fromEntries(per.map((p) => [p.size, p.cs[0]?.lightest ?? null])) as Record<number, number | null> }]
  })

  const glyphs = rows.map((r) => {
    const t = inText.get(r.char)
    const x = r as typeof r & { dev: number; z: number; peakZ: number }
    return { char: r.char, group: r.group, band: round(r.band), body: round(r.body), text: t ? round(mean(t)) : null, dev: round(x.dev), z: round(x.z, 2), peak: round(r.peak), peakZ: round(x.peakZ, 2), windows: r.windows }
  })
  return {
    ppem,
    groups,
    glyphs,
    outliers: glyphs.filter((g) => Math.abs(g.z) >= OUTLIER_Z || Math.abs(g.peakZ) >= OUTLIER_Z).sort((a, b) => Math.max(Math.abs(b.z), Math.abs(b.peakZ)) - Math.max(Math.abs(a.z), Math.abs(a.peakZ))),
    marks: markRows.sort((a, b) => b.peakZ - a.peakZ),
    markOutliers: markRows.filter((m) => m.peakZ >= OUTLIER_Z || m.inkZ >= OUTLIER_Z).map((m) => m.char),
    counters: counterRows.sort((a, b) => (a.lightest[counterSizes[1] ?? counterSizes[0]] ?? 1) - (b.lightest[counterSizes[1] ?? counterSizes[0]] ?? 1)),
    /** letters whose counters read as ink at each size (accented variants folded into their base letter) */
    closed: Object.fromEntries(counterSizes.map((s) => [s, [...new Set(counterRows.filter((c) => (c.lightest[s] ?? 1) < CLOSED).map((c) => letterKey(c.char)))]])) as Record<number, string[]>,
    textMedian: round(median([...inText.values()].map(mean))),
  }
}
