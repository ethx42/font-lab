import { buildGlyph } from '../build'
import { isEmptyDrawing } from '../checks'
import { type Contour, clamp, rad } from '../geometry'
import type { GlyphDef } from '../glyphs/types'
import { type ParamSpec, type Params, PARAM_SPECS, libraryReads, paramApplies, resolve } from '../params'
import { type Grid, gridFor, rasterize } from '../perception/raster'
import { type Master, type NumericParam, type Project, bare, buildMaster, defaultMaster, glyphDefs, masterParams } from '../project'
import { type Letters, type Measures, leanOf, measure, straighten } from './measure'
import { type Ink, inkOf, median } from './scan'

export type MasterFit = {
  id: string
  /** knobs to set on this master; only the ones the drawn letters say something about */
  params: Partial<Params>
  /** per letter, mean gap in font units between the drawn edge and the one the fitted knobs give */
  error: Record<string, number>
  read: Measures
}
export type KnobFit = {
  masters: MasterFit[]
  /** per letter, the worst master */
  error: Record<string, number>
  /** what the capitals add to those knobs, when they are of another width or weight than the lowercase (goes in their `paramDeltas`) */
  caps?: Partial<Record<NumericParam, number>>
  /** letters that were read */
  from: string[]
  /** knobs that change nothing in the drawn letters: they stay as they were */
  unread: (keyof Params)[]
}
export type FitOpts = {
  /** read only these letters (default: the most telling ones that are drawn) */
  letters?: string[]
  /** refinement rounds per master (default 14) */
  rounds?: number
}

/** The letters that say most about a hand, most telling first. */
const TELLING = 'n o H O h a e c s d b p r g E R u l t f m i q C S D G I L T v x k y w z A B F J K M N P Q U V W X Y Z'.split(' ')
const MOST = 8
const CELL = 1 / 20
const DOUBT = 20

/** The designer's letters: drawn, with ink, and with a letter of the library to compare them with. */
export const drawnNames = (p: Project): string[] => glyphDefs(p.charset, p.library).filter((d) => !d.base && d.category !== 'space' && p.glyphEdits[d.name]?.drawing && !isEmptyDrawing(p, d.name)).map((d) => d.name)
/** Drawn letters of a master as they are seen. */
export const seenLetters = (p: Project, m: Master, names: string[]): Letters =>
  Object.fromEntries(buildMaster(bare(p), m, new Set(names)).filter((g) => g.contours.length).map((g) => [g.name, { contours: g.contours, advance: g.advance }]))

/** The library's own version of a letter, upright, whatever the project draws over it. */
export const libraryLetter = (def: GlyphDef, q: Params) => buildGlyph(def, resolve({ ...q, slant: 0 }))

type Target = { name: string; def: GlyphDef; ink: Ink; grid: Grid; cover: Float32Array; edge: number; contours: Contour[] }
const perimeter = (k: Ink) => k.polys.reduce((s, q) => s + q.reduce((a, v, i) => a + Math.hypot(v.x - q[(i + 1) % q.length].x, v.y - q[(i + 1) % q.length].y), 0), 0)
const targetOf = (name: string, def: GlyphDef, contours: Contour[]): Target => {
  const ink = inkOf(contours), b = ink.box, grid = gridFor(b.xMin - 70, b.xMax + 70, b.yMin - 60, b.yMax + 60, CELL)
  const cover = rasterize(contours, grid), area = cover.reduce((s, v) => s + v, 0) / CELL ** 2
  return { name, def, ink, grid, cover, contours, edge: Math.max(perimeter(ink), Math.sqrt(area) * 4) }
}
const midX = (k: Ink) => (k.box.xMin + k.box.xMax) / 2

const residual = (t: Target, q: Params, out: Float64Array, at: number) => {
  const g = libraryLetter(t.def, q), k = inkOf(g.contours), dx = midX(t.ink) - midX(k), c = rasterize(g.contours, t.grid, Number.isFinite(dx) ? dx : 0)
  for (let i = 0; i < c.length; i++) out[at + i] = c[i] - t.cover[i]
  const a = k.box, b = t.ink.box, n = at + c.length
  // ends of the ink keep pulling when the strokes no longer overlap
  ;[a.xMax - a.xMin - b.xMax + b.xMin, a.yMax - b.yMax, a.yMin - b.yMin].forEach((d, i) => (out[n + i] = Number.isFinite(d) ? d * CELL * 1.5 : 0))
  return n + 3
}
const sizeOf = (ts: Target[]) => ts.reduce((s, t) => s + t.cover.length + 3, 0)
/** Mean gap between both edges: area they do not share over the length of the drawn edge. */
const gapOf = (t: Target, q: Params) => {
  const r = new Float64Array(t.cover.length + 3)
  residual(t, q, r, 0)
  return r.subarray(0, t.cover.length).reduce((s, v) => s + Math.abs(v), 0) / CELL ** 2 / t.edge
}

