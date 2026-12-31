import { stopListening } from './persistence'

type Line = { addEventListener(type: string, on: never): void; close(): void }

/**
 * Puts `Source` where the page looks for `EventSource`, and gives the way back. A line left open looks for an `EventSource` again after its silence, long after its test: so the way
 * back closes the page's own, which any boot or reconnection opens, and refuses to go on in silence when a test has left another open.
 */
export const listenWith = (Source: new () => Line) => {
  const was = Object.getOwnPropertyDescriptor(globalThis, 'EventSource'), open = new Set<Line>()
  Object.assign(globalThis, { EventSource: class extends Source {
    constructor() { super(); open.add(this) }
    override close() { open.delete(this); super.close() }
  } })
  return () => {
    stopListening()
    if (was) Object.defineProperty(globalThis, 'EventSource', was)
    else Reflect.deleteProperty(globalThis, 'EventSource')
    const left = open.size
    for (const line of open) line.close()
    if (left) throw new Error(`${left} line(s) to the lab left open by the test: whoever calls startEvents() closes it`)
  }
}
