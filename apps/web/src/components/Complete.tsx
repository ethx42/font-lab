import { memo, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { create } from 'zustand'
import type { GlyphCategory, Project } from '@lab/engine'
import { completed, drawnNames, FIRST, lackingFirst, movesKnobs, type Completion } from '../lib/complete'
import type { CompleteReply } from '../lib/complete.worker'
import { setTool, undoable } from '../lib/drawing'
import { glyphDef, glyphSet, type FontView } from '../lib/engine'
import { useFontAt } from '../lib/hooks'
import { useStore } from '../lib/store'
import { CATEGORY_LABEL, CATEGORY_ORDER, useReveal } from './GlyphRail'
import { FontDefs, TextLine } from './EngineText'

const useOpen = create<{ open: boolean }>()(() => ({ open: false }))
export const openComplete = () => useOpen.setState({ open: true })
const draw = (name: string) => (useOpen.setState({ open: false }), useStore.setState({ glyph: name, mode: 'glyph' }), setTool('pluma'))

/** The four letters to draw first, and which are still to be drawn. */
export const FirstLetters = ({ project }: { project: Project }) => {
  const lacking = useMemo(() => lackingFirst(project), [project])
  if (!lacking.length) return null
  return (
    <span className="first-letters" title="De ellas salen los trazos, las curvas y las alturas de las demás">
      <span className="muted">Dibuja primero</span>
      {FIRST.map((n) => (lacking.includes(n) ? <button key={n} className="btn sm" onClick={() => draw(n)} title={`Dibujar «${n}»`}>{n}</button> : <span key={n} className="done" title="Ya la dibujaste">{n} ✓</span>))}
    </span>
  )
}

const useCompletion = (project: Project | null) => {
  const [reply, setReply] = useState<CompleteReply | null>(null)
  useEffect(() => {
    if (!project) return
    const worker = new Worker(new URL('../lib/complete.worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = ({ data }: MessageEvent<CompleteReply>) => (setReply(data), worker.terminate())
    worker.onerror = (e) => (e.preventDefault(), setReply({ error: e.message || 'No se pudo completar' }))
    worker.postMessage(project)
    return () => worker.terminate()
  }, [project])
  return reply
}

type How = 'dibujada' | 'partes' | 'perillas'
const HOW: Record<How, [string, string]> = { dibujada: ['dibujada', 'Ya tiene dibujo propio: no cambia'], partes: ['de partes', 'Hecha con piezas de tus letras'], perillas: ['de perillas', 'La dibujan las perillas, ajustadas a tus letras'] }
const around = (c?: GlyphCategory): [string, string] => (c === 'upper' ? ['H', 'O'] : c === 'figure' ? ['one', 'zero'] : ['n', 'o'])

/** The letter between two of its family, which stay in the background. */
const InContext = memo(function InContext({ font, name }: { font: FontView; name: string }) {
  const [l, r] = around(glyphDef(name, font.project)?.category), { asc, desc } = font.metrics
  let x = 0
  const row = [l, name, r].flatMap((n, i, all) => {
    const g = font.glyph(n)
    if (!g) return []
    const at = x + (i && font.glyph(all[i - 1]) ? font.kern(all[i - 1], n) : 0)
    x = at + g.advance
    return [<path key={i} className={i === 1 ? 'it' : undefined} d={g.d} transform={`translate(${at} 0) scale(1 -1)`} />]
  })
  return <svg viewBox={`0 ${-asc - 40} ${Math.max(x, 1)} ${asc - desc + 80}`} aria-hidden="true">{row}</svg>
})

type TileProps = { font: FontView; name: string; how: How; why?: string; ready: boolean; on?: boolean; onToggle?: (name: string) => void }
const Tile = memo(function Tile({ font, name, how, why, ready, on, onToggle }: TileProps) {
  return (
    <label className="tile" data-how={how} data-off={onToggle && !on}>
      {ready ? <InContext font={font} name={name} /> : <span className="skel" />}
      <span className="tile-h">{onToggle && <input type="checkbox" checked={on} onChange={() => onToggle(name)} />}<b>{name}</b><em title={HOW[how][1]}>{HOW[how][0]}</em></span>
      {why && <small title={why}>{why}</small>}
    </label>
  )
})

const Review = ({ project, completion, onClose }: { project: Project; completion: Completion; onClose: () => void }) => {
  const [off, setOff] = useState<ReadonlySet<string>>(new Set()), location = useStore((s) => s.location), masters = project.masters
  const whole = useMemo(() => completed(project, completion), [project, completion]), font = useFontAt('completar', whole, location)
  const picked = useMemo(() => completion.letters.filter((l) => !off.has(l.name)).map((l) => l.name), [completion, off]), later = useDeferredValue(picked)
  const some = useMemo(() => completed(project, completion, later), [project, completion, later]), chosen = useFontAt('completar-elegidas', some, location)
  const mine = useMemo(() => drawnNames(project), [project])
  const groups = useMemo(() => CATEGORY_ORDER.map((cat) => ({ cat, letters: completion.letters.filter((l) => glyphDef(l.name, project)?.category === cat) })).filter((g) => g.letters.length), [completion, project])
  const order = useMemo(() => [...mine, ...groups.flatMap((g) => g.letters.map((l) => l.name))], [mine, groups]), real = useReveal(font, order)
  const toggle = useMemo(() => (name: string) => setOff((s) => { const next = new Set(s); return next.delete(name) || next.add(name), next }), [])
  // knob letters that are already in the font are only fitted again
  const added = useMemo(() => { const { has } = glyphSet(project); return picked.filter((n) => !has.has(n)).length }, [project, picked]), letters = (n: number) => (n === 1 ? '1 letra' : `${n} letras`)
  const set = (names: string[], on: boolean) => setOff((s) => new Set(on ? [...s].filter((n) => !names.includes(n)) : [...s, ...names]))
  const apply = () => {
    useStore.getState().edit(`Completar el alfabeto: ${letters(picked.length)}`, (p) => completed(p, completion, picked))
    undoable(`${added ? `${letters(added)} más en la fuente` : `${letters(picked.length)} al día`}. Las que tienen dibujo propio no cambiaron.`)
    onClose()
  }
  const count = (how: string) => completion.letters.filter((l) => l.how === how && !off.has(l.name)).length, word = 'Hamburgefonstiv'
  let i = 0
  return (
    <>
      <div className="complete-word">
        <span><FontDefs font={chosen} text={word} /><TextLine font={chosen} text={word} size={52} missing="box" /></span>
        {masters.length > 1 && (
          <div className="seg" role="group" aria-label="Peso en que se revisan">
            {masters.map((m) => <button key={m.id} aria-pressed={Object.entries(m.location).every(([k, v]) => location[k] === v)} onClick={() => useStore.setState({ location: { ...location, ...m.location } })}>{m.name}</button>)}
          </div>
        )}
      </div>
      <div className="complete-body">
        <section>
          <h3>Con dibujo propio <span className="muted">no cambian</span></h3>
          <div className="tiles">{mine.map((n) => <Tile key={n} font={font} name={n} how="dibujada" ready={real(i++, n)} />)}</div>
        </section>
        {groups.map(({ cat, letters }) => {
          const names = letters.map((l) => l.name), some = names.some((n) => !off.has(n))
          return (
            <section key={cat}>
              <h3>{CATEGORY_LABEL[cat] ?? cat} <span className="muted">{names.filter((n) => !off.has(n)).length} de {names.length}</span><button className="btn sm ghost" onClick={() => set(names, !some)}>{some ? 'Quitar todas' : 'Marcar todas'}</button></h3>
              <div className="tiles">{letters.map((l) => <Tile key={l.name} font={font} name={l.name} how={l.how} why={l.why} ready={real(i++, l.name)} on={!off.has(l.name)} onToggle={toggle} />)}</div>
            </section>
          )
        })}
      </div>
      <div className="starts-foot">
        <span className="grow muted">{count('partes')} de partes · {count('perillas')} de perillas{added < picked.length ? ` · ${picked.length - added} ya están en la fuente y solo se ajustan` : ''}.{movesKnobs(project, completion, picked) ? ' También ajusta las perillas de la familia a tus letras.' : ''}</span>
        <button className="btn" onClick={onClose}>Cancelar</button>
        <button className="btn primary" disabled={!picked.length} onClick={apply}>{added === picked.length ? `Añadir ${letters(added)}` : `Aplicar a ${letters(picked.length)}`}</button>
      </div>
    </>
  )
}

const Waiting = () => (
  <div className="complete-body" aria-busy="true">
    <p className="muted">Midiendo tus letras y armando las que faltan. Tarda unos segundos.</p>
    <div className="tiles">{Array.from({ length: 18 }, (_, i) => <span key={i} className="tile"><span className="skel" /></span>)}</div>
  </div>
)

/** The rest of the alphabet from the drawn letters, looked at before it lands: the designer's own action, one step to undo. */
const Dialog = () => {
  const ref = useRef<HTMLDialogElement>(null), [project] = useState(() => useStore.getState().project), some = useMemo(() => drawnNames(project).length > 0, [project])
  const reply = useCompletion(some ? project : null), close = () => ref.current?.close()
  // focus rests on the dialog: the first button would leave it
  useEffect(() => { ref.current?.showModal(); ref.current?.focus() }, [])
  return (
    <dialog ref={ref} tabIndex={-1} className="fitness complete" aria-label="Completar alfabeto" onClose={() => useOpen.setState({ open: false })} onKeyDown={(e) => e.stopPropagation()} onClick={(e) => e.target === ref.current && close()}>
      <div className="panel-h"><span className="grow">Completar alfabeto</span><FirstLetters project={project} /><button className="btn sm ghost" onClick={close}>Cerrar</button></div>
      {!some ? <div className="complete-body"><p>El resto del alfabeto sale de las letras que dibujes: sus trazos, sus curvas y sus alturas. Dibuja al menos una; con n, o, H y O el resultado se parece mucho más.</p></div>
        : !reply ? <Waiting />
          : 'error' in reply ? <div className="complete-body"><p className="fit-error" role="alert">No se pudo completar: {reply.error}</p></div>
            : reply.completion.letters.length ? <Review project={project} completion={reply.completion} onClose={close} />
              : <div className="complete-body"><p>Ya están todas las letras: no queda ninguna por completar.</p></div>}
    </dialog>
  )
}
export const Complete = () => (useOpen((s) => s.open) ? <Dialog /> : null)
