import { skewX } from './geometry'
import { type Drawing, type DrawnStroke, type StrokeEnd, frameOf, signature } from './drawing'
import { outerLibrary } from './libraries'
import { kernGroups } from './kerning'
import { type Params } from './params'
import { type GlyphEdit, type Project, bare, buildMaster, defaultMaster, defsOf, masterParams } from './project'

/** A node of a pen stroke, in x-heights from the baseline: where it goes, how it gets there (none = straight) and its weight. */
type Node = [x: number, y: number, ws?: number, ...handles: number[]]
type Line = { ends: [StrokeEnd, StrokeEnd]; nodes: Node[] }
const pen = (ends: Line['ends'], ...nodes: Node[]): Line => ({ ends, nodes })

/**
 * The cursive lowercase, standing upright: one x-height tall, `A` ascender, `D` descender, `h` half a hairline.
 * Stems enter with a hook and leave with another; arches branch from low in the stem; `drop` ends are heavier and round.
 */
const letters = (A: number, D: number, h: number): Record<string, { s: Line[]; l: number; r: number }> => {
  const T = 1 + 0.02 - h, B = -0.02 + h, hair = 0.4, STEM = 0.03, ROUND = 0.075, OUT = 0.03
  /** hairline that enters the head of a stem at x; the stem itself; and the hook it leaves with */
  const into = (x: number): Line => pen(['auto', 'flat'], [x - 0.205, 0.775, 0.42], [x + 0.01, 1 - 1.15 * h, 0.7, x - 0.15, 0.88, x - 0.1, 1 - 1.15 * h])
  const curl: Node[] = [[-0.17, 0.8, hair], [-0.045, T, 0.95, -0.14, 0.92, -0.09, T], [0.045, 0.78, 0.98, 0.01, T, 0.03, 0.9]]
  const away = (x: number): Node[] => [[x, 0.21, 0.98], [x + 0.1, B, 0.95, x, 0.06, x + 0.03, B], [x + 0.255, 0.18, hair, x + 0.165, B, x + 0.21, 0.07]]
  /** arch from the stem at x to the one at x + w */
  const arch = (x: number, w: number): Node[] => [[x + 0.01, 0.34, hair], [x + w * 0.72, T, 0.92, x + w * 0.1, 0.62, x + w * 0.44, T], [x + w, 0.76, 0.98, x + w * 0.92, T, x + w, 0.91]]
  /** the almond of a d g q, open against the stem at x */
  const almond = (x: number): Line => pen(['auto', 'auto'], [x, 0.88, 0.7], [x - 0.19, T, 0.88, x - 0.04, 0.96, x - 0.1, T], [x - 0.53, 0.4, 1.02, x - 0.39, T, x - 0.53, 0.68], [x - 0.365, B, 0.98, x - 0.53, 0.14, x - 0.47, B], [x, 0.46, hair, x - 0.2, B, x - 0.07, 0.22])
  const hook = (x: number, top: number): Line => pen(['flat', 'round'], [x, top, 0.98], [x, D * 0.36, 0.98], [x - 0.24, D + h, 0.95, x, D * 0.78, x - 0.1, D + h], [x - 0.43, D * 0.74, 1.05, x - 0.34, D + h, x - 0.42, D * 0.94])
  const dot = (x: number): Line => pen(['round', 'round'], [x + 0.01, A * 0.92 - 0.004, 1.34], [x + 0.01, A * 0.92 + 0.004, 1.34])
  const O: Node[] = [[0.3, T, 0.95], [0, 0.42, 1.04, 0.13, T, 0, 0.72], [0.25, B, 0.95, 0, 0.15, 0.09, B], [0.55, 0.58, 1.04, 0.42, B, 0.55, 0.28], [0.3, T, 0.95, 0.55, 0.85, 0.46, T]]
  const E = (x: number): Node[] => [[x + 0.03, 0.4, 0.6], [x + 0.44, 0.78, 0.82, x + 0.24, 0.42, x + 0.44, 0.56], [x + 0.29, T, 0.92, x + 0.44, 0.92, x + 0.38, T], [x, 0.38, 1.04, x + 0.12, T, x, 0.68], [x + 0.2, B, 0.95, x, 0.12, x + 0.07, B], [x + 0.47, 0.21, hair, x + 0.32, B, x + 0.41, 0.09]]
  const i = [into(0), pen(['flat', 'auto'], [0, 1, 0.98], ...away(0))], tall = (x: number, ...rest: Node[]) => pen(['serif-l', 'auto'], [x, A, 0.98], ...rest)
  const o = pen(['auto', 'auto'], ...O), slash = (x0: number, y0: number, x1: number, y1: number) => pen(['flat', 'flat'], [x0, y0, 0.72], [x1, y1, 0.72])
  const a = [almond(0.53), pen(['flat', 'auto'], [0.53, 1, 0.98], ...away(0.53))], d = [almond(0.53), tall(0.53, ...away(0.53))], l = tall(0, ...away(0))
  return {
    a: { s: a, l: ROUND, r: OUT },
    b: { s: [tall(0, [0, 0.3, 0.98], [0.18, B, 0.95, 0, 0.1, 0.06, B], [0.5, 0.58, 1.02, 0.37, B, 0.5, 0.28], [0.32, T, 0.92, 0.5, 0.86, 0.43, T], [0.01, 0.52, hair, 0.19, T, 0.06, 0.8])], l: 0.06, r: ROUND },
    c: { s: [pen(['round', 'auto'], [0.44, 0.82, 1.2], [0.28, T, 0.92, 0.43, 0.94, 0.37, T], [0, 0.4, 1.04, 0.12, T, 0, 0.7], [0.21, B, 0.95, 0, 0.13, 0.07, B], [0.47, 0.21, hair, 0.33, B, 0.41, 0.1])], l: ROUND, r: 0.04 },
    d: { s: d, l: ROUND, r: OUT },
    e: { s: [pen(['auto', 'auto'], ...E(0))], l: ROUND, r: 0.04 },
    f: { s: [pen(['round', 'round'], [0.42, A - 0.12, 1.05], [0.27, A + 0.02 - h, 1.1, 0.42, A - 0.03, 0.36, A + 0.02 - h], [0.03, A * 0.72, 0.96, 0.12, A + 0.02 - h, 0.04, A * 0.9], [-0.03, D * 0.3, 0.96], [-0.24, D + h, 0.95, -0.05, D * 0.75, -0.13, D + h], [-0.4, D + 0.12, 1.05, -0.33, D + h, -0.4, D + 0.03]), pen(['flat', 'flat'], [-0.16, 1 - h, 1], [0.24, 1 - h, 1])], l: -0.14, r: -0.12 },
    g: { s: [almond(0.53), hook(0.53, 1)], l: 0.05, r: 0.1 },
    h: { s: [pen(['serif-l', 'flat'], [0, A, 0.98], [0, 0, 0.98]), pen(['auto', 'auto'], ...arch(0, 0.5), ...away(0.5))], l: 0.06, r: OUT },
    i: { s: [...i, dot(0)], l: STEM, r: OUT },
    j: { s: [into(0), hook(0, 1), dot(0)], l: -0.06, r: 0.1 },
    k: { s: [pen(['serif-l', 'flat'], [0, A, 0.98], [0, 0, 0.98]), pen(['auto', 'round'], [0.01, 0.4, hair], [0.46, 0.86, 1.05, 0.16, 0.52, 0.3, 0.88]), pen(['flat', 'auto'], [0.09, 0.5, 0.6], [0.32, 0.28, 0.92, 0.23, 0.53, 0.28, 0.43], [0.46, B, 0.9, 0.355, 0.13, 0.38, B], [0.61, 0.17, hair, 0.52, B, 0.57, 0.07])], l: 0.06, r: OUT },
    l: { s: [l], l: 0.06, r: OUT },
    m: { s: [into(0), pen(['flat', 'flat'], [0, 1, 0.98], [0, 0, 0.98]), pen(['auto', 'flat'], ...arch(0, 0.47), [0.47, 0, 0.98]), pen(['auto', 'auto'], ...arch(0.47, 0.47), ...away(0.94))], l: STEM, r: OUT },
    n: { s: [into(0), pen(['flat', 'flat'], [0, 1, 0.98], [0, 0, 0.98]), pen(['auto', 'auto'], ...arch(0, 0.5), ...away(0.5))], l: STEM, r: OUT },
    o: { s: [o], l: ROUND, r: ROUND },
    p: { s: [into(0), pen(['flat', 'serif'], [0, 1, 0.98], [0, D, 0.98]), pen(['auto', 'auto'], [0.01, 0.42, hair], [0.33, T, 0.92, 0.06, 0.72, 0.19, T], [0.52, 0.6, 1.02, 0.45, T, 0.52, 0.86], [0.2, B, 0.95, 0.52, 0.27, 0.37, B], [0, 0.14, 0.9, 0.11, B, 0.04, 0.04])], l: STEM, r: ROUND },
    q: { s: [almond(0.53), pen(['flat', 'serif'], [0.53, 1, 0.98], [0.53, D, 0.98])], l: ROUND, r: 0.03 },
    r: { s: [into(0), pen(['flat', 'flat'], [0, 1, 0.98], [0, 0, 0.98]), pen(['auto', 'round'], [0.01, 0.34, hair], [0.29, T - 0.01, 1.05, 0.06, 0.68, 0.17, T - 0.01], [0.4, 0.88, 1.15, 0.35, T - 0.01, 0.39, 0.96])], l: STEM, r: 0.01 },
    s: { s: [pen(['round', 'round'], [0.4, 0.83, 0.95], [0.26, T, 0.95, 0.4, 0.94, 0.34, T], [0.08, 0.76, 0.82, 0.15, T, 0.08, 0.9], [0.22, 0.51, 1.02, 0.08, 0.64, 0.15, 0.58], [0.38, 0.24, 0.86, 0.31, 0.43, 0.38, 0.36], [0.17, B, 0.95, 0.38, 0.09, 0.29, B], [0, 0.17, 0.95, 0.06, B, 0, 0.06])], l: 0.05, r: 0.06 },
    t: { s: [pen(['flat', 'auto'], [0, 1.3, 0.72], [0, 1, 0.94], ...away(0)), pen(['flat', 'flat'], [-0.15, 1 - h, 1], [0.2, 1 - h, 1])], l: 0.045, r: OUT },
    u: { s: [into(0), pen(['flat', 'auto'], [0, 1, 0.98], [0, 0.27, 0.98], [0.15, B, 0.95, 0, 0.09, 0.04, B], [0.49, 0.64, hair, 0.31, B, 0.44, 0.34]), pen(['flat', 'auto'], [0.49, 1, 0.98], ...away(0.49))], l: STEM, r: OUT },
    v: { s: [pen(['auto', 'flat'], ...curl, [0.15, -0.005, 0.7, 0.08, 0.45, 0.15, 0.16]), pen(['auto', 'round'], [0.145, 0.03, 0.4], [0.49, 0.72, 0.72, 0.32, 0.2, 0.49, 0.46], [0.38, 0.94, 1.15, 0.49, 0.86, 0.45, 0.93])], l: STEM, r: 0.05 },
    w: { s: [pen(['auto', 'flat'], ...curl, [0.14, -0.005, 0.7, 0.08, 0.45, 0.14, 0.16]), pen(['auto', 'auto'], [0.135, 0.03, 0.4], [0.43, 0.72, 0.56, 0.26, 0.2, 0.37, 0.46]), pen(['flat', 'flat'], [0.42, 0.97, 0.9], [0.52, -0.005, 0.7, 0.42, 0.5, 0.52, 0.2]), pen(['auto', 'round'], [0.525, 0.03, 0.4], [0.87, 0.72, 0.72, 0.71, 0.2, 0.87, 0.46], [0.76, 0.94, 1.15, 0.87, 0.86, 0.83, 0.93])], l: STEM, r: 0.05 },
    x: { s: [pen(['auto', 'auto'], [-0.02, 0.82, hair], [0.11, T, 0.95, 0.01, 0.92, 0.05, T], [0.26, 0.5, 1.08, 0.23, T, 0.23, 0.74], [0.41, B, 0.95, 0.29, 0.26, 0.29, B], [0.55, 0.18, hair, 0.47, B, 0.52, 0.08]), pen(['round', 'round'], [0.5, 0.92, 1], [0.26, 0.5, 0.62, 0.38, 0.92, 0.33, 0.72], [0.02, 0.08, 1, 0.19, 0.28, 0.14, 0.08])], l: 0.04, r: 0.04 },
    y: { s: [into(0), pen(['flat', 'auto'], [0, 1, 0.98], [0, 0.27, 0.98], [0.15, B, 0.95, 0, 0.09, 0.04, B], [0.49, 0.64, hair, 0.31, B, 0.44, 0.34]), hook(0.49, 1)], l: STEM, r: 0.1 },
    z: { s: [pen(['auto', 'flat'], [0.02, 0.77, 0.6], [0.15, 0.95, 1.2, 0.04, 0.88, 0.08, 0.95], [0.48, 1 - h, 1, 0.27, 0.95, 0.35, 1 - h]), pen(['flat', 'flat'], [0.42, 0.95, 0.62], [0.05, 0.05, 0.62]), pen(['flat', 'round'], [0, h, 1], [0.32, 0.05, 1.2, 0.13, h, 0.2, 0.05], [0.47, 0.17, 0.9, 0.4, 0.05, 0.46, 0.09])], l: 0.04, r: 0.05 },
    ae: { s: [almond(0.53), pen(['flat', 'auto'], [0.53, 1, 0.98], [0.53, 0.4, 0.98]), pen(['auto', 'auto'], ...E(0.53))], l: ROUND, r: 0.04 },
    oe: { s: [o, pen(['auto', 'auto'], ...E(0.52))], l: ROUND, r: 0.04 },
    oslash: { s: [o, slash(0.02, -0.08, 0.53, 1.08)], l: 0.05, r: 0.05 },
    lslash: { s: [l, slash(-0.14, 0.62, 0.16, 0.86)], l: 0.02, r: OUT },
    dcroat: { s: [...d, pen(['flat', 'flat'], [0.32, 1.22, 1], [0.7, 1.22, 1])], l: ROUND, r: OUT },
    germandbls: { s: [pen(['round', 'round'], [-0.4, D + 0.12, 1.05], [-0.24, D + h, 0.95, -0.4, D + 0.03, -0.33, D + h], [-0.02, D * 0.3, 0.96, -0.13, D + h, -0.05, D * 0.75], [0.03, A * 0.72, 0.96], [0.3, A + 0.02 - h, 0.92, 0.05, A * 0.9, 0.15, A + 0.02 - h], [0.53, A * 0.83, 0.9, 0.44, A + 0.02 - h, 0.53, A * 0.94], [0.29, 1.02, 0.62, 0.53, A * 0.72, 0.4, 1.06], [0.59, 0.42, 1.04, 0.46, 0.94, 0.59, 0.7], [0.34, B, 0.95, 0.59, 0.15, 0.48, B], [0.22, 0.09, 0.95, 0.28, B, 0.23, 0.03])], l: -0.1, r: 0.06 },
    thorn: { s: [pen(['serif-l', 'serif'], [0, A, 0.98], [0, D, 0.98]), pen(['auto', 'auto'], [0.01, 0.42, hair], [0.33, T, 0.92, 0.06, 0.72, 0.19, T], [0.52, 0.6, 1.02, 0.45, T, 0.52, 0.86], [0.2, B, 0.95, 0.52, 0.27, 0.37, B], [0, 0.14, 0.9, 0.11, B, 0.04, 0.04])], l: 0.06, r: ROUND },
  }
}

