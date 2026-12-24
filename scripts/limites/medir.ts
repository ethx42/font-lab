/** What a letter completed by the lab is compared with, and how. Frozen for the whole study: docs/limites/protocolo.md. */
import {
  DEFAULT_PARAMS, applyCompletion, bounds, buildMaster, completeFrom, contoursToSvgPath, distanceSq, gridFor, mapPoints, ncc, newProject, pathContours, perceptFont, pt, rasterize, silhouette, tidyOutline, type Completion, type Contour, type Drawing, type Glyph, type Project,
} from '@lab/engine'

export type Layer = Record<string, { d: string; adv: number }>
export type Drawn = { contours: Contour[]; advance: number }
export const KEYS = ['n', 'o', 'H', 'O']
export const HIDDEN = [...'abcdefghijklmpqrstuvwxyzABCDEFGIJKLMNPQRSTUVWXYZ']
export const ALL = [...KEYS, ...HIDDEN]

/** An empty canvas of one weight, factory knobs, with only the given letters drawn. */
export const canvas = (layer: Layer, names = KEYS): Project => {
  const base = newProject('limites'), m = base.masters[1]
  const draw = (n: string): Drawing => tidyOutline({ kind: 'outline', masters: { [m.id]: { ...layer[n], spacing: 1 } } })
  return { ...base, axes: [], masters: [{ ...m, params: { ...DEFAULT_PARAMS } }], blank: { kept: [] }, glyphEdits: Object.fromEntries(names.map((n) => [n, { drawing: draw(n) }])) }
}
export const lettersOf = (p: Project, names = ALL): Record<string, Drawn> =>
  Object.fromEntries(buildMaster(p, p.masters[0], new Set(names)).filter((g) => g.contours.length).map((g) => [g.name, { contours: g.contours, advance: g.advance }]))
export const complete = (layer: Layer): { done: Completion; letters: Record<string, Drawn>; knobs: Record<string, Drawn> } => {
  const p = canvas(layer), done = completeFrom(p), caps = (n: string) => n.length === 1 && n !== n.toLowerCase()
  const plain = { ...done, letters: done.letters.map((l) => ({ ...l, how: 'perillas' as const, drawing: undefined, ...(caps(l.name) && { deltas: done.fit.caps }) })) }
  return { done, letters: lettersOf(applyCompletion(p, done)), knobs: lettersOf(applyCompletion(p, plain)) }
}
/** Lab Sans with its factory knobs: the convention a letter falls back to. */
export const labSans = (): Record<string, Drawn> => { const p = newProject('labsans'); return lettersOf({ ...p, masters: [p.masters[1]] }) }
export const original = (layer: Layer): Record<string, Drawn> => Object.fromEntries(ALL.filter((n) => layer[n]).map((n) => [n, { contours: pathContours(layer[n].d), advance: layer[n].adv }]))

const SCALE = 1 / 3
const centred = (l: Drawn): Contour[] => { const b = bounds(l.contours)!, x = (b.xMin + b.xMax) / 2; return mapPoints(l.contours, (_c, _i, p) => pt(p.x - x, p.y)) }
/** The letter stretched to the box of another one: only its form is left to compare. */
export const boxed = (l: Drawn, like: Drawn): Drawn => {
  const a = bounds(l.contours)!, b = bounds(like.contours)!, k = (u: number, v: number) => (u > 1 ? v / u : 1)
  return { ...l, contours: mapPoints(l.contours, (_c, _i, p) => pt(b.xMin + (p.x - a.xMin) * k(a.xMax - a.xMin, b.xMax - b.xMin), b.yMin + (p.y - a.yMin) * k(a.yMax - a.yMin, b.yMax - b.yMin))) }
}
const edgeOf = (on: Uint8Array, w: number) => on.map((v, i) => +(v && (!on[i - 1] || !on[i + 1] || !on[i - w] || !on[i + w])))
/**
 * How far apart two letters are, in thousandths of an em: same baseline, ink centred.
 * `edge` is the study's measure: from each point of one visible edge to the nearest of the other, averaged both ways. `gap` is the one `fitKnobs` reports.
 */
