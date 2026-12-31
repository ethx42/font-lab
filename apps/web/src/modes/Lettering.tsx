import { FitnessPanel } from '../components/FitnessPanel'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { DRAWN_SPECIES, enterFinish, FINISHES, LIMITS, mergeComposition, shownChars, type Composition, type LetterOverride, isMaterial, speciesOf, typedText } from '@lab/lettering'
import { useStore, hour } from '../lib/store'
import { api } from '../lib/api'
import { inField } from '../lib/nav'
import { useBlobUrl } from '../lib/hooks'
import {
  acceptLetteringProposal, acceptNoteId, choosePiece, createComposition, discardLeft, recoverLeft, download, loadLettering, rejectLetteringProposal, missingChars, missingMarks, freeName, RESERVED, leavePiece, openTypeface, renderKey, renderLocal, resolveLetteringConflict, sourceFor, lackSays, typing, useSeat, whose, useFullRender, useInMemory, useLacking, useLettering, useStageRender, type HeavyState,
} from '../lib/lettering'
import { DraftField, taking, type Reading } from '../components/DraftField'
import { KeepKeyboard, Seat } from '../components/Seat'
import * as Ic from '../components/Icons'
import { Criadero } from './Criadero'
import { closeCriadero, openCriadero, useCriadero } from '../lib/criadero'
import { askRepair, brokenPieces, wayOf } from '../lib/damaged'
import { BrokenList } from '../components/Broken'
import { letteringKind } from '../lib/criadero-lettering'

/** Select value of a species: the colon keeps it apart from every project id. */
const speciesValue = (id: string) => `:${id}`
const finishes = Object.entries(FINISHES) as [Composition['finish']['kind'], (typeof FINISHES)['mono']][]
const newSeed = () => Math.floor(Math.random() * 2 ** 30)

/** The composition on screen: the working copy, or a lettering proposal being previewed. */
export const useViewComposition = () =>
  useLettering((s) => (s.previewProposal ? s.proposals.find((p) => p.id === s.previewProposal)?.composition ?? s.comp : s.comp))

export const setLetter = (c: Composition, i: number, patch: Partial<LetterOverride> | null): Composition => {
  const letters = Array.from({ length: Math.max(c.letters.length, i + 1) }, (_, k) => c.letters[k] ?? null)
  letters[i] = patch === null ? null : { ...(letters[i] ?? {}), ...patch }
  while (letters.length && letters.at(-1) === null) letters.pop()
  return { ...c, letters }
}

const useSize = (ref: React.RefObject<HTMLElement | null>) => {
  const [size, setSize] = useState({ w: 0, h: 0 })
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [ref])
  return size
}

