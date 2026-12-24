import { buildGlyph } from '../build'
import { type Contour, type Seg, bounds, clamp, contoursToSvgPath, mapContour, pt, skewX } from '../geometry'
import { drawO, drawUpperO } from '../glyphs/control'
import { expandStroke } from '../stroke'
import { type Drawing, type OutlineLayer, drawingProblem, signature } from '../drawing'
import type { GlyphDef } from '../glyphs/types'
import { type Params, resolve } from '../params'
import { gridFor, opening, rasterize } from '../perception/raster'
import { type NumericParam, type Project, defaultMaster, glyphDefs, masterParams } from '../project'
import { type FitOpts, type KnobFit, drawnNames, fitKnobs, libraryLetter, seenLetters } from './fit'
import { type Letter, leanOf, straighten } from './measure'
import { type Reading, type Ring, type Split, readRing, splitStem } from './parts'
import { shift, turn, warp } from './cut'
import { fillEdits } from './patch'
import { type Hand, type Hoop, type Post, hairlines, isRough, readHand, wear } from './borrow'
import { BOOK, type Kit, RECIPES } from './recipes'
import { inkOf, row } from './scan'

export type Deltas = Partial<Record<NumericParam, number>>
export type CompletedLetter = {
  name: string
  /** built from pieces of the drawn letters, or left to the fitted knobs */
  how: 'partes' | 'perillas'
  /** drawn letters it takes pieces from */
  from: string[]
  /** only with parts: one compatible layer per master */
  drawing?: Drawing
  /** only with knobs: what this letter adds to them (its `paramDeltas`) */
  deltas?: Deltas
  why: string
}
export type Completion = {
  /** knobs per master, as `fitKnobs` gives them */
  params: Record<string, Partial<Params>>
  letters: CompletedLetter[]
  fit: KnobFit
}

const flip = (l: Letter, h: number): Letter => ({ contours: turn(l.contours, l.advance / 2, h / 2), advance: l.advance })
/** Letters that are another one upside down, when that one is drawn. */
const TURNED: Record<string, string> = { six: 'nine', nine: 'six', u: 'n', n: 'u', p: 'd', d: 'p', b: 'q', q: 'b' }
/** A stem whose free end carries a serif: upside down it would stand on the wrong side. */
const footed = (name: string, l: Letter, xh: number): boolean => {
  const k = inkOf(l.contours), [from, end] = name === 'u' ? [xh * 0.55, xh] : 'pq'.includes(name) ? [0, k.box.yMin] : [xh * 1.05, k.box.yMax], at = (t: number) => { const r = row(k, from + (end - from) * t)[0]; return r ? r[1] - r[0] : 0 }
  return Math.max(...[0.82, 0.88, 0.94, 0.98].map(at)) > at(0.5) * 1.45
}
/** Takes the free end of a turned stem to `end`: the part past the x-height, or under the line, stretches. */
const stretch = (l: Letter, xh: number, end: number): Letter => {
  const b = inkOf(l.contours).box, up = end > 0, from = up ? xh : 0, far = up ? b.yMax : b.yMin, k = (end - from) / (far - from)
  return { ...l, contours: warp(l.contours, (p) => (up ? p.y > xh * 1.04 : p.y < -xh * 0.04) ? pt(p.x, from + (p.y - from) * k) : p) }
}

/** Pieces of ink and of enclosed white, and how much of the ink is thinner than a hair. */
const shapeOf = (cs: Contour[], hair: number) => {
  const b = inkOf(cs).box, g = gridFor(b.xMin, b.xMax, b.yMin, b.yMax, 1 / 7, 2), on = rasterize(cs, g), seen = new Uint8Array(on.length)
  const count = (ink: boolean) => {
    let n = 0
    for (let i = 0; i < on.length; i++) {
      if (seen[i] || on[i] >= 0.5 !== ink) continue
      const todo = [i]
      let size = 0
      seen[i] = 1
      while (todo.length) {
        const k = todo.pop()!, x = k % g.w
        size++
        for (const j of [k - g.w, k + g.w, x ? k - 1 : -1, x < g.w - 1 ? k + 1 : -1]) if (j >= 0 && j < on.length && !seen[j] && on[j] >= 0.5 === ink) { seen[j] = 1; todo.push(j) }
      }
      if (size > 2) n++
    }
    return n
  }
  const inks = count(true), whites = count(false) - 1, kept = opening(on, g.w, g.h, Math.max(0.6, hair / 7)), total = on.reduce((s, v) => s + +(v >= 0.5), 0)
  return { inks, whites, frail: 1 - kept.reduce((s, v) => s + v, 0) / Math.max(1, total) }
}

