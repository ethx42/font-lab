/**
 * Cheap measures of a liquid word, read off its strokes in a few milliseconds without composing it: what the Criadero needs
 * to spread a litter and to keep it legible. The word is stamped on a coarse grid; every letter is also compared with the
 * species' own clean letters, and with its neighbours' ink.
 */
import { type Pt, clamp } from '../geom'
import type { Spine } from './field'
import { type LiquidLetter, layoutWord, skeletonsOf } from './letter'
import { type LiquidStyle, LIQUID_START } from './style'

export type Gauge = {
  /** ink over the word's box */
  mass: number
  /** how much letters differ inside the word, 1 = as much as the reference (propuestas/analisis-liquido.md §10) */
  variation: number
  /** the word's box, width over height */
  aspect: number
  /** mean lean (tangent) and mean swell (units) of its letters */
  lean: number
  thick: number
  /** the word at tile size: THUMB.w × THUMB.h coverage cells, scaled to its width as a tile shows it */
  thumb: Float32Array
  /** 0..1: how well each letter still reads as itself among its neighbours' ink */
  clarity: number
}

const CELL = 40
export const THUMB = { w: 72, h: 26 } as const
/** Spread of each measure across the reference's letters (logs, tangent of the lean, body heights). */
const REF = { height: 0.09, width: 0.25, lean: 0.18, mass: 0.31, thick: 0.2, drop: 0.06 }

type Map2 = { x0: number; y0: number; w: number; h: number; d: Float32Array }
const inked = (l: LiquidLetter) => l.spines.filter((s) => !s.cut)
const boxOf = (spines: Spine[]) => {
  const b = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity }
  for (const s of spines) s.pts.forEach((p, i) => ((b.x0 = Math.min(b.x0, p.x - s.r[i])), (b.x1 = Math.max(b.x1, p.x + s.r[i])), (b.y0 = Math.min(b.y0, p.y - s.r[i])), (b.y1 = Math.max(b.y1, p.y + s.r[i]))))
  return b
}
/** Coverage (0..1) of the strokes on a grid of CELL units; a hairline counts for its real width. */
const stamp = (spines: Spine[]): Map2 => {
  const b = boxOf(spines), x0 = b.x0 - CELL, y0 = b.y0 - CELL, w = Math.ceil((b.x1 - x0) / CELL) + 2, h = Math.ceil((b.y1 - y0) / CELL) + 2, d = new Float32Array(w * h)
  for (const s of spines) {
    let last: Pt | null = null
    s.pts.forEach((p, k) => {
      const r = s.r[k]
      if (last && k < s.pts.length - 1 && Math.hypot(p.x - last.x, p.y - last.y) < Math.max(CELL, r) * 0.5) return
      last = p
      const u = (p.x - x0) / CELL, v = (p.y - y0) / CELL, q = r / CELL, thin = Math.min(1, 2 * q)
      for (let j = Math.max(0, Math.floor(v - q - 0.5)); j <= Math.min(h - 1, Math.ceil(v + q + 0.5)); j++)
        for (let i = Math.max(0, Math.floor(u - q - 0.5)); i <= Math.min(w - 1, Math.ceil(u + q + 0.5)); i++) {
          const c = clamp(Math.max(q, 0.5) - Math.hypot(i - u, j - v) + 0.5, 0, 1) * thin
          if (c > d[j * w + i]) d[j * w + i] = c
        }
    })
  }
  return { x0, y0, w, h, d }
}
const sample = (m: Map2, x: number, y: number) => {
  const u = (x - m.x0) / CELL, v = (y - m.y0) / CELL, i = Math.floor(u), j = Math.floor(v)
  if (i < 0 || j < 0 || i >= m.w - 1 || j >= m.h - 1) return 0
  const a = u - i, b = v - j, k = j * m.w + i
  return (m.d[k] * (1 - a) + m.d[k + 1] * a) * (1 - b) + (m.d[k + m.w] * (1 - a) + m.d[k + m.w + 1] * a) * b
}

/* ---- reading: each letter's window against the species' clean letters ------------------------- */

