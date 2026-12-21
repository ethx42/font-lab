import { useEffect, useMemo, useReducer, useState, type ReactNode } from 'react'
import { hash } from '@lab/lettering'
import { useStore } from '../lib/store'
import { inField } from '../lib/nav'
import { useBlobUrl } from '../lib/hooks'
import { LEVELS, LITTER_SIZE, advanceLitter, breed, breedFrom, clearPicks, closeCriadero, go, litterOf, pick, pickedSlots, reroll, saveCriadero, setLevel, stepLevel, syncCriadero, toggleLock, useCriadero, type Box, type Drawn, type Kind, type Pt } from '../lib/criadero'
import * as Ic from '../components/Icons'

type Ref = { frame: Box; pins: [Pt, Pt] }
/** Rendered tiles by (piece, genome): going back a generation or two re-renders nothing. ~300 KB each. */
const tiles = new Map<string, Drawn>()
/** Tiles a worker is drawing: a litter that changes meanwhile does not ask for them again. */
const flying = new Set<string>()
/** Tiles that failed once: a worker that breaks or is replaced fails every tile it held, so a failure is drawn again once. */
const failed = new Set<string>()
const remember = (k: string, v: Drawn) => {
  tiles.delete(k)
  tiles.set(k, v)
  if (tiles.size > 40) tiles.delete(tiles.keys().next().value!)
}

/**
 * The part of a tile to show. With pins, the parent's frame mapped onto this tile's: compose fits each piece to the canvas, so an
 * ornament that moves the bounding box rescales the whole word; aligned, a tile shows only its own change.
 */
const framed = ({ svg, frame, pins }: Extract<Drawn, { svg: string }>, ref: Ref | null) => {
  const size = (a: Pt, b: Pt) => Math.hypot(b.x - a.x, b.y - a.y)
  const own = pins && ref, d = own ? size(...pins) : 0, k = own && d > 1 ? size(...ref.pins) / d : 1
  const f = own ? ref.frame : frame, [a, b] = own ? [pins[0], ref.pins[0]] : [{ x: 0, y: 0 }, { x: 0, y: 0 }]
  const x = a.x + (f.x0 - b.x) / k, y = a.y + (f.y0 - b.y) / k, w = (f.x1 - f.x0) / k, h = (f.y1 - f.y0) / k
  const r = (v: number) => Math.round(v * 10) / 10
  return svg.replace(/^<svg ([^>]*?)width="[^"]*" height="[^"]*" viewBox="[^"]*"/, `<svg $1width="${r(w)}" height="${r(h)}" viewBox="${r(x)} ${r(y)} ${r(w)} ${r(h)}"`)
}

/** Columns that show a word of this shape largest in the stage: two for long words, three for short ones. */
const columnsFor = (n: number, aspect: number, w: number, h: number) =>
  [1, 2, 3, 4].reduce((best, c) => {
    const scale = (k: number) => Math.min(w / k / aspect, h / Math.ceil(n / k))
    return scale(c) > scale(best) * 1.05 ? c : best
  }, 3)

