/**
 * Answers may come in another order than they were asked for. The one rule for them: an answer is applied unless something asked for later already was,
 * so one that never comes does not hold back the one before it.
 * A turn is taken as each request goes out, and says whether its answer may be applied. `answered: false`: whether it still could, for a request that failed.
 */
export const inOrder = () => {
  let asked = 0, applied = 0
  return () => {
    const turn = ++asked
    return (answered = true) => {
      if (turn < applied) return false
      if (answered) applied = turn
      return true
    }
  }
}
