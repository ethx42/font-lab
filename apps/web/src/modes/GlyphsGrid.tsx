import { memo, useDeferredValue, useMemo, useState } from 'react'
import { useStore } from '../lib/store'
import { useFont } from '../lib/hooks'
import type { FontView } from '../lib/engine'
import { GlyphIcon } from '../components/EngineText'
import { groupGlyphs, CATEGORY_LABEL, CellSkel, useReveal } from '../components/GlyphRail'

const Cell = memo(function Cell({ font, name, current, edited }: { font: FontView; name: string; current: boolean; edited: boolean }) {
  const g = font.glyph(name)
  return (
    <button
      aria-current={current}
      title={`${name}${g ? ` · avance ${Math.round(g.advance)} · izq ${Math.round(g.lsb)} · der ${Math.round(g.rsb)}` : ' · sin dibujar'}`}
      onClick={() => useStore.setState({ glyph: name })}
      onDoubleClick={() => useStore.setState({ glyph: name, mode: 'glyph' })}
      onKeyDown={(e) => e.key === 'Enter' && useStore.setState({ glyph: name, mode: 'glyph' })}
    >
      {edited && <span className="dot cyan" style={{ position: 'absolute', top: 6, right: 6 }} />}
      {g ? <GlyphIcon font={font} name={name} pad={60} /> : <svg className="empty" viewBox="0 0 10 10"><rect x="2" y="2" width="6" height="6" fill="none" stroke="currentColor" strokeWidth="0.3" strokeDasharray="0.6 0.6" /></svg>}
      <div className="meta">
        <span>{name}</span>
        <span className="tnum">{g ? Math.round(g.advance) : '—'}</span>
      </div>
    </button>
  )
})

export const GlyphsGrid = () => {
  const live = useFont('grid')
  const font = useDeferredValue(live)
  const glyph = useStore((s) => s.glyph)
  const edits = useStore((s) => s.project.glyphEdits)
  const [size, setSize] = useState(104)
  const [showMetrics, setShowMetrics] = useState(false)
  const groups = useMemo(() => groupGlyphs(font, ''), [font])
  const names = useMemo(() => groups.flatMap((g) => g.names), [groups])
  const total = names.length
  const real = useReveal(font, names)
  let i = 0
  const sel = font.glyph(glyph)
  return (
    <>
      <div className="subbar">
        <span className="muted">{total} glifos en el juego de caracteres</span>
        <div style={{ flex: 1 }} />
        {sel && (
          <span className="muted tnum">
            <b style={{ color: 'var(--text)' }}>{glyph}</b> avance {Math.round(sel.advance)} · izq {Math.round(sel.lsb)} · der {Math.round(sel.rsb)}
          </span>
        )}
        <label className="ctl">
          <input type="checkbox" checked={showMetrics} onChange={(e) => setShowMetrics(e.target.checked)} /> Márgenes
        </label>
        <label className="ctl">
          Tamaño
          <input type="range" min={72} max={220} value={size} onChange={(e) => setSize(+e.target.value)} aria-label="Tamaño de celda" />
        </label>
      </div>
      <div className="scroll stage-pad" style={{ background: 'var(--app)' }}>
        {groups.map((g) => (
          <section key={g.cat} style={{ marginBottom: 24 }}>
            <h3 style={{ margin: '0 0 8px', fontSize: 12, fontWeight: 600, color: 'var(--text-2)' }}>
              {CATEGORY_LABEL[g.cat] ?? g.cat} <span className="muted" style={{ fontWeight: 400 }}>{g.names.length}</span>
            </h3>
            <div className="ggrid" style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${size}px, 1fr))` }}>
              {g.names.map((n) => (real(i++, n) ? <Cell key={n} font={font} name={n} current={n === glyph} edited={!!edits[n]} /> : <CellSkel key={n} />))}
            </div>
            {showMetrics && (
              <div className="muted tnum" style={{ marginTop: 6, fontSize: 11, display: 'flex', flexWrap: 'wrap', gap: '2px 12px' }}>
                {g.names.map((n) => {
                  const x = font.glyph(n)
                  return x ? <span key={n}>{n} {Math.round(x.lsb)}|{Math.round(x.rsb)}</span> : null
                })}
              </div>
            )}
          </section>
        ))}
      </div>
    </>
  )
}