/** A segment that has no length on any master says nothing: it goes from all of them. */
const tidy = (per: Contour[][]): Contour[][] => {
  const dead = per[0].map((c, ci) => c.map((_, si) => per.every((cs) => { const s = cs[ci][si]; return Math.hypot(s.p0.x - s.p1.x, s.p0.y - s.p1.y) < 0.4 && (s.kind === 'L' || Math.hypot(s.c1.x - s.p0.x, s.c1.y - s.p0.y) + Math.hypot(s.c2.x - s.p1.x, s.c2.y - s.p1.y) < 0.8) })))
  return per.map((cs) => cs.map((c, ci) => {
    const keep = c.filter((_, si) => !dead[ci][si])
    return keep.map((s, i): Seg => ({ ...s, p1: keep[(i + 1) % keep.length].p0 }))
  }))
}

/** Gap of the letters that lend (H and O), in font units, past which the knobs are drawing another typeface. */
const STRANGE = 12
/** A bar this thin beside its stem is a hair. */
const HAIR = 0.35
/** Knobs for the skeletons a hand dresses: as heavy as its whole stroke, whatever the range of the knobs, and without the library's own ends. */
const skeletonFor = (q: Params, h: Hand, xh: number, ch: number, seen: Record<string, Letter>) => {
  const of = (name: 'o' | 'O') => { const l = seen[name], b = l && inkOf(l.contours).box; return b ? { w: b.xMax - b.xMin, left: b.xMin, right: l.advance - b.xMax } : undefined }
  const make = (p: Post, ring: Hoop | undefined, name: 'o' | 'O', at: number, sides: [number, number]) => {
    const V = p.xr - p.xl, thin = ring ? Math.min(1, (ring.out.y - ring.in.y) / (ring.out.x - ring.in.x)) : h.barT / V, o = of(name), base: Params = { ...q, xHeight: xh, capHeight: ch, weight: V, contrast: clamp(1 - Math.min(thin, h.barT / V), 0, 0.85), stress: 0, roundComp: 1, serif: 'none', terminal: 'flat', slant: 0, spacing: 1, width: 1 }
    const width = o ? clamp(o.w / (at * (name === 'O' ? 0.82 : 0.7) + V * 1.25), 0.5, 2) : q.width, plain = buildGlyph({ name, unicode: null, category: name === 'O' ? 'upper' : 'lower', draw: name === 'O' ? drawUpperO : drawO }, resolve({ ...base, width })), lib = plain.lsb + plain.rsb, own = sides[0] + sides[1]
    return resolve({ ...base, width, spacing: lib > 1 ? own / lib : q.spacing })
  }
  const l = of('o'), u = of('O'), low = h.low ?? h.left
  return { low: make(low, h.lowHoop ?? h.hoop, 'o', xh, l ? [l.left, l.right] : [0, 0]), cap: make(h.left, h.hoop ?? h.lowHoop, 'O', ch, u ? [u.left, u.right] : [0, 0]) }
}

