import { outerLibrary } from './libraries'
import { lerp, rad } from './geometry'
import type { Cap, Pen } from './stroke'
import { penThickness } from './stroke'
import type { Roundness } from './skeleton'

/**
 * The design DNA of a family. Continuous params can differ per master (interpolable);
 * discrete params (`terminal`, `serif`) are family-wide because they change outline topology.
 */
/** The knobs and seed of a library drawn outside the engine (see libraries.ts); a master carries them, nothing interpolates them. */
export type SpeciesParams = { style: unknown; seed: number }
/** `mix`: share of each master at this location; only projects with drawn outlines carry it (see drawing.ts) */
export type Params = Knobs & { species?: SpeciesParams; mix?: Record<string, number> }

type Knobs = {
  // proportions (units per em = 1000)
  xHeight: number
  capHeight: number
  ascender: number
  descender: number
  width: number
  // color
  weight: number
  contrast: number
  stress: number
  /** how the edges of the strokes are worked out; absent in fonts saved before edges.ts, which keep their drawing */
  edge?: 'exact' | 'classic'
  // shape
  squareness: number
  aperture: number
  overshoot: number
  joinThin: number
  roundComp: number
  // terminals & details
  terminal: 'flat' | 'round'
  terminalCut: number
  serif: 'none' | 'slab' | 'bracket'
  serifLength: number
  serifWeight: number
  /** book roman (`serif: 'bracket'`) only: joining curve, thickness of the tip, and terminals from a pen cut to a ball */
  serifBracket: number
  serifTip: number
  ball: number
  slant: number
  // rhythm
  spacing: number
  // display (deco library only; the sans ignores them)
  construction: 'solid' | 'line'
  cutWidth: number
  stencil: number
  // fractura library only
  fracture: number
  // organic library only (growth: lengths and widths scale, topology never changes)
  grow: number
  taper: number
  swell: number
  branch: number
  web: number
  drip: number
  hook: number
  engrave: number
  chaos: number
  /** spider webs in the counters: each counter grows its own (grown) or the nests' one recipe (classic) */
  webs: 'classic' | 'grown'
}

export type ParamSpec = {
  key: keyof Params
  label: string
  group: 'Proporciones' | 'Color' | 'Forma' | 'Remates' | 'Ritmo'
  min?: number
  max?: number
  step?: number
  options?: string[]
  interpolable: boolean
  hint: string
}

