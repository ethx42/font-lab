import { DEFAULT_PARAMS, type Params } from '../../params'
import { newProject, type Master, type Project } from '../../project'

export type DecoDirection = 'prisma' | 'orbita' | 'sigilo'

const BASE: Params = {
  ...DEFAULT_PARAMS,
  capHeight: 700,
  xHeight: 690,
  ascender: 800,
  descender: -200,
  contrast: 0.28,
  squareness: 0.4,
  overshoot: 0.012,
  roundComp: 1.04,
  cutWidth: 16,
}

const m = (id: string, name: string, location: Record<string, number>, params: Partial<Params>): Master => ({ id, name, location, params: { ...BASE, ...params } })

const DIRECTIONS: Record<DecoDirection, { family: string; description: string; build: () => Pick<Project, 'axes' | 'masters' | 'instances'> }> = {
  prisma: {
    family: 'Prisma Display',
    description: 'Unicase geométrica: triángulos equiláteros y círculos perfectos, astas masivas y cortes finos a 0°/45°. Eje STEN: de sólida a esténcil.',
    build: () => ({
      axes: [
        { tag: 'wght', name: 'Weight', min: 400, default: 400, max: 900 },
        { tag: 'STEN', name: 'Stencil', min: 0, default: 0, max: 100 },
      ],
      masters: [
        m('regular', 'Regular', { wght: 400, STEN: 0 }, { weight: 115 }),
        m('black', 'Black', { wght: 900, STEN: 0 }, { weight: 190, contrast: 0.3 }),
        m('stencil', 'Stencil', { wght: 400, STEN: 100 }, { weight: 115, stencil: 60 }),
        m('black-stencil', 'Black Stencil', { wght: 900, STEN: 100 }, { weight: 190, contrast: 0.3, stencil: 60 }),
      ],
      instances: [
        { name: 'Regular', location: { wght: 400, STEN: 0 }, weightClass: 400 },
        { name: 'Bold', location: { wght: 700, STEN: 0 }, weightClass: 700 },
        { name: 'Black', location: { wght: 900, STEN: 0 }, weightClass: 900 },
        { name: 'Stencil', location: { wght: 400, STEN: 100 }, weightClass: 400 },
        { name: 'Bold Stencil', location: { wght: 700, STEN: 100 }, weightClass: 700 },
        { name: 'Black Stencil', location: { wght: 900, STEN: 100 }, weightClass: 900 },
      ],
    }),
  },
  orbita: {
    family: 'Orbita Display',
    description: 'Dirección suavizada: vértices redondeados, cortes en arco de órbita y unicase más legible (e, d, h).',
    build: () => ({
      axes: [{ tag: 'wght', name: 'Weight', min: 400, default: 400, max: 900 }],
      masters: [
        m('regular', 'Regular', { wght: 400 }, { weight: 115, terminal: 'round', squareness: 0.5, cutWidth: 14 }),
        m('black', 'Black', { wght: 900 }, { weight: 190, terminal: 'round', squareness: 0.5, cutWidth: 14, contrast: 0.3 }),
      ],
      instances: [
        { name: 'Regular', location: { wght: 400 }, weightClass: 400 },
        { name: 'Bold', location: { wght: 700 }, weightClass: 700 },
        { name: 'Black', location: { wght: 900 }, weightClass: 900 },
      ],
    }),
  },
  sigilo: {
    family: 'Sigilo Display',
    description: 'Monolínea de geometría sagrada: triángulos, círculos y diagonales que atraviesan las formas. Peso de hairline a medium.',
    build: () => ({
      axes: [{ tag: 'wght', name: 'Weight', min: 100, default: 400, max: 500 }],
      masters: [
        m('thin', 'Thin', { wght: 100 }, { construction: 'line', weight: 35, contrast: 0, cutWidth: 0 }),
        m('regular', 'Regular', { wght: 400 }, { construction: 'line', weight: 75, contrast: 0, cutWidth: 0 }),
        m('medium', 'Medium', { wght: 500 }, { construction: 'line', weight: 175, contrast: 0, cutWidth: 0 }),
      ],
      instances: [
        { name: 'Thin', location: { wght: 100 }, weightClass: 100 },
        { name: 'ExtraLight', location: { wght: 200 }, weightClass: 200 },
        { name: 'Light', location: { wght: 300 }, weightClass: 300 },
        { name: 'Regular', location: { wght: 400 }, weightClass: 400 },
        { name: 'Medium', location: { wght: 500 }, weightClass: 500 },
      ],
    }),
  },
}

/** A deco-library project for one authorial direction (Prisma carries the STEN axis = Esténcil). */
export const decoProject = (id: string, direction: DecoDirection, family = DIRECTIONS[direction].family): Project => {
  const d = DIRECTIONS[direction]
  const base = newProject(id, family)
  return {
    ...base,
    library: 'deco',
    ...d.build(),
    charset: 'latin-es',
    meta: { ...base.meta, description: d.description },
    brief: { ...base.brief, purpose: 'Display / titulares', useCases: ['display'], personality: ['geométrica', 'art déco', 'constructivista'], languages: ['es', 'en'] },
  }
}