type Range = ParamSpec & { min: number; max: number; step: number }
const set = (q: Params, key: keyof Params, v: number): Params => ({ ...q, [key]: v })

/** Gaussian elimination of the small normal system. */
const solve = (A: number[][], b: number[]) => {
  const n = b.length, M = A.map((r, i) => [...r, b[i]])
  for (let c = 0; c < n; c++) {
    const p = M.reduce((best, r, i) => (i >= c && Math.abs(r[c]) > Math.abs(M[best][c]) ? i : best), c)
    ;[M[c], M[p]] = [M[p], M[c]]
    if (Math.abs(M[c][c]) < 1e-12) continue
    for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let j = c; j <= n; j++) M[r][j] -= f * M[c][j] }
  }
  return M.map((r, i) => (Math.abs(r[i]) < 1e-12 ? 0 : r[n] / r[i]))
}

/** The pen thins its own stems when the axis leans: the weight that draws a stem of `stem`. */
const weightFor = (stem: number, q: Params) => stem / (1 - q.contrast * Math.sin(rad(q.stress)) ** 2)
type Settle = (q: Params) => Params

/** Damped least squares over the knobs, each scaled to its range, with a light pull towards `rest`. */
const refine = (ts: Target[], start: Params, rest: Params, specs: Range[], rounds: number, weight: Record<string, number>, settle: Settle) => {
  const size = sizeOf(ts), n = specs.length, span = specs.map((s) => s.max - s.min), hold = specs.map((s) => TRUST[s.key] ?? 1)
  const fill = (q: Params) => {
    const r = new Float64Array(size)
    let at = 0
    for (const t of ts) {
      const end = residual(t, q, r, at), w = weight[t.name] ?? 1
      if (w !== 1) for (let i = at; i < end; i++) r[i] *= w
      at = end
    }
    return r
  }
  // the worse the library can imitate the hand, the less a knob strays to win a little
  let pull = 0.05
  const off = (q: Params) => specs.map((s, i) => (pull * hold[i] * ((q[s.key] as number) - (rest[s.key] as number))) / span[i])
  const miss = (r: Float64Array) => { let s = 0; for (const v of r) s += v * v; return s }, cost = (r: Float64Array, q: Params) => miss(r) + off(q).reduce((s, v) => s + v * v, 0)
  let q = settle(start), r = fill(q), c = cost(r, q), damp = 0.01, seen = specs.map(() => 0)
  for (let round = 0; round < rounds; round++) {
    pull = Math.sqrt(1e-4 + (DOUBT * miss(r)) / size)
    c = cost(r, q)
    const J = specs.map((s, i) => {
      // steps over the 1.25 units the raster tells apart
      const v = q[s.key] as number, e = s.key === 'overshoot' ? 0.12 : 0.04, h = span[i] * (v + span[i] * e > s.max ? -e : e), d = fill(settle(set(q, s.key, v + h)))
      for (let k = 0; k < size; k++) d[k] = (d[k] - r[k]) * (span[i] / h)
      return d
    })
    const dotp = (a: Float64Array, b: Float64Array) => { let s = 0; for (let k = 0; k < size; k++) s += a[k] * b[k]; return s }
    const A = J.map((a, i) => J.map((b, j) => (j < i ? 0 : dotp(a, b))))
    for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) A[i][j] = A[j][i]
    seen = seen.map((v, i) => Math.max(v, A[i][i]))
    const o = off(q), grad = J.map((a, i) => -dotp(a, r) - pull * hold[i] * o[i])
    let better = false
    for (let tries = 0; tries < 4 && !better; tries++) {
      const step = solve(A.map((row, i) => row.map((v, j) => (i === j ? v * (1 + damp) + (pull * hold[i]) ** 2 + 1e-6 : v))), grad)
      const next = settle(specs.reduce((acc, s, i) => set(acc, s.key, clamp((q[s.key] as number) + step[i] * span[i], s.min, s.max)), q))
      const nr = fill(next), nc = cost(nr, next)
      if (nc < c) {
        better = true
        damp = Math.max(1e-4, damp / 5)
        const gain = (c - nc) / c
        ;[q, r, c] = [next, nr, nc]
        if (gain < 0.001 || nc < 0.02) round = rounds
      } else damp *= 8
    }
    if (!better) break
  }
  return { q, cost: c, seen }
}

