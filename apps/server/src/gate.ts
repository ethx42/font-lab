import { z } from 'zod'
import { OWN_NAME, PARAM_SPECS, allDefs, contourPoints, drawingProblem, glyphCodepoints, glyphDefs, masterParams, parsePath, pathContours, type Drawing, type Params, type Project } from '@lab/engine'
import { LiquidStyleSchema } from '@lab/lettering'
import { badRequest } from './errors'
import { ProjectSchema } from './specs'

/** Most a project may hold: room for the busiest library (Espina: 100 contours and 6,000 points in a letter), bounded for anyone else. */
export const CAPS = { points: 8000, contours: 400, strokes: 64, chars: 8_000_000 }

/**
 * How far a param may go in a stored project, per-glyph deltas included: past its slider by the slider's whole length, since the lab
 * lets the designer type past it (Órbita has an x-height of 690, Espina hooks of 1.25), but never to where a letter has no body.
 */
const PAST: Partial<Record<string, [number, number]>> = { weight: [1, 400], width: [0.2, 3], descender: [-600, 0], joinThin: [0.05, 2], serifWeight: [0, 3], spacing: [0, 4] }
/** Lengths of growth: below 0 by what the editor lets one letter take off, no more (a whip much shorter than none takes minutes to draw). */
const GROWTH = ['grow', 'taper', 'swell', 'branch', 'web', 'drip', 'hook', 'engrave', 'chaos']
export const HARD = new Map<string, [number, number]>([
  ...PARAM_SPECS.filter((s) => !s.options).map((s): [string, [number, number]] => [s.key, PAST[s.key] ?? (GROWTH.includes(s.key) ? [-0.3, 2] : null) ?? [2 * s.min! - s.max!, 2 * s.max! - s.min!].map((v) => Number(v.toFixed(4))) as [number, number]]),
  // read by the organic library and not among the knobs (see `Spikes`)
  ...['field', 'fieldReach', 'noise'].map((k): [string, [number, number]] => [k, [0, 2]]),
])
const OPTIONS = new Map(PARAM_SPECS.flatMap((s) => (s.options ? [[s.key as string, s.options] as const] : [])))
const outside = (key: string, v: unknown) => { const [lo, hi] = HARD.get(key)!; return typeof v !== 'number' || !(v >= lo && v <= hi) ? `(${lo} to ${hi})` : null }
const shown = (v: unknown) => (typeof v === 'number' ? String(Number(v.toFixed(4))) : JSON.stringify(v)?.slice(0, 40))

/** Why letters cannot be drawn with these params. A key nobody here reads is let through: a library may keep its own. */
export const paramsProblem = (p: Project, params: Params, who: string): string | null => {
  for (const [k, v] of Object.entries(params)) {
    const range = HARD.has(k) ? outside(k, v) : null, options = OPTIONS.get(k)
    if (range) return `${who}: ${k} is ${shown(v)}, out of range ${range}`
    if (options && !options.includes(v as string)) return `${who}: ${k} is ${shown(v)}, not one of ${options.join(', ')}`
  }
  if (params.species !== undefined) {
    const { seed, style } = Object(params.species)
    if (!Number.isInteger(seed) || seed < 0 || seed > 2 ** 31 - 1) return `${who}: species.seed is ${shown(seed)}, not a whole number from 0 to ${2 ** 31 - 1}`
    const r = p.library === 'liquid' ? LiquidStyleSchema.safeParse(style) : null
    if (r?.error) return `${who}: species.style: ${z.prettifyError(r.error)}`
  }
  if (params.mix !== undefined && !Object.values(Object(params.mix)).every((w) => typeof w === 'number' && w >= 0 && w <= 1)) return `${who}: mix must hold shares from 0 to 1`
  for (const [glyph, e] of Object.entries(p.glyphEdits)) for (const [k, d] of Object.entries(e.paramDeltas ?? {})) {
    const v = (params[k as keyof Params] as number) + d, range = HARD.has(k) ? outside(k, v) : null
    if (range) return `${who}: glyph "${glyph}" takes ${k} to ${shown(v)} (delta ${shown(d)}), out of range ${range}`
  }
  return null
}

const pathsOf = (dr: Drawing) => (dr.kind === 'strokes' ? dr.strokes.map((s) => s.d) : Object.values(dr.masters).map((l) => l.d))

const tooBig = (dr: Drawing): string | null => {
  if (dr.kind === 'strokes') return dr.strokes.length > CAPS.strokes ? `more than ${CAPS.strokes} strokes` : dr.strokes.some((s) => parsePath(s.d).reduce((n, x) => n + x.segs.length, 0) > CAPS.points / 3) ? 'a stroke with too many points' : null
  for (const d of pathsOf(dr)) {
    const cs = pathContours(d)
    if (cs.length > CAPS.contours) return `more than ${CAPS.contours} contours`
    if (cs.reduce((n, c) => n + contourPoints(c).length, 0) > CAPS.points) return `more than ${CAPS.points} points on one master`
  }
  return null
}

/** Why this project cannot be stored or drawn, before anything is built from it; null when it can. Its shape has already passed the schema. */
export const projectProblem = (p: Project): string | null => {
  for (const m of p.masters) {
    const adrift = p.axes.find((a) => typeof m.location[a.tag] !== 'number'), why = adrift ? `master "${m.id}" has no place on the axis ${adrift.tag}` : paramsProblem(p, masterParams(m), `master "${m.id}"`)
    if (why) return why
  }
  const drawings = Object.entries(p.glyphEdits ?? {}).flatMap(([name, e]) => (e?.drawing ? [[name, e.drawing] as const] : []))
  if (drawings.reduce((n, [, dr]) => n + pathsOf(dr).reduce((k, d) => k + d.length, 0), 0) > CAPS.chars) return `the drawings add up to more than ${CAPS.chars} characters of path data`
  const ids = p.masters.map((m) => m.id)
  for (const [name, dr] of drawings) {
    const why = drawingProblem(dr, ids) ?? tooBig(dr)
    if (why) return `glyph "${name}": ${why}`
  }
  if (!p.extra?.length) return null
  // an own glyph on a character of the set would take it over in the font
  const library = glyphDefs(p.charset, p.library), names = new Set(library.map((d) => d.name)), taken = new Map(library.flatMap((d) => glyphCodepoints(d).map((u) => [u, d.name] as const)))
  for (const o of p.extra) {
    if (!OWN_NAME.test(o.name)) return `own glyph "${o.name.slice(0, 40)}": use a name like a.ss01, f_i or a.sc`
    if (o.unicode === undefined || names.has(o.name)) continue
    if (taken.has(o.unicode)) return `own glyph "${o.name}": "${String.fromCodePoint(o.unicode)}" already belongs to "${taken.get(o.unicode)}"`
    taken.set(o.unicode, o.name)
  }
  return null
}

/** The door of every project that is stored or drawn from outside (client, patch, history, bin): 400 with the reason, or the same object untouched. */
export const checkProject = (p: Project, what = 'invalid project'): Project => {
  const r = ProjectSchema.safeParse(p), why = r.success ? projectProblem(p) : z.prettifyError(r.error)
  if (why) throw badRequest(`${what}: ${why}`)
  return p
}

export const hasGlyph = (p: Project, name: string) => allDefs(p).some((d) => d.name === name)