/** Knobs and drawings for the letters the designer has not drawn, in the hand of the ones there are. Nothing drawn is touched. */
export const completeFrom = (p: Project, opts: FitOpts & { /** dress the letters the parts do not reach with the drawn stem, bar and bowl (default true) */ borrow?: boolean; /** thin the light diagonals of a dry high contrast hand (default false: it takes a stencil for a didone) */ hair?: boolean } = {}): Completion => {
  const fit = fitKnobs(p, opts), drawn = new Set(drawnNames(p)), defs = glyphDefs(p.charset, p.library).filter((d) => !d.base && d.category !== 'space' && d.name !== '.notdef'), home = Math.max(0, p.masters.indexOf(defaultMaster(p)))
  const own = (d: GlyphDef): Deltas | undefined => (d.category === 'upper' ? fit.caps : undefined), byName = new Map(defs.map((d) => [d.name, d]))
  const knobs = p.masters.map((m, i): Params => ({ ...masterParams(m), ...fit.masters[i].params }))
  const plus = (q: Params, d?: Deltas): Params => (d ? Object.entries(d).reduce((a, [k, v]) => ({ ...a, [k]: a[k as NumericParam] + v! }), q) : q)
  const library = (name: string, i: number) => { const d = byName.get(name)!; return libraryLetter(d, plus(knobs[i], own(d))) }

  // letters as seen, set upright; each layer leans back at the end exactly as much
  const wanted = ['n', 'h', 'u', 'o', 'H', 'O', 'p', 'd', 'b', 'q', 'six', 'nine'].filter((n) => drawn.has(n)), raw = p.masters.map((m) => seenLetters(p, m, wanted)), leans = raw.map((ls, i) => leanOf(ls) ?? knobs[i].slant)
  const up = raw.map((ls, i) => straighten(ls, leans[i])), all = (n: string): Letter[] | null => (up.every((ls) => ls[n]) ? up.map((ls) => ls[n]) : null)
  // heights as drawn: a knob may not reach that far
  const xh = knobs.map((q, i) => fit.masters[i].read.xHeight ?? q.xHeight), ch = knobs.map((q, i) => fit.masters[i].read.capHeight ?? q.capHeight), slabs = knobs[0].serif !== 'none', book = knobs[0].serif === 'bracket'
  const none = (what: string) => `falta dibujar ${what}`
  const read = <T,>(n: string, f: (per: Letter[]) => Reading<T>): Reading<T> => { const per = all(n); return per ? f(per) : none(`la ${n}`) }
  const legged = (n: string) => read<Split>(n, (per) => splitStem(per, home, xh, [0.35, 1.02]))
  const tried = legged('n'), fromH = typeof tried === 'string' ? legged('h') : null, turned = typeof tried === 'string' && drawn.has('u') && !drawn.has('n') && !slabs && all('u') && !all('u')!.some((l, i) => footed('u', l, xh[i])) ? splitStem(all('u')!.map((l, i) => flip(l, xh[i])), home, xh, [0.35, 1.02]) : null
  const [nName, nParts]: [string, Reading<Split>] = fromH && typeof fromH !== 'string' ? ['h', fromH] : turned && typeof turned !== 'string' ? ['u', turned] : ['n', tried]
  const parts = { n: nParts, H: read<Split>('H', (per) => splitStem(per, home, ch, [0.22, 0.8])), o: read<Ring>('o', (per) => readRing(per, home)), O: read<Ring>('O', (per) => readRing(per, home)) }
  const sans = (p.library ?? 'sans') === 'sans'

  const kits = p.masters.map((_, i): Kit => {
    const at = <T,>(r: Reading<T>) => (typeof r === 'string' ? undefined : r[i])
    return { c: resolve({ ...knobs[i], slant: 0 }), C: resolve({ ...plus(knobs[i], fit.caps), slant: 0 }), n: at(parts.n), tall: nName === 'h', xh: xh[i], H: at(parts.H), o: at(parts.o), O: at(parts.O), seen: up[i], sides: (name) => library(name, i) }
  })

  const layered = (per: Letter[]): Drawing => {
    const contours = tidy(per.map((l) => l.contours))
    return { kind: 'outline', masters: Object.fromEntries(p.masters.map((m, i): [string, OutlineLayer] => [m.id, { d: contoursToSvgPath(contours[i].map((c) => mapContour(c, skewX(leans[i])))), adv: Math.round(per[i].advance), ...(knobs[i].slant && { slant: knobs[i].slant }), spacing: knobs[i].spacing }])) }
  }
  /** Why a letter made of parts is worse than the one the knobs give, or null. */
  const flaw = (name: string, per: Letter[]): string | null => {
    const sig = signature(per[0].contours)
    if (per.some((l) => signature(l.contours) !== sig)) return 'los pesos no quedan compatibles'
    for (const [i, l] of per.entries()) {
      const lib = library(name, i), a = bounds(l.contours), b = bounds(lib.contours)
      if (!a || !b || l.contours.flat().some((s) => !Number.isFinite(s.p0.x + s.p0.y))) return 'el resultado queda vacío'
      const hair = Math.min(knobs[i].weight * (1 - knobs[i].contrast), 60) * 0.12, u = shapeOf(l.contours, hair), v = shapeOf(lib.contours, hair)
      if (u.inks !== v.inks || u.whites !== v.whites) return 'al unir las piezas se cierra o se parte la forma'
      if (u.frail > v.frail + 0.03) return 'al unir las piezas quedan astillas'
      if (Math.abs(a.xMax - a.xMin - b.xMax + b.xMin) > Math.max(0.35 * (b.xMax - b.xMin), knobs[i].weight * 2.3) || Math.abs(a.yMax - b.yMax) > 70 || Math.abs(a.yMin - b.yMin) > 70) return 'las proporciones se alejan demasiado de la familia'
    }
    return null
  }

  const { H = 0, O = H } = fit.masters[home].error, miss = Math.min(H, O)
  // a hand no knob can imitate lends its own strokes to the library's skeletons
  const hands = opts.borrow === false || !sans ? [] : up.map((ls, i) => readHand(ls, typeof parts.n === 'string' ? undefined : parts.n[i])), rough = hands.length > 0 && hands.every((h): h is Hand => !!h) && ((hands[home] as Hand).threads > 1 || miss > STRANGE || (!book && isRough(hands[home] as Hand, slabs)))
  const skeletons = rough ? (hands as Hand[]).map((h, i) => skeletonFor(knobs[i], h, xh[i], ch[i], up[i])) : []
  const dressed = (d: GlyphDef): Letter[] | string => skeletons.map(({ low, cap }, i): Letter => {
    const c = d.category === 'upper' ? cap : low, drawn = d.draw(c), contours = [...wear(drawn, c, hands[i] as Hand, d.category === 'lower'), ...(drawn.contours ?? [])], plain = buildGlyph({ ...d, draw: () => drawn }, c), b = bounds(contours)!
    // the cell of the library's letter around the ink of its strokes; what sticks out of them hangs over
    const a = bounds([...drawn.strokes.flatMap((s) => expandStroke(s, c.pen)), ...(drawn.contours ?? [])])!, dx = plain.lsb - a.xMin
    return b ? { contours: shift(contours, dx), advance: plain.advance } : { contours: [], advance: 0 }
  })
  // a dry hand of thick and thin: the knobs give both diagonals nearly the same weight, its bar says how thin the light one is
  const dry = opts.hair && !rough && !book && hands.length > 0 && hands.every((h): h is Hand => !!h && h.barT < (h.left.xr - h.left.xl) * HAIR)
  const thinned = (d: GlyphDef): Letter[] => p.masters.flatMap((_, i) => {
    const c = kits[i][d.category === 'upper' ? 'C' : 'c'], h = hands[i] as Hand, thin = hairlines(d.name, d.draw(c), c, h.left.xr - h.left.xl, h.barT)
    return thin ? [buildGlyph({ ...d, draw: () => thin }, c)] : []
  })
  // the open bowls of the recipes end as the knobs say: a hand with ends of its own puts them there too
  const borrowed = (l: CompletedLetter): CompletedLetter => {
    const d = byName.get(l.name)!
    if (dry && !l.drawing && 'lower upper'.split(' ').includes(d.category) && !p.glyphEdits[l.name]) {
      const per = thinned(d), drawing = per.length === p.masters.length && per.every((x) => signature(x.contours) === signature(per[0].contours)) ? layered(per) : null
      return drawing && !drawingProblem(drawing, p.masters.map((m) => m.id)) ? { name: l.name, how: 'partes', from: ['H'], drawing, why: 'los trazos que suben toman el hilo de la barra de la H' } : l
    }
    const ends = rough && 'ceCG'.includes(l.name) && l.name.length === 1 && !(hands[home] as Hand).left.plain.foot
    if (!rough || (l.drawing && !ends) || !'lower upper figure'.split(' ').includes(d.category) || p.glyphEdits[l.name]) return l
    const per = dressed(d) as Letter[]
    if (per.some((x) => !x.contours.length || signature(x.contours) !== signature(per[0].contours) || x.contours.flat().some((s) => !Number.isFinite(s.p0.x + s.p0.y)))) return l
    const drawing = layered(per)
    return drawingProblem(drawing, p.masters.map((m) => m.id)) ? l : { name: l.name, how: 'partes', from: ['n', 'o', 'H', 'O'].filter((n) => drawn.has(n)), drawing, why: 'el esqueleto de las perillas, vestido con el asta, la barra y el anillo dibujados' }
  }

  const letters = defs.filter((d) => !drawn.has(d.name) && !(d.name === 'dotlessi' || d.name === 'dotlessj' ? drawn.has(d.name.at(-1)!) : false)).map((d): CompletedLetter => {
    const { name } = d, deltas = own(d), knob = (why: string): CompletedLetter => ({ name, how: 'perillas', from: fit.from, ...(deltas && { deltas }), why })
    const e = p.glyphEdits[name]
    if (e?.nudges?.length || e?.retouch) return { ...knob('ya tiene correcciones tuyas sobre las perillas'), deltas: undefined }
    // its own numbers stay; what it says nothing about follows the drawn capitals
    if (e?.paramDeltas) { const more = Object.entries(deltas ?? {}).filter(([k]) => !(k in e.paramDeltas!)); return { ...knob('conserva sus correcciones sobre las perillas'), deltas: more.length ? (Object.fromEntries(more) as Deltas) : undefined } }
    const twin = TURNED[name], pair = twin && drawn.has(twin) && !(slabs && twin.length === 1) ? all(twin) : null
    const build = (from: string[], why: string, per: Letter[] | string): CompletedLetter | string => {
      if (typeof per === 'string') return per
      const bad = flaw(name, per)
      if (bad) return bad
      const drawing = layered(per), problem = drawingProblem(drawing, p.masters.map((m) => m.id))
      return problem ? 'los pesos no quedan compatibles' : { name, how: 'partes', from, drawing, why }
    }
    const figure = name === 'six' || name === 'nine', stemmed = 'pdbq'.includes(name)
    let upside: string | undefined
    if (pair && (figure || name === 'n' || stemmed)) {
      const got = !figure && pair.some((l, i) => footed(twin, l, xh[i])) ? `la ${twin} lleva remates y de cabeza quedarían al revés` : build([twin], `la ${twin === 'nine' ? '9' : twin === 'six' ? '6' : twin} de cabeza`, pair.map((l, i) => { const t = flip(l, figure ? ch[i] : xh[i]); return stemmed ? stretch(t, xh[i], name === 'd' || name === 'b' ? knobs[i].ascender : knobs[i].descender) : t }))
      if (typeof got !== 'string') return got
      upside = got
    }
    const recipe = RECIPES[name]
    if (!recipe) return knob('no comparte piezas con las letras dibujadas')
    if (!sans) return knob('esta biblioteca ya tiene su propio trazo')
    if (book && !BOOK.has(name)) return knob('la romana la dibuja entera, con sus propios remates')
    const missing = recipe.from.map((k) => parts[k]).find((r): r is string => typeof r === 'string')
    if (missing) return knob(upside ?? missing)
    const from = recipe.from.map((k) => (k === 'n' ? nName : k)), got = build(from, recipe.why, recipe.make(kits, home))
    return typeof got === 'string' ? knob(got) : got
  }).map(borrowed)
  return { params: Object.fromEntries(fit.masters.map((m) => [m.id, m.params])), letters, fit }
}

/** The project with a completion in it (only `names`, or all): knobs set, letters added, and the drawn ones told what they were drawn with, so they stay exactly as they are. */
export const applyCompletion = (p: Project, c: Completion, names = c.letters.map((l) => l.name)): Project => {
  const chosen = c.letters.filter((l) => names.includes(l.name)), masters = p.masters.map((m) => ({ ...m, params: { ...m.params, ...c.params[m.id] } }))
  const kept = p.blank && [...new Set([...p.blank.kept, ...chosen.filter((l) => l.how === 'perillas').map((l) => l.name)])]
  return { ...p, masters, glyphEdits: fillEdits(p, masters, Object.fromEntries(chosen.map((l) => [l.name, { drawing: l.drawing, paramDeltas: l.deltas }]))), ...(kept && { blank: { kept } }) }
}
