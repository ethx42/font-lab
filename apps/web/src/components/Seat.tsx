import { Component, Fragment, type ReactNode } from 'react'
import { useSeat } from '../lib/lettering'
import { undoesTyping } from '../lib/nav'

const page = () => (globalThis as { document?: Document }).document
const view = () => (globalThis as { window?: Window }).window
const isControl = (el: Element | null | undefined) => !!el?.matches('input, select, textarea, button')
/** What a person knows a control by. */
const nameOf = (el: Element) => el.id || el.getAttribute('aria-label') || el.textContent?.trim()

/** The control with the keyboard went with its piece. On nothing, the next key would be a shortcut that writes on the other piece.
 * It goes to the same control of the other piece; and to the list of pieces, where no key writes on one, if there is none, or if something was half typed: the rest of it is not for the other piece. */
const giveBack = (was: Element) => {
  const same = undoesTyping(was) ? [] : [...page()!.querySelectorAll<HTMLElement>(was.tagName)].filter((el) => nameOf(el) === nameOf(was) && !(el as HTMLButtonElement).disabled)
  // the panel is not scrolled to it: whoever had scrolled away from it stays where they were
  ;(same.length === 1 ? same[0] : page()!.getElementById('lt-piece'))?.focus({ preventScroll: true })
}

type Scrolled = [Element, number][]
/** Keeps the keyboard from one piece to the next, also while another typeface is being read and there is none, and keeps the panel where it was.
 * A class for one thing only: what has the keyboard, and where that was scrolled, just before the old controls go. */
class Keeper extends Component<{ seat: string }> {
  private owed: Element | null = null
  /** The person has put the keyboard somewhere since: it stays there. */
  private drop = () => { this.owed = null }
  override componentDidMount() {
    view()?.addEventListener?.('pointerdown', this.drop, true)
    view()?.addEventListener?.('focusin', this.drop, true)
  }
  override componentWillUnmount() {
    view()?.removeEventListener?.('pointerdown', this.drop, true)
    view()?.removeEventListener?.('focusin', this.drop, true)
  }
  override getSnapshotBeforeUpdate(was: { seat: string }) {
    const on = was.seat === this.props.seat ? null : page()?.activeElement
    // only a control of a piece on the page: what the person presses in the form that makes one, or beside the piece, is theirs
    if (!on || !isControl(on) || !on.closest('[data-piece]')) return null
    this.owed = on
    // the browser moves the panel while the controls change under the keyboard: a row is taller with it, and the old page goes a piece at a time
    const scrolled: Scrolled = []
    for (let el = on.parentElement; el; el = el.parentElement) if (el.scrollTop) scrolled.push([el, el.scrollTop])
    return scrolled
  }
  override componentDidUpdate(_: unknown, __: unknown, scrolled: Scrolled | null) {
    // with no piece yet there is nowhere to give it
    if (!this.props.seat) return
    const was = this.owed
    this.owed = null
    if (was && !isControl(page()?.activeElement)) giveBack(was)
    for (const [el, top] of scrolled ?? []) el.scrollTop = top
  }
  override render() { return null }
}
/** Goes first in the page of the pieces, and stays when there is no piece. */
export const KeepKeyboard = () => <Keeper seat={useSeat()} />

/** Whatever writes on the open piece goes in here: with another piece they are other controls, and what was half typed or pressed in the old ones goes with them. */
export const Seat = ({ children }: { children: ReactNode }) => <Fragment key={useSeat()}>{children}</Fragment>
