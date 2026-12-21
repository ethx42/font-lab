import { useEffect, useMemo, useReducer } from 'react'
import { CPPN_AMOUNT, VARIATION, hash, organicSource, tileComposition, type Composition, type Scene } from '@lab/lettering'
import { useStore } from '../lib/store'
import { inField } from '../lib/nav'
import { useBlobUrl } from '../lib/hooks'
import { renderLocal } from '../lib/lettering'
import { LEVELS, breed, breedFrom, clearPicks, closeCriadero, go, litterOf, pick, reroll, saveCriadero, setLevel, stepLevel, syncCriadero, useCriadero } from '../lib/criadero'
import * as Ic from '../components/Icons'

type Box = { x0: number; y0: number; x1: number; y1: number }
type Pt = { x: number; y: number }
/** a, b: centres of the first and last letter (the frame tiles are aligned on) */
type Out = { svg: string; box: Box; a: Pt; b: Pt } | { error: string }
type Ref = { frame: Box; a: Pt; b: Pt }
/** Rendered tiles by (piece, genome): going back a generation or two re-renders nothing. ~300 KB each. */
const tiles = new Map<string, Out>()
const remember = (k: string, v: Out) => {
  tiles.delete(k)
  tiles.set(k, v)
  if (tiles.size > 40) tiles.delete(tiles.keys().next().value!)
}

/** Where the ink is (the canvas fit leaves room the tiles need for detail). */
const inkBox = (scene: Scene): Box => {
  const b = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity }
  const grow = (x: number, y: number, r = 0) => ((b.x0 = Math.min(b.x0, x - r)), (b.y0 = Math.min(b.y0, y - r)), (b.x1 = Math.max(b.x1, x + r)), (b.y1 = Math.max(b.y1, y + r)))
  for (const r of scene.ribbons) r.pts.forEach((p, i) => grow(p.x, p.y, r.hw[i]))
  for (const bl of scene.blobs) for (const p of bl.poly) grow(p.x, p.y)
  return b.x0 < b.x1 ? b : { x0: 0, y0: 0, x1: scene.width, y1: scene.height }
}
/**
 * The parent's frame, mapped onto this tile's letters: compose fits each piece to the canvas, so an ornament that moves
 * the bounding box rescales the whole word; aligned, a tile shows only its own change (as scripts/lettering-cppn.ts `align`).
 */
const framed = (svg: string, o: { a: Pt; b: Pt }, ref: Ref) => {
  const d = Math.hypot(o.b.x - o.a.x, o.b.y - o.a.y), k = d > 1 ? Math.hypot(ref.b.x - ref.a.x, ref.b.y - ref.a.y) / d : 1
  const f = ref.frame, x = o.a.x + (f.x0 - ref.a.x) / k, y = o.a.y + (f.y0 - ref.a.y) / k, w = (f.x1 - f.x0) / k, h = (f.y1 - f.y0) / k
  const r = (v: number) => Math.round(v * 10) / 10
  return svg.replace(/^<svg ([^>]*?)width="[^"]*" height="[^"]*" viewBox="[^"]*"/, `<svg $1width="${r(w)}" height="${r(h)}" viewBox="${r(x)} ${r(y)} ${r(w)} ${r(h)}"`)
}

