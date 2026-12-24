import type { Note } from '../../shared/engine'
import { m } from './paraglide/messages.js'
export const say = (note: Note, options?: { locale: 'en' | 'es' }): string => {
  switch (note.code) {
    case 'coverageToDraw': return m.engine_coverageToDraw(note.data, options)
    case 'coverageTarget': return m.engine_coverageTarget(note.data, options)
    case 'ascenderLow': return m.engine_ascenderLow(note.data, options)
    case 'coverageMissingFix': return m.engine_coverageMissingFix({}, options)
  }
}
