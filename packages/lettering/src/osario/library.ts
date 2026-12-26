/** Osario as a glyph library of the engine: importing this module signs it in. */
import { CHARSETS, type Ctx, type Drawn, type GlyphDef, type Project, GLYPHS, type Place, type Placed, type Pt, type Stroke, TooComplex, bounds, composite, mapContour, newProject, registerLibrary } from '@lab/engine'
import { type Bone, bone } from './draw'

type Raw = (c: Ctx) => Drawn
const own = new Map(GLYPHS.map((g) => [g.name, g]))
const raw = (name: string): Raw => own.get(name)!.draw

const map = (d: Drawn, f: (p: Pt) => Pt, thin = 1): Pick<Drawn, 'strokes' | 'contours'> => ({
  strokes: d.strokes.map((s): Stroke => ({ ...s, nodes: s.nodes.map((n) => ({ ...n, p: f(n.p), ...(n.w && { w: n.w * thin }) })), segs: s.segs.map((g) => (g.kind === 'L' ? g : { ...g, c1: f(g.c1), c2: f(g.c2) })) })),
  contours: (d.contours ?? []).map((c) => mapContour(c, f)),
})
const span = (d: Pick<Drawn, 'strokes' | 'contours'>) => {
  const xs = [...d.strokes.flatMap((s) => s.nodes.map((n) => n.p.x)), ...(d.contours ?? []).flatMap((c) => c.map((g) => g.p0.x))]
  return { x0: Math.min(...xs), x1: Math.max(...xs) }
}
const at = (d: Drawn, dx: number, dy = 0, k = 1) => map(d, (p) => ({ x: p.x * k + dx, y: p.y * k + dy }), k)
const both = (...parts: Pick<Drawn, 'strokes' | 'contours'>[]): Drawn => ({ strokes: parts.flatMap((p) => p.strokes), contours: parts.flatMap((p) => p.contours ?? []), left: 'open', right: 'open' })
const line = (w: number, ...pts: [number, number][]): Stroke => ({ nodes: pts.map(([x, y]) => ({ p: { x, y }, w })), segs: pts.slice(1).map(() => ({ kind: 'L' })) })
/** Drawings side by side, `gap` apart. */
const row = (gap: (c: Ctx) => number, ...parts: Raw[]): Raw => (c) => {
  let x = 0
  return both(...parts.map((part) => {
    const d = part(c), { x0, x1 } = span(d), moved = at(d, x - x0)
    x += x1 - x0 + gap(c)
    return moved
  }))
}
const small = (name: string): Raw => (c) => { const d = raw(name)(c); return { ...d, ...at(d, 0, c.ch * 0.44, 0.56) } }
const low = (name: string): Raw => (c) => { const d = raw(name)(c); return { ...d, ...at(d, 0, 0, 0.56) } }
const slash: Raw = (c) => ({ ...both({ strokes: [line(c.V * 0.6, [0, 0], [c.ch * 0.5, c.ch])] }), left: 'diag', right: 'diag' })
const tight = (c: Ctx) => c.V * 0.5
/** A letter plus strokes placed from its own box. */
const plus = (name: string, more: (c: Ctx, x0: number, x1: number) => Stroke[]): Raw => (c) => { const d = raw(name)(c), { x0, x1 } = span(d); return { ...d, strokes: [...d.strokes, ...more(c, x0, x1)] } }
const bar = (name: string, y: (c: Ctx) => number, a: number, b: number): Raw => plus(name, (c, x0, x1) => [line(c.H * 0.6, [x0 + (x1 - x0) * a, y(c)], [x0 + (x1 - x0) * b, y(c)])])
const dotted = (name: string): Raw => (c) => { const d = raw(name)(c), dot = raw('period')(c), { x1 } = span(d), s = span(dot); return both(d, at(dot, x1 - s.x0 + c.V * (name === 'L' ? -0.6 : 0.7), (name === 'L' ? c.ch : c.xh) * 0.5)) }
const accent = (name: string, ...places: Place[]): Raw => composite('', 0, own.get(name)!, places).draw

