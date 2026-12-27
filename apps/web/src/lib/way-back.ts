type Undoable = { past: readonly unknown[]; endGesture: (label: string) => void; undo: () => unknown; lastLabel: string }

/** «Deshacer» in a message about the last step of a document: it takes back that step and no other, and is there only while it is the last one. */
export const wayBack = (store: { getState: () => Undoable }) => {
  const step = store.getState().past.at(-1), can = () => store.getState().past.at(-1) === step
  return {
    label: 'Deshacer',
    can,
    run: () => {
      // what is being dragged is a step of its own, done after
      store.getState().endGesture(store.getState().lastLabel)
      if (!can()) return false
      store.getState().undo()
      // a document may refuse: a piece behind a form is not touched
      return !can()
    },
  }
}
