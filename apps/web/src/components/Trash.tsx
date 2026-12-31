import { dropReferences } from '../lib/copies'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { create } from 'zustand'
import { api, ApiError, type TrashEntry, type Use } from '../lib/api'
import { leavePiece, switchProject } from '../lib/lettering'
import { delist, enlist, forget, isGone, keep, openAnother, settle, syncProjects } from '../lib/persistence'
import { mateOf, titleOf } from '../lib/pair'
import { useStore } from '../lib/store'
import { inOrder } from '../lib/turns'
import { aboutOf, askAgain, askRepair, brokenType, foreign, isBroken, known, loadBroken, SHUT, useBroken, wayOf } from '../lib/damaged'
import { BrokenList } from './Broken'

/** `both`: asked from the line of a family with its two halves. */
type Family = { id: string; family: string; both?: boolean }
export const useTrash = create<{ entries: TrashEntry[]; asking: Family | null; open: boolean }>()(() => ({ entries: [], asking: null, open: false }))
export const askDelete = (asking: Family) => useTrash.setState({ asking })
export const openTrash = () => (useTrash.setState({ open: true }), void loadTrash())
const order = inOrder<TrashEntry[]>()
let listed: TrashEntry[]
const but = (all: TrashEntry[], these: TrashEntry[]) => all.filter((e) => !these.some((t) => t.entry === e.entry))
const show = (entries: TrashEntry[]) => useTrash.setState({ entries: (listed = entries) })
/** Put in the trash or taken out of it from here, once the lab has done it. */
export const inTrash = (change: (all: TrashEntry[]) => TrashEntry[]) => show(order.did(change)(useTrash.getState().entries))
// what is erased leaves the store by hand
useTrash.subscribe(({ entries }, { entries: were }) => {
  if (entries === were || entries === listed) return
  const went = but(were, entries)
  order.did((all) => but(all, went))
})
/** False when the list could not be read: it stays as it was. */
export const loadTrash = () => {
  const { take } = order.ask()
  return api.trash().then((answer) => {
    const entries = take(answer)
    if (entries) show(entries)
    return true
  }, () => false)
}

const { toast } = useStore.getState(), why = (e: unknown) => (e instanceof Error ? e.message : String(e))
/** A 409 already says in plain Spanish what is in the way. */
const failure = (what: string, e: unknown) => (e instanceof ApiError && e.status === 409 ? e.message : `${what}: ${why(e)}`)

export const restore = async (gone: TrashEntry, reopen: boolean) => {
  const { entry } = gone, family = titleOf(gone)
  try {
    const { id, trouble } = await api.untrash(entry)
    keep(id)
    inTrash((all) => but(all, [gone]))
    if (trouble) {
      known(id, { ...gone, id, trouble })
      await Promise.all([loadBroken(), loadTrash()])
      useStore.getState().settle(`trash:${entry}`)
      return toast({ about: aboutOf({ project: id }), text: `«${family}» salió de la papelera, pero no se puede abrir.`, tone: 'error', action: askAgain({ ...gone, id, trouble }) })
    }
    enlist({ ...gone, id })
    await Promise.all([syncProjects(), loadTrash()])
    if (reopen) await switchProject(id)
    const here = useStore.getState().project.id === id
    if (here) useTrash.setState({ open: false })
    toast({ about: `trash:${entry}`, text: id === gone.id ? `«${family}» está de vuelta.` : `«${family}» está de vuelta como ${id}, porque otra tipografía usa ${gone.id}.`, ...(!here && { action: { label: 'Abrir', can: () => useStore.getState().project.id !== id && !isGone(id) && !isBroken({ project: id }), run: () => void switchProject(id) } }) })
  } catch (e) {
    void loadTrash()
    if (e instanceof ApiError && e.status === 404) return toast({ about: `trash:${entry}`, text: `«${family}» ya no está en la papelera.` })
    // one this lab does not understand stays there, and its reason is known already
    toast({ about: `trash:${entry}`, text: gone.trouble && foreign(gone.trouble) && e instanceof ApiError ? `«${family}» sigue en la papelera. ${gone.trouble.why}` : failure(`No se pudo recuperar «${family}»`, e), tone: 'error' })
  }
}

