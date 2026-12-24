/**
 * The Criadero for whole fonts: a child is the project plus one shift of its params, the same on every master. So the family
 * stays coherent along its axes, and a per-glyph delta (one value for all masters) undoes the shift exactly on a locked letter.
 */
import type { Breed, Level, Locks } from './breed'
import type { Glyph } from './build'
import { type BuiltMaster, type Check, checkCompatibility, checkGeometry, checkMetrics, checkSpacing } from './checks'
import { mapContour } from './geometry'
import { type ParamSpec, type Params, PARAM_SPECS, paramApplies } from './params'
import { type GlyphEdit, type NumericParam, type Project, bare, buildMaster, buildWithParams, defaultMaster, glyphDefs, masterParams } from './project'
import { counters, ncc, perceptFont, rasterize, silhouette } from './perception'

type Shift = Partial<Record<NumericParam, number>>
/** `held`: the locked letters, each with the shift it is still drawn with. The empty genome is the project as it is. */
export type FontGenome = { shift: Shift; options: Partial<Params>; held: Record<string, Shift> }
export const FONT_ROOT: FontGenome = { shift: {}, options: {}, held: {} }

type Group = ParamSpec['group']
const GROUPS: Group[] = ['Proporciones', 'Color', 'Forma', 'Remates', 'Ritmo']
/** Lock names: a param, a whole group, or a letter by glyph name (its accented forms go with it). */
export const fontLock = {
  param: (key: keyof Params) => `param:${key}`,
  group: (group: Group) => `group:${group}`,
  glyph: (name: string) => `glyph:${name}`,
}
const lettersIn = (locks: Locks) => [...locks].filter((l) => l.startsWith('glyph:')).map((l) => l.slice(6)).sort()

/** Farthest a param may go, in steps of a visible difference (see `describe`): only a few of a child's params get near it. */
export const REACH: Record<Level, number> = { menos: 3, media: 6, mas: 12 }
/** Odds of flipping a discrete param: a new terminal or serif is never a refinement. */
const FLIP: Record<Level, number> = { menos: 0, media: 0.06, mas: 0.12 }
/** Share of a param's range one move may cross. Heights stay plausible, optical corrections follow no whim, letterspacing is not a design, the posture is not the design. */
const SPAN: Partial<Record<keyof Params, number>> = { capHeight: 0.4, ascender: 0.4, descender: 0.4, overshoot: 0.25, roundComp: 0.25, spacing: 0.35, slant: 0 }

const [XHEIGHT, CAPITAL, ASCENDER] = (['xHeight', 'capHeight', 'ascender'] as const).map((k) => PARAM_SPECS.find((s) => s.key === k)!)
const HEIGHTS = ['xHeight', 'capHeight', 'ascender', 'descender'] as const

const tidy = (v: number) => Number(v.toFixed(6))
const at = (s: Shift, k: NumericParam) => s[k] ?? 0

const once = <T>(make: () => T) => {
  let v: { is: T } | undefined
  return () => (v ??= { is: make() }).is
}
/** Forgets everything when it is full. */
const memo = <T>(size: number, make: (k: string) => T) => {
  const seen = new Map<string, T>()
  return (k: string): T => {
    if (seen.size >= size && !seen.has(k)) seen.clear()
    if (!seen.has(k)) seen.set(k, make(k))
    return seen.get(k)!
  }
}

/** `n` draws in −1..1. */
const draws = (seed: number, n: number) =>
  Array.from({ length: n }, (_, i) => {
    let t = Math.imul((seed + Math.imul(i + 1, 0x9e3779b9)) ^ (seed >>> 15), 0x85ebca6b)
    t = Math.imul(t ^ (t >>> 13), 0xc2b2ae35)
    return (((t ^ (t >>> 16)) >>> 0) / 4294967296) * 2 - 1
  })

// ---- genome → project ---------------------------------------------------------------------

const WEIGHT = PARAM_SPECS.find((s) => s.key === 'weight')!
/** One master's params under the genome. Every param moves by the same amount on every master, which a locked letter's delta undoes
 * exactly, except the weight: it scales with the master (`shift.weight` is in the default master's units), so the Light stays light
 * and the Bold bold, and a master past the range stops at its end. It never moves while a letter is locked. */
