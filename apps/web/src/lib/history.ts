import { useLettering } from './lettering'
import { undoesTyping } from './nav'
import { useStore, type State } from './store'
import { NO_STEPS, reopened, settled, viewStep } from './view'

type Way = 'undo' | 'redo'

/** Says what was undone or redone, with the name of the step: it is often out of view. */
export const tell = (way: Way, done: string) => useStore.getState().toast({ text: way === 'undo' ? `Se deshizo: ${done}.` : `Se rehízo: ${done}.`, latest: true })

/** Undo and redo as a person asks for them, by the keys, the buttons or the palette: the last thing done here goes back. A value of the view, which no document holds,
 * goes back on screen, where it is seen; a step of the document is told. They follow the mode, since lettering keeps its own history. */
export const step = (way: Way) => {
  const s = useStore.getState(), lettering = s.mode === 'lettering', view = lettering || s.gestureStart ? null : viewStep(s, way)
  if (view) return useStore.setState(view)
  const done = (lettering ? useLettering.getState() : s)[way]()
  if (done) tell(way, done)
}

/** The name of the step `step` would take. As there, the view waits while something is in hand, and both ways end that first: a change in hand is then the last one, with nothing after it to redo. */
export const nextStep = (s: State, way: Way, piece = useLettering.getState()) => {
  const lettering = s.mode === 'lettering', doc = lettering ? piece : s, inHand = !!doc.gestureStart && doc.gestureStart !== (lettering ? piece.comp : s.project)
  const views = lettering || s.gestureStart ? NO_STEPS : settled(s.views)
  if (way === 'undo') return inHand ? doc.lastLabel : (views.past.at(-1) ?? doc.past.at(-1))?.label
  return inHand ? undefined : (views.future[0] ?? doc.future[0])?.label
}
/** The same for what shows it, told again only when the name changes: each store is read for the name itself. The piece's is read so that its changes are heard; what is
 * shown is worked out from both as they are when the reader renders */
export const useNextStep = (way: Way) => {
  useLettering((piece) => nextStep(useStore.getState(), way, piece))
  return useStore((s) => nextStep(s, way))
}
/** The visit is over, whether or not the browser says that a field was left. */
export const endVisit = () => useStore.setState((s) => (s.views.open ? { views: settled(s.views) } : s))

/** A field is left, a pointer or an arrow let go: the next value is another step. In a field where something is typed they only move the caret: undo is the browser's there,
 * and the step is what the field holds when it is left. Undone past what was typed in this visit, it goes back into the one before. */
export const endVisits = () => {
  const end = endVisit
  const letGo = () => undoesTyping(document.activeElement) || end()
  const key = (e: KeyboardEvent) => /^(Arrow|Page|Home|End)/.test(e.key) && letGo()
  const undone = (e: InputEvent) => e.inputType === 'historyUndo' && undoesTyping(document.activeElement) && useStore.setState((s) => ({ views: reopened(s.views) }))
  window.addEventListener('focusout', end)
  window.addEventListener('pointerup', letGo)
  window.addEventListener('keyup', key)
  // the event that announces it, so the field has not changed yet whoever hears first
  window.addEventListener('beforeinput', undone)
  return () => {
    window.removeEventListener('focusout', end)
    window.removeEventListener('pointerup', letGo)
    window.removeEventListener('keyup', key)
    window.removeEventListener('beforeinput', undone)
  }
}
