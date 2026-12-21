import { pt } from '../../geometry'
import { type Frame, type Out, type RoofKind, Hz, V, cut, flush, onBase, onRoof, path, poly, roof, roofC } from './kit'

type Draw = (f: Frame) => Out
type Letter = { w: number; draw: Draw; roof?: RoofKind }

const box = (f: Frame) => f.W + f.s
/** Stem cut along the roof at its top. */
const stem = (f: Frame, x: number, y0 = 0) => poly(f, [pt(x, y0), pt(x, f.top(x))], Hz, cut(f.ang(x)))

// Every letter is a small building: the roof is the top edge, a floor line (F) carries crossbars and junctions,
// and only what sits below the floor is allowed to be round.

const A: Draw = (f) => {
  const [a, m, b] = roof(f)
  return {
    strokes: [poly(f, [pt(f.x0, 0), a, m, b, pt(f.x1, 0)], Hz, Hz), poly(f, [pt(f.x0, f.F), pt(f.x1, f.F)])],
    width: box(f), left: 'stem', right: 'stem', top: 'closed', f,
  }
}

const B: Draw = (f) => {
  const xu = f.x0 + f.W * 0.88
  const [a, m, b] = roof(f, f.x0, xu)
  const rb = Math.min(0.12 * f.Hb, f.W * 0.3), r2 = 0.16 * f.Hb
  return {
    strokes: [
      path(f, f.x0, 0).L(a, true).L(m, true).L(b, true).L(pt(xu, f.F + rb)).Q(pt(xu - rb, f.F), 'v').L(pt(f.x0, f.F)).done(Hz),
      path(f, f.x0, f.F).L(pt(f.x1 - r2, f.F)).Q(pt(f.x1, f.F - r2), 'h').L(pt(f.x1, f.hs + r2)).Q(pt(f.x1 - r2, f.hs), 'v').L(pt(f.x0, f.hs)).done(),
    ],
    width: box(f), left: 'stem', right: 'round', top: 'closed', f,
  }
}

const C: Draw = (f) => {
  const [a, m, b] = roof(f, f.x0, f.x1 + f.hs)
  return {
    strokes: [path(f, b.x, b.y).L(m, true).L(a, true).L(pt(f.x0, f.ry)).Q(pt(f.xm, f.bot), 'v').Q(pt(f.x1, f.ry), 'h').L(pt(f.x1, f.ry + 0.07 * f.Hb)).done(V, Hz)],
    width: box(f), left: 'round', right: 'open', top: 'closed', f,
  }
}

const D: Draw = (f) => {
  const [a, m, b] = roof(f)
  return {
    strokes: [path(f, a.x, a.y, true).L(m, true).L(b, true).L(pt(f.x1, f.ry)).Q(pt(f.xm, f.hs), 'v').L(pt(f.x0, f.hs), true).close()],
    width: box(f), left: 'stem', right: 'round', top: 'closed', f,
  }
}

const E: Draw = (f) => {
  const xe = f.x1 + f.hs
  const [a, m, b] = roof(f, f.x0, xe)
  return {
    strokes: [poly(f, [pt(xe, f.hs), pt(f.x0, f.hs), a, m, b], V, V), poly(f, [pt(f.x0, f.F), pt(f.x0 + f.W * 0.84 + f.hs, f.F)], V, V)],
    width: box(f), left: 'stem', right: 'open', top: 'closed', f,
  }
}

const Fl: Draw = (f) => {
  const xe = f.x1 + f.hs
  const [a, m, b] = roof(f, f.x0, xe)
  return {
    strokes: [poly(f, [pt(f.x0, 0), a, m, b], Hz, V), poly(f, [pt(f.x0, f.F), pt(f.x0 + f.W * 0.8 + f.hs, f.F)], V, V)],
    width: box(f), left: 'stem', right: 'open', top: 'closed', f,
  }
}

