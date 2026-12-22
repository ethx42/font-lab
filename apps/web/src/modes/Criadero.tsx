import { useCallback, useEffect, useMemo, useReducer, useState, type ReactNode } from 'react'
import { hash } from '@lab/lettering'
import { useStore } from '../lib/store'
import { inField } from '../lib/nav'
import { useBlobUrl } from '../lib/hooks'
import { LEVELS, LITTER_SIZE, advanceLitter, applyCriadero, undoApplied, breed, breedFrom, clearPicks, closeCriadero, go, litterOf, pick, pickedSlots, reroll, saveCriadero, setLevel, stepLevel, syncCriadero, toggleLock, useCriadero, type Box, type Drawn, type Kind, type Pt } from '../lib/criadero'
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

type Shown = Extract<Drawn, { svg: string }>
/** A child and its parent in one frame, the union of both, at one scale: aligned on the parent's pins when both have them. */
const side = (child: Shown, parent: Shown): [string, string, number] => {
  const pinned = child.pins && parent.pins, cf = child.frame
  let k = 1, a = { x: 0, y: 0 }, b = { x: 0, y: 0 }
  if (pinned) {
    const size = ([p, q]: [Pt, Pt]) => Math.hypot(q.x - p.x, q.y - p.y), d = size(child.pins!)
    k = d > 1 ? size(parent.pins!) / d : 1
    a = child.pins![0]
    b = parent.pins![0]
  }
  // the child's frame where the parent's tile is
  const to = (x: number, y: number) => ({ x: b.x + (x - a.x) * k, y: b.y + (y - a.y) * k }), p0 = to(cf.x0, cf.y0), p1 = to(cf.x1, cf.y1), pf = parent.frame
  const both: Box = { x0: Math.min(pf.x0, p0.x), y0: Math.min(pf.y0, p0.y), x1: Math.max(pf.x1, p1.x), y1: Math.max(pf.y1, p1.y) }
  const aspect = (both.x1 - both.x0) / Math.max(1, both.y1 - both.y0)
  if (!pinned) return [framed({ ...child, frame: both }, null), framed({ ...parent, frame: both }, null), aspect]
  const ref = { frame: both, pins: parent.pins! }
  return [framed(child, ref), framed(parent, ref), aspect]
}

