import { create } from 'zustand'
import { ApiError, type LetteringSummary, type ProjectSummary, type Recover } from './api'
import { titleOf } from './pair'

/** Files the lab cannot read. The designer decides whether each goes back to its latest readable revision. */
export type Broken = { project: string; /** a piece of the project; without it, the typeface itself */ piece?: string; label: string; recover?: Recover; /** its file may be good, and this is why the lab cannot read it */ unreadable?: string }
export const useRepair = create<{ asking: Broken | null }>()(() => ({ asking: null }))
export const brokenType = (p: ProjectSummary): Broken => ({ project: p.id, label: titleOf(p), recover: p.recover, ...(p.unreadable && { unreadable: p.unreadable }) })
export const brokenPiece = (project: string, x: LetteringSummary): Broken => ({ project, piece: x.name, label: x.name, recover: x.recover, ...(x.unreadable && { unreadable: x.unreadable }) })
/** One that is damaged is recovered; one that cannot be read only says why. */
export const wordsOf = ({ unreadable }: { unreadable?: unknown }) => (unreadable
  ? { tag: 'ilegible', label: 'Por qué', why: 'el laboratorio no puede leer su archivo' }
  : { tag: 'dañada', label: 'Recuperar', why: 'su archivo está dañado' })
export const askRepair = (asking: Broken) => useRepair.setState({ asking })
export const isDamaged = (e: unknown) => e instanceof ApiError && !!(e.body as { damaged?: unknown } | null)?.damaged