const N = 18
/** A letter's window: its body across, ascender to descender down; blurred, centred, unit length. Same baseline frame for all. */
const windowOf = (m: Map2, x0: number, x1: number, shear: number): Float32Array => {
  const g = new Float32Array(N * N), w = Math.max(x1 - x0, 350)
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const y = -1750 + ((j + 0.5) / N) * 2500; g[j * N + i] = sample(m, x0 + ((i + 0.5) / N) * w - shear * y, y) }
  const f = new Float32Array(N * N)
  let mean = 0, len = 0
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    let s = 0, t = 0
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (i + a >= 0 && i + a < N && j + b >= 0 && j + b < N) { const k = (a ? 1 : 2) * (b ? 1 : 2); s += k * g[(j + b) * N + i + a]; t += k }
    f[j * N + i] = Math.min(1, (1.6 * s) / t)
    mean += f[j * N + i] / (N * N)
  }
  for (let k = 0; k < f.length; k++) (f[k] -= mean), (len += f[k] ** 2)
  for (let k = 0; k < f.length; k++) f[k] /= Math.sqrt(len) || 1
  return f
}
/** Across-extent of a letter's body once unsheared (the fat of its ink: hairs do not widen it). */
const span = (l: LiquidLetter, shear: number): [number, number] => {
  const xs: [number, number][] = inked(l).flatMap((s) => s.pts.flatMap((p, i): [number, number][] => (s.r[i] > 12 ? [[p.x + shear * p.y, s.r[i]]] : [])))
  xs.sort((a, b) => a[0] - b[0])
  const all = xs.reduce((s, x) => s + x[1], 0)
  let c = 0, a = xs[0]?.[0] ?? 0, z = a
  for (const [x, r] of xs) { c += r; if (c < 0.02 * all) a = x; if (c < 0.98 * all) z = x }
  return [a - 30, z + 30]
}
const SHEARS = [0, 0.18, 0.36]
type Clean = { char: string; f: Float32Array }
const alphabets = new Map<number, Clean[]>()
/** Every variant of every letter, alone and at rest. */
const alphabet = (edition: LiquidStyle['edition']): Clean[] => {
  const key = edition ?? 1
  if (!alphabets.has(key)) {
    const st: LiquidStyle = { ...LIQUID_START, edition, rhythm: 0, lean: 0, entries: 0, tips: 0.3 }
    alphabets.set(key, Object.entries(skeletonsOf(st)).flatMap(([char, skels]) => skels.map((_, variant) => {
      const [l] = layoutWord([{ char, index: 0 }], 1, st, [{ variant }]).letters, [a, z] = span(l, 0)
      return { char, f: windowOf(stamp(inked(l)), a, z, 0) }
    })))
  }
  return alphabets.get(key)!
}

/** How much of each letter lies under its neighbours' ink (0 = clear; joins and bridges account for a few per cent). */
const crowding = (letters: LiquidLetter[]) => {
  const maps = letters.map((l) => stamp(inked(l)))
  const overlaps = (m: Map2, n: Map2) => m.x0 < n.x0 + n.w * CELL && n.x0 < m.x0 + m.w * CELL && m.y0 < n.y0 + n.h * CELL && n.y0 < m.y0 + m.h * CELL
  return maps.map((m, k) => {
    let own = 0, hidden = 0
    for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) own += m.d[j * m.w + i]
    for (const n of maps) {
      if (n === m || !overlaps(m, n)) continue
      for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) {
        const d = m.d[j * m.w + i]
        if (d) hidden += Math.min(d, sample(n, m.x0 + i * CELL, m.y0 + j * CELL))
      }
    }
    return { index: letters[k].index, hidden: hidden / (own || 1) }
  })
}

const sd = (v: number[]) => { const m = v.reduce((a, b) => a + b, 0) / v.length; return Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length) }

export type LetterRead = { char: string; rank: number; margin: number }
export const readWord = (letters: LiquidLetter[], word: Map2, edition: LiquidStyle['edition']): LetterRead[] =>
  letters.map((l) => {
    const fs = SHEARS.map((s) => windowOf(word, ...span(l, s), s)), best = new Map<string, number>()
    for (const t of alphabet(edition)) for (const f of fs) { let s = 0; for (let k = 0; k < f.length; k++) s += f[k] * t.f[k]; if (s > (best.get(t.char) ?? -1)) best.set(t.char, s) }
    const own = best.get(l.char) ?? 0, rest = [...best].filter(([c]) => c !== l.char).map(([, v]) => v)
    return { char: l.char, rank: rest.filter((v) => v > own).length, margin: own - Math.max(...rest) }
  })

