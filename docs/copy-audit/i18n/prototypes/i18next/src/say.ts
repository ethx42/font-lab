import type { TFunction } from 'i18next'
import type { Note } from '../../shared/engine'
export const say = (t: TFunction, note: Note): string => {
  switch (note.code) {
    case 'coverageToDraw': return t('engine.coverageToDraw', { count: note.data.count })
    case 'coverageTarget': return t('engine.coverageTarget', note.data)
    case 'ascenderLow': return t('engine.ascenderLow', note.data)
    case 'coverageMissingFix': return t('engine.coverageMissingFix')
  }
}
