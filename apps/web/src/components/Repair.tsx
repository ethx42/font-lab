import { useState } from 'react'
import { api, type LetteringSummary, type Recover } from '../lib/api'
import { askRepair, brokenPiece, brokenType, useRepair, wordsOf, type Broken } from '../lib/damaged'
import { loadLettering, openComposition, switchProject, useLettering } from '../lib/lettering'
import { expect, resume, syncProjects } from '../lib/persistence'
import { useStore } from '../lib/store'
import { Sheet } from './Trash'

const day = (at: string) => new Date(at).toLocaleString('es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

/** The open one keeps what is on screen: when it is not what came back, the two are compared. */
const repair = async ({ project, piece, label }: Broken, rev: number) => {
  const { toast } = useStore.getState()
  if (piece) {
    const { from } = await api.lettering.repair(project, piece, rev)
    if (useLettering.getState().projectId === project) {
      await loadLettering(project)
      if (!useLettering.getState().dirty && useLettering.getState().comp?.name !== piece) await openComposition(piece)
    }
    return toast({ text: `«${label}» está de vuelta, como en su revisión ${from}.` })
  }
  const open = useStore.getState().project.id === project
  expect.accepting = open
  try {
    const { from } = await api.repair(project, rev)
    if (open) await resume(project)
    else await syncProjects(), await switchProject(project)
    toast({ text: `«${label}» está de vuelta, como en su revisión ${from}.` })
  } finally {
    expect.accepting = false
  }
}

/** Whether it can be read by now; then it opens. */
const lookAgain = async ({ project, piece }: Broken) => {
  if (piece) {
    await loadLettering(project)
    return !useLettering.getState().list.find((x) => x.name === piece)?.damaged && openComposition(piece)
  }
  await syncProjects()
  if (useStore.getState().projects.find((p) => p.id === project)?.damaged) return false
  if (useStore.getState().project.id === project) await resume(project)
  else await switchProject(project)
  return true
}

/** What the designer reads before deciding. In doubt nothing is chosen beforehand. */
export const Ways = ({ recover, rev, pick }: { recover: Recover; rev?: number; pick: (rev: number) => void }) => !recover.choices ? (
  <p>Puede volver a su revisión {recover.rev}{recover.at && `, del ${day(recover.at)}`}: la última que se puede leer. Si guardaste algo después, no estará.</p>
) : <>
  <p>No se sabe con seguridad cuál fue la última que se guardó. Elige a cuál vuelve; las demás siguen en su carpeta.</p>
  <div role="radiogroup" aria-label="Revisión a la que vuelve" className="ways">{recover.choices.map((c) => (
    <label key={c.rev}>
      <input type="radio" name="way" checked={rev === c.rev} onChange={() => pick(c.rev)} />
      <span>Revisión {c.rev}{c.at && `, del ${day(c.at)}`}{c.message && `: «${c.message}»`}<br /><span className="muted">{c.sure ? 'Es la última que seguro se guardó.' : 'Puede que no llegara a guardarse.'}</span></span>
    </label>
  ))}</div>
</>

const Ask = ({ broken }: { broken: Broken }) => {
  const { label, piece, recover, unreadable } = broken, readOnly = useStore((s) => s.readOnly), [busy, setBusy] = useState(false), [error, setError] = useState('')
  const [rev, pick] = useState(recover?.choices ? undefined : recover?.rev)
  const run = async (close: () => void) => {
    if (rev === undefined) return
    setBusy(true)
    setError('')
    try {
      await repair(broken, rev)
      close()
    } catch (e) {
      setError(`No se pudo recuperar: ${e instanceof Error ? e.message : String(e)}`)
      setBusy(false)
    }
  }
  const again = async (close: () => void) => {
    setBusy(true)
    setError('')
    if (await lookAgain(broken)) return close()
    setError('Sigue sin poderse leer.')
    setBusy(false)
  }
  if (unreadable) return (
    <Sheet title={piece ? 'No se puede leer la pieza' : 'No se puede leer la tipografía'} onClose={() => useRepair.setState({ asking: null })}>
      {(close) => <>
        <div className="trash-body">
          <p><b>«{label}»</b> está en el laboratorio, pero no se puede abrir.</p>
          <p>{unreadable}</p>
          {error && <p role="alert" className="fit-error">{error}</p>}
        </div>
        <div className="starts-foot">
          <span className="grow" />
          <button type="button" className="btn" autoFocus onClick={close}>Entendido</button>
          <button type="button" className="btn primary" disabled={busy} onClick={() => void again(close)}>Reintentar</button>
        </div>
      </>}
    </Sheet>
  )
  return (
    <Sheet title={piece ? 'Recuperar pieza' : 'Recuperar tipografía'} onClose={() => useRepair.setState({ asking: null })}>
      {(close) => <>
        <div className="trash-body">
          <p>El archivo de <b>«{label}»</b> está dañado y no se puede abrir.</p>
          {recover ? <>
            <Ways recover={recover} rev={rev} pick={pick} />
            <p className="muted">El archivo dañado no se borra: queda una copia en su carpeta.</p>
          </> : <p>Ninguna de sus revisiones se puede leer. No se ha borrado nada: su carpeta sigue en el disco. Si tienes una copia de seguridad, ponla en su lugar.</p>}
          {error && <p role="alert" className="fit-error">{error}</p>}
        </div>
        <div className="starts-foot">
          <span className="grow" />
          <button type="button" className="btn" autoFocus onClick={close}>{recover ? 'Ahora no' : 'Entendido'}</button>
          {recover && <button type="button" className="btn primary" disabled={busy || readOnly || rev === undefined} title={readOnly ? 'Solo lectura — demo pública' : rev === undefined ? 'Elige antes una revisión' : undefined} onClick={() => void run(close)}>Recuperar la revisión{rev !== undefined && ` ${rev}`}</button>}
        </div>
      </>}
    </Sheet>
  )
}

export const Repair = () => {
  const { asking } = useRepair()
  return asking && <Ask key={`${asking.project}/${asking.piece ?? ''}`} broken={asking} />
}

/** What cannot be opened, each with its way back. */
export const BrokenList = ({ all }: { all: Broken[] }) => all.length > 0 && (
  <ul className="trash-list" aria-label="Archivos que no se pueden abrir">{all.map((b) => (
    <li key={`${b.project}/${b.piece ?? ''}`}><span className="grow">«{b.label}» <span className="damaged">{wordsOf(b).tag}</span></span><button type="button" className="btn sm" aria-label={`${wordsOf(b).label}: «${b.label}»…`} onClick={() => askRepair(b)}>{wordsOf(b).label}…</button></li>
  ))}</ul>
)

/** The same beside the piece on the table. */
export const BrokenButtons = ({ project, list }: { project: string; list: LetteringSummary[] }) => list.filter((x) => x.damaged).map((x) => (
  <button key={x.name} type="button" className="btn" title={x.unreadable ?? 'Su archivo está dañado'} onClick={() => askRepair(brokenPiece(project, x))}>{wordsOf(x).label}: «{x.name}»…</button>
))
