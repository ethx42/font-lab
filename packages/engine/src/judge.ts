/**
 * The judge: what a change makes better and what it makes worse, letter by letter. It compares two states of one font and never gives
 * a mark; what was already wrong before the change is not reported. A skin is set aside: what is read is the letter that wears it. `verdict` answers for the Criadero (may this child live?) and
 * `judge` for people and agents (what did this change do?), from the same exam and the same limits.
 */
import type { Glyph } from './build'
import { memo, once } from './cache'
import { type BuiltMaster, type Check, checkCompatibility, checkGeometry, checkMetrics, checkSpacing } from './checks'
import { mapContour } from './geometry'
import { DOCUMENTED_PAIRS, type PerceptFont, counters, heaviestMaster, letterKey, ncc, outlineHash, perceptFont, rasterize, silhouette } from './perception'
import { DOTLESS, type Master, type Project, bare, buildMaster, defaultMaster, defsOf, glyphDefs } from './project'

/** Thickness of the first stroke met from the left, low in the letter, and of the first met from above, at its middle (units). */
export const strokes = (g: Glyph): [number, number] => {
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
/** Each lowercase letter's ink against the average one, inside `top`. */
const tonesOf = (glyphs: Glyph[], top: number) => {
  const colour = densities(glyphs, top), mean = meanOf([...colour.values()])
  return new Map([...colour].map(([n, v]) => [n, mean ? v / mean : 1]))
}
/** Share of the letter's box in ink. */
const inkOf = (g: Glyph) => {
  const scale = 0.05, w = Math.max(1, Math.ceil((g.xMax - g.xMin) * scale)), h = Math.max(1, Math.ceil((g.yMax - g.yMin) * scale))
  return rasterize(g.contours, { x0: g.xMin, y1: g.yMax, scale, w, h }).reduce((a, b) => a + b, 0) / (w * h)
}
type Counter = { n: number; v: number; ink: number }
/** As `Counter`, with the counters and the ink as shares of the letter's box: a narrower letter has less of both. */
type Holes = { v: number; area: number; inked: number }
const meanOf = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / (xs.length || 1)

/** One font measured on the letters and figures of every master. */
export const examine = (p: Project, names: Set<string>, draw = (master: Master) => buildMaster(bare(p), master, names)) => {
  let failed = ''
  const built: BuiltMaster[] = p.masters.map((master) => {
    try {
      return { master, glyphs: draw(master), kern: [] }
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
    built,
    regular,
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
    // the body the ink agrees on: a unicase family has no x-height of its own
    tones: once(() => tonesOf(regular.glyphs, font().xBand[1])),
  }
}
const spread = (tones: Map<string, number>) => Math.sqrt(meanOf([...tones.values()].map((v) => (v - 1) ** 2)))
const uneven = (x: Exam) => spread(x.tones())
type Exam = ReturnType<typeof examine>

/** Why a child is worse than its parents, or null. Being unusual is not a reason. Cheapest questions first. */
export const verdict = (x: Exam, parents: Exam[], held: string[]) => {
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

// ---- what a change did --------------------------------------------------------------------

export type FindingKind = 'alike' | 'counter' | 'colour' | 'uneven' | 'step' | 'broken'
/** One thing a change made better or worse. The words are written once, here: the dashboard and the tools show the same. */
export type Finding = {
  /** the same thing keeps its id from one comparison to the next: `alike:I/T` */
  id: string
  kind: FindingKind
  change: 'worse' | 'better'
  text: string
  /** the letters it is about, as typed: two for a likeness ("rn", "m"), one for a letter, none for the family */
  letters: string[]
  /** said of many at once: each of them, the clearest first */
  each?: Pick<Finding, 'id' | 'kind' | 'letters' | 'to'>[]
  /** glyph names among them that the change drew again: the ones to look at first */
  glyphs: string[]
  /** where it shows most: master id and text size (px) */
  master?: string
  size?: number
  /** the measure before and after; higher is always worse */
  from: number
  to: number
}

/** Below these a change is noise, whatever the letter (calibrated with scripts/juez.ts). `near`: a pair less alike than this is no news;
 * `sharp`: nor is one that stops being alike as soon as it is seen clearly (3 and I in a heavy condensed are two blots of one size). */
export const NOTICE = { near: 0.88, sharp: 0.79, rise: 0.04, tone: LIMITS.held, uneven: 0.04, light: 0.12, step: 0.03 }
/** Text sizes a likeness has to hold at, and the sizes of a counter: each falls on a raster grid of its own. */
const SIZES = [10, 12, 16], HOLES = [20, 24, 30]
/** How far (share of the em) two letters may slide to meet. A likeness that grows must grow with room to slide too: otherwise all that
 * changed is that a narrower letter now lines up. */
const SLIDE = 0.04, ROOM = 0.08
/** Size (px) at which a letter is seen clearly. */
const CLEAR = 48
/** Letters with a counter of their own; what serifs close off in a k is not one. */
const HOLED = new Set('abdegopqABDOPQR04689')
/** Runs read as one letter, beside the documented ones. */
const RUNS = [...DOCUMENTED_PAIRS.filter((p) => p.a.length > 1 || p.b.length > 1).map((p) => [p.a, p.b]), ['ri', 'n'], ['rl', 'd'], ['vv', 'w'], ['li', 'h'], ['rli', 'rti']]
/** Letters people do take for one another, whatever they look like up close. */
const KNOWN = new Set([...DOCUMENTED_PAIRS.map((p) => [p.a, p.b]), ...PAIRS].flatMap(([a, b]) => [`${a} ${b}`, `${b} ${a}`]))
const ALNUM = /^[A-Za-z0-9]$/

/** The letters and figures the judge looks at. */
const alnumOf = (p: Project) => new Set(glyphDefs(p.charset, p.library).filter((d) => d.unicode !== null && ALNUM.test(String.fromCodePoint(d.unicode))).map((d) => d.name))

/** One master as the judge reads it; every measure is made once, when it is asked for. */
const view = (p: Project, b: BuiltMaster) => {
  const { xHeight, capHeight } = b.master.params
  // only the designer's own pairs: the automatic ones need the whole family, and follow the shapes the judge already compares
  const kern = Object.entries(p.kerning.manual).map(([k, value]) => { const [left, right] = k.split(' '); return { left, right, value } })
  const font: PerceptFont = perceptFont(b.glyphs, { kern, defs: glyphDefs(p.charset, p.library), xHeight, capHeight })
  const seen = memo(4000, (k) => { const [size, text] = k.split(' '); return silhouette(font, text, +size) })
  return {
    master: b.master, font,
    has: (text: string) => [...text].every((c) => font.byChar.get(c)?.contours.length),
    alike: (a: string, b: string, size: number, slide = SLIDE) => ncc(seen(`${size} ${a}`), seen(`${size} ${b}`), slide).score,
    drawn: memo(99, (ch) => outlineHash([font.byChar.get(ch)!], false)),
    /** the letter wherever it stands: a new margin does not change it */
    shape: memo(99, (ch) => { const g = font.byChar.get(ch)!; return outlineHash([{ ...g, advance: 0, contours: g.contours.map((c) => mapContour(c, (q) => ({ x: q.x - g.xMin, y: q.y }))) }], false) }),
    /** its counters at `size`: how light the darkest stays, and how much paper and ink there is */
    holes: memo(500, (k) => { const [size, ch] = k.split(' '), g = font.byChar.get(ch)!, found = counters(g, +size); return { v: Math.min(1, ...found.map((c) => c.lightest)), area: found.reduce((sum, c) => sum + c.area, 0) / ((g.xMax - g.xMin) * (g.yMax - g.yMin)), inked: inkOf(g) } satisfies Holes }),
    /** the designer's own kerning inside a run */
    gaps: (text: string) => [...text].slice(1).map((c, i) => font.kern(font.byChar.get([...text][i])!.name, font.byChar.get(c)!.name)).join(),
    tones: once(() => tonesOf(b.glyphs, font.xBand[1])),
  }
}
type View = ReturnType<typeof view>

/** What every letter is drawn from, the letters' own edits aside. */
const groundOf = ({ id: _i, rev: _r, meta: _m, brief: _b, updatedAt: _u, instances: _n, kerning: _k, features: _f, glyphEdits: _g, accepted: _a, ...rest }: Project) => JSON.stringify(rest)
/** Draws a state of the font taking from `like` every letter that did not change: one letter edited costs one letter. */
const drawFrom = (p: Project, names: Set<string>, like: Reading) => {
  if (like.exam.failed || like.ground() !== groundOf(p)) return undefined
  const was = like.project.glyphEdits, touched = new Set([...new Set([...Object.keys(was), ...Object.keys(p.glyphEdits)])].filter((n) => was[n] !== p.glyphEdits[n] && JSON.stringify(was[n]) !== JSON.stringify(p.glyphEdits[n])))
  // an empty canvas has the letters its edits bring: which ones there are is read from the project, never from the last state
  const had = new Set(like.exam.built[0]?.glyphs.map((g) => g.name)), here = defsOf(p).filter((d) => names.has(d.name))
  const fresh = new Set(here.filter((d) => !had.has(d.name) || touched.has(d.name) || touched.has(d.base ?? '') || touched.has(DOTLESS[d.name] ?? '')).map((d) => d.name))
  return (master: Master) => {
    const now = new Map((fresh.size ? buildMaster(p, master, fresh) : []).map((g) => [g.name, g]))
    const was = new Map(like.exam.built.find((b) => b.master.id === master.id)!.glyphs.map((g) => [g.name, g]))
    return here.flatMap((d) => now.get(d.name) ?? was.get(d.name) ?? [])
  }
}
/** One state of a font, measured as far as it was asked. Keep it to compare the next change against the same state. `like`: another
 * state of the same font, whose unchanged letters are not drawn again. */
export const readFont = (dressed: Project, like?: Reading): Reading => {
  const p = bare(dressed)
  // the file has to hold for what the designer touched too, letter or not
  const letters = alnumOf(p), names = new Set([...letters, ...Object.keys(p.glyphEdits)]), exam = examine(p, names, like && drawFrom(p, names, like)), at = memo(20, (id) => { const b = exam.built.find((x) => x.master.id === id); return b ? view(p, { ...b, glyphs: b.glyphs.filter((g) => letters.has(g.name)) }) : null })
  const regular = defaultMaster(p), heavy = heaviestMaster(p)
  return { project: p, exam, ground: once(() => groundOf(p)), at, views: () => [...new Set([regular.id, heavy.id])].map((id) => at(id)!) }
}
export type Reading = { project: Project; exam: Exam; ground: () => string; at: (master: string) => View | null; views: () => View[] }

export const nameOf = (t: string) => (t.length > 1 ? `«${t}»` : /\d/.test(t) ? `el ${t}` : `la ${t}`)
export const sentence = (t: string) => t[0].toUpperCase() + t.slice(1)
export const and = (a: string, b: string) => `${a} ${/^«?i/i.test(b) ? 'e' : 'y'} ${b}`

type Seen = Omit<Finding, 'text'> & { say: (where: string) => string }

/** Pairs and runs whose likeness moved the same way at every size, by more than a pixel's worth. */
const likeness = (a: View, b: View, changed: Set<string>): Seen[] => {
  const redrawn = new Set([...changed].filter((c) => a.shape(c) !== b.shape(c)))
  // one of each drawing of a letter: a unicase draws a and A the same
  const chars = [...new Map([...b.font.byChar.keys()].filter((c) => ALNUM.test(c) && a.has(c) && b.has(c)).sort().reverse().map((c) => [`${letterKey(c)} ${b.drawn(c)}`, c])).values()].sort()
  const pairs = chars.flatMap((x, i) => chars.slice(i + 1).filter((y) => letterKey(x) !== letterKey(y)).map((y) => [x, y]))
  return [...pairs, ...RUNS.filter((r) => r.every((t) => a.has(t) && b.has(t)))].flatMap(([x, y]): Seen[] => {
    // one letter against another is a matter of drawing; in a run the space between counts too
    const kerned = [x, y].filter((t) => t.length > 1 && a.gaps(t) !== b.gaps(t))
    if (!kerned.length && ![...x, ...y].some((c) => (x.length + y.length > 2 ? changed : redrawn).has(c))) return []
    let least = Infinity, best = { size: 0, by: 0, from: 0, to: 0 }, dir = 0
    for (const size of SIZES) {
      const from = a.alike(x, y, size), to = b.alike(x, y, size), by = Math.abs(to - from)
      if (dir && Math.sign(to - from) !== dir) return []
      dir = Math.sign(to - from)
      least = Math.min(least, by)
      if (least < NOTICE.rise) return []
      if (by > best.by) best = { size, by, from, to }
    }
    if (Math.max(best.from, best.to) < NOTICE.near || (!KNOWN.has(`${x} ${y}`) && (dir > 0 ? b : a).alike(x, y, CLEAR, ROOM) < NOTICE.sharp)) return []
    const worse = dir > 0
    // good news only of letters that people take for one another, or that were nearly the same
    if (!worse && x.length + y.length === 2 && !KNOWN.has(`${x} ${y}`) && best.from < LIMITS.alike) return []
    if (worse && b.alike(x, y, best.size, ROOM) - a.alike(x, y, best.size, ROOM) < NOTICE.rise / 2) return []
    return [{ id: `alike:${x}/${y}`, kind: 'alike', change: worse ? 'worse' : 'better', letters: [x, y], glyphs: [...new Set(kerned.join(''))], master: b.master.id, size: best.size, from: best.from, to: best.to, say: (where) => `${sentence(and(nameOf(x), nameOf(y)))} se parecen ${worse ? 'más' : 'menos'}${where}.` }]
  })
}

/** Counters that fill in, or open again. */
const holes = (a: View, b: View, changed: Set<string>): Seen[] =>
  [...changed].filter((c) => HOLED.has(c) && a.has(c) && b.has(c)).flatMap((c): Seen[] => {
    const seen = HOLES.map((size) => ({ size, x: a.holes(`${size} ${c}`), y: b.holes(`${size} ${c}`) }))
    // a counter that fills in turns to ink; one that opens to the outside is no counter either, and nothing filled in
    const shut = (x: Holes, y: Holes) => (y.area < 0.4 * x.area && y.inked - x.inked > 0.5 * (x.area - y.area)) || (y.v < LIMITS.shut && y.v < x.v - NOTICE.light && y.inked > x.inked)
    const worse = seen.every(({ x, y }) => shut(x, y)), better = seen.every(({ x, y }) => shut(y, x))
    if (!worse && !better) return []
    const at = seen[0], dark = (k: Holes, o: Holes) => (k.area < 0.4 * o.area ? 1 : 1 - k.v)
    return [{ id: `counter:${c}`, kind: 'counter', change: worse ? 'worse' : 'better', letters: [c], glyphs: [], master: b.master.id, size: at.size, from: dark(at.x, at.y), to: dark(at.y, at.x), say: (where) => `El hueco ${`de ${nameOf(c)}`.replace('de el ', 'del ')} se ${worse ? 'cierra' : 'abre'}${where}.` }]
  })

/** The tones of the letters both states have, each state against its own average of them: a letter added is not a change of colour. */
const shared = (a: Map<string, number>, b: Map<string, number>) => {
  const both = [...a.keys()].filter((k) => b.has(k)), over = (t: Map<string, number>) => { const mean = meanOf(both.map((k) => t.get(k)!)) || 1; return new Map(both.map((k) => [k, t.get(k)! / mean])) }
  return [over(a), over(b)]
}
/** Lowercase letters that leave the colour of the line, or come back to it. */
const colour = (a: View, b: View, changed: Set<string>): Seen[] => {
  const [was, now] = shared(a.tones(), b.tones())
  return [...now].flatMap(([c, to]): Seen[] => {
    const from = was.get(c)
    if (from === undefined || !changed.has(c) || Math.abs(to / from - 1) <= NOTICE.tone) return []
    const off = Math.abs(from - 1), is = Math.abs(to - 1), worse = is > off
    if (Math.max(off, is) < NOTICE.tone || Math.abs(is - off) < NOTICE.tone / 2) return []
    return [{ id: `colour:${c}`, kind: 'colour', change: worse ? 'worse' : 'better', letters: [c], glyphs: [], master: b.master.id, from: off, to: is, say: (where) => `${sentence(nameOf(c))} ${worse ? (to > 1 ? 'queda más oscura que las demás' : 'queda más clara que las demás') : 'se acerca al gris de las demás'}${where}.` }]
  })
}

/** How much bolder each weight is than the one before it on the weight axis alone: a stencil or a grown cut is no weight. */
const weights = ({ project: p, exam }: Reading) => {
  const at = (m: Master, tag: string) => m.location[tag] ?? p.axes.find((a) => a.tag === tag)?.default ?? 0, home = defaultMaster(p)
  const line = exam.built.filter((b) => p.axes.every((a) => a.tag === 'wght' || at(b.master, a.tag) === at(home, a.tag))).sort((a, b) => at(a.master, 'wght') - at(b.master, 'wght'))
  const stem = (b: BuiltMaster) => { const g = ['H', 'n'].map((n) => b.glyphs.find((x) => x.name === n && x.contours.length)).find(Boolean); return g ? strokes(g)[0] : NaN }
  return p.axes.some((a) => a.tag === 'wght') ? line.slice(1).map((b, i) => ({ id: `${line[i].master.id}/${b.master.id}`, names: and(line[i].master.name, b.master.name), step: Math.log(stem(b) / stem(line[i])) })) : []
}

const BROKEN: [RegExp, string, string][] = [
  [/^build/, 'Hay letras que ya no se pueden dibujar', 'Las letras vuelven a dibujarse'],
  [/^compat/, 'Los pesos dejan de interpolar', 'Los pesos vuelven a interpolar'],
  [/^metrics.ascender/, 'Las mayúsculas quedan más altas que las ascendentes', 'Las ascendentes vuelven a pasar de las mayúsculas'],
  [/^metrics.xheight/, 'La altura de x alcanza a las mayúsculas', 'La altura de x vuelve a quedar bajo las mayúsculas'],
  [/^metrics/, 'Las descendentes suben de la línea', 'Las descendentes vuelven a bajar de la línea'],
  [/^spacing/, 'Hay letras sin ancho', 'Las letras recuperan su ancho'],
  [/./, 'Hay trazos rotos', 'Los trazos rotos se arreglan'],
]
/** The whole family: what the file cannot carry, weights that come together, a line that turns uneven. */
const family = (x: Reading, y: Reading, reads: boolean): Seen[] => {
  // a unicase has both heights a few units apart from the start: which one is above means nothing there
  const body = defaultMaster(x.project).params, unicase = body.xHeight > 0.95 * body.capHeight
  const flaws = (r: Reading) => (r.exam.failed ? [r.exam.failed] : [...r.exam.broken(), ...r.exam.split(), ...r.exam.lines()].filter((f) => !unicase || !f.startsWith('metrics.xheight'))), [was, is] = [flaws(x), flaws(y)]
  const whole = (kind: FindingKind, change: 'worse' | 'better', from: number, to: number, text: string, id: string = kind): Seen => ({ id, kind, change, letters: [], glyphs: [], from, to, say: () => text })
  const file = BROKEN.flatMap(([re, gone, back], i): Seen[] => {
    const mine = (fs: string[]) => fs.filter((f) => BROKEN.findIndex(([r]) => r.test(f)) === i), [a, b] = [mine(was), mine(is)], added = b.filter((f) => !a.includes(f)), out = a.filter((f) => !b.includes(f))
    const which = (fs: string[]) => { const names = [...new Set(fs.map((f) => f.split(' ').slice(1).join(' ')))].filter((n) => n && !/^build/.test(fs[0])); return names.length ? `: ${names.slice(0, 6).join(', ')}${names.length > 6 ? '…' : ''}` : '' }
    if (added.length) return [whole('broken', 'worse', a.length, b.length, `${gone}${which(added)}.`, `broken:${re.source.replace(/\W/g, '')}`)]
    return out.length ? [whole('broken', 'better', a.length, b.length, `${back}${which(out)}.`, `broken:${re.source.replace(/\W/g, '')}`)] : []
  })
  if (x.exam.failed || y.exam.failed) return file
  const inked = (r: Reading) => new Map(r.views()[0].font.glyphs.map((g) => [g.name, g.contours.length > 0])), [i0, i1] = [inked(x), inked(y)]
  const [lost, found] = [[...i1].filter(([n, is]) => !is && i0.get(n)), [...i1].filter(([n, is]) => is && i0.get(n) === false)].map((l) => l.map(([n]) => n))
  if (lost.length) file.push(whole('broken', 'worse', 0, lost.length, `Se queda${lost.length > 1 ? 'n' : ''} sin dibujo: ${lost.slice(0, 6).join(', ')}${lost.length > 6 ? '…' : ''}.`, 'broken:lost'))
  if (found.length) file.push(whole('broken', 'better', found.length, 0, `Recupera${found.length > 1 ? 'n' : ''} su dibujo: ${found.slice(0, 6).join(', ')}${found.length > 6 ? '…' : ''}.`, 'broken:lost'))
  const steps = weights(y).flatMap((w): Seen[] => {
    const was = weights(x).find((o) => o.id === w.id)?.step, near = was !== undefined && w.step < LIMITS.step && w.step < was - NOTICE.step
    if (was === undefined || (!near && !(was < LIMITS.step && w.step > was + NOTICE.step))) return []
    return [whole('step', near ? 'worse' : 'better', -was, -w.step, near ? `${w.names} quedan casi con el mismo grosor.` : `${w.names} se distinguen mejor por su grosor.`, `step:${w.id}`)]
  })
  const [t0, t1] = shared(x.exam.tones(), y.exam.tones()), [u0, u1] = [spread(t0), spread(t1)]
  const line = reads && Math.max(u0, u1) > LIMITS.uneven && Math.abs(u1 - u0) > NOTICE.uneven ? [whole('uneven', u1 > u0 ? 'worse' : 'better', u0, u1, u1 > u0 ? 'El gris del texto queda más desigual: unas minúsculas pesan más que otras.' : 'El gris del texto queda más parejo.')] : []
  return [...file, ...steps, ...line]
}

/** More than this many letters of one kind and the change is the family's, not theirs: it is said once, with the worst of them. */
const MANY: Partial<Record<FindingKind, number>> = { alike: 8, counter: 4, colour: 4 }
const gather = (fs: Finding[]): Finding[] => {
  if (!fs.length || fs.length <= (MANY[fs[0].kind] ?? Infinity)) return fs
  const { kind, change, master } = fs[0], worse = change === 'worse', top = fs.slice(0, 3), names = top.map((f) => f.letters.join('/'))
  const what = kind === 'alike' ? `${fs.length} pares de letras se parecen ${worse ? 'más' : 'menos'}` : kind === 'counter' ? `Se ${worse ? 'cierran' : 'abren'} los huecos de ${fs.length} letras` : `${fs.length} minúsculas ${worse ? 'se apartan del' : 'se acercan al'} gris de las demás`
  return [{ id: `${kind}:familia`, kind, change, master, letters: [], each: fs.map(({ id, kind, letters, to }) => ({ id, kind, letters, to })), glyphs: [...new Set(top.flatMap((f) => f.glyphs))], from: 0, to: fs.length, text: `${what}. ${worse ? 'Las que más' : 'Sobre todo'}: ${names.join(', ')}.` }]
}

const KINDS: FindingKind[] = ['broken', 'alike', 'counter', 'colour', 'uneven', 'step']

/** What changed for better and for worse from one state to the other, worst first. Empty when nothing worth saying did.
 * An experimental typeface is only told about its file and its weights, never about reading. */
export const judge = (before: Reading, after: Reading): Finding[] => {
  const reads = after.project.brief.intent !== 'experimental', out: Finding[] = []
  const say = (seen: Seen[], many: boolean, drawn: Set<string>) => {
    for (const id of new Set(seen.map((f) => f.id))) {
      const same = seen.filter((f) => f.id === id), worse = same.filter((f) => f.change === 'worse'), { say: words, ...top } = (worse.length ? worse : same).reduce((p, q) => (Math.abs(q.to - q.from) > Math.abs(p.to - p.from) ? q : p))
      const all = same.length > 1 ? ', sobre todo' : '', master = after.project.masters.find((m) => m.id === top.master)?.name
      const where = `${top.size || (many && master) ? all : ''}${top.size ? ` a ${top.size} px` : ''}${many && master ? ` en ${master}` : ''}`
      const chars = [...new Set(top.letters.flatMap((t) => [...t]))].filter((c) => drawn.has(c) || top.glyphs.includes(c))
      out.push({ ...top, glyphs: chars.flatMap((c) => after.views()[0].font.byChar.get(c)?.name ?? []), text: words(where) })
    }
  }
  const whole = family(before, after, reads)
  if (reads && !before.exam.failed && !after.exam.failed) {
    const ys = after.views(), drawn = new Set<string>()
    const seen = ys.flatMap((b) => {
      // a weight that was not there has no before
      const a = before.at(b.master.id)
      if (!a) return []
      const changed = new Set([...b.font.byChar.keys()].filter((c) => ALNUM.test(c) && a.has(c) && b.has(c) && a.drawn(c) !== b.drawn(c)))
      changed.forEach((c) => drawn.add(c))
      return [...likeness(a, b, changed), ...holes(a, b, changed), ...colour(a, b, changed)]
    })
    say(seen, ys.length > 1, drawn)
  }
  say(whole, false, new Set())
  // the likeness a reader meets first: the known pairs, then the closest
  const weight = (f: Finding) => (f.kind === 'alike' ? Math.max(f.from, f.to) + (KNOWN.has(f.letters.join(' ')) ? 1 : 0) : Math.abs(f.to - f.from))
  out.sort((a, b) => weight(b) - weight(a))
  return (['worse', 'better'] as const).flatMap((change) => KINDS.flatMap((kind) => gather(out.filter((f) => f.change === change && f.kind === kind))))
}