const Empty = () => {
  const projectId = useStore((s) => s.project.id)
  const font = useLettering((s) => s.composeWith), list = useLettering((s) => s.list), hasPiece = useLettering((s) => !!s.comp)
  const family = useStore((s) => s.project.meta.family)
  // until it is typed over, the suggestion follows the list, which may still be loading
  const [typed, setName] = useState<string | null>(null), [creating, setCreating] = useState(false)
  const name = typed ?? (font ? freeName(family, list.map((x) => x.name)) : 'nasqa')
  const [text, setText] = useState(font ? typedText(family).text : 'nasqa')
  const loading = useLettering((s) => s.loading), uncopied = useLettering((s) => s.uncopied)
  const server = useStore((s) => s.server)
  const readOnly = useStore((s) => s.readOnly)
  if (loading) return <div className="stage-pad"><div className="skel" style={{ height: 28, width: 320, marginBottom: 12 }} /><div className="skel" style={{ height: 240 }} /></div>
  const valid = /^[a-z0-9][a-z0-9_-]{0,63}$/.test(name) && !RESERVED.includes(name) && text.trim().length > 0 && !(font && list.some((x) => x.name === name))
  const create = async () => {
    const { projectId } = useLettering.getState()
    setCreating(true)
    const safe = await leavePiece()
    const now = useLettering.getState()
    if (safe && now.projectId === projectId && now.composeWith === font) await createComposition(name, text, font ? { kind: 'font', project: font } : undefined)
    setCreating(false)
  }
  return (
    <div className="stage-pad lt-empty">
      <h3>{font ? `Componer con ${family}` : 'Nueva pieza'}</h3>
      <p className="muted">Composiciones únicas (logotipos, títulos): cada letra es irrepetible y las conexiones se resuelven a medida. Las letras salen de cualquier fuente del laboratorio o del pincel orgánico.</p>
      {server !== 'online' && <p className="muted">{uncopied ? 'Sin servidor: la composición se renderiza aquí pero no se guarda.' : 'Sin servidor: la composición se renderiza aquí y se guarda en este navegador.'}</p>}
      <div className="row">
        <DraftField of={[]} className="field" value={name} read={(typed) => ({ value: typed.toLowerCase() })} gesture={{ send: setName }} aria-label="Nombre de la composición" placeholder="nombre" />
        <DraftField of={[]} className="field" value={text} read={fitting} gesture={{ send: setText }} aria-label="Texto" placeholder="texto" />
        <button className="btn primary" disabled={!valid || creating} title={readOnly ? 'Solo lectura: no se guarda' : undefined} onClick={() => void create()}><Ic.Plus /> Crear</button>
        {font && hasPiece && <button className="btn" disabled={creating} onClick={() => useLettering.setState({ composeWith: null })}>Cancelar</button>}
      </div>
      <BrokenList all={brokenPieces(projectId, list)} />
    </div>
  )
}

const PIECE_TEXT = typing('Texto', (c, text) => (c.text === text ? c : { ...c, text }))
const fitting = (typed: string): Reading<string> => {
  const { text, cut } = typedText(typed)
  return taking(text, cut, LIMITS.text)
}
const readText = (typed: string, now: string): Reading<string> => (typedText(typed).blank ? { note: `Escribe al menos una letra. Si sales, queda «${now}».` } : fitting(typed))