const shifted = (p: Params, { shift, options }: Pick<FontGenome, 'shift' | 'options'>, base: number): Params => {
  const out = { ...p, ...options }
  for (const [k, v] of Object.entries(shift) as [NumericParam, number][])
    out[k] = k === 'weight' ? Math.min(WEIGHT.max!, Math.max(WEIGHT.min!, Math.round(p.weight * (1 + v / base)))) : tidy(out[k] + v)
  return out
}

/** A locked letter's edit: the designer's own plus what undoes the family's shift, except in the spacing (it joins the new rhythm). */
const heldEdits = (p: Project, g: FontGenome): Record<string, GlyphEdit> => {
  const undo = (own: Shift, e?: GlyphEdit): GlyphEdit => {
    const paramDeltas: Shift = { ...e?.paramDeltas }
    for (const k of new Set([...Object.keys(g.shift), ...Object.keys(own)] as NumericParam[]))
      if (k !== 'spacing' && at(own, k) !== at(g.shift, k)) paramDeltas[k] = tidy(at(paramDeltas, k) + at(own, k) - at(g.shift, k))
    return { ...e, paramDeltas }
  }
  // an accented form with an edit of its own does not read its base's
  return Object.fromEntries(Object.entries(g.held).flatMap(([name, own]) =>
    glyphDefs(p.charset, p.library).filter((d) => d.name === name || (d.base === name && p.glyphEdits[d.name])).map((d) => [d.name, undo(own, p.glyphEdits[d.name])])))
}

/** Only what shows: a shift the child's terminals or serifs leave unread stays in the genome (a later flip may wake it) but is
 * not proposed, or it would wait in the project for the designer's next flip. */
const live = (p: Project, g: FontGenome): FontGenome => {
  const q = shifted(masterParams(defaultMaster(p)), g, defaultMaster(p).params.weight)
  const keep = (s: Shift): Shift => Object.fromEntries(Object.entries(s).filter(([k]) => paramApplies(p.library, q, k as NumericParam)))
  return { ...g, shift: keep(g.shift), held: Object.fromEntries(Object.entries(g.held).map(([l, s]) => [l, keep(s)])) }
}

/** Params the genome shifts that this child does not read (they wait for a flip and are not proposed). */
export const dormant = (p: Project, g: FontGenome) => Object.keys(g.shift).filter((k) => !(k in live(p, g).shift)) as NumericParam[]

/** What the genome changes, as a ProposalPatch: every master at once, and the edits that hold the locked letters. */
export const fontPatch = (p: Project, genome: FontGenome) => {
  const g = live(p, genome), keys = [...Object.keys(g.shift), ...Object.keys(g.options)] as (keyof Params)[]
  const glyphEdits = heldEdits(p, g)
  return {
    masters: p.masters.map((m) => {
      const q = shifted(masterParams(m), g, defaultMaster(p).params.weight)
      return { id: m.id, params: Object.fromEntries(keys.map((k) => [k, q[k]])) as Partial<Params> }
    }),
    ...(Object.keys(glyphEdits).length && { glyphEdits }),
  }
}

/** The child as a project: the designer's edits, kerning, metadata and features are the parent's. */
export const fontProject = (p: Project, g: FontGenome): Project => {
  const { masters, glyphEdits } = fontPatch(p, g)
  return { ...p, masters: p.masters.map((m, i) => ({ ...m, params: { ...m.params, ...masters[i].params } })), glyphEdits: { ...p.glyphEdits, ...glyphEdits } }
}

// ---- how it looks -------------------------------------------------------------------------

const CONTROL = ['n', 'o', 'H', 'O', 'a', 'e', 's']
/** Relative changes at which a difference starts to show at tile size (looked at in pairs), and the same for the shape: rms of the
 * letter's own box. */
export const VISIBLE = { width: 0.05, height: 0.035, reach: 0.04, gap: 0.09, stem: 0.12, thin: 0.14, shape: 0.04 }
const BOX = 20

