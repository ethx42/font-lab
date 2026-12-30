import type { Glyph } from './build'
import type { Contour } from './geometry'
import { glyphToIR, kerningToIR, type FontIR, type IRSupport } from './ir'
import { type Project, buildMaster, buildWithParams, isStatic, kernFor, paramsAt, projectToIR } from './project'

/**
 * The engine draws every weight afresh; a variable font only blends its sources in a straight line. Where both part ways
 * by this much or more (font units), the letter takes a support: one more source, at that weight, for that letter alone.
 * An outline this close also has its box this close. The kerning engine itself drops any pair under 10.
 */
export const FAITHFUL = { advance: 3, outline: 5, kern: 10 } as const
/** What the file adds on its own: whole coordinates and advances, and quadratic curves within one unit. */
const SLACK = { advance: 1, outline: 1.5, kern: 2.5 } as const
/** Most cuts a letter may ask for on each axis. A pair, which weighs a few bytes, takes the ones it needs. */
export const MAX_CUTS = 3
/** A font of a few letters weighs mostly what every font carries: it always has room for this much more. */
const FEW = 4000
/**
 * Room for supports, in points of a master. The file keeps one outline and, for every other source, its differences; on compiled
 * families that first outline weighs about 0.65 of a source, so this lets the WOFF2 grow by about 0.7, with a margin before 1.8 times: the same font compresses a little differently on each system.
 */
export const roomOf = (masters: number, points: number) => FEW + 0.74 * (masters - 0.35) * points

/** What one kerning value of a support weighs beside those points: about 4 bytes of WOFF2, as 20 numbers of an outline do. */
const PAIR = 20

type Loc = Record<string, number>
/** What still differs after the supports, and why nothing else was added. */
export type Strayed = { name: string; kind: 'glyph' | 'kern'; at: Loc; by: number; why: 'cuts' | 'room' }
export type Supports = { list: IRSupport[]; strayed: Strayed[]; /** false: several axes without a master on every corner, or more than two; nobody can tell */ known: boolean }

const uniq = (xs: number[]) => [...new Set(xs)].sort((a, b) => a - b)
const halved = (xs: number[]) => uniq([...xs, ...xs.slice(1).map((x, i) => (x + xs[i]) / 2)])
const product = (axes: { tag: string; at: number[] }[]) => axes.reduce<Loc[]>((acc, { tag, at }) => acc.flatMap((l) => at.map((v) => ({ ...l, [tag]: v }))), [{}])

/** Steps an axis is looked at in, by how many axes there are; a grown face of a hundred thousand segments takes seconds per place, and only gets its named places and halfway between masters. */
const DENSITY = [20, 4]
const HEAVY = 200_000
/** Where the font is held to the engine: masters, named weights, and between them until no gap is wider than a step. */
export const probesOf = (p: Project, segments = 0) =>
  p.axes.map((a) => {
    const own = uniq(p.masters.map((m) => m.location[a.tag])), lo = own[0], hi = own[own.length - 1], step = (hi - lo) / (DENSITY[p.axes.length - 1] ?? 1)
    const named = p.instances.map((i) => i.location[a.tag] ?? a.default).filter((v) => v > lo && v < hi)
    const fill = (xs: number[]) => xs.flatMap((x, i) => { const gap = i ? x - xs[i - 1] : 0, n = gap ? Math.max(1, Math.ceil(gap / step - 1e-9)) : 1; return Array.from({ length: n }, (_, k) => x - (gap * (n - 1 - k)) / n) })
    return { tag: a.tag, own, named: new Set(named), at: segments > HEAVY ? uniq([...halved(own), ...named]) : uniq(fill(uniq([...own, ...named]))) }
  })
/** Segments of all the masters together: what makes a face heavy. */
export const segmentsOf = (masters: Glyph[][]) => masters.reduce((s, gs) => s + gs.reduce((a, g) => a + g.contours.reduce((n, c) => n + c.length, 0), 0), 0)

/** Every control point of an outline, x and y in turn, whatever the kind of its segments. */
const pointsOf = (cs: Contour[]) => Float64Array.from(cs.flatMap((c) => c.flatMap((s) => (s.kind === 'L' ? [s.p0.x, s.p0.y, s.p1.x, s.p1.y] : [s.p0.x, s.p0.y, s.c1.x, s.c1.y, s.c2.x, s.c2.y, s.p1.x, s.p1.y]))))
/** Points per segment, contour by contour: two drawings blend only when these agree. */
const shapeOf = (cs: Contour[]) => cs.map((c) => c.map((s) => s.kind).join('')).join('|')

