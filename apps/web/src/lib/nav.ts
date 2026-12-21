import { useStore } from './store'
import { fontAt } from './engine'
import { groupGlyphs } from '../components/GlyphRail'

export const inField = (el: Element | null) => {
  if (!el) return false
  const t = el.tagName
  if (t === 'TEXTAREA' || t === 'SELECT' || (el as HTMLElement).isContentEditable) return true
  return t === 'INPUT' && !['range', 'checkbox', 'radio', 'button'].includes((el as HTMLInputElement).type)
}

export const orderedGlyphs = () => {
  const s = useStore.getState()
  return groupGlyphs(fontAt('order', s.project, s.location)).flatMap((g) => g.names)
}

