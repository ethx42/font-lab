import type { Project } from '@lab/engine'
import { create, type StoreApi } from 'zustand'
import type { Given } from './given'
import { decide, type Here, type Out, type Place } from './place'
type State = { project: Project; dirty: boolean; place: Place<Project>; out: Out<Project> | null }
type Shut = { place?: never; out?: never; dirty?: true }
type Partly = Partial<Omit<State, 'place' | 'out' | 'dirty'>> & Shut
type Open = Omit<StoreApi<State>, 'setState'> & { setState: (p: Partly | ((s: State) => Partly)) => void }
export const S = create<State>()(() => ({}) as State) as unknown as { <U>(f: (s: State) => U): U } & Open
declare const p: Project, by: Given<Project>, any: any, here: Here<Project>
const take = (g: Given<Project>) => decide(here, g, true, { as: 'took' }), old = S.getState(), kept = { ...old, dirty: true as const }
S.setState({ dirty: true }); S.setState({ project: p }); S.setState((s) => ({ project: s.project, dirty: true }))
// @ts-expect-error 1 spread
take({ ...by, doc: p })
// @ts-expect-error 2 by hand
take({ doc: p, rev: 1, mark: null })
// @ts-expect-error 3 a spread put back whole
S.setState({ ...old })
// @ts-expect-error 4 the state itself
S.setState(old)
// @ts-expect-error 5 in a variable
S.setState(kept)
// @ts-expect-error 6 from an updater
S.setState((s) => ({ ...s }))
// @ts-expect-error 7 clean over anything
S.setState({ dirty: false })
// @ts-expect-error 8 Object.assign
take(Object.assign({}, by, { doc: p }))
// @ts-expect-error 9 structuredClone
take(structuredClone(by))
// @ts-expect-error 10 any
take(any)
// @ts-expect-error 11 parsed
take(JSON.parse('{}'))
// @ts-expect-error 12 any in the store
S.setState(any)
