import { startTransition, useEffect, useState } from 'react'
import { lintGlyph, type DrawingLint } from '@lab/engine'
import { useStore } from '../lib/store'
import { showLint } from '../lib/drawing'

const SHOWN = 4
/** What a type designer would mark on a proof of this letter. Asked for once the hand rests; it never stops anything. */
export const DrawingNotes = ({ name }: { name: string }) => {
  const project = useStore((s) => s.project), busy = useStore((s) => !!s.gestureStart), [found, setFound] = useState<{ name: string; list: DrawingLint[] }>(), [all, setAll] = useState(false)
  useEffect(() => {
    if (busy) return
    const t = setTimeout(() => { const list = lintGlyph(project, name); startTransition(() => setFound({ name, list })) }, 350)
    return () => clearTimeout(t)
  }, [project, name, busy])
  if (found?.name !== name || !found.list.length) return null
  const { list } = found, names = (ids: string[] = []) => (ids.length === project.masters.length ? '' : ` Solo en ${project.masters.filter((m) => ids.includes(m.id)).map((m) => m.name).join(', ')}.`)
  return (
    <div className="notes" role="group" aria-label="Para revisar en el dibujo">
      <span className="muted" title="Observaciones, no errores: decides tú">Para revisar</span>
      {list.slice(0, all ? undefined : SHOWN).map((l, i) => {
        const text = l.detail + names(l.masters)
        return l.seg === undefined ? <p key={i}>{text}</p> : <button key={i} onClick={() => showLint(l)} title="Elegir ese punto">{text}</button>
      })}
      {list.length > SHOWN && <button className="more" onClick={() => setAll(!all)}>{all ? 'Ver menos' : `Ver ${list.length - SHOWN} más`}</button>}
    </div>
  )
}
