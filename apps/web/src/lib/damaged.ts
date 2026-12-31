import { useMemo } from 'react'
import { create } from 'zustand'
import { api, type LetteringSummary, type ProjectSummary, type Trouble } from './api'
import { switchProject, useLettering } from './lettering'
import { titleOf } from './pair'
import { useStore } from './store'
import { inOrder } from './turns'

/** A typeface that is there and cannot be opened, or a `piece` of it. `trashed`: it is in the trash, and stays there. */
export type Broken = { project: string; piece?: string; label: string; trouble: Trouble; trashed?: boolean }
type Shut = ProjectSummary & { trouble: Trouble }
const isShut = (p: ProjectSummary): p is Shut => !!p.trouble

/** Beside the name of each, in every list. */
export const SHUT = '(no se puede abrir)'
/** What its button does: there is a way back, or only a reason. */
export const wayOf = ({ recover }: Trouble) => (recover ? 'Recuperar…' : 'Por qué…')

/** Whole, and not for this lab: the trash keeps it until a lab that understands it comes. */
export const foreign = (trouble?: Trouble) => trouble?.kind === 'newer' || trouble?.kind === 'unclear'

/** `types`: apart from `projects`, which holds what can be opened, so that nothing opens one of these by itself. */
export const useBroken = create<{ types: Shut[]; asking: Broken | null }>()(() => ({ types: [], asking: null }))
export const askRepair = (asking: Broken) => useBroken.setState({ asking })
export const brokenType = (p: Shut): Broken => ({ project: p.id, label: titleOf(p), trouble: p.trouble })
export const brokenPieces = (project: string, list: LetteringSummary[]): Broken[] => list.flatMap(({ name, trouble }) => (trouble ? [{ project, piece: name, label: name, trouble }] : []))

/** What a message says of one: whether it can be opened, and whatever is found of that later. */
export const aboutOf = ({ project, piece }: Pick<Broken, 'project' | 'piece'>) => `damaged:${piece ? JSON.stringify([project, piece]) : project}` as const

const typesInOrder = inOrder<Shut[]>()
/** One that was put in the trash, or opens again; or that came out of it and does not open. */
export const known = (id: string, shut?: Shut) => useBroken.setState((s) => ({ types: typesInOrder.did((all) => [...all.filter((t) => t.id !== id), ...(shut ? [shut] : [])])(s.types) }))
/** Read again, and what is known by then. One that fails leaves what was known. */
export const readBroken = async () => {
  const { take } = typesInOrder.ask(), types = take((await api.brokenProjects()).filter(isShut))
  if (types) useBroken.setState({ types })
  return useBroken.getState().types
}
export const loadBroken = () => readBroken().catch(() => null)

/** As far as this page knows: in the list of its kind with its `trouble`. */
export const isBroken = ({ project, piece }: Pick<Broken, 'project' | 'piece'>) =>
  piece ? useLettering.getState().projectId === project && useLettering.getState().list.some((x) => x.name === piece && x.trouble) : useBroken.getState().types.some((t) => t.id === project)

/** For a notice, which may be read later: about what it is by then. */
export const askAgain = ({ id, trouble }: Shut) => {
  const now = () => useBroken.getState().types.find((t) => t.id === id)
  return { label: wayOf(trouble), run: () => { const p = now(); if (p) askRepair(brokenType(p)) }, can: () => !!now() }
}

/** Every typeface of the lab. One that broke since the list was read is told as broken. */
export const useTypes = () => {
  const projects = useStore((s) => s.projects), types = useBroken((s) => s.types)
  return useMemo(() => [...projects.filter((p) => !types.some((t) => t.id === p.id)), ...types], [projects, types])
}
/** What choosing a typeface in a list does. */
export const openType = (p: ProjectSummary) => (isShut(p) ? askRepair(brokenType(p)) : void switchProject(p.id))
