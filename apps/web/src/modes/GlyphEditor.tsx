import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { Nudge } from '@lab/engine'
import { useStore } from '../lib/store'
import { useFont, useViewProject, MOD } from '../lib/hooks'
import { fontAt, glyphDef, skeletonOf } from '../lib/engine'
import { FontDefs, TextLine, GlyphIcon } from '../components/EngineText'
import { useWarmFirst } from '../lib/warm'
import { inField, orderedGlyphs } from '../lib/nav'
import * as Ic from '../components/Icons'

type View = { s: number; tx: number; ty: number }
type Drag = { kind: 'node'; stroke: number; node: number; x0: number; y0: number; dx0: number; dy0: number } | { kind: 'pan'; sx: number; sy: number; tx: number; ty: number }

const mergeNudge = (list: Nudge[] = [], n: Nudge): Nudge[] => {
  const rest = list.filter((x) => !(x.stroke === n.stroke && x.node === n.node))
  return Math.abs(n.dx) < 0.5 && Math.abs(n.dy) < 0.5 ? rest : [...rest, { ...n, dx: Math.round(n.dx), dy: Math.round(n.dy) }]
}

export const GlyphEditor = () => {
  const name = useStore((s) => s.glyph)
  const project = useStore((s) => s.project)
  const viewP = useViewProject()
  const previewing = viewP !== project
  const loc = useStore((s) => s.location)
  const setGlyphEdit = useStore((s) => s.setGlyphEdit)
  const endGesture = useStore((s) => s.endGesture)
  const font = useFont('cur')
  const realFont = useMemo(() => (previewing ? fontAt('real', project, loc) : null), [previewing, project, loc])
  const g = font.glyph(name)
  const def = glyphDef(name, viewP.library)
  const composite = !!def?.base
  const edit = viewP.glyphEdits[name]
  const skel = useMemo(() => (composite ? null : skeletonOf(viewP, font.params, name)), [viewP, font.params, name, composite])
  const { asc, desc, xh, cap } = font.metrics
  const overshoot = Math.round((font.params.overshoot ?? 0.012) * (font.params.xHeight ?? 500))

  const box = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 800, h: 600 })
  const [view, setView] = useState<View | null>(null)
  const [space, setSpace] = useState(false)
  const [filled, setFilled] = useState(false)
  const [showSkel, setShowSkel] = useState(true)
  const [sel, setSel] = useState<{ stroke: number; node: number } | null>(null)
  const drag = useRef<Drag | null>(null)
  const [grabbing, setGrabbing] = useState(false)

  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const adv0 = g?.advance ?? 600
  const fitView = (): View => {
    const bw = Math.max(adv0, 400) + 240, bh = asc - desc + 160
    const s = Math.max(0.02, Math.min(size.w / bw, size.h / bh))
    return { s, tx: size.w / 2 - (adv0 / 2) * s, ty: size.h / 2 + ((asc + desc) / 2) * s }
  }
  // null = fitted; refit when the glyph or the canvas size changes, not while editing
  const fit = useCallback(() => setView(null), [])
  useEffect(() => (setView(null), setSel(null)), [name])
  useEffect(() => setView(null), [size.w, size.h])

  const zoomAt = useCallback((factor: number, cx = size.w / 2, cy = size.h / 2) =>
    setView((v0) => {
      const v = v0 ?? fitView()
      const s = Math.min(8, Math.max(0.02, v.s * factor))
      const k = s / v.s
      return { s, tx: cx - (cx - v.tx) * k, ty: cy - (cy - v.ty) * k }
    }), [size, adv0, asc, desc]) // eslint-disable-line react-hooks/exhaustive-deps

  const nudgeSel = useCallback((dx: number, dy: number) => {
    if (!sel || !skel) return
    const cur = edit?.nudges?.find((n) => n.stroke === sel.stroke && n.node === sel.node)
    setGlyphEdit(name, (e) => ({ ...e, nudges: mergeNudge(e.nudges, { ...sel, dx: (cur?.dx ?? 0) + dx, dy: (cur?.dy ?? 0) + dy }) }), `${name}: mover nodo`)
  }, [sel, skel, edit, name, setGlyphEdit])

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (inField(document.activeElement) || useStore.getState().paletteOpen) return
      const mod = e.metaKey || e.ctrlKey
      if (mod && (e.key === '=' || e.key === '+')) return e.preventDefault(), zoomAt(1.25)
      if (mod && e.key === '-') return e.preventDefault(), zoomAt(0.8)
      if (mod && e.key === '0') return e.preventDefault(), fit()
      if (e.code === 'Space' && !e.repeat) return e.preventDefault(), setSpace(true)
      if (sel && e.key.startsWith('Arrow')) {
        e.preventDefault()
        const step = e.shiftKey ? 10 : 1
        nudgeSel(e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0, e.key === 'ArrowUp' ? step : e.key === 'ArrowDown' ? -step : 0)
      }
      if (e.key === 'Escape') setSel(null)
    }
    const up = (e: KeyboardEvent) => e.code === 'Space' && setSpace(false)
    const blur = () => setSpace(false)
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', blur)
    return () => (window.removeEventListener('keydown', down), window.removeEventListener('keyup', up), window.removeEventListener('blur', blur))
  }, [zoomAt, fit, sel, nudgeSel])

  useEffect(() => {
    const el = box.current
    if (!el) return
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      const r = el.getBoundingClientRect()
      if (e.ctrlKey || e.metaKey) zoomAt(Math.exp(-e.deltaY * 0.01), e.clientX - r.left, e.clientY - r.top)
      else setView((v0) => {
        const v = v0 ?? fitView()
        return { ...v, tx: v.tx - e.deltaX, ty: v.ty - e.deltaY }
      })
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
  })

  const { s, tx, ty } = view ?? fitView()
  const toFont = (e: React.PointerEvent) => {
    const r = box.current!.getBoundingClientRect()
    return { x: (e.clientX - r.left - tx) / s, y: (ty - (e.clientY - r.top)) / s }
  }
  const tan = Math.tan(((skel?.slant ?? 0) * Math.PI) / 180)

  const onPointerDown = (e: React.PointerEvent) => {
    const target = e.target as Element
    const nodeEl = target.closest('[data-node]') as SVGElement | null
    if (space || e.button === 1 || !nodeEl) {
      if (!space && e.button === 0) setSel(null)
      drag.current = { kind: 'pan', sx: e.clientX, sy: e.clientY, tx, ty }
      setGrabbing(true)
    } else {
      const [stroke, node] = nodeEl.dataset.node!.split(':').map(Number)
      const cur = edit?.nudges?.find((n) => n.stroke === stroke && n.node === node)
      const p = toFont(e)
      drag.current = { kind: 'node', stroke, node, x0: p.x, y0: p.y, dx0: cur?.dx ?? 0, dy0: cur?.dy ?? 0 }
      setSel({ stroke, node })
    }
    ;(e.currentTarget as Element).setPointerCapture(e.pointerId)
  }
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d) return
    if (d.kind === 'pan') return setView({ s, tx: d.tx + e.clientX - d.sx, ty: d.ty + e.clientY - d.sy })
    const p = toFont(e)
    const fx = p.x - d.x0, fy = p.y - d.y0
    // nudges live before slant: undo the skew on the pointer delta
    const raw = { dx: d.dx0 + fx - fy * tan, dy: d.dy0 + fy }
    if (e.shiftKey) Math.abs(fx) > Math.abs(fy) ? (raw.dy = d.dy0) : (raw.dx = d.dx0)
    setGlyphEdit(name, (ed) => ({ ...ed, nudges: mergeNudge(ed.nudges, { stroke: d.stroke, node: d.node, ...raw }) }), `${name}: mover nodo ${d.stroke}.${d.node}`, true)
  }
  const onPointerUp = () => {
    const d = drag.current
    drag.current = null
    setGrabbing(false)
    if (d?.kind === 'node') endGesture(useStore.getState().lastLabel || `${name}: mover nodo`)
  }

  const adv = g?.advance ?? 0
  const L = -2000, R = adv + 2000
  const r = 4.5 / s
  const nudged = new Set((edit?.nudges ?? []).map((n) => `${n.stroke}:${n.node}`))
  const isFilled = filled || space
  const realG = realFont?.glyph(name)
  const ctx = `nn${name.length === 1 ? name : `/${name} `}nn HH${name.length === 1 ? name : `/${name} `}HH oo${name.length === 1 ? name : `/${name} `}oo`
  // the first render waits for a worker to build the context line (part of espina's load in this mode); then it follows edits live
  const ctxReady = useWarmFirst(font, ctx)

  return (
    <>
      <div className="subbar">
        <strong style={{ fontSize: 13 }}>{name}</strong>
        {def?.unicode != null && <span className="muted code">U+{def.unicode.toString(16).toUpperCase().padStart(4, '0')}</span>}
        {g && <span className="muted tnum">avance {Math.round(g.advance)} · izq {Math.round(g.lsb)} · der {Math.round(g.rsb)}</span>}
        {composite && <span className="muted">Compuesto de <button className="btn sm ghost" onClick={() => useStore.setState({ glyph: def!.base! })}>{def!.base}</button>: edita los nodos en el glifo base.</span>}
        <div style={{ flex: 1 }} />
        <button className="btn sm" onClick={() => useStore.getState().stepGlyph(-1, orderedGlyphs())} title="Glifo anterior ([)">[</button>
        <button className="btn sm" onClick={() => useStore.getState().stepGlyph(1, orderedGlyphs())} title="Glifo siguiente (])">]</button>
      </div>
      <div className="editor" ref={box} data-pan={space} data-grabbing={grabbing} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}>
        <svg className="ed" viewBox={`0 0 ${size.w} ${size.h}`} role="img" aria-label={`Glifo ${name}`}>
          <g transform={`translate(${tx} ${ty}) scale(${s} ${-s})`}>
            <rect className="zone" x={L} width={R - L} y={-overshoot} height={overshoot} />
            <rect className="zone" x={L} width={R - L} y={xh} height={overshoot} />
            <rect className="zone" x={L} width={R - L} y={cap} height={overshoot} />
            {[asc, cap, xh, desc].map((y, i) => <line key={i} className="metric" x1={L} x2={R} y1={y} y2={y} />)}
            <line className="metric base" x1={L} x2={R} y1={0} y2={0} />
            {g && <line className="sb" x1={0} x2={0} y1={desc - 80} y2={asc + 80} />}
            {g && <line className="sb" x1={adv} x2={adv} y1={desc - 80} y2={asc + 80} />}
            {realG && <path className="ghost" d={realG.d} />}
            {g ? <path className={`outline${isFilled ? ' filled' : ''}`} d={g.d} /> : null}
            {!isFilled && showSkel && skel?.strokes.map((st, si) => (
              <g key={si}>
                <path className="skel" d={st.path} />
                {st.nodes.map((n, ni) => {
                  const k = `${si}:${ni}`
                  const active = sel?.stroke === si && sel?.node === ni
                  return st.corner[ni] ? (
                    <rect key={ni} data-node={k} data-active={active} className={`node${nudged.has(k) ? ' nudged' : ''}`} x={n.x - r} y={n.y - r} width={r * 2} height={r * 2} />
                  ) : (
                    <circle key={ni} data-node={k} data-active={active} className={`node${nudged.has(k) ? ' nudged' : ''}`} cx={n.x} cy={n.y} r={r * 1.1} />
                  )
                })}
              </g>
            ))}
          </g>
          {[['Ascendente', asc], ['Mayúsculas', cap], ['Altura x', xh], ['Línea base', 0], ['Descendente', desc]].map(([label, y]) => (
            <text key={label as string} x={8} y={ty - (y as number) * s - 4}>{label} {y}</text>
          ))}
          {!g && <text x={size.w / 2 - 80} y={size.h / 2}>Este glifo aún no está dibujado.</text>}
        </svg>
        <div className="hud" onPointerDown={(e) => e.stopPropagation()}>
          <button className="btn sm ghost icon" onClick={() => zoomAt(0.8)} title={`Alejar (${MOD}−)`} aria-label="Alejar">−</button>
          <span className="val tnum">{Math.round(s * 1000) / 10}%</span>
          <button className="btn sm ghost icon" onClick={() => zoomAt(1.25)} title={`Acercar (${MOD}+)`} aria-label="Acercar">+</button>
          <button className="btn sm ghost" onClick={fit} title={`Encajar (${MOD}0)`}>Encajar</button>
          <span className="sep" />
          <button className="btn sm ghost" aria-pressed={isFilled} onClick={() => setFilled(!filled)} title="Vista rellena (mantén Espacio)"><Ic.Eye /> Relleno</button>
          <button className="btn sm ghost" aria-pressed={showSkel} onClick={() => setShowSkel(!showSkel)} disabled={composite}>Esqueleto</button>
          {!!edit?.nudges?.length && (
            <>
              <span className="sep" />
              <span className="muted" style={{ padding: '0 4px' }}>{edit.nudges.length} nodo{edit.nudges.length > 1 ? 's' : ''}</span>
              <button className="btn sm ghost" onClick={() => setGlyphEdit(name, (e) => ({ ...e, nudges: [] }), `${name}: restablecer nodos`)}><Ic.Reset /> Restablecer</button>
            </>
          )}
        </div>
      </div>
      <div className="masters-strip">
        {project.masters.map((m) => {
          const f = fontAt(`ms-${m.id}`, viewP, m.location)
          const here = Object.entries(m.location).every(([k, v]) => loc[k] === v)
          return (
            <button key={m.id} className="m" style={{ borderColor: here ? 'var(--cyan)' : undefined }} onClick={() => useStore.setState({ location: { ...m.location } })} title={`Ver en ${m.name}`}>
              <GlyphIcon font={f} name={name} pad={40} className="mini" />
              <span>{m.name}</span>
            </button>
          )
        })}
        <div style={{ flex: 1, minWidth: 16, display: 'flex', alignItems: 'center', overflow: 'hidden' }} className="context-line">
          {ctxReady ? (
            <>
              <FontDefs font={font} text={ctx} />
              <TextLine font={font} text={ctx} size={40} missing="hide" />
            </>
          ) : <span className="skel" aria-busy="true" style={{ display: 'inline-block', width: '50%', height: 28 }} />}
        </div>
      </div>
    </>
  )
}
