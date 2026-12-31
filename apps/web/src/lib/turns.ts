/**
 * Answers may come in another order than they were asked for. One rule, for whatever the lab is asked again and again:
 * an answer is applied unless one asked for later already was, so one that never comes holds back nothing;
 * and what was done here holds over every answer asked for before it was done: it is done again on it.
 */
export const inOrder = <T>() => {
  type Change = (v: T) => T
  let last = 0, applied = 0, done: { at: number; change: Change }[] = []
  return {
    /** As a request goes out. `take`: its answer as it is to be shown, or null when it comes late. */
    ask: () => {
      const turn = ++last, late = () => turn < applied
      return {
        late,
        take: (answer: T): T | null => {
          if (late()) return null
          applied = turn
          done = done.filter((d) => d.at > turn)
          return done.reduce((v, d) => d.change(v), answer)
        },
      }
    },
    /** Once the lab has done it. It is given back, for what is shown now; it must do for any list, one that has it already too. */
    did: (change: Change) => (done.push({ at: ++last, change }), change),
  }
}

/** An order for each typeface: what is asked or done in one says nothing of the list of another. As many as typefaces were opened. */
export const inOrderOf = <T>() => {
  const orders = new Map<string, ReturnType<typeof inOrder<T>>>()
  return (project: string) => orders.get(project) ?? orders.set(project, inOrder<T>()).get(project)!
}
