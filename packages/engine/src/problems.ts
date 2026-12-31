import { type Drawing, type Frame, MAX_PATH, type Retouch, contourPoints, drawingProblem, parsePath, pathContours, signature } from './drawing'
import { glyphCodepoints } from './glyphs/types'
import { OWN_NAME } from './own-glyphs'
import { PARAM_SPECS, type Params } from './params'
import { type Skin, isSkin, skinDef } from './skin'
import { DOTLESS, type GlyphEdit, type Project, bare, buildMaster, glyphDefs, masterParams, masterThere, strayTag, hasPlaces, placed, type Instance, type Master } from './project'

/** Lowest and highest a value may be. */
export type Range = readonly [number, number]

/** What one letter may hold: room for the busiest library (Espina: 100 contours and 6,000 points in a letter), bounded for anyone else. */
export const DRAWING_LIMITS = {
  /** characters of one path, and of every drawing of a project together */
  path: MAX_PATH, chars: 8_000_000,
  contours: 400, points: 8000, strokes: 64, pens: 1000, moves: 8000, nudges: 2000, signature: 20_000,
  coord: [-20_000, 20_000], advance: [0, 20_000], side: [-5000, 5000], pen: [0.05, 8], slant: [-60, 60], spacing: [0, 20],
} as const satisfies Record<string, number | Range>
/** The knobs a skeleton was drawn with; heights divide, so none may be zero. */
export const FRAME_LIMITS: Record<keyof Frame, Range> = {
  xHeight: [50, 3000], capHeight: [50, 3000], ascender: [50, 3000], descender: [-3000, -1], width: [0.05, 10], weight: [1, 1000], slant: DRAWING_LIMITS.slant, spacing: DRAWING_LIMITS.spacing,
}

/** Past the slider by its whole length, but never to where a letter has no body. */
const PAST: Partial<Record<string, Range>> = { weight: [1, 400], width: [0.2, 3], descender: [-600, 0], joinThin: [0.05, 2], serifWeight: [0, 3], spacing: [0, 4] }
/** Lengths of growth: below 0 by what the editor lets one letter take off, no more (a whip much shorter than none takes minutes to draw). */
const GROWTH = ['grow', 'taper', 'swell', 'branch', 'web', 'drip', 'hook', 'engrave', 'chaos']
const tidy = (v: number) => Number(v.toFixed(4))
/**
 * How far each numeric param may go in a stored project, per-glyph deltas included. Wider than its slider, since the lab lets the
 * designer type past it (Órbita has an x-height of 690, Espina hooks of 1.25).
 */
export const PARAM_LIMITS: ReadonlyMap<string, Range> = new Map<string, Range>([
  ...PARAM_SPECS.filter((s) => !s.options).map((s): [string, Range] => [s.key, PAST[s.key] ?? (GROWTH.includes(s.key) ? [-0.3, 2] : [tidy(2 * s.min! - s.max!), tidy(2 * s.max! - s.min!)])]),
  // read by the organic library and not among the knobs (see `Spikes`)
  ...['field', 'fieldReach', 'noise'].map((k): [string, Range] => [k, [0, 2]]),
])
const OPTIONS = new Map(PARAM_SPECS.flatMap((s) => (s.options ? [[s.key as string, s.options] as const] : [])))

const fits = (v: unknown, [lo, hi]: Range) => typeof v === 'number' && v >= lo && v <= hi
const shown = (v: unknown) => (typeof v === 'number' ? String(tidy(v)) : JSON.stringify(v)?.slice(0, 40))
const off = (what: string, v: unknown, r: Range) => (fits(v, r) ? null : `${what} is ${shown(v)}, out of range (${r[0]} to ${r[1]})`)
const first = <T, R>(xs: readonly T[], f: (x: T, i: number) => R | null) => { for (let i = 0; i < xs.length; i++) { const why = f(xs[i], i); if (why) return why } return null }