const Bar = ({ comp, localMs, heavy }: { comp: Composition; localMs?: number; heavy: HeavyState }) => {
  const seat = useSeat()
  // while a typeface of the piece is not in the lab, what needs its letters is off and says why
  const lack = useLacking(comp), why = lack ? lackSays(lack) : undefined
  const kind = useMemo(() => letteringKind(comp), [comp, lack?.id])
  const from = comp.source.kind === 'font' ? comp.source.project : null
  const edit = useLettering((s) => s.edit)
  const list = useLettering((s) => s.list)
  const finishLabel = FINISHES[comp.finish.kind].label
  const projects = useStore((s) => s.projects)
  const projectId = useStore((s) => s.project.id)
  const server = useStore((s) => s.server)
  const broken = brokenPieces(projectId, list)
  const [exporting, setExporting] = useState<string | null>(null)
  const preview = useLettering((s) => !!s.previewProposal)
  const selected = useLettering((s) => s.selected)

  const choose = (name: string) => {
    const shut = broken.find((b) => b.piece === name)
    return shut ? askRepair(shut) : void choosePiece(name === '+' ? null : name)
  }
  const [checking, setChecking] = useState(false), { typeface } = speciesOf(comp)
  const exportAs = async (format: 'svg' | 'png' | 'pdf') => {
    const about = `export:${whose({ projectId, comp })}.${format}` as const, save = (blob: Blob) => (download(blob, `${comp.name}.${format}`), useStore.getState().settle(about))
    setExporting(format)
    try {
      if (server !== 'online') {
        if (format !== 'svg') throw new Error('PNG y PDF necesitan el servidor')
        if (isMaterial(comp.finish)) throw new Error('Plata y Cromo se exportan con el servidor')
        const src = sourceFor(comp)
        const r = src && renderLocal(comp, src, false)
        if (!r || 'error' in r) throw new Error(r ? r.error : 'Fuente aún no cargada')
        return save(new Blob([r.svg], { type: 'image/svg+xml' }))
      }
      const { blob } = await api.lettering.render(projectId, { composition: comp, format }, undefined)
      save(blob)
    } catch (e) {
      useStore.getState().toast({ about, text: e instanceof Error ? e.message : String(e), tone: 'error' })
    } finally {
      setExporting(null)
    }
  }

  return (
    <div className="subbar" data-piece>
      <select id="lt-piece" className="field" value={comp.name} disabled={preview} onChange={(e) => choose(e.target.value)} aria-label="Composición">
        {!list.some((x) => x.name === comp.name) && <option value={comp.name}>{comp.name}</option>}
        {list.filter((x) => !x.trouble).map((x) => <option key={x.name} value={x.name}>{x.name}</option>)}
        <option value="+">+ Nueva…</option>
        {/* last: the arrows of the keyboard choose as they pass, and these give the place back */}
        {broken.length > 0 && <optgroup label="No se pueden abrir">{broken.map((b) => <option key={b.label} value={b.label}>{b.label}</option>)}</optgroup>}
      </select>
      <Seat>
        <DraftField
          of={[seat]}
          className="field"
          style={{ width: 150 }}
          value={comp.text}
          read={(typed) => readText(typed, comp.text)}
          gesture={PIECE_TEXT}
          disabled={preview}
          aria-label="Texto"
        />
        <select
          className="field"
          disabled={preview}
          value={from ?? speciesValue(comp.source.kind)}
          onChange={(e) => edit('Fuente de letras', (c) => mergeComposition(c, { source: e.target.value.startsWith(':') ? { kind: e.target.value.slice(1) } : { kind: 'font', project: e.target.value } }))}
          aria-label="Fuente de letras"
        >
          {DRAWN_SPECIES.map((s) => <option key={s.id} value={speciesValue(s.id)}>{s.label}</option>)}
          {projects.map((p) => <option key={p.id} value={p.id}>{p.family}</option>)}
          {/* without an option of its own the select would show the first one, which the piece does not have */}
          {from !== null && !projects.some((p) => p.id === from) && <option value={from}>{lack ? `${from} (no está en el laboratorio)` : from}</option>}
        </select>
        {comp.source.kind === 'font' && !preview && <button className="btn" disabled={!!lack} title={why ?? 'Abrir en Tipografía la fuente de estas letras'} onClick={() => comp.source.kind === 'font' && void openTypeface(comp.source.project)}>Ver tipografía</button>}
        <div className="seg" role="group" aria-label="Acabado">
          {finishes.map(([id, f]) => (
            <button key={id} aria-pressed={comp.finish.kind === id} disabled={preview} onClick={() => edit(`Acabado ${f.label}`, (c) => ({ ...c, finish: enterFinish(c.finish, id) }))}>{f.label}</button>
          ))}
        </div>
        <button
          className="btn"
          disabled={preview}
          onClick={(e) => (typeof kind === 'string' || e.shiftKey || selected !== null ? edit('Nueva semilla', (c) => ({ ...c, seed: newSeed() })) : enter(kind))}
          title={typeof kind === 'string' ? 'Nueva semilla global (R sin letra elegida)' : 'Camada: variantes de la pieza para elegir (R sin letra elegida) · ⇧clic, o con una letra elegida: una sola semilla nueva al azar (⇧R)'}
        >
          <Ic.Dice /> {comp.seed}
        </button>
        <button
          className="btn"
          disabled={preview || typeof kind === 'string'}
          onClick={() => typeof kind !== 'string' && enter(kind)}
          title={typeof kind === 'string' ? kind : 'Criadero: elige entre camadas de variantes y cría la siguiente, sin escribir números (C)'}
        >
          <Ic.Brood /> Criadero
        </button>
        {comp.source.kind !== 'font' && (
          <button className="btn" disabled={preview || !!lack || typeof typeface === 'string'} onClick={() => setChecking(true)} title={why ?? (typeof typeface === 'string' ? typeface : 'Comprueba si estas letras pueden vivir como tipografía, y qué les falta')}>
            Convertir en tipografía…
          </button>
        )}
      </Seat>
      {checking && <FitnessPanel comp={comp} onClose={() => setChecking(false)} />}
      <div style={{ flex: 1 }} />
      <span className="muted tnum" title="Composición + SVG en el navegador">{localMs !== undefined ? `${localMs} ms` : ''}</span>
      {FINISHES[comp.finish.kind].heavy && (
        <span className="lt-heavy-state muted" data-state={heavy} title="Acabado completo (resvg en el servidor)">
          {heavy === 'busy' ? <span className="skel" style={{ width: 44, height: 10, display: 'inline-block' }} /> : heavy === 'done' ? finishLabel : heavy === 'local' ? `${finishLabel} (navegador)` : heavy === 'error' ? `${finishLabel}: error` : ''}
        </span>
      )}
      {(['svg', 'png', 'pdf'] as const).map((f) => (
        <button key={f} className="btn sm" disabled={!!exporting || !!lack} onClick={() => void exportAs(f)} title={why ?? (f === 'pdf' ? isMaterial(comp.finish) ? 'Exportar PDF con la imagen a 4000 px (Mono y Grabado salen en vectores)' : 'Exportar PDF vectorial' : `Exportar ${f.toUpperCase()} con el acabado completo`)}>
          {exporting === f ? <span className="skel" style={{ width: 22, height: 8, display: 'inline-block' }} /> : <><Ic.Download /> {f.toUpperCase()}</>}
        </button>
      ))}
    </div>
  )
}