/** Samples per segment: a grown contour of a thousand short ones needs few. */
const stepsOf = (kinds: string) => (kinds.length > 200 ? 3 : 12)
/** A contour as a line of samples, as many per segment, so the same index is the same place on another drawing. */
const samples = (pts: Float64Array, from: number, kinds: string, steps: number) => {
  const out = new Float64Array(kinds.length * steps * 2)
  for (let s = 0, i = from, o = 0; s < kinds.length; s++) {
    const line = kinds[s] === 'L'
    for (let k = 0; k < steps; k++, o += 2) {
      const t = k / steps, m = 1 - t
      for (let d = 0; d < 2; d++)
        out[o + d] = line ? m * pts[i + d] + t * pts[i + 2 + d] : m * m * m * pts[i + d] + 3 * m * m * t * pts[i + 2 + d] + 3 * m * t * t * pts[i + 4 + d] + t * t * t * pts[i + 6 + d]
    }
    i += line ? 4 : 8
  }
  return out
}
/** Farthest any sample of `a` lies from the line of `b`, looked for within two segments of its own place; past `stop` it is far enough. Both squared. */
const reach = (a: Float64Array, b: Float64Array, steps: number, stop: number, known = 0) => {
  const n = a.length / 2, span = Math.min(2 * steps, n >> 1)
  let worst = known
  for (let i = 0; i < n && worst < stop; i++) {
    const x = a[2 * i], y = a[2 * i + 1]
    let best = Infinity
    for (let q = 0; q <= 2 * span && best > worst; q++) {
      // from its own place outwards: the near ones answer first
      const k = q & 1 ? (q + 1) >> 1 : -(q >> 1), j = (i + k + n) % n, h = (j + 1) % n, ax = b[2 * j], ay = b[2 * j + 1], dx = b[2 * h] - ax, dy = b[2 * h + 1] - ay, l = dx * dx + dy * dy
      const t = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l)) : 0, ex = ax + dx * t - x, ey = ay + dy * t - y
      best = Math.min(best, ex * ex + ey * ey)
    }
    worst = Math.max(worst, best)
  }
  return worst
}
/** Distance between the curves of two drawings with the same structure; under `enough` its size is not worth knowing, and `quick` only tells on which side it falls. */
const apart = (a: Float64Array, b: Float64Array, shape: string, enough: number, quick = false) => {
  let far = 0
  for (let i = 0; i < a.length; i += 2) far = Math.max(far, (a[i] - b[i]) ** 2 + (a[i + 1] - b[i + 1]) ** 2)
  // a Bézier strays from another no more than their control points do
  if (far < enough * enough) return 0
  const stop = quick ? enough * enough : Infinity
  // what is known to be less than the limit is not worth measuring: almost every point is told by the first segment it meets
  const known = quick ? stop * (1 - 1e-12) : 0
  let worst = 0, from = 0
  for (const kinds of shape.split('|')) {
    const steps = stepsOf(kinds), x = samples(a, from, kinds, steps), y = samples(b, from, kinds, steps)
    worst = Math.max(worst, reach(x, y, steps, stop, known), reach(y, x, steps, stop, known))
    if (worst >= stop) break
    for (const k of kinds) from += k === 'L' ? 4 : 8
  }
  return quick && worst < stop ? 0 : Math.sqrt(worst)
}

type Axis = ReturnType<typeof probesOf>[number]
type Distance = { ratio: number; by: number; /** over the limit itself, without the margin kept for the file */ past: boolean }
/** Something the file blends, a letter or a kerning pair: how far from the engine a blend of some of its drawings ends (1 = the limit), and what a support costs. */
type Item = { name: string; kind: 'glyph' | 'kern'; cost: number; strays: (at: number, mix: Mix, quick?: boolean) => Distance; fits: (at: number) => boolean }
/** Places by their number, each with its share. */
type Mix = [number, number][]
type Cuts = Record<string, number[]>
type Pick = { cuts: Cuts; places: number[]; v: Verdict }
type Verdict = { failed: number; worst: Distance & { at: Loc } }