export const PARAM_SPECS: ParamSpec[] = [
  { key: 'xHeight', label: 'Altura de x', group: 'Proporciones', min: 400, max: 620, step: 1, interpolable: true, hint: 'Mayor altura de x = más legible en tamaños pequeños (UI).' },
  { key: 'capHeight', label: 'Altura de mayúsculas', group: 'Proporciones', min: 600, max: 780, step: 1, interpolable: true, hint: 'Relación x/H típica: 0.68–0.76.' },
  { key: 'ascender', label: 'Ascendentes', group: 'Proporciones', min: 640, max: 860, step: 1, interpolable: true, hint: 'Suele superar levemente la altura de mayúsculas.' },
  { key: 'descender', label: 'Descendentes', group: 'Proporciones', min: -300, max: -120, step: 1, interpolable: true, hint: 'Valor negativo (bajo la línea base).' },
  { key: 'width', label: 'Ancho', group: 'Proporciones', min: 0.7, max: 1.35, step: 0.01, interpolable: true, hint: 'Condensada ↔ extendida.' },
  { key: 'weight', label: 'Peso (asta)', group: 'Color', min: 30, max: 190, step: 1, interpolable: true, hint: 'Grosor de astas verticales en unidades.' },
  { key: 'contrast', label: 'Contraste', group: 'Color', min: 0, max: 0.75, step: 0.01, interpolable: true, hint: 'Diferencia entre trazos gruesos y finos.' },
  { key: 'stress', label: 'Eje de modulación', group: 'Color', min: -30, max: 30, step: 1, interpolable: true, hint: '0 = racional (vertical); inclinado = humanista.' },
  { key: 'squareness', label: 'Cuadratura', group: 'Forma', min: 0, max: 1, step: 0.01, interpolable: true, hint: 'Círculo ↔ superelipse cuadrada.' },
  { key: 'aperture', label: 'Apertura', group: 'Forma', min: 0, max: 1, step: 0.01, interpolable: true, hint: 'Aberturas de c, e, a, s: abierta = más legible.' },
  { key: 'overshoot', label: 'Overshoot', group: 'Forma', min: 0, max: 0.035, step: 0.001, interpolable: true, hint: 'Compensación óptica de curvas (1–3%).' },
  { key: 'joinThin', label: 'Adelgazamiento en uniones', group: 'Forma', min: 0.3, max: 1, step: 0.01, interpolable: true, hint: 'Evita manchas en uniones (n, m, a, b).' },
  { key: 'roundComp', label: 'Compensación de curvas', group: 'Forma', min: 1, max: 1.2, step: 0.01, interpolable: true, hint: 'Las curvas necesitan más grosor que las rectas.' },
  { key: 'terminal', label: 'Terminal', group: 'Remates', options: ['flat', 'round'], interpolable: false, hint: 'Corte plano o redondeado.' },
  { key: 'terminalCut', label: 'Corte de terminal', group: 'Remates', min: 0, max: 1, step: 0.01, interpolable: true, hint: '0 = perpendicular al trazo, 1 = horizontal (grotesca).' },
  { key: 'serif', label: 'Serifas', group: 'Remates', options: ['none', 'slab', 'bracket'], interpolable: false, hint: 'Sin serifa, egipcia (slab) o romana (bracket).' },
  { key: 'serifLength', label: 'Largo de serifa', group: 'Remates', min: 0, max: 1, step: 0.01, interpolable: true, hint: 'Proporción del asta.' },
  { key: 'serifWeight', label: 'Grosor de serifa', group: 'Remates', min: 0.3, max: 1.2, step: 0.01, interpolable: true, hint: 'Proporción del trazo fino.' },
  { key: 'edge', label: 'Trazo', group: 'Forma', options: ['classic', 'exact'], interpolable: false, hint: 'Exacto: los bordes salen de la pluma en cada punto. Las letras de serifa romana casi no cambian. Clásico: el de las tipografías guardadas antes, que no cambian solas.' },
  { key: 'construction', label: 'Construcción', group: 'Forma', options: ['solid', 'line'], interpolable: false, hint: 'Sólida por primitivas (Prisma/Órbita) o monolínea (Sigilo).' },
  { key: 'cutWidth', label: 'Corte fino', group: 'Remates', min: 0, max: 30, step: 1, interpolable: true, hint: 'Grosor de los cortes que separan las primitivas (0 = sin corte).' },
  { key: 'stencil', label: 'Esténcil', group: 'Remates', min: 0, max: 60, step: 1, interpolable: true, hint: 'Hueco esténcil extra entre primitivas (0 = sólida). Eje STEN.' },
  { key: 'fracture', label: 'Fractura', group: 'Forma', min: 0, max: 1, step: 0.01, interpolable: true, hint: '0 = curvas de rotunda en facetas suaves, 1 = quiebres de textura en chaflán.' },
  { key: 'grow', label: 'Crecimiento', group: 'Forma', min: 0, max: 1, step: 0.01, interpolable: true, hint: '0 = letra sobria (espinas cortas, ramas retraídas), 1 = letra invadida. Eje GROW.' },
  { key: 'taper', label: 'Látigo', group: 'Color', min: 0, max: 1, step: 0.01, interpolable: true, hint: 'Largo de los látigos que salen de los extremos y se afinan hasta hilo.' },
  { key: 'swell', label: 'Nudo', group: 'Color', min: 0, max: 1, step: 0.01, interpolable: true, hint: 'Contraste entre nudos hinchados en las uniones y cintura cóncava (hueso, tendón).' },
  { key: 'branch', label: 'Ramas', group: 'Remates', min: 0, max: 1, step: 0.01, interpolable: true, hint: 'Largo de las ramas de segundo y tercer nivel.' },
  { key: 'web', label: 'Nido', group: 'Remates', min: 0, max: 1, step: 0.01, interpolable: true, hint: 'Densidad de los nidos de filamentos en las contraformas.' },
  { key: 'drip', label: 'Goteo', group: 'Remates', min: 0, max: 1, step: 0.01, interpolable: true, hint: 'Largo de los goteos y tamaño de sus bulbas.' },
  { key: 'hook', label: 'Garra', group: 'Remates', min: 0, max: 1, step: 0.01, interpolable: true, hint: 'Curvatura de los ganchos en las puntas (60° a 120°).' },
  { key: 'engrave', label: 'Grabado', group: 'Color', min: 0, max: 1, step: 0.01, interpolable: true, hint: 'Ancho de las estrías caladas que recorren los trazos gruesos.' },
  { key: 'webs', label: 'Telarañas', group: 'Remates', options: ['grown', 'classic'], interpolable: false, hint: 'Cada contraforma cría su telaraña anclada a los trazos (orbe, sector, manto, puente, rocío) o la receta clásica de nidos.' },
  { key: 'chaos', label: 'Caos', group: 'Forma', min: 0, max: 1, step: 0.01, interpolable: true, hint: 'Desorden de ángulos, largos y curvas con semilla fija (0 = orden).' },
  { key: 'slant', label: 'Inclinación', group: 'Ritmo', min: -4, max: 16, step: 0.5, interpolable: true, hint: 'Grados (oblicua).' },
  { key: 'spacing', label: 'Espaciado', group: 'Ritmo', min: 0.6, max: 1.6, step: 0.01, interpolable: true, hint: 'Multiplicador de márgenes laterales.' },
  // new knobs go last: the Criadero draws by position, so an insertion would change every seed
  { key: 'serifBracket', label: 'Unión de serifa', group: 'Remates', min: 0, max: 1, step: 0.01, interpolable: true, hint: 'Romana: curva entre la serifa y el asta. 0 = en seco (didona), 1 = blanda y con cabezas oblicuas (antigua).' },
  { key: 'serifTip', label: 'Punta de serifa', group: 'Remates', min: 0, max: 1, step: 0.01, interpolable: true, hint: 'Romana: grosor de la punta. 0 = filo (cuña), 1 = roma, tan gruesa como la serifa.' },
  { key: 'ball', label: 'Gota', group: 'Remates', min: 0, max: 1, step: 0.01, interpolable: true, hint: 'Romana: remates de a c f g j r y. 0 = corte de pluma, 0.5 = lágrima, 1 = bola.' },
]

