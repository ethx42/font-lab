import { useEffect, useRef } from 'react'
import { inField } from './nav'

/** The agents have the keyboard, and no control of theirs does: nothing typed there reaches anybody. `typing`: nor the lab, whose shortcuts would take it for theirs. */
export const park = (typing: boolean) => {
  const pane = document.querySelector<HTMLElement>('.agent-pane')
  if (!pane) return
  pane.tabIndex = -1
  pane.toggleAttribute('data-typing', typing)
  const end = () => {
    // another window has the keyboard, not another element
    if (document.activeElement === pane) return
    pane.removeEventListener('blur', end)
    pane.removeAttribute('tabindex')
    pane.removeAttribute('data-typing')
  }
  pane.addEventListener('blur', end)
  pane.focus({ preventScroll: true })
}

/** For a panel that the agents take the place of, whatever makes the room short: the keyboard it had goes with them, and comes back to the same field with the panel.
 * The field is left as by a click elsewhere, and does then what it does. */
export const useKeeper = () => {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    const panel = ref.current
    if (!panel) return
    let had: HTMLElement | null = null, lent = false
    // a box that was typed in is another element once it is left: the same field is the one of its name
    const again = (e: HTMLElement | null) => (e?.ariaLabel && [...panel.querySelectorAll<HTMLElement>(e.tagName)].find((x) => x.ariaLabel === e.ariaLabel)) || null
    const shown = () => panel.getClientRects().length > 0
    const come = (e: FocusEvent) => void (had = e.target as HTMLElement)
    // the browser also takes the keyboard from what is no longer shown: that is not the person leaving
    const go = () => { if (shown() && document.activeElement !== had) had = null }
    const look = () => {
      if (!shown()) {
        if (!had?.isConnected || lent || ![had, document.body].includes(document.activeElement as HTMLElement)) return
        lent = true
        // told again even if the panel is back before the next frame
        size.unobserve(panel)
        size.observe(panel)
        const typing = inField(had), box = document.querySelector<HTMLElement>('.agent-pane textarea:enabled')
        if (typing && box) box.focus({ preventScroll: true })
        else park(typing)
      } else if (lent) {
        lent = false
        const now = document.activeElement, back = had?.isConnected ? had : again(had)
        had = null
        // the person went on elsewhere meanwhile
        if (now && now !== document.body && !now.matches('.agent-pane')) return
        if (back) back.focus()
        else (now as HTMLElement | null)?.blur()
      }
    }
    const size = new ResizeObserver(look)
    // a key may come before the next frame, which is when the size is told
    window.addEventListener('keydown', look, true)
    panel.addEventListener('focusin', come)
    panel.addEventListener('focusout', go)
    size.observe(panel)
    return () => (size.disconnect(), window.removeEventListener('keydown', look, true), panel.removeEventListener('focusin', come), panel.removeEventListener('focusout', go))
  }, [])
  return ref
}
