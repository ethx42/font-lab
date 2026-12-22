/** Hueso: Osario's pierced beams, horns and needles on the skeleton of any family. */
import { type Box, bounds, contourArea, masterParams, registerSkin } from '@lab/engine'
import { bone } from '../osario/draw'
import { letterOf } from './names'
import { spinesOf } from './spine'

const holds = (a: Box, b: Box) => a.xMin <= b.xMin && a.xMax >= b.xMax && a.yMin <= b.yMin && a.yMax >= b.yMax
const knob = (label: string, value: number, hint: string) => ({ label, min: 0, max: 1, default: value, step: 0.05, hint })

registerSkin('hueso', {
  label: 'Hueso',
  note: 'El hueso calado de Osario sobre el esqueleto de tu letra: vigas con celdas, cuernos y agujas. Solo para verse grande: en texto pequeño el calado se empasta. Una fuente por peso.',
  on: 'strokes',
  static: true,
  caution: (p) => {
    const heavy = p.masters.filter((m) => masterParams(m).weight > 110).map((m) => m.name), flat = p.masters.some((m) => masterParams(m).contrast > 0.4)
    const why = [flat && 'iguala gruesos y finos', heavy.length && `en ${heavy.join(' y ')} casi cierra los blancos de a, e y g`].filter(Boolean)
    return why.length ? `Con estas letras, ${why.join(', y ')}.` : undefined
  },
  seeded: true,
  knobs: {
    calado: knob('Calado', 0.7, 'cuánto se vacía el hueso por dentro'),
    cuernos: knob('Cuernos', 0.45, 'cuántos salen de los lados y cuánto crecen'),
    agujas: knob('Agujas', 0.3, 'cuánto se alargan las puntas del trazo'),
    gancho: knob('Gancho', 0.6, '0 = cuernos rectos; 1 = curvados'),
    barbas: knob('Barbas', 0.3, 'púas finas sobre agujas y cuernos'),
    azar: knob('Azar', 0.3, '0 = vértebras a compás; 1 = irregulares'),
  },
  dress: (drawn, ctx, glyph, { seed, knobs: k }) => {
    // a drawing without a skeleton lends its centre lines; only what is small and round stays a dot
    const boxes = (drawn.contours ?? []).map((c) => bounds([c])!)
    const round = (drawn.contours ?? []).filter((c, i) => {
      const b = boxes[i], w = b.xMax - b.xMin, h = b.yMax - b.yMin
      return Math.max(w, h) < Math.min(ctx.V * 2.6, 1.6 * Math.min(w, h)) && Math.abs(contourArea(c)) > w * h * 0.6 && !boxes.some((o, k) => k !== i && holds(o, b))
    })
    const shape = (drawn.contours ?? []).filter((c) => !round.includes(c)), { strokes: spines, loose } = shape.length ? spinesOf(shape) : { strokes: [], loose: [] }
    // so does a piece too small to have a line, beside others that do
    const dots = spines.length ? [...round, ...loose] : round
    const p = { web: k.calado, branch: k.cuernos, taper: k.agujas, hook: k.gancho, engrave: k.barbas, chaos: k.azar }, name = `${letterOf(glyph)}:${seed}`
    // the dots go apart: ö wears the bones of o
    const parts = [{ strokes: [...drawn.strokes, ...spines], contours: spines.length ? [] : shape }, { strokes: [], contours: dots }]
    return { contours: parts.flatMap((d) => (d.strokes.length + d.contours.length ? bone(d, { p, V: ctx.V }, name, { cell: 4.2, avoid: d.strokes.length ? dots : [] }).contours : [])), air: ctx.V * 0.3 }
  },
})