const useSize = () => {
  const [el, ref] = useState<HTMLDivElement | null>(null), [size, setSize] = useState({ w: 0, h: 0 })
  useEffect(() => {
    if (!el) return
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [el])
  return [ref, size] as const
}

const Tile = ({ n, out, parent, bg, pickedAs, caption, mark, saved, onPick, onBreed }: { n: number; out?: Drawn; parent: Ref | null; bg: string; pickedAs?: string; caption?: string; mark?: { text: string; title: string }; saved: boolean; onPick: (add: boolean) => void; onBreed: () => void }) => {
  const ok = out && 'svg' in out ? out : null
  const url = useBlobUrl(useMemo(() => ok && framed(ok, parent), [ok, parent]))
  return (
    <button className="cr-tile" style={{ background: bg }} aria-pressed={!!pickedAs} aria-label={`${caption ?? 'Cría'} ${n}`} onClick={(e) => onPick(e.shiftKey)} onDoubleClick={onBreed} title="Clic elige · ⇧clic añade un segundo padre · doble clic cría de esta">
      {url ? <img src={url} alt="" draggable={false} /> : out && 'error' in out ? <span className="cr-err">{out.error}</span> : <span className="skel" />}
      <span className="kbd cr-n">{n}</span>
      {pickedAs && <span className="cr-pick">{pickedAs}</span>}
      {(caption || saved) && <span className="cr-cap">{[caption, saved && 'Propuesta'].filter(Boolean).join(' · ')}</span>}
      {mark && <span className="cr-mark" title={mark.title}>{mark.text}</span>}
    </button>
  )
}

const useCriaderoKeys = () =>
  useEffect(() => {
    // capture phase: digits, R, ⌫ and ⌘Z mean Criadero here, not modes, reseeding or the piece's undo
    const onKey = (e: KeyboardEvent) => {
      const st = useStore.getState()
      if (inField(document.activeElement) || st.paletteOpen || st.helpOpen || e.altKey) return
      const mod = e.metaKey || e.ctrlKey
      const digit = /^Digit([1-9])$/.exec(e.code)?.[1]
      const { at, gens } = useCriadero.getState()
      let handled = true
      if (mod) {
        if (e.key.toLowerCase() === 'z') go(e.shiftKey ? at + 1 : at - 1)
        else handled = false
      } else if (digit) pick(+digit - 1, e.shiftKey)
      else if (e.key === 'Enter') breed()
      else if (e.key === 'Backspace') go(at - 1)
      else if (e.key.toLowerCase() === 'r') reroll()
      else if (e.key === '-') stepLevel(-1)
      else if (e.key === '+' || e.key === '=') stepLevel(1)
      else if (e.key === 'Escape') gens[at].picks.length ? clearPicks() : closeCriadero()
      else handled = false
      if (handled) e.preventDefault(), e.stopImmediatePropagation()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [])

/** `next` is the kind of the open piece; the session's own is the one its genomes belong to, until it syncs. `tools`: the host's own
 * controls, in the bar. */
export const Criadero = ({ kind: next, tools }: { kind: Kind<any>; tools?: ReactNode }) => {
  const { kind, gens, at, saving, saved } = useCriadero()
  const server = useStore((s) => s.server)
  const readOnly = useStore((s) => s.readOnly)
  useCriaderoKeys()
  useEffect(() => syncCriadero(next), [next])
  const gen = gens[at]
  const [, bump] = useReducer((x: number) => x + 1, 0)
  const { children, rejected, near, done, error } = litterOf({ kind, gens, at })
  const keys = children.map((c) => `${kind?.skin}:${hash(kind?.breed.key(c.genome) ?? '')}`)
  const first = tiles.get(keys[0])
  const parent = useMemo((): Ref | null => (first && 'svg' in first && first.pins ? { frame: first.frame, pins: first.pins } : null), [first])
  const [stage, size] = useSize()

  // one piece of work per task, each after a paint: skeletons first, then the parent, the litter and its tiles in order
  useEffect(() => {
    if (!kind) return
    let alive = true, raf = 0, t = 0, busy = 0
    const parallel = kind.parallel ?? 1
    const tick = () => {
      raf = requestAnimationFrame(() => {
        t = window.setTimeout(() => {
          if (!alive || busy >= parallel) return
          const i = keys.findIndex((k) => !tiles.has(k) && !flying.has(k)), k = keys[i]
          if (i < 0) return done ? undefined : kind.prepare?.() || advanceLitter() ? tick() : bump()
          const out = kind.draw(children[i].genome)
          if (!(out instanceof Promise)) return remember(k, out), bump(), tick()
          busy++
          flying.add(k)
          void out.catch((e): Drawn => ({ error: e instanceof Error ? e.message : String(e) })).then((r) => {
            busy--
            flying.delete(k)
            if ('error' in r && !failed.has(k)) failed.add(k)
            else failed.delete(k), remember(k, r)
            bump()
            if (alive) tick()
          })
          tick()
        }, 0)
      })
    }
    tick()
    return () => ((alive = false), cancelAnimationFrame(raf), clearTimeout(t))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keys.join('|'), done])

  if (!kind || !gen) return null

  const picks = pickedSlots(gen.picks, children)
  const n = (i: number) => `#${i + 1}`
  const slots = done ? children.length : LITTER_SIZE
  const f = first && 'svg' in first ? first.frame : null
  const cols = f && size.w ? columnsFor(slots, (f.x1 - f.x0) / Math.max(1, f.y1 - f.y0), size.w, size.h) : 3
  const why = [...rejected.map((r) => `${r.reason} ×${r.count}`), ...(near ? [`casi iguales ×${near}`] : [])].join(' · ')
  const short = error ? `No se pudo criar esta camada: ${error}` : done && children.length < LITTER_SIZE ? `Camada corta, sin relleno: ${why || 'no hay más crías'}. Prueba otra tirada u otra variación.` : ''
  const status = picks.length === 0 ? 'Elige la que más te guste: clic o 1–9. ⇧ añade una segunda para cruzarlas.'
    : picks.length === 1 ? `${n(picks[0])} elegida: ↵ cría una nueva camada de ella, o guárdala como propuesta.`
    : `${n(picks[0])} × ${n(picks[1])}: ↵ cruza las dos en una nueva camada.`
  const saveBlock = picks.length !== 1 ? 'Elige una sola para guardarla' : server !== 'online' ? 'Sin servidor: no se puede proponer' : readOnly ? 'Solo lectura' : ''
  const fix = !!kind.locks?.length && (
    <span className="ctl cr-locks" role="group" aria-label="Fijar">
      Fijar
      {kind.locks.map((l) => <button key={l.id} aria-pressed={gen.locks.includes(l.id)} onClick={() => toggleLock(l.id)} title={l.title}>{l.label}</button>)}
    </span>
  )
  return (
    <>
      <div className="subbar">
        <button className="btn sm" onClick={closeCriadero} title="Volver al lienzo (Esc)"><Ic.X /> Salir</button>
        <strong>Criadero</strong>
        <nav className="cr-crumbs" aria-label="Generaciones">
          {gens.map((g, k) => (
            <span key={k}>
              {k > 0 && <span className="sep">›</span>}
              <button aria-current={k === at ? 'step' : undefined} onClick={() => go(k)} title={k === 0 ? 'Generación 0: la pieza actual y sus crías' : `Generación ${k}: de G${k - 1} ${g.from.map(n).join(' × ')}`}>G{k}</button>
            </span>
          ))}
        </nav>
        <button className="btn sm" disabled={at === 0} onClick={() => go(at - 1)} title="Generación anterior (⌫ o ⌘Z)">Atrás</button>
        <span className="ctl">
          Variación
          <span className="seg" role="group" aria-label="Variación">
            {LEVELS.map((l) => (
              <button key={l.id} aria-pressed={gen.level === l.id} onClick={() => setLevel(l.id)} title={`${kind.levels[l.id]} (− / +)`}>{l.label}</button>
            ))}
          </span>
        </span>
        {!tools && fix}
        <button className="btn sm" onClick={reroll} title="Otra camada de los mismos padres (R)"><Ic.Dice /> Otra tirada</button>
        <div style={{ flex: 1 }} />
        <button className="btn primary" disabled={!picks.length} onClick={breed} title={picks.length === 2 ? 'Cruzar las dos elegidas (↵)' : 'Criar de la elegida (↵)'}>Nueva camada <span className="kbd">↵</span></button>
        <button className="btn" disabled={!!saveBlock || saving} onClick={() => void saveCriadero()} title={saveBlock || 'Crea una propuesta con este genoma; la aceptas o rechazas en Propuestas'}>
          {saving ? <span className="skel" style={{ width: 120, height: 10, display: 'inline-block' }} /> : <><Ic.Check /> Guardar como propuesta</>}
        </button>
      </div>
      {tools && <div className="subbar">{tools}{fix}</div>}
      <div className="subbar cr-note" role="status">
        <span>{status}</span>
        {kind.host === 'lettering' && <span className="muted">Vista rápida, sin filtros.</span>}
        {kind.notes?.map((x) => <span key={x.text} className={x.warn ? 'warn' : 'muted'}>{x.text}</span>)}
        {short && <span className="warn">{short}</span>}
        <div style={{ flex: 1 }} />
        {saved && <span>Guardada como propuesta <b className="code">{saved.id}</b> <button className="btn sm ghost" onClick={() => useCriadero.setState({ saved: null })} aria-label="Ocultar"><Ic.X /></button></span>}
      </div>
      <div className="cr-stage" ref={stage}>
        <div className="cr-grid" aria-busy={!done} style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${Math.max(1, Math.ceil(slots / cols))}, minmax(0, 1fr))` }}>
          {children.map((c, i) => (
            <Tile
              key={i}
              n={i + 1}
              out={tiles.get(keys[i])}
              parent={parent}
              bg={kind.background}
              pickedAs={picks.includes(i) ? (picks.length > 1 ? 'AB'[picks.indexOf(i)] : '✓') : undefined}
              caption={i === 0 ? (at > 0 ? (gen.parents.length > 1 ? 'Padre A' : 'Padre') : kind.rootLabel) : undefined}
              mark={kind.mark?.(c.genome)}
              saved={saved?.key === kind.breed.key(c.genome)}
              onPick={(add) => pick(i, add)}
              onBreed={() => breedFrom(i)}
            />
          ))}
          {Array.from({ length: slots - children.length }, (_, i) => <div key={`s${i}`} className="cr-tile" style={{ background: kind.background }} aria-hidden><span className="skel" /></div>)}
        </div>
      </div>
    </>
  )
}