const G: Draw = (f) => {
  const [a, m, b] = roof(f, f.x0, f.x1 + f.hs)
  return {
    strokes: [path(f, b.x, b.y).L(m, true).L(a, true).L(pt(f.x0, f.ry)).Q(pt(f.xm, f.bot), 'v').Q(pt(f.x1, f.ry), 'h').L(pt(f.x1, f.F), true).L(pt(f.xm + f.W * 0.06, f.F)).done(V, V)],
    width: box(f), left: 'round', right: 'round', top: 'closed', f,
  }
}

const H: Draw = (f) => ({
  strokes: [stem(f, f.x0), stem(f, f.x1), poly(f, [pt(f.x0, f.F), pt(f.x1, f.F)])],
  width: box(f), left: 'stem', right: 'stem', top: 'open', f,
})

/** I is a column: shaft, a capital that carries the roof, and a base (never shares stems). */
const I: Draw = (f) => {
  const [a, m, b] = roof(f, 0, box(f))
  return {
    strokes: [poly(f, [pt(f.xm, f.hs), pt(f.xm, m.y)]), poly(f, [a, m, b], V, V), poly(f, [pt(0, f.hs), pt(box(f), f.hs)], V, V)],
    width: box(f), left: 'open', right: 'open', top: 'closed', f,
  }
}

const J: Draw = (f) => ({
  strokes: [path(f, f.x1, f.top(f.x1)).L(pt(f.x1, f.ry)).Q(pt(f.xm, f.bot), 'v').Q(pt(f.x0, f.ry), 'h').L(pt(f.x0, f.ry + 0.07 * f.Hb)).done(cut(f.ang(f.x1)), Hz)],
  width: box(f), left: 'round', right: 'stem', top: 'open', f,
})

const K: Draw = (f) => {
  const j = pt(f.x0, f.F)
  const armTop = onRoof(f, box(f), j, 'max')
  const legEnd = onBase(f, box(f), j, 'max')
  return {
    strokes: [stem(f, f.x0), poly(f, [armTop, j], cut(f.ang(armTop.x)), V), poly(f, [j, legEnd], V, Hz)],
    width: box(f), left: 'stem', right: 'diag', top: 'open', f,
  }
}

const L: Draw = (f) => ({
  strokes: [poly(f, [pt(f.x0, f.top(f.x0)), pt(f.x0, f.hs), pt(box(f), f.hs)], cut(f.ang(f.x0)), V)],
  width: box(f), left: 'stem', right: 'open', top: 'open', f,
})

const M: Draw = (f) => {
  const v = pt(f.xm, 0.3 * f.Hb)
  const d1 = onRoof(f, 0, v, 'min'), d2 = onRoof(f, box(f), v, 'max')
  return {
    strokes: [stem(f, f.x0), stem(f, f.x1), poly(f, [d1, v], cut(f.ang(d1.x)), Hz), poly(f, [d2, v], cut(f.ang(d2.x, true)), Hz)],
    width: box(f), left: 'stem', right: 'stem', top: 'open', f,
  }
}

const N: Draw = (f) => {
  const d1 = onRoof(f, 0, pt(f.x1, 0), 'min')
  const d2 = onBase(f, box(f), d1, 'max')
  return {
    strokes: [stem(f, f.x0), stem(f, f.x1), poly(f, [d1, d2], cut(f.ang(d1.x)), Hz)],
    width: box(f), left: 'stem', right: 'stem', top: 'open', f,
  }
}

const O: Draw = (f) => {
  const [a, m, b] = roof(f)
  return {
    strokes: [path(f, a.x, a.y, true).L(m, true).L(b, true).L(pt(f.x1, f.ry)).Q(pt(f.xm, f.bot), 'v').Q(pt(f.x0, f.ry), 'h').close()],
    width: box(f), left: 'round', right: 'round', top: 'closed', f,
  }
}

