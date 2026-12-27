/** The typefaces the CI builds, one per glyph library. Each comes from the code, never from `projects/`, which the designer edits. */
import '@lab/lettering/src/libraries'
import { libraryIds, masterParams, newProject, type Params, type Project } from '@lab/engine'
import { LIQUID_START, fromPiece, newComposition, startOf } from '@lab/lettering'

type Wanted = { library: string; edge?: Params['edge'] }
export type CiFont = Wanted & { id: string; make: () => Project }

const start = (id: string) => () => startOf(id)!.make(id, startOf(id)!.label)
const classic = (p: Project): Project => ({ ...p, masters: p.masters.map((m) => ({ ...m, params: { ...m.params, edge: 'classic' } })) })
/** Born from a piece, which is how the liquid library makes a font. */
const liquida = () => {
  const p = fromPiece(newComposition('liquida', 'hola', { source: { kind: 'liquid' }, seed: 7, liquid: LIQUID_START } as never), 'liquida', 'Liquida')
  if (typeof p === 'string') throw new Error(p)
  return p
}

export const CI_FONTS: CiFont[] = [
  { library: 'sans', edge: 'exact', id: 'neutra', make: start('neutra') },
  { library: 'sans', edge: 'classic', id: 'neutra-clasica', make: () => classic(newProject('neutra-clasica', 'Neutra Clasica')) },
  { library: 'deco', id: 'prisma', make: start('prisma') },
  { library: 'elastic', id: 'elastica', make: () => ({ ...newProject('elastica', 'Elastica'), library: 'elastic' }) },
  { library: 'fractura', id: 'fractura', make: start('fractura') },
  { library: 'organic', id: 'espina', make: start('espina') },
  { library: 'liquid', id: 'liquida', make: liquida },
  { library: 'osario', id: 'osario', make: start('osario') },
  { library: 'menguante', id: 'menguante', make: start('menguante') },
]

const name = ({ library, edge }: Wanted) => `"${library}"${edge ? ` with the ${edge} stroke` : ''}`
/** Why the font that is built does not stand for what it is listed for. */
export const impostor = (font: CiFont, p: Project): string | null => {
  const library = p.library ?? 'sans', edges = [...new Set(p.masters.map((m) => masterParams(m).edge ?? 'classic'))]
  return library !== font.library || (font.edge && edges.join() !== font.edge) ? `listed for ${name(font)}, but it is drawn with "${library}", ${edges.join(' and ')} stroke` : null
}
/** What the lab can draw with and no font of the list stands for. The sans has two strokes: saved fonts keep the classic one. */
export const uncovered = (fonts = CI_FONTS): string[] =>
  [...libraryIds().map((library): Wanted => ({ library })), ...(['exact', 'classic'] as const).map((edge): Wanted => ({ library: 'sans', edge }))]
    .filter((w) => !fonts.some((f) => f.library === w.library && (!w.edge || f.edge === w.edge)))
    .map((w) => `the library ${name(w)} has no typeface in ci-fonts.ts, so nothing checks what it releases`)
