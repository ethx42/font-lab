import { Component, Fragment, type ReactNode } from 'react'
import { useSeat } from '../lib/lettering'
import { undoesTyping } from '../lib/nav'

const page = () => (globalThis as { document?: Document }).document
/** What a person knows a control by. */
const nameOf = (el: Element) => el.id || el.getAttribute('aria-label') || el.textContent?.trim()

/** The control with the keyboard went with its piece. On nothing, the next key would be a shortcut that writes on the other piece.
 * It goes to the same control of the other piece; and to the list of pieces, where no key writes on one, if there is none, or if something was half typed: the rest of it is not for the other piece. */
const giveBack = (was: Element) => {
  const same = undoesTyping(was) ? [] : [...page()!.querySelectorAll<HTMLElement>(was.tagName)].filter((el) => nameOf(el) === nameOf(was) && !(el as HTMLButtonElement).disabled)
  ;(same.length === 1 ? same[0] : page()!.getElementById('lt-piece'))?.focus({ preventScroll: true })
}

type Props = { seat: string; children: ReactNode }
/** A class for one thing only: what has the keyboard just before the old controls go. */
class Keyed extends Component<Props> {
  override getSnapshotBeforeUpdate(was: Props) { return was.seat === this.props.seat ? null : page()?.activeElement ?? null }
  override componentDidUpdate(_: Props, __: unknown, had: Element | null) {
    // with several seats on the page the first one gives it back, and the others find it given
    if (had && !had.isConnected && !page()!.activeElement?.matches('input, select, textarea, button')) giveBack(had)
  }
  override render() { return <Fragment key={this.props.seat}>{this.props.children}</Fragment> }
}

/** Whatever writes on the open piece goes in here: with another piece they are other controls, and what was half typed or pressed in the old ones goes with them. */
export const Seat = ({ children }: { children: ReactNode }) => <Keyed seat={useSeat()}>{children}</Keyed>
