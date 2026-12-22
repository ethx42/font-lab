import { useEffect, useMemo, useRef, useState } from 'react'
import { DRAWING_LIMITS, type Project } from '@lab/engine'
import { useStore } from '../lib/store'
import { KERN, clampTo } from '../lib/limits'
import { useFont, useGestureEnd } from '../lib/hooks'
import { layoutLine, drawnChars, glyphDef, type FontView } from '../lib/engine'
import { spacingStrings } from '../lib/texts'
import { useWarmFirst } from '../lib/warm'
import { FontDefs, TextLine, gid, useWidth } from '../components/EngineText'
import { orderedGlyphs } from '../lib/nav'

type Target = { kind: 'lsb' | 'rsb'; name: string } | { kind: 'kern'; pair: string }
type Drag = { t: Target; x0: number; v0: number; ppu: number }

const same = (a: Target | null, b: Target) => !!a && a.kind === b.kind && (a.kind === 'kern' ? a.pair === (b as { pair: string }).pair : a.name === (b as { name: string }).name)
const tok = (n: string, p: Project) => {
  const u = glyphDef(n, p)?.unicode
  return u != null ? String.fromCodePoint(u) : `/${n} `
}

/** Characters with ink. When most glyphs still have to be built (page load in this mode, another weight) they are looked up in 8 ms
 * slices, the last set standing in meanwhile: building them all in the render was one 0.5 s task on espina. */
const useDrawnChars = (font: FontView) => {
  const cheap = useMemo(() => font.names.filter((n) => !font.built(n)).length <= 8, [font])
  const [found, setFound] = useState<{ font: FontView; chars: string[] } | null>(null)
  const last = useRef<string[]>([])
  const chars = cheap ? drawnChars(font) : found?.font === font ? found.chars : null
  useEffect(() => {
    if (chars) last.current = chars
  })
  useEffect(() => {
    if (cheap) return
    let i = 0
    let t: ReturnType<typeof setTimeout>
    const step = () => {
      const t0 = performance.now()
      while (i < font.names.length && performance.now() - t0 < 8) font.glyph(font.names[i++])
      if (i < font.names.length) t = setTimeout(step)
      else setFound({ font, chars: drawnChars(font) })
    }
    t = setTimeout(step)
    return () => clearTimeout(t)
  }, [font, cheap])
  return chars ?? last.current
}

