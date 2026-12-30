import { useCallback, useLayoutEffect, useRef, useSyncExternalStore } from 'react'
import { useStore, MODES, type Toast } from '../lib/store'
import { download } from '../lib/copies'
import { backToSaved, reconnect, resolveConflict, saveNow } from '../lib/persistence'
import { conflictText, diffProjects } from '../lib/proposals'
import { MOD } from '../lib/hooks'
import * as Ic from './Icons'
import { useShallow } from 'zustand/react/shallow'
import { composeWithFont, saveByHand, unsent, useLettering } from '../lib/lettering'
import { useCriadero } from '../lib/criadero'

/** Said by the status bar, and by «Reintentar» when it cannot be pressed. */
const CONNECTING = { label: 'Conectando' }

export const Banner = () => {
  const server = useStore((s) => s.server)
  const booted = useStore((s) => s.booted)
  const conflict = useStore((s) => s.conflict)
  const project = useStore((s) => s.project)
  const unsaved = useStore((s) => s.unsaved)
  const serverRev = useStore((s) => s.serverRev)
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
          <b>{unsaved.gone ? 'Sin guardar.' : 'No se guarda.'}</b> {unsaved.why}{' '}
          {!unsaved.gone && (unsaved.kept ? 'Hay una copia en este navegador.' : 'Este navegador tampoco pudo guardar una copia.')}
        </span>
        {!unsaved.kept && <button className="btn" onClick={() => download(project)}>Descargar copia</button>}
        {!unsaved.gone && <button className="btn" onClick={() => void saveNow()}>Reintentar</button>}
        {!unsaved.gone && <button className="btn" title="Se puede deshacer" onClick={() => backToSaved()}>Volver a lo último guardado</button>}
        {!!unsaved.letters.length && <button className="btn primary" title="El resto de tus cambios se guarda" onClick={() => backToSaved(unsaved.letters)}>Deshacer solo {unsaved.letters.length === 1 ? `«${unsaved.letters[0]}»` : `esas ${unsaved.letters.length} letras`}</button>}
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
  return (
    <footer className="statusbar">
      <span className="grow">{hints[criadero ? 'criadero' : mode]}</span>
      <span style={{ color: saveError ? 'var(--red)' : undefined }}>{save}</span>
      {(lettering ? lt.dirty : dirty) && server === 'online' && !readOnly && !(lettering ? lt.saving : saving) && (
        <button className="btn sm ghost" onClick={() => void (lettering ? saveByHand() : saveNow())} title={`Guardar ahora (${MOD}S)`}>Guardar</button>
      )}
      <span title={events ? 'Recibiendo cambios en vivo (SSE)' : 'Sin canal de eventos'} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <span className={`dot ${server === 'online' ? (events ? 'cyan' : 'yellow') : server === 'offline' ? 'yellow' : 'dim'}`} />
        {server === 'online' ? (events ? 'En vivo' : 'Servidor') : server === 'offline' ? 'Local' : CONNECTING.label}
      </span>
    </footer>
  )
}

/** What a message's action may depend on: the typeface and the piece. */
const onDocuments = (changed: () => void) => {
  const off = [useStore.subscribe(changed), useLettering.subscribe(changed)]
  return () => off.forEach((end) => end())
}

const Message = ({ t }: { t: Toast }) => {
  const dismiss = useStore((s) => s.dismissToast)
  // asked at every change of a document, whatever its condition reads
  const offers = () => !!t.action && (t.action.can?.() ?? true)
  const offered = useSyncExternalStore(onDocuments, offers, offers)
  const close = useRef<HTMLButtonElement>(null), dropped = useRef(false)
  // told while the button is still on the page
  const action = useCallback((button: HTMLButtonElement) => () => {
    dropped.current = button.ownerDocument.activeElement === button
  }, [])
  // not run when the whole message goes: there is nothing to hand the focus to
  useLayoutEffect(() => {
    if (dropped.current) close.current?.focus()
    dropped.current = false
  }, [offered])
  return (
    // a held Enter presses again at each repeat, and by then the focus may be on another button of the message
    <div className={`toast ${t.tone ?? ''}`} onKeyDown={(e) => e.repeat && e.key === 'Enter' && e.preventDefault()}>
      <span className="grow">{t.text}</span>
      {offered && (
        <button ref={action} className="btn sm" onClick={() => t.action!.run() !== false && dismiss(t.id)}>{t.action!.label}</button>
      )}
      <button ref={close} className="btn sm ghost icon" onClick={() => dismiss(t.id)} aria-label="Cerrar"><Ic.X /></button>
    </div>
  )
}

export const Toasts = () => {
  const toasts = useStore((s) => s.toasts)
  return (
    <div className="toasts" aria-live="polite">
      {toasts.map((t) => <Message key={t.id} t={t} />)}
    </div>
  )
}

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