/** The knobs that are traits of the design, the ones a litter or a set of variations may move. How the edges are worked out is not one. */
export const GENES = PARAM_SPECS.filter((s) => s.key !== 'edge')

/** Params a glyph library never reads (probed: changing them leaves glyphs, kerning and metrics untouched). Libraries not listed read everything. */
const ORGANIC_ONLY: (keyof Params)[] = ['grow', 'taper', 'swell', 'branch', 'web', 'drip', 'hook', 'engrave', 'chaos', 'webs']
const ROMAN_ONLY: (keyof Params)[] = ['serifBracket', 'serifTip', 'ball']
const IGNORED: Record<string, (keyof Params)[]> = {
  sans: ['construction', 'cutWidth', 'stencil', 'fracture', ...ORGANIC_ONLY],
  deco: ['stress', 'joinThin', 'terminalCut', 'serif', 'serifLength', 'serifWeight', 'fracture', ...ORGANIC_ONLY, ...ROMAN_ONLY],
  elastic: ['ascender', 'descender', 'contrast', 'stress', 'squareness', 'aperture', 'overshoot', 'joinThin', 'roundComp', 'terminal', 'terminalCut', 'serif', 'serifLength', 'serifWeight', 'construction', 'cutWidth', 'stencil', 'fracture', ...ORGANIC_ONLY, ...ROMAN_ONLY],
  fractura: ['edge', 'squareness', 'aperture', 'joinThin', 'roundComp', 'terminal', 'terminalCut', 'serif', 'serifLength', 'serifWeight', 'construction', 'cutWidth', 'stencil', ...ORGANIC_ONLY, ...ROMAN_ONLY],
  organic: ['edge', 'contrast', 'stress', 'overshoot', 'squareness', 'aperture', 'joinThin', 'roundComp', 'terminal', 'terminalCut', 'serif', 'serifLength', 'serifWeight', 'construction', 'cutWidth', 'stencil', 'fracture', ...ROMAN_ONLY],
}
const SOLID_ONLY: (keyof Params)[] = ['contrast', 'squareness', 'aperture', 'roundComp', 'cutWidth', 'stencil']

/** Whether this library draws with `key` at all, whatever the other params say. */
export const libraryReads = (library: string | undefined, key: keyof Params) => {
  const outer = outerLibrary(library)
  return outer ? outer.reads.includes(key) : !IGNORED[library ?? 'sans']?.includes(key)
}