/** Thickness of the first stroke met from the left, low in the letter, and of the first met from above, at its middle (units). */
const strokes = (g: Glyph): [number, number] => {
  // one-pixel strips that start on the letter's own ink, so moving the letter does not change its strokes
  const scale = 0.1, w = Math.ceil((g.xMax - g.xMin) * scale), h = Math.ceil((g.yMax - g.yMin) * scale)
  const first = (img: Float32Array) => {
    let run = 0
    for (const v of img) {
      if (v < 0.02 && run) break
      run += v
    }
    return run / scale
  }
  const across = [0.3, 0.35, 0.4].map((t) => first(rasterize(g.contours, { x0: g.xMin, y1: g.yMin + t * (g.yMax - g.yMin) + 0.5 / scale, scale, w, h: 1 })))
  const down = [0.46, 0.5, 0.54].map((t) => first(rasterize(g.contours, { x0: g.xMin + t * (g.xMax - g.xMin), y1: g.yMax, scale, w: 1, h })))
  return [across, down].map((xs) => xs.reduce((x, y) => x + y, 0) / 3) as [number, number]
}

/** The letter stretched to a square: what is left of it without its proportions. */
const boxed = (g: Glyph) => {
  const sx = 1 / Math.max(1, g.xMax - g.xMin), sy = 1 / Math.max(1, g.yMax - g.yMin)
  return rasterize(g.contours.map((c) => mapContour(c, (q) => ({ x: (q.x - g.xMin) * sx, y: (q.y - g.yMin) * sy }))), { x0: 0, y1: 1, scale: BOX, w: BOX, h: BOX })
}

const distance = (a: number[], b: number[]) => Math.sqrt(a.reduce((s, v, i) => s + (v - b[i]) ** 2, 0))

/** Sizes, rhythm, colour and shape of the control letters, each in steps of a visible difference. */
export const lookOf = (glyphs: Glyph[]): number[] => {
  const by = new Map(glyphs.map((g) => [g.name, g]))
  const inked = (names: string[]) => names.map((n) => by.get(n)).filter((g): g is Glyph => !!g?.contours.length)
  const ctl = inked(CONTROL), ln = (v: number) => Math.log(Math.max(1, v)), runs = ctl.map(strokes)
  const part = (xs: number[], step: number) => xs.map((x) => x / (step * Math.sqrt(xs.length)))
  // what a whole line shares counts once, not once per letter
  const line = (names: string[], height: (g: Glyph) => number, step: number) => {
    const xs = inked(names).map(height)
    return xs.length ? [xs.reduce((x, y) => x + y, 0) / xs.length / step] : []
  }
  return [
    ...line(CONTROL.filter((n) => n === n.toLowerCase()), (g) => ln(g.yMax), VISIBLE.height),
    ...line(CONTROL.filter((n) => n !== n.toLowerCase()), (g) => ln(g.yMax), VISIBLE.height),
    ...line(['d'], (g) => ln(g.yMax), VISIBLE.reach),
    ...line(['p'], (g) => ln(600 - g.yMin), VISIBLE.reach),
    ...part(ctl.map((g) => ln(g.xMax - g.xMin)), VISIBLE.width),
    ...part(ctl.map((g) => ln(Math.max(20, g.lsb + g.rsb))), VISIBLE.gap),
    ...part(runs.map((r) => ln(r[0])), VISIBLE.stem),
    ...part(runs.map((r) => ln(r[1])), VISIBLE.thin),
    ...part(ctl.flatMap((g) => Array.from(boxed(g))), VISIBLE.shape),
  ]
}

// ---- judging ------------------------------------------------------------------------------

/** What a move can spoil: counters that fill in the heaviest master, and letters that turn into another when apertures close,
 * extenders shrink or the rhythm tightens. */
const COUNTERS = ['a', 'e', 'B', 'eight']
const PAIRS = [['c', 'e'], ['e', 'o'], ['a', 'o'], ['h', 'n'], ['rn', 'm'], ['cl', 'd']]
/** Below these nothing is wrong yet, however far from the parents: only past them does a child have to be no worse than they are. */
export const LIMITS = { alike: 0.94, uneven: 0.165, step: 0.18, held: 0.12, shut: 0.3 }

