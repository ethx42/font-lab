/** Espinas: rose thorns along the strokes and claws where they end. Each one is its own small shape rooted in the ink, and which ones there are is decided on the default weight: weights interpolate. */
import { type Contour, type Drawn, type Pt, type Stroke, TooComplex, bounds, contourArea, expandStroke, flatten, penThickness, registerSkin, reverseContour, segAt, sideBearing, type Ctx } from '@lab/engine'
import { pointInPoly } from '../geom'
import { stream } from '../rng'
import { inkOf } from './edge'
import { letterOf } from './names'

const add = (a: Pt, b: Pt, k = 1): Pt => ({ x: a.x + b.x * k, y: a.y + b.y * k })
const sub = (a: Pt, b: Pt): Pt => add(a, b, -1)
const len = (a: Pt) => Math.hypot(a.x, a.y)
const unit = (a: Pt): Pt => ((l) => ({ x: a.x / l, y: a.y / l }))(len(a) || 1)
const left = (t: Pt): Pt => ({ x: -t.y, y: t.x })
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/** What a letter may cost; with every knob at its top an ordinary one has 80 thorns and 700 edges. Decided on the default weight, or the weights would stop agreeing. */
const LIMITS = { step: 40, each: 120, thorns: 600, edges: 8000, reach: 2400 }

type Ink = (p: Pt) => boolean
/** A place on a line: segment and parameter, the same on every weight. */
type Spot = { seg: number; t: number }
/** The centre lines and closed outlines a thorn can grow from, read the same way. */
type Line = { segs: Contour; half: (s: Spot) => number; closed: boolean; ink: Ink; edges: number; points: Pt[] }

const lineOf = (s: Stroke, c: Ctx): Line => {
  const n = s.nodes.length, segs = s.segs.map((g, i): Contour[number] => { const p0 = s.nodes[i].p, p1 = s.nodes[(i + 1) % n].p; return g.kind === 'L' ? { kind: 'L', p0, p1 } : { kind: 'C', p0, c1: g.c1, c2: g.c2, p1 } })
  const wide = (i: number, t: Pt) => ((s.nodes[i % n].w ?? penThickness(c.pen, t)) * (s.nodes[i % n].ws ?? 1)) / 2
  const drawn = expandStroke(s, c.pen), polys = drawn.map((k) => flatten(k, 8))
  return { segs, closed: !!s.closed, points: drawn.flatMap((k) => k.map((g) => g.p0)), half: ({ seg, t }) => lerp(wide(seg, dirAt(segs[seg], 0)), wide(seg + 1, dirAt(segs[seg], 1)), t), ink: inkOf(polys), edges: polys.reduce((n, q) => n + q.length, 0) }
}
const dirAt = (s: Contour[number], t: number): Pt => unit(sub(segAt(s, Math.min(1, t + 0.02)), segAt(s, Math.max(0, t - 0.02))))
const lengths = (segs: Contour) => segs.map((s) => { const p = flatten([s], 8); return [...p, s.p1].reduce((n, q, i, a) => (i ? n + len(sub(q, a[i - 1])) : 0), 0) })
/** The spot at a share of the whole length. */
const spotAt = (ls: number[], u: number): Spot => {
  let d = u * ls.reduce((a, b) => a + b, 0)
  for (let seg = 0; seg < ls.length; seg++) { if (d <= ls[seg] || seg === ls.length - 1) return { seg, t: Math.min(1, d / (ls[seg] || 1)) }; d -= ls[seg] }
  return { seg: 0, t: 0 }
}
/** Most of the outline lies in the other one. */
const inside = (c: Contour, q: Pt[]) => c.filter((s) => pointInPoly(segAt(s, 0.5), q)).length > c.length / 2
/** How far a thorn can go before it meets ink. */
const clear = (all: Ink[], p: Pt, d: Pt, most: number) => {
  for (let k = 8; k < Math.min(most, LIMITS.reach); k += 8) { const q = add(p, d, k); if (all.some((ink) => ink(q))) return k }
  return most
}