const P: Draw = (f) => {
  const [a, m, b] = roof(f)
  const rb = Math.min(0.12 * f.Hb, f.W * 0.3)
  return {
    strokes: [path(f, f.x0, 0).L(a, true).L(m, true).L(b, true).L(pt(f.x1, f.F + rb)).Q(pt(f.x1 - rb, f.F), 'v').L(pt(f.x0, f.F)).done(Hz)],
    width: box(f), left: 'stem', right: 'round', top: 'closed', f,
  }
}

const Q: Draw = (f) => {
  const o = O(f)
  const t0 = pt(f.xm + f.W * 0.14, f.ry * 0.62)
  const t1 = onBase(f, box(f) + f.W * 0.1, t0, 'max', -0.07 * f.Hb)
  return { ...o, strokes: [...o.strokes, poly(f, [t0, t1], Hz, Hz)], right: 'diag' }
}

const R: Draw = (f) => {
  const p = P(f)
  const j = pt(f.x0 + f.W * 0.4, f.F)
  return { ...p, strokes: [...p.strokes, poly(f, [j, onBase(f, box(f), j, 'max')], Hz, Hz)], right: 'diag' }
}

/** S: the one point-symmetric letter. A soft shoulder (tangent to the roof) mirrors the round foot; terminals drop and rise. */
const S: Draw = (f) => {
  const [, m, b] = roof(f)
  const ry = 0.26 * f.Hb, d = 0.08 * f.Hb, stub = 0.1 * f.Hb
  const ryT = Math.min(0.22 * f.Hb, (m.y - f.F - d) * 0.75)
  const dir = { x: (m.x - b.x) / Math.hypot(m.x - b.x, m.y - b.y), y: (m.y - b.y) / Math.hypot(m.x - b.x, m.y - b.y) }
  const sh = pt(f.x0, m.y - ryT), rx = f.W / 2
  return {
    strokes: [
      path(f, f.x1, b.y - stub).L(b, true).L(m).C(pt(m.x + dir.x * rx * f.k, m.y + dir.y * rx * f.k), pt(sh.x, sh.y + ryT * f.k), sh)
        .L(pt(f.x0, f.F + d), true).L(pt(f.x1, f.F - d), true).L(pt(f.x1, ry)).Q(pt(f.xm, f.bot), 'v').L(pt(f.x0, f.bot), true).L(pt(f.x0, f.bot + stub)).done(Hz, Hz),
    ],
    width: box(f), left: 'round', right: 'round', top: 'closed', f,
  }
}

const T: Draw = (f) => {
  const [a, m, b] = roof(f, 0, box(f))
  return {
    strokes: [poly(f, [a, m, b], V, V), poly(f, [pt(f.xm, 0), pt(f.xm, m.y)], Hz)],
    width: box(f), left: 'open', right: 'open', top: 'closed', f,
  }
}

const U: Draw = (f) => ({
  strokes: [path(f, f.x0, f.top(f.x0)).L(pt(f.x0, f.ry)).Q(pt(f.xm, f.bot), 'v').Q(pt(f.x1, f.ry), 'h').L(pt(f.x1, f.top(f.x1))).done(cut(f.ang(f.x0)), cut(f.ang(f.x1)))],
  width: box(f), left: 'stem', right: 'stem', top: 'open', f,
})

const Vv: Draw = (f) => {
  const v = pt(f.xm, 0)
  const d1 = onRoof(f, 0, v, 'min'), d2 = onRoof(f, box(f), v, 'max')
  return {
    strokes: [poly(f, [d1, v], cut(f.ang(d1.x)), Hz), poly(f, [d2, v], cut(f.ang(d2.x, true)), Hz)],
    width: box(f), left: 'diag', right: 'diag', top: 'open', f,
  }
}

