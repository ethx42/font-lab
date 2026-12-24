/** Eco: rings that repeat the letter outwards, each finer than the last, and a white line engraved inside the ink. */
import { contoursOf, registerSkin, reverseContour } from '@lab/engine'
import { fieldOf, lineAt } from './edge'

registerSkin('eco', {
  label: 'Eco',
  note: 'La letra resuena: anillos que la repiten hacia fuera, cada vez más finos, y una línea grabada por dentro. Una fuente por peso.',
  on: 'contours',
  static: true,
  knobs: {
    anillos: { label: 'Anillos', min: 0, max: 4, default: 2, step: 1, hint: 'cuántas veces se repite el contorno' },
    aire: { label: 'Aire', min: 8, max: 36, default: 18, step: 1, hint: 'blanco entre un anillo y el siguiente' },
    grosor: { label: 'Grosor', min: 6, max: 36, default: 18, step: 1, hint: 'tinta del primer anillo' },
    caida: { label: 'Caída', min: 0.4, max: 1, default: 0.65, step: 0.05, hint: '1 = todos iguales; menos = cada anillo más fino' },
    surco: { label: 'Surco', min: 0, max: 0.5, default: 0, step: 0.02, hint: 'línea blanca grabada en el asta, en proporción a su grosor' },
  },
  dress: (drawn, ctx, _glyph, { knobs: { anillos, aire, grosor, caida, surco } }) => {
    const rings = Array.from({ length: anillos }).reduce<[number, number][]>((r, _, i) => { const from = (r.at(-1)?.[1] ?? 0) + aire; return [...r, [from, from + Math.max(6, grosor * caida ** i)]] }, [])
    const reach = rings.at(-1)?.[1] ?? 0, f = fieldOf(contoursOf(drawn, ctx), reach, reach > 110 ? 5 : 4), half = Math.min(ctx.V / 2, -0.92 * f.d.reduce((m, v) => Math.min(m, v), 0))
    const hole = (level: number) => lineAt(f, level).map(reverseContour)
    return { contours: [...lineAt(f, 0), ...(surco ? hole(-half * (1 - surco)) : []), ...rings.flatMap(([a, b]) => [...lineAt(f, b), ...hole(a)])], air: reach * 0.9 }
  },
})
