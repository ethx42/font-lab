import { attempt } from './attempt'
import { startJudge } from './judge'
import { startLetteringAutosave } from './lettering'
import { applyUrlToStore, boot, startPersistence } from './persistence'
import { startPreview } from './preview'
import { startBroken } from './repair'

/** What works on the stores, for as long as the tab: it begins before anything is drawn, and does not end with it. What saves has to begin, or the page does not open;
 * the rest is told and done without. The way back is for tests: nothing in the page stops it. */
export const startPage = () => {
  const stops: (() => void)[] = [], stop = () => stops.splice(0).forEach((end) => attempt(end))
  attempt(applyUrlToStore)
  try {
    stops.push(startPersistence())
    stops.push(startLetteringAutosave())
  } catch (err) {
    stop()
    throw err
  }
  for (const start of [startPreview, startJudge, startBroken]) attempt(() => stops.push(start()))
  void boot()
  return stop
}
