import { DEFAULT_PARAMS, type Params } from '../../params'
import { newProject, type Master, type Project } from '../../project'

const BASE: Params = {
  ...DEFAULT_PARAMS,
  xHeight: 500,
  capHeight: 700,
  ascender: 760,
  descender: -240,
  width: 0.94,
  contrast: 0.7,
  stress: 0,
  fracture: 0.85,
  overshoot: 0.01,
  slant: 13,
  spacing: 0.92,
}

const m = (id: string, name: string, wght: number, params: Partial<Params>): Master => ({ id, name, location: { wght }, params: { ...BASE, ...params } })

/** Axes, masters and instances of the fractura library (Regular must sit at wght 400). */
export const fracturaDesignSpace = (): Pick<Project, 'axes' | 'masters' | 'instances'> => ({
  axes: [{ tag: 'wght', name: 'Weight', min: 400, default: 400, max: 900 }],
  masters: [m('regular', 'Regular', 400, { weight: 108 }), m('black', 'Black', 900, { weight: 180, contrast: 0.74 })],
  instances: [
    { name: 'Regular', location: { wght: 400 }, weightClass: 400 },
    { name: 'Medium', location: { wght: 500 }, weightClass: 500 },
    { name: 'SemiBold', location: { wght: 600 }, weightClass: 600 },
    { name: 'Bold', location: { wght: 700 }, weightClass: 700 },
    { name: 'ExtraBold', location: { wght: 800 }, weightClass: 800 },
    { name: 'Black', location: { wght: 900 }, weightClass: 900 },
  ],
})

export const FRACTURA_DESCRIPTION = 'Quebrada: fractura de autor para titulares. Pluma ancha a 40°, curvas quebradas en facetas, remates en diamante, contraformas compactas y oblicua de 12°. ss01 Relieve: bisel tallado en cada trazo.'

export const fracturaProject = (id: string, family = 'Quebrada'): Project => {
  const base = newProject(id, family)
  return {
    ...base,
    library: 'fractura',
    ...fracturaDesignSpace(),
    charset: 'latin-es',
    meta: { ...base.meta, description: FRACTURA_DESCRIPTION },
    brief: { ...base.brief, purpose: 'Display / titulares', useCases: ['display', 'poster'], personality: ['fractura', 'quebrada', 'oblicua', 'tallada'], languages: ['es', 'en'] },
  }
}