export const apart = (a: Drawn, b: Drawn): { edge: number; gap: number } => {
  const A = centred(a), B = centred(b), ba = bounds(A)!, bb = bounds(B)!
  const g = gridFor(Math.min(ba.xMin, bb.xMin), Math.max(ba.xMax, bb.xMax), Math.min(ba.yMin, bb.yMin), Math.max(ba.yMax, bb.yMax), SCALE, 2)
  const ink = [A, B].map((cs) => Uint8Array.from(rasterize(cs, g), (v) => +(v >= 0.5))), edges = ink.map((on) => edgeOf(on, g.w)), far = edges.map((e) => distanceSq(e, g.w, g.h))
  const reach = (from: number, to: number) => { let s = 0, n = 0; edges[from].forEach((v, i) => { if (v) (s += Math.sqrt(far[to][i])), n++ }); return s / Math.max(1, n) }
  const lone = ink[0].reduce((s, v, i) => s + +(v !== ink[1][i]), 0), rim = edges[1].reduce((s, v) => s + v, 0)
  return { edge: (reach(0, 1) + reach(1, 0)) / 2 / SCALE, gap: lone / Math.max(1, rim) / SCALE }
}
const area = (l: Drawn) => { const b = bounds(l.contours)!; return rasterize(l.contours, gridFor(b.xMin, b.xMax, b.yMin, b.yMax, 1 / 8, 1)).reduce((s, v) => s + v, 0) * 64 }
/** Ink over its cell: what a letter weighs in the grey of a line. */
export const grey = (l: Drawn) => area(l) / l.advance

/** Every pair of letters as the simulated reader sees it at 16 px (correlation of blurred silhouettes). */
export const likeness = (ls: Record<string, Drawn>) => {
  const glyphs = Object.entries(ls).map(([name, l]) => { const b = bounds(l.contours)!; return { name, unicode: name.codePointAt(0)!, category: 'letter', contours: l.contours, advance: l.advance, ...b, lsb: b.xMin, rsb: l.advance - b.xMax } as unknown as Glyph })
  const font = perceptFont(glyphs), sil = Object.fromEntries(Object.keys(ls).map((n) => [n, silhouette(font, n, 16, 'reading')]))
  return (a: string, b: string) => ncc(sil[a], sil[b]).score
}

export type Row = { letter: string; how: string; edge: number; gap: number; knobs: number; sans: number; toOwn: number; toSans: number; advance: number; grey: number; twin: string; twinRise: number }
/** One row per hidden letter: `letters` (completed) against `truth`. */
export const compare = (letters: Record<string, Drawn>, knobs: Record<string, Drawn>, truth: Record<string, Drawn>, how: Map<string, string>): Row[] => {
  const sans = labSans(), mine = likeness(letters), theirs = likeness(truth), r = (v: number, d = 1) => Number(v.toFixed(d))
  return HIDDEN.filter((n) => truth[n] && letters[n]).map((n) => {
    const a = apart(letters[n], truth[n]), others = ALL.filter((m) => m.toLowerCase() !== n.toLowerCase() && truth[m] && letters[m])
    const twin = others.map((m) => ({ m, rise: mine(n, m) - Math.max(0.8, theirs(n, m)) })).sort((u, v) => v.rise - u.rise)[0]
    return {
      letter: n, how: how.get(n) ?? '?', edge: r(a.edge), gap: r(a.gap), knobs: r(apart(knobs[n], truth[n]).edge), sans: r(apart(sans[n], truth[n]).edge),
      toOwn: r(apart(letters[n], boxed(truth[n], letters[n])).edge), toSans: r(apart(letters[n], boxed(sans[n], letters[n])).edge),
      advance: r(letters[n].advance / truth[n].advance - 1, 3), grey: r(grey(letters[n]) / grey(truth[n]) - 1, 3), twin: twin.m, twinRise: r(twin.rise, 3),
    }
  })
}
export const pathOf = (l: Drawn) => contoursToSvgPath(l.contours)