/** Why no letter can be drawn with these params. A key nobody here reads is let through: a library may keep its own. */
const knobsProblem = (params: Params): string | null => {
  const why = first(Object.entries(params), ([k, v]) => {
    const range = PARAM_LIMITS.get(k), options = OPTIONS.get(k)
    return range ? off(k, v, range) : options && !options.includes(v as string) ? `${k} is ${shown(v)}, not one of ${options.join(', ')}` : null
  })
  if (why) return why
  const seed = params.species && params.species.seed
  if (params.species !== undefined && !(Number.isInteger(seed) && fits(seed, [0, 2 ** 31 - 1]))) return `species.seed is ${shown(seed)}, not a whole number from 0 to ${2 ** 31 - 1}`
  return params.mix !== undefined && !Object.values(Object(params.mix)).every((w) => fits(w, [0, 1])) ? 'mix must hold shares from 0 to 1' : null
}
const deltasProblem = (params: Params, deltas: GlyphEdit['paramDeltas'] = {}) =>
  first(Object.entries(deltas), ([k, d]) => { const range = PARAM_LIMITS.get(k), v = (params[k as keyof Params] as number) + d; return range && !fits(v, range) ? `takes ${k} to ${shown(v)} (delta ${shown(d)}), out of range (${range[0]} to ${range[1]})` : null })

/** Why the letters of `p` cannot be drawn with these params, their own deltas included. */
export const paramsProblem = (p: Project, params: Params, who: string): string | null => {
  const why = knobsProblem(params) ?? first(Object.entries(p.glyphEdits), ([name, e]) => { const w = deltasProblem(params, e.paramDeltas); return w && `glyph "${name}" ${w}` })
  return why && `${who}: ${why}`
}

const L = DRAWING_LIMITS
const pathsOf = (dr: Drawing) => (dr.kind === 'strokes' ? dr.strokes.map((s) => s.d) : Object.values(dr.masters).map((l) => l.d))
const drawnProblem = (dr: Drawing, masters: string[]): string | null => {
  const long = pathsOf(dr).some((d) => d.length > L.path) ? `a path has more than ${L.path} characters` : null
  if (long) return long
  if (dr.kind === 'strokes')
    return (dr.strokes.length > L.strokes ? `more than ${L.strokes} strokes` : null) ?? drawingProblem(dr, masters)
      ?? first(Object.entries(FRAME_LIMITS), ([k, r]) => off(`the ${k} it was drawn with`, dr.ref[k as keyof Frame], r)) ?? off('its left side', dr.lsb, L.side) ?? off('its right side', dr.rsb, L.side)
      ?? first(dr.strokes, (s, i) => (parsePath(s.d)[0].segs.length > L.points / 3 ? `stroke ${i} has too many points` : (s.ws?.length ?? 0) > L.pens ? `stroke ${i} has more than ${L.pens} pen widths` : first(s.ws ?? [], (w) => off(`the pen of stroke ${i}`, w, L.pen))))
  return drawingProblem(dr, masters) ?? first(Object.entries(dr.masters), ([id, l]) => {
    const cs = pathContours(l.d)
    return cs.length > L.contours ? `more than ${L.contours} contours`
      : cs.reduce((n, c) => n + contourPoints(c).length, 0) > L.points ? `more than ${L.points} points on one master`
      : off(`the advance on "${id}"`, l.adv, L.advance) ?? (l.slant === undefined ? null : off(`the slant on "${id}"`, l.slant, L.slant)) ?? (l.spacing === undefined ? null : off(`the spacing on "${id}"`, l.spacing, L.spacing))
  })
}
const SEED: Range = [0, 2 ** 32 - 1]
const retouchProblem = ({ sig, moves }: Retouch) =>
  sig.length > L.signature ? 'too many points to retouch' : moves.length > L.moves ? `more than ${L.moves} moved points` : first(moves, ([, , dx, dy]) => off('a moved point', dx, L.coord) ?? off('a moved point', dy, L.coord))