const spec = (k: keyof Params) => PARAM_SPECS.find((s) => s.key === k) as Range
const within = (k: keyof Params, v: number) => clamp(v, spec(k).min, spec(k).max)
const tidy = (s: Range, v: number) => Number((Math.round(v / s.step) * s.step).toFixed(4))
const inRange = (s: Range, v: number) => tidy(s, clamp(v, s.min, s.max))

/** A first guess straight from the measures (the width formulas are the engine's, inverted). */
const guess = (now: Params, r: Measures): Params => {
  const V = r.stem ?? r.capStem ?? now.weight, xh = r.xHeight ?? now.xHeight, ch = r.capHeight ?? now.capHeight
  const widths = [r.nWidth && r.nWidth / (xh * 0.6 + V * 1.45), r.oWidth && r.oWidth / (xh * 0.7 + V * 1.25), r.HWidth && r.HWidth / (ch * 0.6 + V * 1.4), r.OWidth && r.OWidth / (ch * 0.82 + V * 1.25)].filter((v): v is number => !!v)
  const grown = ch / now.capHeight, some: Partial<Params> = {
    xHeight: xh, capHeight: ch, ascender: r.ascender ?? now.ascender * grown, descender: r.descender ?? now.descender * grown,
    weight: V, width: widths.length ? median(widths) : now.width, contrast: r.contrast ?? now.contrast, stress: r.stress ?? now.stress, squareness: r.squareness ?? now.squareness, overshoot: r.overshoot ?? now.overshoot,
  }
  return { ...now, ...Object.fromEntries(Object.entries(some).map(([k, v]) => [k, within(k as keyof Params, v as number)])) }
}

const SHAPE: (keyof Params)[] = ['squareness', 'aperture', 'overshoot', 'joinThin', 'roundComp', 'terminalCut', 'serifLength', 'serifWeight', 'serifBracket', 'serifTip', 'stress']
/** What capitals may differ in from the lowercase. */
const OWN_TO_CAPS: NumericParam[] = ['width', 'weight', 'contrast', 'squareness']
/** A difference may leave the range of the knob it is added to. */
const ROOM: Partial<Record<keyof Params, Pick<Range, 'min' | 'max'>>> = { width: { min: 0.4, max: 1.8 }, weight: { min: 20, max: 260 } }
/** How much a direct measure is trusted over a closer overall picture. */
const TRUST: Partial<Record<keyof Params, number>> = { weight: 5, xHeight: 5, capHeight: 5, contrast: 2, overshoot: 2, stress: 2, squareness: 4, roundComp: 4 }