const SLANT = 11
const CURSIVE_SANS = ['a']

/** The cursive letters as drawings of this project: skeletons the pen, the weights and the serifs keep acting on. */
const cursive = (p: Params): Record<string, GlyphEdit> => {
  const X = p.xHeight, lean = skewX(p.slant), ref = { ...frameOf(p), descender: Math.min(-1, p.descender) }, num = (v: number) => String(Math.round(v * 10) / 10), half = (Math.max(6, p.weight * (1 - p.contrast)) / 2) / X
  const at = (x: number, y: number) => { const q = lean({ x: x * X * p.width, y: y * X }); return `${num(q.x)} ${num(q.y)}` }
  const line = ({ ends, nodes }: Line): DrawnStroke => {
    const [f, ...rest] = nodes, closed = nodes.length > 2 && f[0] === rest[rest.length - 1][0] && f[1] === rest[rest.length - 1][1]
    const d = `M${at(f[0], f[1])}${rest.map(([x, y, , a, b, c, e]) => (a === undefined ? `L${at(x, y)}` : `C${at(a, b)} ${at(c, e)} ${at(x, y)}`)).join('')}${closed ? 'Z' : ''}`
    return { d, ws: (closed ? nodes.slice(0, -1) : nodes).map((n) => n[2] ?? 1), ...(!closed && { ends }) }
  }
  const book = p.serif !== 'none'
  return Object.fromEntries(Object.entries(letters(p.ascender / X, p.descender / X, half)).filter(([n]) => book || CURSIVE_SANS.includes(n)).map(([n, g]) => {
    const drawing: Drawing = { kind: 'strokes', strokes: g.s.map(line), ref, lsb: Math.round(g.l * X * p.spacing), rsb: Math.round(g.r * X * p.spacing) }
    return [n, { drawing }]
  }))
}

