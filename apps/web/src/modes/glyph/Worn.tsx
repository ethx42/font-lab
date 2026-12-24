import { useStore } from '../../lib/store'
import { useFont } from '../../lib/hooks'
import type { RGlyph } from '../../lib/engine'

/** The letter with its skin, as it goes out, behind the one the hand edits. While a drag lasts it waits, dimmed, for the hand to rest. */
export const Worn = ({ name, bare, filled }: { name: string; bare: RGlyph; filled: boolean }) => {
  const font = useFont('puesta'), g = font.glyph(name), fresh = font.ready(name), dragging = useStore((s) => !!s.gestureStart)
  if (!g || (!fresh && g.d === bare.d)) return filled ? <path className="outline filled" d={bare.d} /> : null
  return <path className={`worn${filled ? ' filled' : ''}`} data-stale={!fresh && dragging} d={g.d} transform={`translate(${(bare.advance - g.advance) / 2} 0)`} />
}
