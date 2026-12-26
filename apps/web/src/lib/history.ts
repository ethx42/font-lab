import { useLettering } from './lettering'
import { useStore, type State } from './store'
import { settled, viewStep } from './view'

type Way = 'undo' | 'redo'

/** Undo and redo as a person asks for them, by the keys, the buttons or the palette: the last thing done here goes back. A value of the view, which no document holds,
 * goes back on screen. A step of the document may be out of view, so it is told. They follow the mode, since lettering keeps its own history. */
export const step = (way: Way) => {
  const s = useStore.getState(), lettering = s.mode === 'lettering', view = lettering || s.gestureStart ? null : viewStep(s, way)
  if (view) return useStore.setState(view)
  const done = (lettering ? useLettering.getState() : s)[way]()
  if (done) s.toast({ text: way === 'undo' ? `Se deshizo: ${done}.` : `Se rehízo: ${done}.`, latest: true })
}

/** The name of the step `step` would take, in the typeface's modes. */
export const nextStep = (s: State, way: Way) => (way === 'undo' ? s.views.past.at(-1) ?? s.past.at(-1) : s.views.future[0] ?? s.future[0])?.label

/** A field is left, a pointer or an arrow let go: the next value is another step. */
export const endVisits = () => {
  const end = () => useStore.setState((s) => (s.views.open ? { views: settled(s.views) } : s))
  const key = (e: KeyboardEvent) => /^(Arrow|Page|Home|End)/.test(e.key) && end()
  window.addEventListener('focusout', end)
  window.addEventListener('pointerup', end)
  window.addEventListener('keyup', key)
  return () => {
    window.removeEventListener('focusout', end)
    window.removeEventListener('pointerup', end)
    window.removeEventListener('keyup', key)
  }
}