/** Ink per letter cell inside the x-height, as a share of it: the colour each lowercase letter gives the line. */
const densities = (glyphs: Glyph[], top: number) =>
  new Map(glyphs.filter((g) => /^[a-z]$/.test(g.name) && g.contours.length).map((g) => {
    const scale = 0.04, h = Math.max(1, Math.round(top * scale)), w = Math.max(1, Math.ceil(g.advance * scale))
    const ink = rasterize(g.contours, { x0: 0, y1: h / scale, scale, w, h }).reduce((sum, v) => sum + v, 0)
    return [g.name, ink / (g.advance * scale * h)] as const
  }))
/** Share of the letter's box in ink. */
const inkOf = (g: Glyph) => {
  const scale = 0.05, w = Math.max(1, Math.ceil((g.xMax - g.xMin) * scale)), h = Math.max(1, Math.ceil((g.yMax - g.yMin) * scale))
  return rasterize(g.contours, { x0: g.xMin, y1: g.yMax, scale, w, h }).reduce((a, b) => a + b, 0) / (w * h)
}
type Counter = { n: number; v: number; ink: number }
const meanOf = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / (xs.length || 1)

/** One font measured on the letters and figures of every master. */
const examine = (p: Project, names: Set<string>) => {
  let failed = ''
  const built: BuiltMaster[] = p.masters.map((master) => {
    try {
      return { master, glyphs: buildMaster(bare(p), master, names), kern: [] }
    } catch (e) {
      // a kit that cannot draw these params is a broken font, not a broken litter
      failed = `build ${e instanceof Error ? e.message : e}`
      return { master, glyphs: [], kern: [] }
    }
  })
  const id = defaultMaster(p).id, regular = built.find((b) => b.master.id === id)!
  const byWeight = [...built].sort((a, b) => a.master.params.weight - b.master.params.weight)
  const glyph = (b: BuiltMaster, n: string) => b.glyphs.find((g) => g.name === n && g.contours.length)
  const stems = byWeight.map((b) => glyph(b, 'H') ?? glyph(b, 'n')).filter((g): g is Glyph => !!g).map((g) => strokes(g)[0])
  const flaws = (cs: Check[], ids: RegExp) => cs.filter((c) => ids.test(c.id)).flatMap((c) => (c.glyphs ?? ['']).map((g) => `${c.id} ${g}`))
  const font = once(() => perceptFont(regular.glyphs, { xHeight: regular.master.params.xHeight, capHeight: regular.master.params.capHeight }))
  // measured when asked: a child rejected for one thing does not pay for the rest
  return {
    failed,
    look: once(() => lookOf(regular.glyphs)),
    broken: once(() => [...flaws(checkGeometry(built), /nan|zeroArea/), ...flaws(checkSpacing(built), /advance/)]),
    lines: once(() => flaws(checkMetrics(p, built).filter((c) => c.severity === 'error'), /./)),
    split: once(() => flaws(checkCompatibility(built), /./)),
    /** how much bolder each master is than the one before (masters of the same weight aside) */
    step: once(() => Math.min(...stems.slice(1).map((s, i) => Math.log(s / stems[i])).filter((_, i) => byWeight[i + 1].master.params.weight !== byWeight[i].master.params.weight))),
    /** how light the darkest counter of each letter stays in the heaviest master (1 = paper) */
    light: once(() => COUNTERS.map((n) => {
      const g = glyph(byWeight[byWeight.length - 1], n), found = g ? counters(g, 24) : []
      return { n: found.length, v: Math.min(1, ...found.map((c) => c.lightest)), ink: g ? inkOf(g) : 0 }
    })),
    alike: once(() => {
      const view = memo(99, (t) => silhouette(font(), t, 16))
      return PAIRS.map(([a, b]) => ([...a, ...b].every((c) => font().byChar.get(c)?.contours.length) ? ncc(view(a), view(b)).score : 0))
    }),
    /** each lowercase letter's ink against the average one */
    tones: once(() => {
      // the body the ink agrees on: a unicase family has no x-height of its own
      const colour = densities(regular.glyphs, font().xBand[1]), mean = meanOf([...colour.values()])
      return new Map([...colour].map(([n, v]) => [n, mean ? v / mean : 1]))
    }),
  }
}
const uneven = (x: Exam) => Math.sqrt(meanOf([...x.tones().values()].map((v) => (v - 1) ** 2)))
type Exam = ReturnType<typeof examine>