/** The dotless i and j take the contours of the drawn letter: when it keeps one structure, so must they. */
const dotlessProblem = (p: Project, name: string): string | null => {
  const only = new Set([name, ...Object.keys(DOTLESS).filter((n) => DOTLESS[n] === name && !p.glyphEdits[n]?.drawing)])
  if (only.size < 2) return null
  const built = p.masters.map((m) => new Map(buildMaster(bare(p), m, only).map((g) => [g.name, signature(g.contours)]))), odd = [...built[0].keys()].filter((n) => built.some((b) => b.get(n) !== built[0].get(n)))
  return odd.length && !odd.includes(name) ? `"${odd[0]}", which takes its drawing, comes out with a different structure on some master` : null
}

/** Why one letter cannot be stored as it is edited; null when it can. Cheap: it reads only that letter, and paths are parsed once. */
export const letterProblem = (p: Project, name: string): string | null => {
  const e = p.glyphEdits[name]
  if (!e) return null
  return (e.drawing ? drawnProblem(e.drawing, p.masters.map((m) => m.id)) : null) ?? (e.retouch ? retouchProblem(e.retouch) : null)
    ?? (e.lsb === undefined ? null : off('lsb', e.lsb, L.side)) ?? (e.rsb === undefined ? null : off('rsb', e.rsb, L.side))
    ?? ((e.nudges?.length ?? 0) > L.nudges ? `more than ${L.nudges} moved nodes` : first(e.nudges ?? [], (n) => off('a moved node', n.dx, L.side) ?? off('a moved node', n.dy, L.side)))
    ?? (e.paramDeltas ? first(p.masters, (m) => { const why = deltasProblem(masterParams(m), e.paramDeltas); return why && `${why} on master "${m.id}"` }) : null)
    ?? (e.drawing ? dotlessProblem(p, name) : null)
}

/** Why the project cannot wear this skin. A knob it does not have is let through: nobody reads it. */
export const skinProblem = ({ id, seed, knobs }: Skin): string | null =>
  !isSkin(id) ? `skin ${shown(id)} is not in this lab`
  : !(Number.isInteger(seed) && fits(seed, SEED)) ? `the seed of the skin is ${shown(seed)}, not a whole number from 0 to ${SEED[1]}`
  : first(Object.entries(knobs), ([k, v]) => { const own = skinDef(id).knobs, s = Object.hasOwn(own, k) && own[k]; return s ? off(`the knob ${k} of the skin`, v, [s.min, s.max]) : null })

/** A `name` is left out only by a file edited by hand: the door takes no such project, but a release says its places as it reads them. */
type OnAxis = { tag: string; name?: string }
/** Whose place: the English names a master by its id and an instance by its name, which is what tells one from another in the document. */
type Placed = { kind: 'master'; id: string; name?: string } | { kind: 'instance'; name?: string }
/** Why a place is not whole, for whoever words it. `axis`: the one it has no number for; `stray`: what it names and is no axis; `other`: the master that stands at its default. */
export type PlaceNote =
  | { code: 'place-missing'; data: Placed & { axis: OnAxis } }
  | { code: 'place-unknown-axis'; data: Placed & { axis: OnAxis; stray: string } }
  | { code: 'place-taken'; data: Placed & { axis: OnAxis; other: { id: string; name?: string } } }