/** A thorn on an edge, clockwise like every stroke: it leaves the stroke along it, on both sides, and hooks towards `lean`. */
const thorn = (root: Pt, out: Pt, lean: Pt, length: number, base: number, hook: number, sink: number): Contour => {
  const aim = unit(add(out, lean, 0.45 + 0.5 * hook)), tip = add(add(root, aim, length), lean, length * 0.28 * hook), bend = unit(add(aim, lean, 0.9 * hook)), hand = lean.x * out.y - lean.y * out.x > 0 ? 1 : -1
  const a = add(add(root, lean, -base * 1.15), out, -2.5), b = add(add(root, lean, base * 0.95), out, -2.5), end = left(bend)
  const t1 = add(tip, end, hand * 1.6), t2 = add(tip, end, -hand * 1.6), deep = add(root, out, -sink)
  const c: Contour = [
    { kind: 'C', p0: a, c1: add(a, lean, base * 0.95), c2: add(t1, bend, -length * 0.55), p1: t1 },
    { kind: 'L', p0: t1, p1: t2 },
    { kind: 'C', p0: t2, c1: add(t2, bend, -length * 0.42), c2: add(b, lean, -base * 0.62), p1: b },
    { kind: 'L', p0: b, p1: deep },
    { kind: 'L', p0: deep, p1: a },
  ]
  return hand > 0 ? c : reverseContour(c)
}
/** A claw: from the two corners of the stroke's end, on past it to a point that bends to one side. */
const claw = (a: Pt, b: Pt, out: Pt, length: number, bend: number): Contour => {
  const n = left(out), half = len(sub(a, b)) / 2, root = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, aim = unit(add(out, n, bend)), tip = add(add(root, out, length), n, bend * (length * 0.55 + half * 0.6)), w = left(aim)
  const t1 = add(tip, w, 1.6), t2 = add(tip, w, -1.6), go = len(sub(tip, root)), a0 = add(a, out, -half * 0.5), b0 = add(b, out, -half * 0.5)
  return [
    { kind: 'L', p0: a0, p1: a },
    { kind: 'C', p0: a, c1: add(a, out, go * 0.42), c2: add(t1, aim, -go * 0.4), p1: t1 },
    { kind: 'L', p0: t1, p1: t2 },
    { kind: 'C', p0: t2, c1: add(t2, aim, -go * 0.4), c2: add(b, out, go * 0.42), p1: b },
    { kind: 'L', p0: b, p1: b0 },
    { kind: 'L', p0: b0, p1: a0 },
  ]
}
/** How much the line turns around a spot: positive to the left. */
const turnAt = (s: Contour[number], t: number) => { const a = dirAt(s, Math.max(0, t - 0.2)), b = dirAt(s, Math.min(1, t + 0.2)); return Math.atan2(a.x * b.y - a.y * b.x, a.x * b.x + a.y * b.y) }

/** Everything a letter is made of, on one weight. */
const partsOf = (d: Drawn, c: Ctx) => {
  const strokes = d.strokes.map((s) => lineOf(s, c)), shapes = (d.contours ?? []).map((k) => flatten(k, 8))
  // a free outline is one body: its holes only make sense with it
  return { strokes, outlines: d.contours ?? [], shapes, edges: [...strokes.map((s) => s.edges), ...shapes.map((q) => q.length)].reduce((a, b) => a + b, 0), all: [...strokes.map((s) => s.ink), ...(shapes.length ? [inkOf(shapes)] : [])] }
}

