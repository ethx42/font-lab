import { useMemo, useState } from 'react'
import { useStore } from '../lib/store'
import { useBareFont } from '../lib/hooks'
import { move, read } from '../lib/draw'
import { built, gradeOf, pathsOf } from '../lib/letter'
import { change, current, letter, onMaster, setMargin, stand, useDraw } from '../lib/drawing'

const NumField = ({ label, title, value, onSet }: { label: string; title?: string; value: number; onSet: (v: number) => void }) => {
  const [text, setText] = useState<string | null>(null), shown = String(Math.round(value * 10) / 10)
  const send = () => {
    const v = parseFloat((text ?? '').replace(',', '.'))
    setText(null)
    if (text !== shown && Number.isFinite(v) && Math.abs(v) < 20000) onSet(v)
  }
  return (
    <label className="nfield" title={title}>
      <span>{label}</span>
      <input className="field num" inputMode="decimal" value={text ?? shown} onFocus={(e) => (setText(shown), e.target.select())} onChange={(e) => setText(e.target.value)} onBlur={send} onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur()
        if (e.key === 'Escape') (setText(null), e.currentTarget.blur())
        if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
        e.preventDefault()
        const v = Math.round(value) + (e.key === 'ArrowUp' ? 1 : -1) * (e.shiftKey ? 10 : 1)
        onSet(v)
        setText(String(v))
      }} />
    </label>
  )
}

/** Where the points in hand are: one point, or the lower left corner of several. */
export const SelectionFields = () => {
  const mode = useStore((s) => s.mode), sel = useDraw((s) => s.sel), loose = useDraw((s) => s.loose)
  return mode === 'glyph' && sel.size ? <Coordinates sel={sel} loose={loose} /> : null
}
const Coordinates = ({ sel, loose }: { sel: ReadonlySet<string>; loose: ReadonlySet<string> }) => {
  const name = useStore((s) => s.glyph), font = useBareFont('cur')
  const pts = useMemo(() => pathsOf(font.project, font.params, name).flatMap((p, pi) => read(p).pts.filter((_, i) => sel.has(`${pi}:${i}`))), [font, name, sel])
  if (!pts.length) return null
  const x = Math.min(...pts.map((p) => p.x)), y = Math.min(...pts.map((p) => p.y))
  // typed between two weights, the number is for the master the edit goes to
  const go = (k: 'x' | 'y', v: number) => {
    if (onMaster()) stand()
    const at = Math.min(...current().flatMap((p, pi) => read(p).pts.filter((_, i) => sel.has(`${pi}:${i}`))).map((p) => p[k]))
    change('mover puntos', (ps) => move(ps, sel, { x: 0, y: 0, [k]: v - at }, { loose }))
  }
  return (
    <div className="nrow" role="group" aria-label="Coordenadas de lo elegido">
      <span className="plabel">{pts.length === 1 ? 'Punto' : `${pts.length} puntos`}</span>
      <NumField label="X" value={x} onSet={(v) => go('x', v)} />
      <NumField label="Y" value={y} onSet={(v) => go('y', v)} />
    </div>
  )
}

/** Width and margins as they are, for a letter that no longer takes them from the knobs. */
export const DrawnMargins = ({ name }: { name: string }) => {
  const font = useBareFont('cur'), g = font.glyph(name), grade = useStore((s) => gradeOf(s.project.glyphEdits[name])), all = useStore((s) => s.target === 'all')
  if (!g) return null
  const to = (side: 'left' | 'right' | 'advance', v: number) => {
    const { p, where } = letter(), { params } = onMaster() ? stand() : where, now = built(p, params, name)
    if (now) setMargin(side, v - { left: now.lsb, right: now.rsb, advance: now.advance }[side])
  }
  return (
    <div className="nrow" role="group" aria-label="Ancho y márgenes" title={grade === 'trazo' ? 'Valen en todos los pesos' : all ? 'Cambian en todos los pesos' : 'Solo de este peso'}>
      <NumField label="Avance" title="Ancho total de la letra" value={g.advance} onSet={(v) => to('advance', v)} />
      <NumField label="Izq." title="Aire a la izquierda" value={g.lsb} onSet={(v) => to('left', v)} />
      <NumField label="Der." title="Aire a la derecha" value={g.rsb} onSet={(v) => to('right', v)} />
    </div>
  )
}
