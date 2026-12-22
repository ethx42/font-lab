/** What the app shows of each finish. How each one paints is in render.ts (SVG) and pdf.ts, exhaustive over the same kinds. */
import type { Knob } from './knobs'
import { LIQUID_PRINT, switchPrint } from './liquid-finish'
import { type Finish, FinishSchema, LIQUID_FINISH_SLIDERS } from './schema'

type Choice = { key: keyof Finish; label: string; hint: string; options: { value: string | number; label: string; hint?: string }[] }
export type FinishInfo = {
  label: string
  /** The browser shows a quick version; the server paints the full one. */
  heavy: boolean
  sliders?: Knob[]
  choices?: Choice[]
  /** Colours it takes over the untouched light-on-black defaults. */
  paper?: Pick<Finish, 'ink' | 'background'>
}

export const FINISHES: Record<Finish['kind'], FinishInfo> = {
  mono: { label: 'Mono', heavy: false },
  engrave: { label: 'Grabado', heavy: false },
  silver: { label: 'Plata', heavy: true },
  chrome: { label: 'Cromo', heavy: true },
  liquid: {
    label: 'Cromo líquido',
    heavy: true,
    sliders: LIQUID_FINISH_SLIDERS,
    choices: [
      {
        key: 'env', label: 'Entorno', hint: 'Lo que refleja el cromo.',
        options: [
          { value: 'horizon', label: 'Horizonte', hint: 'Cielo blanco y suelo negro: charcos negros bajo cada curva.' },
          { value: 'studio', label: 'Estudio', hint: 'Fondo blanco con paredes oscuras: cantos negros parejos.' },
          { value: 'strips', label: 'Ventanas', hint: 'Estudio a oscuras con tres luces altas: cuerpo negro con franjas.' },
        ],
      },
      { key: 'tones', label: 'Tonos', hint: 'Tonos planos de la impresión: tinta y fondo, o con un gris intermedio.', options: [{ value: 2, label: '2' }, { value: 3, label: '3' }] },
    ],
    // it prints dark reflections on paper: over the defaults it would come out as a negative
    paper: { ink: '#111111', background: '#f2f0eb' },
  },
}

const DEFAULTS = FinishSchema.parse({})
/** What each slider resets to; the print knobs are absent in older pieces, where they count as 0. */
export const FINISH_RESET: Finish = { ...DEFAULTS, ...LIQUID_PRINT }

/** The same finish section with another kind. */
export const enterFinish = (f: Finish, kind: Finish['kind']): Finish => {
  const { paper } = FINISHES[kind], untouched = f.ink === DEFAULTS.ink && f.background === DEFAULTS.background
  return switchPrint(f.kind, { ...f, kind, ...(paper && untouched ? paper : {}) })
}