/** One child large next to its parent (or in its place, to flip between them), at the same scale. */
const Compare = ({ n, child, parent, bg, parentLabel, onClose, onStep }: { n: number; child?: Drawn; parent?: Drawn; bg: string; parentLabel: string; onClose: () => void; onStep: (d: 1 | -1) => void }) => {
  const [flip, setFlip] = useState(false), [showParent, setShowParent] = useState(false)
  const ok = child && 'svg' in child && parent && 'svg' in parent ? side(child, parent) : null
  const [kid, dad] = [useBlobUrl(ok?.[0] ?? null), useBlobUrl(ok?.[1] ?? null)]
  // one above the other when that shows them larger (a wide word in a narrow stage)
  const [body, size] = useSize(), aspect = ok?.[2] ?? 1.6
  const stacked = size.w > 0 && Math.min(size.w / aspect, size.h / 2) > Math.min(size.w / 2 / aspect, size.h)
  useEffect(() => {
    // while open it takes every key but Tab and the browser's own: digits, ↵, ⌫ or ⌘Z must not reach the modes or the piece
    const onKey = (e: KeyboardEvent) => {
      if (inField(document.activeElement) || e.key === 'Tab') return
      const k = e.key.toLowerCase(), mod = e.metaKey || e.ctrlKey || e.altKey
      if (mod && k !== 'z') return
      if (!mod) {
        if (e.key === 'Escape' || e.key === ' ') onClose()
        else if (k === 'v') setFlip((x) => !x)
        else if (k === 'a') setFlip(true), setShowParent((x) => !x)
        else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') onStep(e.key === 'ArrowRight' ? 1 : -1)
      }
      e.preventDefault()
      e.stopImmediatePropagation()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [onClose, onStep])
  const pane = (url: string | null, label: string, onClick?: () => void) => (
    <figure className="cr-ab-pane" style={{ background: bg }} onClick={onClick}>
      {url ? <img src={url} alt={label} draggable={false} /> : <span className="skel" />}
      <figcaption>{label}</figcaption>
    </figure>
  )
  return (
    <div className="cr-ab" role="dialog" aria-modal="true" aria-label={`Cría #${n} junto a su padre`}>
      <div className="subbar">
        <strong>#{n} junto a {parentLabel.toLowerCase()}</strong>
        <span className="seg" role="group" aria-label="Vista">
          <button aria-pressed={!flip} onClick={() => setFlip(false)} title="Las dos a la vez, a la misma escala (V)">Las dos</button>
          <button aria-pressed={flip} onClick={() => setFlip(true)} title="Una en el sitio de la otra: A cambia entre las dos (V)">Alternar</button>
        </span>
        {flip && <button className="btn sm" onClick={() => setShowParent((x) => !x)} title="Cambiar entre la cría y su padre (A)">{showParent ? `Viendo: ${parentLabel}` : `Viendo: #${n}`} <span className="kbd">A</span></button>}
        <div style={{ flex: 1 }} />
        <span className="muted">← → otra cría</span>
        <button className="btn sm" onClick={onClose} title="Cerrar (Esc o espacio)"><Ic.X /> Cerrar</button>
      </div>
      <div className="cr-ab-body" data-flip={flip} data-stacked={stacked} ref={body}>
        {flip ? pane(showParent ? dad : kid, showParent ? parentLabel : `#${n}`, () => setShowParent((x) => !x)) : <>{pane(dad, parentLabel)}{pane(kid, `#${n}`)}</>}
      </div>
    </div>
  )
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

const Tile = ({ n, out, parent, bg, pickedAs, caption, mark, saved, onPick, onBreed, onLook, onHover }: { n: number; out?: Drawn; parent: Ref | null; bg: string; pickedAs?: string; caption?: string; mark?: { text: string; title: string }; saved: boolean; onPick: (add: boolean) => void; onBreed: () => void; onLook?: () => void; onHover: (on: boolean) => void }) => {
  const ok = out && 'svg' in out ? out : null
  const url = useBlobUrl(useMemo(() => ok && framed(ok, parent), [ok, parent]))
  return (
    <div className="cr-cell" onMouseEnter={() => onHover(true)} onMouseLeave={() => onHover(false)}>
      <button className="cr-tile" style={{ background: bg }} aria-pressed={!!pickedAs} aria-label={`${caption ?? 'Cría'} ${n}`} onClick={(e) => onPick(e.shiftKey)} onDoubleClick={onBreed} title="Clic elige · ⇧clic añade un segundo padre · doble clic cría de esta · espacio la amplía junto a su padre">
        {url ? <img src={url} alt="" draggable={false} /> : out && 'error' in out ? <span className="cr-err">{out.error}</span> : <span className="skel" />}
        <span className="kbd cr-n">{n}</span>
        {pickedAs && <span className="cr-pick">{pickedAs}</span>}
        {(caption || saved) && <span className="cr-cap">{[caption, saved && 'Propuesta'].filter(Boolean).join(' · ')}</span>}
        {mark && <span className="cr-mark" title={mark.title}>{mark.text}</span>}
      </button>
      {onLook && ok && <button className="btn sm ghost cr-zoom" onClick={onLook} aria-label={`Ampliar la ${n} junto a su padre`} title="Ampliar junto a su padre (espacio)"><Ic.Search /></button>}
    </div>
  )
}

const useCriaderoKeys = (look: () => void, paused: boolean) =>
  useEffect(() => {
    if (paused) return
    // capture phase: digits, R, ⌫ and ⌘Z mean Criadero here, not modes, reseeding or the piece's undo
    const onKey = (e: KeyboardEvent) => {
      const st = useStore.getState()
      if (inField(document.activeElement) || st.paletteOpen || st.helpOpen || e.altKey) return
      const mod = e.metaKey || e.ctrlKey
      const digit = /^Digit([1-9])$/.exec(e.code)?.[1]
      const { at, gens } = useCriadero.getState()
      let handled = true
      if (mod) {
        // ⌘Z steps back a generation; in the first, it takes back a child just applied
        if (e.key.toLowerCase() === 'z') e.shiftKey ? go(at + 1) : undoApplied() || go(at - 1)
        else handled = false
      } else if (digit) pick(+digit - 1, e.shiftKey)
      else if (e.key === 'Enter') breed()
      else if (e.key === 'Backspace') go(at - 1)
      else if (e.key.toLowerCase() === 'r') reroll()
      else if (e.key === '-') stepLevel(-1)
      else if (e.key === '+' || e.key === '=') stepLevel(1)
      else if (e.key === 'Escape') gens[at].picks.length ? clearPicks() : closeCriadero()
      else if (e.key === ' ') look()
      else handled = false
      if (handled) e.preventDefault(), e.stopImmediatePropagation()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [look, paused])

/** `next` is the kind of the open piece; the session's own is the one its genomes belong to, until it syncs. `tools`: the host's own
 * controls, in the bar. */
export const Criadero = ({ kind: next, tools }: { kind: Kind<any>; tools?: ReactNode }) => {
  const { kind, gens, at, saving, saved } = useCriadero()
  const server = useStore((s) => s.server)
  const readOnly = useStore((s) => s.readOnly)
  const [hover, setHover] = useState<number | null>(null), [looking, setLooking] = useState<number | null>(null)
  useEffect(() => syncCriadero(next), [next])
  const gen = gens[at]
  const [, bump] = useReducer((x: number) => x + 1, 0)
  const { children, rejected, near, done, error } = litterOf({ kind, gens, at })
  // the overlay's own keys take over while it is open
  const look = useCallback(() => {
    const s = useCriadero.getState(), kids = litterOf(s).children, slots = s.gens[s.at] ? pickedSlots(s.gens[s.at].picks, kids) : []
    const i = hover ?? (slots.length === 1 ? slots[0] : null)
    if (i !== null && i > 0 && i < kids.length) setLooking(i)
  }, [hover])
  useCriaderoKeys(look, looking !== null)
  useEffect(() => setLooking(null), [at, gen?.seed, gen?.level])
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
          if (i < 0) return done ? undefined : advanceLitter() ? tick() : bump()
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
  const status = picks.length === 0 ? 'Elige la que más te guste: clic o 1–9. ⇧ añade una segunda para cruzarlas. Espacio amplía la que señalas junto a su padre.'
    : picks.length === 1 ? `${n(picks[0])} elegida: ↵ cría una nueva camada de ella${kind?.apply ? ', o aplícala a la pieza (se puede deshacer)' : ', o guárdala como propuesta'}.`
    : `${n(picks[0])} × ${n(picks[1])}: ↵ cruza las dos en una nueva camada.`
  const saveBlock = picks.length !== 1 ? 'Elige una sola para guardarla' : server !== 'online' ? 'Sin servidor: no se puede proponer' : readOnly ? 'Solo lectura' : ''
  const applyBlock = picks.length !== 1 ? 'Elige una sola para aplicarla' : readOnly ? 'Solo lectura' : ''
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
        <button className="btn sm" onClick={reroll} title="Otra camada de los mismos padres (R)"><Ic.Dice /> Nueva tirada</button>
        <div style={{ flex: 1 }} />
        <button className="btn primary" disabled={!picks.length} onClick={breed} title={picks.length === 2 ? 'Cruzar las dos elegidas (↵)' : 'Criar de la elegida (↵)'}>Nueva camada <span className="kbd">↵</span></button>
        {kind.apply && (
          <button className="btn" disabled={!!applyBlock} onClick={applyCriadero} title={applyBlock || 'Cambia la pieza por la elegida en un solo paso: «Deshacer» en el aviso, o ⌘Z, la devuelve con esta camada'}><Ic.Check /> Aplicar</button>
        )}
        <button className="btn" disabled={!!saveBlock || saving} onClick={() => void saveCriadero()} title={saveBlock || 'Crea una propuesta con la elegida; la aceptas o rechazas en Propuestas'}>
          {saving ? <span className="skel" style={{ width: 120, height: 10, display: 'inline-block' }} /> : kind.apply ? 'Proponer' : <><Ic.Check /> Guardar como propuesta</>}
        </button>
      </div>
      {tools && <div className="subbar">{tools}{fix}</div>}
      <div className="subbar cr-note" role="status">
        <span>{status}</span>
        {kind.host === 'lettering' && <span className="muted">Vista rápida: sin el acabado completo.</span>}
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
              onLook={i > 0 ? () => setLooking(i) : undefined}
              onHover={(on) => setHover((h) => (on ? i : h === i ? null : h))}
            />
          ))}
          {Array.from({ length: slots - children.length }, (_, i) => <div key={`s${i}`} className="cr-tile" style={{ background: kind.background }} aria-hidden><span className="skel" /></div>)}
        </div>
        {looking !== null && looking < children.length && (
          <Compare
            n={looking + 1}
            child={tiles.get(keys[looking])}
            parent={first}
            bg={kind.background}
            parentLabel={at > 0 ? (gen.parents.length > 1 ? 'Padre A' : 'Padre') : kind.rootLabel}
            onClose={() => setLooking(null)}
            onStep={(d) => setLooking((x) => (x === null ? x : ((x - 1 + d + children.length - 1) % (children.length - 1)) + 1))}
          />
        )}
      </div>
    </>
  )
}