type Stats = { ms?: number; heavy: HeavyState }

const Stage = ({ comp, onStats }: { comp: Composition; onStats: (f: (s: Stats) => Stats) => void }) => {
  const live = useStore((s) => (comp.source.kind === 'font' && s.project.id === comp.source.project ? s.project : null))
  const selected = useLettering((s) => s.selected)
  const preview = useLettering((s) => !!s.previewProposal)
  const edit = useLettering((s) => s.edit)
  const endGesture = useLettering((s) => s.endGesture)
  const [local, fonts] = useStageRender(comp, live)
  const lack = useLacking(comp)
  useEffect(() => useLettering.setState({ stage: local && 'letters' in local ? local : null }), [local])
  const fastUrl = useBlobUrl(local && 'svg' in local ? (local.pixels ?? local.svg) : null)

  const key = renderKey(comp, fonts)
  const wrapRef = useRef<HTMLDivElement>(null)
  const size = useSize(wrapRef)
  const fit = Math.min(size.w / comp.canvas.width, size.h / comp.canvas.height) || 0
  const pxWidth = Math.min(comp.canvas.width, Math.max(320, Math.round(comp.canvas.width * fit * (window.devicePixelRatio || 1))))
  const { heavy, heavyState, showHeavy } = useFullRender(comp, key, pxWidth)
  const heavyUrl = useBlobUrl(heavy?.blob ?? null)
  const ms = local && 'ms' in local ? local.ms : undefined
  useEffect(() => onStats((s) => (s.ms === ms && s.heavy === heavyState ? s : { ms, heavy: heavyState })), [ms, heavyState, onStats])

  // letter drag: canvas px → em in the letter's frame, with the scale frozen at gesture start
  const hitRef = useRef<SVGSVGElement>(null)
  const drag = useRef<{ i: number; x: number; y: number; dx: number; dy: number; unit: number; angle: number; moved: boolean } | null>(null)
  const toCanvas = (e: React.PointerEvent) => {
    const m = hitRef.current?.getScreenCTM()?.inverse()
    if (!m) return { x: 0, y: 0 }
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m)
    return { x: p.x, y: p.y }
  }
  const scene = local && 'letters' in local ? local : null
  const onDown = (e: React.PointerEvent, i: number) => {
    if (preview || !scene) return
    e.stopPropagation()
    try {
      hitRef.current?.setPointerCapture(e.pointerId)
    } catch {
      /* synthetic pointers cannot be captured */
    }
    useLettering.setState({ selected: i })
    const q = scene.letters.find((l) => l.index === i)?.quad
    const angle = q ? Math.atan2(q[1].y - q[0].y, q[1].x - q[0].x) : 0
    const o = comp.letters[i] ?? {}
    drag.current = { i, ...toCanvas(e), dx: o.dx ?? 0, dy: o.dy ?? 0, unit: scene.unit * 1000 * (o.scale ?? 1), angle, moved: false }
  }
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d) return
    // no button is held: the release happened where it was not heard
    if (!e.buttons) return onUp()
    const p = toCanvas(e)
    const wx = (p.x - d.x) / d.unit, wy = (p.y - d.y) / d.unit
    if (!d.moved && Math.hypot(wx, wy) < 0.004) return
    d.moved = true
    const c = Math.cos(-d.angle), s = Math.sin(-d.angle)
    const r3 = (v: number) => Math.round(Math.max(-3, Math.min(3, v)) * 1000) / 1000
    edit('Mover letra', (cur) => setLetter(cur, d.i, { dx: r3(d.dx + wx * c - wy * s), dy: r3(d.dy + wx * s + wy * c) }), { transient: true })
  }
  const onUp = () => {
    if (drag.current?.moved) endGesture('Mover letra')
    drag.current = null
  }
  // the message takes the drawing's place, and the release with it: what was dragged so far is one edit, as after a release
  useEffect(() => { if (lack) onUp() }, [lack?.id])
  // a letter pressed and not moved yet holds nothing, and this one is of another piece
  const seat = useSeat()
  useEffect(onUp, [seat])

  const W = comp.canvas.width, H = comp.canvas.height
  return (
    <div className="lt-stage" ref={wrapRef} onPointerDown={() => useLettering.setState({ selected: null })}>
      {lack ? (
        <div className="stage-pad lt-empty" role="status"><p>{lackSays(lack)}</p></div>
      ) : (
        <div className="lt-canvas" style={{ width: W * fit, height: H * fit, background: comp.finish.background }}>
          {fastUrl && <img src={fastUrl} alt={comp.text} draggable={false} />}
          {heavyUrl && <img src={heavyUrl} alt="" aria-hidden="true" draggable={false} data-on={showHeavy} className="lt-heavy" />}
          {!local && <div className="skel" style={{ position: 'absolute', inset: '30% 20%', opacity: 0.25 }} />}
          {local && 'error' in local && <div className="lt-error">{local.error}</div>}
          {scene && (
            <svg ref={hitRef} className="lt-hit" viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
              {scene.letters.map((l) => (
                <polygon
                  key={l.index}
                  points={l.quad.map((p) => `${p.x},${p.y}`).join(' ')}
                  data-sel={selected === l.index}
                  onPointerDown={(e) => onDown(e, l.index)}
                >
                  <title>{`${l.char} · letra ${l.index + 1} (arrastra para mover, R para otra semilla)`}</title>
                </polygon>
              ))}
              {missingMarks(scene, W).map((m) => (
                <g key={`m${m.index}`} className="lt-mark">
                  <title>{`${m.char}: encargada, aún sin dibujo. No se exporta.`}</title>
                  <rect x={m.x} y={m.y} width={m.size} height={m.size} rx={m.size * 0.12} />
                  <text x={m.x + m.size / 2} y={m.y + m.size * 0.7} fontSize={m.size * 0.62} textAnchor="middle">{m.char}</text>
                </g>
              ))}
            </svg>
          )}
        </div>
      )}
    </div>
  )
}