/** Whether every master leans, so its styles are named as italics; the fractura leans by design and has no roman to pair with. */
export const isItalic = (p: Project) => p.library !== 'fractura' && p.masters.every((m) => masterParams(m).slant > 0)
/** Why this family has no italic to derive, in the designer's words; null when it does. */
export const italicProblem = (p: Project): string | null =>
  (p.library ?? 'sans') !== 'sans' && !outerLibrary(p.library)?.leans ? 'La cursiva se deriva de las familias dibujadas con el motor de letras. Esta usa otra biblioteca, sin formas cursivas.'
  : p.masters.some((m) => masterParams(m).slant > 0) ? 'Esta familia ya está inclinada: la cursiva se crea desde una redonda.'
  : null

/** What became of the designer's own work on the roman, by glyph name. */
export type ItalicPlan = {
  /** drawn by hand: the same drawing, leaning */
  drawn: string[]
  /** adjusted or retouched, and now in the cursive form instead */
  recast: string[]
  /** retouched, and still retouched */
  retouched: string[]
  /** retouched over an outline that changed: the retouch waits */
  asleep: string[]
  /** manual kerning pairs left out: they fitted letters that changed form */
  pairs: string[]
}

const adjusted = (e?: GlyphEdit) => !!e && !e.drawing && (!!e.retouch?.moves.length || !!e.nudges?.length || !!Object.keys(e.paramDeltas ?? {}).length || e.lsb !== undefined || e.rsb !== undefined)