/** Why a child is worse than its parents, or null. Being unusual is not a reason. Cheapest questions first. */
const verdict = (x: Exam, parents: Exam[], held: string[]) => {
  if (x.failed) return 'trazos rotos'
  const added = (k: 'broken' | 'lines' | 'split') => x[k]().some((v) => !parents.some((q) => q[k]().includes(v)))
  const best = (f: (q: Exam) => number) => Math.max(...parents.map(f)), least = (f: (q: Exam) => number) => Math.min(...parents.map(f))
  if (added('broken')) return 'trazos rotos'
  if (added('split')) return 'los pesos dejan de interpolar'
  if (added('lines')) return 'alturas imposibles'
  if (x.step() < LIMITS.step && x.step() < least((q) => q.step())) return 'pesos casi iguales'
  // a display face may start uneven: only a clear step past its parents counts
  if (uneven(x) > Math.max(LIMITS.uneven, best(uneven) + 0.04)) return 'color desigual'
  // the first parent is the one that lent the letter
  if (held.some((l) => Math.abs((x.tones().get(l) ?? 1) / (parents[0].tones().get(l) ?? 1) - 1) > LIMITS.held)) return 'la letra bloqueada desentona'
  // a counter that fills in may vanish instead of darkening: fewer of them and more ink than a parent had (a stencil cut leaves less).
  // Not the e: its eye also "vanishes" when a thinned join opens it to the aperture at the raster's 10 units, so its lightness judges it
  const shut = (c: Counter, i: number) =>
    (COUNTERS[i] !== 'e' && parents.some((q) => c.n < q.light()[i].n && c.ink > q.light()[i].ink)) || (c.v < LIMITS.shut && c.v < least((q) => q.light()[i].v) - 0.05)
  if (x.light().some(shut)) return 'contraformas cegadas en el peso mayor'
  // a 16 px silhouette jumps about 0.03 when the letter crosses a pixel: only a larger rise is the letter's doing
  if (x.alike().some((v, i) => v > LIMITS.alike && v > best((q) => q.alike()[i]) + 0.04)) return 'letras que se confunden'
  return null
}

// ---- the breed ----------------------------------------------------------------------------

/** The Criadero of one font. Genomes are relative to `p`: a project that changes needs a new breed. `warm` pays the calibration
 * one small piece per call (true while some is left), so a screen can spread it over frames instead of one long first child. */
