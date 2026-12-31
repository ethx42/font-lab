import { useEffect, useReducer, useState } from 'react'
import type { Composition } from '@lab/lettering'
import { api, type Encargo } from '../lib/api'
import { useHere } from '../lib/hooks'
import { useLettering } from '../lib/lettering'
import { useStore } from '../lib/store'
import { inOrder } from '../lib/turns'

/** What these letters still owe: the characters pieces asked for on being saved. A click drops one, or asks for it again. */
export const Encargos = ({ comp, missing }: { comp: Composition; missing: string[] }) => {
  const id = comp.source.kind === 'font' ? `font-${comp.source.project}` : comp.source.kind
  const rev = useLettering((s) => s.serverRev), readOnly = useStore((s) => s.readOnly)
  const [got, setGot] = useState<{ id: string; list: Encargo[] }>({ id, list: [] })
  const [turn] = useState(inOrder), here = useHere(), [again, reread] = useReducer((n: number) => n + 1, 0)
  useEffect(() => {
    const take = turn()
    api.lettering.encargos(id).then((list) => here.current && take() && setGot({ id, list })).catch(() => {})
  }, [id, rev, again])
  const list = got.id === id ? got.list.filter((e) => e.status !== 'dibujado') : []
  const unsaved = missing.filter((ch) => !list.some((e) => e.char === ch))
  if (!list.length && !unsaved.length) return null
  const flip = (e: Encargo) => {
    const take = turn()
    return api.lettering.markEncargo(id, e.char, e.status === 'pedido' ? 'descartado' : 'pedido').then((next) => {
      // a newer list is in, and may have been read before this was done
      if (here.current) take() ? setGot({ id, list: next }) : reread()
      useStore.getState().settle(`order:${id}/${e.char}`)
    })
      .catch((x) => useStore.getState().toast({ about: `order:${id}/${e.char}`, text: x instanceof Error ? x.message : String(x), tone: 'error' }))
  }
  return (
    <section aria-label="Encargos">
      <div className="cov"><span>Encargos: letras por dibujar</span></div>
      <div className="encargos">
        {list.map((e) => (
          <button key={e.char} className="btn sm" data-status={e.status} disabled={readOnly} onClick={() => void flip(e)} title={`Lo piden: ${e.pieces.join(', ')}. ${e.status === 'pedido' ? 'Clic: descartar' : 'Descartado. Clic: volver a pedir'}`}>{e.char}</button>
        ))}
        {unsaved.map((ch) => <span key={ch} className="btn sm ghost" title="Se encarga al guardar la pieza">{ch}</span>)}
      </div>
    </section>
  )
}
