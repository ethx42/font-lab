/** composition + source → scene: plan letters, lay them out, connect neighbours, build, ornament, fit to the canvas. */
import type { Blob, Ribbon } from './brush'
import { type ConnLetter, connect } from './connector'
import { cppn, genomeFrom } from './cppn'
import { clearCounters } from './field'
import { type Box, type Mat, type Outline, type Pt, P, apply, applyDir, boxValid, clamp, emptyBox, flattenOutline, growBox, mapOutline, matScale } from './geom'
import { type Item, layout } from './layout'
import { type LiquidSource, composeLiquid } from './liquid/compose'
import { liquidStyle } from './liquid/style'
import { hangingDrop, placeSigils } from './organic/ornaments'
import { XH } from './organic/skeletons'
import { stream } from './rng'
import type { Composition } from './schema'
import type { Gene, LetterSource, PlacedLetter, Scene } from './types'

/** Complexity budget (points over all ribbons and blobs): bounds memory and the cost of every renderer. */
export const MAX_POINTS = 900_000
export class BudgetError extends Error {}

const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now())

const mapRibbon = (m: Mat, r: Ribbon): Ribbon => {
  const s = matScale(m)
  return { ...r, pts: r.pts.map((p) => apply(m, p)), hw: r.hw.map((w) => w * s) }
}
const mapBlob = (m: Mat, b: Blob): Blob => ({ ...b, poly: b.poly.map((p) => apply(m, p)) })

/** The characters a piece asks for, as its case setting leaves them: letter indices count over these. */
export const shownChars = (c: Pick<Composition, 'text' | 'layout'>) => [...(c.layout.case === 'upper' ? c.text.toUpperCase() : c.layout.case === 'lower' ? c.text.toLowerCase() : c.text)]