const enter = (kind: Exclude<ReturnType<typeof letteringKind>, string>) => (useLettering.setState({ selected: null }), openCriadero(kind))

const useKeys = () =>
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (inField(document.activeElement) || e.metaKey || e.ctrlKey || e.altKey || useStore.getState().paletteOpen) return
      const s = useLettering.getState()
      if (!s.comp || s.composeWith || s.previewProposal || useCriadero.getState().open === 'lettering') return
      const i = s.selected
      if (e.key === 'Escape') return useLettering.setState({ selected: null })
      if (e.key.toLowerCase() === 'c') {
        const kind = letteringKind(s.comp)
        return typeof kind === 'string' ? undefined : enter(kind)
      }
      if (e.key.toLowerCase() === 'r') {
        // with no letter chosen R opens a litter of the piece; ⇧R is the single roll
        const kind = i === null && !e.shiftKey ? letteringKind(s.comp) : 'tirada'
        if (typeof kind !== 'string') return enter(kind)
        return s.edit(i === null ? 'Nueva semilla' : `Otra semilla: letra ${i + 1}`, (c) => (i === null ? { ...c, seed: newSeed() } : setLetter(c, i, { seed: newSeed() })))
      }
      if (i === null) return
      if (e.key === '[' || e.key === ']') return useLettering.setState({ selected: Math.max(0, Math.min(shownChars(s.comp).length - 1, i + (e.key === ']' ? 1 : -1))) })
      if (e.key === 'Backspace' || e.key === 'Delete') return s.edit(`Restablecer letra ${i + 1}`, (c) => setLetter(c, i, null))
      const arrows: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
      const a = arrows[e.key]
      if (!a) return
      e.preventDefault()
      const step = e.shiftKey ? 0.1 : 0.01
      const o = s.comp.letters[i] ?? {}
      s.edit(`Mover letra ${i + 1}`, (c) => setLetter(c, i, { dx: Math.max(-3, Math.min(3, +((o.dx ?? 0) + a[0] * step).toFixed(3))), dy: Math.max(-3, Math.min(3, +((o.dy ?? 0) + a[1] * step).toFixed(3))) }))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

