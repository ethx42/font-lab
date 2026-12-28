type Undoable = { past: readonly unknown[]; endGesture: (label: string) => void; undo: () => unknown; lastLabel: string }

/**
 * «Deshacer» in a message about the last step of a document: it takes back that step and no other, in the document it was made in, and
 * is there only while it can. `document` names the one on screen, read each time: a history can stay while the document it is under changes.
 */
export const wayBack = <S extends Undoable>(store: { getState: () => S }, document: (s: S) => string) => {
  const named = () => document(store.getState())
  const made = named(), step = store.getState().past.at(-1)
  const can = () => named() === made && store.getState().past.at(-1) === step
  return {
    label: 'Deshacer',
    can,
    run: () => {
      // another document on screen: nothing of it is touched, a drag neither
      if (named() !== made) return false
      // what is being dragged is a step of its own, done after
      store.getState().endGesture(store.getState().lastLabel)
      if (!can()) return false
      store.getState().undo()
      // a document may refuse: a piece behind a form is not touched
      return !can()
    },
  }
}
