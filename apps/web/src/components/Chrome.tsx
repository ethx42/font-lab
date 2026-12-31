import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { useStore, MODES, type Toast } from '../lib/store'
import { download } from '../lib/copies'
import { backToSaved, reconnect, resolveConflict, saveNow } from '../lib/persistence'
import { conflictText, diffProjects } from '../lib/proposals'
import { MOD } from '../lib/hooks'
import { passing } from '../lib/room'
import { arrange, offers, sameAs, SETTLES, shownFor, type Row } from '../lib/messages'
import * as Ic from './Icons'
import { useShallow } from 'zustand/react/shallow'
import { composeWithFont, saveByHand, unsent, useLettering } from '../lib/lettering'
import { useCriadero } from '../lib/criadero'
import { useJudge } from '../lib/judge'
import { askRepair, brokenType, useBroken, wayOf } from '../lib/damaged'
import { useTrash } from './Trash'

/** Said by the status bar, and by «Reintentar» when it cannot be pressed. */
const CONNECTING = { label: 'Conectando' }

export const Banner = () => {
  const server = useStore((s) => s.server)
  const booted = useStore((s) => s.booted)
  const conflict = useStore((s) => s.conflict)
  const project = useStore((s) => s.project)
  const unsaved = useStore((s) => s.unsaved)
  const serverRev = useStore((s) => s.serverRev)
  const broken = useBroken((s) => s.types.find((p) => p.id === project.id))
  // a lab that is asked again is still away until it answers: the warning does not blink at every try
  const gone = useRef(false)
  if (server !== 'connecting') gone.current = server === 'offline'
  if (conflict) {
    const n = diffProjects(project, conflict.remote).length
    return (
      <div className="banner conflict" role="alert">
        <span className="dot magenta" />
        <span className="grow">{conflictText(conflict, serverRev, n)}</span>
        <button className="btn" onClick={() => void resolveConflict('theirs')}>Usar la del servidor</button>
        <button className="btn primary" onClick={() => void resolveConflict('mine')}>Mantener la mía</button>
      </div>
    )
  }
  if (unsaved)
    return (
      <div className="banner refused" role="alert">
        <span className="dot" />
        <span className="grow">
          <b>{unsaved.gone ? 'Sin guardar.' : 'No se guarda.'}</b> {broken ? `${broken.trouble.why} Tus cambios siguen aquí.` : unsaved.why}{' '}
          {!unsaved.gone && (unsaved.kept ? 'Hay una copia en este navegador.' : 'Este navegador tampoco pudo guardar una copia.')}
        </span>
        {!unsaved.kept && <button className="btn" onClick={() => download(project)}>Descargar copia</button>}
        {!unsaved.gone && <button className="btn" onClick={() => void saveNow()}>Reintentar</button>}
        {broken && <button className="btn primary" onClick={() => askRepair(brokenType(broken))}>{wayOf(broken.trouble)}</button>}
        {!broken && !unsaved.gone && <button className="btn" title="Se puede deshacer" onClick={() => backToSaved()}>Volver a lo último guardado</button>}
        {!broken && !!unsaved.letters.length && <button className="btn primary" title="El resto de tus cambios se guarda" onClick={() => backToSaved(unsaved.letters)}>Deshacer solo {unsaved.letters.length === 1 ? `«${unsaved.letters[0]}»` : `esas ${unsaved.letters.length} letras`}</button>}
      </div>
    )
  if (booted && gone.current)
    return (
      <div className="banner offline" role="status">
        <span className="dot" />
        <span className="grow">
          Sin servidor en :4317. Trabajas con el motor local; los cambios se guardan en este navegador. Fuente real, QA, release y agentes necesitan el servidor (<span className="code">bun run dev</span>).
        </span>
        <button className="btn" disabled={server === 'connecting'} title={server === 'connecting' ? CONNECTING.label : undefined} onClick={() => void reconnect()}>Reintentar</button>
      </div>
    )
  return null
}