/** Beside Accept, always in view: what accepting a proposal for a piece replaces. */
export const AcceptNote = ({ id }: { id: string }) => <span id={id}>Al aceptar se reemplaza la pieza entera, también lo que cambiaste después de esta propuesta.</span>

/** Work on a piece that a window left unsaved: it waits here for an answer. The open piece's first, one at a time. */
const LeftFlag = () => {
  const left = useLettering((s) => s.left.find((x) => x.project === s.projectId && x.comp.name === s.comp?.name) ?? s.left[0])
  const inMemory = useInMemory(left)
  if (!left) return null
  return (
    <div className="proposal-flag" role="status">
      {inMemory
        ? <span className="grow">«{left.comp.name}» tiene cambios que no llegaron a guardarse ({hour(left.at)}). Este navegador no pudo guardar una copia: si cierras o recargas la página, se pierden.</span>
        : <span className="grow">«{left.comp.name}» tiene cambios que no llegaron a guardarse ({hour(left.at)}). Hay una copia en este navegador.</span>}
      <button className="btn sm" onClick={() => void discardLeft(left)}>Descartar</button>
      <button className="btn sm primary" onClick={() => void recoverLeft(left)}>Recuperar</button>
    </div>
  )
}

/** The file of the piece on the table broke while it was open: the piece stays, and nothing of it is saved until it is recovered. */
const ShutFlag = () => {
  const list = useLettering((s) => s.list), name = useLettering((s) => s.comp?.name), project = useStore((s) => s.project.id)
  const broken = brokenPieces(project, list).find((b) => b.piece === name)
  return broken && (
    <div className="proposal-flag" role="alert">
      <span className="grow">{broken.trouble.why} Lo que tienes en pantalla sigue aquí.</span>
      <button className="btn sm primary" onClick={() => askRepair(broken)}>{wayOf(broken.trouble)}</button>
    </div>
  )
}

