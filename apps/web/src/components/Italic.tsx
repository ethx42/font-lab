import { useDeferredValue, useEffect, useMemo, useState } from 'react'
import { italicOf, italicPlan } from '@lab/engine'
import { create } from 'zustand'
import { api } from '../lib/api'
import { useFontAt } from '../lib/hooks'
import { openType, useTypes } from '../lib/damaged'
import { switchProject } from '../lib/lettering'
import { pairState, titleOf, type PairState } from '../lib/pair'
import { skinLabel } from '../lib/skin'
import { settle, syncProjects } from '../lib/persistence'
import { useStore } from '../lib/store'
import { FontDefs, TextLine } from './EngineText'
import { loadTrash, restore, Sheet, useTrash } from './Trash'

const useItalic = create<{ open: boolean }>()(() => ({ open: false }))
export const usePair = () => {
  const project = useStore((s) => s.project), projects = useTypes(), trash = useTrash((s) => s.entries)
  return useMemo(() => pairState(project, projects, trash), [project, projects, trash])
}
/** Opens the other half, or the sheet where it is created, tied or brought back. */
export const goToPair = (pair: PairState) => {
  if (pair.kind === 'mate') return void openType(pair.mate)
  useItalic.setState({ open: true })
  void loadTrash()
}

const Preview = () => {
  const project = useDeferredValue(useStore((s) => s.project))
  const [italic, at] = useMemo(() => [italicOf(project), Object.fromEntries(project.axes.map((a) => [a.tag, a.default]))], [project]), fonts = [useFontAt('it-0', project, at), useFontAt('it-1', italic, at)]
  return <div className="italic-look">{fonts.map((f) => <div key={f.id}><FontDefs font={f} text="Hamburgo fina y clave" offThread /><TextLine font={f} text="Hamburgo fina y clave" size={46} missing="hide" offThread /></div>)}</div>
}

const letters = (names: string[]) => names.slice(0, 24).map((n) => n.replace(/^uni([0-9A-F]{4})$/, (_, h: string) => String.fromCodePoint(parseInt(h, 16)))).join(', ') + (names.length > 24 ? ` y ${names.length - 24} más` : '')
/** What becomes of the designer's own letters, said before anything is created. */
const Carried = () => {
  const project = useDeferredValue(useStore((s) => s.project)), plan = useMemo(() => italicPlan(project), [project])
  const rows = ([
    ['Tus dibujos van inclinados', plan.drawn],
    ['Toman la forma cursiva; tus ajustes se quedan en la redonda', plan.recast],
    ['Conservan tu retoque', plan.retouched],
    ['Tu retoque queda en pausa, porque el contorno cambia', plan.asleep],
  ] as const).filter(([, names]) => names.length)
  if (!rows.length && !plan.pairs.length) return null
  return (
    <dl className="carried" aria-label="Qué pasa con tus letras">
      {rows.map(([what, names]) => <div key={what}><dt>{what}</dt><dd>{letters([...names])}</dd></div>)}
      {!!plan.pairs.length && <div><dt>Kerning a mano que no pasa, porque sus letras cambian</dt><dd>{letters(plan.pairs)}</dd></div>}
    </dl>
  )
}

const Dialog = ({ pair }: { pair: Exclude<PairState, { kind: 'mate' }> }) => {
  const id = useStore((s) => s.project.id), family = useStore((s) => s.project.meta.family), skin = useStore((s) => s.project.skin)
  const online = useStore((s) => s.server === 'online' && !s.readOnly)
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [other, setOther] = useState('')
  const half = pair.kind === 'create' ? 'cursiva' : 'redonda'
  const run = async (close: () => void, fn: () => Promise<unknown>) => {
    setBusy(true)
    setError('')
    try {
      // the server works from what it has saved
      await settle()
      if (useStore.getState().dirty) throw new Error('Hay cambios sin guardar en esta tipografía. Resuélvelos y vuelve a intentarlo.')
      await fn()
      close()
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      setBusy(false)
    }
  }
  const make = async () => {
    const italic = await api.createItalic(id)
    await syncProjects()
    await switchProject(italic.id)
  }
  const join = async () => (await api.pair(id, other), await syncProjects())
  return (
    <Sheet title={pair.kind === 'create' ? 'Crear cursiva' : 'Unir con su redonda'} wide={pair.kind === 'create'} onClose={() => useItalic.setState({ open: false })}>
      {(close) => <>
        <div className="trash-body">
          {pair.kind === 'create' ? <>
            <Preview />
            <Carried />
            <p>Nace como otra tipografía, unida a «{family}»: podrás retocarla por su cuenta y las dos saldrán juntas en el release. {skin && `Lleva la misma piel, ${skinLabel(skin.id)}, y podrás cambiársela. `}La redonda no cambia.</p>
          </> : <p>Una cursiva se publica junto a su redonda, con el mismo nombre de familia. Unirlas no cambia el dibujo de ninguna.</p>}
          {pair.trashed && <div className="uses"><p>Su {half} está en la papelera. {pair.kind === 'create' && 'Si creas otra, la de la papelera quedará suelta.'}</p><button type="button" className="btn sm" disabled={!online || busy} onClick={() => void run(close, () => restore(pair.trashed!, false))}>Recuperarla</button></div>}
          {pair.options.length > 0 ? (
            <label className="join">{pair.kind === 'create' ? '¿Ya tienes su cursiva? Únelas' : 'Su redonda es'}
              <select className="field" value={other} disabled={busy} onChange={(e) => setOther(e.target.value)}>
                <option value="">Elige una tipografía</option>
                {pair.options.map((p) => <option key={p.id} value={p.id}>{titleOf(p)} ({p.id})</option>)}
              </select>
              <button type="button" className="btn" disabled={!online || busy || !other} onClick={() => void run(close, join)}>Unir</button>
            </label>
          ) : pair.kind === 'join' && !pair.trashed && <p className="muted">No hay ninguna redonda sin pareja en el laboratorio.</p>}
          {error && <p role="alert" className="fit-error">{error}</p>}
        </div>
        <div className="starts-foot">
          <span className="grow" />
          <button type="button" className="btn" onClick={close}>Cancelar</button>
          {pair.kind === 'create' && <button type="button" className="btn primary" autoFocus disabled={!online || busy} onClick={() => void run(close, make)}>{busy ? <span className="skel" style={{ width: 90, height: 10, display: 'inline-block' }} /> : 'Crear cursiva'}</button>}
        </div>
      </>}
    </Sheet>
  )
}

export const Italic = () => {
  const { open } = useItalic(), pair = usePair(), shown = open && pair && pair.kind !== 'mate' ? pair : null
  // tied or gone meanwhile: nothing left to ask
  useEffect(() => { if (open && !shown) useItalic.setState({ open: false }) }, [open, shown])
  return shown ? <Dialog pair={shown} /> : null
}
