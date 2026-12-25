/** The engine's notes as sentences. In the browser with the user's `t`; for agents with English, from the same catalog. */
import type { Note } from '../../shared/engine'
import type { T } from './runtime'
export const say = (t: T, note: Note): string => {
  switch (note.code) {
    case 'coverageToDraw': return t('engine.coverageToDraw', note.data)
    case 'coverageTarget': return t('engine.coverageTarget', note.data)
    case 'ascenderLow': return t('engine.ascenderLow', note.data)
    case 'coverageMissingFix': return t('engine.coverageMissingFix')
  }
}