/** To the trash, with what was not saved yet. False when an unsaved piece asks to stay. */
const remove = async ({ id, family }: Family) => {
  const here = useStore.getState().project.id === id
  if (here && !(await leavePiece())) return false
  if (here && (await settle()) === 'lost') return false
  forget(id)
  try {
    const gone = await api.deleteProject(id)
    dropReferences(id)
    inTrash((all) => [gone, ...but(all, [gone])])
    known(id)
    await (here ? openAnother(id) : delist(id))
    await Promise.all([syncProjects(), loadBroken(), loadTrash()])
    toast({ about: `trash:${gone.entry}`, text: `«${family}» está en la papelera.`, ...(!foreign(gone.trouble) && { action: { label: 'Deshacer', can: () => useTrash.getState().entries.some((e) => e.entry === gone.entry), run: () => void restore(gone, here) } }) })
  } catch (e) {
    keep(id)
    // someone else deleted it first
    if (!(e instanceof ApiError && e.status === 404)) throw e
    await syncProjects()
  }
  return true
}

export const Sheet = ({ title, wide, onClose, children }: { title: string; wide?: boolean; onClose: () => void; children: (close: () => void) => ReactNode }) => {
  const ref = useRef<HTMLDialogElement>(null), close = () => ref.current?.close()
  useEffect(() => ref.current?.showModal(), [])
  return (
    <dialog ref={ref} className={`fitness trash ${wide ? 'wide' : ''}`} aria-label={title} onClose={onClose} onKeyDown={(e) => e.stopPropagation()} onClick={(e) => e.target === ref.current && close()}>
      <div className="panel-h"><span className="grow">{title}</span><button type="button" className="btn sm ghost" onClick={close}>Cerrar</button></div>
      {children(close)}
    </dialog>
  )
}

const SHOWN = 5
const Uses = ({ uses, forGood }: { uses: Use[]; forGood?: boolean }) => (
  <div className="uses" role="alert">
    <p>{uses.length === 1 ? 'Una pieza de otro proyecto usa sus letras y se quedará sin ellas' : `${uses.length} piezas de otros proyectos usan sus letras y se quedarán sin ellas`}{forGood ? ' para siempre' : ' mientras esté en la papelera'}:</p>
    <ul>{uses.slice(0, SHOWN).map((u) => <li key={`${u.project}/${u.name}`}>«{u.name}» <span className="muted">en {u.family}</span></li>)}{uses.length > SHOWN && <li className="muted">y {uses.length - SHOWN} más</li>}</ul>
  </div>
)

/** Not a project id: those start with a letter or a digit. */
const BOTH = '*'

