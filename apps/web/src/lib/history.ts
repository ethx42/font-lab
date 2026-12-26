import { useLettering } from './lettering'
import { useStore } from './store'

/** Undo and redo as a person asks for them, by the keys, the buttons or the palette. They follow the mode, since lettering keeps its own history,
 * and say what they did: it is often out of view. */
export const step = (way: 'undo' | 'redo') => {
  const s = useStore.getState(), done = (s.mode === 'lettering' ? useLettering.getState() : s)[way]()
  if (done) s.toast({ text: way === 'undo' ? `Se deshizo: ${done}.` : `Se rehízo: ${done}.`, latest: true })
}