export const StatusBar = () => {
  const mode = useStore((s) => s.mode)
  const server = useStore((s) => s.server)
  const events = useStore((s) => s.events)
  const dirty = useStore((s) => s.dirty)
  const saving = useStore((s) => s.saving)
  const saveError = useStore((s) => s.saveError)
  const readOnly = useStore((s) => s.readOnly)
  const rev = useStore((s) => s.serverRev)
  const dragging = useStore((s) => !!s.gestureStart)
  const lt = useLettering(useShallow((s) => ({ dirty: unsent(s), saving: s.saving, error: s.error, rev: s.serverRev, uncopied: s.uncopied, copied: !!s.comp && s.copied === s.comp, name: s.comp?.name, preview: !!s.previewProposal })))
  const open = useCriadero((s) => s.open)
  const criadero = (open === 'lettering' && mode === 'lettering' && !lt.preview) || (open === 'fuente' && mode === 'variations')
  const hints: Record<string, string> = {
    tester: `1–7 modos · ${MOD}K comandos · / buscar glifo · Instantánea para comparar A/B`,
    glyphs: 'Clic selecciona · doble clic o ↵ abre en Glifo · [ ] anterior/siguiente',
    glyph: `V mover · P pluma · B trazo · doble clic en un punto: esquina o curva · ⇧ recto · ⌥ rompe el tirador · Espacio+arrastrar mueve el lienzo · ${MOD}0 encajar`,
    rhythm: 'Clic en márgenes o en el hueco entre pares · ←/→ ±1 · ⇧ ±10 · Tab siguiente objetivo · ⌥←/→ glifo',
    variations: 'Clic elige (hasta 2) · ↵ aplica · R nueva tirada · I interpola · B cruza · C Criadero',
    release: 'QA ejecuta OTS + Font Bakery en el servidor · Release genera TTF/WOFF2 y CSS',
    lettering: `Clic elige letra · arrastra mueve · R camada de variantes (con letra elegida: otra semilla) · ⇧R una semilla al azar · ←/→/↑/↓ ajustar (⇧ ×10) · [ ] letra · ⌫ restablecer · C Criadero · ${MOD}Z deshacer`,
    criadero: `Clic o 1–9 elige · ⇧ añade un segundo padre (cruce) · doble clic o ↵ nueva camada · R otra tirada · − / + variación · Espacio amplía junto a su padre · ⌫ o ${MOD}Z atrás · Esc salir`,
  }
  const lettering = mode === 'lettering' && !!lt.name
  const save =
    lettering ? (server !== 'online' ? (lt.copied ? 'Guardado en este navegador' : !lt.dirty ? `${lt.name} · rev ${lt.rev}` : lt.uncopied ? 'Sin servidor: no se guarda' : 'Cambios sin guardar') : readOnly ? (lt.dirty && lt.copied ? 'Solo lectura · cambios sólo en este navegador' : 'Solo lectura') : lt.error ? lt.error : lt.saving ? 'Guardando…' : lt.dirty ? 'Cambios sin guardar' : `${lt.name} · rev ${lt.rev}`)
    : server === 'offline' ? 'Guardado en este navegador'
    : readOnly ? (dirty ? 'Solo lectura · cambios sólo en este navegador' : `Solo lectura · rev ${rev}`)
    : saveError ? `Error al guardar: ${saveError}`
    : saving ? 'Guardando…'
    : dragging ? 'Editando…'
    : dirty ? 'Cambios sin guardar'
    : `Guardado · rev ${rev}`
  // What the app was given has the width that a message leaves, and is cut with «…»: why it was not saved, which a piece tells after a colon, or the name of the piece
  const why = lettering ? lt.error?.split(/: ([^]*)/)[1] : saveError, told = !!why && save.endsWith(why), given = told ? why : lettering && save.startsWith(`${lt.name} `) ? lt.name! : ''
  const at = told ? save.length - given.length : 0
  return (
    <div className="statusbar">
      <span className="grow">{hints[criadero ? 'criadero' : mode]}</span>
      <span className="save" title={given || undefined} style={{ color: saveError ? 'var(--red)' : undefined }}>{save.slice(0, at)}{given && <span className="given"><span>{given}</span></span>}{save.slice(at + given.length)}</span>
      {(lettering ? lt.dirty : dirty) && server === 'online' && !readOnly && !(lettering ? lt.saving : saving) && (
        <button className="btn sm ghost" onClick={() => void (lettering ? saveByHand() : saveNow())} title={`Guardar ahora (${MOD}S)`}>Guardar</button>
      )}
      <span title={events ? 'Recibiendo cambios en vivo (SSE)' : 'Sin canal de eventos'} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <span className={`dot ${server === 'online' ? (events ? 'cyan' : 'yellow') : server === 'offline' ? 'yellow' : 'dim'}`} />
        {server === 'online' ? (events ? 'En vivo' : 'Servidor') : server === 'offline' ? 'Local' : CONNECTING.label}
      </span>
    </div>
  )
}