const Ask = ({ family }: { family: Family }) => {
  const [uses, setUses] = useState<Use[] | 'unknown' | null>(null), [busy, setBusy] = useState(false), [error, setError] = useState('')
  const projects = useStore((s) => s.projects), [picked, setPicked] = useState(family.both ? BOTH : family.id), [done, setDone] = useState<string[]>([])
  // as it was when asked: with one half gone the question is still about the same family
  const [halves] = useState(() => { const mate = mateOf(projects, family.id), own = projects.find((p) => p.id === family.id); return mate && own ? (own.pair!.half === 'italic' ? [mate, own] : [own, mate]) : null })
  // the open one goes last: what opens in its place is never the half that goes next
  const here = useStore((s) => s.project.id), going: Family[] = halves ? halves.filter((h) => !done.includes(h.id) && (picked === BOTH || h.id === picked)).map((h) => ({ id: h.id, family: titleOf(h) })).sort((a, b) => +(a.id === here) - +(b.id === here)) : [family]
  const stays = useBroken((s) => foreign(s.types.find((t) => t.id === family.id)?.trouble)), ids = going.map((g) => g.id).join(' '), last = useBroken((s) => !s.types.some((t) => t.id !== family.id)) && projects.every((p) => going.some((g) => g.id === p.id)), named = going.length > 1 ? `${halves![0].family}, redonda y cursiva` : going[0]?.family ?? family.family
  useEffect(() => {
    let on = true
    const all = ids.split(' ')
    setUses(null)
    void Promise.all(all.map(api.projectUses)).then((found) => on && setUses(found.flat().filter((u) => !all.includes(u.project))), () => on && setUses('unknown'))
    return () => { on = false }
  }, [ids])
  const run = async (close: () => void) => {
    setBusy(true)
    setError('')
    try {
      for (const g of going) {
        if (!(await remove(g))) break
        setDone((ids) => [...ids, g.id])
      }
      close()
    } catch (e) {
      setError(failure('No se pudo eliminar', e))
      setBusy(false)
    }
  }
  return (
    <Sheet title="Eliminar tipografía" onClose={() => useTrash.setState({ asking: null })}>
      {(close) => <>
        <div className="trash-body">
          {halves && (
            <div className="seg" role="group" aria-label="Qué eliminar">
              {[{ id: BOTH, label: 'Las dos' }, { id: halves[0].id, label: 'Solo la redonda' }, { id: halves[1].id, label: 'Solo la cursiva' }].map((o) => <button key={o.id} type="button" aria-pressed={picked === o.id} disabled={busy || done.length > 0} onClick={() => setPicked(o.id)}>{o.label}</button>)}
            </div>
          )}
          <p><b>«{named}»</b> {going.length > 1 ? 'pasan a la papelera con su historial, sus propuestas y sus piezas. Puedes recuperarlas cuando quieras.' : stays ? 'pasa a la papelera con su historial, sus propuestas y sus piezas. No podrás recuperarla hasta que el laboratorio pueda abrirla.' : 'pasa a la papelera con su historial, sus propuestas y sus piezas. Puedes recuperarla cuando quieras.'}</p>
          {uses === null ? <span className="skel" style={{ width: 260, height: 10 }} /> : uses === 'unknown' ? <p className="muted">No se pudo comprobar si otras piezas usan sus letras.</p> : uses.length > 0 && <Uses uses={uses} />}
          {halves && going.length === 1 && <p className="muted">Su {going[0].id === halves[0].id ? 'cursiva' : 'redonda'} se queda, y saldrá sola en el release hasta que recuperes esta.</p>}
          {last && <p className="muted">Es la única que tienes: después podrás empezar otra.</p>}
          {error && <p role="alert" className="fit-error">{error}</p>}
        </div>
        <div className="starts-foot">
          <span className="grow" />
          <button type="button" className="btn" autoFocus onClick={close}>Cancelar</button>
          <button type="button" className="btn danger" disabled={busy || uses === null} onClick={() => void run(close)}>Eliminar «{named}»</button>
        </div>
      </>}
    </Sheet>
  )
}