const derive = (p: Project, id: string): { project: Project; plan: ItalicPlan } => {
  const why = italicProblem(p), leans = !!outerLibrary(p.library)?.leans
  if (why) throw new Error(why)
  const masters = p.masters.map((m) => { const q = masterParams(m); return { ...m, params: { ...q, slant: SLANT, ...(!leans && { width: Math.max(Math.min(0.7, q.width), q.width * 0.94), weight: Math.max(1, q.weight * 0.95) }) } } })
  const next: Project = { ...p, id, rev: 0, masters, updatedAt: new Date().toISOString() }, own = p.glyphEdits
  // a letter drawn by hand stays the designer's, and an empty canvas only has the letters it had
  const forms = Object.fromEntries(Object.entries(leans ? {} : cursive(masterParams(defaultMaster(next)))).filter(([n]) => !own[n]?.drawing && (!p.blank || p.blank.kept.includes(n))).map(([n, e]) => [n, { ...e, ...(own[n]?.note && { note: own[n].note }) }]))
  const defs = defsOf(p), groups = kernGroups(defs), turned = new Set(defs.filter((d) => forms[d.name] || (d.base && forms[d.base] && !own[d.name]?.drawing)).map((d) => d.name))
  const fits = (key: string) => !key.split(' ').some((n) => (n.startsWith('@') ? (groups[n.slice(1)] ?? []) : [n]).some((g) => turned.has(g)))
  const pairs = Object.keys(p.kerning.manual).filter((k) => !fits(k))
  const project: Project = { ...next, glyphEdits: { ...own, ...forms }, kerning: { ...p.kerning, manual: Object.fromEntries(Object.entries(p.kerning.manual).filter(([k]) => fits(k))) } }
  const names = Object.keys(own), moved = names.filter((n) => !forms[n] && !own[n].drawing && own[n].retouch?.moves.length)
  const now = new Map(moved.length ? buildMaster(bare(project), defaultMaster(project), new Set(moved)).map((g) => [g.name, signature(g.contours)]) : [])
  const [retouched, asleep] = [true, false].map((fine) => moved.filter((n) => (now.get(n) === own[n].retouch!.sig) === fine))
  return { project, plan: { drawn: names.filter((n) => own[n].drawing), recast: names.filter((n) => forms[n] && adjusted(own[n])), retouched, asleep, pairs } }
}

/**
 * The italic that goes with a roman, as a project of its own: leaning, narrower and a little lighter, with a cursive lowercase
 * (a sans only changes its `a`). Capitals and figures are the roman's, slanted, and so is any letter the designer drew. Same
 * family name: its styles come out as Italic, Bold Italic…
 */
export const italicOf = (p: Project, id = `${p.id}-italica`): Project => derive(p, id).project
/** What `italicOf` would do with the letters the designer worked on. */
export const italicPlan = (p: Project): ItalicPlan => derive(p, p.id).plan