/** What the `can` of an action may read: the typeface, the piece, the bin and the point of comparison. */
const onDocuments = (changed: () => void) => {
  const off = [useStore, useLettering, useTrash, useJudge, useBroken].map((s) => s.subscribe(changed))
  return () => off.forEach((end) => end())
}

/** Told when the page comes into sight or leaves it. */
const onSight = (changed: () => void) => {
  globalThis.document?.addEventListener?.('visibilitychange', changed)
  return () => globalThis.document?.removeEventListener?.('visibilitychange', changed)
}
const inSight = () => globalThis.document?.visibilityState !== 'hidden'

const Message = ({ t, inUse, takesFocus, errors }: { t: Toast; inUse: boolean; takesFocus: boolean; /** how many wait */ errors: number }) => {
  const dismiss = useStore((s) => s.dismissToast)
  // asked at every change of a document, whatever its condition reads
  const holds = () => offers(t)
  const offered = useSyncExternalStore(onDocuments, holds, holds), sight = useSyncExternalStore(onSight, inSight, inSight)
  // only time in sight counts: a message that was in use or behind another tab starts again
  useEffect(() => {
    if (inUse || !sight) return
    const timer = setTimeout(() => dismiss(t.id), shownFor(t))
    return () => clearTimeout(timer)
  }, [t, inUse, sight, dismiss])
  // no press lands on a button that has been where it is for less than that: they move when one comes or goes, and when the message changes size
  const me = useRef<HTMLDivElement>(null), [settled, setSettled] = useState(false)
  useLayoutEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const moved = () => {
      clearTimeout(timer)
      setSettled(false)
      timer = setTimeout(() => setSettled(true), SETTLES)
    }
    moved()
    const size = new ResizeObserver(moved)
    size.observe(me.current!)
    return () => (size.disconnect(), clearTimeout(timer))
  }, [offered])
  const [first] = useState(t.id), close = useRef<HTMLButtonElement>(null), dropped = useRef(false)
  // told while the button is still on the page
  const action = useCallback((button: HTMLButtonElement) => () => {
    dropped.current = button.ownerDocument.activeElement === button
  }, [])
  // not run when the whole message goes: the row hands the focus on
  useLayoutEffect(() => {
    if (dropped.current) close.current?.focus()
    dropped.current = false
  }, [offered])
  useLayoutEffect(() => { if (takesFocus) close.current?.focus() }, [])
  return (
    // a held Enter presses again at each repeat, and by then the focus may be on another button of the message
    <div ref={me} className={`toast ${t.tone ?? ''}`} data-settled={settled} onKeyDown={(e) => e.repeat && e.key === 'Enter' && e.preventDefault()} onClickCapture={(e) => settled || e.stopPropagation()}>
      {/* its room is always kept: an error that comes must not move the buttons */}
      <span className="unread">{errors > 0 && <b role="img" title={`Errores sin leer: ${errors}`} aria-label={`Errores sin leer: ${errors}`}>{errors}</b>}</span>
      <span className="grow">
        {/* a new element each time it is said: it is read aloud again */}
        <span key={t.id} className={t.id === first ? undefined : 'again'}>{t.text}</span>
      </span>
      {offered && (
        <button ref={action} className="btn sm" onClick={() => t.action!.run() !== false && dismiss(t.id)}>{t.action!.label}</button>
      )}
      <button ref={close} className="btn sm ghost icon" onClick={() => dismiss(t.id)} aria-label="Cerrar"><Ic.X /></button>
    </div>
  )
}