export const compose = (comp: Composition, source: LetterSource, opts: { fast?: boolean } = {}): Scene => {
  if (source.kind === 'liquid') return { ...composeLiquid(comp, liquidStyle(comp.liquid), { caption: (source as LiquidSource).caption, fast: opts.fast }), seed: comp.seed }
  const t0 = now()
  const chars = shownChars(comp)
  // CPPN fields over a nominal word frame (letters on a 560 u pitch, centred, so |x| is the word's axis; ~700 u per
  // unit). The density field loses its mean over the word: the genome moves growth around, `grow` keeps the amount
  const net = comp.style.cppn > 0 ? cppn(comp.style.genome ?? genomeFrom(comp.seed)) : undefined
  const half = (chars.length * 560) / 1400
  const meanDensity = net ? Array.from({ length: 81 }, (_, i) => net(-half + ((i % 9) / 8) * 2 * half, -0.5 + Math.floor(i / 9) / 8)[0]).reduce((s, v) => s + v / 81, 0) : 0
  const geneAt = (index: number): Gene | undefined =>
    net && ((p) => net(((index - (chars.length - 1) / 2) * 560 + p.x - 280) / 700, (p.y + XH / 2) / 700).map((v, i) => (i ? v : clamp(v - meanDensity, -1, 1)) * comp.style.cppn))
  const items: Item[] = chars.map((char, index) => {
    if (/\s/u.test(char)) return { kind: 'space', index, advance: source.spaceAdvance }
    const ov = comp.letters[index] ?? null
    const style = ov?.grow === undefined && ov?.web === undefined ? comp.style : { ...comp.style, grow: ov.grow ?? comp.style.grow, web: ov.web ?? comp.style.web }
    const plan = source.plan({ index, char, seed: comp.seed, style, override: ov, gene: geneAt(index) })
    return plan ? { kind: 'letter', index, char, plan } : { kind: 'space', index, advance: source.spaceAdvance * 0.6 }
  })
  const { placements } = layout(comp, items)

  const conn: ConnLetter[] = placements.map((pl) => ({
    index: pl.index,
    word: pl.word,
    ends: pl.plan.ends.map((e) => ({ id: e.id, p: apply(pl.m, e.p), d: applyDir(pl.m, e.d), hw: e.hw * pl.scale })),
    body: pl.plan.body.map((p) => apply(pl.m, p)),
    hw: pl.plan.hw * pl.scale,
    center: pl.center,
    key: comp.letters[pl.index]?.seed ?? 0,
  }))
  const size = XH * (placements[0]?.scale ?? 1)
  const links = connect(conn, comp.style, comp.seed, size)

  const ribbons: Ribbon[] = [...links.ribbons]
  const blobs: Blob[] = [...links.blobs]
  const fills: { outlines: Outline[]; letter: number }[] = []
  for (const pl of placements) {
    const g = pl.plan.build(links.consumed.get(pl.index) ?? new Set())
    ribbons.push(...g.ribbons.map((r) => mapRibbon(pl.m, r)))
    blobs.push(...g.blobs.map((b) => mapBlob(pl.m, b)))
    for (const f of g.fills) fills.push({ outlines: f.map((o) => mapOutline(pl.m, o)), letter: pl.index })
  }

  // composition ornaments (organic only): sigils in the negative space, the drop under the last letter
  // the mirror is for grown organisms; font letters have nothing to twin but connectors
  const mirror = comp.layout.mirror && source.kind === 'organic' && placements.length > 0
  const axis = mirror ? (placements[0].center.x + placements[placements.length - 1].center.x) / 2 : 0
  // counter field across letters (each letter already cleared its own counters while growing), before the mirror
  if (comp.style.field > 0 && source.kind === 'organic')
    clearCounters(ribbons, blobs, placements.map((pl) => ({ index: pl.index, m: pl.m, zones: pl.plan.zones ?? [] })), comp.style.field, Math.max(0.05, comp.style.reach), size * 0.03, mirror ? axis : null, size / XH)
  if (mirror) {
    // everything but the letters' own bones and dots (and the sigils, placed symmetric below) gets its mirror twin;
    // twins run backwards so their outlines keep the winding and the nonzero union stays solid
    const mx = (p: Pt): Pt => P(2 * axis - p.x, p.y)
    // a grown web is fastened on its own counter's strokes: its twin would hang in the air of another letter's counter
    const twins = ribbons.filter((r) => r.kind !== 'bone' && !r.silk).map((r) => ({ ...r, pts: r.pts.map(mx).reverse(), hw: r.hw.slice().reverse() }))
    const blobTwins = blobs.filter((b) => b.kind !== 'dot' && !b.web).map((b) => ({ ...b, poly: b.poly.map(mx).reverse() }))
    ribbons.push(...twins)
    blobs.push(...blobTwins)
  }
  if (source.kind === 'organic' && placements.length) {
    const box = emptyBox()
    for (const r of ribbons) if (r.level === 0) for (const p of r.pts) growBox(box, p)
    if (mirror && boxValid(box)) {
      const half = Math.max(axis - box.x0, box.x1 - axis)
      box.x0 = axis - half
      box.x1 = axis + half
    }
    const r = stream(comp.seed, 'ornaments')
    if (boxValid(box) && comp.style.sigils > 0) {
      const s = placeSigils(box, comp.style.sigils, size * 0.34, mirror ? 1 : comp.style.symmetry, r.fork('sigils'))
      ribbons.push(...s.ribbons)
      blobs.push(...s.blobs)
    }
    const bulbDrive = comp.style.drip * comp.style.grow
    const last = conn[conn.length - 1]
    if (bulbDrive > 0.18 && last) {
      const low = last.body.reduce((m, p) => (p.y > m.y ? p : m), last.body[0])
      const bulb = hangingDrop(low, size * (0.75 + bulbDrive * 0.6), r.fork('bulb'), comp.style.noise)
      ribbons.push(...bulb.ribbons)
      blobs.push(...bulb.blobs)
      if (mirror) {
        ribbons.push(...bulb.ribbons.map((b) => ({ ...b, pts: b.pts.map((p) => P(2 * axis - p.x, p.y)).reverse(), hw: b.hw.slice().reverse() })))
        blobs.push(...bulb.blobs.map((b) => ({ ...b, poly: b.poly.map((p) => P(2 * axis - p.x, p.y)).reverse() })))
      }
    }
  }

  // with the CPPN on, every stroke carries its own hatch phase (letters get theirs from the field): later strokes keep
  // their striae when a branch is born or dropped upstream
  if (net) {
    let k = 0
    for (const r of ribbons) r.phase ??= (++k * 0.618034) % 1
  }

  const points = ribbons.reduce((s, r) => s + r.pts.length, 0) + blobs.reduce((s, b) => s + b.poly.length, 0)
  if (points > MAX_POINTS) throw new BudgetError(`composition too complex (${points} points, max ${MAX_POINTS}): lower grow or web, or shorten the text`)

  // fit everything into the canvas
  const bb = emptyBox()
  for (const r of ribbons) r.pts.forEach((p, i) => growBox(bb, p, r.hw[i]))
  for (const b of blobs) for (const p of b.poly) growBox(bb, p)
  for (const f of fills) for (const o of f.outlines) for (const p of flattenOutline(o, 6)) growBox(bb, p)
  const { width: W, height: H, padding } = comp.canvas
  const pad = Math.min(W, H) * padding
  const box: Box = boxValid(bb) ? bb : { x0: 0, y0: -XH, x1: XH, y1: 0 }
  const k = Math.min((W - 2 * pad) / Math.max(1, box.x1 - box.x0), (H - 2 * pad) / Math.max(1, box.y1 - box.y0))
  const fit: Mat = [k, 0, 0, k, W / 2 - ((box.x0 + box.x1) / 2) * k, H / 2 - ((box.y0 + box.y1) / 2) * k]

  const letters: PlacedLetter[] = placements.map((pl) => {
    const a = pl.plan
    const quad = [P(0, -a.ascent), P(a.advance, -a.ascent), P(a.advance, a.descent), P(0, a.descent)].map((p) => apply(fit, apply(pl.m, p)))
    const lb = emptyBox()
    quad.forEach((p) => growBox(lb, p))
    const c: Pt = apply(fit, pl.center)
    return { index: pl.index, char: pl.char, quad, center: c, box: lb }
  })

  return {
    width: W,
    height: H,
    unit: k,
    ribbons: ribbons.map((r) => mapRibbon(fit, r)),
    blobs: blobs.map((b) => mapBlob(fit, b)),
    fills: fills.map((f) => ({ ...f, outlines: f.outlines.map((o) => mapOutline(fit, o)) })),
    letters,
    seed: comp.seed,
    stats: { ribbons: ribbons.length, points, blobs: blobs.length, letters: placements.length, ms: Math.round(now() - t0) },
  }
}
