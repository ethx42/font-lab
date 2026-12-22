import { memo, useDeferredValue, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { STARTS, type Start } from '@lab/lettering'
import { api } from '../lib/api'
import { fontAt } from '../lib/engine'
import { switchProject } from '../lib/lettering'
import { useStore } from '../lib/store'
import { FontDefs, TextLine } from './EngineText'

const USES: { id: Start['use']; label: string }[] = [
  { id: 'texto', label: 'Para leer' },
  { id: 'titular', label: 'Para titulares' },
  { id: 'experimental', label: 'Experimentales' },
]
const SAMPLE = 'Hamburgo'

const Card = memo(function Card({ start, text, chosen, onPick }: { start: Start; text: string; chosen: boolean; onPick: (s: Start) => void }) {
  const font = useMemo(() => { const p = start.make(`start-${start.id}`, start.label); return fontAt(`st-${start.id}`, p, Object.fromEntries(p.axes.map((a) => [a.tag, a.default]))) }, [start])
  return (
    <button type="button" className="vcell start" aria-pressed={chosen} onClick={() => onPick(start)}>
      <FontDefs font={font} text={text} offThread />
      <span className="start-word"><TextLine font={font} text={text} size={44} missing="hide" offThread /></span>
      <span><b>{start.label}</b><small>{start.note}</small></span>
    </button>
  )
})

/** Where a typeface begins: every starting point set in the designer's own word. Nothing exists until one is created. */
const Gallery = () => {
  const ref = useRef<HTMLDialogElement>(null)
  const online = useStore((s) => s.server === 'online' && !s.readOnly)
  const [sample, setSample] = useState(''), text = useDeferredValue(sample.trim() || SAMPLE)
  const [start, setStart] = useState(STARTS[0]), [family, setFamily] = useState(''), [purpose, setPurpose] = useState('')
  const [state, setState] = useState<{ busy?: boolean; error?: string }>({})
  useEffect(() => ref.current?.showModal(), [])
  const name = family.trim() || start.label
  const create = async (e: FormEvent) => {
    e.preventDefault()
    setState({ busy: true })
    try {
      const { id } = await api.createProject(name, start.id, purpose.trim() ? { purpose: purpose.trim() } : undefined)
      useStore.setState((s) => ({ projects: [...s.projects.filter((p) => p.id !== id), { id, family: name }] }))
      await switchProject(id)
      if (useStore.getState().project.id === id) useStore.getState().setMode('tester')
      ref.current?.close()
    } catch (x) {
      setState({ error: x instanceof Error ? x.message : String(x) })
    }
  }
  return (
    <dialog ref={ref} className="fitness starts" aria-label="Nueva tipografía" onClose={() => useStore.setState({ startsOpen: false })} onKeyDown={(e) => e.stopPropagation()} onClick={(e) => e.target === ref.current && ref.current.close()}>
      <form onSubmit={(e) => void create(e)}>
        <div className="panel-h">
          <span className="grow">¿De qué parte tu tipografía?</span>
          <input className="field" autoFocus value={sample} onChange={(e) => setSample(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()} maxLength={16} placeholder="Escribe tu palabra" aria-label="Palabra de muestra" />
          <button type="button" className="btn sm ghost" onClick={() => ref.current?.close()}>Cerrar</button>
        </div>
        <div className="starts-body">
          {USES.map((u) => (
            <section key={u.id} aria-label={u.label}>
              <h3>{u.label}</h3>
              <div className="vgrid">{STARTS.filter((s) => s.use === u.id).map((s) => <Card key={s.id} start={s} text={text} chosen={s === start} onPick={setStart} />)}</div>
            </section>
          ))}
          <p className="muted">Todo se puede cambiar después. Para partir de unas letras tuyas, abre la pieza en Composición y usa «Convertir en tipografía…».</p>
        </div>
        <div className="starts-foot">
          <input className="field" value={family} onChange={(e) => setFamily(e.target.value)} placeholder={start.label} aria-label="Nombre de la familia" maxLength={64} disabled={state.busy} />
          <input className="field grow" value={purpose} onChange={(e) => setPurpose(e.target.value)} placeholder="¿Para qué es? (opcional; guía a los agentes)" aria-label="Para qué es" maxLength={300} disabled={state.busy} />
          <button className="btn primary" disabled={!online || state.busy}>{state.busy ? <span className="skel" style={{ width: 90, height: 10, display: 'inline-block' }} /> : `Crear «${name}»`}</button>
          {state.error && <p role="alert" className="fit-error">{state.error}</p>}
        </div>
      </form>
    </dialog>
  )
}

export const Starts = () => (useStore((s) => s.startsOpen) ? <Gallery /> : null)
