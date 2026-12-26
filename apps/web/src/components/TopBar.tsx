import { useEffect, useRef, useState, type PointerEvent as RPE, type KeyboardEvent as RKE } from 'react'
import type { Axis } from '@lab/engine'
import { useShallow } from 'zustand/react/shallow'
import { switchProject, useLettering } from '../lib/lettering'
import { goToType, useStore } from '../lib/store'
import { fontKey } from '../lib/preview'
import { MOD } from '../lib/hooks'
import type { ProjectSummary } from '../lib/api'
import { wordsOf } from '../lib/damaged'
import * as Ic from './Icons'
import { goToPair, usePair } from './Italic'
import { familiesOf, titleOf } from '../lib/pair'
import { askDelete, loadTrash, openTrash, useTrash } from './Trash'

const fmtBytes = (b?: number) => (b === undefined ? '' : b > 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.round(b / 1024)} KB`)

/** A family in the menu: one button, and one more per half when it has both. */
export const FamilyRow = ({ halves: [p, italic], id, canEdit, close }: { halves: ProjectSummary[]; id: string; canEdit: boolean; close: () => void }) => (
  <div role="none" className="menu-row">
    <button role="menuitem" aria-current={p.id === id} aria-label={p.damaged ? `${wordsOf(p).label}: «${titleOf(p)}», ${wordsOf(p).tag}…` : undefined} onClick={() => (close(), void switchProject(p.id))}>
      <span className="tick">{(p.id === id || italic?.id === id) && <Ic.Check />}</span>
      <span className="grow" title={titleOf(p)}>{titleOf(p)}</span>
      {p.damaged && <span className="damaged">{wordsOf(p).tag}</span>}
      {!italic && (p.damaged ? <span style={{ flex: 'none' }}>{wordsOf(p).label}…</span> : <span className="muted code">{p.id}</span>)}
    </button>
    {italic && [p, italic].map((h) => <button key={h.id} role="menuitem" className="half" aria-current={h.id === id} aria-label={`Abrir «${p.family}», ${h === p ? 'redonda' : 'cursiva'}`} title={h.id} onClick={() => (close(), void switchProject(h.id))}>{h === p ? 'Redonda' : 'Cursiva'}</button>)}
    {canEdit && <button role="menuitem" className="quiet" aria-label={`Eliminar «${titleOf(p)}»…`} title="Eliminar…" onClick={() => (close(), askDelete({ id: p.id, family: titleOf(p), ...(italic && { both: true }) }))}><Ic.Trash /></button>}
  </div>
)

const ProjectMenu = () => {
  const family = useStore((s) => s.project.meta.family)
  const id = useStore((s) => s.project.id)
  const projects = useStore((s) => s.projects)
  const server = useStore((s) => s.server)
  const readOnly = useStore((s) => s.readOnly)
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    window.addEventListener('mousedown', close)
    return () => window.removeEventListener('mousedown', close)
  }, [open])
  const pair = usePair(), own = projects.find((p) => p.id === id), title = own ? titleOf({ ...own, family }) : family
  const trashed = useTrash((s) => s.entries.length), canEdit = server === 'online' && !readOnly
  useEffect(() => void (open && canEdit && loadTrash()), [open, canEdit])
  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <button className="proj-btn" onClick={() => setOpen(!open)} aria-haspopup="menu" aria-expanded={open} title="Cambiar de proyecto">
        <span>{title}</span>
        <Ic.Chevron />
      </button>
      {open && (
        <div className="menu" role="menu" style={{ top: 32, left: 0 }}>
          {server !== 'online' && <div className="muted" style={{ padding: '6px 8px' }}>Sin servidor: sólo el proyecto local.</div>}
          {familiesOf(projects).map((halves) => <FamilyRow key={halves[0].id} halves={halves} id={id} canEdit={canEdit} close={() => setOpen(false)} />)}
          {pair?.kind === 'mate' && <><hr /><button role="menuitem" onClick={() => (setOpen(false), goToPair(pair))}><Ic.Slant /> {pair.label}</button></>}
          {canEdit && (
            <>
              <hr />
              {pair && pair.kind !== 'mate' && <button role="menuitem" onClick={() => (setOpen(false), goToPair(pair))}><Ic.Slant /> {pair.label}</button>}
              <button role="menuitem" onClick={() => (setOpen(false), useStore.setState({ startsOpen: true }))}>
                <Ic.Plus /> Nueva tipografía…
              </button>
              <button role="menuitem" onClick={() => (setOpen(false), askDelete({ id, family: title }))}>
                <Ic.Trash /> Eliminar tipografía…
              </button>
              {trashed > 0 && <button role="menuitem" onClick={() => (setOpen(false), openTrash())}><Ic.Reset /> <span className="grow">Papelera</span> <span className="muted">{trashed}</span></button>}
            </>
          )}
        </div>
      )}
    </div>
  )
}

/** Instances and masters sit on the track only where the other axes match the current location (a slice of the design space). */
const onSlice = (axis: Axis, axes: Axis[], at: Record<string, number>, loc: Record<string, number>) =>
  axes.every((a) => a.tag === axis.tag || (at[a.tag] ?? a.default) === (loc[a.tag] ?? a.default))

const AxisScrubber = ({ axis, multi }: { axis: Axis; multi: boolean }) => {
  const axes = useStore((s) => s.project.axes)
  const masters = useStore((s) => s.project.masters)
  const instances = useStore((s) => s.project.instances)
  const target = useStore((s) => s.target)
  const loc = useStore((s) => s.location)
  const trackRef = useRef<HTMLDivElement>(null)
  const [playing, setPlaying] = useState(false)
  const raf = useRef(0)
  const v = loc[axis.tag] ?? axis.default
  const pct = (x: number) => ((x - axis.min) / (axis.max - axis.min)) * 100
  const setV = (x: number) => useStore.setState({ location: { ...useStore.getState().location, [axis.tag]: Math.round(Math.min(axis.max, Math.max(axis.min, x))) } })
  const fromPointer = (e: RPE) => {
    const r = trackRef.current!.getBoundingClientRect()
    setV(axis.min + ((e.clientX - r.left) / r.width) * (axis.max - axis.min))
  }
  const onKey = (e: RKE) => {
    const step = e.shiftKey ? 10 : 1
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') (setV(v - step), e.preventDefault())
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') (setV(v + step), e.preventDefault())
    if (e.key === 'Home') setV(axis.min)
    if (e.key === 'End') setV(axis.max)
  }
  const toggle = () => {
    if (playing) {
      cancelAnimationFrame(raf.current)
      setPlaying(false)
      return
    }
    setPlaying(true)
    const t0 = performance.now()
    const tick = (t: number) => {
      const ph = ((t - t0) / 4000) % 1
      setV(axis.min + (axis.max - axis.min) * (0.5 - 0.5 * Math.cos(ph * Math.PI * 2)))
      raf.current = requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)
  }
  const named = instances.find((i) => axes.every((a) => (i.location[a.tag] ?? a.default) === (loc[a.tag] ?? a.default)))
  return (
    <div className="axis" data-multi={multi}>
      {multi && <span className="axis-tag code" title={axis.name}>{axis.tag}</span>}
      <button className="btn ghost icon" onClick={toggle} title={playing ? 'Detener animación del eje' : 'Animar el eje'} aria-label={playing ? 'Detener' : 'Animar eje'}>
        {playing ? <Ic.Pause /> : <Ic.Play />}
      </button>
      <div
        ref={trackRef}
        className="axis-track"
        role="slider"
        tabIndex={0}
        aria-label={`${axis.name} (${axis.tag})`}
        aria-valuemin={axis.min}
        aria-valuemax={axis.max}
        aria-valuenow={v}
        aria-valuetext={named ? `${named.name} ${v}` : String(v)}
        onKeyDown={onKey}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          fromPointer(e)
        }}
        onPointerMove={(e) => e.buttons && fromPointer(e)}
      >
        <div className="rule" />
        <div className="fill" style={{ width: `${pct(v)}%` }} />
        {instances.filter((i) => onSlice(axis, axes, i.location, loc)).map((i) => (
          <div key={i.name} className="tick" style={{ left: `${pct(i.location[axis.tag])}%` }} title={`${i.name} · ${i.location[axis.tag]}`} />
        ))}
        {masters.filter((m) => onSlice(axis, axes, m.location, loc)).map((m) => (
          <div key={m.id} className="master" data-target={target === m.id || target === 'all'} style={{ left: `${pct(m.location[axis.tag])}%` }} title={`Master ${m.name} · ${m.location[axis.tag]}`} />
        ))}
        <div className="thumb" style={{ left: `${pct(v)}%` }} />
      </div>
      {!multi && <InstancePicker named={named?.name} label={`${axis.tag} ${v}`} />}
      <input className="field num" style={{ width: 52 }} aria-label={`Valor ${axis.tag}`} value={v} onChange={(e) => Number.isFinite(+e.target.value) && setV(+e.target.value)} />
    </div>
  )
}

const InstancePicker = ({ named, label }: { named?: string; label: string }) => {
  const instances = useStore((s) => s.project.instances)
  return (
    <select className="field" style={{ width: 104 }} value={named ?? ''} onChange={(e) => {
      const i = instances.find((x) => x.name === e.target.value)
      if (i) useStore.setState({ location: { ...useStore.getState().location, ...i.location } })
    }} aria-label="Instancia">
      {!named && <option value="">{label}</option>}
      {instances.map((i) => (
        <option key={i.name} value={i.name}>{i.name}</option>
      ))}
    </select>
  )
}

const Axes = () => {
  const axes = useStore((s) => s.project.axes)
  const instances = useStore((s) => s.project.instances)
  const loc = useStore((s) => s.location)
  if (!axes.length) return null
  if (axes.length === 1) return <AxisScrubber axis={axes[0]} multi={false} />
  const named = instances.find((i) => axes.every((a) => (i.location[a.tag] ?? a.default) === (loc[a.tag] ?? a.default)))
  return (
    <>
      {axes.map((a) => <AxisScrubber key={a.tag} axis={a} multi />)}
      <InstancePicker named={named?.name} label="Interpolada" />
    </>
  )
}

const CompileStatus = () => {
  const pv = useStore((s) => s.preview)
  const server = useStore((s) => s.server)
  const stale = useStore((s) => s.preview.key !== undefined && s.preview.key !== fontKey(s))
  if (server !== 'online') return <div className="compile" title="El motor renderiza en el navegador; la fuente real necesita el servidor."><span className="dot dim" />Motor local</div>
  if (pv.status === 'compiling') return <div className="compile" aria-live="polite"><span className="bar pulse-bar" />Compilando</div>
  if (pv.status === 'error') return <div className="compile" title={pv.error}><span className="dot red" />Error de compilación</div>
  if (pv.status === 'ready') return <div className="compile" title={`Fuente real cargada como FontFace (${pv.family})`}><span className={`dot ${stale ? 'yellow' : 'cyan'}`} />{stale ? 'Desactualizada' : 'Fuente real'} · {fmtBytes(pv.bytes)} · {pv.ms} ms</div>
  return <div className="compile"><span className="dot dim" />Sin compilar</div>
}

export const TopBar = () => {
  const s = useStore()
  const pending = s.proposals.filter((p) => p.status === 'pending').length
  // the buttons follow the mode like ⌘Z does: lettering keeps its own history
  const lettering = s.mode === 'lettering'
  const lt = useLettering(useShallow((l) => ({ undo: l.undo, redo: l.redo, undoLabel: l.past.at(-1)?.label, redoLabel: l.future[0]?.label })))
  const { undo, redo, undoLabel, redoLabel } = lettering ? lt : { undo: s.undo, redo: s.redo, undoLabel: s.past.at(-1)?.label, redoLabel: s.future[0]?.label }
  return (
    <header className="topbar">
      <div className="brand">
        <button className="btn ghost icon" onClick={() => s.set({ leftOpen: !s.leftOpen })} title={`${s.mode === 'lettering' ? 'Letras de la pieza' : 'Panel de glifos'} (${MOD}B)`} aria-label="Mostrar u ocultar la columna izquierda">
          <Ic.PanelLeft />
        </button>
        <span className="brand-mark" title="Font Lab"><Ic.Mark /></span>
      </div>
      <ProjectMenu />
      <div className="seg" role="group" aria-label="Espacio de trabajo">
        <button aria-pressed={!lettering} onClick={goToType} title="La familia: glifos, ritmo, variaciones y release (1–6)">Tipografía</button>
        <button aria-pressed={lettering} onClick={() => s.setMode('lettering')} title="Piezas únicas compuestas con letras (7)">Composición</button>
      </div>
      <div className="sep" />
      {!lettering && (
        <>
          <Axes />
          <div className="sep" />
          <CompileStatus />
        </>
      )}
      {s.readOnly && <span className="ro-badge" title="Servidor en modo solo lectura: puedes experimentar, pero nada se guarda ni se ejecuta en el servidor.">Solo lectura</span>}
      <div style={{ flex: 1 }} />
      <button className="palette-btn" onClick={() => s.set({ paletteOpen: true })} aria-label="Abrir paleta de comandos">
        <Ic.Search />
        <span className="grow">Comandos, glifos, modos…</span>
        <span className="kbd">{MOD}K</span>
      </button>
      <div className="sep" />
      <button className="btn ghost icon" onClick={undo} disabled={!undoLabel} title={undoLabel ? `Deshacer: ${undoLabel} (${MOD}Z)` : 'Nada que deshacer'} aria-label="Deshacer">
        <Ic.Undo />
      </button>
      <button className="btn ghost icon" onClick={redo} disabled={!redoLabel} title={redoLabel ? `Rehacer: ${redoLabel} (⇧${MOD}Z)` : 'Nada que rehacer'} aria-label="Rehacer">
        <Ic.Redo />
      </button>
      <button className="btn ghost icon" onClick={() => s.set({ theme: s.theme === 'dark' ? 'light' : 'dark' })} title="Cambiar tema" aria-label="Cambiar tema">
        {s.theme === 'dark' ? <Ic.Sun /> : <Ic.Moon />}
      </button>
      <button className={`btn ${pending ? 'agent' : 'ghost'}`} onClick={() => s.set({ agentOpen: !s.agentOpen })} title={`Agentes y propuestas (${MOD}J)`} aria-pressed={s.agentOpen}>
        <Ic.Agent /> Agentes {pending > 0 && <span className="badge">{pending}</span>}
      </button>
    </header>
  )
}