export const day = (at: string) => new Date(at).toLocaleString('es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

/** The last question before a typeface is gone: which ones, and what goes with them. */
const Erase = ({ gone, onDone }: { gone: TrashEntry[]; onDone: () => void }) => {
  const one = gone.length === 1 ? gone[0] : null, [uses, setUses] = useState<Use[] | 'unknown' | null>(null), [busy, setBusy] = useState(false), [error, setError] = useState(''), open = useRef(true)
  useEffect(() => { open.current = true; return () => { open.current = false } }, [])
  // one id may have been deleted twice: its pieces are told once
  useEffect(() => {
    let on = true
    void Promise.all([...new Map(gone.map((e) => [e.id, e.entry])).values()].map(api.trashUses)).then((all) => on && setUses(all.flat()), () => on && setUses('unknown'))
    return () => { on = false }
  }, [gone])
  const run = async () => {
    setBusy(true)
    setError('')
    const failed: string[] = []
    for (const e of gone) {
      try {
        await api.erase(e.entry).catch((x) => { if (!(x instanceof ApiError && x.status === 404)) throw x })
        useTrash.setState((s) => ({ entries: s.entries.filter((x) => x.entry !== e.entry) }))
        useStore.getState().settle(`trash:${e.entry}`)
      } catch (x) {
        failed.push(failure(`No se pudo eliminar «${titleOf(e)}»`, x))
      }
    }
    await loadTrash()
    if (!open.current) return void (failed.length && toast({ text: failed.join(' '), tone: 'error' }))
    if (!failed.length) return onDone()
    setError(failed.join(' '))
    setBusy(false)
  }
  return (
    <>
      <div className="trash-body">
        {one ? <p><b>«{titleOf(one)}»</b> se borra del disco con su historial, sus propuestas y sus piezas. No se puede deshacer.</p> : <>
          <p>Estas {gone.length} tipografías se borran del disco con su historial, sus propuestas y sus piezas. No se puede deshacer.</p>
          <ul className="trash-list">{gone.map((e) => <li key={e.entry}><b className="grow">{titleOf(e)}</b><span className="muted">{day(e.deletedAt)}</span></li>)}</ul>
        </>}
        {uses === null ? <span className="skel" style={{ width: 260, height: 10 }} /> : uses === 'unknown' ? <p className="muted">No se pudo comprobar si otras piezas usan sus letras.</p> : uses.length > 0 && <Uses uses={uses} forGood />}
        {error && <p role="alert" className="fit-error">{error}</p>}
      </div>
      <div className="starts-foot">
        <span className="grow" />
        <button type="button" className="btn" autoFocus disabled={busy} onClick={onDone}>Cancelar</button>
        <button type="button" className="btn danger" disabled={busy || uses === null} onClick={() => void run()}>{one ? `Eliminar «${titleOf(one)}» para siempre` : `Eliminar las ${gone.length} para siempre`}</button>
      </div>
    </>
  )
}

const Bin = () => {
  const entries = useTrash((s) => s.entries), [busy, setBusy] = useState<string | null>(null), [gone, setGone] = useState<TrashEntry[] | null>(null)
  const title = !gone ? 'Papelera' : gone.length === 1 ? 'Eliminar para siempre' : 'Vaciar papelera'
  return (
    <Sheet title={title} wide={!gone} onClose={() => useTrash.setState({ open: false })}>
      {() => gone ? <Erase gone={gone} onDone={() => setGone(null)} /> : (
        <>
          <div className="trash-body">
            {entries.length ? <ul className="trash-list">{entries.map((e) => (
              <li key={e.entry}>
                <span className="grow" title={titleOf(e)}>{titleOf(e)} {e.trouble && <span className="shut">{SHUT} </span>}<span className="muted code">{e.id}</span></span>
                <span className="muted">{day(e.deletedAt)}</span>
                {e.trouble && foreign(e.trouble) ? <button type="button" className="btn sm" aria-label={`${wayOf(e.trouble)} «${titleOf(e)}»`} onClick={() => askRepair({ project: e.id, label: titleOf(e), trouble: e.trouble!, trashed: true })}>{wayOf(e.trouble)}</button>
                  : <button type="button" className="btn sm" disabled={busy !== null} aria-label={`Recuperar «${titleOf(e)}»`} onClick={() => (setBusy(e.entry), void restore(e, false).finally(() => setBusy(null)))}>Recuperar</button>}
                <button type="button" className="btn sm ghost" disabled={busy !== null} aria-label={`Eliminar «${titleOf(e)}» para siempre…`} onClick={() => setGone([e])}>Eliminar para siempre…</button>
                {e.trouble && <p className="muted">{e.trouble.why}</p>}
              </li>
            ))}</ul> : <p className="muted">No hay nada en la papelera.</p>}
          </div>
          {entries.length > 1 && <div className="starts-foot"><span className="grow" /><button type="button" className="btn" disabled={busy !== null} onClick={() => setGone(entries)}>Vaciar papelera…</button></div>}
        </>
      )}
    </Sheet>
  )
}

/** No typeface that opens: recover one, begin one, or bring one back. */
export const EmptyLab = () => {
  const trashed = useTrash((s) => s.entries.length), broken = useBroken((s) => s.types), projects = useStore((s) => s.projects), [known, setKnown] = useState<boolean | null>(null), asked = useRef(0)
  // the last question wins, and none once this is gone
  const ask = () => { const mine = ++asked.current; setKnown((k) => k || null); void loadTrash(); void loadBroken().then((all) => mine === asked.current && setKnown(!!all)) }
  useEffect(() => { ask(); return () => { asked.current++ } }, [projects])
  return (
    <main className="empty-lab">
      <h1>{broken.length ? 'Ninguna tipografía se puede abrir' : known ? 'No hay ninguna tipografía' : known === false ? 'No se pudo comprobar qué tipografías hay' : <span className="skel" style={{ width: 180, height: 14, display: 'inline-block' }} />}</h1>
      <BrokenList all={broken.map(brokenType)} />
      <div>
        {known === false && <button type="button" className="btn" onClick={ask}>Reintentar</button>}
        <button type="button" className="btn primary" onClick={() => useStore.setState({ startsOpen: true })}>Nueva tipografía…</button>
        {trashed > 0 && <button type="button" className="btn" onClick={openTrash}>Papelera ({trashed})</button>}
      </div>
    </main>
  )
}

export const Trash = () => {
  const { asking, open } = useTrash()
  return asking ? <Ask key={asking.id} family={asking} /> : open ? <Bin /> : null
}