export const Rhythm = () => {
  const glyph = useStore((s) => s.glyph)
  const edits = useStore((s) => s.project.glyphEdits)
  const manual = useStore((s) => s.project.kerning.manual)
  const setGlyphEdit = useStore((s) => s.setGlyphEdit)
  const setKern = useStore((s) => s.setKern)
  const endGesture = useStore((s) => s.endGesture)
  const font = useFont('cur')
  const g = tok(glyph, font.project)
  const [custom, setCustom] = useState<string | null>(null)
  const text = custom ?? `HH${g}HH nn${g}nn oo${g}oo`
  const [size, setSize] = useState(140)
  const [active, setActive] = useState<Target | null>({ kind: 'lsb', name: glyph })
  const drag = useRef<Drag | null>(null)
  useGestureEnd(() => { drag.current = null })
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => setActive({ kind: 'lsb', name: glyph }), [glyph])

  // the first render waits for a worker to build these glyphs (with the control lines' H O n o): ~65 ms of espina's load in this mode
  const ready = useWarmFirst(font, `${text} HOno`)
  const { items, width } = ready ? layoutLine(font, text, { kerning: true, missing: 'box' }) : { items: [], width: 0 }
  const { asc, desc } = font.metrics
  const pad = 40
  const [lineRef, cw] = useWidth<HTMLDivElement>()
  // shrink to fit the canvas width; the slider sets the maximum
  const s = Math.min(size / 1000, cw ? (cw - 4) / (width + pad * 2) : Infinity)
  const targets = useMemo(() => {
    const out: Target[] = []
    items.forEach((it, i) => {
      if (it.missing || it.name === 'space') return
      out.push({ kind: 'lsb', name: it.name }, { kind: 'rsb', name: it.name })
      const nx = items[i + 1]
      if (nx && !nx.missing && nx.name !== 'space') out.push({ kind: 'kern', pair: `${it.name} ${nx.name}` })
    })
    return out.filter((t, i) => out.findIndex((u) => same(u, t)) === i)
  }, [items])

  const valueOf = (t: Target) => (t.kind === 'kern' ? manual[t.pair] ?? 0 : edits[t.name]?.[t.kind] ?? 0)
  const apply = (t: Target, v: number, transient: boolean) => {
    const r = clampTo(t.kind === 'kern' ? KERN : DRAWING_LIMITS.side, Math.round(v))
    if (t.kind === 'kern') return setKern(t.pair, r, transient)
    setGlyphEdit(t.name, (e) => ({ ...e, [t.kind]: r }), `${t.name}: ${t.kind === 'lsb' ? 'margen izq.' : 'margen der.'} ${r > 0 ? '+' : ''}${r}`, transient)
  }

  const onKey = (e: React.KeyboardEvent) => {
    if (e.altKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      e.preventDefault()
      return useStore.getState().stepGlyph(e.key === 'ArrowRight' ? 1 : -1, orderedGlyphs())
    }
    if (e.key === 'Tab' && targets.length) {
      e.preventDefault()
      const i = active ? targets.findIndex((t) => same(active, t)) : -1
      return setActive(targets[(i + (e.shiftKey ? -1 : 1) + targets.length) % targets.length])
    }
    if (!active || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return
    e.preventDefault()
    const step = (e.shiftKey ? 10 : 1) * (e.key === 'ArrowRight' ? 1 : -1)
    // ← tightens, → loosens for every target type
    apply(active, valueOf(active) + step, false)
  }

  const start = (t: Target) => (e: React.PointerEvent) => {
    e.stopPropagation()
    const svg = (e.currentTarget as SVGElement).ownerSVGElement!
    const ppu = svg.getBoundingClientRect().width / (width + pad * 2)
    drag.current = { t, x0: e.clientX, v0: valueOf(t), ppu }
    setActive(t)
    ;(e.currentTarget as Element).setPointerCapture(e.pointerId)
    root.current?.focus()
  }
  const move = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d) return
    // never coarser than 1 px = 1 unit, so zoomed-out lines stay precise
    const du = (e.clientX - d.x0) / Math.max(d.ppu, 1)
    // the left band grows when dragged outward (left); right band and kern follow the pointer
    apply(d.t, d.v0 + (d.t.kind === 'lsb' ? -du : du), true)
  }
  const up = () => {
    if (!drag.current) return
    drag.current = null
    endGesture(useStore.getState().lastLabel || 'Espaciado')
  }

  const chars = useDrawnChars(font)
  const controls = spacingStrings(chars).slice(0, 2)
  const fs = 11 / s
  const row1 = -desc + fs * 1.5, row2 = -desc + fs * 3.2
  const labelH = fs * 3.6
  const H = asc - desc + pad * 2 + labelH
  return (
    <>
      <div className="subbar">
        <input className="field" style={{ flex: 1, minWidth: 220, fontSize: 13 }} value={text} onChange={(e) => setCustom(e.target.value)} aria-label="Texto de espaciado" placeholder="Texto (/nombre inserta un glifo)" />
        {custom !== null && <button className="btn sm ghost" onClick={() => setCustom(null)}>Contexto de {glyph}</button>}
        <label className="ctl">
          Tamaño
          <input type="range" min={60} max={260} value={size} onChange={(e) => setSize(+e.target.value)} aria-label="Tamaño" />
        </label>
      </div>
      <div className="rhythm rh" tabIndex={0} ref={root} onKeyDown={onKey} aria-label="Espaciado y kerning. Tab cambia de objetivo, flechas ajustan.">
        {ready && <FontDefs font={font} text={text + controls.map((c) => c.text).join(' ')} />}
        <div className="rh-line" ref={lineRef}>
          {!ready && <span className="skel" aria-busy="true" style={{ display: 'block', width: '60%', height: ((asc - desc) * size) / 1000 }} />}
          {ready && <svg width={(width + pad * 2) * s} height={H * s} viewBox={`${-pad} ${-asc - pad} ${width + pad * 2} ${H}`} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
            {items.map((it, i) => {
              if (it.name === 'space') return null
              const rg = font.glyph(it.name)
              if (it.missing || !rg) return <rect key={i} x={it.x + 40} y={-asc * 0.7} width={it.adv - 80} height={asc * 0.7} fill="none" className="edge" strokeDasharray="8 8" />
              const lsbT: Target = { kind: 'lsb', name: it.name }
              const rsbT: Target = { kind: 'rsb', name: it.name }
              const nx = items[i + 1]
              const kT: Target | null = nx && !nx.missing && nx.name !== 'space' ? { kind: 'kern', pair: `${it.name} ${nx.name}` } : null
              const kv = kT ? font.kern(it.name, nx.name) : 0
              const lsbOn = same(active, lsbT), rsbOn = same(active, rsbT)
              return (
                <g key={i}>
                  <rect className="band" data-active={lsbOn} x={it.x} y={-asc} width={Math.max(4, rg.lsb)} height={asc - desc} onPointerDown={start(lsbT)} />
                  <rect className="band" data-active={rsbOn} x={it.x + it.adv - Math.max(4, rg.rsb)} y={-asc} width={Math.max(4, rg.rsb)} height={asc - desc} onPointerDown={start(rsbT)} />
                  <line className="edge" x1={it.x} x2={it.x} y1={-asc} y2={-desc} />
                  <use href={`#${gid(font.id, it.name)}`} x={it.x} transform="scale(1 -1)" className="gl" />
                  <text x={it.x + it.adv / 2} y={row1} fontSize={fs} textAnchor="middle" className="val">
                    <tspan className={lsbOn ? 'on' : undefined}>{Math.round(rg.lsb)}</tspan>
                    <tspan dx={fs * 0.4} className={rsbOn ? 'on' : undefined}>{Math.round(rg.rsb)}</tspan>
                  </text>
                  {kT && (
                    <g className={`kern ${kv < 0 ? 'neg' : kv > 0 ? 'pos' : 'zero'}`} data-active={same(active, kT)} onPointerDown={start(kT)}>
                      <rect x={it.x + it.adv - fs} y={row1 + fs * 0.4} width={fs * 2} height={fs * 3} />
                      <line x1={it.x + it.adv} x2={it.x + it.adv} y1={row1 + fs * 0.6} y2={row2 - fs * 1.1} />
                      <text x={it.x + it.adv} y={row2} fontSize={fs} textAnchor="middle" className={same(active, kT) ? 'on' : manual[kT.pair] ? 'val' : undefined}>{kv ? Math.round(kv) : '·'}</text>
                    </g>
                  )}
                </g>
              )
            })}
          </svg>}
        </div>
        <p className="muted" style={{ margin: '12px 0 28px' }}>
          {active?.kind === 'kern'
            ? `Par ${active.pair.replace(' ', ' · ')}: kerning manual ${valueOf(active)} (total ${Math.round(font.kern(...(active.pair.split(' ') as [string, string])))}). Se suma al automático por clases.`
            : active
              ? `${active.name}: ${active.kind === 'lsb' ? 'margen izquierdo' : 'margen derecho'} Δ ${valueOf(active)} sobre el espaciado paramétrico. Afecta a todos los masters.`
              : 'Haz clic en un margen o en el hueco entre dos glifos.'}
        </p>
        {ready && controls.map((c) => (
          <div key={c.label} className="spec-row" style={{ marginBottom: 8 }}>
            <span className="spec-cap">{c.label}</span>
            <div className="spec-line"><TextLine font={font} text={c.text} size={36} missing="hide" /></div>
          </div>
        ))}
      </div>
    </>
  )
}
