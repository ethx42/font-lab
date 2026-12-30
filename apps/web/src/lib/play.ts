import { create } from 'zustand'
import { useStore } from './store'
import { drifted } from './view'

/** The axes that move by themselves, each with when it began. */
export const usePlay = create<{ since: Record<string, number> }>()(() => ({ since: {} }))
/** One lap, there and back. */
const LAP = 4000
let frame = 0, last: Record<string, number> | null = null

/** The axes stay where they are. */
export const still = () => {
  if (!Object.keys(usePlay.getState().since).length) return
  cancelAnimationFrame(frame)
  usePlay.setState({ since: {} })
}
const move = (now: number) => {
  const { location, project } = useStore.getState(), { since } = usePlay.getState(), axes = project.axes.filter((a) => a.tag in since)
  // the person, the address or another typeface has taken the view somewhere: it stays there
  if (location !== last || !axes.length) return still()
  last = { ...location, ...Object.fromEntries(axes.map((a) => [a.tag, Math.round(a.min + (a.max - a.min) * (0.5 - 0.5 * Math.cos((((now - since[a.tag]!) / LAP) % 1) * Math.PI * 2)))])) }
  useStore.setState(drifted(useStore.getState(), last))
  frame = requestAnimationFrame(move)
}
/** Sets an axis going, or stops it. */
export const play = (tag: string) => {
  const { [tag]: on, ...rest } = usePlay.getState().since
  still()
  const since = on === undefined ? { ...rest, [tag]: performance.now() } : rest
  if (!Object.keys(since).length) return
  usePlay.setState({ since })
  last = useStore.getState().location
  frame = requestAnimationFrame(move)
}
