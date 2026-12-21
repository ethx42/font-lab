import type { Glyph } from '../build'
import { type BuiltMaster, buildForChecks } from '../checks'
import { withPnum } from '../glyphs'
import type { Side as SideKind } from '../glyphs/types'
import { type GlyphEdit, type Project, defaultMaster, glyphDefs, masterParams } from '../project'
import { resolve } from '../params'
import { type ControlSides, SPACING_CALIBRATION, type SpacingCalibration, calibratedTarget } from './calibration'
import { type Band, OUTLIER_Z, type PerceptFont, UNRELIABLE_NOISE, type ViewingId, type WhiteMeter, fontForMaster, gridFor, measureBody, rasterize, robustZ, whiteMeter } from '../perception'

/**
 * Phase 2, white equilibrium spacing. Each side of each letter is a spring pulling its sidebearing toward the
 * perceived white of its band's control pairs (nn oo / HH OO / 00), measured on every master: one delta serves all
 * masters, so the joint optimum weighs each master by its own control spread. Sides of one kerning class are tied
 * by weak springs (Gauss–Seidel relaxation), so a class moves together. The controls are the designer's yardstick
 * and never move; tabular figures keep their cell, so their two sides share one degree of freedom: the ink's offset in
 * the cell (lsb +o, rsb −o, which the build honours exactly); their proportional alternates (pnum) are measured instead with
 * `figures: 'proportional'`, as text set with the feature on, and space like any letter. With a calibration (calibration.ts, sans by default)
 * each side kind aims at the white it gets in professionally spaced fonts instead, and a side must be unusual both
 * against that and to the eye. Only perceptual outliers (|z| ≥ 3.5, the
 * report's rule) that move more than the control spread are proposed, grouped by side kind. Masters whose controls
 * are blind or noisier than UNRELIABLE_NOISE don't vote. The band cannot see hooks and hoods, so a move may never
 * bring a pair with a basic letter of its case closer than MIN_GAP × the control white over the full height once
 * autoKern has reacted (or closer at all when it already was), on any master: such a move is cut back or blocked.
 */
export type SpacingOpts = {
  ppem?: number
  viewing?: ViewingId
  masters?: string[]
  /** propose every side past the dead band, not only outliers */
  all?: boolean
  /** targets learned from professional spacing; default: the library's (SPACING_CALIBRATION), null = pure white equalisation */
  calibration?: SpacingCalibration | null
  /** figures to measure: the default ones (tabular, centred in their cell) or their pnum alternates, as text set with the feature on */
  figures?: 'tabular' | 'proportional'
}

type SideName = 'left' | 'right'
export type SideSolution = {
  glyph: string
  char: string
  side: SideName
  band: Band
  kind: SideKind | 'overhang'
  /** before the move: white and deviation (raw: sidebearings alone; kerned: with autoKern), ideal delta on this master */
  /** z: robust z of dev among all sides; zBand: the same against the band's control white (= z without a calibration) */
  perMaster: { master: string; white: number; target: number; dev: number; devKerned: number; z: number; zBand: number; ideal: number }[]
  /** joint optimum (units), before gating */
  solved: number
  /** proposed delta (0 = left alone) */
  delta: number
  status: 'proposed' | 'within-deadband' | 'not-outlier' | 'blocked'
  /** the pair whose full-height clearance cut the move back (or blocked it) */
  limitPair: string | null
  /** after rebuilding with every proposal (autoKern recomputed): deviations and residual (units) per voting master */
  after: { master: string; dev: number; devKerned: number; residual: number }[]
  /** pairs still closer than allowed in that build (only when the cut-back did not settle) */
  clashes: string[]
  /** a glyph centred in a fixed cell (tabular figure): its sides move together, delta right = −delta left */
  centred: boolean
}
export type SpacingGroup = { id: string; title: string; glyphs: string[]; edits: Record<string, GlyphEdit>; rationale: string; sides: SideSolution[] }
export type SpacingCandidate = { name: string; kl?: string; kr?: string; left: SideKind; right: SideKind; centred?: boolean }