const W: Draw = (f) => {
  const v1 = pt(f.x0 + f.W * 0.25, 0), v2 = pt(f.x0 + f.W * 0.75, 0)
  const d1 = onRoof(f, 0, v1, 'min'), d4 = onRoof(f, box(f), v2, 'max')
  // the two middle strokes meet exactly at the ridge, each cut along its own pitch
  const a1 = flush(f, f.xm, v1, f.top, (x) => f.ang(x), 'max'), a2 = flush(f, f.xm, v2, f.top, (x) => f.ang(x, true), 'min')
  return {
    strokes: [
      poly(f, [d1, v1], cut(f.ang(d1.x)), Hz),
      poly(f, [a1, v1], cut(f.ang(a1.x)), Hz),
      poly(f, [a2, v2], cut(f.ang(a2.x, true)), Hz),
      poly(f, [d4, v2], cut(f.ang(d4.x, true)), Hz),
    ],
    width: box(f), left: 'diag', right: 'diag', top: 'open', f,
  }
}

const X: Draw = (f) => {
  const b1 = pt(f.x1, 0), b2 = pt(f.x0, 0)
  const d1 = onRoof(f, 0, b1, 'min'), d2 = onRoof(f, box(f), b2, 'max')
  const e1 = onBase(f, box(f), d1, 'max'), e2 = onBase(f, 0, d2, 'min')
  return {
    strokes: [poly(f, [d1, e1], cut(f.ang(d1.x)), Hz), poly(f, [d2, e2], cut(f.ang(d2.x, true)), Hz)],
    width: box(f), left: 'diag', right: 'diag', top: 'open', f,
  }
}

const Y: Draw = (f) => {
  const j = pt(f.xm, f.F)
  const d1 = onRoof(f, 0, j, 'min'), d2 = onRoof(f, box(f), j, 'max')
  return {
    strokes: [poly(f, [d1, j], cut(f.ang(d1.x)), Hz), poly(f, [d2, j], cut(f.ang(d2.x, true)), Hz), poly(f, [pt(f.xm, 0), j], Hz, Hz)],
    width: box(f), left: 'diag', right: 'diag', top: 'open', f,
  }
}

const Z: Draw = (f) => {
  const [a, m, b] = roof(f, 0, box(f))
  const lo = pt(f.x0, f.hs)
  const t = flush(f, box(f), lo, (x) => roofC(f, x), (x) => f.ang(x, true), 'max')
  const e = flush(f, 0, t, () => f.hs, () => 0, 'min')
  return {
    strokes: [poly(f, [a, m, b], V, V), poly(f, [pt(0, f.hs), pt(box(f), f.hs)], V, V), poly(f, [t, e], cut(f.ang(t.x, true)), Hz)],
    width: box(f), left: 'open', right: 'open', top: 'closed', f,
  }
}

/** Body widths (centerline, at wdth 100) and drawings. */
export const LETTERS: Record<string, Letter> = {
  A: { w: 470, draw: A }, B: { w: 400, draw: B }, C: { w: 420, draw: C, roof: 'shed' }, D: { w: 440, draw: D }, E: { w: 350, draw: E, roof: 'shed' },
  F: { w: 340, draw: Fl, roof: 'shed' }, G: { w: 440, draw: G, roof: 'shed' }, H: { w: 440, draw: H }, I: { w: 170, draw: I, roof: 'flat' }, J: { w: 330, draw: J },
  K: { w: 410, draw: K }, L: { w: 330, draw: L }, M: { w: 560, draw: M }, N: { w: 440, draw: N }, O: { w: 460, draw: O },
  P: { w: 400, draw: P }, Q: { w: 460, draw: Q }, R: { w: 410, draw: R }, S: { w: 400, draw: S, roof: 'shed' }, T: { w: 440, draw: T, roof: 'shed' },
  U: { w: 440, draw: U }, V: { w: 460, draw: Vv }, W: { w: 660, draw: W }, X: { w: 440, draw: X }, Y: { w: 450, draw: Y },
  Z: { w: 400, draw: Z, roof: 'shed' },
}