export const fontBreed = (p: Project): Breed<FontGenome> & { warm: () => boolean } => {
  const defs = glyphDefs(p.charset, p.library), root = masterParams(defaultMaster(p)), all = p.masters.map(masterParams)
  const alnum = new Set(defs.filter((d) => d.unicode !== null && /[A-Za-z0-9]/.test(String.fromCodePoint(d.unicode))).map((d) => d.name))
  const numeric = PARAM_SPECS.filter((s) => !s.options), widest = (s: ParamSpec) => (SPAN[s.key] ?? 1) * (s.max! - s.min!)

  const key = (g: FontGenome) => JSON.stringify([g.shift, g.options, g.held], (_, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v))
  const exam = memo(200, (k) => { const [shift, options, held] = JSON.parse(k); return examine(fontProject(p, { shift, options, held }), alnum) })

  const controls = new Set([...CONTROL, 'd', 'p'])
  const drawn = (params: Params, only: Set<string>) => buildWithParams(bare(p), params, only), plain = once(() => lookOf(drawn(root, controls)))
  /** How far a param moves for a difference to start to show in this font; 0 when nothing in it reads the param. */
  const stepOf = memo(99, (k) => {
    const s = numeric.find((x) => x.key === k)!, key = k as NumericParam, d = 0.05 * (s.max! - s.min!), cap = widest(s) / REACH.mas
    if (!cap || !paramApplies(p.library, root, key)) return cap
    try {
      const seen = distance(plain(), lookOf(drawn({ ...root, [key]: root[key] + (root[key] + d > s.max! ? -d : d) }, controls)))
      return seen > 1e-6 ? Math.min(cap, d / seen) : 0
    } catch {
      return cap
    }
  })
  /** The heights a letter stands on: with it locked they cannot move, or it would leave the line. */
  const linesOf = memo(99, (name) => {
    const only = new Set([name]), extent = (q: Params) => { const [g] = drawn(q, only); return g ? [g.yMin, g.yMax] : [] }, was = extent(root)
    return JSON.stringify(HEIGHTS.filter((k) => extent({ ...root, [k]: root[k] + 10 }).some((v, i) => Math.abs(v - was[i]) > 1)))
  })
  const frozen = (locks: Locks) => {
    const letters = lettersIn(locks), lines = new Set(letters.flatMap((l) => JSON.parse(linesOf(l)) as string[]))
    // a letter keeps its terminals, its serifs and its weight, so the family does too
    return (s: ParamSpec) => locks.has(fontLock.param(s.key)) || locks.has(fontLock.group(s.group)) || (letters.length > 0 && (!!s.options || s.key === 'weight' || lines.has(s.key)))
  }
  const hold = (g: FontGenome, locks: Locks) => Object.fromEntries(lettersIn(locks).filter((l) => defs.some((d) => d.name === l)).map((l) => [l, g.held[l] ?? g.shift]))

  /** On the param's own step, and no farther than the tightest master allows: all of them move together or none does. The weight
   * only keeps the default master in range (the others scale and stop at its ends; a squeezed progression is judged by `accept`). */
  const settle = (s: ParamSpec, v: number) => {
    const k = s.key as NumericParam, bounds = k === 'weight' ? [root] : all
    const lo = Math.max(...bounds.map((q) => s.min! - q[k])), hi = Math.min(...bounds.map((q) => s.max! - q[k]))
    return tidy(Math.min(Math.max(0, hi), Math.max(Math.min(0, lo), Math.round(v / s.step!) * s.step!)))
  }
  const clean = (shift: Shift): Shift => Object.fromEntries(Object.entries(shift).filter(([, v]) => v))
  const warmups = [plain, ...numeric.map((s) => () => stepOf(s.key)), () => exam(key(FONT_ROOT))]
  let warmed = 0

  return {
    warm: () => (warmed < warmups.length && warmups[warmed++](), warmed < warmups.length),
    mutate: (g, level, locks, seed) => {
      const still = frozen(locks), u = draws(seed, PARAM_SPECS.length), options = { ...g.options } as Record<string, unknown>
      PARAM_SPECS.forEach((s, i) => {
        if (!s.options || still(s) || Math.abs(u[i]) <= 1 - FLIP[level]) return
        const now = options[s.key] ?? root[s.key]
        if (paramApplies(p.library, { ...root, ...options }, s.key)) options[s.key] = s.options.find((o) => o !== now)
      })
      const params = { ...root, ...options } as Params, shift = { ...g.shift }
      PARAM_SPECS.forEach((s, i) => {
        const k = s.key as NumericParam
        if (s.options || still(s) || !paramApplies(p.library, params, k)) return
        // cubed: most params barely move and two or three carry the child, so sisters differ in kind and not only in amount
        shift[k] = settle(s, at(shift, k) + u[i] ** 3 * REACH[level] * stepOf(k))
      })
      // the capitals never sink under the x-height (a unicase display has them a few units apart)
      const over = Math.min(...all.map((q) => q.capHeight - q.xHeight)) - CAPITAL.step!
      if (over >= 0 && at(shift, 'xHeight') - at(shift, 'capHeight') > over) {
        if (!still(CAPITAL)) shift.capHeight = settle(CAPITAL, at(shift, 'xHeight') - over)
        else if (!still(XHEIGHT)) shift.xHeight = settle(XHEIGHT, at(shift, 'capHeight') + over)
      }
      // the ascenders go with the capitals, and never end below them where they did not already
      if (stepOf('ascender') && paramApplies(p.library, params, 'ascender')) {
        const room = Math.min(...all.map((q) => Math.max(0, q.ascender - q.capHeight))), low = (k: 'ascender' | 'capHeight') => at(shift, k)
        if (!still(ASCENDER)) shift.ascender = settle(ASCENDER, Math.max(low('ascender') + low('capHeight') - at(g.shift, 'capHeight'), low('capHeight') - room))
        if (!still(CAPITAL)) shift.capHeight = settle(CAPITAL, Math.min(low('capHeight'), low('ascender') + room))
      }
      return { shift: clean(shift), options: Object.fromEntries(Object.entries(options).filter(([k, v]) => v !== root[k as keyof Params])), held: hold(g, locks) }
    },
    // by groups, so a child shows what it took from each: this one's proportions, that one's terminals, sometimes half and half
    cross: (a, b, locks, seed) => {
      const still = frozen(locks), u = draws(seed ^ 0x5bd1e995, GROUPS.length)
      const from = (s: ParamSpec) => { const v = u[GROUPS.indexOf(s.group)]; return still(s) || v < -0.25 ? 0 : v > 0.25 ? 1 : 0.5 }
      return {
        shift: clean(Object.fromEntries(numeric.map((s) => { const k = s.key as NumericParam, t = from(s); return [k, settle(s, at(a.shift, k) * (1 - t) + at(b.shift, k) * t)] }))),
        options: Object.fromEntries(PARAM_SPECS.filter((s) => s.options).flatMap((s) => { const v = (from(s) === 1 ? b : a).options[s.key]; return v === undefined ? [] : [[s.key, v]] })),
        held: hold(a, locks),
      }
    },
    key,
    describe: (g) => exam(key(g)).look(),
    accept: (g, parents) => verdict(exam(key(g)), parents.map((q) => exam(key(q))), Object.keys(g.held)),
  }
}