const ANCHORS = new Set(['n', 'o', 'H', 'O', '0'])
/**
 * Smallest centring move proposed for a tabular figure, × the 00 white: the 95th percentile of the offsets the solver
 * finds in professional tabular figures (Source Sans 3, IBM Plex Sans, Noto Sans at 400 and 700: 54 figures, median 0.027,
 * max 0.167). Designers do not centre figures by white alone; past this the figure is off-centre by any standard.
 */
export const CENTRING_TOL = 0.09
/** Closest full-height approach a move may leave, × the band's control white. Source Sans 3: 0.5 % of its lowercase pairs come closer (r's arm 0.13; gj 0.18). */
export const MIN_GAP = 0.15
/** Coupling of the sides of one kerning class, relative to each side's own spring. */
const CLASS_SPRING = 0.25
const bandOfCategory = (cat: string): Band | null => (cat === 'lower' ? 'x' : cat === 'upper' ? 'cap' : cat === 'figure' ? 'fig' : null)
const r1 = (v: number) => Math.round(v * 10) / 10
const r3 = (v: number) => Math.round(v * 1000) / 1000

type Ctx = { id: string; font: PerceptFont; meter: WhiteMeter; target: Record<Band, number>; spread: Record<Band, number>; noise: number | null; cal: SpacingCalibration | null; follow: Record<'x' | 'cap', ControlSides> | null }

const CONTROL_OF = { x: { stem: 'n', round: 'o' }, cap: { stem: 'H', round: 'O' } } as const

const ctxOf = (id: string, font: PerceptFont, opts: SpacingOpts & { body?: boolean }): Ctx => {
  const meter = whiteMeter(font, { ppem: opts.ppem, viewing: opts.viewing, body: opts.body })
  const pw = (q: string, kerned: boolean) => meter.pairWhite(q[0], q[1], kerned)
  const devs = (pairs: string[], ref: number, kerned: boolean) => pairs.map((q) => pw(q, kerned)).filter((v): v is number => v !== null).map((v) => Math.abs(v - ref))
  const target = { x: meter.refs.x.raw, cap: meter.refs.cap.raw, fig: meter.refs.fig.raw }
  const spread = { x: Math.max(0, ...devs(['nn', 'oo'], target.x, false)), cap: Math.max(0, ...devs(['HH', 'OO'], target.cap, false)), fig: 0 }
  // one figure control: figures share the capitals' tolerance
  spread.fig = spread.cap
  const noise = meter.blind ? null : Math.max(0, ...devs(['nn', 'oo'], meter.refs.x.kerned, true).map((d) => d / meter.refs.x.kerned), ...devs(['HH', 'OO'], meter.refs.cap.kerned, true).map((d) => d / meter.refs.cap.kerned))
  const cal = opts.calibration ?? null
  const own = (band: 'x' | 'cap', kind: 'stem' | 'round'): Record<SideName, number | null> => {
    const g = meter.glyph(CONTROL_OF[band][kind])
    return { left: g ? meter.side(g, 'left', band, false) : null, right: g ? meter.side(g, 'right', band, false) : null }
  }
  const follow = cal ? { x: { stem: own('x', 'stem'), round: own('x', 'round') }, cap: { stem: own('cap', 'stem'), round: own('cap', 'round') } } : null
  return { id, font, meter, target, spread, noise, cal, follow }
}
/** The white a side should make: its band's control white, or with a calibration the white of its kind in professional spacing. */
const targetOf = (c: Ctx, s: { band: Band; kind: SideKind | 'overhang'; side: SideName }) =>
  calibratedTarget(c.cal, s, c.target[s.band], s.band === 'fig' ? null : (c.follow?.[s.band] ?? null))
/** The same target with kerning (the band's kerned control white, scaled alike). */
const kernedTargetOf = (c: Ctx, s: { band: Band; kind: SideKind | 'overhang'; side: SideName }) => {
  const t = targetOf(c, s)
  return t === c.target[s.band] ? c.meter.refs[s.band].kerned : (t * c.meter.refs[s.band].kerned) / c.target[s.band]
}
const votes = (c: Ctx) => c.noise !== null && c.noise < UNRELIABLE_NOISE