/** What kept `wholePlaces` from completing a place. `there`: the master that already stands at its default. */
const placeNote = (p: Project, who: Placed, at: Record<string, number>, there?: Master): PlaceNote | null => {
  const lacks = p.axes.find((a) => typeof at[a.tag] !== 'number'), stray = strayTag(p.axes, at)
  if (!lacks) return null
  const axis = { tag: lacks.tag, name: lacks.name }
  return stray !== undefined ? { code: 'place-unknown-axis', data: { ...who, axis, stray } }
    : there ? { code: 'place-taken', data: { ...who, axis, other: { id: there.id, name: there.name } } }
    : { code: 'place-missing', data: { ...who, axis } }
}
const whoIs = (who: Placed) => (who.kind === 'master' ? `master "${who.id}"` : `instance "${who.name}"`)
/** The same in English, for the door and for agents. */
export const sayPlace = (note: PlaceNote): string => {
  const who = whoIs(note.data), { tag } = note.data.axis
  switch (note.code) {
    case 'place-missing': return `${who} has no place on the axis ${tag}`
    case 'place-unknown-axis': return `${who} has no place on the axis ${tag}, and it names ${note.data.stray}, which is no axis of this typeface`
    case 'place-taken': return `${who} has no place on the axis ${tag}, and at the default it would stand where master "${note.data.other.id}" does`
  }
}

const theMaster = (m: Master): Placed => ({ kind: 'master', id: m.id, name: m.name })
const ofMaster = (p: Project, m: Master) => placeNote(p, theMaster(m), m.location, masterThere(p, m))
const ofInstance = (p: Project, i: Instance) => placeNote(p, { kind: 'instance', name: i.name }, i.location)
const said = (note: PlaceNote | null) => note && sayPlace(note)
/**
 * Why some place is not known, of a master or of an instance, and nothing else about the project.
 * It reads what nobody has checked yet, as `wholePlaces` does: with no places to read it has nothing to say.
 */
export const placesProblem = (p: Project): PlaceNote | null =>
  !hasPlaces(p) ? null : first(p.masters, (m) => ofMaster(p, m)) ?? (placed(p.instances) ? first(p.instances, (i) => ofInstance(p, i)) : null)

/** Why this project cannot be stored or drawn, before anything is built from it, and the part of it that does not fit, as its file names it; null when it can. */
export const projectFault = (p: Project): { field: string; why: string } | null => {
  const at = (field: string, why: string | null | undefined) => (why ? { field, why } : null)
  const member = first(p.masters, (m) => at(`masters.${m.id}`, said(ofMaster(p, m)) ?? paramsProblem(p, masterParams(m), whoIs(theMaster(m)))))
    ?? first(p.instances, (i) => at(`instances.${i.name}`, said(ofInstance(p, i))))
  if (member) return member
  const worn = at('skin', p.skin && skinProblem(p.skin))
  if (worn) return worn
  const names = Object.keys(p.glyphEdits), chars = names.reduce((n, name) => { const dr = p.glyphEdits[name].drawing; return n + (dr ? pathsOf(dr).reduce((k, d) => k + d.length, 0) : 0) }, 0)
  if (chars > L.chars) return at('glyphEdits', `the drawings add up to more than ${L.chars} characters of path data`)
  const letters = first(names, (name) => { const why = letterProblem(p, name); return at(`glyphEdits.${name}`, why && `glyph "${name}": ${why}`) })
  if (letters || !p.extra?.length) return letters
  // an own glyph on a character of the set would take it over in the font
  const library = glyphDefs(p.charset, p.library), own = new Set(library.map((d) => d.name)), taken = new Map(library.flatMap((d) => glyphCodepoints(d).map((u) => [u, d.name] as const)))
  return first(p.extra, (o) => {
    const odd = (why: string) => at(`extra.${o.name.slice(0, 40)}`, why)
    if (!OWN_NAME.test(o.name)) return odd(`own glyph "${o.name.slice(0, 40)}": use a name like a.ss01, f_i or a.sc`)
    if (own.has(o.name)) return odd(`own glyph "${o.name}" is already in this typeface: draw that one, or give yours another name`)
    if (o.unicode === undefined) return null
    if (taken.has(o.unicode)) return odd(`own glyph "${o.name}": "${String.fromCodePoint(o.unicode)}" already belongs to "${taken.get(o.unicode)}"`)
    taken.set(o.unicode, o.name)
    return null
  })
}
export const projectProblem = (p: Project): string | null => projectFault(p)?.why ?? null