const Tile = ({ n, out, refFrame, bg, pickedAs, caption, saved, onPick, onBreed }: { n: number; out?: Out; refFrame: Ref | null; bg: string; pickedAs?: string; caption?: string; saved: boolean; onPick: (add: boolean) => void; onBreed: () => void }) => {
  const ok = out && 'svg' in out ? out : null
  const svg = ok?.svg ?? null
  const url = useBlobUrl(useMemo(() => (ok && refFrame ? framed(ok.svg, ok, refFrame) : svg), [ok, svg, refFrame]))
  return (
    <button className="cr-tile" style={{ background: bg }} aria-pressed={!!pickedAs} aria-label={`${caption ?? 'Cría'} ${n}`} onClick={(e) => onPick(e.shiftKey)} onDoubleClick={onBreed} title="Clic elige · ⇧clic añade un segundo padre · doble clic cría de esta">
      {svg && url ? <img src={url} alt="" draggable={false} /> : out && 'error' in out ? <span className="cr-err">{out.error}</span> : <span className="skel" />}
      <span className="kbd cr-n">{n}</span>
      {pickedAs && <span className="cr-pick">{pickedAs}</span>}
      {(caption || saved) && <span className="cr-cap">{[caption, saved && 'Propuesta'].filter(Boolean).join(' · ')}</span>}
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

export const Criadero = ({ comp }: { comp: Composition }) => {
  const gens = useCriadero((s) => s.gens)
  const at = useCriadero((s) => s.at)
  const saving = useCriadero((s) => s.saving)
  const saved = useCriadero((s) => s.saved)
  const server = useStore((s) => s.server)
  const readOnly = useStore((s) => s.readOnly)
  useCriaderoKeys()
  useEffect(() => syncCriadero(comp), [comp])
  const gen = gens[at]
  const genomes = gen && comp.source.kind === 'organic' ? litterOf(gens, at) : []
  const base = useMemo(() => hash(JSON.stringify({ ...comp, rev: 0, updatedAt: '', style: { ...comp.style, genome: null } })), [comp])
  const keys = genomes.map((g) => `${base}:${hash(g.join(','))}`)
  const [, bump] = useReducer((x: number) => x + 1, 0)
  const parent = tiles.get(keys[0])
  const refFrame = useMemo((): Ref | null => {
    if (!parent || !('box' in parent)) return null
    const b = parent.box, m = 0.06 * Math.max(b.x1 - b.x0, b.y1 - b.y0)
    return { a: parent.a, b: parent.b, frame: { x0: Math.max(0, b.x0 - m), y0: Math.max(0, b.y0 - m), x1: Math.min(comp.canvas.width, b.x1 + m), y1: Math.min(comp.canvas.height, b.y1 + m) } }
  }, [parent, comp.canvas.width, comp.canvas.height])

  // one tile per task, each after a paint: the skeletons show and the grid fills in order
  useEffect(() => {
    let alive = true, raf = 0, t = 0
    const next = () => {
      raf = requestAnimationFrame(() => {
        t = window.setTimeout(() => {
          const i = keys.findIndex((k) => !tiles.has(k))
          if (!alive || i < 0) return
          const r = renderLocal(tileComposition(comp, genomes[i]), organicSource(), true)
          remember(keys[i], 'error' in r ? { error: r.error } : { svg: r.svg, box: inkBox(r.scene), a: r.scene.letters[0]?.center ?? { x: 0, y: 0 }, b: r.scene.letters.at(-1)?.center ?? { x: 0, y: 0 } })
          bump()
          next()
        }, 0)
      })
    }
    next()
    return () => ((alive = false), cancelAnimationFrame(raf), clearTimeout(t))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keys.join('|')])

  if (comp.source.kind !== 'organic' || !gen)
    return (
      <div className="stage-pad lt-empty">
        <h3>Criadero</h3>
        <p className="muted">El Criadero cría la ornamentación del pincel orgánico (la CPPN). Esta pieza usa letras de una fuente: cambia a «Orgánico (pincel)» para criarla.</p>
        <button className="btn" onClick={closeCriadero}>Volver al lienzo</button>
      </div>
    )

  const picks = gen.picks
  const n = (i: number) => `#${i + 1}`
  const status = picks.length === 0 ? 'Elige la que más te guste: clic o 1–9. ⇧ añade una segunda para cruzarlas.'
    : picks.length === 1 ? `${n(picks[0])} elegida: ↵ cría una nueva camada de ella, o guárdala como propuesta.`
    : `${n(picks[0])} × ${n(picks[1])}: ↵ cruza las dos en una nueva camada.`
  const saveBlock = picks.length !== 1 ? 'Elige una sola para guardarla' : server !== 'online' ? 'Sin servidor: no se puede proponer' : readOnly ? 'Solo lectura' : ''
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
              <button key={l.id} aria-pressed={gen.level === l.id} onClick={() => setLevel(l.id)} title={`σ ${VARIATION[l.id]} (− / +)`}>{l.label}</button>
            ))}
          </span>
        </span>
        <button className="btn sm" onClick={reroll} title="Otra camada de los mismos padres (R)"><Ic.Dice /> Otra tirada</button>
        <div style={{ flex: 1 }} />
        <button className="btn primary" disabled={!picks.length} onClick={breed} title={picks.length === 2 ? 'Cruzar las dos elegidas (↵)' : 'Criar de la elegida (↵)'}>Nueva camada <span className="kbd">↵</span></button>
        <button className="btn" disabled={!!saveBlock || saving} onClick={() => void saveCriadero()} title={saveBlock || 'Crea una propuesta de lettering con este genoma; la aceptas o rechazas en Propuestas'}>
          {saving ? <span className="skel" style={{ width: 120, height: 10, display: 'inline-block' }} /> : <><Ic.Check /> Guardar como propuesta</>}
        </button>
      </div>
      <div className="subbar cr-note" role="status">
        <span>{status}</span>
        <span className="muted">Vista rápida, sin filtros.</span>
        {!comp.style.cppn && <span className="warn">La CPPN está apagada en la pieza: las crías la encienden (influencia {CPPN_AMOUNT}) y la propuesta también.</span>}
        {comp.finish.texture === 'rd' && <span className="warn">Textura RD: la camada se pinta sin RD; la propuesta la conserva.</span>}
        <div style={{ flex: 1 }} />
        {saved && <span>Guardada como propuesta <b className="code">{saved.id}</b> <button className="btn sm ghost" onClick={() => useCriadero.setState({ saved: null })} aria-label="Ocultar"><Ic.X /></button></span>}
      </div>
      <div className="cr-stage">
        <div className="cr-grid" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gridTemplateRows: `repeat(${Math.ceil(genomes.length / 3)}, minmax(0, 1fr))` }}>
          {genomes.map((g, i) => (
            <Tile
              key={i}
              n={i + 1}
              out={tiles.get(keys[i])}
              refFrame={refFrame}
              bg={comp.finish.background}
              pickedAs={picks.includes(i) ? (picks.length > 1 ? 'AB'[picks.indexOf(i)] : '✓') : undefined}
              caption={i === 0 ? (at > 0 ? (gen.parents.length > 1 ? 'Padre A' : 'Padre') : comp.style.cppn ? 'Actual' : 'Actual, con CPPN') : undefined}
              saved={saved?.key === g.join(',')}
              onPick={(add) => pick(i, add)}
              onBreed={() => breedFrom(i)}
            />
          ))}
        </div>
      </div>
    </>
  )
}