export const Lettering = () => {
  const projectId = useStore((s) => s.project.id)
  const server = useStore((s) => s.server)
  const comp = useViewComposition()
  const conflict = useLettering((s) => s.conflict)
  const pid = useLettering((s) => s.previewProposal)
  const prop = useLettering((s) => s.proposals.find((p) => p.id === s.previewProposal))
  const readOnly = useStore((s) => s.readOnly)
  const noteId = useLettering((s) => prop && acceptNoteId(prop, s))
  const booted = useStore((s) => s.booted)
  const working = useLettering((s) => s.comp)
  const criadero = useCriadero((s) => s.open === 'lettering')
  useEffect(() => void (booted && loadLettering(projectId)), [projectId, server, booted])
  const composeWith = useLettering((s) => s.composeWith)
  useKeys()
  if (!comp || composeWith) return <><KeepKeyboard /><LeftFlag /><Empty key={composeWith} /></>
  return (
    <>
      <KeepKeyboard />
      <LeftFlag />
      <ShutFlag />
      {conflict && (
        <div className="proposal-flag" role="alert">
          <span className="grow">El servidor tiene la rev {conflict.rev} de “{conflict.name}”, que no incluye tus últimos cambios.</span>
          <button className="btn sm" onClick={() => resolveLetteringConflict('theirs')}>Usar la del servidor</button>
          <button className="btn sm primary" onClick={() => resolveLetteringConflict('mine')}>Mantener la mía</button>
        </div>
      )}
      {pid && (
        <div className="proposal-flag" role="status">
          <span className="grow">Propuesta de lettering de {prop?.author ?? 'un agente'}: {prop?.title ?? 'sin título'}{noteId && <><br /><AcceptNote id={noteId} /></>}</span>
          <button className="btn sm" onClick={() => useLettering.setState({ previewProposal: null })}>Salir</button>
          <button className="btn sm" disabled={readOnly} onClick={() => void rejectLetteringProposal(pid)}>Rechazar</button>
          <button className="btn sm ai" disabled={readOnly} aria-describedby={noteId} onClick={() => void acceptLetteringProposal(pid)}>Aceptar</button>
        </div>
      )}
      {criadero && !pid && working ? <Brood comp={working} /> : <LetteringView comp={comp} />}
    </>
  )
}

const Brood = ({ comp }: { comp: Composition }) => {
  // a typeface may leave the lab, or change, with a litter open: the kind reads both of these
  const projects = useStore((s) => s.projects), project = useStore((s) => s.project)
  const kind = useMemo(() => letteringKind(comp), [comp, projects, project])
  if (typeof kind !== 'string') return <Criadero kind={kind} />
  return (
    <div className="stage-pad lt-empty">
      <h3>Criadero</h3>
      <p className="muted">{kind}</p>
      <button className="btn" onClick={closeCriadero}>Volver al lienzo</button>
    </div>
  )
}

/** Bar shows the stage's timings. */
export const LetteringView = ({ comp }: { comp: Composition }) => {
  const [stats, setStats] = useState<Stats>({ heavy: 'idle' })
  const stage = useLettering((s) => s.stage)
  const missing = stage ? missingChars(stage) : []
  return (
    <>
      {/* with the other strips, above the bar: right below it the note of its field shows */}
      {missing.length > 0 && (
        <div className="lt-missing" role="status">Sin dibujo todavía: <b>{missing.join(' ')}</b> · No aparecen en la pieza ni al exportarla.</div>
      )}
      <Bar comp={comp} localMs={stats.ms} heavy={stats.heavy} />
      <Stage comp={comp} onStats={setStats} />
    </>
  )
}