// ---- the kept child -----------------------------------------------------------------------

const LEVEL_NAME: Record<Level, string> = { menos: 'Menos', media: 'Media', mas: 'Más' }
/** How it was reached: the picks (0-based slots) of each generation, the level that bred it and what was held still. */
export type FontLineage = { generation: number; picks: number[]; level: Level; locks?: readonly string[] }[]

const labelOf = (key: string) => PARAM_SPECS.find((s) => s.key === key)?.label ?? key
/** A lock as the designer reads it: the param's label, the group, or the letter. */
const lockName = (id: string) => (id.startsWith('param:') ? labelOf(id.slice(6)) : id.slice(id.indexOf(':') + 1))

/** An ordinary proposal: every master's changed params and the locked letters' edits in one patch, the lineage in the rationale. */
export const fontProposal = (p: Project, g: FontGenome, lineage: FontLineage) => {
  const patch = fontPatch(p, g), last = lineage.at(-1), m = patch.masters.find((x) => x.id === defaultMaster(p).id) ?? patch.masters[0]
  const steps = lineage.map((l) => `G${l.generation} ${l.picks.map((i) => `#${i + 1}`).join('×')} (${LEVEL_NAME[l.level]})`).join(' → ')
  const changed = Object.entries(m.params).map(([k, v]) => `${labelOf(k)} ${typeof v === 'number' ? tidy(v) : v}`).join(', ')
  const held = Object.keys(g.held), still = (last?.locks ?? []).filter((l) => !l.startsWith('glyph:')).map(lockName)
  return {
    title: `Criadero: generación ${last?.generation ?? 0}, cría #${(last?.picks[0] ?? 0) + 1}`,
    rationale: [
      `Elegida en el Criadero por selección, sin escribir números: ${steps}.`,
      `Cambia la familia entera a la vez: lo mismo en cada master, y el peso en proporción a cada uno (${defaultMaster(p).name}: ${changed || 'nada'}).`,
      held.length ? `Letras fijadas, idénticas a como estaban al fijarlas: ${held.join(' ')} (llevan un delta por glifo que deshace el cambio).` : '',
      still.length ? `Quietos: ${still.join(', ')}.` : '',
      'Ediciones por glifo, kerning, metadatos y features quedan como estaban.',
    ].filter(Boolean).join(' ').slice(0, 2000),
    patch,
  }
}
