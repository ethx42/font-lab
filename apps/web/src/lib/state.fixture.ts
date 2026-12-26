/** How the tests put a store in a state, and read it: one way in and one way out, so that a change of what the stores hold is a change of this file. */
type Store<S> = { getState: () => S; setState: (state: Partial<S> | ((s: S) => Partial<S>)) => void }

export const seed = <S>(store: Store<S>, state: NoInfer<Partial<S> | ((s: S) => Partial<S>)>) => store.setState(state)

export const flat = <S>(state: S) => state