const marked: [string, Place['mark']][] = [
  ['ĈĜĤĴŜŴŶĉĝĥĵŝŵŷ', 'circumflex'], ['ĊĠċġ', 'dotaccent'], ['ĔĞĬŎŬĕğĭŏŭ', 'breve'], ['ĨŨĩũ', 'tilde'], ['Ōō', 'macron'], ['Ŗŗ', 'commabelow'],
]
const BASES: Record<string, string> = { ĭ: 'dotlessi', ĩ: 'dotlessi', ĵ: 'dotlessj' }
/** Latin Core characters the engine's own list has no glyph for. */
const EXTRA: Record<string, Raw> = {
  ...Object.fromEntries(marked.flatMap(([chars, mark]) => [...chars].map((ch) => [ch, accent([BASES[ch], ch.normalize('NFD')[0]].find((n) => n && own.has(n))!, { mark })]))),
  Ħ: bar('H', (c) => c.ch * 0.78, -0.18, 1.18), ħ: bar('h', (c) => c.asc * 0.84, -0.25, 0.6),
  Ŧ: bar('T', (c) => c.ch * 0.48, 0.18, 0.82), ŧ: bar('t', (c) => c.xh * 0.5, 0, 1),
  Ĳ: row((c) => c.V * 1.6, raw('I'), raw('J')), ĳ: row((c) => c.V * 1.5, raw('i'), raw('j')),
  ĸ: (c) => { const d = raw('k')(c); return { ...d, ...map(d, (p) => ({ x: p.x, y: Math.min(p.y, c.xh) })) } },
  Ŀ: dotted('L'), ŀ: dotted('l'),
  Ŋ: plus('N', (c, _, x1) => [line(c.V * 0.8, [x1, 0], [x1 - c.V * 0.5, c.dsc * 0.6], [x1 - c.V * 1.8, c.dsc * 0.9])]),
  ŋ: plus('n', (c, _, x1) => [line(c.V * 0.8, [x1, 0], [x1 - c.V * 0.4, c.dsc * 0.65], [x1 - c.V * 1.7, c.dsc])]),
  ſ: (c) => { const d = raw('f')(c); return { ...d, strokes: d.strokes.slice(0, 1) } }, ẞ: raw('germandbls'),
  '¹': small('one'), '²': small('two'), '³': small('three'),
  '⁄': slash, '¼': row(tight, small('one'), slash, low('four')), '½': row(tight, small('one'), slash, low('two')), '¾': row(tight, small('three'), slash, low('four')),
  '‰': row(tight, raw('percent'), low('zero')),
  '¤': (c) => { const o = raw('o')(c), { x0, x1 } = span(o), m = (x0 + x1) / 2, y = c.xh / 2, a = (x1 - x0) * 0.36, b = (x1 - x0) * 0.72; return both(o, { strokes: [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([i, j]) => line(c.V * 0.7, [m + i * a, y + j * a], [m + i * b, y + j * b])) }) },
  '¬': (c) => both({ strokes: [line(c.H, [0, c.xh * 0.6], [c.xh * 0.8, c.xh * 0.6]), line(c.V, [c.xh * 0.8, c.xh * 0.6], [c.xh * 0.8, c.xh * 0.22])] }),
  µ: plus('u', (c, x0) => [line(c.V, [x0, c.xh * 0.5], [x0, c.dsc])]),
  ƒ: (c) => { const d = raw('f')(c); return { ...d, ...map(d, (p) => ({ x: p.x + p.y * 0.2, y: p.y < 1 ? c.dsc : p.y })) } },
  '†': (c) => both({ strokes: [line(c.V, [0, 0], [0, c.ch]), line(c.H, [-c.ch * 0.24, c.ch * 0.66], [c.ch * 0.24, c.ch * 0.66])] }),
  '‡': (c) => both({ strokes: [line(c.V, [0, 0], [0, c.ch]), ...[0.7, 0.3].map((y) => line(c.H, [-c.ch * 0.24, c.ch * y], [c.ch * 0.24, c.ch * y]))] }),
}

