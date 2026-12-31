import { useEffect, useRef, useState } from 'react'
import type { Recover, Trouble } from '../lib/api'
import { useBroken, type Broken } from '../lib/damaged'
import { useLettering } from '../lib/lettering'
import { lookAgain, repair, shown, since, type Next } from '../lib/repair'
import { useStore } from '../lib/store'
import { day, Sheet } from './Trash'

const when = (at: string) => (at ? `, del ${day(at)}` : '')
const list = new Intl.ListFormat('es')

/** Where it goes back to. When its files do not tell, nothing is chosen beforehand. */
export const Ways = ({ recover: { rev, at, choices, passed }, picked, pick }: { recover: Recover; picked?: number; pick: (rev: number) => void }) => <>
  {passed && <p>{passed.length === 1 ? `La revisión ${passed[0]} es más nueva, pero está dañada.` : `Las revisiones ${list.format(passed.map(String))} son más nuevas, pero están dañadas.`}</p>}
  {!choices ? <p>Vuelve a la revisión {rev}{when(at)}. Si guardaste algo después, no estará en la recuperada.</p> : <>
    <p id="ways">Elige la revisión a la que vuelve. Las demás no se borran.</p>
    <div role="radiogroup" aria-labelledby="ways" className="ways">{choices.map((c) => (
      <label key={c.rev}>
        <input type="radio" name="way" checked={picked === c.rev} onChange={() => pick(c.rev)} />
        <span>Revisión {c.rev}{when(c.at)}{c.message && `: «${c.message}»`}<br /><span className="muted">{c.sure ? 'Seguro que se guardó.' : 'Puede que no llegara a guardarse.'}</span></span>
      </label>
    ))}</div>
  </>}
</>

const first = ({ recover }: Trouble) => (recover?.choices ? undefined : recover?.rev)

const Ask = ({ broken }: { broken: Broken }) => {
  const { piece, project } = broken, readOnly = useStore((s) => s.readOnly)
  const [trouble, setTrouble] = useState(broken.trouble), [picked, pick] = useState(first(trouble)), [busy, setBusy] = useState(false), [error, setError] = useState(''), [was] = useState(() => shown(broken))
  const later = (s: { dirty: boolean; serverRev: number }) => s.dirty || s.serverRev > (picked ?? Infinity), onType = useStore((s) => s.project.id === project && later(s)), onPiece = useLettering((s) => s.projectId === project && s.comp?.name === piece && later(s))
  const { recover, why, kind } = trouble, open = useRef(true)
  useEffect(() => { open.current = true; return () => { open.current = false } }, [])
  const run = async (close: () => void, act: () => Promise<Next>) => {
    setBusy(true)
    setError('')
    const next = await act()
    if (!next) return close()
    // closed meanwhile: nobody would read it there
    if (!open.current) return useStore.getState().toast({ text: next.error, tone: 'error' })
    setBusy(false)
    if (next.trouble.digest !== trouble.digest || !next.trouble.recover) pick(first(next.trouble))
    setTrouble(next.trouble)
    // the reason is in view already
    if (next.error !== next.trouble.why) setError(next.error)
  }
  return (
    <Sheet title={recover ? (piece ? 'Recuperar pieza' : 'Recuperar tipografía') : piece ? 'No se puede abrir la pieza' : 'No se puede abrir la tipografía'} onClose={() => useBroken.setState({ asking: null })}>
      {(close) => <>
        <div className="trash-body">
          <p>{why}</p>
          {recover && <Ways recover={recover} picked={picked} pick={pick} />}
          {recover && kind === 'damaged' && <p className="muted">El archivo dañado no se borra: queda en su carpeta, con otro nombre.</p>}
          {recover && (piece ? onPiece : onType) && <p>Lo que tienes en pantalla no se pierde: si no es lo mismo que lo recuperado, eliges con cuál te quedas.</p>}
          {error && <p role="alert" className="fit-error">{error}</p>}
        </div>
        <div className="starts-foot">
          <span className="grow" />
          <button type="button" className="btn" autoFocus disabled={busy} onClick={close}>{recover ? 'Ahora no' : 'Entendido'}</button>
          {recover
            ? <button type="button" className="btn primary" disabled={busy || readOnly || picked === undefined} title={readOnly ? 'Solo lectura — demo pública' : undefined} onClick={() => void run(close, () => repair({ ...broken, trouble }, picked!, () => open.current, since(broken, was)))}>{picked === undefined ? 'Recuperar' : `Recuperar la revisión ${picked}`}</button>
            // only a newer lab opens that one, and what is in the trash is looked at there
            : kind !== 'newer' && !broken.trashed && <button type="button" className="btn primary" disabled={busy} onClick={() => void run(close, () => lookAgain({ ...broken, trouble }, () => open.current, { had: since(broken, was) }))}>Comprobar otra vez</button>}
        </div>
      </>}
    </Sheet>
  )
}

export const Repair = () => {
  const asking = useBroken((s) => s.asking)
  return asking && <Ask key={`${asking.project}/${asking.piece ?? ''}`} broken={asking} />
}