/** The sources a place is blended from, each with its share: the corners of its cell, as the font does it. */
const cellOf = (axes: Axis[], cuts: Cuts, at: Loc) =>
  axes.reduce<[Loc, number][]>((acc, a) => {
    const stops = cuts[a.tag]?.length ? uniq([...a.own, ...cuts[a.tag]]) : a.own, v = at[a.tag], i = stops.findIndex((s) => s >= v)
    if (stops[i] === v) return acc.map(([l, w]) => [{ ...l, [a.tag]: v }, w])
    const t = (v - stops[i - 1]) / (stops[i] - stops[i - 1])
    return acc.flatMap(([l, w]): [Loc, number][] => [[{ ...l, [a.tag]: stops[i - 1] }, w * (1 - t)], [{ ...l, [a.tag]: stops[i] }, w * t]])
  }, [[{}, 1]])

const key = (l: Loc) => Object.values(l).join(' ')
/** The sources a letter gains with these cuts: one on every crossing with the other axes. */
const placesOf = (axes: Axis[], cuts: Cuts) => {
  const own = new Set(product(axes.map((a) => ({ tag: a.tag, at: a.own }))).map(key))
  return product(axes.map((a) => ({ tag: a.tag, at: uniq([...a.own, ...(cuts[a.tag] ?? [])]) }))).filter((l) => !own.has(key(l)))
}

const better = (a: Pick, b: Pick) => {
  const by = a.v.failed - b.v.failed || (a.v.failed ? a.v.worst.ratio - b.v.worst.ratio : 0) || a.places.length - b.places.length
  return by < 0
}

const NONE: Supports = { list: [], strayed: [], known: true }

