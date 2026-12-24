/** Cortes: the letter sliced by parallel cuts at the same heights in the whole alphabet, with every other slice slid along the cut. */
import { type Contour, type Pt, TooComplex, bounds, contourArea, contoursOf, mapContour, isItalic, registerSkin } from '@lab/engine'
import { stream } from '../rng'
import { split } from './slice'

/** Capitals and figures are cut by their own height; the rest by the x-height. */
const TALL = /^([A-Z]|zero|one|two|three|four|five|six|seven|eight|nine)/

registerSkin('cortes', {
  label: 'Cortes',
  note: 'Rebanada por cortes en diagonal a la misma altura en todo el alfabeto; las rebanadas se deslizan. Una fuente por peso.',
  on: 'contours',
  static: true,
  seeded: 'azar',
  caution: (p) => (isItalic(p) ? 'En cursiva los cortes caen casi a lo largo del trazo: trocean la letra y dejan astillas en la g.' : undefined),
  knobs: {
    cortes: { label: 'Cortes', min: 1, max: 9, default: 2, step: 1, hint: 'cuántos cruzan la altura de la letra' },
    angulo: { label: 'Ángulo', min: -50, max: 50, default: 18, step: 1, hint: 'inclinación de los cortes en grados' },
    hueco: { label: 'Hueco', min: 0, max: 60, default: 14, step: 1, hint: 'aire que deja cada corte' },
    desliz: { label: 'Desliz', min: 0, max: 90, default: 30, step: 2, hint: 'cuánto se corre una rebanada sí y otra no' },
    azar: { label: 'Azar', min: 0, max: 1, default: 0, step: 0.05, hint: '0 = regla fija; 1 = cada letra con sus alturas y su desliz' },
  },
  dress: (drawn, ctx, glyph, { seed, knobs: { cortes, angulo, hueco, desliz, azar } }) => {
    const cs = contoursOf(drawn, ctx), b = bounds(cs)!, rng = stream('cortes', glyph, seed)
    const a = (angulo * Math.PI) / 180, dir: Pt = { x: Math.cos(a), y: Math.sin(a) }, n: Pt = { x: -dir.y, y: dir.x }, cx = (b.xMin + b.xMax) / 2
    const H = TALL.test(glyph) ? ctx.ch : ctx.xh, pitch = H / (cortes + 1), out: Contour[] = []
    const levels: number[] = []
    // cuts closer than this leave no slice between them
    if (!(pitch >= 8)) throw new TooComplex('una altura demasiado baja para cortarla')
    // the grid goes on into ascenders and descenders, but never on the lines the letters stand on, nor through an accent
    const top = Math.min(b.yMax, TALL.test(glyph) ? ctx.ch : ctx.asc), foot = Math.max(b.yMin, ctx.dsc)
    for (let k = Math.max(-40, Math.ceil(foot / pitch)); k <= 40 && k * pitch < top - pitch * 0.45; k++) if (k !== 0 && k !== cortes + 1 && k * pitch > foot + pitch * 0.45) levels.push((k + (rng() - 0.5) * 0.5 * azar) * pitch)
    let rest = cs
    const slide = (pieces: Contour[], i: number) => {
      const d = (i % 2 ? 0.5 : -0.5) * desliz * (1 + (rng() - 0.5) * 1.2 * azar)
      out.push(...pieces.filter((c) => Math.abs(contourArea(c)) > 60).map((c) => mapContour(c, (p) => ({ x: p.x + dir.x * d, y: p.y + dir.y * d }))))
    }
    levels.forEach((y, i) => {
      const at = n.x * cx + n.y * y
      const [under, up] = split(rest, n, at - hueco / 2), [, over] = hueco ? split(up, n, at + hueco / 2) : [[], up]
      slide(under, i)
      rest = over
    })
    slide(rest, levels.length)
    // a mark so small that the cuts eat it stays whole
    const ink = (k: Contour[]) => Math.abs(k.reduce((n, c) => n + contourArea(c), 0))
    return { contours: ink(out) > ink(cs) * 0.55 ? out : cs }
  },
})