/** Why `key` has no effect for this library and these (family-wide) params, as a one-line hint; undefined when it applies. */
export const paramInapplicable = (library: string | undefined, p: Params, key: keyof Params): string | undefined => {
  const lib = library ?? 'sans'
  if (!libraryReads(lib, key)) return 'No aplica a esta biblioteca'
  if (lib === 'deco' && p.construction === 'line' && SOLID_ONLY.includes(key)) return 'No aplica a la construcción monolínea (Sigilo)'
  if (lib === 'deco' && key === 'edge' && p.construction !== 'line') return 'Sólo en la construcción monolínea (Sigilo)'
  if (lib === 'deco' && key === 'squareness' && p.terminal !== 'round') return 'En deco sólo actúa con terminal redondo (Órbita)'
  if (lib === 'sans' && ROMAN_ONLY.includes(key) && p.serif !== 'bracket') return 'Sólo con serifas romanas'
  if (lib === 'sans' && (key === 'serifLength' || key === 'serifWeight') && (p.serif ?? 'none') === 'none') return 'Sólo con serifas'
  if (lib === 'sans' && key === 'terminalCut' && p.terminal === 'round') return 'Sólo con terminal plano'
  // the cursive letters of an italic are strokes, cut like any other
  if (lib === 'sans' && key === 'terminalCut' && p.serif === 'bracket' && !p.slant) return 'La romana tiene sus propios remates'
}
export const paramApplies = (library: string | undefined, p: Params, key: keyof Params) => !paramInapplicable(library, p, key)

export const DEFAULT_PARAMS: Params = {
  xHeight: 520,
  capHeight: 710,
  ascender: 750,
  descender: -210,
  width: 1,
  weight: 88,
  contrast: 0.14,
  stress: 0,
  squareness: 0.25,
  aperture: 0.5,
  overshoot: 0.013,
  joinThin: 0.62,
  roundComp: 1.06,
  terminal: 'flat',
  terminalCut: 0.6,
  serif: 'none',
  serifLength: 0.5,
  serifWeight: 0.8,
  serifBracket: 0.5,
  serifTip: 0.6,
  ball: 0.5,
  slant: 0,
  spacing: 1,
  construction: 'solid',
  cutWidth: 0,
  stencil: 0,
  fracture: 0,
  grow: 1,
  taper: 0.6,
  swell: 0.6,
  branch: 0.7,
  web: 0.8,
  drip: 0.6,
  hook: 0.6,
  engrave: 0.5,
  chaos: 0.4,
  webs: 'grown',
  // a font that says nothing was saved before the exact strokes, and keeps its drawing
  edge: 'classic',
}

/** Resolved drawing context shared by all glyph builders. */
export type Ctx = {
  p: Params
  pen: Pen
  V: number
  H: number
  /** thickness of horizontal strokes from the pen (top/bottom of bowls) */
  Ht: number
  Vr: number
  k: number
  kScale: Roundness
  xh: number
  ch: number
  asc: number
  dsc: number
  os: number
  osC: number
  w: (n: number) => number
  /** terminal cap for a stroke ending with direction `dir` */
  term: (dirX: number, dirY: number) => Cap
  flat: (angle?: number) => Cap
}

const KAPPA = 0.5523

export const resolve = (p: Params): Ctx => {
  const V = p.weight
  const H = Math.max(8, V * (1 - p.contrast))
  const pen: Pen = { V, H, stress: p.stress, ...(p.edge === 'exact' && { edge: p.edge }) }
  const k = lerp(KAPPA, 0.8, p.squareness)
  const term = (dx: number, dy: number): Cap => {
    if (p.terminal === 'round') return { kind: 'round' }
    // normal angle of the stroke at its end, folded into (-90, 90]
    let a = (Math.atan2(dy, dx) * 180) / Math.PI + 90
    while (a > 90) a -= 180
    while (a <= -90) a += 180
    // near a level end, where turning to 0 could go either way, an exact edge keeps its square cut
    return { kind: 'flat', angle: lerp(a, 0, p.edge === 'exact' ? p.terminalCut * (1 - (a / 90) ** 8) : p.terminalCut) }
  }
  return {
    p,
    pen,
    V,
    H,
    Ht: penThickness(pen, { x: 1, y: 0 }),
    Vr: penThickness(pen, { x: 0, y: 1 }) * p.roundComp,
    k,
    kScale: p.edge === 'exact' ? { k, V: V * p.roundComp, H: H * p.roundComp, stress: p.stress } : k / KAPPA,
    xh: p.xHeight,
    ch: p.capHeight,
    asc: p.ascender,
    dsc: p.descender,
    os: Math.round(p.xHeight * p.overshoot),
    osC: Math.round(p.capHeight * p.overshoot),
    w: (n) => n * p.width,
    term,
    flat: (angle) => ({ kind: 'flat', angle }),
  }
}

export const interpolateParams = (a: Params, b: Params, t: number): Params => {
  const out = { ...a }
  for (const spec of PARAM_SPECS) {
    if (!spec.interpolable) continue
    const k = spec.key
    ;(out as Record<string, unknown>)[k] = lerp(a[k] as number, b[k] as number, t)
  }
  return out
}

export const slantRad = (p: Params) => rad(p.slant)