/** Measure the drawn letters of every master and turn the knobs until the library's own come as close as they can. */
export const fitKnobs = (p: Project, opts: FitOpts = {}): KnobFit => {
  const drawn = drawnNames(p), from = opts.letters?.filter((n) => drawn.includes(n)) ?? [...TELLING.filter((n) => drawn.includes(n)), ...drawn.filter((n) => !TELLING.includes(n))].slice(0, MOST)
  const defs = new Map(glyphDefs(p.charset, p.library).map((d) => [d.name, d])), lib = p.library ?? 'sans', home = defaultMaster(p), rounds = opts.rounds ?? 14
  const seen = new Map(p.masters.map((m) => [m.id, seenLetters(p, m, from)]))
  const letters = from.filter((n) => p.masters.every((m) => seen.get(m.id)![n])), isCap = (n: string) => defs.get(n)!.category === 'upper'
  if (!letters.length) return { masters: p.masters.map((m) => ({ id: m.id, params: {}, error: {}, read: {} })), error: {}, from: [], unread: [] }
  const reads = (k: keyof Params) => libraryReads(lib, k), lean = (m: Master) => (reads('slant') ? leanOf(seen.get(m.id)!) : undefined) ?? masterParams(m).slant
  const known = new Map(p.masters.map((m) => { const a = lean(m), up = straighten(seen.get(m.id)!, a); return [m.id, { lean: a, up, read: { ...measure(up, 0), slant: a }, targets: letters.map((n) => targetOf(n, defs.get(n)!, up[n].contours)) }] }))
  // the sans draws stems and flat heights exactly as its knobs say: where they were measured there is nothing to search
  const measured = (['xHeight', 'capHeight', 'weight'] as const).filter((k) => lib === 'sans' && letters.some((n) => (k === 'capHeight' ? 'HIEFLT' : k === 'xHeight' ? 'nmrpui' : 'nmrpuihlbdkHIEFLT').includes(n)))
  // a book roman peaks over the x-height with its oblique heads
  const straight = (q: Params): (keyof Params)[] => (q.serif === 'bracket' ? measured.filter((k) => k !== 'xHeight') : measured)
  const specsFor = (q: Params) => PARAM_SPECS.filter((s): s is Range => s.interpolable && s.key !== 'slant' && s.key !== 'spacing' && paramApplies(lib, q, s.key))
  // a height no drawn letter reaches stays where it was
  const has = (...cats: string[]) => letters.some((n) => cats.includes(defs.get(n)!.category)), blind = [...(has('lower') ? [] : ['xHeight']), ...(has('upper', 'figure') ? [] : ['capHeight'])]
  // past 1.1 the library's bowls come to a point at their sides
  const free = (ss: Range[], q: Params) => ss.filter((s) => !straight(q).includes(s.key) && !blind.includes(s.key)).map((s) => (s.key === 'roundComp' ? { ...s, max: 1.1 } : s))

  const run = (m: Master, start: Params, rest: Params, n: number, which: string[], specs = free(specsFor(start), start), stem = known.get(m.id)!.read.stem ?? known.get(m.id)!.read.capStem) => {
    const settle: Settle = (q) => (measured.includes('weight') && stem ? { ...q, weight: clamp(weightFor(stem, q), ...(specs.some((s) => s.max === ROOM.width!.max) ? [20, 260] : [30, 190]) as [number, number]) } : q)
    const targets = known.get(m.id)!.targets.filter((t) => which.includes(t.name)), a = refine(targets, start, rest, specs, n, {}, settle)
    // a letter the library cannot draw like this (another construction) stops pulling the rest
    const gaps = targets.map((t) => gapOf(t, a.q)), usual = Math.max(4, median(gaps)), odd = gaps.map((g) => (g > usual * 2 ? (usual * 2) / g : 1))
    if (odd.every((w) => w === 1) || targets.length < 3) return a
    return { ...refine(targets, a.q, rest, specs, n >> 1, Object.fromEntries(targets.map((t, i) => [t.name, odd[i] ** 2])), settle), seen: a.seen }
  }

  // serif and terminal are one for the family: the default master tries the ones its measures allow
  const { read } = known.get(home.id)!, now = masterParams(home)
  const serifs: Params['serif'][] = reads('serif') && lib === 'sans' ? (read.serifs === undefined ? [now.serif] : read.serifs ? ['slab', 'bracket', 'none'] : ['none']) : [now.serif]
  const showsEnds = letters.some((n) => 'caesrftgjyJSCG'.includes(n)), ends: Params['terminal'][] = !reads('terminal') ? [now.terminal] : read.roundEnds ? ['round'] : showsEnds ? ['flat', 'round'] : [now.terminal]
  const tries = serifs.flatMap((serif) => ends.map((terminal) => ({ serif, terminal }))), start = guess(now, read)
  const runs = tries.map((d) => ({ d, ...run(home, { ...start, ...d }, { ...start, ...d }, tries.length > 1 ? 5 : rounds, letters) })).sort((a, b) => a.cost - b.cost)
  // feet that join in a curve say it is a book roman. Otherwise, as it has more knobs to imitate with, it is one only when no drawn letter comes out worse than with the plain serifs
  const gaps = (q: Params) => known.get(home.id)!.targets.map((t) => gapOf(t, q)), others = runs.filter((r) => r.d.serif !== 'bracket'), rival = others[0] && gaps(others[0].q)
  const roman = read.curvedFeet && runs.find((r) => r.d.serif === 'bracket')
  const best = roman ? roman : runs[0].d.serif === 'bracket' && rival && gaps(runs[0].q).some((g, i) => g > rival[i]) ? others[0] : runs[0]
  const first = tries.length > 1 ? { d: best.d, ...run(home, best.q, { ...start, ...best.d }, rounds, letters) } : best
  const specs = specsFor(first.q), visible = new Set<keyof Params>([...measured, ...free(specs, first.q).filter((_, i) => first.seen[i] > 1e-3).map((s) => s.key)])

  const all = p.masters.map((m) => {
    const { read } = known.get(m.id)!, was = masterParams(m)
    const begin = { ...guess(was, read), ...Object.fromEntries(SHAPE.filter((k) => visible.has(k)).map((k) => [k, first.q[k]])), ...first.d } as Params
    return { m, was, q: m.id === home.id ? first.q : run(m, begin, begin, rounds, letters).q }
  })
  // capitals of another width or weight: the knobs side with the lowercase and the capitals keep the difference
  const lows = letters.filter((n) => !isCap(n)), caps = letters.filter(isCap), own = specs.filter((s) => OWN_TO_CAPS.includes(s.key as NumericParam))
  const apart = lows.length && caps.length ? all.map(({ m, q }) => ({ low: run(m, q, q, 6, lows, free(own, q)).q, cap: run(m, q, q, 6, caps, free(own, q).map((s) => ({ ...s, ...ROOM[s.key] })), known.get(m.id)!.read.capStem).q })) : []
  const mean = (f: (a: (typeof apart)[number]) => number) => apart.reduce((s, a) => s + f(a), 0) / apart.length
  const split = apart.length ? Object.fromEntries(own.map((s) => [s.key, tidy(s, mean((a) => (a.cap[s.key] as number) - (a.low[s.key] as number)))]).filter(([, v]) => v)) as Partial<Record<NumericParam, number>> : {}
  const plus = (q: Params, d: Partial<Record<NumericParam, number>>): Params => Object.entries(d).reduce((acc, [k, v]) => set(acc, k as NumericParam, acc[k as NumericParam] + v!), q)
  const total = (f: (i: number, n: string) => Params) => all.reduce((s, { m }, i) => s + letters.reduce((a, n) => a + gapOf(known.get(m.id)!.targets.find((t) => t.name === n)!, f(i, n)), 0), 0) / all.length / letters.length
  const plain = total((i) => all[i].q), parted = apart.length ? total((i, n) => (isCap(n) ? plus(apart[i].low, split) : apart[i].low)) : plain, differ = parted < plain * 0.85 && plain - parted > 0.8

  const sides = (i: number, params: Partial<Params>, which: string[]) => {
    const { up, targets } = known.get(all[i].m.id)!
    const pairs = which.flatMap((n) => { const g = libraryLetter(defs.get(n)!, { ...all[i].was, ...params, ...(isCap(n) && differ ? plus({ ...all[i].was, ...params }, split) : {}), spacing: 1 }), b = targets.find((t) => t.name === n)!.ink.box; return [[g.lsb, b.xMin], [g.rsb, up[n].advance - b.xMax]] })
    return pairs.reduce((s, [a, b]) => s + a * b, 0) / Math.max(1, pairs.reduce((s, [a]) => s + a * a, 0))
  }
  const masters = all.map(({ m, was, q: joint }, i): MasterFit => {
    const { read, targets, lean } = known.get(m.id)!, q = differ ? apart[i].low : joint
    const kept = specs.filter((s) => visible.has(s.key) || ((s.key === 'ascender' || s.key === 'descender') && q[s.key] !== was[s.key]))
    const params: Partial<Params> = { ...Object.fromEntries(kept.map((s) => [s.key, inRange(s, q[s.key] as number)])), ...(reads('serif') && { serif: first.d.serif }), ...(reads('terminal') && { terminal: first.d.terminal }), ...(reads('slant') && { slant: inRange(spec('slant'), lean) }) }
    if (reads('spacing')) params.spacing = inRange(spec('spacing'), sides(i, params, differ ? lows : letters))
    const full = { ...was, ...params }
    return { id: m.id, params, read, error: Object.fromEntries(targets.map((t) => [t.name, Math.round(gapOf(t, differ && isCap(t.name) ? plus(full, split) : full) * 10) / 10])) }
  })
  if (differ && reads('spacing')) split.spacing = tidy(spec('spacing'), masters.reduce((s, m, i) => s + clamp(sides(i, m.params, caps), 0.3, 1.9) - m.params.spacing!, 0) / masters.length)
  return { masters, ...(differ && { caps: split }), from: letters, error: Object.fromEntries(letters.map((n) => [n, Math.max(...masters.map((m) => m.error[n]))])), unread: specs.filter((s) => !visible.has(s.key)).map((s) => s.key) }
}