/** One message at a time. The pointer or the keyboard on it is use of the row, not of that message: whatever comes up meanwhile is in use too. */
export const Toasts = () => {
  const toasts = useStore((s) => s.toasts), dismiss = useStore((s) => s.dismissToast)
  const [pointed, setPointed] = useState(false), [focused, setFocused] = useState(false), inUse = pointed || focused
  const [{ on, seen }, setRow] = useState<Omit<Row, 'inUse'>>({ on: null, seen: new Set() }), row = useRef<HTMLDivElement>(null)
  const sight = useSyncExternalStore(onSight, inSight, inSight)
  // which buttons can do their work is part of what is arranged
  const holding = () => useStore.getState().toasts.filter(offers).map((t) => t.id).join()
  useSyncExternalStore(onDocuments, holding, holding)
  const { shown, gone, errors } = arrange(toasts, { on, seen, inUse })
  useLayoutEffect(() => {
    setRow((was) => (was.on === (shown?.id ?? null) && (!sight || !shown || was.seen.has(shown.id)) ? was : { on: shown?.id ?? null, seen: new Set(toasts.filter((t) => (t === shown && sight) || was.seen.has(t.id)).map((t) => t.id)) }))
    for (const t of gone) dismiss(t.id)
  })
  // the last one went: nobody uses an empty row, and the focus stays where the messages were
  useLayoutEffect(() => {
    if (shown) return
    if (focused) row.current?.focus()
    setPointed(false)
    setFocused(false)
  }, [!shown])
  // the sign of the keyboard is the ring on a button of the row. A click leaves the focus there with no ring, and the next key brings it
  const ringed = (e: React.SyntheticEvent<HTMLElement>) => { if (e.target !== e.currentTarget && (e.target as Element).matches(':focus-visible')) setFocused(true) }
  return (
    <div
      ref={row} className="toasts" aria-live="polite" tabIndex={-1}
      // by moving, not by being where a message comes up
      onPointerMove={() => shown && setPointed(true)}
      onPointerLeave={(e) => {
        setPointed(false)
        // it may have taken the focus off the keyboard's button with a press that it let go outside
        if (!e.currentTarget.querySelector(':focus-visible')) setFocused(false)
      }}
      // a click of the pointer ends the use of the keyboard, though the focus is still here; that of a key counts no clicks, nor does a screen
      // reader's in most browsers. In Firefox it may count one, and then the focus drops out of the row.
      // at the click and on its way up: before that, another message could come up and the click be lost
      onClick={(e) => e.detail > 0 && setFocused(false)}
      onFocus={(e) => (e.target === e.currentTarget ? setFocused(false) : ringed(e))} onKeyDown={ringed}
      onBlur={(e) => e.currentTarget.contains(e.relatedTarget) || setFocused(false)}
    >
      {/* said again it is the same one: it begins its time again, and its buttons stay as they are */}
      {shown && <Message key={sameAs(shown)} t={shown} inUse={inUse} takesFocus={focused} errors={errors} />}
    </div>
  )
}

/** The foot of the page. It lasts through every screen, so a message does too; a message takes the room it needs and the hint has the rest. */
export const Foot = ({ status }: { status: boolean }) => (
  <footer className="foot" {...passing(24)}>
    <Toasts />
    {status && <StatusBar />}
  </footer>
)

