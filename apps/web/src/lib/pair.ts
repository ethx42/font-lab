import { isItalic, italicProblem, type Project } from '@lab/engine'
import type { ProjectSummary, TrashEntry } from './api'

/** «Romana» and «Romana cursiva»: the two halves of a family share its name. */
export const titleOf = (p: Pick<ProjectSummary, 'family' | 'pair' | 'italic'>) => (p.pair?.half === 'italic' || p.italic ? `${p.family} cursiva` : p.family)

/** The other half of a family, when it is in the lab. */
export const mateOf = (projects: ProjectSummary[], id: string): ProjectSummary | null => {
  const own = projects.find((p) => p.id === id)?.pair
  return (own && projects.find((p) => p.id !== id && p.pair?.id === own.id && p.pair.half !== own.half)) || null
}

/** One line per family, where its first half stands: the upright before its italic, and each alone when the other is not here or one of them cannot be opened. */
export const familiesOf = (projects: ProjectSummary[]): ProjectSummary[][] =>
  projects.flatMap((p, i) => {
    const mate = mateOf(projects, p.id)
    if (!mate || p.trouble || mate.trouble || mateOf(projects, mate.id) !== p) return [[p]]
    return projects.indexOf(mate) < i ? [] : [p.pair!.half === 'italic' ? [mate, p] : [p, mate]]
  })

export type PairState =
  | { kind: 'mate'; mate: ProjectSummary; label: string }
  /** an upright that can have an italic; an italic whose upright is not here */
  | { kind: 'create' | 'join'; label: string; /** its other half, waiting in the trash */ trashed: TrashEntry | null; /** families it could be tied to */ options: ProjectSummary[] }

/** What a family can do about its other half; null when it has none to look for. */
export const pairState = (project: Project, projects: ProjectSummary[], trash: TrashEntry[] = []): PairState | null => {
  const mate = mateOf(projects, project.id)
  if (mate) return { kind: 'mate', mate, label: mate.pair!.half === 'italic' ? (mate.trouble ? 'Su cursiva no se puede abrir…' : 'Abrir cursiva') : mate.trouble ? 'Su redonda no se puede abrir…' : 'Abrir redonda' }
  const own = projects.find((p) => p.id === project.id)?.pair, leans = isItalic(project)
  if (!leans && italicProblem(project)) return null
  const trashed = (own && trash.find((e) => e.pair?.id === own.id && e.pair.half !== own.half)) ?? null
  const options = projects.filter((p) => p.id !== project.id && !p.trouble && !!p.italic !== leans && !mateOf(projects, p.id))
  return { kind: leans ? 'join' : 'create', label: leans ? 'Unir con su redonda…' : 'Crear cursiva…', trashed, options }
}