/** Band-ink extent of a glyph vs its full ink: a side whose ink outside the band sticks out (j's hook, f's hood) is an overhang. */
const overhangs = (g: Glyph, band: [number, number]) => {
  const scale = 0.1, grid = gridFor(g.xMin, g.xMax, g.yMin, g.yMax, scale, 1)
  const img = rasterize(g.contours, grid)
  let lo = Infinity, hi = -Infinity
  for (let r = 0; r < grid.h; r++) {
    const y = grid.y1 - (r + 0.5) / scale
    if (y <= band[0] || y >= band[1]) continue
    for (let c = 0; c < grid.w; c++) if (img[r * grid.w + c] >= 0.5) (lo = Math.min(lo, c)), (hi = Math.max(hi, c))
  }
  if (!Number.isFinite(lo)) return { left: false, right: false }
  const bandL = grid.x0 + lo / scale, bandR = grid.x0 + (hi + 1) / scale
  const tol = 0.25 * (band[1] - band[0]) * 0.1 + 10
  return { left: bandL - g.xMin > tol, right: g.xMax - bandR > tol }
}

/** Solve one side on one master: the delta whose white meets the target (secant on a monotone, near-linear function). */
const idealDelta = (meter: WhiteMeter, g: Glyph, side: SideName, band: Band, target: number) => {
  const w = (d: number) => meter.side(g, side, band, false, d)
  const w0 = w(0)
  if (w0 === null) return null
  let d0 = 0, f0 = w0 - target, d1 = -f0
  if (Math.abs(f0) < 0.5) return { white: w0, ideal: 0 }
  for (let i = 0; i < 4; i++) {
    const f1 = w(d1)! - target
    if (Math.abs(f1) < 0.25 || f1 === f0) break
    const d2 = d1 - (f1 * (d1 - d0)) / (f1 - f0)
    ;(d0 = d1), (f0 = f1), (d1 = Math.max(-400, Math.min(400, d2)))
  }
  return { white: w0, ideal: d1 }
}

/** Leftmost/rightmost ink per 10-unit row over the full height: what the band measure cannot see. */
const profileOf = (g: Glyph) => {
  const scale = 0.1, grid = gridFor(g.xMin, g.xMax, g.yMin, g.yMax, scale, 1)
  const img = rasterize(g.contours, grid)
  const rows = new Map<number, [number, number]>()
  for (let r = 0; r < grid.h; r++) {
    let lo = -1, hi = -1
    for (let c = 0; c < grid.w; c++) if (img[r * grid.w + c] >= 0.5) {
      if (lo < 0) lo = c
      hi = c
    }
    if (lo >= 0) rows.set(Math.round((grid.y1 - (r + 0.5) / scale) / 10), [grid.x0 + lo / scale, grid.x0 + (hi + 1) / scale])
  }
  return rows
}

/** Closest full-height approach of a pair, unkerned (units). */
const closest = (a: Glyph, A: Map<number, [number, number]>, B: Map<number, [number, number]>) => {
  let min = Infinity
  for (const [y, [, ar]] of A) {
    const bl = B.get(y)
    if (bl) min = Math.min(min, a.advance + bl[0] - ar)
  }
  return min
}