export const gauge = (letters: LiquidLetter[], st: LiquidStyle): Gauge & { reads: LetterRead[]; crowd: ReturnType<typeof crowding> } => {
  const all = letters.flatMap(inked), word = stamp(all)
  let ink = 0, x0 = word.w, x1 = 0, y0 = word.h, y1 = 0
  for (let j = 0; j < word.h; j++) for (let i = 0; i < word.w; i++) { const v = word.d[j * word.w + i]; ink += v; if (v > 0.4) (x0 = Math.min(x0, i)), (x1 = Math.max(x1, i)), (y0 = Math.min(y0, j)), (y1 = Math.max(y1, j)) }
  const w = Math.max(1, x1 - x0 + 1), h = Math.max(1, y1 - y0 + 1)
  // the thumbnail: word scaled to its width, centred on its own middle
  const thumb = new Float32Array(THUMB.w * THUMB.h), k = w / THUMB.w, mid = (y0 + y1 + 1) / 2
  for (let j = 0; j < word.h; j++) for (let i = 0; i < word.w; i++) {
    const a = Math.floor((i - x0) / k), b = Math.floor((j + 0.5 - mid) / k + THUMB.h / 2)
    if (a >= 0 && a < THUMB.w && b >= 0 && b < THUMB.h) thumb[b * THUMB.w + a] += word.d[j * word.w + i] / (k * k)
  }
  const rows = letters.map((l) => {
    let m = 0, tx = 0, tw = 0, thick = 0
    const ys: [number, number][] = []
    for (const s of inked(l)) for (let i = 1; i < s.pts.length; i++) {
      const p = s.pts[i], q = s.pts[i - 1], dx = p.x - q.x, dy = p.y - q.y, ds = Math.hypot(dx, dy), a = 2 * s.r[i] * ds
      m += a; thick = Math.max(thick, 2 * s.r[i]); ys.push([p.y, a])
      if (Math.abs(dy) > 0.7 * Math.abs(dx)) (tx += (-dx / dy) * ds * s.r[i]), (tw += ds * s.r[i])
    }
    ys.sort((a, b) => a[0] - b[0])
    let c = 0, t = 0, z = 0
    for (const [y, a] of ys) { c += a; if (c < 0.03 * m) t = y; if (c < 0.97 * m) z = y }
    const [a, b] = span(l, 0)
    return { m, thick, lean: tw ? tx / tw : 0, t, z, a, b }
  })
  const cut = rows.slice(1).map((r, i) => (rows[i].b + r.a) / 2), edge = [rows[0]?.a ?? 0, ...cut, rows.at(-1)?.b ?? 0]
  const body = rows.reduce((s, r) => s + (r.z - r.t) / rows.length, 0) || 1, middle = rows.reduce((s, r) => s + (r.t + r.z) / 2 / rows.length, 0)
  const spreads = {
    height: sd(rows.map((r) => Math.log(Math.max(1, r.z - r.t)))), width: sd(rows.map((_, i) => Math.log(Math.max(60, edge[i + 1] - edge[i])))), lean: sd(rows.map((r) => r.lean)),
    mass: sd(rows.map((r) => Math.log(Math.max(1, r.m)))), thick: sd(rows.map((r) => Math.log(Math.max(1, r.thick)))), drop: sd(rows.map((r) => ((r.t + r.z) / 2 - middle) / body)),
  }
  const keys = Object.keys(REF) as (keyof typeof REF)[]
  const variation = Math.exp(keys.reduce((s, c) => s + Math.log(clamp(spreads[c] / REF[c], 0.05, 1.25)), 0) / keys.length)
  const reads = readWord(letters, word, st.edition)
  const mean = (of: (r: (typeof rows)[number]) => number) => rows.reduce((s, r) => s + of(r), 0) / Math.max(1, rows.length)
  return { mass: ink / (w * h), variation, aspect: w / h, lean: mean((r) => r.lean), thick: mean((r) => r.thick), thumb, clarity: reads.reduce((s, r) => s + clamp(0.5 + 2.5 * r.margin, 0, 1), 0) / Math.max(1, reads.length), reads, crowd: crowding(letters) }
}
