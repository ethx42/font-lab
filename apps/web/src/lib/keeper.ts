import { useEffect, useRef } from 'react'
import { inField } from './nav'

const agents = () => document.querySelector<HTMLElement>('.agent-pane')
/** The agents have the keyboard, and no control of theirs does: nothing typed there reaches anybody. `typing`: nor the lab, whose shortcuts would take it for theirs, until Escape or a press. */
export const park = (typing: boolean) => {
  const pane = agents()
  if (!pane) return
  const ends = new AbortController(), { signal } = ends
  pane.tabIndex = -1
  pane.toggleAttribute('data-typing', typing)
  pane.addEventListener('pointerdown', () => pane.removeAttribute('data-typing'), { signal })
  pane.addEventListener('keydown', (e) => { if (e.key === 'Escape' && e.target === pane) pane.blur() }, { signal })
  pane.addEventListener('blur', () => {
    // another window has the keyboard, not another element
    if (document.activeElement === pane) return
    ends.abort()
    pane.removeAttribute('tabindex')
    pane.removeAttribute('data-typing')
  }, { signal })
  pane.focus({ preventScroll: true })
}

/** For a panel that the agents take the place of, whatever makes the room short: the keyboard it had goes with them, and comes back to the same field with the panel,
 * unless the person went on elsewhere. The field is left as by a click elsewhere, and does then what it does. */
export const useKeeper = () => {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    const panel = ref.current
    if (!panel) return
    /** `lent`: what the box of the agents said when the keyboard went to them */
    let had: HTMLElement | null = null, lent: string | null = null
    // a box that was typed in is another element once it is left: the same field is the one of its name
    const again = (e: HTMLElement | null) => (e?.ariaLabel && [...panel.querySelectorAll<HTMLElement>(e.tagName)].find((x) => x.ariaLabel === e.ariaLabel)) || null
    const goal = () => agents()?.querySelector('textarea') ?? null
    const shown = () => panel.getClientRects().length > 0
    const come = (e: FocusEvent) => void (had = e.target as HTMLElement)
    // the browser also takes the keyboard from what is no longer shown: that is not the person leaving
    const go = () => { if (shown() && document.activeElement !== had) had = null }
    const elsewhere = (e: Event) => { if (lent !== null && !(e.target as Element).closest?.('.agent-pane')) had = lent = null }
    const look = () => {
      const now = document.activeElement as HTMLElement | null
      if (!shown()) {
        if (!had?.isConnected || lent !== null || ![had, document.body].includes(now!)) return
        const typing = inField(had), box = goal()
        lent = box?.value ?? ''
        // told again even if the panel is back before the next frame
        size.unobserve(panel)
        size.observe(panel)
        if (typing && box && !box.disabled) box.focus({ preventScroll: true })
        else park(typing)
      } else if (lent !== null) {
        const back = had?.isConnected ? had : again(had), idle = !now || now === document.body || now === agents() || (now === goal() && goal()!.value === lent)
        had = lent = null
        if (!idle) return
        agents()?.removeAttribute('data-typing')
        if (back) back.focus()
        else now?.blur()
      }
    }
    const size = new ResizeObserver(look), ends = new AbortController(), { signal } = ends
    // a key may come before the next frame, which is when the size is told
    window.addEventListener('keydown', look, { capture: true, signal })
    for (const type of ['focusin', 'pointerdown']) window.addEventListener(type, elsewhere, { capture: true, signal })
    panel.addEventListener('focusin', come, { signal })
    panel.addEventListener('focusout', go, { signal })
    size.observe(panel)
    return () => {
      size.disconnect()
      ends.abort()
      if (lent !== null) agents()?.removeAttribute('data-typing')
    }
  }, [])
  return ref
}
