import { Fragment, useLayoutEffect, useRef, type ReactNode } from 'react'
import { useSeat } from '../lib/lettering'

const page = () => (globalThis as { document?: Document }).document

/** Whatever writes on the open piece goes in here: what is half typed or half dragged in it goes when another piece takes the table, and never reaches that one.
 * The keyboard stays on the same control, now the other piece's: on nothing, the next letters would be shortcuts. */
export const Seat = ({ children }: { children: ReactNode }) => {
  const seat = useSeat(), last = useRef({ seat, id: '' })
  // read before the old controls go: afterwards nothing has the keyboard
  if (last.current.seat !== seat) last.current = { seat, id: page()?.activeElement?.id ?? '' }
  useLayoutEffect(() => {
    const { id } = last.current, now = id && page()?.getElementById(id)
    if (now && now !== page()?.activeElement) now.focus()
  }, [seat])
  return <Fragment key={seat}>{children}</Fragment>
}
