import { useLettering } from './lettering'
import { useStore } from './store'

/** Says what was undone or redone, with the name of the step: it is often out of view. */
export const tell = (way: 'undo' | 'redo', done: string) => useStore.getState().toast({ text: way === 'undo' ? `Se deshizo: ${done}.` : `Se rehízo: ${done}.`, latest: true })

/** Undo and redo as a person asks for them, by the keys, the buttons or the palette. They follow the mode, since lettering keeps its own history. */
export const step = (way: 'undo' | 'redo') => {
  const s = useStore.getState(), done = (s.mode === 'lettering' ? useLettering.getState() : s)[way]()
  if (done) tell(way, done)
}