/** The supports a variable font needs to give back what the engine draws. `only`: the letters to look at, without the kerning. */
export const supportsOf = (p: Project, only?: Set<string>, masters = p.masters.map((m) => buildMaster(p, m, only))): Supports => {
  if (!p.axes.length || p.masters.length < 2 || isStatic(p)) return NONE
  if (p.axes.length > DENSITY.length) return { ...NONE, known: false }
  const axes = probesOf(p, segmentsOf(masters))
  // a master on every corner, told before drawing anything
  if (axes.reduce((n, a) => n * a.own.length, 1) > p.masters.length || product(axes.map((a) => ({ tag: a.tag, at: a.own }))).some((l) => !p.masters.some((m) => axes.every((a) => m.location[a.tag] === l[a.tag])))) return { ...NONE, known: false }
  const places = product(axes)
  const drawn = places.map((l) => {
    const own = p.masters.findIndex((m) => axes.every((a) => m.location[a.tag] === l[a.tag]))
    const params = own < 0 ? paramsAt(p, l) : p.masters[own].params, glyphs = own < 0 ? buildWithParams(p, params, only) : masters[own]
    const pts = glyphs.map((g) => pointsOf(g.contours)), shapes = glyphs.map((g) => shapeOf(g.contours))
    return { glyphs, pts, shapes, advances: glyphs.map((g) => Math.round(g.advance)), kern: only ? new Map<string, number>() : new Map(kernFor(p, glyphs, params).map((k) => [`${k.left} ${k.right}`, k.value])) }
  })
  const numbers = new Map(places.map((l, i) => [key(l), i])), numberOf = (l: Loc) => numbers.get(key(l))!
  const owns = p.masters.map((m) => drawn[numberOf(Object.fromEntries(axes.map((a) => [a.tag, m.location[a.tag]])))])
  const letters = owns[0].glyphs.flatMap((g: Glyph, i): Item[] => {
    const shape = owns[0].shapes[i]
    // masters that do not blend are another check's business, and no font comes out of them
    if (owns.some((o) => o.shapes[i] !== shape)) return []
    const mixed = new Float64Array(owns[0].pts[i].length)
    return [{
      name: g.name, kind: 'glyph', cost: mixed.length,
      fits: (l) => drawn[l].shapes[i] === shape,
      strays: (at, mix, quick) => {
        const here = drawn[at], advance = Math.abs(mix.reduce((s, [l, w]) => s + w * drawn[l].advances[i], 0) - here.advances[i])
        const a = advance / (FAITHFUL.advance - SLACK.advance)
        if (here.shapes[i] !== shape) return { ratio: Infinity, by: Infinity, past: true }
        mixed.fill(0)
        for (const [l, w] of mix) { const q = drawn[l].pts[i]; for (let k = 0; k < q.length; k++) mixed[k] += w * q[k] }
        const limit = FAITHFUL.outline - SLACK.outline, by = apart(mixed, here.pts[i], shape, limit, quick)
        return a > by / limit ? { ratio: a, by: advance, past: advance >= FAITHFUL.advance } : { ratio: by / limit, by, past: by >= FAITHFUL.outline }
      },
    }]
  })
  const pairs = [...new Set(drawn.flatMap((d) => [...d.kern.keys()]))].map((name): Item => {
    const values = drawn.map((d) => d.kern.get(name) ?? 0)
    return {
      name, kind: 'kern', cost: PAIR, fits: () => true,
      strays: (at, mix) => {
        const by = Math.abs(mix.reduce((s, [l, w]) => s + w * values[l], 0) - values[at])
        return { ratio: by / (FAITHFUL.kern - SLACK.kern), by, past: by >= FAITHFUL.kern }
      },
    }
  })

  const all = axes.flatMap((a) => a.at.filter((v) => !a.own.includes(v)).map((v) => ({ tag: a.tag, v })))
  /** What some cuts mean is the same for every letter: the sources they add, and what each place is blended from. */
  type Plan = { places: number[]; cells: { at: number; mix: Mix; id: string }[] }
  const plans = new Map<string, Plan>()
  const planOf = (cuts: Cuts) => {
    const id = JSON.stringify(cuts), was = plans.get(id)
    if (was) return was
    const cells = places.map((l, at) => ({ at, mix: cellOf(axes, cuts, l).map(([m, w]): [number, number] => [numberOf(m), w]) })).filter((c) => c.mix.length > 1)
    const plan: Plan = { places: placesOf(axes, cuts).map(numberOf), cells: cells.map((c) => ({ ...c, id: [c.at, ...c.mix.map(([l]) => l)].join(' ') })) }
    plans.set(id, plan)
    return plan
  }
  const judge = (it: Item, cuts: Cuts, seen: Map<string, Distance>): Verdict => {
    const v: Verdict = { failed: 0, worst: { ratio: 0, by: 0, past: false, at: places[0] } }
    for (const { at, mix, id } of planOf(cuts).cells) {
      let s = seen.get(id)
      if (!s) seen.set(id, (s = it.strays(at, mix)))
      if (s.ratio >= 1) v.failed++
      if (s.ratio > v.worst.ratio) v.worst = { ...s, at: places[at] }
    }
    return v
  }
  const picked = (it: Item, cuts: Cuts, seen: Map<string, Distance>): Pick => ({ cuts, places: planOf(cuts).places, v: judge(it, cuts, seen) })
  /** One axis: the fewest cuts that leave the fewest places out, exactly, since what happens between two sources depends on them alone. */
  const along = (it: Item, seen: Map<string, Distance>): Pick => {
    // with one axis, the number of a place is its position along it
    const { tag, own, at, named } = axes[0]
    /** Places left out between two sources; it stops counting past `enough`. */
    const out = (i: number, j: number, enough: number) => {
      let n = 0
      for (let k = i + 1; k < j && n <= enough; k++) { const t = (at[k] - at[i]) / (at[j] - at[i]); if (it.strays(k, [[i, 1 - t], [j, t]], true).ratio >= 1) n++ }
      return n
    }
    const between = new Map<number, { n: number; upTo: number }>(), gap = (i: number, j: number, enough: number) => {
      const id = i * at.length + j, was = between.get(id)
      if (was && (was.n <= was.upTo || was.n > enough)) return was.n
      const n = out(i, j, enough)
      between.set(id, { n, upTo: enough })
      return n
    }
    const most = it.kind === 'kern' ? at.length : MAX_CUTS, usable = at.map((v, i) => own.includes(v) || it.fits(i))
    // ways[c]: the best chain of sources that ends here with c cuts behind it
    type Way = { left: number; cuts: number[]; named: number }
    const ways: Map<number, Way>[] = [new Map([[0, { left: 0, cuts: [], named: 0 }]])]
    for (let j = 1; j < at.length; j++) {
      ways[j] = new Map()
      if (!usable[j]) continue
      const master = own.includes(at[j])
      for (let i = j - 1; i >= 0; i--) {
        for (const [c, w] of ways[i]) {
          const n = c + (master ? 0 : 1), was = ways[j].get(n)
          if (n > most || (was && w.left > was.left)) continue
          const way = { left: w.left + gap(i, j, was ? was.left - w.left : Infinity), cuts: master ? w.cuts : [...w.cuts, at[j]], named: w.named + (!master && named.has(at[j]) ? 1 : 0) }
          if (!was || way.left < was.left || (way.left === was.left && way.named > was.named)) ways[j].set(n, way)
        }
        // no chain jumps over a master
        if (own.includes(at[i])) break
      }
    }
    const best = [...ways[at.length - 1]].sort(([a, x], [b, y]) => x.left - y.left || a - b)[0][1]
    return picked(it, { [tag]: best.cuts }, seen)
  }
  /** Two axes: one cut at a time, each the one that settles most, then the cheapest. */
  const across = (it: Item, seen: Map<string, Distance>, before: Verdict): Pick => {
    let pick: Pick = { cuts: {}, places: [], v: before }
    while (pick.v.failed) {
      const next = all.filter((c) => !pick.cuts[c.tag]?.includes(c.v) && (it.kind === 'kern' || (pick.cuts[c.tag]?.length ?? 0) < MAX_CUTS))
        .map((c) => picked(it, { ...pick.cuts, [c.tag]: [...(pick.cuts[c.tag] ?? []), c.v] }, seen)).filter((x) => x.places.every(it.fits))
      const best = next.length ? next.reduce((a, b) => (better(b, a) ? b : a)) : pick
      if (best === pick || !better(best, pick)) break
      pick = best
    }
    if (it.kind === 'kern' && pick.v.failed) return picked(it, Object.fromEntries(axes.map((a) => [a.tag, a.at.filter((v) => !a.own.includes(v))])), seen)
    return pick
  }
  const strayed: Strayed[] = [], chosen: { it: Item; places: number[]; before: Verdict }[] = []
  for (const it of [...letters, ...pairs]) {
    const seen = new Map<string, Distance>(), before = judge(it, {}, seen)
    if (!before.failed) continue
    const pick = axes.length === 1 ? along(it, seen) : across(it, seen, before)
    if (pick.v.worst.past) strayed.push({ name: it.name, kind: it.kind, at: pick.v.worst.at, by: pick.v.worst.by, why: 'cuts' })
    if (pick.places.length) chosen.push({ it, places: pick.places, before })
  }

  // the farthest from the engine come first, until the file has grown enough
  let room = roomOf(p.masters.length, letters.reduce((s, l) => s + l.cost, 0))
  const extra = new Map<string, IRSupport>()
  const at = (l: Loc) => extra.get(key(l)) ?? extra.set(key(l), { location: l, glyphs: {}, kerning: [] }).get(key(l))!
  for (const { it, places: ls, before } of chosen.sort((a, b) => b.before.worst.ratio - a.before.worst.ratio)) {
    const cost = it.cost * ls.length
    if (cost > room) {
      const was = strayed.findIndex((s) => s.name === it.name && s.kind === it.kind)
      if (was >= 0) strayed.splice(was, 1)
      if (before.worst.past) strayed.push({ name: it.name, kind: it.kind, at: before.worst.at, by: before.worst.by, why: 'room' })
      continue
    }
    room -= cost
    for (const l of ls) {
      if (it.kind === 'glyph') at(places[l]).glyphs[it.name] = glyphToIR(drawn[l].glyphs.find((g) => g.name === it.name)!)
      else at(places[l]).kerning.push(kerningToIR(...(it.name.split(' ') as [string, string]), drawn[l].kern.get(it.name) ?? 0))
    }
  }
  const order = (l: Loc) => axes.map((a) => l[a.tag])
  return { list: [...extra.values()].sort((a, b) => order(a.location).reduce((s, v, i) => s || v - order(b.location)[i], 0)), strayed, known: true }
}

/** The production IR plus the supports of its variable font: what a release compiles. */
export const releaseIR = (p: Project): FontIR => {
  const masters = p.masters.map((m) => buildMaster(p, m)), { list } = supportsOf(p, undefined, masters)
  return { ...projectToIR(p, masters), ...(list.length && { supports: list }) }
}
