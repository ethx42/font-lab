import { useStore } from './store'
import { fontAt } from './engine'
import { groupGlyphs } from '../components/GlyphRail'

export const inField = (el: Element | null) => {
  if (!el) return false
  if (el.hasAttribute?.('data-typing')) return true
  const t = el.tagName
  if (t === 'TEXTAREA' || t === 'SELECT' || (el as HTMLElement).isContentEditable) return true
  return t === 'INPUT' && !['range', 'checkbox', 'radio', 'button'].includes((el as HTMLInputElement).type)
}

/** Undo and redo are the browser's while something is typed in a field; on a list, or in a field nobody has typed in, they are the lab's. */
export const undoesTyping = (el: Element | null) => inField(el) && el!.tagName !== 'SELECT' && !el!.hasAttribute?.('data-typing') && (el as HTMLElement).dataset?.idle === undefined

/** What acts as it is pressed, and not when it is let go, runs before the browser takes the keyboard away: it leaves the field first, so that what is half typed goes to what it was typed for.
 * Only leaves it: the browser gives the keyboard to what was pressed, and draws no ring for a press. */
export const leaveField = (pressed: Element) => { const el = pressed.ownerDocument.activeElement; if (inField(el)) (el as HTMLElement).blur() }

/** The keys that move a slider: by the arrow, by the page or to an end. Any other one let go, as those of a shortcut in the middle of a drag, is not its business. */
export const movesSlider = (key: string) => /^(Arrow(Left|Right|Up|Down)|Page(Up|Down)|Home|End)$/.test(key)

export const orderedGlyphs = () => {
  const s = useStore.getState()
  return groupGlyphs(fontAt('order', s.project, s.location)).flatMap((g) => g.names)
}