registerSkin('espinas', {
  label: 'Espinas',
  note: 'Zarza: púas de rosal a lo largo de los trazos y garras en sus puntas. Funciona con eje variable.',
  on: 'strokes',
  seeded: true,
  knobs: {
    densidad: { label: 'Densidad', min: 0, max: 1, default: 0.5, step: 0.05, hint: 'cuántas púas por trazo' },
    largo: { label: 'Largo', min: 0.3, max: 2, default: 1, step: 0.05, hint: 'tamaño de las púas; nunca cierran un ojo' },
    gancho: { label: 'Gancho', min: 0, max: 1, default: 0.6, step: 0.05, hint: '0 = púa recta; 1 = uña curvada' },
    garras: { label: 'Garras', min: 0, max: 2, default: 0.8, step: 0.05, hint: 'cuánto se afilan las puntas del trazo; 0 las deja como están' },
    azar: { label: 'Azar', min: 0, max: 1, default: 0.5, step: 0.05, hint: '0 = púas iguales y a compás; 1 = zarza salvaje' },
  },
  dress: (drawn, ctx, glyph, { seed, knobs: { densidad, largo, gancho, garras, azar } }, home) => {
    const at0 = home(), now = partsOf(drawn, ctx), was = partsOf(at0.drawn, at0.ctx), letter = letterOf(glyph)
    const model = was.strokes.length === now.strokes.length && was.outlines.length === now.outlines.length ? was : now
    if (model.edges > LIMITS.edges) throw new TooComplex(`más de ${LIMITS.edges} tramos de contorno`)
    // what there is, and on which side, is decided with the measures of the default weight; only sizes follow this one
    const V = ctx.V, V0 = at0.ctx.V, step = Math.max(LIMITS.step, (at0.ctx.xh * 0.34) / (0.35 + 1.3 * densidad)), box = bounds([...drawn.strokes.flatMap((s) => expandStroke(s, ctx.pen)), ...now.outlines])!, box0 = bounds([...at0.drawn.strokes.flatMap((s) => expandStroke(s, at0.ctx.pen)), ...was.outlines])!
    // past the letter's sides there is only the room of its own margin
    const room = Math.min(sideBearing(ctx, drawn.left, 'lower'), sideBearing(ctx, drawn.right, 'lower')) * 0.6 + V * 0.12 + 8
    const fit = (p: Pt, d: Pt, l: number) => { const x = p.x + d.x * l, over = Math.max(box.xMin - room - x, x - box.xMax - room, 0); return over && Math.abs(d.x) > 0.05 ? Math.max(l * 0.3, l - over / Math.abs(d.x)) : l }
    const out: Contour[] = []
    let spent = 0
    const spend = (n: number) => { if ((spent += n) > LIMITS.thorns) throw new TooComplex(`más de ${LIMITS.thorns} púas`) }

    now.strokes.forEach((line, i) => {
      // a loop passes over itself: a drawn stroke can hide its own roots
      const crossed = !!at0.drawn.strokes[i]?.turn
      const m = model.strokes[i], ls = lengths(m.segs), total = ls.reduce((a, b) => a + b, 0), rng = stream('espinas', letter, seed, i)
      const others = model.all.filter((_, k) => k !== i), rest = now.all.filter((_, k) => k !== i)
      const wild = (k: number) => 1 + (rng() - 0.5) * k * azar
      const thick = m.half({ seg: 0, t: 0.5 }), count = total > V0 * 1.9 && densidad > 0 ? Math.min(LIMITS.each, Math.max(1, Math.round((total / step) * (m.closed ? 1.15 : 1)))) : 0
      spend(count)
      let turn = rng() < 0.5 ? 1 : -1
      for (let k = 0; k < count; k++) {
        const s = spotAt(ls, (k + 0.5 + (rng() - 0.5) * 0.7 * azar) / count), big = k % 3 === 1 ? 1 : lerp(0.72, 0.45, azar), size = wild(0.7) * big, flip = rng() < 0.22 * azar
        if (!flip) turn = -turn
        // the inside of a curve stays clean: the counter is what makes the letter readable
        const bent = turnAt(m.segs[s.seg], s.t)
        if (Math.abs(bent) > 0.12) turn = bent > 0 ? -1 : 1
        const t0 = dirAt(m.segs[s.seg], s.t), up = t0.y > 0.15 || (Math.abs(t0.y) <= 0.15 && t0.x > 0) ? 1 : -1
        const place = (l: Line) => {
          const g = l.segs[s.seg], t = dirAt(g, s.t), n = left(t)
          return { root: add(segAt(g, s.t), n, turn * l.half(s)), out: { x: n.x * turn, y: n.y * turn }, lean: { x: t.x * up, y: t.y * up } }
        }
        const h = place(m), want = V * 1.35 * largo * size, want0 = V0 * 1.35 * largo * size
        // a root under another stroke, or with no room to grow, is no thorn
        const aimH = unit(add(h.out, h.lean, 0.6))
        const roomy = clear(others, add(h.root, h.out, 3), aimH, want0 * 2)
        if (others.some((ink) => ink(h.root)) || (crossed && m.ink(add(h.root, h.out, 3))) || roomy < V0 * 0.55) continue
        const p = place(line), aim = unit(add(p.out, p.lean, 0.6)), free = clear([...rest, line.ink], add(p.root, p.out, 6), aim, want * 2.2)
        const l = Math.max(9, fit(p.root, aim, Math.min(want, free * 0.5)))
        out.push(thorn(p.root, p.out, p.lean, l, Math.min(l * 0.42, V * 0.5), gancho, Math.min(V * 0.3, line.half(s))))
      }
      if (line.closed || !garras) return
      for (const e of [0, 1]) {
        const at = (l: Line) => { const g = l.segs[e ? l.segs.length - 1 : 0], t = dirAt(g, e), o = e ? t : { x: -t.x, y: -t.y }; return { p: e ? g.p1 : g.p0, o, half: l.half({ seg: e ? l.segs.length - 1 : 0, t: e }) } }
        const h = at(m), side = rng() < 0.5 ? 1 : -1, vary = wild(0.5)
        if (others.some((ink) => ink(add(h.p, h.o, 2)) || ink(add(h.p, h.o, -Math.min(thick, 6))))) continue
        if (crossed && m.ink(add(h.p, h.o, h.half + 3))) continue
        const c = at(line), corner = (k: number) => { const q = add(h.p, left(h.o), k * h.half); return line.points[m.points.reduce((x, y, j) => (len(sub(y, q)) < len(sub(m.points[x], q)) ? j : x), 0)] }, mid = (box0.xMin + box0.xMax) / 2, n = left(h.o)
        // feet and heads open outwards, horizontal ends hook towards the middle of the letter
        const away = Math.abs(h.o.y) > 0.6 ? Math.sign(n.x * (h.p.x - mid)) || side : Math.sign(n.y * (h.p.y > at0.ctx.xh / 2 ? -1 : 1)) || side
        const want = c.half * 2 * garras * vary * (Math.abs(h.o.y) > 0.6 ? 1.15 : 1.35), free = clear(rest, c.p, c.o, want * 2)
        out.push(claw(corner(1), corner(-1), c.o, Math.max(6, fit(c.p, c.o, Math.min(want, free * 0.5))), away * lerp(0.1, 0.6, gancho)))
      }
    })

    const boxes = model.outlines.map((o) => bounds([o])!), sizes = model.outlines.map((o) => Math.abs(contourArea(o)))
    now.outlines.forEach((c, i) => {
      const m = model.outlines[i], b = boxes[i], w = b.xMax - b.xMin, h = b.yMax - b.yMin, rng = stream('espinas', letter, seed, 'contorno', i), ls = lengths(m), total = ls.reduce((x, y) => x + y, 0)
      const dot = Math.max(w, h) < V0 * 2.4, sign = Math.sign(contourArea(m)), at = (k: Contour, s: Spot) => { const t = dirAt(k[s.seg], s.t), n = left(t); return { root: segAt(k[s.seg], s.t), t, out: { x: n.x * -sign, y: n.y * -sign } } }
      // a hole's outside is the ink: thorns grow towards the paper on both
      const hole = model.outlines.some((_, k) => k !== i && sizes[k] > sizes[i] && boxes[k].xMin <= b.xMax && boxes[k].xMax >= b.xMin && boxes[k].yMin <= b.yMax && boxes[k].yMax >= b.yMin && inside(m, model.shapes[k])), way = hole ? -1 : 1
      const count = !densidad ? 0 : dot ? 3 : Math.min(LIMITS.each, Math.round(total / (step * 1.5)))
      spend(count)
      for (let k = 0; k < count; k++) {
        const s = spotAt(ls, (k + 0.5 + (rng() - 0.5) * 0.7 * azar) / count), size = (k % 3 === 1 ? 1 : 0.65) * (1 + (rng() - 0.5) * 0.7 * azar) * (dot ? 0.6 : 1)
        const h0 = at(m, s), h = at(c, s), o = { x: h.out.x * way, y: h.out.y * way }, o0 = { x: h0.out.x * way, y: h0.out.y * way }
        const lean = dot ? h.t : { x: h.t.x * (h0.t.y >= 0 ? 1 : -1), y: h.t.y * (h0.t.y >= 0 ? 1 : -1) }, lean0 = dot ? h0.t : { x: h0.t.x * (h0.t.y >= 0 ? 1 : -1), y: h0.t.y * (h0.t.y >= 0 ? 1 : -1) }
        if (!dot && turnAt(m[s.seg], s.t) * sign * way < -0.12) continue
        const want = V * 1.35 * largo * size, want0 = V0 * 1.35 * largo * size
        if (!dot && clear([model.all[model.strokes.length]], add(h0.root, o0, 3), unit(add(o0, lean0, 0.6)), want0 * 2) < V0 * 0.55) continue
        const aim = unit(add(o, lean, 0.6)), free = dot ? want * 2 : clear(now.all, add(h.root, o, 6), aim, want * 2.2), l = Math.max(9, fit(h.root, aim, Math.min(want, free * 0.5)))
        const root = thorn(h.root, o, lean, l, Math.min(l * (dot ? 0.26 : 0.42), V * 0.5), gancho, V * 0.22)
        // a pen drawing may run the other way round: thorns follow their body, or they would cut holes in it
        out.push(sign * way > 0 ? reverseContour(root) : root)
      }
    })
    return { contours: [...drawn.strokes.flatMap((s) => expandStroke(s, ctx.pen)), ...now.outlines, ...out], air: V * 0.12 }
  },
})
