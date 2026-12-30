import { useMemo, type ComponentProps, type ReactNode } from 'react'
import { useStore } from '../lib/store'
import { useBareFont } from '../lib/hooks'
import { move, read } from '../lib/draw'
import { built, gradeOf, pathsOf } from '../lib/letter'
import { NumberField, type Of } from './DraftField'
import { still } from '../lib/play'
import { change, current, letter, onMaster, setMargin, stand, useDraw } from '../lib/drawing'

/** What a number read on a drawing is for: the letter, and the point of the axes it is seen at, since at another one the same line has other numbers. An outline is also for the master it is written on. */
const useDrawnAt = (name: string): Of => {
  const project = useStore((s) => s.project), location = useStore((s) => s.location)
  useStore((s) => s.target)
  return [project.id, name, onMaster() ? letter().where.master : '', ...project.axes.map((a) => location[a.tag] ?? a.default)]
}
/** Every number read on a drawing at the weight on view is one of these. Whoever enters it stops the axes: a number that moves can be neither read nor typed. */
export const DrawnNumber = ({ name, className, title, label, ...box }: { name: string; label: ReactNode } & Omit<ComponentProps<typeof NumberField>, 'of'>) => {
  const of = useDrawnAt(name)
  return <label className={className} title={title} onFocus={still}>{label}<NumberField {...box} of={of} /></label>
}
/** `onSet` is told how to get the new value from the one it has where it is written, which between two weights is not the one shown. */
const NumField = ({ name, label, title, value, onSet }: { name: string; label: string; title?: string; value: number; onSet: (to: (now: number) => number) => void }) => (
  <DrawnNumber name={name} className="nfield" title={title} label={<span>{label}</span>} value={value} shown={String(Math.round(value * 10) / 10)} onSet={(v) => Math.abs(v) < 20000 && onSet(() => v)} onStep={(dir, big) => onSet((now) => now + dir * (big ? 10 : 1))} />
)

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
  const go = (k: 'x' | 'y', to: (now: number) => number) => {
    if (onMaster()) stand()
    const at = Math.min(...current().flatMap((p, pi) => read(p).pts.filter((_, i) => sel.has(`${pi}:${i}`))).map((p) => p[k]))
    change('mover puntos', (ps) => move(ps, sel, { x: 0, y: 0, [k]: to(at) - at }, { loose }))
  }
  return (
    <div className="nrow" role="group" aria-label="Coordenadas de lo elegido">
      <span className="plabel">{pts.length === 1 ? 'Punto' : `${pts.length} puntos`}</span>
      <NumField name={name} label="X" value={x} onSet={(v) => go('x', v)} />
      <NumField name={name} label="Y" value={y} onSet={(v) => go('y', v)} />
    </div>
  )
}

/** Width and margins as they are, for a letter that no longer takes them from the knobs. */
export const DrawnMargins = ({ name }: { name: string }) => {
  const font = useBareFont('cur'), g = font.glyph(name), grade = useStore((s) => gradeOf(s.project.glyphEdits[name])), all = useStore((s) => s.target === 'all')
  if (!g) return null
  const set = (side: 'left' | 'right' | 'advance', to: (now: number) => number) => {
    const { p, where } = letter(), { params } = onMaster() ? stand() : where, now = built(p, params, name)
    if (!now) return
    const at = { left: now.lsb, right: now.rsb, advance: now.advance }[side]
    setMargin(side, to(at) - at)
  }
  return (
    <div className="nrow" role="group" aria-label="Ancho y márgenes" title={grade === 'trazo' ? 'Valen en todos los pesos' : all ? 'Cambian en todos los pesos' : 'Solo de este peso'}>
      <NumField name={name} label="Avance" title="Ancho total de la letra" value={g.advance} onSet={(v) => set('advance', v)} />
      <NumField name={name} label="Izq." title="Aire a la izquierda" value={g.lsb} onSet={(v) => set('left', v)} />
      <NumField name={name} label="Der." title="Aire a la derecha" value={g.rsb} onSet={(v) => set('right', v)} />
    </div>
  )
}
