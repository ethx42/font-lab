import { DEFAULT_PARAMS, type Params } from '../../params'
import { newProject, type Master, type Project } from '../../project'

const BASE: Params = {
  ...DEFAULT_PARAMS,
  xHeight: 620,
  capHeight: 700,
  ascender: 860,
  descender: -300,
  width: 1,
  spacing: 1,
  taper: 0.6,
  swell: 0.6,
  branch: 0.75,
  web: 0.85,
  drip: 0.6,
  hook: 0.6,
  engrave: 0.55,
  chaos: 0.4,
}

/** GROW corners: sober (thorns only, everything else retracted into the strokes) and invaded. */
const GROW: Record<number, Partial<Params>> = { 0: { grow: 0 }, 100: { grow: 1 } }
// Black opens up (wider letters, more air) so each letter keeps its counters and silhouette
const WGHT: Record<number, Partial<Params>> = { 400: { weight: 82 }, 900: { weight: 136, width: 1.12, spacing: 1.4 } }
const NAMES: Record<string, string> = { '400:100': 'Invadida', '900:100': 'Invadida Black', '400:0': 'Sobria', '900:0': 'Sobria Black' }

const m = (wght: number, grow: number): Master => ({
  id: NAMES[`${wght}:${grow}`].toLowerCase().replace(' ', '-'),
  name: NAMES[`${wght}:${grow}`],
  location: { wght, GROW: grow },
  params: { ...BASE, ...WGHT[wght], ...GROW[grow] },
})

/** wght × GROW corners; the invaded Regular (wght 400, GROW 100) is the default. Instance order feeds the STAT names. */
export const organicDesignSpace = (): Pick<Project, 'axes' | 'masters' | 'instances'> => ({
  axes: [
    { tag: 'wght', name: 'Weight', min: 400, default: 400, max: 900 },
    { tag: 'GROW', name: 'Grow', min: 0, default: 100, max: 100 },
  ],
  masters: [m(400, 100), m(900, 100), m(400, 0), m(900, 0)],
  instances: [
    { name: 'Regular', location: { wght: 400, GROW: 100 }, weightClass: 400 },
    { name: 'Bold', location: { wght: 700, GROW: 100 }, weightClass: 700 },
    { name: 'Black', location: { wght: 900, GROW: 100 }, weightClass: 900 },
    { name: 'Brote', location: { wght: 400, GROW: 50 }, weightClass: 400 },
    { name: 'Sobria', location: { wght: 400, GROW: 0 }, weightClass: 400 },
    { name: 'Sobria Black', location: { wght: 900, GROW: 0 }, weightClass: 900 },
  ],
})

export const ORGANIC_DESCRIPTION = 'Espina: unicase orgánica de autor. Cada letra es tejido vivo: trazos de hueso con nudos y cintura que se estiran en látigos, ramas en tres niveles con membranas, ganchos y horquillas, goteos, nidos de filamentos y estrías grabadas. El eje GROW va de sobria a invadida; los látigos de letras vecinas se entrelazan.'

export const organicProject = (id: string, family = 'Espina'): Project => {
  const base = newProject(id, family)
  return {
    ...base,
    library: 'organic',
    ...organicDesignSpace(),
    charset: 'latin-es',
    // spacing comes from the skeleton bodies; outline-driven auto-kerning would chase the whips
    kerning: { ...base.kerning, auto: false },
    meta: { ...base.meta, description: ORGANIC_DESCRIPTION },
    brief: {
      ...base.brief,
      purpose: 'Display experimental / logotipos',
      useCases: ['display', 'poster', 'logo'],
      personality: ['orgánica', 'tejido vivo', 'black metal', 'ornamental', 'de autor'],
      languages: ['es', 'en'],
      references: 'Logotipo orgánico plata sobre negro: trazos de carne y tendón que se ramifican como venas y neuronas, membranas en las uniones, látigos con garra, nidos de filamentos, goteos y bulbas, grabado.',
      constraints: 'La primera letra se lee y las demás se funden en un organismo; topología fija entre masters; OTS y Font Bakery sin FAIL.',
    },
  }
}