const AIR: Record<Drawn['left'], number> = { stem: 104, round: 72, diag: 46, open: 64, none: 64 }

const drawn = new Map<string, Bone>()
const boneOf = (d: Drawn, c: Ctx, name: string) => {
  const { spacing: _, ...shape } = c.p, key = `${name}:${JSON.stringify(shape)}`
  let b = drawn.get(key)
  if (!b) {
    if (drawn.size > 1600) drawn.clear()
    drawn.set(key, (b = bone(d, c, name)))
  }
  return b
}
/** Spaced from the body: horns and needles reach over the neighbours. */
const dress = (name: string, from: Raw): Raw => (c) => {
  const d = from(c)
  let made: Bone
  // one impossible letter must not take the font with it: it stays a skeleton, and the checks say so
  try { made = boneOf(d, c, name) } catch (e) { if (!(e instanceof TooComplex)) throw e; return { ...d, undressed: e.message } as Placed }
  const { contours, body } = made, ink = bounds(contours)
  if (!ink) return d
  const air = (side: Drawn['left']) => AIR[side] * c.p.spacing
  return { strokes: [], contours, left: 'none', right: 'none', lsb: Math.round(ink.xMin - body.xMin + air(d.left)), rsb: Math.round(body.xMax - ink.xMax + air(d.right)) }
}

const glyphs = (() => {
  let defs: GlyphDef[] | null = null
  return () => {
    const names = new Set(CHARSETS['latin-core'])
    return (defs ??= [
      ...GLYPHS.filter((g) => names.has(g.name) && g.feature !== 'pnum').map(({ name, unicode, category, alts, draw, kl, kr }): GlyphDef => ({ name, unicode, category, alts, kl, kr, draw: category === 'space' || name === '.notdef' ? draw : dress(name, draw) })),
      ...Object.entries(EXTRA).filter(([ch]) => ![...own.values()].some((g) => names.has(g.name) && g.unicode === ch.codePointAt(0))).map(([ch, from]): GlyphDef => {
        const u = ch.codePointAt(0)!, name = `uni${u.toString(16).toUpperCase().padStart(4, '0')}`
        return { name, unicode: u, category: !/\p{L}/u.test(ch) ? 'symbol' : ch === ch.toLowerCase() ? 'lower' : 'upper', draw: dress(name, from) }
      }),
    ])
  }
})()

registerLibrary('osario', {
  glyphs,
  reads: ['xHeight', 'capHeight', 'ascender', 'descender', 'width', 'weight', 'squareness', 'edge', 'spacing', 'taper', 'branch', 'web', 'hook', 'engrave', 'chaos'],
  noBreed: 'El Criadero aún no cría Osario: usa las variaciones de esta pantalla.',
})

/** A family drawn in Osario: static, one master; its knobs are the usual ones of the DNA. */
export const newOsario = (id: string, family: string): Project => {
  const base = newProject(id, family), [, regular] = base.masters
  return {
    ...base,
    library: 'osario',
    brief: { ...base.brief, purpose: 'Display ornamental: letras como columnas de hueso calado, con cuernos curvos y agujas largas.', useCases: ['display', 'logo', 'poster'], personality: ['ósea', 'espinosa', 'black metal'], constraints: 'Se lee a tamaño de titular; los cuernos invaden a la letra vecina a propósito.' },
    axes: [],
    // spaced from the beam, not from the horns: the automatic pairs would read the horns
    kerning: { ...base.kerning, auto: false },
    masters: [{ ...regular, location: {}, params: { ...regular.params, edge: 'classic', xHeight: 640, capHeight: 860, ascender: 900, descender: -260, width: 0.98, weight: 92, contrast: 0.12, squareness: 0.2, taper: 0.6, branch: 0.7, web: 0.75, hook: 0.7, engrave: 0.4, chaos: 0.4, spacing: 1 } }],
    instances: [{ name: 'Regular', location: {}, weightClass: 400 }],
  }
}