export const ModeBar = ({ right }: { right?: React.ReactNode }) => {
  const mode = useStore((s) => s.mode)
  const setMode = useStore((s) => s.setMode)
  if (mode === 'lettering') return null
  return (
    <div className="modebar">
      <nav className="modes" aria-label="Modos del lienzo">
        {MODES.filter((m) => m.id !== 'lettering').map((m) => (
          <button key={m.id} aria-current={mode === m.id ? 'page' : undefined} onClick={() => setMode(m.id)} title={`${m.label} (${m.key})`}>
            {m.label}
            <span className="k">{m.key}</span>
          </button>
        ))}
      </nav>
      <div style={{ flex: 1 }} />
      {right}
      <button className="btn sm" onClick={composeWithFont} title="Empezar una pieza de lettering con las letras de esta fuente">Componer con esta fuente</button>
    </div>
  )
}

export const HelpSheet = () => {
  const open = useStore((s) => s.helpOpen)
  if (!open) return null
  const rows: [string, string][][] = [
    [[`${MOD}K`, 'Paleta de comandos'], ['1 – 7', 'Cambiar de modo'], ['/', 'Buscar glifo'], ['[  ]', 'Glifo anterior / siguiente'], [`${MOD}Z  ⇧${MOD}Z`, 'Deshacer / rehacer'], [`${MOD}S`, 'Guardar ahora'], [`${MOD}B`, 'Panel de glifos'], [`${MOD}J`, 'Panel de agentes'], ['?', 'Esta ayuda']],
    [['Espacio + arrastrar', 'Mover el lienzo (Glifo)'], ['Espacio', 'Vista rellena (Glifo)'], [`${MOD} + / −  /  ${MOD}0`, 'Zoom / encajar'], ['← →  ⇧', 'Ajustar ±1 / ±10 (Ritmo)'], ['Tab', 'Siguiente objetivo (Ritmo)'], ['⌥ ← →', 'Glifo anterior / siguiente (Ritmo)'], ['R  I  B  ↵', 'Variar · interpolar · cruzar · adoptar'], ['C', 'Criadero (Variaciones y Lettering): 1–9 elige, ⇧ cruza, ↵ nueva camada']],
  ]
  const draw: [string, string][] = [
    ['V  P  B  R  O', 'Mover · Pluma · Trazo · Rectángulo · Elipse'], ['Esc  ↵', 'Terminar lo que dibujas'], [`⌫  ${MOD}Z`, 'Quitar el último punto de la pluma'], ['← → ↑ ↓  ⇧', 'Mover puntos 1 / 10'],
    ['⇧ + clic', 'Sumar puntos a los elegidos'], [`${MOD}A`, 'Elegir todos los puntos'], ['Doble clic', 'Esquina o curva · contorno entero'], ['⌥ + arrastrar', 'Mover un tirador sin el otro'],
    [`${MOD} + arrastrar`, 'Sin imán'], [`${MOD}C  ${MOD}V`, 'Copiar y pegar contornos (también SVG)'], ['⌫', 'Borrar lo elegido en todos los pesos'], ['Tab', 'Punto siguiente'],
  ]
  return (
    <div className="overlay" onMouseDown={() => useStore.setState({ helpOpen: false })}>
      <div className="palette help" onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-label="Atajos de teclado">
        <h4>General</h4>
        {rows[0].map(([k, v]) => <div className="hk" key={v}><span>{v}</span><span className="kbd">{k}</span></div>)}
        <h4>Dibujar una letra (Glifo)</h4>
        {draw.map(([k, v]) => <div className="hk" key={v}><span>{v}</span><span className="kbd">{k}</span></div>)}
        <h4>Lienzo</h4>
        {rows[1].map(([k, v]) => <div className="hk" key={v}><span>{v}</span><span className="kbd">{k}</span></div>)}
      </div>
    </div>
  )
}