/** Measure → ideal → gate, on perception fonts alone (masters in order, `di` the default one). */
const balanceSides = (ctxs: Ctx[], di: number, cands: SpacingCandidate[], opts: SpacingOpts) => {
  const dctx = ctxs[di]
  const sides: SideSolution[] = []
  for (const cand of cands) {
    const g = dctx.font.byName.get(cand.name)
    const band = g && bandOfCategory(g.category)
    if (!g || !band || g.unicode === null || !g.contours.length || ANCHORS.has(String.fromCodePoint(g.unicode))) continue
    if (band === 'fig' && !(dctx.target.fig >= 1)) continue
    const over = overhangs(g, dctx.meter.bands[band])
    for (const side of ['left', 'right'] as const) {
      const kind = over[side] ? 'overhang' : cand[side]
      const perMaster = ctxs.map((c) => {
        const G = c.font.byName.get(g.name)
        const t = targetOf(c, { band, kind, side })
        const r = G ? idealDelta(c.meter, G, side, band, t) : null
        const k = G ? c.meter.side(G, side, band, true) : null
        return r && k !== null && { master: c.id, white: r.white, target: t, dev: r.white / t - 1, devKerned: k / kernedTargetOf(c, { band, kind, side }) - 1, z: 0, zBand: 0, ideal: r.ideal }
      })
      if (perMaster.some((m) => !m)) continue
      sides.push({ glyph: g.name, char: String.fromCodePoint(g.unicode), side, band, kind, perMaster: perMaster as SideSolution['perMaster'], solved: 0, delta: 0, status: 'not-outlier', limitPair: null, after: [], clashes: [], centred: !!cand.centred })
    }
    // a centred glyph needs both sides
    if (cand.centred && sides.at(-1)?.glyph === g.name && sides.at(-2)?.glyph !== g.name) sides.pop()
  }
  // per master, how unusual each side's white is among all sides (the perception report's rule, raw white); a cell's white is not a spacing choice
  const ranked = sides.filter((s) => !s.centred)
  ctxs.forEach((c, mi) => {
    const z = robustZ(ranked.map((s) => s.perMaster[mi].dev)), zb = robustZ(ranked.map((s) => s.perMaster[mi].white / c.target[s.band] - 1))
    ranked.forEach((s, i) => ((s.perMaster[mi].z = Math.round(z[i] * 100) / 100), (s.perMaster[mi].zBand = Math.round(zb[i] * 100) / 100)))
  })

  // springs: each master pulls toward its ideal with stiffness 1/σ² (σ = its control spread), classes tie their sides
  const sigma = (s: SideSolution, mi: number) => Math.max(2, ctxs[mi].spread[s.band])
  const stiff = sides.map((s) => s.perMaster.reduce((a, _, mi) => a + 1 / sigma(s, mi) ** 2, 0))
  const own = sides.map((s, i) => s.perMaster.reduce((a, m, mi) => a + m.ideal / sigma(s, mi) ** 2, 0) / stiff[i])
  const byName = new Map(cands.map((c) => [c.name, c]))
  const classOf = (s: SideSolution) => {
    const k = s.side === 'left' ? byName.get(s.glyph)?.kl : byName.get(s.glyph)?.kr
    return k && !s.centred ? `${s.side}:${k}` : null
  }
  const peers = sides.map((s) => {
    const k = classOf(s)
    return k ? sides.map((t, j) => (t !== s && classOf(t) === k ? j : -1)).filter((j) => j >= 0) : []
  })
  const x = [...own]
  for (let it = 0; it < 100; it++) {
    let change = 0
    sides.forEach((_, i) => {
      if (!peers[i].length) return
      const k = CLASS_SPRING / peers[i].length
      const next = (own[i] + k * peers[i].reduce((a, j) => a + x[j], 0)) / (1 + k * peers[i].length)
      change = Math.max(change, Math.abs(next - x[i]))
      x[i] = next
    })
    if (change < 0.1) break
  }
  // a centred glyph moves its ink, not its cell: the least-squares compromise of its two ideals (lsb +o, rsb −o)
  sides.forEach((s, i) => {
    if (!s.centred || s.side !== 'left') return
    const o = (x[i] - x[i + 1]) / 2
    ;(x[i] = o), (x[i + 1] = -o)
  })

  // gate: a perceptual outlier on some master (any centring past the dead band), moving more than the control spread of its band
  for (const [i, s] of sides.entries()) {
    s.solved = r1(x[i])
    // with a calibration a side must be unusual both to the eye (the report's rule) and against what professionals do
    const outlier = s.perMaster.some((m) => Math.abs(m.z) >= OUTLIER_Z) && s.perMaster.some((m) => Math.abs(m.zBand) >= OUTLIER_Z)
    s.status = s.centred && s.side === 'right' ? sides[i - 1].status : Math.abs(s.solved) < minMove(ctxs, s) ? 'within-deadband' : outlier || opts.all || s.centred ? 'proposed' : 'not-outlier'
    s.delta = s.status !== 'proposed' ? 0 : s.centred && s.side === 'right' ? -sides[i - 1].delta : Math.round(s.solved)
  }
  return sides
}
/** The opposite side of a centred glyph (its sides sit next to each other). */
const twinOf = (sides: SideSolution[], s: SideSolution) => sides[sides.indexOf(s) + (s.side === 'left' ? 1 : -1)]
const deadband = (ctxs: Ctx[], band: Band) => Math.max(2, ...ctxs.map((c) => c.spread[band]))
/** Below this a move is not worth proposing: the control spread, and for a figure centred in its cell also CENTRING_TOL. */
const minMove = (ctxs: Ctx[], s: SideSolution) => Math.max(deadband(ctxs, s.band), s.centred ? (CENTRING_TOL * ctxs.reduce((a, c) => a + c.target.fig, 0)) / ctxs.length : 0)
const mastersOut = (ctxs: Ctx[]) =>
  ctxs.map((c) => ({
    id: c.id,
    target: Object.fromEntries(Object.entries(c.target).map(([k, v]) => [k, r1(v)])),
    spread: Object.fromEntries(Object.entries(c.spread).map(([k, v]) => [k, r1(v)])),
    noise: c.noise === null ? null : r3(c.noise),
    votes: votes(c),
    body: c.meter.body,
    calibration: c.cal?.id ?? null,
  }))

