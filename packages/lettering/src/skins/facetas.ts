/** Facetas: the letter cut with a knife. Every curve becomes three straight cuts and every sharp end loses its corner; the points stay the same on every weight. */
import { type Contour, type Pt, type Seg, contoursOf, flatten, isItalic, registerSkin } from '@lab/engine'
import { pointInPoly } from '../geom'
import { stream } from '../rng'

const sub = (a: Pt, b: Pt): Pt => ({ x: a.x - b.x, y: a.y - b.y })
const go = (a: Pt, b: Pt, t: number): Pt => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })
const len = (a: Pt) => Math.hypot(a.x, a.y)
const cross = (a: Pt, b: Pt) => a.x * b.y - a.y * b.x

registerSkin('facetas', {
  label: 'Facetas',
  note: 'Tallada a cuchillo: las curvas son cortes rectos y las puntas pierden la esquina. Funciona con eje variable.',
  on: 'contours',
  seeded: 'pulso',
  caution: (p) => (isItalic(p) ? 'En cursiva la a y la g quedan duras.' : undefined),
  knobs: {
    filo: { label: 'Filo', min: 0.2, max: 1.4, default: 0.75, step: 0.05, hint: 'bajo = un solo corte en rombo; 0.75 = octógono; alto = casi cuadrada' },
    bisel: { label: 'Bisel', min: 0, max: 0.5, default: 0, step: 0.02, hint: 'cuánta esquina pierden las puntas, en proporción al asta' },
    pulso: { label: 'Pulso', min: 0, max: 1, default: 0, step: 0.05, hint: '0 = plantilla exacta; 1 = gubia a mano, cada corte distinto' },
  },
  dress: (drawn, ctx, glyph, { seed, knobs: { filo, bisel, pulso } }, home) => {
    // what each segment and corner becomes is decided on the default weight, so all of them agree
    const base = home(), now = contoursOf(drawn, ctx), was = contoursOf(base.drawn, base.ctx), polys = was.map((c) => flatten(c, 6))
    const same = was.length === now.length && was.every((c, i) => c.length === now[i].length)
    const model = same ? was : now
    return {
      contours: now.map((c, ci): Contour => {
        const rng = stream('facetas', glyph, seed, ci), wobble = () => 1 + (rng() - 0.5) * 0.7 * pulso
        const pts = c.flatMap((s, si): { p: Pt; corner: boolean }[] => {
          const m = model[ci][si], prev = model[ci][(si + c.length - 1) % c.length], a = wobble(), b = wobble()
          const into = sub(prev.p1, prev.kind === 'C' && len(sub(prev.p1, prev.c2)) > 2 ? prev.c2 : prev.p0), away = sub(m.kind === 'C' && len(sub(m.c1, m.p0)) > 2 ? m.c1 : m.p1, m.p0)
          const turn = Math.atan2(cross(into, away), into.x * away.x + into.y * away.y)
          // outer corners only (ink turns clockwise), and only the ones that show
          const tip = { x: m.p0.x + (into.x / (len(into) || 1) - away.x / (len(away) || 1)) * 1.5, y: m.p0.y + (into.y / (len(into) || 1) - away.y / (len(away) || 1)) * 1.5 }
          const corner = bisel > 0 && turn < -0.9 && Math.min(len(into), len(away)) > 12 && !polys.some((q, i) => i !== ci && pointInPoly(tip, q))
          const at = { p: s.p0, corner }
          if (s.kind === 'L' || m.kind === 'L') return [at]
          // a short arc is one facet's worth of turn: its corner stands where the tangents meet, as in the longer ones
          const [u, v] = [sub(m.c1, m.p0), sub(m.p1, m.c2)], bend = Math.abs(Math.atan2(cross(u, v), u.x * v.x + u.y * v.y)), chord = sub(m.p1, m.p0)
          if (len(u) > 2 && len(v) > 2 && bend < 1.1 && cross(u, chord) * cross(chord, v) > 0) {
            const U = sub(s.c1, s.p0), V = sub(s.p1, s.c2), k = cross(sub(s.p1, s.p0), V) / (cross(U, V) || 1), at0 = { x: s.p0.x + U.x * k, y: s.p0.y + U.y * k }
            // on another weight the tangents may run side by side and meet nowhere near
            const meet = len(sub(at0, go(s.p0, s.p1, 0.5))) > 2 * len(sub(s.p1, s.p0)) ? go(s.c1, s.c2, 0.5) : at0
            return [at, { p: go(go(s.p0, s.p1, 0.5), meet, Math.min(1.3, (filo * a) / 0.75)), corner: false }]
          }
          return [at, ...(len(sub(m.c1, m.p0)) > 2 ? [{ p: go(s.p0, s.c1, filo * a), corner: false }] : []), ...(len(sub(m.c2, m.p1)) > 2 ? [{ p: go(s.p1, s.c2, filo * b), corner: false }] : [])]
        })
        const n = pts.length, cut = pts.map(({ p, corner }, i) => {
          if (!corner || !bisel) return [p]
          const a = pts[(i + n - 1) % n].p, b = pts[(i + 1) % n].p, d = bisel * ctx.V * wobble()
          const pull = (q: Pt) => go(p, q, Math.min(0.42, d / (len(sub(q, p)) || 1)))
          return [pull(a), pull(b)]
        }).flat()
        return cut.map((p, i): Seg => ({ kind: 'L', p0: p, p1: cut[(i + 1) % cut.length] }))
      }),
    }
  },
})