/**
 * The same balance on bare fonts (e.g. a professionally spaced reference): nothing is built or moved, sides only.
 * `kinds`: side kinds by character (default none); tabular figures are centred in their cell.
 */
export const balanceFonts = (fonts: { id: string; font: PerceptFont }[], opts: SpacingOpts & { body?: boolean; kinds?: Record<string, { left: SideKind; right: SideKind }> } = {}) => {
  const all = fonts.map((f) => ctxOf(f.id, f.font, opts))
  const ctxs = all.filter(votes)
  if (!ctxs.length) return { masters: mastersOut(all), sides: [] as SideSolution[] }
  const kindOf = (g: Glyph) => (g.unicode === null ? undefined : opts.kinds?.[String.fromCodePoint(g.unicode)])
  const cands = ctxs[0].font.glyphs.map((g): SpacingCandidate => ({ name: g.name, left: kindOf(g)?.left ?? 'none', right: kindOf(g)?.right ?? 'none', centred: g.category === 'figure' && ctxs[0].meter.tabular }))
  return { masters: mastersOut(all), sides: balanceSides(ctxs, 0, cands, opts) }
}

export const solveSpacing = (p: Project, opts: SpacingOpts = {}) => {
  const masters = opts.masters?.length ? p.masters.filter((m) => opts.masters!.includes(m.id)) : p.masters
  if (!masters.length) throw new Error(`no master among ${opts.masters?.join(', ')}`)
  const body = measureBody(p)
  // calibrated targets only for the libraries opted in, unless the caller asks
  const calibration = opts.calibration === undefined ? (SPACING_CALIBRATION[p.library ?? 'sans'] ?? null) : opts.calibration
  const defs = glyphDefs(p.charset, p.library)
  const view = (b: BuiltMaster): BuiltMaster => (opts.figures === 'proportional' ? { ...b, glyphs: withPnum(b.glyphs, defs) } : b)
  const build = (edits: Record<string, GlyphEdit>) => buildForChecks({ ...p, masters, glyphEdits: { ...p.glyphEdits, ...edits } }).map((b) => ctxOf(b.master.id, fontForMaster(p, view(b)), { ...opts, calibration, body }))
  const all = build({})
  // masters whose controls show no reliable white don't vote (they still have to clear every pair)
  const voting = all.map((c, i) => (votes(c) ? i : -1)).filter((i) => i >= 0)
  const ctxs = voting.map((i) => all[i])
  const defByName = new Map(defs.map((d) => [d.name, d]))
  const dm = defaultMaster(p)
  const dctx = ctxs.find((c) => c.id === dm.id) ?? ctxs[0] ?? all[0]
  const rc = resolve(masterParams(masters.find((m) => m.id === dctx.id)!))
  const drawn = (name: string) => defByName.get(name)!.draw(rc)
  const charOf = (g: Glyph) => String.fromCodePoint(g.unicode!)
  const empty = { masters: mastersOut(all), tabular: dctx.meter.tabular, sides: [] as SideSolution[], centring: [] as { glyph: string; char: string; perMaster: { master: string; offset: number | null }[] }[], groups: [] as SpacingGroup[], blocked: [] as SideSolution[] }
  if (!ctxs.length) return empty

  // the letters and figures that own their spacing (composites follow their base, proportional figures don't); tabular figures move only their ink
  const own = dctx.font.glyphs.filter((g) => {
    const d = defByName.get(g.name)
    return d && (!d.base || d.feature === 'pnum') && g.unicode !== null && bandOfCategory(g.category) && g.contours.length > 0
  })
  const fixed = (g: Glyph) => {
    const d = drawn(g.name)
    return d.advance !== undefined && !!d.center
  }
  const centring = own
    .filter((g) => g.category === 'figure' && fixed(g))
    .map((g) => ({
      glyph: g.name,
      char: charOf(g),
      perMaster: ctxs.map((c) => {
        const G = c.font.byName.get(g.name)!
        const l = c.meter.side(G, 'left', 'fig', false), r = c.meter.side(G, 'right', 'fig', false)
        return { master: c.id, offset: l !== null && r !== null ? r1((r - l) / 2) : null }
      }),
    }))
  const cands = own.map((g): SpacingCandidate => {
    const d = defByName.get(g.name)!, dr = drawn(g.name)
    return { name: g.name, kl: d.kl, kr: d.kr, left: dr.left, right: dr.right, centred: fixed(g) }
  })
  const sides = balanceSides(ctxs, ctxs.indexOf(dctx), cands, opts)

  // edits: merged with the designer's own; composites follow their base (and keep the base's shape edits)
  const proposed = () => sides.filter((s) => s.status === 'proposed')
  const deltaOf = (name: string, side: SideName) => proposed().find((s) => s.glyph === name && s.side === side)?.delta ?? 0
  const editFor = (name: string, from: string): GlyphEdit => {
    const mine = p.glyphEdits[name], base = p.glyphEdits[defByName.get(name)?.base ?? '']
    const start: GlyphEdit = mine ?? (base ? { ...(base.paramDeltas && { paramDeltas: base.paramDeltas }), ...(base.nudges && { nudges: base.nudges }) } : {})
    const l = deltaOf(from, 'left'), r = deltaOf(from, 'right')
    return { ...start, ...(l && { lsb: (start.lsb ?? 0) + l }), ...(r && { rsb: (start.rsb ?? 0) + r }) }
  }
  const editsOf = (names: string[]) => {
    const out: Record<string, GlyphEdit> = {}
    for (const n of names) {
      out[n] = editFor(n, n)
      for (const d of defs) if (d.base === n && d.feature !== 'pnum') out[d.name] = editFor(d.name, n)
    }
    return out
  }

  // full-height clearance, kerned, on every master: each tightened side meets the basic letters of its case;
  // a pair may not end closer than MIN_GAP × the control white (or closer at all if it already was).
  // Move → rebuild (autoKern reacts) → cut back by the worst shortfall, until it settles.
  const basicOf = (cat: string) => (cat === 'lower' ? /^[a-z]$/ : cat === 'upper' ? /^[A-Z]$/ : /^[0-9]$/)
  const pairsOf = (s: SideSolution) => {
    const G = dctx.font.byName.get(s.glyph)!
    const partners = [...new Set([...dctx.font.byChar.entries()].filter(([ch]) => basicOf(G.category).test(ch)).map(([, g]) => g.name))]
    return partners.map((q) => (s.side === 'left' ? [q, s.glyph] : [s.glyph, q]) as [string, string])
  }
  const kernedGap = (c: Ctx, [a, b]: [string, string]) => {
    const A = c.font.byName.get(a), B = c.font.byName.get(b)
    if (!A?.contours.length || !B?.contours.length) return Infinity
    return closest(A, profileOf(A), profileOf(B)) + c.font.kern(a, b)
  }
  const tightening = proposed().filter((s) => s.delta < 0).map((s) => {
    const pairs = pairsOf(s)
    const need = all.map((c) => pairs.map((pr) => Math.min(c.target[s.band] >= 1 ? MIN_GAP * c.target[s.band] : Infinity, kernedGap(c, pr))))
    return { s, pairs, need }
  })
  const shortfalls = (after: Ctx[], t: (typeof tightening)[number]) =>
    after.flatMap((c, mi) => t.pairs.map((pr, k) => ({ pair: pr.map((n) => charOf(c.font.byName.get(n)!)).join(''), short: t.need[mi][k] - kernedGap(c, pr) }))).filter((x) => x.short > 0.5).sort((a, b) => b.short - a.short)
  let after = proposed().length ? build(editsOf([...new Set(proposed().map((s) => s.glyph))])) : all
  for (let it = 0; it < 8; it++) {
    let changed = false
    for (const t of tightening) {
      if (t.s.status !== 'proposed') continue
      const worst = shortfalls(after, t)[0]
      if (!worst) continue
      changed = true
      t.s.limitPair = worst.pair
      t.s.delta = Math.min(0, t.s.delta + Math.ceil(worst.short))
      if (Math.abs(t.s.delta) < minMove(ctxs, t.s)) (t.s.status = 'blocked'), (t.s.delta = 0)
    }
    // a glyph too loose on both sides keeps its ink centred in its cell: both sides keep the same share of their move
    for (const t of tightening) {
      const twin = tightening.find((u) => u.s.glyph === t.s.glyph && u.s !== t.s)
      if (!twin || t.s.status === 'blocked' || Math.sign(twin.s.solved) !== Math.sign(t.s.solved)) continue
      const share = Math.min(t.s.delta / t.s.solved, twin.s.delta / twin.s.solved)
      const next = Math.round(t.s.solved * share)
      if (next === t.s.delta) continue
      changed = true
      t.s.delta = next
      t.s.limitPair = `${twin.s.limitPair} (other side)`
      if (Math.abs(next) < minMove(ctxs, t.s)) (t.s.status = 'blocked'), (t.s.delta = 0)
    }
    // a centred glyph's loosened side gives back what its tightened side was cut back
    for (const t of tightening) {
      if (!t.s.centred) continue
      const o = twinOf(sides, t.s)
      if (o.status === t.s.status && o.delta === -t.s.delta) continue
      changed = true
      ;(o.status = t.s.status), (o.delta = -t.s.delta || 0), (o.limitPair = t.s.limitPair && `${t.s.limitPair} (other side)`)
    }
    if (!changed) break
    after = build(editsOf([...new Set(proposed().map((s) => s.glyph))]))
  }
  for (const t of tightening) if (t.s.status === 'proposed') t.s.clashes = shortfalls(after, t).map((x) => x.pair)
  const moved = proposed()

  // the last build is the verification: every proposal applied, autoKern recomputed, the moved sides re-measured
  const afterVoting = voting.map((i) => after[i])
  for (const s of moved)
    s.after = afterVoting.map((c) => {
      const G = c.font.byName.get(s.glyph)!
      const k = c.meter.side(G, s.side, s.band, true)!, r = c.meter.side(G, s.side, s.band, false)!
      const t = targetOf(c, s)
      return { master: c.id, dev: r3(r / t - 1), devKerned: r3(k / kernedTargetOf(c, s) - 1), residual: r1(r - t) }
    })

  // groups: one per side kind and case, each glyph in the group of its largest move
  const groupKey = (name: string) => {
    const ss = moved.filter((s) => s.glyph === name).sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
    const s = ss[0], cat = dctx.font.byName.get(name)!.category
    return cat === 'figure' ? 'figures' : `${cat}:${s.kind}`
  }
  const TITLES: Record<string, string> = { stem: 'straight sides', round: 'round sides', diag: 'diagonal sides', open: 'open sides', none: 'other sides', overhang: 'overhangs (hooks, hoods)' }
  const titleOf = (key: string) => (key === 'figures' ? `Spacing · ${moved.every((s) => s.band !== 'fig' || s.centred) ? 'tabular figures (centring in the cell)' : opts.figures === 'proportional' ? 'proportional figures (pnum)' : 'figures'}` : `Spacing · ${key.startsWith('lower') ? 'lowercase' : 'capitals'} ${TITLES[key.split(':')[1]] ?? key.split(':')[1]}`)
  const names = [...new Set(moved.map((s) => s.glyph))].sort()
  const keys = [...new Set(names.map(groupKey))].sort()
  const pct = (v: number) => `${v >= 0 ? '+' : '−'}${Math.abs(Math.round(v * 100))} %`

  const skipped = all.filter((c) => !votes(c)).map((c) => c.id)
  const groups: SpacingGroup[] = keys.map((key) => {
    const glyphs = names.filter((n) => groupKey(n) === key)
    const edits = editsOf(glyphs)
    const gs = moved.filter((s) => glyphs.includes(s.glyph))
    const centredLine = (l: SideSolution) => {
      const r = twinOf(sides, l), sgn = (v: number) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v)}`
      return `${l.char} sits in a fixed cell: its ink moves ${sgn(l.delta)} u (lsb ${sgn(l.delta)}, rsb ${sgn(r.delta)}; the advance stays)` +
        (l.delta !== Math.round(l.solved) ? ` (balanced white needs ${sgn(Math.round(l.solved))} u; cut back where ${l.limitPair ?? r.limitPair} would come too close)` : '') +
        `. White left / right vs the control pair, raw → after: ${l.perMaster.map((m, i) => { const a = l.after[i], b = r.after[i], rm = r.perMaster[i]; return `${m.master} ${Math.round(m.white)} / ${Math.round(rm.white)} u vs ${Math.round(m.target)} u, ${pct(m.dev)} / ${pct(rm.dev)} → ${a ? pct(a.dev) : '?'} / ${b ? pct(b.dev) : '?'}` }).join('; ')}.`
    }
    const line = (s: SideSolution) =>
      s.centred ? (s.side === 'left' ? centredLine(s) : '') :
      `${s.side === 'left' ? '|' : ''}${s.char}${s.side === 'right' ? '|' : ''} ${s.side === 'left' ? 'lsb' : 'rsb'} ${s.delta > 0 ? '+' : ''}${s.delta} u` +
      (s.delta !== Math.round(s.solved) ? ` (equal white needs ${Math.round(s.solved)} u; cut back where ${s.limitPair} would come too close even after autoKern)` : '') +
      `. White vs its target, raw → after (kerned → after): ${s.perMaster.map((m, i) => { const a = s.after[i]; return `${m.master} ${Math.round(m.white)} u vs ${Math.round(m.target)} u, ${pct(m.dev)} → ${a ? pct(a.dev) : '?'} (${pct(m.devKerned)} → ${a ? pct(a.devKerned) : '?'}), z ${m.z}${a ? `, residual ${a.residual > 0 ? '+' : ''}${Math.round(a.residual)} u` : ''}` }).join('; ')}.` +
      (s.clashes.length ? ` Still too close after the cut-back: ${s.clashes.join(' ')}.` : '')
    const composites = Object.keys(edits).filter((n) => !glyphs.includes(n))
    const rationale = [
      `White equilibrium (perceived white at ${dctx.meter.ppem} ppem, reading distance${dctx.meter.body ? ', letter body without ornament' : ''}): each side moved toward ${calibration ? `the white its kind gets in professionally spaced fonts (calibration ${calibration.id}: ${calibration.follow.join(' and ')} sides like their own control n o / H O${Object.keys(calibration.offset).length ? `; ${Object.entries(calibration.offset).map(([k, v]) => `${k} ${v! > 0 ? '+' : ''}${v} u`).join(', ')}` : ''}; other sides the band's control pairs)` : "the white of its band's control pairs"}, one delta for all masters.`,
      ...gs.map(line),
      composites.length ? `Composites follow their base: ${composites.join(' ')}.` : '',
      `Control spread (the dead band, below which nothing moves): ${ctxs.map((c) => `${c.id} ±${Math.round(c.spread[gs[0].band])} u`).join(', ')}.`,
      skipped.length ? `Not voting (controls blind or noisier than ${UNRELIABLE_NOISE * 100} %): ${skipped.join(', ')}.` : '',
    ].filter(Boolean).join('\n')
    return { id: key, title: titleOf(key), glyphs, edits, rationale, sides: gs }
  })

  return { ...empty, sides, centring, groups, blocked: sides.filter((s) => s.status === 'blocked') }
}

export type SpacingSolution = ReturnType<typeof solveSpacing>

/** The project with every group of a solution applied (what accepting all its proposals gives). */
export const applySpacing = (p: Project, sol: SpacingSolution, only?: string[]): Project => ({
  ...p,
  glyphEdits: { ...p.glyphEdits, ...Object.assign({}, ...sol.groups.filter((g) => !only || only.includes(g.id)).map((g) => g.edits)) },
})
